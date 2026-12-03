#!/usr/bin/env bash
# =========================================================
# KODARA Labs · Construir la versión optimizada del sitio
#
# Qué hace (para que PageSpeed salga en verde):
#   1. Une css/fonts.css + styles.css + pro.css + chatbot.css,
#      los minifica y los incrusta en index.html (sin peticiones
#      que bloqueen el primer dibujo de la página).
#   2. Une js/main.js + pro.js en js/app.js (el chatbot se carga después)
#      (un solo archivo que se carga con "defer").
#
# Edita siempre los archivos originales de css/ y js/ y luego
# ejecuta, desde la carpeta del proyecto (Git Bash):
#     bash herramientas/construir.sh
# =========================================================
set -euo pipefail
cd "$(dirname "$0")/.."

# 1) CSS minificado (quita comentarios y espacios sobrantes)
css=$(cat css/fonts.css css/styles.css css/pro.css css/chatbot.css \
  | perl -0777 -pe 's{/\*.*?\*/}{}gs; s/\s+/ /g; s/\s*([{};,>])\s*/$1/g; s/;}/}/g; s/^\s+|\s+$//g')

CSS="$css" perl -0777 -i -pe '
  s{(<!-- CSS:INICIO[^>]*-->).*?(<!-- CSS:FIN -->)}{$1\n  <style>$ENV{CSS}</style>\n  $2}s
' index.html

# 2) JS en un solo archivo
{
  echo "/* Generado por herramientas/construir.sh a partir de js/main.js y js/pro.js (chatbot.js se carga aparte, después). No editar aquí. */"
  for f in js/main.js js/pro.js; do
    echo ";"
    # Compactado seguro: quita comentarios de línea completa, bloques /* */ que
    # empiezan al inicio de línea, la sangría y las líneas vacías.
    perl -0777 -pe 's{^[ \t]*/\*.*?\*/[ \t]*\n}{}gms' "$f" | perl -ne 'next if m{^\s*//}; s/^[ \t]+//; print unless /^\s*$/'
  done
} > js/app.js

printf 'Listo: CSS incrustado (%s bytes) y js/app.js (%s bytes)\n' "${#css}" "$(wc -c < js/app.js)"
