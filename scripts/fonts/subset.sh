#!/usr/bin/env bash
# Refaz os recortes de src/assets/fonts a partir dos variáveis "latin" do Google Fonts.
# Requer fontTools com brotli: python3 -m venv /tmp/ft && /tmp/ft/bin/pip install fonttools brotli
# uso: FT=/tmp/ft/bin scripts/fonts/subset.sh <inter.woff2> <space-grotesk.woff2> <jetbrains-mono.woff2>
# (os originais saem em .next/static/media num build com next/font/google, ou do Google Fonts).
# Ao mudar a lista de caracteres, atualize o unicode-range das três fontes em src/lib/fonts.ts.
set -euo pipefail
FT=${FT:-}
OUT=src/assets/fonts
U="U+0020-007E,U+00A0,U+00A7,U+00A9,U+00AA,U+00AB,U+00B0,U+00B2,U+00B7,U+00BA,U+00BB,U+00C0-00C3,U+00C7,U+00C9,U+00CA,U+00CD,U+00D3-00D5,U+00D7,U+00DA,U+00E0-00E3,U+00E7,U+00E9,U+00EA,U+00ED,U+00F3-00F5,U+00F7,U+00FA,U+00FC,U+2013-2014,U+2018-2019,U+201C-201D,U+2022,U+2026,U+2039-203A,U+20AC,U+2190-2193,U+2197,U+21B5,U+2212,U+2248,U+2264-2265"
FEAT="kern,liga,calt,ccmp,locl,mark,mkmk,case,tnum,zero"
cut() { # origem, destino, peso mín, peso máx
  "${FT}fonttools" varLib.instancer "$1" "wght=$3:$4" -o "/tmp/$2.ttf" -q
  "${FT}pyftsubset" "/tmp/$2.ttf" --unicodes="$U" --layout-features="$FEAT" --flavor=woff2 --output-file="$OUT/$2.woff2"
  rm -f "/tmp/$2.ttf"
}
cut "$1" inter-latin-wght 400 700
cut "$2" space-grotesk-latin-wght 500 700
cut "$3" jetbrains-mono-latin-wght 400 700
ls -l "$OUT"
