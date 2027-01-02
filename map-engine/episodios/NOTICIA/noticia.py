"""NOTICIA: prepara um Short/longo de notícia do GlobeShift a partir de episodio.json (formato acordado em
SÉRIES/GLOBE SHIFT/ESPEC_APP_NOTICIAS.md). Converte as cenas para o formato do motor do Daily (dia.json) e escreve:
  dia.json          cenas → "historias" do motor DY01 (sem abertura de data; o gancho é a 1.ª frase)
  narracao.txt      texto para a voz (grafias fonéticas aplicadas, sem asteriscos)
  legendas.json     palavras como aparecem no ecrã e se vão a vermelho (*palavra*)
  mapa_frases.json  índice da 1.ª frase de cada cena
E traz bandeiras (flagcdn), fotos (ficheiro indicado ou biblioteca _FOTOS) e miniaturas (BIBLIOTECA_MINIATURAS).
Recusa continuar se houver fotos ou miniaturas em falta (ficheiro null / estado a_criar).
Uso: python noticia.py <episodio.json>"""
import json
import os
import re
import shutil
import sys
import urllib.request
from pathlib import Path

AQUI = Path(__file__).parent
EP_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI / "episodio.json"
EP = json.load(open(EP_PATH, encoding="utf-8"))
INFO = json.load(open(AQUI / "dados" / "paises_info.json", encoding="utf-8"))
FOTOS = AQUI.parent / "_FOTOS"
LIB_FOTOS = json.load(open(FOTOS / "fotos.json", encoding="utf-8"))
BIB = Path(os.environ.get("GS_BIB", "D:/Bluetooh 2026/animações/SÉRIES/GLOBE SHIFT/BIBLIOTECA_MINIATURAS"))   # nuvem: GS_BIB
VOZ = EP.get("voz", {})
if EP.get("modelo") == "pergunta":       # 2 Jan 2027: a voz soletra sílabas em maiúsculas («Kha-meh-NEY» → «N, E, Y»)
    VOZ = {k: re.sub(r"(?<=-)[A-Z]{2,}|\b[A-Z]{2,}(?=-)", lambda m: m.group(0).lower(), v) for k, v in VOZ.items()}
# Daily v2 (historias[i] = {id, frases, encenacao(frase relativa), creditos}): achata tudo numa só sequência de frases;
# a abertura entra como frase 0 da narração (offset 1) e cada história começa uma cena nova.
DAILY = bool(EP.get("historias")) and EP.get("versao_formato") == 2
PERGUNTA = DAILY and EP.get("modelo") == "pergunta"      # a abertura entra depois do gancho (a 1.ª história)
INICIO_HIST, CRED_HIST, MANCH_HIST, IMG_HIST = {}, {}, {}, {}
if DAILY:
    FR, enc_abs = [], []
    for hh in EP["historias"]:
        base_h = len(FR)
        INICIO_HIST[base_h] = hh["id"]; CRED_HIST[base_h] = hh.get("creditos"); MANCH_HIST[base_h] = hh.get("manchetes") or []
        IMG_HIST[base_h] = hh.get("imagem")   # 25 Dez: foto/satélite de licença livre (opção A)
        FR += hh["frases"]
        enc_abs += [dict(e, frase=e["frase"] + base_h) for e in hh.get("encenacao", [])]
    EP["encenacao"], EP["formato"] = enc_abs, "daily"
else:
    FR = EP["frases"]
COR_ACTOR = {"noticia": "#f2b233", "eua": "#3d8fe6", "adversario": "#ff2d3a", "neutro": "#ffffff"}
VEICULO_MINI = {"navio": "corveta", "aviao": "caca", "missil": "missil_cruzeiro", "drone": "drone_shahed", "camiao": "camiao_carga"}

faltas = []


UNID = "zero one two three four five six seven eight nine".split()
DEZ = "ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
DEZENAS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def por_extenso(n):
    n = int(n)
    if n < 10:
        return UNID[n]
    if n < 20:
        return DEZ[n - 10]
    return DEZENAS[n // 10] + ("-" + UNID[n % 10] if n % 10 else "")


def codigos(s):
    """F-16, Su-35, MQ-9 → F-sixteen… (o Kokoro lia 'F-16' como 'F sixty'). Fica uma só palavra: a contagem não muda."""
    return re.sub(r"\b([A-Z][A-Za-z]{0,3})-(\d{1,2})\b", lambda m: f"{m.group(1)}-{por_extenso(m.group(2))}", s)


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
    s = codigos(s)
    if len(s.split()) != len(frase.split()):       # 13 Dez: nunca parar; a grafia fonética que muda a contagem é ignorada
        s2 = codigos(frase.replace("*", ""))
        if len(s2.split()) == len(frase.split()):
            print(f"AVISO voz: a grafia fonética mudava o número de palavras em {frase[:60]!r}; usada a grafia escrita")
            return s2
    return s


def palavras(frase):
    return [dict(w=w.replace("*", ""), red="*" in w) for w in frase.split()]


def mini(nome):
    """Copia a miniatura da biblioteca para dados/mini; devolve o nome ou None."""
    dst = AQUI / "dados" / "mini" / f"{nome}.png"
    if dst.exists():
        return nome
    achados = [p for p in BIB.rglob(f"{nome}.png") if "propostas" not in p.parts and "versoes_anteriores" not in p.parts]
    if not achados:
        return None
    shutil.copy(achados[0], dst)
    return nome


# ---------- validação ----------
if EP.get("formato") not in ("short", "longo", "daily"):      # 13 Dez: nunca parar
    print(f"AVISO formato: {EP.get('formato')!r} não é short/longo/daily; usado short")
    EP["formato"] = "short"
FECHO_TXT = "Like and subscribe so you don't miss the next episode."
if FR and FR[-1].replace("*", "").strip() == FECHO_TXT:
    FR = FR[:-1]                                     # o fecho é acrescentado pelo motor
ENC = sorted([e for e in (EP.get("encenacao") or []) if isinstance(e, dict) and isinstance(e.get("frase"), int)],
             key=lambda e: e["frase"])
VISTA_RESERVA = dict(lat=20.0, lon=10.0, r=12000, origem="vista de reserva do motor (mundo)")
for _e in ENC:                                    # vista sem lat/lon ou r inválido: tira-se e o preenchimento trata dela
    _v = _e.get("vista")
    if _v is not None and not (isinstance(_v, dict) and all(isinstance(_v.get(k), (int, float)) for k in ("lat", "lon"))):
        print(f"AVISO encenação: frase {_e['frase']} com vista inválida; ignorada"); _e.pop("vista", None)
    elif _v is not None and not isinstance(_v.get("r"), (int, float)):
        _v["r"] = 2500
# 18 Dez: a IA às vezes escreve coordenadas como {"lat":..,"lon":..} ou "lat, lon" em vez de [lat, lon];
# o motor morria com KeyError: 0 no zoom. Normaliza-se tudo para [lat, lon]; o que não se percebe sai com aviso.
def _coord(p):
    if isinstance(p, dict):
        la = next((p[k] for k in ("lat", "latitude") if k in p), None)
        lo = next((p[k] for k in ("lon", "lng", "long", "longitude") if k in p), None)
        p = [la, lo]
    elif isinstance(p, str):
        p = [x.strip() for x in p.split(",")]
    if isinstance(p, (list, tuple)) and len(p) >= 2:
        try:
            la, lo = float(p[0]), float(p[1])
            if -90 <= la <= 90 and -180 <= lo <= 180:
                return [la, lo]
        except (TypeError, ValueError):
            pass
    return None
for _e in ENC:
    for _a in _e.get("accoes") or []:
        if not isinstance(_a, dict):
            continue
        for _k in ("pos", "de", "ate"):
            if _a.get(_k) is not None:
                _c = _coord(_a[_k])
                if _c is None:
                    print(f"AVISO encenação: frase {_e['frase']} com '{_k}' inválido ({_a[_k]!r}); retirado")
                    _a.pop(_k)
                else:
                    _a[_k] = _c
        if isinstance(_a.get("via"), list):
            _a["via"] = [c for c in (_coord(x) for x in _a["via"]) if c]
    if isinstance(_e.get("accoes"), list):
        _e["accoes"] = [a for a in _e["accoes"] if isinstance(a, dict)]
# 13 Dez: quando a IA põe o fecho (like + subscribe) como última frase, também lhe dá encenação; o fecho sai de FR
# acima, por isso a encenação dele (e qualquer índice repetido ou fora das frases) também sai, senão o assert v2 falha.
_vistos, _limpa = set(), []
for _e in ENC:
    if 0 <= _e["frase"] < len(FR) and _e["frase"] not in _vistos:
        _vistos.add(_e["frase"]); _limpa.append(_e)
if len(_limpa) != len(ENC):
    print(f"AVISO encenação: {len(ENC) - len(_limpa)} entrada(s) fora das frases ou repetidas foram ignoradas")
    ENC = _limpa
    EP["encenacao"] = ENC
if not ENC and "cenas" not in EP:
    ENC = [dict(frase=0, vista=dict(VISTA_RESERVA), accoes=[], pessoas=[])]
    print("AVISO encenação: o episódio veio sem encenação; o motor criou uma vista de reserva")
if ENC:
    # 12 Dez: a IA às vezes devolve encenação só para algumas frases (o motor morria no assert). Preenche as que faltam
    # com a vista da frase anterior e um zoom alternado (a câmara nunca fica parada) e avisa no relatório.
    _tem = {e["frase"] for e in ENC}
    _falta = [i for i in range(len(FR)) if i not in _tem]
    if _falta:
        _novas = []
        for k, i in enumerate(_falta):
            _ant = [e for e in ENC if e.get("vista") and e["frase"] < i]
            _src = (_ant[-1] if _ant else next((e for e in ENC if e.get("vista")), None))
            v = dict(_src["vista"]) if _src else dict(VISTA_RESERVA)
            v["r"] = max(60, round(float(v.get("r", 1500)) * (0.55 if k % 2 == 0 else 1.7)))
            v["origem"] = (v.get("origem") or "") + " (preenchida pelo motor)"
            _novas.append(dict(frase=i, vista=v, accoes=[], pessoas=[]))
        ENC = sorted(ENC + _novas, key=lambda e: e["frase"])
        EP["encenacao"] = ENC
        print(f"AVISO encenação: as frases {_falta} vieram sem entrada; o motor preencheu-as com a vista anterior e zoom")
    # 12 Dez: a geocodificação às vezes erra o lugar (ex.: «South Florida» → Columbus, Kansas, a 1 600 km das acções).
    # Se a vista de uma frase ficar a mais de 600 km do centro das acções dessa frase, puxa-se a vista para lá.
    import math as _m

    def _km(a, b):
        la1, lo1, la2, lo2 = map(_m.radians, (a[0], a[1], b[0], b[1]))
        h = _m.sin((la2 - la1) / 2) ** 2 + _m.cos(la1) * _m.cos(la2) * _m.sin((lo2 - lo1) / 2) ** 2
        return 6371 * 2 * _m.asin(min(1, _m.sqrt(h)))
    for e in ENC:
        v = e.get("vista")
        # 2 Jan 2027: havendo uma cidade ou um impacto, são eles o centro; o «pos» de um país é o meio do país
        # (Caxemira: a vista certa, em Jammu, era puxada 800 km para o centro da Índia)
        _acc = [a for a in e.get("accoes", []) if (a.get("pos") or a.get("ate"))]
        pts = [a.get("pos") or a.get("ate") for a in ([a for a in _acc if a.get("tipo") != "pais"] or _acc)]
        pts = [p for p in pts if isinstance(p, (list, tuple)) and len(p) == 2]
        if not v or not pts or "lat" not in v or "lon" not in v:
            continue
        c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
        if max(_km(p, c) for p in pts) > 1500:
            continue                     # acções espalhadas (vários países): a vista larga pode estar certa
        d = _km((v["lat"], v["lon"]), c)
        if d > 600:
            print(f"AVISO vista: frase {e['frase']} estava a {d:.0f} km das acções ({v.get('origem', '')[:60]}); "
                  f"movida para {c[0]:.3f},{c[1]:.3f}")
            v["lat"], v["lon"] = round(c[0], 4), round(c[1], 4)
            v["origem"] = (v.get("origem") or "") + " (corrigida pelo motor: longe das acções)"
    # formato v2 (por frase): cada frase com "vista" nova abre uma cena (voo de câmara); as acções vão para cenas_frases.py
    if len({e["frase"] for e in ENC}) != len(FR):          # 13 Dez: já não pode acontecer; se acontecer, avisa e segue
        print(f"AVISO encenação: {len(FR)} frases e {len(ENC)} entradas depois da reparação; segue com as que há")
    cenas = [dict(frase=e["frase"], vista=e["vista"], creditos=CRED_HIST.get(e["frase"])) for e in ENC if e.get("vista") and e["frase"] < len(FR)]
    if DAILY:
        sem = [i for i in INICIO_HIST if i not in {c["frase"] for c in cenas}]
        for i in sem:                                      # 13 Dez: herda a vista seguinte (ou a anterior) em vez de parar
            _pos = sorted([c for c in cenas if c["frase"] > i], key=lambda c: c["frase"])
            _ant = sorted([c for c in cenas if c["frase"] < i], key=lambda c: c["frase"])
            _v = dict((_pos[0] if _pos else _ant[-1])["vista"]) if (_pos or _ant) else dict(VISTA_RESERVA)
            cenas.append(dict(frase=i, vista=_v, creditos=CRED_HIST.get(i)))
            print(f"AVISO Daily: a história da frase {i} não tinha vista; herdou uma vizinha")
        cenas.sort(key=lambda c: c["frase"])
else:
    cenas = sorted([c for c in EP["cenas"] if c.get("vista") and c["frase"] < len(FR)], key=lambda c: c["frase"])
if not cenas or cenas[0]["frase"] != 0:                 # 13 Dez: nunca parar
    cenas.insert(0, dict(frase=0, vista=dict(cenas[0]["vista"]) if cenas else dict(VISTA_RESERVA), creditos=CRED_HIST.get(0)))
    print("AVISO cenas: a 1.ª cena não começava na frase 0; o gancho herdou a vista seguinte")
for f in FR:
    v = voz(f)
fecho = EP.get("fecho", "Like and subscribe so you don't miss the next episode.")
if fecho != FECHO_TXT:                                    # 13 Dez: o fecho é sempre o da regra; nunca parar por isso
    print(f"AVISO fecho: {fecho!r} trocado pela frase da regra"); fecho = EP["fecho"] = FECHO_TXT

# ---------- cenas → historias do motor DY01 ----------
fotos_lib = json.load(open(FOTOS / "fotos.json", encoding="utf-8"))
_auto_cache = {}


def _foto_auto(pessoa, cargo=""):
    """8 Dez: foto livre da Wikipedia/Commons, recortada e guardada em _FOTOS (ver fotos_auto.py)."""
    if pessoa not in _auto_cache:
        try:
            import fotos_auto
            k = fotos_auto.obter(pessoa, cargo)
        except Exception as erro:
            print("AVISO foto automática de", pessoa, "falhou:", type(erro).__name__)
            k = None
        if k:
            fotos_lib.update(json.load(open(FOTOS / "fotos.json", encoding="utf-8")))
            print("foto automática:", pessoa, "→", k, "·", fotos_lib[k]["cred"])
        _auto_cache[pessoa] = k
    return _auto_cache[pessoa]
pasta_fotos = AQUI / "dados" / "fotos"
pasta_fotos.mkdir(parents=True, exist_ok=True)
historias = []
for j, c in enumerate(cenas):
    fim = cenas[j + 1]["frase"] if j + 1 < len(cenas) else len(FR)
    base = c["frase"]
    rel = lambda ref: dict(ref, frase=ref.get("frase", base) - base) if "frase" in ref else ref  # frases absolutas → relativas à cena
    h = dict(id=f"c{j}", ancora=[c["vista"]["lat"], c["vista"]["lon"]], vista=c["vista"], frases=FR[base:fim])
    for k in ("paises", "pinos", "cartoes", "bandeirinhas", "impactos", "medidas"):
        if c.get(k):
            h[k] = [rel(x) for x in c[k]]
    if c.get("janela"):
        h["janela"] = rel(c["janela"])
    # fotos (formato acordado) → retratos
    rts = []
    for f in c.get("fotos", []):
        chave = re.sub(r"[^a-z0-9]+", "_", f["pessoa"].lower()).strip("_")
        if f.get("ficheiro"):
            src = Path(f["ficheiro"]) if Path(f["ficheiro"]).is_absolute() else EP_PATH.parent / f["ficheiro"]
            if not src.exists():
                faltas.append(f"foto {f['pessoa']}: ficheiro {src} não existe"); continue
            shutil.copy(src, pasta_fotos / f"{chave}.png")
            cred = f.get("credito") or faltas.append(f"foto {f['pessoa']}: falta o crédito/licença")
        elif chave.split("_")[-1] in fotos_lib or chave in fotos_lib:
            k2 = chave if chave in fotos_lib else chave.split("_")[-1]
            shutil.copy(FOTOS / f"{k2}.png", pasta_fotos / f"{chave}.png")
            cred = fotos_lib[k2]["cred"]
        elif _foto_auto(f["pessoa"], f.get("cargo", "")):
            k2 = _foto_auto(f["pessoa"], f.get("cargo", ""))
            shutil.copy(FOTOS / f"{k2}.png", pasta_fotos / f"{chave}.png")
            cred = fotos_lib[k2]["cred"]
        else:
            faltas.append(f"foto {f['pessoa']}: ficheiro null e não está em _FOTOS (procurar com licença livre e recortar)"); continue
        rts.append(dict(src=f"{chave}.png", nome=f["pessoa"], cargo=f.get("cargo", ""), cred=cred, palavra=f.get("palavra"),
                        **({"frase": f["frase"] - base} if "frase" in f else {}), **{k: f[k] for k in ("x", "y", "r") if k in f}))
    if rts:
        h["retratos"] = rts
    # rotas (formato acordado) → rotas + voos do motor
    for r in c.get("rotas", []):
        pts = [r["de"]] + (r.get("via") or []) + [r["ate"]]
        cor = COR_ACTOR.get(r.get("actor", "noticia"), "#f2b233")
        ref = {k: r[k] for k in ("palavra",) if r.get(k)} | ({"frase": r["frase"] - base} if "frase" in r else {})
        h.setdefault("rotas", []).append(dict(pts=pts, cor=cor, dur=r.get("dur", 2.0), larg=4, **ref))
        if r.get("veiculo"):
            nome = mini(VEICULO_MINI.get(r["veiculo"], r["veiculo"]))
            if nome:
                h.setdefault("voos", []).append(dict(img=nome, caminho=pts, dur=r.get("dur", 2.0), l=120, **ref))
            else:
                faltas.append(f"rota {r.get('palavra')}: miniatura do veículo {r['veiculo']} não existe na biblioteca")
    usadas_voo = {v["img"] for v in h.get("voos", [])}
    for m in c.get("miniaturas", []):
        nome = None
        if m.get("estado") != "a_criar":
            if m.get("ficheiro") and Path(m["ficheiro"]).exists():
                dst = AQUI / "dados" / "mini" / f"{m['nome']}.png"
                if not dst.exists():
                    shutil.copy(m["ficheiro"], dst)
                nome = m["nome"]
            else:
                nome = mini(m["nome"])
        if not nome:
            faltas.append(f"miniatura {m['nome']}: a criar (§7: desenhar, prova, aprovação)"); continue
        if nome in usadas_voo or nome in ("fogo", "fumo", "explosao"):
            continue
        # peça parada no mapa: na posição dada ou no centro da vista, com uma deriva curta
        lat, lon = m.get("pos", [c["vista"]["lat"], c["vista"]["lon"]])
        ref = {"palavra": m["palavra"]} if m.get("palavra") else {}
        if "frase" in m:
            ref["frase"] = m["frase"] - base
        h.setdefault("voos", []).append(dict(img=nome, caminho=[[lat, lon - 0.08], [lat, lon + 0.08]], dur=3.0, linear=True, l=150, **ref))
    h["creditos"] = c.get("creditos") or "Satellite: NASA Blue Marble · Borders: Natural Earth · Flags: flagcdn"
    historias.append(h)

# ---------- formato v2: resolver imagens e fotos das acções ----------
VEIC_N3D = {"navio": "n3d_contratorpedeiro", "petroleiro": "n3d_petroleiro", "aviao": "n3d_aviao", "missil": "n3d_missil",
            "drone_naval": "n3d_drone_naval", "cargueiro": "n3d_graneleiro", "transporte": "n3d_transporte", "drone": "drone_shahed"}
avisos_v2 = []
for e in ENC:
    boas = []
    for a in e.get("accoes", []):
        tp = a.get("tipo")
        if tp in ("voo", "patrulha", "peca"):
            nome = a.get("miniatura") or VEIC_N3D.get(a.get("veiculo", ""), a.get("veiculo"))
            ok = nome and ((AQUI / "dados" / "mini" / f"{nome}.png").exists() or mini(nome))
            if not ok:
                avisos_v2.append(f"frase {e['frase']}: miniatura '{nome}' não existe — acção retirada (recriar em BIBLIOTECA_MINIATURAS\auto)")
                continue
            a["img"] = nome
        if tp == "foto":
            texto = FR[e["frase"]].replace("*", "").lower() if e["frase"] < len(FR) else ""
            if not any(n.lower() in texto for n in a["pessoa"].split() if len(n) > 2):
                avisos_v2.append(f"frase {e['frase']}: foto de {a['pessoa']} retirada — a pessoa não é nomeada na frase (§8)"); continue
            chave = re.sub(r"[^a-z0-9]+", "_", a["pessoa"].lower()).strip("_")
            k2 = chave if chave in fotos_lib else (chave.split("_")[-1] if chave.split("_")[-1] in fotos_lib else None)
            if a.get("ficheiro") and Path(a["ficheiro"]).exists():
                shutil.copy(a["ficheiro"], pasta_fotos / f"{chave}.png"); a.setdefault("cred", a.get("credito", ""))
            elif k2 or _foto_auto(a["pessoa"], a.get("cargo", "")):
                k2 = k2 or _foto_auto(a["pessoa"], a.get("cargo", ""))
                shutil.copy(FOTOS / f"{k2}.png", pasta_fotos / f"{chave}.png"); a["cred"] = fotos_lib[k2]["cred"]
            else:
                avisos_v2.append(f"frase {e['frase']}: sem foto livre de {a['pessoa']} — avança sem foto"); continue
            a["src"] = f"{chave}.png"
        if tp == "pais":
            # 8 Dez: nomes como «United States» resolvem-se; o país entra com a BANDEIRA dentro dos limites reais
            # (o vermelho liso «cor» só quando a IA o pede para uma zona/adversário explícito)
            from paises_nomes import iso3 as _iso3
            k3 = _iso3(a.get("pais"), INFO)
            if not k3:
                avisos_v2.append(f"frase {e['frase']}: país '{a.get('pais')}' desconhecido — acção retirada"); continue
            a["pais"] = k3
            a.setdefault("modo", "bandeira")
        if tp in ("pais", "rotulo", "pino", "impacto", "peca") and tp != "pais" and not a.get("pos"):
            avisos_v2.append(f"frase {e['frase']}: {tp} sem 'pos' (coordenadas) — acção retirada"); continue
        if tp in ("voo", "patrulha", "medida") and not (a.get("de") and a.get("ate")):
            avisos_v2.append(f"frase {e['frase']}: {tp} sem 'de'/'ate' — acção retirada"); continue
        boas.append(a)
    e["accoes"] = boas
# zoom de pormenor (7 Dez): cada acontecimento (impacto, ou acção com "zoom": true) aproxima a câmara à escala da zona
ZOOMS = []
vista_atual = None
for e in ENC:
    if e.get("vista"):
        vista_atual = e["vista"]
    for a in e.get("accoes", []):
        quer = a.get("zoom", a.get("tipo") == "impacto")
        if not quer or vista_atual is None:
            continue
        pz = a.get("pos") or (a.get("ate") if a.get("tipo") in ("voo", "patrulha") else None)
        if not pz:
            continue
        r = a.get("zoom_r") or round(min(max(vista_atual["r"] * 2.5, 9000), 24000))
        if r <= vista_atual["r"] * 1.3:
            continue
        a["_zoom"] = dict(lat=pz[0], lon=pz[1], r=r)
        ZOOMS.append(a["_zoom"])
# ---------- 10 Dez: Daily no estilo do DY01 (pedido do utilizador: «como o último que postámos») ----------
# Uma cena por história, câmara voa entre âncoras com arco vermelho, país com bandeira (só na entrada, regra 9),
# pins com chip de duas linhas, cartão da manchete com CONFIRMED/CLAIMED em baixo, retrato redondo. Sem miniaturas,
# sem zooms, sem cabeçalhos por frase. GS_DAILY_ESTILO=v2 volta ao estilo por frase.
import os
ESTILO_DY01 = DAILY and (EP.get("estilo") or os.environ.get("GS_DAILY_ESTILO", "dy01")) == "dy01"
if ESTILO_DY01:
    inis = sorted(INICIO_HIST)
    novas = []
    for j, base in enumerate(inis):
        fim = inis[j + 1] if j + 1 < len(inis) else len(FR)
        es = [e for e in ENC if base <= e["frase"] < fim]
        # 25 Dez: história inteira sem vista → usa a que «cenas» herdou de uma vizinha (antes morria com StopIteration)
        vis = next((e["vista"] for e in es if e.get("vista")), None) or next(c["vista"] for c in cenas if c["frase"] == base)
        vis = {k: vis[k] for k in ("lat", "lon", "r", "cy") if k in vis}
        h = dict(id=INICIO_HIST[base], ancora=[vis["lat"], vis["lon"]], vista=vis, frases=FR[base:fim],
                 creditos=CRED_HIST.get(base) or "Satellite: NASA Blue Marble · Borders: Natural Earth · Flags: flagcdn")
        pa, pi, ca, rt, vistos = [], [], [], [], set()
        for e in es:
            rel = e["frase"] - base
            for a in e.get("accoes", []):
                tp, ref = a.get("tipo"), ({"palavra": a["palavra"]} if a.get("palavra") else {}) | {"frase": rel}
                if tp == "pais" and a["pais"] not in vistos and len(pa) < 3:
                    vistos.add(a["pais"])
                    modo = "cor" if a.get("papel") == "adversario" and a.get("modo") != "bandeira" else a.get("modo", "bandeira")
                    pa.append(dict(pais=a["pais"], modo=modo, **ref))
                elif tp in ("rotulo", "pino", "chip") and a.get("pos") and len(pi) < 2:
                    t1 = (a.get("txt") or "").upper()
                    if t1:
                        pi.append(dict(lat=a["pos"][0], lon=a["pos"][1], t1=t1, t2=(a.get("sub") or "").upper() or None,
                                       lado="e" if len(pi) % 2 == 0 else "d", **ref))
                elif tp == "cartao" and len(ca) < 1:
                    ca.append(dict(fonte=a["fonte"].upper(), data=a["data"].upper(), titulo=a["titulo"],
                                   etiqueta=a.get("etiqueta", "CONFIRMED"), **ref))
                elif tp == "foto" and a.get("src") and len(rt) < 1:
                    rt.append(dict(src=a["src"], nome=a["pessoa"], cargo=a.get("cargo", ""), cred=a.get("cred", ""), **ref))
        # 18 Dez: como no DY01 aprovado, TODAS as histórias têm cartão da manchete e, havendo números, a janela.
        # Sem «cartao» da IA, usa-se a manchete real da fonte (gravada pelo bot em «manchetes»); a etiqueta segue
        # as etiquetas da história (CLAIMED / UNDER INVESTIGATION), senão CONFIRMED.
        etqs = {a.get("txt") for e in es for a in e.get("accoes", []) if a.get("tipo") == "etiqueta"}
        etq = next((x for x in ("CLAIMED", "UNDER INVESTIGATION", "DISPUTED", *(("UNVERIFIED",) if PERGUNTA else ())) if x in etqs), "CONFIRMED")
        if etq == "UNVERIFIED":
            etq = None                        # a etiqueta é da frase, não da manchete publicada
        if not ca and MANCH_HIST.get(base):
            m = MANCH_HIST[base][0]
            ca.append(dict(fonte=m["fonte"].upper(), data=m["data"].upper(), titulo=m["titulo"], etiqueta=etq, frase=0))
        if not ca:
            avisos_v2.append(f"Daily estilo DY01: a história '{h['id']}' não tem cartão de manchete")
        itens, jref = [], None
        for e in es:
            for a in e.get("accoes", []):
                if a.get("tipo") != "chip" or a.get("estilo") != "numero" or len(itens) >= 2:
                    continue
                mm = re.match(r"^\s*((?:AT LEAST|UP TO|OVER|ALMOST|NEARLY|ABOUT|~)\s*)?([$€£]?)(\d[\d,]*(?:\.\d+)?)\s*(%|(?:K|M|BN|B|KM|MILLION|BILLION)\b)?(?![A-Z\d])\s*(.*)$",
                              (a.get("txt") or "").upper())
                if not mm:
                    continue
                num = mm.group(3).replace(",", "")
                val = float(num) if "." in num else int(num)
                rot = mm.group(5).strip(" :·-") or ""
                mort = re.search(r"KILLED|DEAD|DIED|DEATH|INJURED|WOUNDED|MISSING", rot)
                itens.append(dict(valor=val, prefixo=((mm.group(1) or "").strip() + " " if mm.group(1) else "") + mm.group(2),
                                  sufixo=(" " if (mm.group(4) or "") in ("MILLION", "BILLION", "KM") else "") + (mm.group(4) or ""),
                                  rot=rot, tam=84 if len(num) + len(mm.group(4) or "") > 7 or mm.group(1) else 112, **({"cor": "#ff2d3a"} if mort else {})))
                jref = jref or ({"palavra": a["palavra"]} if a.get("palavra") else {}) | {"frase": e["frase"] - base}
        if itens and ca:
            cab = next((e["cabecalho"].get("txt") for e in es if isinstance(e.get("cabecalho"), dict) and e["cabecalho"].get("txt")), None)
            if PERGUNTA and "?" in (cab or ""):
                cab = None
            h["janela"] = dict(tipo="numero", rotulo=(cab or (itens and PERGUNTA and base == inis[-1] and "TOLL") or h["id"].replace("_", " ")).upper()[:34],
                               canto=ca[0]["fonte"][:22], itens=itens, **jref)
        for k, v in (("paises", pa), ("pinos", pi), ("cartoes", ca), ("retratos", rt)):
            if v:
                h[k] = v
        im = IMG_HIST.get(base)
        if isinstance(im, dict) and im.get("src") and im.get("url") and not (AQUI / "dados" / "fotos" / im["src"]).exists():
            # 25 Dez: a app escolhe a imagem (licença livre) e o motor descarrega-a aqui; falhar = história sem imagem
            try:
                import io, urllib.request
                from PIL import Image
                req = urllib.request.Request(im["url"], headers={"User-Agent": "GlobeShiftDaily/1.0 (map news shorts; free-licence images)"})
                img_ = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=60).read())).convert("RGB")
                if img_.width < 800 or img_.getextrema()[1][1] - img_.getextrema()[1][0] < 30:   # pequena ou vazia (WMS sem dados)
                    raise ValueError(f"imagem fraca {img_.size}")
                if im.get("retrato"):   # 2 Jan 2027: retrato do líder inteiro numa janela larga, com o fundo desfocado dele próprio; a cara nunca é cortada
                    from PIL import ImageFilter, ImageEnhance
                    L_, A_ = 1600, 760
                    fundo = img_.resize((L_, max(A_, round(img_.height * L_ / img_.width)))).filter(ImageFilter.GaussianBlur(40))
                    fundo = ImageEnhance.Brightness(fundo.crop((0, 0, L_, A_))).enhance(0.55)
                    k_ = A_ * (1.0 if img_.width >= img_.height else 1.3) / img_.height
                    fig = img_.resize((round(img_.width * k_), round(img_.height * k_)))
                    fig = fig.crop((0, 0, min(fig.width, L_), A_))
                    fundo.paste(fig, ((L_ - fig.width) // 2, 0)); img_ = fundo
                img_.thumbnail((1600, 1600)); (AQUI / "dados" / "fotos").mkdir(parents=True, exist_ok=True)
                img_.save(AQUI / "dados" / "fotos" / im["src"], quality=90)
            except Exception as ex_:  # noqa: BLE001 — nunca pára o motor
                avisos_v2.append(f"Daily: imagem de '{h['id']}' não descarregou ({ex_}) — retirada")
        if isinstance(im, dict) and im.get("src") and im.get("cred") and (AQUI / "dados" / "fotos" / im["src"]).exists():
            h["imagem"] = im
        elif im:
            avisos_v2.append(f"Daily: imagem da história '{h['id']}' sem ficheiro ou sem crédito — retirada")
        if PERGUNTA and not novas:
            # 2 Jan 2027, modelo «uma pergunta, um mapa»: o gancho é só mapa e choque, em ecrã cheio (sem manchete, janela nem foto que dêem a resposta)
            for k in ("cartoes", "janela", "imagem", "retratos"):
                h.pop(k, None)
            acs = [(e["frase"] - base, a) for e in es for a in e.get("accoes", []) if a.get("tipo") == "impacto" and a.get("pos")]
            h["impactos"] = [dict(lat=a["pos"][0] + 0.25 * j, lon=a["pos"][1] - 0.35 * j, e=2.1 - 0.5 * j, frase=r, **({"em": 0.45} if not j and not r else {"palavra": a["palavra"]} if a.get("palavra") else {}))
                             for j, (r, a) in enumerate(acs[:2])]
            if acs:                                     # um só pin: o lugar do choque, quando é dito
                a = acs[0][1]; lug = (a.get("t1") or "").upper()
                if lug:
                    h["pinos"] = [dict(lat=a["pos"][0], lon=a["pos"][1], t1=lug, frase=0, palavra=lug.split()[0].title())]
                alvo = [c for c in h.get("paises", []) if c["pais"] not in ("USA",)][-1:]      # só o país onde acontece
                h["paises"] = alvo or h.get("paises", [])
                vis = dict(vis, lat=a["pos"][0], lon=a["pos"][1]); h["ancora"] = [vis["lat"], vis["lon"]]
            h["vista"] = dict(vis, r=min(vis["r"], 2900), cy=940)
        elif PERGUNTA and base == inis[-1]:
            h["vista"] = dict(vis, r=min(vis["r"], 2900))
            vistos_p = {}                                   # o mesmo lugar só leva um pin (o primeiro)
            h["pinos"] = [vistos_p.setdefault((round(q["lat"], 1), round(q["lon"], 1)), q) for q in h.get("pinos", [])
                          if (round(q["lat"], 1), round(q["lon"], 1)) not in vistos_p]
            for q in h["pinos"]:
                q["lado"] = "e"
            h["impactos"] = [dict(lat=a["pos"][0], lon=a["pos"][1], e=1.1, frase=e["frase"] - base, **({"palavra": a["palavra"]} if a.get("palavra") else {}))
                             for e in es for a in e.get("accoes", []) if a.get("tipo") == "impacto" and a.get("pos")][-1:]
        novas.append(h)
    historias, ENC, ZOOMS = novas, [], []
    print(f"Daily no estilo DY01: {len(historias)} histórias, uma cena cada")
for a in avisos_v2:
    print("AVISO", a)

if faltas:
    if os.environ.get("GS_ESTRITO") == "1":
        print("NÃO PRONTO — falta:")
        for f in faltas:
            print("  -", f)
        sys.exit(2)
    for f in faltas:                                      # 13 Dez: o vídeo sai sem essa peça; fica no relatório
        print("AVISO falta (segue sem esta peça):", f)

VOZ_DIA = dict(VOZ)                        # o motor procura as palavras-gatilho pela grafia falada
for f in FR:
    for w in f.replace("*", "").split():
        w2 = re.sub(r"[^\w-]", "", w)
        if codigos(w2) != w2:
            VOZ_DIA[w2] = codigos(w2)
dia = dict(edicao=EP.get("id") or EP.get("edicao"), formato=EP["formato"], short=not DAILY, data=EP.get("data", ""),
           abertura=EP.get("abertura") if DAILY else None, **({"modelo": "pergunta"} if PERGUNTA else {}), selo=EP.get("selo", "LAST 24 HOURS"), fecho=fecho,
           voz=VOZ_DIA, historias=historias, encenacao=ENC, offset=1 if DAILY else 0, zooms=ZOOMS, titulo=EP.get("titulo"), capa=EP.get("capa"), ranking=EP.get("ranking"))
json.dump(dia, open(AQUI / "dia.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

# ---------- narração, legendas, índice ----------
linhas, leg, mapa, k = [], [], {}, 0
def _abertura():
    global k
    linhas.extend(["# abertura", voz(EP["abertura"])]); leg.append(palavras(EP["abertura"])); mapa["_abertura"] = k; k += 1
if DAILY and not PERGUNTA:
    _abertura()
for i_h, h in enumerate(historias):
    if PERGUNTA and i_h == 1:
        _abertura()
    linhas.append(f"# {h['id']}")
    mapa[h["id"]] = k
    for f in h["frases"]:
        linhas.append(voz(f)); leg.append(palavras(f)); k += 1
linhas += ["# fecho", fecho]
leg.append(palavras(fecho))
mapa["_fecho"] = k
(AQUI / "narracao.txt").write_text("\n".join(linhas) + "\n", encoding="utf-8")
json.dump(leg, open(AQUI / "legendas.json", "w", encoding="utf-8"), ensure_ascii=False)
json.dump(mapa, open(AQUI / "mapa_frases.json", "w", encoding="utf-8"))

# ---------- bandeiras ----------
isos = {INFO[c["pais"]]["iso2"] for h in historias for c in h.get("paises", []) + h.get("bandeirinhas", []) if c.get("modo", "bandeira") == "bandeira"}
isos |= {INFO[a["pais"]]["iso2"] for e in ENC for a in e.get("accoes", []) if a.get("tipo") == "pais" and a.get("modo") == "bandeira"}
pasta = AQUI / "dados" / "bandeiras"
pasta.mkdir(parents=True, exist_ok=True)
for iso in sorted(isos):
    f = pasta / f"{iso}.png"
    if not f.exists():
        req = urllib.request.Request(f"https://flagcdn.com/w640/{iso}.png", headers={"User-Agent": "GlobeShiftVideoTool/1.0"})
        f.write_bytes(urllib.request.urlopen(req, timeout=60).read())
n = sum(len(l.split()) for l in linhas if not l.startswith("#"))
print(f"cenas {len(historias)} · frases {k + 1} · palavras {n} (~{n / 170 * 60:.0f} s) · bandeiras {sorted(isos)}")
