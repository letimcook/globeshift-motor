"""Fotos automáticas (8 Dez 2026): quando a notícia nomeia alguém que não está em _FOTOS, procura a foto da
página Wikipedia dessa pessoa, aceita-a SÓ com licença livre do Commons (CC0, domínio público, CC BY, CC BY-SA),
recorta a pessoa (modelo u2net_human_seg, local, em D:\\Caches\\u2net) e guarda-a em _FOTOS com o crédito,
para todos os vídeos seguintes. Sem licença livre ou sem recorte limpo → None (o vídeo avança sem foto e avisa).

Uso solto:  python fotos_auto.py "Mark Rutte" "Secretary General of NATO"
"""
import html
import io
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

AQUI = Path(__file__).resolve().parent
FOTOS = AQUI.parent / "_FOTOS"
MODELO = Path(os.environ.get("U2NET_HOME", r"D:\Caches\u2net")) / "u2net_human_seg.onnx"
UA = {"User-Agent": "GlobeShiftVideoTool/1.0"}
LIVRES = re.compile(r"^(cc0|public domain|pd\b|cc[ -]by(-sa)?[ -]?\d|cc[ -]by(-sa)?$|attribution|no restrictions)", re.I)


def _json(url):
    req = urllib.request.Request(url, headers=UA)
    return json.loads(urllib.request.urlopen(req, timeout=40).read().decode("utf-8"))


def _limpa_html(t):
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", t or ""))).strip()


def procurar(pessoa):
    """(url da imagem, crédito, descrição) com licença livre, ou None."""
    try:
        s = _json("https://en.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(pessoa.replace(" ", "_")))
    except Exception:
        return None
    if s.get("type") == "disambiguation" or not s.get("originalimage"):
        return None
    # a página tem de ser desta pessoa: o título contém o apelido
    if pessoa.split()[-1].lower() not in s.get("title", "").lower():
        return None
    ficheiro = urllib.parse.unquote(s["originalimage"]["source"].split("?")[0].rsplit("/", 1)[-1])
    q = ("https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata"
         "&iiurlwidth=960&titles=" + urllib.parse.quote("File:" + ficheiro))
    try:
        pags = _json(q)["query"]["pages"]
    except Exception:
        return None
    info = next(iter(pags.values())).get("imageinfo")
    if not info:
        return None  # ficheiro local da Wikipedia (normalmente «fair use») → não serve
    meta = info[0].get("extmetadata", {})
    lic = _limpa_html(meta.get("LicenseShortName", {}).get("value", ""))
    if meta.get("NonFree", {}).get("value") or not LIVRES.search(lic):
        return None
    autor = _limpa_html(meta.get("Artist", {}).get("value", "")) or "Wikimedia Commons"
    autor = autor[:60]
    return info[0].get("thumburl") or info[0]["url"], f"{autor}, {lic}", s.get("description", "")


def recortar(dados):
    """PNG RGBA da pessoa recortada, ou None se o recorte não for limpo."""
    import numpy as np
    import onnxruntime as ort
    from PIL import Image
    if not MODELO.exists():
        return None
    im = Image.open(io.BytesIO(dados)).convert("RGB")
    x = np.asarray(im.resize((320, 320), Image.LANCZOS), dtype=np.float32)
    x = x / max(x.max(), 1e-6)
    x = (x - np.array([0.485, 0.456, 0.406], dtype=np.float32)) / np.array([0.229, 0.224, 0.225], dtype=np.float32)
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    sess = ort.InferenceSession(str(MODELO), providers=["CPUExecutionProvider"])
    m = sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]
    m = (m - m.min()) / max(m.max() - m.min(), 1e-6)
    mask = Image.fromarray((m * 255).astype("uint8")).resize(im.size, Image.LANCZOS)
    a = np.asarray(mask)
    frac = (a > 128).mean()
    if not 0.08 < frac < 0.9:
        return None  # sem pessoa clara ou fundo inteiro apanhado
    out = im.convert("RGBA")
    out.putalpha(mask)
    caixa = Image.fromarray(((a > 40) * 255).astype("uint8")).getbbox()
    out = out.crop(caixa)
    if out.height > 1200:
        out = out.resize((round(out.width * 1200 / out.height), 1200), Image.LANCZOS)
    buf = io.BytesIO()
    out.save(buf, "PNG")
    return buf.getvalue()


def chave_de(pessoa):
    return re.sub(r"[^a-z0-9]+", "_", pessoa.lower()).strip("_")


def obter(pessoa, cargo=""):
    """Chave em _FOTOS (já existente ou criada agora), ou None."""
    lib_f = FOTOS / "fotos.json"
    lib = json.load(open(lib_f, encoding="utf-8"))
    chave = chave_de(pessoa)
    if chave in lib and (FOTOS / f"{chave}.png").exists():
        return chave
    achado = procurar(pessoa)
    if not achado:
        return None
    url, cred, desc = achado
    try:
        dados = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        png = recortar(dados)
    except Exception:
        return None
    if not png:
        return None
    (FOTOS / f"{chave}.png").write_bytes(png)
    lib[chave] = dict(nome=pessoa, cargo=cargo or desc, cred=cred, auto=True, origem=url)
    json.dump(lib, open(lib_f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    return chave


if __name__ == "__main__":
    print(obter(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else ""))
