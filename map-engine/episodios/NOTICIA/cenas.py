# NOTICIA (de DY01) — cena genérica do GlobeShift (Daily ou Short de notícia), montada a partir de dia.json (corre dentro de _short20.py).
import math
import re
AVISOS = []

from PIL import ImageFont

DIA = json.load(open(AQUI / "dia.json", encoding="utf-8"))
LEGS = json.load(open(AQUI / "legendas.json", encoding="utf-8"))
MAPA = json.load(open(AQUI / "mapa_frases.json", encoding="utf-8"))
INFO = json.load(open(AQUI / "dados" / "paises_info.json", encoding="utf-8"))
LIB = json.load(open(AQUI.parent / "_FOTOS" / "fotos.json", encoding="utf-8"))
HS = DIA["historias"]
PERGUNTA = DIA.get("modelo") == "pergunta"   # 2 Jan 2027: choque e pergunta primeiro; o cartão «THE LAST 24 HOURS» vem a seguir
CY = 600                                  # centro do mapa no ecrã (metade de cima; cartões em baixo)

paisesD, arcosD, pinos, bandeirinhas, retratos, cartoes, janelasD, legTopo = ([] for _ in range(8))
PECAS_IMG = set()
VOOS, IMPACTOS, MEDIDAS, ROTAS, PECAS, PAREDES = [], [], [], [], [], []

SERIF = ImageFont.truetype(str(AQUI / "fonts" / "SourceSerif4-SemiBold.ttf"), 41)


def linhas_titulo(txt, larg=836):
    ws, ls, cur = f"“{txt}”".split(), [], ""
    for w in ws:
        n = f"{cur} {w}" if cur else w
        if SERIF.getlength(n) > larg and cur:
            ls.append(cur); cur = w
        else:
            cur = n
    return ls + [cur] if cur else ls


def fim_hist(i):
    k1 = MAPA[HS[i + 1]["id"]] if i + 1 < len(HS) else MAPA["_fecho"]
    if PERGUNTA and i == 0:
        k1 = MAPA["_abertura"]
    return round(F(k1) - 0.12, 2)


def tw(i, ref, defeito):
    """Instante de uma referência {palavra, frase (relativa à história), n}."""
    if not ref or not ref.get("palavra"):
        return defeito
    pal = DIA.get("voz", {}).get(ref["palavra"], ref["palavra"])
    pal = re.sub(r"[^\w'-]", "", pal.split()[0]) if pal.split() else pal      # expressões de várias palavras: vale a 1.ª
    try:
        return p(MAPA[HS[i]["id"]] + ref.get("frase", 0), pal, ref.get("n", 1))
    except ValueError:
        AVISOS.append(f"palavra '{ref['palavra']}' não está na frase {MAPA[HS[i]['id']] + ref.get('frase', 0)}: usado o início da cena")
        return defeito


def dist(a, b):
    r = math.pi / 180
    return math.degrees(math.acos(max(-1, min(1, math.sin(a[0] * r) * math.sin(b[0] * r) + math.cos(a[0] * r) * math.cos(b[0] * r) * math.cos((a[1] - b[1]) * r)))))


CANTO = {'us', 'gr', 'au', 'nz', 'my', 'lr', 'tw', 'uy', 'cl', 'to', 'ws', 'fj', 'tv', 'ck', 'nu', 'pr', 'cu', 'mm', 'gb'}
V = lambda v, **k: dict(lat=v["lat"], lon=v["lon"], r=v["r"], cy=v.get("cy", CY), cx=540, **k)

# ---------- abertura ----------
h0 = HS[0]
SHORT = not DIA.get("abertura")           # NOTICIA: sem cartão de data; o gancho é a 1.ª frase e a câmara já voa
ab = dict(lat=h0["ancora"][0] - 8, lon=h0["ancora"][1] - 14, r=470, cy=1000, cx=540)
plano(0, ab)
if SHORT:
    EXTRA = dict()
elif PERGUNTA:
    _ta, _tb = F(MAPA["_abertura"]), F(MAPA[HS[1]["id"]])
    _fe = round(F(MAPA["_fecho"]) - 0.2, 2)
    EXTRA = dict(aberturaD=dict(de=round(_ta - 0.05, 2), ate=round(_tb - 0.35, 2), data=DIA["data"], y=520),
                 pontosD=[dict(de=round(_ta + 0.2, 2), ate=round(_tb + 0.4, 2), pts=[h["ancora"] for h in HS[:4]])],
                 selos=[dict(de=0.25, ate=round(_ta - 0.1, 2), txt=DIA.get("selo", "LAST 24 HOURS")), dict(de=round(_tb + 0.3, 2), ate=_fe, txt=DIA.get("selo", "LAST 24 HOURS"))])
else:
    plano(F(1) - 0.5, dict(ab, lon=ab["lon"] + 9, r=520))
    EXTRA = dict(aberturaD=dict(ate=round(F(1) - 0.35, 2), data=DIA["data"], y=520),
                 pontosD=[dict(de=0.3, ate=round(F(1) + 0.4, 2), pts=[h["ancora"] for h in HS])],
                 selos=[dict(de=round(F(1) + 0.3, 2), ate=round(F(MAPA["_fecho"]) - 0.2, 2), txt=DIA.get("selo", "LAST 24 HOURS"))])
cr(0, "Satellite: NASA Blue Marble · Borders: Natural Earth")

# ---------- histórias ----------
ant_vista, ant_anc = ab, None
for i, h in enumerate(HS):
    k0 = MAPA[h["id"]]
    t0, t1 = F(k0), fim_hist(i)
    vis = V(h["vista"])
    # voo da câmara (com recuo a meio se for longe) e arco vermelho entre as âncoras
    sai = t0 - 0.5 if i else (0.0 if SHORT or PERGUNTA else F(1) - 0.5)
    chega = sai + (1.9 if (ant_anc and dist(ant_anc, h["ancora"]) > 25) or not i else 1.45)
    if SHORT and not i:
        chega = 1.3
    if PERGUNTA and not i:                    # o choque vê-se logo: a câmara já abre perto e só assenta
        chega = 0.9
        ant_vista = dict(vis, r=round(vis["r"] * 0.55))
        cam[:] = []
    if PERGUNTA and i == 1:                   # do lugar do choque para o globo (cartão da série) e daí para a 1.ª notícia
        plano(_ta - 0.35, ant_vista)
        plano(_ta + 0.9, ab)
        ant_vista, ant_anc = dict(ab, lon=ab["lon"] + 6, r=500), None
    RANK = DIA.get("ranking")
    if RANK:                                  # 10 Dez, ref. Mapvix/Aljaz Fink: salto rápido (~0,55 s) entre países, sem recuo a meio
        sai = t0 - 0.28 if i else 0.0
        chega = sai + (0.55 if i else 0.6)
    plano(sai, ant_vista)
    if ant_anc and dist(ant_anc, h["ancora"]) > 25 and not RANK:
        meio = dict(lat=(ant_vista["lat"] + vis["lat"]) / 2, lon=(ant_vista["lon"] + vis["lon"]) / 2, r=min(ant_vista["r"], vis["r"]) * 0.42, cy=CY, cx=540)
        plano((sai + chega) / 2, meio)
    plano(chega, vis)
    plano(t1 - (0.3 if RANK else 0.5), dict(vis, r=round(vis["r"] * (1.09 if RANK else 1.04))))   # ranking: aproximação lenta contínua       # deriva lenta durante a história
    if ant_anc and not SHORT and not DIA.get("encenacao"):      # formato v2 (Short e Daily): sem arcos entre cenas (7 Dez: só pins)
        arcosD.append(dict(a=list(ant_anc), b=list(h["ancora"]), de=round(sai + 0.05, 2), dur=round(chega - sai - 0.1, 2), ate=round(min(t1, chega + 1.6), 2)))
    ant_vista, ant_anc = dict(vis, r=round(vis["r"] * (1.09 if RANK else 1.04))), h["ancora"]

    for c in h.get("paises", []):
        de = tw(i, c, t0 + 0.4)
        paisesD.append(dict(pais=c["pais"], iso2=INFO[c["pais"]]["iso2"], canto=INFO[c["pais"]]["iso2"] in CANTO, modo=c.get("modo", "bandeira"), de=round(de - 0.15, 2), ate=t1, **{k: c[k] for k in ("cor", "borda") if c.get(k)}))
    for c in h.get("pinos", []):
        pinos.append(dict(lat=c["lat"], lon=c["lon"], t1=c["t1"], t2=c.get("t2"), de=round(tw(i, c, t0 + 1.0) - 0.15, 2), ate=t1, **({"lado": c["lado"]} if c.get("lado") else {}), **({"dy": c["dy"]} if c.get("dy") else {})))
    for c in h.get("bandeirinhas", []):
        inf = INFO[c["pais"]]
        bandeirinhas.append(dict(iso2=inf["iso2"], lat=c.get("lat", inf["lat"]), lon=c.get("lon", inf["lon"]), nome=c.get("nome", inf["nome"].upper()), de=round(tw(i, c, t0 + 0.8) - 0.1, 2), ate=t1))
    for c in h.get("retratos", []):
        f = dict(nome=c["nome"], cargo=c.get("cargo", ""), cred=c["cred"]) if c.get("src") else LIB[c["foto"]]
        retratos.append(dict(src=c.get("src") or f"{c['foto']}.png", nome=f["nome"], cargo=c.get("cargo", f["cargo"]).upper(), x=c.get("x", 880), y=c.get("y", 470), r=c.get("r", 84),
                             de=round(tw(i, c, t0 + 1.0) - 0.2, 2), ate=t1, **{k: c[k] for k in ("esc", "topo", "dx") if k in c}))
        cr(tw(i, c, t0 + 1.0), f"Photo: {f['cred']}")
    # cartões-fonte (um ou vários, cada um até ao seguinte)
    cs = h.get("cartoes", [])
    inis = [tw(i, c, t0 + 0.95) for c in cs]
    for j, c in enumerate(cs):
        de, ate = inis[j], (inis[j + 1] - 0.05 if j + 1 < len(cs) else t1)
        k1 = MAPA[HS[i + 1]["id"]] if i + 1 < len(HS) else MAPA["_fecho"]
        hl_fim = tw(i, c.get("hl_ate"), F(min(k0 + 1, k1)) - 0.25) if c.get("hl_ate") else (F(k0 + 1) - 0.25 if k0 + 1 < k1 else t1 - 0.4)
        if j:
            hl_fim = ate - 0.4
        ls = linhas_titulo(c["titulo"])
        alt = 62 + 34 + len(ls) * 52 + 58
        cartoes.append(dict(fonte=c["fonte"], data=c["data"], titulo=c["titulo"], etiqueta=c.get("etiqueta"), de=round(de, 2), ate=round(ate, 2),
                            hl=[round(de + 0.35, 2), round(max(de + 1.0, hl_fim), 2)], y=1000, tEtq=round(tw(i, c.get("etq_em"), de + 0.8), 2), _alt=alt))
    jn = h.get("janela")
    im = h.get("imagem")
    if im and cartoes:
        y_t = 1000 + max(c["_alt"] for c in cartoes if c["de"] >= t0 - 0.1 and c["ate"] <= t1 + 0.1) + 22
        if 1712 - y_t - 52 < 220:   # manchete muito longa: não cabe uma foto legível por baixo → sem imagem
            print(f"AVISO imagem de {h['id']} sem espaço por baixo da manchete — retirada")
            im = None
    if im and cartoes:
        # 25 Dez (opção A): foto ou satélite de licença livre, com crédito e licença sempre à vista
        alt_i = max(c["_alt"] for c in cartoes if c["de"] >= t0 - 0.1 and c["ate"] <= t1 + 0.1)
        de_i = tw(i, im, (inis[0] if inis else t0 + 0.95) + 0.45)
        ate_i = t1 if not jn else round(de_i + max(2.6, (t1 - de_i) / 2), 2)
        y_i = 1000 + alt_i + 22
        janelasD.append(dict(tipo="imagem", src=im["src"], rotulo=im.get("rotulo", "ARCHIVE PHOTO").upper(),
                             canto=(im.get("canto") or "").upper(), cred=im["cred"], fx=im.get("fx", 0.5), fy=im.get("fy", 0.5),
                             de=round(de_i, 2), ate=ate_i, y=y_i, h=im.get("h", min(440, 1712 - y_i - 52))))
        cr(de_i, f"Image: {im['cred']}")
        if jn:
            jn = dict(jn, palavra=None, frase=None)
            inis = [ate_i + 0.1 - 0.35]
    if jn and cartoes:
        alt_max = max(c["_alt"] for c in cartoes if c["de"] >= t0 - 0.1 and c["ate"] <= t1 + 0.1)
        de = tw(i, jn, (inis[0] if inis else t0 + 0.95) + 0.35)
        janelasD.append(dict(jn, de=round(de, 2), ate=t1, y=1000 + alt_max + 22, h=jn.get("h", min(300, 1560 - (1000 + alt_max + 22) - 52)),
                             **({"src": f"{jn['foto']}.png"} if jn.get("foto") else {})))
        for pc in jn.get("pecas", []):
            PECAS_IMG.add(pc["img"])
            if pc.get("explode"):
                PECAS_IMG.update({"explosao", "fumo"})
    # acção no mapa (camada32): voos, impactos, medidas, rotas, com tempos por palavra
    for v in h.get("voos", []):
        de = tw(i, v, t0 + 1.0)
        VOOS.append(dict(img=v["img"], caminho=v["caminho"], de=round(de, 2), chega=round(de + v.get("dur", 2.5), 2), ate=round(min(t1, de + v.get("dur", 2.5) + v.get("fica", 1.5)), 2), l=v.get("l", 70),
                         linear=v.get("linear", False), fica=True, escape=v.get("escape", False), alfaRasto=v.get("rasto", 0.0), trilho=v.get("trilho"), largTrilho=v.get("largTrilho", 2.4)))
        PECAS_IMG.add(v["img"])
    for x in h.get("impactos", []):
        de = t0 + x["em"] if x.get("em") else tw(i, x, t0 + 1.5)
        IMPACTOS.append(dict(lat=x["lat"], lon=x["lon"], t=round(de, 2), ate=t1, **({"fica": True} if PERGUNTA else {}), e=x.get("e", 0.7), fogo=x.get("fogo", True)))
        PECAS_IMG.update({"explosao", "fumo", "fogo"})
    for x in h.get("medidas", []):
        MEDIDAS.append(dict(a=x["a"], b=x["b"], de=round(tw(i, x, t0 + 1.2), 2), ate=t1, txt=x["txt"], txtDy=x.get("txtDy", -40)))
    for x in h.get("rotas", []):
        ROTAS.append(dict(pts=x["pts"], de=round(tw(i, x, t0 + 1.0), 2), ate=t1, cor=x.get("cor", "#ffffff"), larg=x.get("larg", 4), dur=x.get("dur", 1.4), suave=True, alfa=0.9, **({"txt": x["txt"]} if x.get("txt") else {})))
    cr(t0, h.get("creditos", "Satellite: NASA Blue Marble · Borders: Natural Earth · Flags: flagcdn"))

# ---------- fecho ----------
kf = MAPA["_fecho"]
glob = dict(lat=ant_anc[0] - 5, lon=ant_anc[1], r=470, cy=1000, cx=540)
plano(F(kf) - 0.45, ant_vista)
plano(F(kf) + 1.4, glob)
plano(DUR, dict(glob, r=500))
apelos2.append(dict(x=540, y=1180, e=1.3, tEntra=F(kf) - 0.05, tLike=p(kf, "Like"), tSub=p(kf, "subscribe"), ate=DUR + 1))
EXTRA["fechoD"] = dict(de=round(F(kf) + 0.2, 2), ate=DUR + 1, **({"sub": "GEOPOLITICS ON THE MAP"} if SHORT else {}))
cr(F(kf), ("GlobeShift" if SHORT else "GlobeShift Daily") + " · Satellite: NASA Blue Marble")

# ---------- encenação por frase (formato v2) ----------
exec(open(AQUI / "cenas_frases.py", encoding="utf-8").read())

# ---------- legenda de topo: 2–4 palavras, palavras-chave a vermelho ----------
for k, ws in enumerate(LEGS):
    idx = [j for j, tk in enumerate(TOK) if tk[0] == k]
    blocos, cur = [], []
    for j, w in enumerate(ws):
        cur.append(j)
        if DIA.get("ranking") or w["w"][-1] in ".,?!:;" or len(cur) == 4 or (len(cur) == 3 and j + 1 < len(ws) and len(ws) - j - 1 <= 1):
            blocos.append(cur); cur = []
    if cur:
        blocos.append(cur)
    for b in blocos:
        legTopo.append(dict(de=round(max(0.25, TT[idx[b[0]]] - 0.03), 2), **({"y": 1420, "tam": 66} if DIA.get("ranking") else {"y": 1720} if (SHORT or DIA.get("encenacao")) else {"y": 420, "tam": min(78, int(980 / (0.63 * len(" ".join(ws[j]["w"] for j in b)))))} if PERGUNTA and k < MAPA["_abertura"] else {}), pal=[dict(w=ws[j]["w"], red=ws[j]["red"], t=round(TT[idx[j]], 2)) for j in b]))
for a, b in zip(legTopo, legTopo[1:]):
    a["ate"] = round(min(b["de"], a["pal"][-1]["t"] + 1.2), 2)
legTopo[-1]["ate"] = round(FALA + 0.3, 2)

for c in cartoes:
    c.pop("_alt")
EXTRA.update(paisesD=paisesD, arcosD=arcosD, pinos=pinos, bandeirinhas=bandeirinhas, retratos=retratos, cartoes=cartoes, janelasD=janelasD, legTopo=legTopo,
             bandeirasImgs=sorted({c["iso2"] for c in paisesD if c["modo"] == "bandeira"} | {c["iso2"] for c in bandeirinhas}), legendas=[])
PECAS_IMG = sorted(PECAS_IMG)
if (AQUI / 'dados' / 'detalhes.json').exists():
    EXTRA['detalhes'] = json.load(open(AQUI / 'dados' / 'detalhes.json'))
globals().setdefault("EXTRA_CFG", {}).update(EXTRA)
if 'detalhes' in EXTRA: EXTRA_CFG['detalhes'] = EXTRA['detalhes']
[print("AVISO", a) for a in AVISOS]
print("histórias", len(HS), "cartões", len(cartoes), "pinos", len(pinos), "países", len(paisesD), "legendas", len(legTopo))
