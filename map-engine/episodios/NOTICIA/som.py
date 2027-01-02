"""Música original e efeitos do V30 (Shenzhen, Short), herdados do V20 e marcados pela própria configuração (cada som tem uma causa no ecrã).

Mesma paleta do V18 (VSCO 2 CE, CC0), neutra; a harmonia muda a cada capítulo para 8,5 min não soarem iguais."""
import os
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import uniform_filter1d
from scipy.signal import fftconvolve

AQUI = Path(__file__).parent
sys.path.insert(0, os.environ.get("GS_LEMO", r"D:\Projectos Claude 1\videos\lemo-audio"))   # nuvem: GS_LEMO
from core.audio import sampler as S  # noqa: E402
from core.audio.sfx import SR, add, compress, env_exp, hp, limit, lp, noise, norm, t_  # noqa: E402

C = json.load(open(AQUI / "cfg.json", encoding="utf-8"))
CAPS = json.load(open(AQUI / "tempos.json", encoding="utf-8"))["capitulos"]
DUR = C["dur"]
N = int(DUR * SR)
S.seed(2031)
ev = []


def acorde(t, dur, notas, inst="cellos", vel=0.42, pan=0.0, ataque=1.0, gain=1.0):
    for k, p in enumerate(notas):
        ev.append(dict(t=t, inst=inst, pitch=p, dur=dur, vel=vel, pan=pan + (k - len(notas) / 2) * 0.12, attack=ataque, gain=gain))


# Uma progressão por capítulo (tom, densidade). O "mundo" é mais aberto; o fecho volta ao tom da abertura.
PROGS = {
    "short": [["D2", "A2", "F3"], ["A#2", "F3", "D4"], ["F2", "C3", "A3"], ["C3", "G3", "E4"]],
    "abertura": [["D2", "A2", "F3"], ["A#2", "F3", "D4"], ["F2", "C3", "A3"], ["C3", "G3", "E4"]],
    "regras": [["A2", "E3", "C4"], ["F2", "C3", "A3"], ["C3", "G3", "E4"], ["G2", "D3", "B3"]],
    "general": [["E2", "B2", "G3"], ["C3", "G3", "E4"], ["A2", "E3", "C4"], ["B2", "F#3", "D4"]],
    "finais": [["G2", "D3", "A#3"], ["D#2", "A#2", "G3"], ["C3", "G3", "D#4"], ["D3", "A3", "F#4"]],
    "veto": [["F2", "C3", "A3"], ["D2", "A2", "F3"], ["A#2", "F3", "D4"], ["C3", "G3", "E4"]],
    "regiao": [["D2", "A2", "F3"], ["G2", "D3", "A#3"], ["A#2", "F3", "D4"], ["A2", "E3", "C#4"]],
    "mundo": [["A2", "E3", "C4"], ["D3", "A3", "F4"], ["E2", "B2", "G#3"], ["A2", "E3", "C4"]],
    "fecho": [["D2", "A2", "F3"], ["A#2", "F3", "D4"], ["F2", "C3", "A3"], ["C3", "G3", "E4"]],
}
ordem = sorted(CAPS.items(), key=lambda kv: kv[1])
for ci, (nome, t0) in enumerate(ordem):
    t1 = ordem[ci + 1][1] if ci + 1 < len(ordem) else DUR - 3.5
    prog, t, i = PROGS.get(nome, list(PROGS.values())[ci % len(PROGS)]), t0, 0
    leve = nome in ("general", "mundo")
    while t < t1 - 0.5:
        nota = prog[i % 4]
        d = min(3.9, t1 - t + 0.4)
        acorde(t, d, nota[:2], "cellos", 0.38, ataque=0.5)
        acorde(t + 0.1, d, nota[1:], "violas", 0.24, ataque=0.8, gain=0.7)
        for b in range(8):
            if t + b * 0.48 < t1:
                ev.append(dict(t=t + b * 0.48, inst="contrabass_pizz", pitch=nota[0], dur=0.35, vel=(0.42 if b % 2 == 0 else 0.3) * (0.7 if leve else 1), pan=0, gain=0.8))
        if not leve:
            ev.append(dict(t=t, inst="timpani", pitch=nota[0][:-1] + "2", dur=1.0, vel=0.3, pan=0, gain=0.55))
        t += 3.84
        i += 1
    # Motivo de piano a abrir cada capítulo.
    for k, p in enumerate([prog[0][2], prog[0][1].replace("2", "4").replace("3", "4")]):
        ev.append(dict(t=t0 + 0.15 + k * 0.48, inst="upright", pitch=p, dur=1.8, vel=0.36, pan=-0.15, gain=0.6))
fi = max(0.0, C["dur"] - 8.0)
acorde(fi, DUR - fi, ["B4", "E5"], "violins", 0.22, ataque=1.6, gain=0.6)
acorde(max(0.0, C["dur"] - 10), 10, ["E2", "B2"], "contrabass", 0.36, ataque=0.8, gain=0.8)

ev = [e for e in ev if e["t"] < DUR]
print("eventos", len(ev), flush=True)
musica = S.render(ev, DUR, master=False)[:N]
if len(musica) < N:
    musica = np.pad(musica, ((0, N - len(musica)), (0, 0)))
ir = lp(hp(noise(2.0) * np.exp(-t_(2.0) / 0.5), 180), 4200)
ir /= np.sqrt((ir**2).sum())
for c in range(2):
    musica[:, c] += fftconvolve(musica[:, c], np.roll(ir, c * 311), mode="full")[:N] * 0.3
musica *= np.interp(np.arange(N) / SR, [0, 0.2, DUR - 2.2, DUR - 0.1], [0.75, 1.0, 1.0, 0.0])[:, None]

# ---------- efeitos: cada um nasce de um elemento da configuração ----------
fx = np.zeros((N, 2), np.float32)


def varrer(t0, d=0.9, nivel=0.14):
    n = noise(d)
    add(fx, (hp(lp(n, 3400), 240) * np.sin(np.linspace(0, np.pi, len(n))) ** 2).astype(np.float32), float(t0), nivel, 0)


def pancada(t0, f=58, nivel=0.3, d=1.4):
    x = np.sin(2 * np.pi * f * t_(d) * (1 - 0.06 * t_(d))) * env_exp(d, 0.42) + 0.25 * hp(noise(d), 80) * env_exp(d, 0.05)
    add(fx, lp(x, 600).astype(np.float32), float(t0), nivel, 0)


def pop(t0, nivel=0.045):
    d = 0.09
    tt = t_(d)
    add(fx, (np.sin(2 * np.pi * (620 - 2600 * tt) * tt) * env_exp(d, 0.03)).astype(np.float32), float(t0), nivel, 0.0)


def etiqueta(t0):
    d = 0.06
    add(fx, (lp(hp(noise(d), 1500), 6000) * env_exp(d, 0.015)).astype(np.float32), float(t0), 0.05, 0.0)


def buzina(t0):
    for k in range(2):
        d = 0.15
        x = np.sign(np.sin(2 * np.pi * 145 * t_(d))) * env_exp(d, 0.2) * np.clip(t_(d) / 0.01, 0, 1)
        add(fx, lp(x, 1400).astype(np.float32), float(t0 + k * 0.19), 0.07, 0.0)


def duplo(t0):
    for k, f in enumerate([880, 660]):
        d = 0.11
        add(fx, (np.sin(2 * np.pi * f * t_(d)) * env_exp(d, 0.06)).astype(np.float32), float(t0 + k * 0.1), 0.06, 0.0)


def carimbo(t0):
    d = 0.16
    add(fx, norm(lp(hp(noise(d), 200), 2600) * env_exp(d, 0.03), 1.0).astype(np.float32), float(t0), 0.24, 0.0)
    pancada(t0, 62, 0.26, 0.6)


lista = []
ATRASO = 1 / 30  # o pico do som cai um fotograma depois da imagem
for x in C["icones"] + C.get("icones2", []):
    lista.append(("alerta" if x["tipo"] == "pergunta" else "carimbo" if x["tipo"] == "veto" else "pop", x["de"]))
for x in C["miniaturas"]:
    lista.append(("varre" if len(x["caminho"]) > 2 else "pop", x["de"]))
for x in C["simbolos"]:
    lista.append(({"carimbo": "carimbo", "neither": "carimbo", "proibido": "proibido", "pergunta": "alerta"}.get(x["tipo"], "pop"), x["de"]))
for x in C.get("pinos", []):
    lista.append(("pop", x["de"] + 0.25))
for x in C.get("cartoes", []) + C.get("janelasD", []):
    lista.append(("etiqueta", x["de"]))
for x in C.get("retratos", []):
    lista.append(("varre_curto", x["de"]))
for x in C["chips"] + C.get("chips2", []):
    lista.append(("etiqueta", x["de"]))
for x in C["pessoas"] + C.get("pessoas2", []) + C["telefones"] + C.get("duplos", []) + C.get("plenarios", []):
    lista.append(("varre_curto", x["de"]))
lista.sort(key=lambda e: e[1])
ACOES = dict(pop=pop, proibido=buzina, alerta=duplo, carimbo=carimbo, etiqueta=etiqueta, varre=lambda t0: varrer(t0, 0.9, 0.12),
             varre_curto=lambda t0: varrer(t0, 0.6, 0.1))
PESO = dict(carimbo=5, proibido=4, alerta=3, varre=2, varre_curto=2, pop=1, etiqueta=0)
# Desbaste: no máximo 3 sons por segundo; num empate ganha a acção mais significativa.
feitos = []
for nome, t0 in sorted(lista, key=lambda e: (-PESO[e[0]], e[1])):
    if sum(1 for f in feitos if abs(f - t0) < 0.5) >= 1 and PESO[nome] < 3:
        continue
    if sum(1 for f in feitos if abs(f - t0) < 1.0) >= 3:
        continue
    feitos.append(t0)
    ACOES[nome](t0 + ATRASO)
print("efeitos", len(feitos), "de", len(lista))
# Viagens de câmara grandes e começo de cada poder.
for a, b in zip(C["camera"], C["camera"][1:]):
    if abs(a["lon"] - b["lon"]) > 15 or abs(a["r"] - b["r"]) > 1200:
        varrer(a["t"], 1.0, 0.15)
pancada(0.05, 52, 0.22)
# 2 Jan 2027, modelo «uma pergunta»: o choque ouve-se; cada explosão tem uma pancada grave e um sopro curto
if C.get("aberturaD") and C["aberturaD"].get("de"):
    for x in C.get("impactos", []):
        pancada(x["t"], 46, 0.5, 1.8)
        varrer(x["t"], 0.7, 0.16)

# ---------- voz e mistura (níveis das regras: música ~11 LU abaixo, efeitos ~13 LU abaixo) ----------
voz, sr = sf.read(AQUI / "narracao.wav", always_2d=False)
voz = soxr.resample(voz.astype(np.float32), sr, SR)
voz = compress(hp(voz, 90), thr=0.16, ratio=3.0, att=0.005, rel=0.12).astype(np.float32)
voz = voz / np.abs(voz).max() * 0.86
v = np.zeros(N, np.float32)
v[: min(N, len(voz))] = voz[: min(N, len(voz))]
env = np.sqrt(np.maximum(uniform_filter1d(v**2, int(0.25 * SR)), 0))
falando = uniform_filter1d((env > 0.012).astype(np.float32), int(0.35 * SR))
rms = lambda x: float(np.sqrt(np.mean(x**2) + 1e-12))  # noqa: E731
mv = musica * (1.0 - 0.45 * falando)[:, None]
mv *= rms(v[np.abs(v) > 0.01]) * 10 ** (-11 / 20) / max(rms(mv), 1e-6)
mix = mv + fx * 0.5
mix[:, 0] += v
mix[:, 1] += v
for c in range(2):
    mix[:, c] = limit(mix[:, c].astype(np.float64), 0.95)
sf.write(AQUI / "mix.wav", mix, SR, subtype="PCM_24")
sf.write(AQUI / "stem_musica.wav", mv, SR, subtype="PCM_16")
sf.write(AQUI / "stem_efeitos.wav", fx * 0.5, SR, subtype="PCM_16")
print("pico", round(float(np.abs(mix).max()), 3), "voz rms", round(rms(v[np.abs(v) > 0.01]), 4), "música rms", round(rms(mv), 4), "fx rms", round(rms(fx * 0.5), 4))
