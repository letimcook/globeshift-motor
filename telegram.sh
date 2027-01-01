#!/bin/bash
# telegram.sh LEGENDA FICHEIRO... : envia ao dono; diz o codigo e o tempo, nunca a chave. Nunca faz falhar o trabalho
[ -n "$TELEGRAM_TOKEN" ] && [ -n "$TELEGRAM_CHAT" ] || { echo "sem chaves do Telegram"; exit 0; }
L=$1; shift
manda() { # METODO CAMPO FICHEIRO
  r=$(curl -sS --http1.1 --connect-timeout 20 --max-time 200 -H "Expect:" -w '\n%{http_code} %{time_total}s enviados %{size_upload}' --form-string "chat_id=$TELEGRAM_CHAT" --form-string "caption=$L" --form-string "supports_streaming=true" -F "$2=@$3" "https://api.telegram.org/bot$TELEGRAM_TOKEN/$1" 2>/dev/null); k=$?
  echo "$1 $(stat -c %s "$3") bytes: curl $k, codigo $(tail -1 <<<"$r") $(grep -o '"description":"[^"]*"' <<<"$r" | head -1)"; grep -q '"ok":true' <<<"$r"; }
for f in "$@"; do [ -s "$f" ] || continue
  case $f in
  *.mp4) manda sendVideo video "$f" && { echo enviado; continue; }
    D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f"); B=$(python3 -c "print(int(18*8192/$D-100))")
    ffmpeg -v error -y -i "$f" -vf scale=1280:-2 -c:v libx264 -preset veryfast -b:v ${B}k -maxrate ${B}k -bufsize ${B}k -c:a aac -b:a 96k -movflags +faststart pequeno.mp4 2>/dev/null; manda sendVideo video pequeno.mp4 && echo "enviado em versao pequena" || echo "o Telegram nao aceitou";;
  *.mp3) manda sendAudio audio "$f" && echo enviado;;
  *) manda sendDocument document "$f" && echo enviado;;
  esac
done; exit 0
