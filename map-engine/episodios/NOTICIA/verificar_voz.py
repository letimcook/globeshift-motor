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
import unicodedata
# 12 Dez: tira os acentos antes de limpar («García» -> «garcia», não «garca»)
norm = lambda w: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", w.lower().replace("’", "'")).encode("ascii", "ignore").decode())
U = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
D = {t: 10 * i for i, t in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split(), 2)}


def _valor(w):
    """«twelve» -> 12, «eightythree» (eighty-three sem hífen) -> 83; None se não for número."""
    if w in U:
        return U.index(w)
    for t, v in D.items():
        if w == t:
            return v
        if w.startswith(t) and w[len(t):] in U[1:10]:
            return v + U.index(w[len(t):])
    return None


def numeros(ws):
    """12 Dez: o Whisper escreve números em algarismos («twelve» -> «12»). Junta os números ditos por extenso
    («a hundred and eightythree» -> «183») para comparar igual com igual."""
    out, i = [], 0
    while i < len(ws):
        j, total, parte, viu = i, 0, 0, False
        while j < len(ws):
            w = ws[j]
            v = _valor(w)
            if v is not None:
                if viu and 10 <= parte < 100 and 10 <= v < 100:
                    parte = parte * 100 + v          # ano dito aos pares: «eleven twentyfour» -> 1124
                elif viu and parte % 100 and not (parte % 10 == 0 and v < 10):
                    break                            # dois números seguidos que não se somam
                else:
                    parte += v
                viu = True
            elif w == "a" and j + 1 < len(ws) and ws[j + 1] in ("hundred", "thousand"):
                parte += 1; viu = True
            elif w == "hundred" and viu:
                parte = (parte or 1) * 100
            elif w == "thousand" and viu:
                total += (parte or 1) * 1000; parte = 0
            elif w == "and" and viu and j + 1 < len(ws) and _valor(ws[j + 1]) is not None:
                pass
            else:
                break
            j += 1
        if viu:
            out.append(str(total + parte)); i = j
        else:
            out.append(ws[i]); i += 1
    return out


LEG = Path(sys.argv[2]) if len(sys.argv) > 2 else AQUI / "legendas.json"   # 12 Dez: legendas de outro episódio (testes)
ref = [norm(p["w"]) for frase in json.load(open(LEG, encoding="utf-8")) for p in frase]
ref = numeros([w for w in ref if w])
modelo = WhisperModel("small.en", device="cpu", compute_type="int8")
# áudio por ffmpeg (16 kHz mono) — evita o decodificador do PyAV, que muda de versão para versão
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
segs, _ = modelo.transcribe(audio, language="en", vad_filter=False)
ouv = [norm(w) for s in segs for w in s.text.split()]
ouv = numeros([w for w in ouv if w])
sm = SequenceMatcher(None, ref, ouv, autojunk=False)
iguais = sum(b.size for b in sm.get_matching_blocks())
trocas = [f"{' '.join(ref[i1:i2])} → {' '.join(ouv[j1:j2])}" for op, i1, i2, j1, j2 in sm.get_opcodes() if op != "equal"]
c = iguais / max(1, len(ref))
print(json.dumps(dict(concordancia=round(c, 3), trocas=trocas), ensure_ascii=False))
sys.exit(0 if c >= 0.90 else 3)
