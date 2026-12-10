#!/bin/bash
# DY01 — GlobeShift Daily: imagem, som, junção e verificação. Uso: bash produzir.sh <pasta_saida> <nome_sem_ext>
set -e
set -o pipefail
G="${1:-/d/Bluetooh 2026/animações/SÉRIES/GLOBE SHIFT/DAILY}"
mkdir -p "$G"
OUT="$G/${2:-DY_teste}.mp4"
ANGULO=gpu node render.mjs video diag/DY_sem_audio.mp4 | tail -1
UV_CACHE_DIR="D:/Projectos Claude 1/videos/.uvcache" PYTHONUTF8=1 uv run --offline --no-project --with numpy --with scipy --with soundfile --with soxr python som.py | tail -3
ffmpeg -v error -y -i diag/DY_sem_audio.mp4 -i mix.wav -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT"
ffprobe -v error -show_entries stream=codec_name,width,height,duration -of csv=p=0 "$OUT"
ffmpeg -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E " I:| Peak:" | tail -2
echo FIM "$OUT"
