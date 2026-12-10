# V30T Short (9:16), montado com as funções e a montagem do V20. Corre com exec() depois de _cabecalho.py.
import os
GLOBO = dict(lat=46.0, lon=150.0, r=470, cy=900, cx=540)
ATL = dict(lat=48.0, lon=-25.0, r=520, cy=900, cx=540)
CRIMEIA = dict(lat=44.9, lon=34.4, r=3800, cy=640, cx=540)
EUROPA = dict(lat=50.0, lon=13.5, r=2300, cy=900, cx=540)
SHENZHEN = dict(lat=22.8, lon=113.9, r=2600, cy=900, cx=540)
CHINA = dict(lat=33.0, lon=106.0, r=1100, cy=900, cx=540)
RUSSIA = dict(lat=58.0, lon=75.0, r=620, cy=900, cx=540)
IRAO = dict(lat=30.0, lon=52.0, r=1400, cy=900, cx=540)
TAIWAN = dict(lat=24.5, lon=121.3, r=2100, cy=900, cx=540)
TAIWAN_PERTO = dict(lat=23.7, lon=121.1, r=9000, cy=900, cx=540)  # a ilha é só ~2° larga; precisa deste zoom para não colar ao continente
cam = []
cab, rot, vir, pes, cred, chips, icones, tel, flux, plen, relog, moedas, arcos, apelos2 = ([] for _ in range(14))
AZ, VM, VD, AMB, CINZA = "#3d8fe6", "#e0563b", "#2fb38a", "#f2b233", "rgba(150,160,178,0.35)"
EUA, CHN, RUS = "rgba(61,143,230,A)", "rgba(224,86,59,A)", "rgba(160,110,235,A)"
ROX = "#a06eeb"
NOMES = {"trump": "Donald Trump", "xi": "Xi Jinping", "putin": "Vladimir Putin", "yalta": "Yalta, February 1945"}
CRED = {"trump": "Photo: Daniel Torok (White House), public domain", "xi": "Photo: kremlin.ru, CC BY 4.0",
        "putin": "Photo: kremlin.ru, CC BY 4.0", "yalta": "Photo: U.S. Army Signal Corps (National Archives), public domain"}
TRES = "Photos: Daniel Torok (public domain); kremlin.ru, CC BY 4.0"
SAT = "Satellite: NASA Blue Marble · Sentinel-2 cloudless 2016 by EOX, CC BY 4.0"


def plano(t, v, **k):
    cam.append(dict(t=round(t, 2), **{**v, **k}))


def h(de, ate, frase, data=None):
    cab.append(dict(de=round(de, 2), ate=round(ate, 2), frase=frase, **({"data": data} if data else {})))


def ic(tipo, x, y, de, ate, e=1.0, anim="flutua", **k):
    icones.append(dict(tipo=tipo, x=x, y=y, de=round(de, 2), ate=round(ate, 2), e=e, anim=anim, **k))


def ch(txt, x, y, de, ate, **k):
    chips.append(dict(txt=txt, x=x, y=y, de=round(de, 2), ate=round(ate, 2), **k))


def cr(de, txt):
    cred.append(dict(de=round(de, 2), txt=txt))


def vira(nome, de, ate, cor):
    vir.append(dict(nome=nome, de=round(de, 2), ate=round(ate, 2), cor=cor))


def fl(pts, de, ate, **k):
    flux.append(dict(pts=[list(q) for q in pts], de=round(de, 2), ate=round(ate, 2), **k))


def foto(quem, x, de, ate, cargo, h_=600, base=1330, **k):
    pes.append(dict(src=f"{quem}.png", x=x, base=base, h=h_, nome=NOMES[quem], cargo=cargo, de=round(de, 2), ate=round(ate, 2), **k))


DUR = round(FALA + 1.5, 2)
MONO = [[0, 0], [DUR, 0]]  # mapa a preto e branco; as cenas podem trocar
exec(open(AQUI / "cenas.py", encoding="utf-8").read())

cam.sort(key=lambda c: c["t"])
ICONES = ["classical_building", "handshake", "spiral_calendar", "hourglass_not_done", "chair", "chart_decreasing", "speech_balloon", "red_question_mark", "seal",
          "page_facing_up", "ship", "warning"]
# Junta os ícones que as cenas pedem e que não estão na lista base (senão o render não encontra a figura).
ICONES = sorted(set(ICONES) | {c["tipo"][3:] for c in icones if c["tipo"].startswith("ic_")})
cfg = {
    "fps": 30, "dur": DUR, "apagaDe": DUR - 0.3, "imagens": [["ic_" + n, f"/dados/icones/{n}.png", 150] for n in ICONES], "camera": cam,
    "base": [[0, 1], [DUR, 1]], "lado": [[0, 0], [DUR, 0]], "fc": [[0, 0], [DUR, 0]], "mono": MONO,
    "cercas": [], "arcosGeo": arcos, "cadeias": [], "reguas": [], "fotos": [], "fluxos": flux, "comparacoes": [], "linhas": [], "curvas": [],
    "votos": [], "barras": [], "cabecalhos": cab, "rotulos": rot, "viragens": vir, "numeros": [], "pessoas": pes,
    "creditos": sorted(cred, key=lambda c: c["de"]), "chips": chips, "icones": icones, "hemiciclos": [], "barras16": [], "cronologias": [],
    "grelhas": [], "telefones": tel, "filas": [], "contadores": [], "miniaturas": [], "simbolos": [], "ecrasfinais": [], "apelos": [],
    "apelos2": apelos2, "voos": globals().get("VOOS", []), "impactos": globals().get("IMPACTOS", []), "pecas": globals().get("PECAS", []), "medidas": globals().get("MEDIDAS", []), "paredes": globals().get("PAREDES", []), "rotas": globals().get("ROTAS", []), "faixas": globals().get("FAIXAS", []), "pecasImgs": [[n, f"/dados/mini/{n}.png"] for n in globals().get("PECAS_IMG", [])], "plenarios": plen, "relogios": relog, "moedas": moedas, "duplos": [], "legendasPorCima": True,
    "legendas": [dict(de=a, ate=(LEG[i + 1][0] if i + 1 < len(LEG) else FALA + 0.3), txt=x) for i, (a, x) in enumerate(LEG)],
}
cfg.update(globals().get("EXTRA_CFG", {}))
json.dump(cfg, open(AQUI / "cfg.json", "w", encoding="utf-8"), ensure_ascii=False)
print("dur", DUR, "cab", len(cab), "chips", len(chips), "icones", len(icones), "planos", len(cam))
cs = sorted(cab, key=lambda c: c["de"])
for a, b in zip(cs, cs[1:]):
    if b["de"] < a["ate"] - 0.01:
        print("CABEÇALHOS SOBREPOSTOS", a["frase"], "|", b["frase"], a["ate"], b["de"])
