"""DY01 — prepara uma edição do GlobeShift Daily a partir de dia.json (regras §14).

Escreve:
  narracao.txt     texto para a voz (capítulos '#', grafias fonéticas aplicadas, sem asteriscos)
  legendas.json    por frase, as palavras como aparecem no ecrã e se vão a vermelho (*palavra*)
  mapa_frases.json índice da 1.ª frase de cada história
E traz as bandeiras (flagcdn) e as fotos (biblioteca episodios/_FOTOS) que a edição usa.
Uso: python daily.py [dia.json]"""
import json
import re
import shutil
import sys
import urllib.request
from pathlib import Path

AQUI = Path(__file__).parent
DIA = json.load(open(AQUI / (sys.argv[1] if len(sys.argv) > 1 else "dia.json"), encoding="utf-8"))
INFO = json.load(open(AQUI / "dados" / "paises_info.json", encoding="utf-8"))
FOTOS = AQUI.parent / "_FOTOS"
VOZ = DIA.get("voz", {})


def _mesmo_n(a, b):
    """10 Dez: a grafia fonética tem de manter o número de palavras (legendas palavra a palavra). Se a IA escreveu
    «Mar-a-Lago» → «Mar ah Lah go», junta-se com hífenes por grupos: «Mar-ah-Lah-go»."""
    na, pb = len(a.split()), b.split()
    if len(pb) == na or not pb:
        return b
    if len(pb) < na:
        return b                                    # menos palavras: deixa (a validação avisa)
    k, r = divmod(len(pb), na)
    out, i = [], 0
    for j in range(na):
        n = k + (1 if j < r else 0)
        out.append("-".join(pb[i:i + n]))
        i += n
    return " ".join(out)


def voz(frase):
    s = frase.replace("*", "")
    for a, b in VOZ.items():
        s = re.sub(rf"\b{re.escape(a)}\b", _mesmo_n(a, b), s)
    return s


def palavras(frase):
    out = []
    for w in frase.split():
        out.append(dict(w=w.replace("*", ""), red="*" in w))
    return out


linhas, leg, mapa = ["# abertura", voz(DIA["abertura"])], [palavras(DIA["abertura"])], {}
k = 1
for i, h in enumerate(DIA["historias"]):
    linhas.append(f"# h{i}")
    mapa[h["id"]] = k
    for f in h["frases"]:
        v = voz(f)
        if len(v.split()) != len(f.split()):      # 13 Dez: nunca parar; usa a grafia escrita
            print(f"AVISO voz: grafia fonética ignorada em {f[:60]!r}"); v = f.replace("*", "")
        linhas.append(v); leg.append(palavras(f)); k += 1
linhas += ["# fecho", DIA["fecho"]]
leg.append(palavras(DIA["fecho"]))
mapa["_fecho"] = k
(AQUI / "narracao.txt").write_text("\n".join(linhas) + "\n", encoding="utf-8")
json.dump(leg, open(AQUI / "legendas.json", "w", encoding="utf-8"), ensure_ascii=False)
json.dump(mapa, open(AQUI / "mapa_frases.json", "w", encoding="utf-8"))

# bandeiras usadas
isos = set()
for h in DIA["historias"]:
    for c in h.get("paises", []) + h.get("bandeirinhas", []):
        if c.get("modo", "bandeira") == "bandeira":
            isos.add(INFO[c["pais"]]["iso2"])
pasta = AQUI / "dados" / "bandeiras"
pasta.mkdir(parents=True, exist_ok=True)
for iso in sorted(isos):
    f = pasta / f"{iso}.png"
    if not f.exists():
        req = urllib.request.Request(f"https://flagcdn.com/w640/{iso}.png", headers={"User-Agent": "GlobeShiftVideoTool/1.0"})
        f.write_bytes(urllib.request.urlopen(req, timeout=60).read())
# fotos usadas
lib = json.load(open(FOTOS / "fotos.json", encoding="utf-8"))
usadas = {r["foto"] for h in DIA["historias"] for r in h.get("retratos", [])} | {h["janela"]["foto"] for h in DIA["historias"] if h.get("janela", {}).get("foto")}
_fora = {q for q in usadas if q not in lib or not (FOTOS / f"{q}.png").exists()}
if _fora:                                         # 13 Dez: foto sem licença registada sai do vídeo em vez de parar o motor
    print(f"AVISO fotos fora da biblioteca, retiradas: {sorted(_fora)}")
    for h in DIA["historias"]:
        if h.get("retratos"):
            h["retratos"] = [r for r in h["retratos"] if r["foto"] not in _fora]
        if h.get("janela", {}).get("foto") in _fora:
            h["janela"].pop("foto", None)
    usadas -= _fora
for q in usadas:
    shutil.copy(FOTOS / f"{q}.png", AQUI / "dados" / "fotos" / f"{q}.png")
n = sum(len(f.split()) for l in linhas if not l.startswith("#") for f in [l])
print("frases", k + 1, "palavras", n, "bandeiras", sorted(isos), "fotos", sorted(usadas))
