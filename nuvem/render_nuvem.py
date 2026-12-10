"""Render na nuvem (repositório PÚBLICO globeshift-motor). Fase II, 10 Dez 2026.

Entrada: GS_PACOTE (base64) = episodio.json comprimido e encriptado (AES-256, chave GS_CHAVE_NUVEM).
Saída:   saida.bin = tar com o MP4, a capa, o relatorio.json e o registo do motor, encriptado com a mesma chave.

Nada do conteúdo aparece nos registos públicos: o motor escreve para um ficheiro que só sai encriptado.
"""
import base64
import gzip
import json
import os
import subprocess
import sys
import tarfile
import time
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
MOTOR = RAIZ / "map-engine" / "episodios" / "NOTICIA"
TRAB = RAIZ / "_trabalho"
SAIDA = TRAB / "saida"


def openssl(args, dados):
    r = subprocess.run(["openssl", "enc", *args, "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-pass", "env:GS_CHAVE_NUVEM"],
                       input=dados, capture_output=True)
    if r.returncode:
        sys.exit("openssl falhou (chave errada ou pacote corrompido)")
    return r.stdout


def main():
    if not os.environ.get("GS_CHAVE_NUVEM"):
        sys.exit("falta o segredo GS_CHAVE_NUVEM")
    TRAB.mkdir(exist_ok=True)
    SAIDA.mkdir(exist_ok=True)
    ep = json.loads(gzip.decompress(openssl(["-d"], base64.b64decode(os.environ["GS_PACOTE"]))))
    ep_path = TRAB / "episodio.json"
    ep_path.write_text(json.dumps(ep, ensure_ascii=False), encoding="utf-8")
    # texturas de pormenor: o motor só as reescreve quando o episódio tem zooms fortes; no PC ficam as do vídeo
    # anterior. Aqui começa-se sempre com quadrados neutros (não se usam se o detalhes.json vier vazio).
    from PIL import Image
    for nome in ("regiao.jpg", "detalhe.jpg"):
        if not (MOTOR / "dados" / nome).exists():
            Image.new("RGB", (64, 64), (10, 20, 40)).save(MOTOR / "dados" / nome)
    t0 = time.time()
    with open(SAIDA / "motor.log", "w", encoding="utf-8") as log:
        r = subprocess.run([sys.executable, "render_noticia.py", str(ep_path), "--saida", str(SAIDA)],
                           cwd=MOTOR, stdout=log, stderr=subprocess.STDOUT)
    (SAIDA / "nuvem.json").write_text(json.dumps({"codigo": r.returncode, "segundos": round(time.time() - t0),
                                                  "trabalho": os.environ.get("GS_TRABALHO", "")}), encoding="utf-8")
    # prévia para o Telegram (720p, < 48 MB), feita aqui: o bot não precisa de ffmpeg
    mp4s = [p for p in SAIDA.glob("*.mp4") if not p.name.startswith("previa")]
    if mp4s:
        prev = SAIDA / "previa_telegram.mp4"
        for crf in (26, 30, 34, 38):
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4s[0]), "-vf", "scale=720:-2", "-c:v", "libx264",
                            "-crf", str(crf), "-preset", "veryfast", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
                            str(prev)])
            if prev.exists() and prev.stat().st_size < 48 * 1024 * 1024:
                break
    # o relatorio.json aponta para caminhos da máquina da nuvem; quem recolhe usa os nomes dos ficheiros
    with tarfile.open(TRAB / "saida.tar", "w") as t:
        for p in SAIDA.iterdir():
            if p.suffix in (".mp4", ".png", ".json", ".log"):
                t.add(p, arcname=p.name)
    (RAIZ / "saida.bin").write_bytes(openssl(["-e", "-salt"], (TRAB / "saida.tar").read_bytes()))
    print(f"render terminou com código {r.returncode} em {round(time.time() - t0)} s")   # só isto fica no registo público
    return 0 if r.returncode in (0, 3) else 1


if __name__ == "__main__":
    sys.exit(main())
