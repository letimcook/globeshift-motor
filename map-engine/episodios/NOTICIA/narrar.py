"""DY01 (GlobeShift Daily): grava a narração com a Kokoro am_michael e extrai o tempo de cada palavra.

Linhas que começam por "#" marcam capítulos; entre capítulos a pausa é maior."""
import json
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro

sys.stdout.reconfigure(encoding="utf-8")
AQUI = Path(__file__).parent
PAUSA_S, PAUSA_CAP = 0.14, 0.34
LINHAS = [l.strip() for l in (AQUI / "narracao.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
FRASES, CAP = [], {}
for l in LINHAS:
    if l.startswith("#"):
        CAP[l[1:].strip()] = len(FRASES)
    else:
        FRASES.append(l)
CAP_IDX = set(CAP.values())

pasta = Path(os.environ.get("GS_TTS") or Path(os.environ["USERPROFILE"]) / "lemo-opuscar" / "core" / "tts")   # nuvem: GS_TTS
tts = Kokoro(str(pasta / "kokoro-v1.0.onnx"), str(pasta / "voices-v1.0.bin"))
partes, sr, inicios, t = [], 24000, [], 0.0
for i, frase in enumerate(FRASES):
    if i in CAP_IDX and i:
        partes.append(np.zeros(int(PAUSA_CAP * sr), dtype=np.float32))
        t += PAUSA_CAP
    audio, sr = tts.create(frase, voice="am_michael", speed=float(os.environ.get("VEL", "1.2")), lang="en-us")
    audio = np.asarray(audio, dtype=np.float32).squeeze()
    if os.environ.get("GS_APARA"):        # 2 Jan 2027 (MT3): a voz nunca pára — tira o silêncio das pontas de cada frase
        v = np.where(np.abs(audio) > 0.012)[0]
        audio = audio[max(0, v[0] - 240):v[-1] + 1200] if len(v) else audio
    inicios.append(round(t, 3))
    partes += [audio, np.zeros(int(PAUSA_S * sr), dtype=np.float32)]
    t += len(audio) / sr + PAUSA_S
audio = np.concatenate(partes)
sf.write(AQUI / "narracao.wav", audio, sr)

pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(AQUI / "narracao.wav"), "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
                     capture_output=True, check=True).stdout
modelo = WhisperModel(os.environ.get("WHISPER", "small"), device="cpu", compute_type="int8")
segs, _ = modelo.transcribe(np.frombuffer(pcm, dtype=np.float32), beam_size=5, word_timestamps=True,
                            condition_on_previous_text=False, language="en")

pal = [{"w": w.word.strip(), "s": round(w.start, 2), "e": round(w.end, 2)} for s in segs for w in s.words]
json.dump({"duracao": round(len(audio) / sr, 2), "inicios": inicios, "capitulos": {k: inicios[v] for k, v in CAP.items()},
           "palavras": pal}, open(AQUI / "tempos.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("duracao", round(len(audio) / sr, 2), "palavras no texto", sum(len(f.split()) for f in FRASES))
print("capitulos", {k: inicios[v] for k, v in CAP.items()})
print("palavras transcritas", len(pal))
