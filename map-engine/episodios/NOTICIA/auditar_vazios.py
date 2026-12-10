"""Lista intervalos sem nenhuma ilustração em cena (só mapa, título e legenda)."""
import json
c = json.load(open("cfg.json", encoding="utf-8"))
ev = []
for k in ["icones", "icones2", "chips", "chips2", "pessoas", "pessoas2", "plenarios", "relogios", "duplos", "cronologias", "telefones", "numeros", "simbolos", "arcosGeo", "fluxos", "apelos2"]:
    for x in c.get(k, []):
        ev.append((x.get("de", x.get("tEntra", 0)), x.get("ate", c["dur"])))
t, vazio, ini = 0.0, [], None
while t < c["dur"] - 20:
    on = any(a <= t < b for a, b in ev)
    if not on and ini is None: ini = t
    if on and ini is not None:
        if t - ini >= 1.5: vazio.append((round(ini, 2), round(t, 2)))
        ini = None
    t += 0.1
for a, b in vazio: print(f"{a:7.2f}–{b:7.2f}  ({b - a:.1f} s)")
print("total vazio", round(sum(b - a for a, b in vazio), 1), "s")
