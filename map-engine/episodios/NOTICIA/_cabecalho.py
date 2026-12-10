"""Gera o cfg.json do V11 longo (16:9): cada acontecimento nasce do instante da palavra falada.

Os tempos vêm de duas fontes: o início exacto de cada frase (síntese da voz) e as palavras do whisper,
alinhadas com o texto do roteiro. Legendas e marcas usam p(frase, palavra)."""
import difflib
import json
import re
from pathlib import Path

AQUI = Path(__file__).parent
TEMPOS = json.load(open(AQUI / "tempos.json", encoding="utf-8"))
PAL, I, CAPS = TEMPOS["palavras"], TEMPOS["inicios"], TEMPOS["capitulos"]
FALA = TEMPOS["duracao"]

# --- alinhamento texto do roteiro <-> palavras do whisper ---------------------------------------
FRASES = [l.strip() for l in (AQUI / "narracao.txt").read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
TOK = [(k, j, wd) for k, f in enumerate(FRASES) for j, wd in enumerate(f.split())]
hyp = [norm(x["w"]) for x in PAL]
sm = difflib.SequenceMatcher(None, [norm(t[2]) for t in TOK], hyp, autojunk=False)
TT = [None] * len(TOK)
for a, b, n in sm.get_matching_blocks():
    for d in range(n):
        TT[a + d] = PAL[b + d]["s"]
# Primeira palavra de cada frase = início da síntese; o resto interpola entre vizinhos conhecidos.
for i, (k, j, _) in enumerate(TOK):
    if j == 0:
        TT[i] = TT[i] if TT[i] is not None and abs(TT[i] - I[k]) < 0.6 else I[k] + 0.03
for i in range(len(TOK)):
    if TT[i] is None:
        b = next((q for q in range(i + 1, len(TOK)) if TT[q] is not None), None)
        TT[i] = TT[i - 1] + 0.25 if b is None else TT[i - 1] + (TT[b] - TT[i - 1]) / (b - i + 1)


def p(k, frag, n=1):
    """Instante da n-ésima palavra da frase k que começa por frag."""
    vistos = 0
    for i, (kk, j, wd) in enumerate(TOK):
        if kk == k and norm(wd).startswith(norm(frag)):
            vistos += 1
            if vistos == n:
                return round(TT[i], 2)
    raise ValueError((k, frag))


F = lambda k: round(I[k], 2)  # início da frase k
FIM_F = lambda k: round((I[k + 1] if k + 1 < len(I) else FALA) - 0.12, 2)

# --- legendas automáticas: pedaços curtos, números por extenso passam a algarismos ------------------
UN = dict(zero=0, one=1, two=2, three=3, four=4, five=5, six=6, seven=7, eight=8, nine=9, ten=10, eleven=11, twelve=12, thirteen=13,
          fourteen=14, fifteen=15, sixteen=16, seventeen=17, eighteen=18, nineteen=19, twenty=20, thirty=30, forty=40, fifty=50,
          sixty=60, seventy=70, eighty=80, ninety=90)
PONT = ".,?!:;"


def valor(w):
    w = w.lower().strip(PONT)
    if "-" in w:
        a, b = w.split("-", 1)
        return UN[a] + UN[b] if a in UN and b in UN else None
    return UN.get(w)


def numerar(palavras):
    out, i = [], 0
    while i < len(palavras):
        run = []
        while i + len(run) < len(palavras):
            w = palavras[i + len(run)].lower().strip(PONT)
            if valor(w) is not None or w in ("hundred", "thousand"):
                run.append(palavras[i + len(run)])
                if run[-1][-1] in PONT:
                    break
            else:
                break
        if not run:
            out.append(palavras[i]); i += 1; continue
        cauda = run[-1][-1] if run[-1][-1] in PONT else ""
        ws = [r.lower().strip(PONT) for r in run]
        vs = [valor(x) for x in ws]
        if len(ws) == 2 and None not in vs and vs[0] in (19, 20) and vs[1] < 100:
            n = vs[0] * 100 + vs[1]
        elif len(ws) == 2 and None not in vs and vs[0] < 10 and 10 <= vs[1] < 100:
            n = vs[0] * 100 + vs[1]
        else:
            tot = cur = 0
            for x, v in zip(ws, vs):
                if x == "hundred": cur *= 100
                elif x == "thousand": tot += cur * 1000; cur = 0
                else: cur += v
            n = tot + cur
        out.append(run[0] if len(ws) == 1 and n <= 12 else str(n) + cauda)
        i += len(run)
    return out


LEG = []
for k, f in enumerate(FRASES):
    ws = f.split()
    idx = [i for i, t in enumerate(TOK) if t[0] == k]
    # Orações (cortes na pontuação); as compridas partem-se ao meio.
    oracoes, cur = [], []
    for j, wd in enumerate(ws):
        cur.append(j)
        if wd[-1] in PONT or j == len(ws) - 1:
            oracoes.append(cur); cur = []
    juntas = []
    for o in oracoes:
        # Junta só palavras soltas sem números, para nada aparecer antes de ser dito.
        if juntas and len(o) == 1 and not any(ch.isdigit() for ch in ' '.join(numerar([ws[q] for q in o]))) and len(juntas[-1]) <= 4:
            juntas[-1] += o
        else:
            juntas.append(o)
    pedacos = []
    for o in juntas:
        while len(o) > 5:
            corte = (len(o) + 1) // 2 if len(o) <= 9 else 4
            pedacos.append(o[:corte]); o = o[corte:]
        pedacos.append(o)
    for pd in pedacos:
        txt = " ".join(numerar([ws[q] for q in pd]))
        LEG.append((round(TT[idx[pd[0]]] - 0.03, 2), txt))
