# NOTICIA — encenação POR FRASE (corre depois de cenas.py, dentro de _short20.py).
# Lê DIA["encenacao"]: uma entrada por frase com "cabecalho" e "accoes" (formato em LEIA-ME.md / ESPEC_APP_NOTICIAS.md §Formato v2).
# Cada acção aparece na sua palavra ("palavra", procurada na frase) e fica até ao fim da cena, salvo "ate_frase".
# Regras aplicadas: REGRAS_GLOBESHIFT §4 (padrão TV), §5 (acção por frase), §6 (cor por actor), §8 (foto + placa).
ENC = DIA.get("encenacao") or []
OFF = DIA.get("offset", 0)                      # o Daily tem a abertura como frase 0; a notícia não
COR_PAPEL = {"noticia": "#f2b233", "eua": "#3d8fe6", "adversario": "#e0563b", "neutro": "#ffffff"}
TINTA_PAPEL = {"noticia": "rgba(242,178,51,0.55)", "eua": "rgba(61,143,230,0.55)", "adversario": "rgba(224,86,59,0.6)", "neutro": "rgba(200,206,216,0.35)"}
CHIP_ESTILO = {"numero": dict(fundo="rgba(255,255,255,0.96)", cor="#121820", tam=38),
               "contraste": dict(fundo="rgba(216,52,58,0.96)", tam=36),
               "fonte": dict(fundo="rgba(70,78,90,0.95)", tam=22),
               "neutro": dict(fundo="rgba(18,24,32,0.9)", tam=30)}
ETQ = {"CONFIRMED": "rgba(47,179,138,0.96)", "CLAIMED": "rgba(242,178,51,0.96)", "UNVERIFIED": "rgba(224,86,59,0.96)", "ILLUSTRATIVE": "rgba(120,130,150,0.96)"}
N_FR = MAPA["_fecho"]
# 9 Dez 2026 (regra fixa do utilizador): nunca mais de MAX_MINI miniaturas no ecrã ao mesmo tempo; uma «peca» tem no máximo MAX_GRUPO
MAX_MINI = int(DIA.get("max_miniaturas", 4))
MAX_GRUPO = 3
fim_cena = {}                                   # frase → fim da cena (próxima mudança de vista ou fecho)
_inis = sorted(MAPA[h["id"]] for h in HS)
for k in range(N_FR):
    prox = [i for i in _inis if i > k]
    fim_cena[k] = round(F(prox[0] if prox else N_FR) - 0.12, 2)


# r da vista da cena de cada frase (base para a escala das miniaturas no zoom)
r_cena = {}
for _h in HS:
    for _k in range(MAPA[_h["id"]], N_FR):
        r_cena[_k] = _h["vista"]["r"]


def quando(k, a, defeito):
    w = a.get("palavra")
    if not w:
        return defeito
    w = DIA.get("voz", {}).get(w, w)
    w = re.sub(r"[^\w'-]", "", w.split()[0]) if w.split() else w
    try:
        return p(k, w, a.get("n", 1))
    except ValueError:
        AVISOS.append(f"frase {k - OFF}: palavra '{a['palavra']}' não está na frase; usado o início")
        return defeito


def ate_de(k, a, curto=False):
    if curto and a.get("ate_frase") is None:              # chips e etiquetas: só a sua frase (+0,4 s), salvo "ate_frase"
        return round(min(fim_cena[k], (F(k + 1) if k + 1 <= N_FR else DUR) + 0.4), 2)
    if a.get("ate_frase") is not None:
        k2 = a["ate_frase"] + OFF
        return round(F(k2 + 1) - 0.1 if k2 + 1 <= N_FR else DUR, 2)
    return fim_cena[k]


# pilha de chips por cena, para não se taparem (y 1240 → 1330 → 1420; fonte em baixo)
TROFEUS = []
_ychips = {}
_etq = {}
for e in ENC:
    k = e["frase"] + OFF
    t0 = F(k)
    cb = e.get("cabecalho")
    if cb:
        if DIA.get("ranking"):                 # 10 Dez, ref. Mapvix: só o NOME grande e branco no topo, a entrar com ressalto
            cab.append(dict(de=round(t0, 2), ate=round(F(k + 1) - 0.05 if k + 1 <= N_FR else DUR, 2), data=cb["txt"].upper(), estilo="pais"))
        else:
            cab.append(dict(de=round(t0, 2), ate=round(F(k + 1) - 0.05 if k + 1 <= N_FR else DUR, 2), frase=cb["txt"], **({"data": cb["data"]} if cb.get("data") else {})))
    for a in e.get("accoes", []):
        tp = a.get("tipo")
        de, ate = round(quando(k, a, t0 + 0.3) - 0.12, 2), ate_de(k, a, curto=tp in ("chip", "etiqueta"))
        if tp == "etiqueta" and _etq.get(a["txt"].upper()) and _etq[a["txt"].upper()][0] >= k - 1:
            c0 = _etq[a["txt"].upper()][1]             # a mesma etiqueta na frase anterior: prolonga, não repete
            c0["ate"] = max(c0["ate"], ate)
            _etq[a["txt"].upper()] = (k, c0)
            continue
        if tp in ("chip", "etiqueta"):
            if tp == "etiqueta":
                est = dict(fundo=ETQ.get(a["txt"].upper(), ETQ["ILLUSTRATIVE"]), tam=26)
            else:
                est = CHIP_ESTILO.get(a.get("estilo", "neutro"), CHIP_ESTILO["neutro"])
            n = _ychips.setdefault(k, 0)
            com_cartao = any(c2.get("tipo") == "cartao" for e2 in ENC if e2["frase"] <= k - OFF for c2 in e2.get("accoes", [])
                             if (c2.get("ate_frase", e2["frase"]) if c2.get("ate_frase") is not None else e2["frase"]) >= k - OFF)
            base = 1385 if com_cartao else 1240
            if tp == "etiqueta":
                y = a.get("y") or 1555
            elif a.get("estilo") == "fonte":
                y = a.get("y") or 1610
            else:
                y = a.get("y") or base + 88 * n
                _ychips[k] = n + 1
            ch(a["txt"].upper(), a.get("x", 540), y, de, ate, **est)
            if tp == "etiqueta":
                _etq[a["txt"].upper()] = (k, chips[-1])
        elif tp == "pais":
            from paises_nomes import iso3 as _iso3
            iso3 = _iso3(a["pais"], INFO)
            if not iso3:
                AVISOS.append(f"frase {k - OFF}: país '{a['pais']}' desconhecido (usar ISO3)"); continue
            paisesD.append(dict(pais=iso3, iso2=INFO[iso3]["iso2"], canto=INFO[iso3]["iso2"] in CANTO, modo=a.get("modo", "bandeira"), de=de,
                                ate=ate if a.get("ate_frase") is not None else (fim_cena[k] if DIA.get("abertura") else round(DUR - 0.1, 2)), cor=TINTA_PAPEL.get(a.get("papel", "noticia"))))
            if a.get("etiqueta"):
                pz = a.get("pos") or [INFO[iso3]["lat"], INFO[iso3]["lon"]]
                pinos.append(dict(lat=pz[0], lon=pz[1], t1=a["etiqueta"].upper(), t2=None, de=round(de + 0.15, 2), ate=fim_cena[k]))
        elif tp == "rotulo":
            # 7 Dez: os lugares marcam-se com o pin animado do Daily (cai, assenta com onda, etiqueta de 2 linhas), não com texto solto
            pinos.append(dict(lat=a["pos"][0], lon=a["pos"][1], t1=a["txt"].upper(), t2=(a.get("sub") or "").upper() or None, de=de, ate=ate,
                              **({"lado": a["lado"]} if a.get("lado") else {})))
        elif tp == "pino":
            pinos.append(dict(lat=a["pos"][0], lon=a["pos"][1], t1=a["t1"].upper(), t2=(a.get("t2") or "").upper() or None, de=de, ate=ate, **({"lado": a["lado"]} if a.get("lado") else {})))
        elif tp in ("voo", "patrulha"):
            pts = [a["de"]] + (a.get("via") or []) + [a["ate"]]
            dur = a.get("dur", 2.4 if tp == "voo" else max(2.0, ate - de))
            cor = COR_PAPEL.get(a.get("papel", "noticia"))
            VOOS.append(dict(img=a["img"], caminho=pts, de=de, chega=round(de + dur, 2), ate=ate, l=a.get("l", 120 if tp == "voo" else 100),
                             linear=tp == "patrulha", fica=True, escape=a.get("escape", a.get("veiculo") in ("missil", "aviao", "drone")),
                             # sem linha atrás do veículo (7 Dez): a linha só se usa com "linha": true, para trajectos que importam à notícia
                             alfaRasto=0.28 if a.get("veiculo") in ("missil", "drone") or "missil" in a["img"] else 0.0, vidaRasto=1.4, largRasto=2, cresceRasto=4,
                             trilho=cor if a.get("linha") else None, largTrilho=6 if a.get("linha") else 0, _abatido=bool(a.get("abatido")), _nossa=True,
                             rBase=r_cena.get(k), _papel=a.get("papel", "noticia"), _k=k))
            PECAS_IMG.add(a["img"])
        elif tp == "impacto":
            IMPACTOS.append(dict(lat=a["pos"][0], lon=a["pos"][1], t=round(de + 0.12, 2), ate=ate, e=a.get("e", 0.8), fogo=a.get("fogo", True), rBase=r_cena.get(k)))
            if a.get("t1"):                  # pin no local do impacto, depois do clarão
                pinos.append(dict(lat=a["pos"][0], lon=a["pos"][1], t1=a["t1"].upper(), t2=(a.get("t2") or "").upper() or None, de=round(de + 1.0, 2), ate=ate))
            PECAS_IMG.update({"explosao", "fumo", "fogo"})
        elif tp == "peca":
            # 8 Dez: "n" peças em grupo (entram uma a uma), maiores por omissão, para se lerem no telemóvel
            n_p = max(1, min(int(a.get("n", 1) or 1), MAX_GRUPO))   # 9 Dez: regra fixa, grupos de no máximo 3
            viz = r_cena.get(k) or 2500
            passo = 5200 / viz                                   # ~graus que dão ~90 px no ecrã a esta escala
            for j in range(n_p):
                ang = j * 2.39996
                rr = 0 if j == 0 else passo * (0.55 + 0.25 * (j % 2))
                PECAS.append(dict(img=a["img"], lat=a["pos"][0] + rr * math.sin(ang) * 0.6, lon=a["pos"][1] + rr * math.cos(ang),
                                  de=round(de + 0.18 * j, 2), ate=ate, l=a.get("l", 150), rBase=r_cena.get(k), fase=j * 1.7,
                                  vira=bool(j % 2)))
            PECAS_IMG.add(a["img"])
        elif tp == "trofeus":
            # 10 Dez (pedido do utilizador): a contagem vê-se. n troféus em leque, a entrar um a um; n=0 → taça apagada com um X
            n_t = max(0, min(int(a.get("qtd", 1)), 6))   # "n" é a ocorrência da palavra, por isso a contagem é "qtd"
            TROFEUS.append(dict(img=a.get("miniatura", "taca_mundial"), lat=a["pos"][0], lon=a["pos"][1], n=n_t, de=round(de + a.get("atraso", 0), 2), ate=ate,
                                l=a.get("l", 120), dx=a.get("dx", 0), dy=a.get("dy", -70), rBase=r_cena.get(k),
                                num=a.get("num", True), etq=(a.get("etq") or "").upper() or None, val=a.get("val"), sub=a.get("sub"), silh=bool(a.get("silhueta")), altEtq=a.get("alt_etq"), valNum=a.get("val_num"), conta=a.get("conta", 0.9), valFmt=a.get("val_fmt"), hex=bool(a.get("hex"))))
            PECAS_IMG.add(a.get("miniatura", "taca_mundial"))
            if a.get("cred"):
                cr(de, a["cred"])
        elif tp == "medida":
            MEDIDAS.append(dict(a=a["de"], b=a["ate"], de=de, ate=ate, txt=a["txt"], txtDy=a.get("txtDy", -40)))
        elif tp == "foto":
            retratos.append(dict(src=a["src"], nome=a["pessoa"], cargo=a.get("cargo", "").upper(), x=a.get("x", 880), y=a.get("y", 470), r=a.get("r", 84), de=de, ate=ate))
            cr(de, f"Photo: {a['cred']}")
        elif tp == "cartao":
            ls = linhas_titulo(a["titulo"])
            cartoes.append(dict(fonte=a["fonte"], data=a["data"], titulo=a["titulo"], etiqueta=a.get("etiqueta"), de=de, ate=ate,
                                hl=[round(de + 0.35, 2), round(max(de + 1.0, ate - 0.4), 2)], y=1000, tEtq=round(de + 0.8, 2), _alt=62 + 34 + len(ls) * 52 + 58))
        elif tp == "parede":
            PAREDES.append(dict(pts=a["pts"], de=de, ate=ate, cor=COR_PAPEL.get(a.get("papel", "adversario")), grosso=True))
        else:
            AVISOS.append(f"frase {k - OFF}: acção desconhecida {tp}")


# ---------- linguagem premium: nada de peças sobrepostas sem motivo ----------
# 1) Míssil/drone que chega a uma explosão desaparece no instante do impacto; um avião só desaparece assim se "abatido": true.
# 2) Um avião atacante não fica pousado no alvo: some 0,4 s depois de chegar (o ataque faz-se com um "voo" de míssil a partir dele).
# 3) Mísseis e drones nunca ficam parados no fim do caminho.
# 4) As explosões vivem ~3,5 s (clarão, onda, fumo), não a cena inteira.
# 0) SEM REPOSIÇÃO (7 Dez): o mesmo veículo (mesma miniatura e papel) que reaparece noutra frase da mesma cena não salta
#    para outro sítio nem aparece em duplicado: continua do ponto onde estava, e o anterior acaba nesse instante.
def _no_caminho(v, t):
    pts = v["caminho"]; u = 1.0 if t >= v["chega"] else max(0.0, (t - v["de"]) / max(0.01, v["chega"] - v["de"]))
    seg = [(((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** 0.5) for a, b in zip(pts, pts[1:])]
    alvo = u * sum(seg)
    for (a, b), d in zip(zip(pts, pts[1:]), seg):
        if alvo <= d or d == 0:
            f = alvo / d if d else 0
            return [round(a[0] + (b[0] - a[0]) * f, 4), round(a[1] + (b[1] - a[1]) * f, 4)]
        alvo -= d
    return pts[-1]
_vs = sorted([v for v in VOOS if v.get("_nossa")], key=lambda v: v["de"])
for i, v in enumerate(_vs):
    if any(s_ in v["img"] for s_ in ("missil", "drone", "shahed")):
        continue
    for w in _vs[:i][::-1]:
        if w["img"] == v["img"] and w["_papel"] == v["_papel"] and fim_cena[w["_k"]] == fim_cena[v["_k"]] and w["ate"] >= v["de"] - 0.3:
            v["caminho"] = [_no_caminho(w, v["de"])] + v["caminho"][1:]
            w["ate"] = v["de"]; v["continua"] = True
            break
_imp = [x for x in IMPACTOS]
_novos = [v for v in VOOS if v.get("_nossa")]          # só os desta camada
for v in _novos:
    fim = v["caminho"][-1]
    acerto = [x for x in _imp if abs(x["lat"] - fim[0]) < 0.35 and abs(x["lon"] - fim[1]) < 0.35 and v["de"] <= x["t"] <= v["ate"] + 0.05]
    if v.get("linear"):                     # patrulha: só a corta uma explosão no seu caminho final
        if acerto and v["img"] not in ("n3d_petroleiro", "petroleiro", "n3d_graneleiro"):
            v["ate"] = round(acerto[0]["t"] + 0.05, 2)
        continue
    explode = any(s in v["img"] for s in ("missil", "drone", "shahed")) or v.get("_abatido")
    if acerto and explode:
        t_imp = min(x["t"] for x in acerto)
        v["chega"] = round(min(v["chega"], t_imp), 2)
        v["ate"] = round(t_imp + 0.05, 2)
    elif any(s in v["img"] for s in ("missil", "drone", "shahed")):
        v["ate"] = round(v["chega"] + 0.05, 2)
    else:
        v["ate"] = round(min(v["ate"], v["chega"] + 0.4), 2)
for x in IMPACTOS:
    x["ate"] = round(min(x["ate"], x["t"] + (9 if x.get("fica") else 3.5)), 2)   # «fica»: o fumo do choque acompanha a pergunta
for v in VOOS:
    v.pop("_abatido", None); v.pop("_nossa", None); v.pop("_papel", None); v.pop("_k", None)
# 5) Disparo: um míssil/drone que parte do ponto final de um avião só sai quando o avião lá chega (o avião acelera se for preciso).
for m in _novos:
    if not any(s in m["img"] for s in ("missil", "drone", "shahed")):
        continue
    for v in _novos:
        if v is m or any(s in v["img"] for s in ("missil", "drone", "shahed")):
            continue
        f = v["caminho"][-1]
        if abs(f[0] - m["caminho"][0][0]) < 0.05 and abs(f[1] - m["caminho"][0][1]) < 0.05 and v["chega"] > m["de"]:
            v["de"] = round(min(v["de"], m["de"] - 1.0), 2)
            v["chega"] = round(m["de"], 2)
            v["ate"] = round(m["de"] + 0.35, 2)          # dispara e sai: não fica sobre o alvo
# 6) Patrulhas chegam antes de a cena acabar.
for v in _novos:
    if v.get("linear") and v["chega"] > v["ate"]:
        v["chega"] = round(v["ate"] - 0.1, 2)

# 7) ZOOM DE PORMENOR: o acontecimento vê-se à escala da zona (sem ficar apertado). A câmara chega 0,3 s antes,
#    fica com deriva lenta (≤3,5 %) até ao fim da cena, e a cena seguinte voa a partir daqui (sem vaivém).
for e in ENC:
    k = e["frase"] + OFF
    for a in e.get("accoes", []):
        z = a.get("_zoom")
        if not z:
            continue
        t_ev = round(quando(k, a, F(k) + 0.3) + (0.12 if a.get("tipo") == "impacto" else 0), 2)
        # a câmara já está à escala quando o ataque COMEÇA (avião/míssil que vão para este ponto), não só na explosão
        _ini = [v["de"] for v in VOOS if F(k) - 0.2 <= v["de"] <= t_ev and abs(v["caminho"][-1][0] - z["lat"]) < 0.8 and abs(v["caminho"][-1][1] - z["lon"]) < 0.8]
        if _ini:
            t_ev = max(F(k) + 1.0, min(_ini) + 0.2) + 0.3
        t_fim = fim_cena[k] + 0.12
        vz = dict(lat=z["lat"], lon=z["lon"], r=z["r"], cy=CY, cx=540)
        # a câmara só começa o zoom depois de a cena chegar (nunca corta o voo de chegada a meio: evita desvios)
        cam.sort(key=lambda c: c["t"])                  # as chaves da câmara não vêm por ordem de tempo
        chegada = [c for c in cam if c["t"] <= t_ev - 0.3]
        t0 = max(t_ev - 1.3, chegada[-1]["t"] if chegada else 0)
        t1 = max(t_ev - 0.3, t0 + 0.9)
        base = chegada[-1] if chegada and chegada[-1]["t"] >= t_ev - 1.3 else None
        if base is None:
            antes = [c for c in cam if c["t"] <= t0]
            base = antes[-1] if antes else None
        cam[:] = [c for c in cam if not (t0 < c["t"] <= t_fim)]
        if base is not None and base["t"] < t0:
            plano(t0, {k2: base[k2] for k2 in ("lat", "lon", "r", "cy", "cx") if k2 in base})
        plano(t1, vz)
        plano(t_fim - 0.4, dict(vz, r=round(z["r"] * 1.03)))
        cr(t_ev - 0.3, "Detail: Sentinel-2 cloudless by EOX (CC BY 4.0) · NASA Blue Marble")
cam.sort(key=lambda c: c["t"])


# 8) LIMITE DE MINIATURAS NO ECRÃ (regra fixa de 9 Dez 2026): nunca mais de MAX_MINI ao mesmo tempo.
#    Quando entra uma nova acima do limite, sai a mais antiga (primeiro as peças paradas, depois veículos já chegados).
#    Explosões, fumo e fogo não contam (são efeitos); mísseis e drones em voo contam enquanto voam.
def _limitar_miniaturas():
    itens = [("peca", x) for x in PECAS] + [("voo", v) for v in VOOS]
    cortes = 0
    for _, novo in sorted(itens, key=lambda it: it[1]["de"]):
        t = novo["de"]
        vivos = [(tp, x) for tp, x in itens if x["de"] <= t + 0.01 and x["ate"] > t + 0.05 and x is not novo]
        excesso = len(vivos) + 1 - MAX_MINI
        if excesso <= 0:
            continue
        # sai primeiro: peças paradas mais antigas; depois veículos que já chegaram (não corta nada a meio do voo)
        pod = [(tp, x) for tp, x in vivos if tp == "peca"] + [(tp, x) for tp, x in vivos if tp == "voo" and x.get("chega", 0) <= t]
        pod.sort(key=lambda it: it[1]["de"])
        for tp, x in pod[:excesso]:
            x["ate"] = round(max(x["de"] + 0.6, t - 0.05), 2)
            cortes += 1
    if cortes:
        AVISOS.append(f"limite de {MAX_MINI} miniaturas no ecrã: {cortes} saíram mais cedo (regra fixa de 9 Dez)")
_limitar_miniaturas()


# 9) BANDEIRAS SÓ NA ENTRADA (regra fixa de 9 Dez 2026, pedido do utilizador): a bandeira mostra-se ~3 s quando o país
#    entra na narração e sai mais cedo se outro país entrar logo a seguir; depois o país fica com um contorno fino
#    (cor do papel) sobre o satélite. Se o mesmo país voltar dentro de 10 s, já não repete a bandeira: só o contorno.
BANDEIRA_S = float(DIA.get("bandeira_s", 3.2))
LINHA_PAPEL = {"rgba(242,178,51,0.55)": ("rgba(242,178,51,0.95)", "rgba(242,178,51,0.10)"),
               "rgba(61,143,230,0.55)": ("rgba(90,165,245,0.95)", "rgba(61,143,230,0.10)"),
               "rgba(224,86,59,0.6)": ("rgba(240,96,70,0.95)", "rgba(224,86,59,0.12)"),
               "rgba(200,206,216,0.35)": ("rgba(235,240,246,0.9)", "rgba(200,206,216,0.06)")}
def _bandeiras_so_na_entrada():
    bands = sorted([c for c in paisesD if c.get("modo") == "bandeira"], key=lambda c: c["de"])
    ultima, vivo, fora = {}, {}, []
    for i, c in enumerate(bands):
        linha, tinta = LINHA_PAPEL.get(c.get("cor"), ("rgba(242,178,51,0.95)", "rgba(242,178,51,0.10)"))
        c["linha"], c["tinta"] = linha, tinta
        p0 = vivo.get(c["pais"])
        if p0 is not None and p0["ate"] >= c["de"] - 0.05:
            if c["de"] - ultima[c["pais"]] < 10:
                p0["ate"] = max(p0["ate"], c["ate"])             # o mesmo país outra vez, há pouco: um só contorno
                fora.append(c)
                continue
            p0["ate"] = max(p0["ate"], c["ate"])                 # volta mais tarde: só repete a bandeira, o contorno é o mesmo
            c["semContorno"] = True
        fim = c["de"] + BANDEIRA_S
        outro = [b["de"] for b in bands[i + 1:] if b["pais"] != c["pais"] and b["de"] > c["de"] + 1.2]
        if outro:
            fim = min(fim, outro[0] + 0.3)                       # o país seguinte entra: este cede o lugar
        c["fimBandeira"] = round(max(c["de"] + 1.8, min(fim, c["ate"])), 2)
        if c.get("semContorno"):
            c["ate"] = round(c["fimBandeira"] + 0.05, 2)
        else:
            vivo[c["pais"]] = c
        ultima[c["pais"]] = c["de"]
    paisesD[:] = [c for c in paisesD if not any(c is f for f in fora)]
if DIA.get("ranking"):
    # 10 Dez (pedido do utilizador: design igual às referências): no ranking a bandeira fica em relevo a cena toda
    for c in paisesD:
        if c.get("modo") == "bandeira":
            c["fimBandeira"] = None; c["relevo"] = 1.7; c["fixa"] = True
            _fc = [v for v in fim_cena.values() if v > c["de"] + 0.6]
            c["ate"] = min(c["ate"], min(_fc) if _fc else c["ate"])   # cada bandeira sai com a sua cena (corte limpo, como nas referências)
    _rk = DIA["ranking"]
    if _rk.get("cta"):
        EXTRA["ctaFixo"] = dict(txt=_rk["cta"], acento=_rk.get("acento", ""), de=0.3, ate=round(F(N_FR) - 0.1, 2), y=1780)
else:
    _bandeiras_so_na_entrada()
EXTRA['trofeus'] = TROFEUS
