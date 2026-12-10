"""DY01: textura global para o Daily (qualquer região do mundo).
terra.jpg  mundo inteiro 8192x4096, NASA Blue Marble Next Generation (GIBS, domínio público), z5.
Os mosaicos ficam em cache em D:/Cache_C/tiles."""
import io, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

AQUI = Path(__file__).parent
CACHE = Path(os.environ.get("GS_TILES", "D:/Cache_C/tiles"))   # nuvem: GS_TILES
GIBS = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg"


def tile(url, nome, z, x, y):
    f = CACHE / nome / str(z) / str(x) / f"{y}.jpg"
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(url.format(z=z, x=x, y=y), headers={"User-Agent": "GlobeShiftVideoTool/1.0"})
        for k in range(5):
            try:
                f.write_bytes(urllib.request.urlopen(req, timeout=60).read()); break
            except OSError:
                if k == 4: raise
    return np.asarray(Image.open(f).convert("RGB"))


def global_(z=5, largura=8192):
    n = 2 ** z
    pares = [(x, y) for y in range(n) for x in range(n)]
    with ThreadPoolExecutor(12) as ex:
        ts = list(ex.map(lambda p: tile(GIBS, "bluemarble", z, *p), pares))
    mos = np.vstack([np.hstack(ts[r * n:(r + 1) * n]) for r in range(n)])
    H = largura // 2
    lon = np.linspace(-180, 180, largura, endpoint=False) + 180 / largura
    lat = np.linspace(90, -90, H, endpoint=False) - 90 / H
    latc = np.clip(lat, -85.05, 85.05)
    my = (1 - np.arcsinh(np.tan(np.radians(latc))) / math.pi) / 2 * n * 256
    mx = (lon + 180) / 360 * n * 256
    img = mos[np.clip(my.astype(int), 0, mos.shape[0] - 1)[:, None], np.clip(mx.astype(int), 0, mos.shape[1] - 1)[None, :]]
    Image.fromarray(img).save(AQUI / "dados" / "terra.jpg", quality=90)
    print("terra.jpg", img.shape, len(pares), "mosaicos")


EOX = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"


def recorte(url, nome, z, lon0, lon1, lat0, lat1, largura, saida):
    m = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2 ** z
    tx0, tx1 = int((lon0 + 180) / 360 * 2 ** z), int((lon1 + 180) / 360 * 2 ** z)
    ty0, ty1 = int(m(lat1)), int(m(lat0))
    pares = [(x, y) for y in range(ty0, ty1 + 1) for x in range(tx0, tx1 + 1)]
    with ThreadPoolExecutor(12) as ex:
        ts = list(ex.map(lambda p: tile(url, nome, z, *p), pares))
    w = tx1 - tx0 + 1
    mos = np.vstack([np.hstack(ts[r * w:(r + 1) * w]) for r in range(ty1 - ty0 + 1)])
    altura = max(16, int(largura * (lat1 - lat0) / (lon1 - lon0)))
    lon = np.linspace(lon0, lon1, largura); lat = np.linspace(lat1, lat0, altura)
    px = ((lon + 180) / 360 * 2 ** z - tx0) * 256
    py = (np.array([m(a) for a in lat]) - ty0) * 256
    img = mos[np.clip(py.astype(int), 0, mos.shape[0] - 1)[:, None], np.clip(px.astype(int), 0, mos.shape[1] - 1)[None, :]]
    Image.fromarray(img).save(AQUI / "dados" / saida, quality=90)
    print(saida, img.shape, "z", z, len(pares), "mosaicos")


def detalhes():
    """Texturas de pormenor (Sentinel-2 cloudless, EOX, CC BY 4.0) para as 2 zonas de zoom mais forte da edição."""
    import json
    dia = json.load(open(AQUI / "dia.json", encoding="utf-8"))
    caixas = []
    vistas = sorted([h["vista"] for h in dia["historias"]] + dia.get("zooms", []), key=lambda v: -v["r"])
    for v in vistas:
        if v["r"] < 4500:
            continue
        dl = math.degrees(700 / v["r"]) / math.cos(math.radians(v["lat"])); da = math.degrees(1100 / v["r"])
        b = [v["lon"] - dl, v["lon"] + dl, v["lat"] - da, v["lat"] + da]
        for c in caixas:                                   # junta zonas que se sobrepõem
            if not (b[1] < c[0] or b[0] > c[1] or b[3] < c[2] or b[2] > c[3]):
                c[:] = [min(c[0], b[0]), max(c[1], b[1]), min(c[2], b[2]), max(c[3], b[3])]; break
        else:
            caixas.append(b)
    caixas = caixas[:2]
    saidas = []
    for i, (lon0, lon1, lat0, lat1) in enumerate(caixas):
        z = min(12, max(7, math.ceil(math.log2(4096 / 256 * 360 / (lon1 - lon0)))))
        recorte(EOX, "s2c2016", z, lon0, lon1, lat0, lat1, 4096, ["regiao.jpg", "detalhe.jpg"][i])
        saidas.append([round(lon0, 4), round(lat1, 4), round(lon1 - lon0, 4), round(lat1 - lat0, 4)])
    json.dump(saidas, open(AQUI / "dados" / "detalhes.json", "w"))
    print("detalhes", saidas)


if __name__ == "__main__":
    if "detalhes" in sys.argv:
        detalhes()
    else:
        global_()
