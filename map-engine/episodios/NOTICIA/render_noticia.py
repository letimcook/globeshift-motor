"""NOTICIA: produz o MP4 completo de um Short de notícia do GlobeShift a partir de um episodio.json, SEM Claude.

Passos: preparar (noticia.py) → voz (narrar.py, Kokoro) → cenas (montar.py) → imagem (render.mjs) → som (som.py)
→ junção e -14,5 LUFS → capa no fotograma 0 (capa_gs.py) → verificação da voz no MP4 com o Whisper (≥ 90 %).

Uso:  python render_noticia.py <episodio.json> [--saida <pasta>] [--so-prova]
      --so-prova   pára depois das cenas e grava 8 quadros-chave em <saida>/<id>_prova.jpg (sem render longo)
Saída (por omissão GS_SAIDA ou SÉRIES/GLOBE SHIFT/AUTO_NOTICIAS/<id>/):
  <id>.mp4, <id>_capa.png, relatorio.json (passos, duração, LUFS, concordância da voz, avisos)
Código de saída: 0 pronto · 2 faltam peças (fotos/miniaturas) · 3 voz abaixo de 90 % · 1 outro erro.
Requisitos: ver LEIA-ME.md."""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
from difflib import SequenceMatcher
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
AQUI = Path(__file__).resolve().parent
UV_CACHE = os.environ.get("GS_UV_CACHE", str(AQUI.parents[2] / ".uvcache"))   # cache com kokoro-onnx e faster-whisper
SAIDA_BASE = Path(os.environ.get("GS_SAIDA", r"D:\Bluetooh 2026\animações\SÉRIES\GLOBE SHIFT\AUTO_NOTICIAS"))
PY_PACOTES = ["kokoro-onnx", "faster-whisper", "soundfile", "numpy", "scipy", "soxr"]

ap = argparse.ArgumentParser()
ap.add_argument("episodio")
ap.add_argument("--saida")
ap.add_argument("--so-prova", action="store_true")
A = ap.parse_args()
EP_PATH = Path(A.episodio).resolve()
EP = json.load(open(EP_PATH, encoding="utf-8"))
EID = re.sub(r"[^\w-]+", "_", EP.get("id") or EP_PATH.parent.name)
OUT = Path(A.saida) if A.saida else SAIDA_BASE / EID
OUT.mkdir(parents=True, exist_ok=True)
REL = dict(id=EID, episodio=str(EP_PATH), inicio=time.strftime("%Y-%m-%d %H:%M:%S"), passos=[], avisos=[])
LOCK = AQUI / "diag" / "EM_USO.lock"


def grava_rel():
    json.dump(REL, open(OUT / "relatorio.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)


def passo(nome, cmd, uv=False, env=None, ok=(0,)):
    if uv:
        # nuvem: GS_UV_OFFLINE=0 deixa o uv descarregar os pacotes
        cmd = ["uv", "run"] + (["--offline"] if os.environ.get("GS_UV_OFFLINE", "1") == "1" else []) + ["--no-project"] + sum([["--with", p] for p in PY_PACOTES], []) + cmd
    t0 = time.time()
    e = {**os.environ, "PYTHONUTF8": "1", "PYTHONIOENCODING": "utf-8", "UV_CACHE_DIR": UV_CACHE, **(env or {})}
    # 13 Dez: até 3 tentativas — falhas de rede (tiles, bandeiras, pacotes uv) e do browser são passageiras.
    # O código 2 (faltam peças) e os códigos aceites não se repetem.
    for tentativa in range(3):
        # sem janela: corre a partir do pythonw da tarefa agendada, e cada passo abria uma consola preta
        r = subprocess.run(cmd, cwd=AQUI, env=e, capture_output=True, text=True, encoding="utf-8", errors="replace",
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        if r.returncode in ok or r.returncode == 2 or tentativa == 2:
            break
        REL["avisos"].append(f"AVISO {nome}: falhou com {r.returncode} (tentativa {tentativa + 1}); a repetir: "
                             + (r.stdout + r.stderr).strip()[-200:].replace("\n", " "))
        time.sleep(10 * (tentativa + 1))
    saida = (r.stdout + r.stderr).strip()
    REL["passos"].append(dict(passo=nome, codigo=r.returncode, s=round(time.time() - t0, 1), fim=saida[-600:]))
    for l in saida.splitlines():
        if l.startswith("AVISO"):
            REL["avisos"].append(l)
    grava_rel()
    print(f"[{nome}] {r.returncode} ({time.time() - t0:.0f} s)")
    if r.returncode not in ok:
        print(saida[-1500:])
        raise SystemExit(2 if r.returncode == 2 else 1)
    return saida


def foco_capa(capa):
    """§11: um ponto focal. Põe grande, ao centro, a foto da 1.ª pessoa ou a 1.ª miniatura do episódio (o que o gancho mostra)."""
    from PIL import Image, ImageFilter
    img = Image.open(capa).convert("RGBA")
    cand = []
    for c in sorted(EP.get("cenas") or [], key=lambda c: c.get("frase", 99)):
        for f in c.get("fotos", []):
            k = re.sub(r"[^a-z0-9]+", "_", f["pessoa"].lower()).strip("_")
            cand.append(AQUI / "dados" / "fotos" / f"{k}.png")
        for m in c.get("miniaturas", []):
            cand.append(AQUI / "dados" / "mini" / f"{m['nome']}.png")
    # formato v2; 25 Dez: no Daily (historias) a encenação está dentro de cada história, e a capa fala da mais forte (a última)
    encs = sorted(EP.get("encenacao") or [], key=lambda e: e.get("frase", 0)) or \
        [e for h in reversed(EP.get("historias") or []) for e in (h.get("encenacao") or [])]
    for e in encs:
        for a in e.get("accoes", []):
            if a.get("tipo") == "foto":
                k = re.sub(r"[^a-z0-9]+", "_", a["pessoa"].lower()).strip("_")
                cand.append(AQUI / "dados" / "fotos" / f"{k}.png")
            if a.get("img") or a.get("miniatura"):
                cand.append(AQUI / "dados" / "mini" / f"{a.get('miniatura') or a.get('img')}.png")
            elif a.get("veiculo"):
                n3d = {"aviao": "n3d_aviao", "missil": "n3d_missil", "petroleiro": "n3d_petroleiro", "navio": "n3d_contratorpedeiro", "drone_naval": "n3d_drone_naval"}
                if a["veiculo"] in n3d:
                    cand.append(AQUI / "dados" / "mini" / f"{n3d[a['veiculo']]}.png")
    # 1.º o campo explícito "capa_foco" (nome da miniatura ou da pessoa); 2.º a peça que corresponde às palavras da capa
    PISTAS = {"tanker": "petroleiro", "oil": "petroleiro", "jet": "aviao", "plane": "aviao", "fighter": "aviao", "missile": "missil",
              "drone": "drone", "ship": "contratorpedeiro", "warship": "contratorpedeiro", "navy": "contratorpedeiro", "boat": "drone_naval",
              "train": "comboio", "truck": "camiao", "cargo": "graneleiro"}
    foco = (EP.get("capa_foco") or "").lower()
    pistas = [PISTAS[w] for w in re.findall(r"[a-z]+", (EP.get("capa") or "").lower()) if w in PISTAS]
    existentes = [c for c in cand if c.exists()]
    alvo = next((c for c in existentes if foco and foco.replace(" ", "_") in c.stem), None)         or next((c for pz in pistas for c in existentes if pz in c.stem), None)         or next(iter(existentes), None)
    if not alvo:
        REL["avisos"].append("capa sem ponto focal (não há foto nem miniatura)"); return
    # na capa, a versão pintada da biblioteca (vista de lado, rica) é melhor do que a peça 3D vista de cima
    PINTADA = {"n3d_aviao": "caca", "n3d_petroleiro": "petroleiro", "n3d_contratorpedeiro": "corveta", "n3d_missil": "missil_cruzeiro", "n3d_graneleiro": "graneleiro"}
    if alvo.stem in PINTADA:
        alt = AQUI / "dados" / "mini" / f"{PINTADA[alvo.stem]}.png"
        if alt.exists():
            alvo = alt
    peca = Image.open(alvo).convert("RGBA")
    peca = peca.crop(peca.getbbox() or (0, 0, *peca.size))
    e = min(820 / peca.width, 760 / peca.height)
    peca = peca.resize((int(peca.width * e), int(peca.height * e)), Image.LANCZOS)
    x, y = (1080 - peca.width) // 2, 1180 - peca.height // 2
    sombra = Image.new("RGBA", img.size, (0, 0, 0, 0))
    a = peca.split()[3].point(lambda v: int(v * 0.75))
    sombra.paste((0, 0, 0, 255), (x + 14, y + 26), a)
    img.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(18)))
    img.alpha_composite(peca, (x, y))
    img.convert("RGB").save(capa)
    REL["capa_foco"] = alvo.name


def FF_CAPA(tmp, capa, mp4):
    return ["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-loop", "1", "-i", str(capa), "-filter_complex",
            "[1:v]scale=1080:1920,format=yuv420p[c];[0:v][c]overlay=0:0:enable='eq(n,0)':shortest=1[v]", "-map", "[v]",
            "-map", "0:a", "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "copy",
            "-movflags", "+faststart", str(mp4)]


def _vivo(pid):
    """10 Dez: a trava guarda o PID; a de um processo que já morreu (rede/PC caiu a meio) não conta."""
    try:
        import ctypes
        h = ctypes.windll.kernel32.OpenProcess(0x1000, False, int(pid))
        if not h:
            return False
        c = ctypes.c_ulong()
        ctypes.windll.kernel32.GetExitCodeProcess(h, ctypes.byref(c))
        ctypes.windll.kernel32.CloseHandle(h)
        return c.value == 259
    except Exception:  # noqa: BLE001
        return True


if LOCK.exists() and time.time() - LOCK.stat().st_mtime < 3 * 3600:
    dono = LOCK.read_text(encoding="utf-8", errors="replace").split("|")
    if len(dono) == 2 and dono[1].strip().isdigit() and not _vivo(dono[1].strip()):
        print(f"trava de um render que já morreu ({dono[0]}); sigo")
    else:
        print("o motor NOTICIA está ocupado (diag/EM_USO.lock)"); sys.exit(1)
LOCK.parent.mkdir(exist_ok=True)
LOCK.write_text(f"{EID}|{os.getpid()}")
try:
    passo("preparar", [sys.executable, "noticia.py", str(EP_PATH)])
    passo("texturas", [sys.executable, "texturas.py", "detalhes"])     # Sentinel-2 das zonas de zoom (cache em D:/Cache_C/tiles)
    passo("voz", ["python", "narrar.py"], uv=True)
    passo("cenas", [sys.executable, "montar.py"])
    cfg = json.load(open(AQUI / "cfg.json", encoding="utf-8"))
    tempos = json.load(open(AQUI / "tempos.json", encoding="utf-8"))
    DUR = cfg["dur"]

    if A.so_prova:
        ts = [round(DUR * k / 8 + 0.8, 2) for k in range(8)]
        passo("prova", ["node", "render.mjs", "quadros", *map(str, ts)], env={"ANGULO": "gpu"})
        shutil.copy(AQUI / "diag" / "grade.jpg", OUT / f"{EID}_prova.jpg")
        REL["prova"] = str(OUT / f"{EID}_prova.jpg"); grava_rel()
        print("prova", REL["prova"]); sys.exit(0)

    passo("imagem", ["node", "render.mjs", "video", "diag/sem_audio.mp4"], env={"ANGULO": "gpu"})
    passo("som", ["python", "som.py"], uv=True)
    mp4 = OUT / f"{EID}.mp4"
    tmp = AQUI / "diag" / "com_som.mp4"
    passo("juntar", ["ffmpeg", "-v", "error", "-y", "-i", "diag/sem_audio.mp4", "-i", "mix.wav", "-filter_complex",
                     "[1:a]loudnorm=I=-14.5:TP=-1.5:LRA=11[a]", "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac",
                     "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", str(tmp)])

    if not EP.get("capa"):
        # 25 Dez: nunca sai sem capa. Daily → «LAST 24 HOURS»; Short → as 3 primeiras palavras do título
        tit = (EP.get("titulos") or [EP.get("titulo") or ""])[0] if (EP.get("titulos") or EP.get("titulo")) else ""
        EP["capa"] = "LAST 24 HOURS" if EP.get("historias") else (" ".join(re.sub(r"[^\w\s'-]", "", tit).split()[:3]) or "BREAKING NEWS")
        EP.setdefault("capa_pilula", "TODAY" if EP.get("historias") else "BREAKING")
        REL["avisos"].append(f"capa em falta no episódio: usada «{EP['capa']}»")
    if EP.get("modelo") == "pergunta":
        # 2 Jan 2027 (pedido do utilizador): a capa é a de sempre da série: globo + «THE LAST 24 HOURS IN GEOPOLITICS» + data, sem legenda
        capa = OUT / f"{EID}_capa.png"
        cfg_bak = (AQUI / "cfg.json").read_text(encoding="utf-8")
        c2 = json.loads(cfg_bak)
        t_capa = round(c2["aberturaD"]["de"] + 1.9, 2)
        for k in ("legTopo", "selos", "cabecalhos", "legendas", "chips", "apelos2", "pinos", "retratos", "cartoes", "janelasD", "paisesD", "impactos"):
            c2[k] = []
        (AQUI / "cfg.json").write_text(json.dumps(c2, ensure_ascii=False), encoding="utf-8")
        try:
            passo("capa", ["node", "render.mjs", "quadros", str(t_capa), str(t_capa)], env={"ANGULO": "gpu"})
        finally:
            (AQUI / "cfg.json").write_text(cfg_bak, encoding="utf-8")
        from PIL import Image
        Image.open(AQUI / "diag" / "q00.jpg").convert("RGB").save(capa)
        EP["capa"] = "THE LAST 24 HOURS IN GEOPOLITICS"
        passo("capa_f0", FF_CAPA(tmp, capa, mp4))
    elif EP.get("capa"):
        # capa (§11): fotograma limpo da cena da revelação + texto da capa
        # fotograma da 1.ª cena (o gancho), nunca da revelação: a capa promete sem revelar (§2/§11)
        t_capa = round(min(DUR - 2, (tempos["inicios"][1] if len(tempos["inicios"]) > 1 else 3.0) - 0.3), 2)
        palavras_capa = (EP.get("capa") or "").upper().split()
        meio = max(1, len(palavras_capa) // 2)
        amarelo, branco = " ".join(palavras_capa[:meio]), " ".join(palavras_capa[meio:])
        pilula = (EP.get("capa_pilula") or "BREAKING").upper()
        capa = OUT / f"{EID}_capa.png"
        # capa_gs.py limpa cabeçalhos/legendas/chips/créditos; aqui limpa-se também o que é do motor Daily/NOTICIA
        cfg_bak = (AQUI / "cfg.json").read_text(encoding="utf-8")
        c2 = json.loads(cfg_bak)
        for k in ("legTopo", "cartoes", "janelasD", "selos", "aberturaD", "fechoD", "apelos2", "rotulos", "pinos", "retratos"):
            c2[k] = [] if isinstance(c2.get(k), list) else None
        (AQUI / "cfg.json").write_text(json.dumps(c2, ensure_ascii=False), encoding="utf-8")
        try:
            passo("capa", [sys.executable, str(AQUI.parent / "capa_gs.py"), str(AQUI), str(t_capa), str(capa), pilula, amarelo, branco])
        finally:
            (AQUI / "cfg.json").write_text(cfg_bak, encoding="utf-8")
        foco_capa(capa)
        passo("capa_f0", FF_CAPA(tmp, capa, mp4))
    else:                                    # sem texto de capa (ex.: Daily): o MP4 sai sem capa e fica aviso
        shutil.copy(tmp, mp4); REL["avisos"].append("sem 'capa' no episódio: MP4 sem capa no fotograma 0")

    # som final
    s = passo("lufs", ["ffmpeg", "-hide_banner", "-nostats", "-i", str(mp4), "-af", "ebur128=peak=true", "-f", "null", "-"])
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", s)
    REL["lufs"] = float(m[-1]) if m else None

    # voz no MP4 (§10): Whisper contra o texto do ecrã
    s = passo("verificar_voz", ["python", "verificar_voz.py", str(mp4)], uv=True, ok=(0, 3))
    # 11 Dez: na nuvem o Hugging Face escreve um aviso (stderr) depois do JSON; procura a última linha JSON
    v = next(json.loads(l) for l in reversed(s.strip().splitlines()) if l.lstrip().startswith("{") and "concordancia" in l)
    REL.update(duracao=round(DUR, 2), concordancia_voz=v["concordancia"], palavras_trocadas=v["trocas"][:20], mp4=str(mp4), capa=str(capa) if EP.get("capa") else None)
    for f in ("descricao.txt", "roteiro_v1.md"):
        if (EP_PATH.parent / f).exists() and EP_PATH.parent != OUT:
            shutil.copy(EP_PATH.parent / f, OUT / f)
    REL["fim"] = time.strftime("%Y-%m-%d %H:%M:%S")
    grava_rel()
    print(f"PRONTO {mp4} · {DUR:.1f} s · {REL['lufs']} LUFS · voz {v['concordancia']:.0%}")
    sys.exit(0 if v["concordancia"] >= 0.90 else 3)
finally:
    LOCK.unlink(missing_ok=True)
