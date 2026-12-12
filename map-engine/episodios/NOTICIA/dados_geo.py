"""DY01: todos os países do Natural Earth (admin-0, 10m simplificado), por código ADM0_A3, para o Daily.
Também guarda paises_info.json: nome, ISO-2 (para a bandeira) e centróide."""
import json
from pathlib import Path
from shapely.geometry import mapping, shape

NE = Path.home() / ".cache/mapcast/natural-earth"
AQUI = Path(__file__).parent
out, info = {}, {}
for f in json.load(open(NE / "ne_10m_admin_0_countries.geojson", encoding="utf-8"))["features"]:
    pr = f["properties"]
    a3 = pr["ADM0_A3"]
    g = shape(f["geometry"]).simplify(0.02, preserve_topology=True)
    if g.is_empty:
        continue
    gm = mapping(g)
    cs = gm["coordinates"] if gm["type"] == "MultiPolygon" else [gm["coordinates"]]
    # só os anéis exteriores com área visível
    polis = []
    for poli in cs:
        anel = poli[0]
        if len(anel) >= 4:
            polis.append([[[round(x, 3), round(y, 3)] for x, y in anel]])
    out[a3] = polis
    iso2 = pr.get("ISO_A2_EH") if pr.get("ISO_A2") in (None, "-99") else pr["ISO_A2"]
    gg = shape(f["geometry"])
    c = (max(gg.geoms, key=lambda q: q.area) if gg.geom_type == "MultiPolygon" else gg).representative_point()
    info[a3] = dict(nome=pr["NAME"], iso2=(iso2 or "").lower(), lat=round(c.y, 3), lon=round(c.x, 3))
    if a3 == "TWN": info[a3]["iso2"] = "tw"       # 11 Dez: o Natural Earth dá "CN-TW" e o flagcdn responde 404
json.dump(out, open(AQUI / "dados" / "estados.json", "w", encoding="utf-8"), separators=(",", ":"))
json.dump(info, open(AQUI / "dados" / "paises_info.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(out), "países", round((AQUI / "dados" / "estados.json").stat().st_size / 1e6, 2), "MB")
print({k: info[k] for k in ("USA", "IRN", "FRA", "NOR", "KOS")})
