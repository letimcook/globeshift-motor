"""Confere a voz no MP4 final (§10): transcreve com o Whisper e compara com o texto do ecrã (legendas.json).
Uso: python verificar_voz.py <video.mp4>. Última linha: JSON {"concordancia": 0.97, "trocas": [...]}. Sai com 3 se < 90 %."""
import json
import re
import subprocess
import sys

import numpy as np
from difflib import SequenceMatcher
from pathlib import Path

from faster_whisper import WhisperModel

AQUI = Path(__file__).parent
norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower().replace("’", "'"))
ref = [norm(p["w"]) for frase in json.load(open(AQUI / "legendas.json", encoding="utf-8")) for p in frase]
ref = [w for w in ref if w]
modelo = WhisperModel("small.en", device="cpu", compute_type="int8")
# áudio por ffmpeg (16 kHz mono) — evita o decodificador do PyAV, que muda de versão para versão
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
segs, _ = modelo.transcribe(audio, language="en", vad_filter=False)
ouv = [norm(w) for s in segs for w in s.text.split()]
ouv = [w for w in ouv if w]
sm = SequenceMatcher(None, ref, ouv, autojunk=False)
iguais = sum(b.size for b in sm.get_matching_blocks())
trocas = [f"{' '.join(ref[i1:i2])} → {' '.join(ouv[j1:j2])}" for op, i1, i2, j1, j2 in sm.get_opcodes() if op != "equal"]
c = iguais / max(1, len(ref))
print(json.dumps(dict(concordancia=round(c, 3), trocas=trocas), ensure_ascii=False))
sys.exit(0 if c >= 0.90 else 3)
