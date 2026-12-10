"""Capa 1080x1920 do GlobeShift: fotograma limpo do motor (sem cabeçalho, legendas, chips, créditos) + 3 linhas de texto.
Uso: python capa_gs.py <pasta_ep> <t> <saida.png> "<PÍLULA>" "<AMARELO>" "<BRANCO>"
"""
import json
import shutil
import subprocess
import sys
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ep, t, saida, pilula, amarelo, branco = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]), *sys.argv[4:7]
cfg = ep / "cfg.json"
shutil.copy(cfg, ep / "cfg_completo.json")
c = json.load(open(cfg, encoding="utf-8"))
for k in ("cabecalhos", "legendas", "chips", "creditos", "apelos2"):
    c[k] = []
json.dump(c, open(cfg, "w", encoding="utf-8"), ensure_ascii=False)
try:
    subprocess.run(["node", "render.mjs", "quadros", t, t], cwd=ep, check=True, env={**__import__("os").environ, "ANGULO": "gpu"}, capture_output=True)
finally:
    shutil.copy(ep / "cfg_completo.json", cfg)
img = Image.open(ep / "diag" / "q00.jpg").convert("RGBA")

FONTE = str(ep / "fonts" / "Montserrat.ttf")


def fonte(tam):
    f = ImageFont.truetype(FONTE, tam)
    try:
        f.set_variation_by_name("Black")
    except Exception:
        try:
            f.set_variation_by_axes([900])
        except Exception:
            pass
    return f


W = 1080
# leve escurecimento no topo para o texto
grad = Image.new("L", (1, 1920))
for y in range(1920):
    grad.putpixel((0, y), int(150 * max(0, 1 - y / 700)))
img.alpha_composite(Image.merge("RGBA", [Image.new("L", (W, 1920), 0)] * 3 + [grad.resize((W, 1920))]))
d = ImageDraw.Draw(img)


def ajusta(txt, tam, maxw):
    while d.textlength(txt, font=fonte(tam)) > maxw:
        tam -= 4
    return fonte(tam)


def contornado(txt, y, cor, tam):
    f = ajusta(txt, tam, 960)
    w = d.textlength(txt, font=f)
    x = (W - w) / 2
    sombra = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sombra).text((x + 4, y + 8), txt, font=f, fill=(0, 0, 0, 200))
    img.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(6)))
    d.text((x, y), txt, font=f, fill=cor, stroke_width=10, stroke_fill=(10, 12, 16))


# pílula vermelha
f = fonte(52)
w = d.textlength(pilula, font=f)
d.rounded_rectangle([(W - w) / 2 - 30, 150, (W + w) / 2 + 30, 230], radius=14, fill=(216, 52, 58))
d.text(((W - w) / 2, 160), pilula, font=f, fill="white")
contornado(amarelo, 270, (255, 204, 64), 104)
contornado(branco, 390, (255, 255, 255), 104)
img.convert("RGB").save(saida)
print("capa", saida)
