#!/bin/sh
# Renders the PNG and ICO icons from public/favicon.svg. Needs rsvg-convert and ImageMagick.
# Apple and Android round the corners themselves, so their icons are square (full bleed).
set -e
cd "$(dirname "$0")/../public"
square=$(mktemp --suffix=.svg)
sed 's/ rx="5"//' favicon.svg > "$square"
rsvg-convert -w 180 -h 180 "$square" -o apple-touch-icon.png
rsvg-convert -w 192 -h 192 "$square" -o icon-192.png
rsvg-convert -w 512 -h 512 "$square" -o icon-512.png
tmp=$(mktemp -d)
for s in 16 32 48; do rsvg-convert -w $s -h $s favicon.svg -o "$tmp/$s.png"; done
magick "$tmp/16.png" "$tmp/32.png" "$tmp/48.png" favicon.ico
rm -rf "$tmp" "$square"
