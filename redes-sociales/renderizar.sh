#!/usr/bin/env bash
# Renderiza las plantillas HTML a PNG con Chrome headless (Git Bash en Windows).
# Uso:  bash renderizar.sh                  (todas)
#       bash renderizar.sh 02-paginas-web   (solo una)
# Chrome headless reserva parte de la ventana, por eso se captura con margen
# extra y luego se recorta al tamaño exacto con recortar.ps1.
set -e
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
DIR="$(cd "$(dirname "$0")" && pwd)"
WIN_DIR="$(cygpath -m "$DIR")"
URL_DIR="file:///$(echo "$WIN_DIR" | sed 's/ /%20/g')"
TMP="$(cygpath -w "${TEMP:-/tmp}")"
PROFILE="$TMP\kodara-chrome-render"

# nombre:ancho:alto
ITEMS="
01-marca:1080:1080
02-paginas-web:1080:1080
03-sistemas:1080:1080
04-invitaciones:1080:1080
05-software-medida:1080:1080
06-experiencia:1080:1080
story-01-servicios:1080:1920
story-02-invitaciones:1080:1920
story-03-cta:1080:1920
logo-1080:1080:1080
portada-facebook-1640x624:1640:624
portada-linkedin-1128x191:1128:191
"
for it in $ITEMS; do
  name="${it%%:*}"; rest="${it#*:}"; w="${rest%%:*}"; h="${rest#*:}"
  if [ -n "$1" ] && [ "$1" != "$name" ]; then continue; fi
  [ -f "$DIR/plantillas/$name.html" ] || { echo "falta $name.html"; continue; }
  raw="$TMP\kodara-$name-raw.png"
  out="$(cygpath -w "$DIR/png/$name.png")"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --user-data-dir="$PROFILE" --window-size=$((w+200)),$((h+300)) --virtual-time-budget=8000 \
    --screenshot="$raw" "$URL_DIR/plantillas/$name.html" >/dev/null 2>&1
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$DIR/recortar.ps1")" -In "$raw" -Out "$out" -W $w -H $h
  rm -f "$(cygpath -u "$raw")"
  echo "OK  png/$name.png  (${w}x${h})"
done
