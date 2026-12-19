#!/usr/bin/env bash
# Optional refresh from Rupert's local originals. No originals needed for normal builds.
set -eu
cd "$(dirname "$0")/.."
games=${1:-..}
street="$games/catWarfare-streetfight/brainstorming/unity-probe/projekt/Assets/Prototypes"
tactics="$games/catWarfare/assets"
alley="$games/catWarfare-3d/game/audio"
fonts="$games/catWarfare/node_modules/@fontsource/skranji"
mkdir -p art
pack() {
  local file=$1 out=$2 size=${3:-0}
  if [[ $size -gt 0 ]]; then
    cwebp -quiet -q 88 -resize "$size" 0 "$file" -o "art/$out.webp"
  else
    cwebp -quiet -q 88 "$file" -o "art/$out.webp"
  fi
}
for f in "$street"/Level/Bilder/v90-*.png; do pack "$f" "cat-$(basename "$f" .png | cut -d- -f2)" 368; done
for f in "$street"/Level/Gegner/*-v90-*.png; do
  name=$(basename "$f" .png)
  case "$name" in
    spaeher*) continue ;;
  esac
  pack "$f" "${name/-v90/}" 352
done
for f in "$street"/Level/Kulisse/*.png "$street"/Level/Hud/{herz,herz-leer,katze,koenig,marke,strich,strich-hell,zettel,titel,sieg}.png; do
  pack "$f" "$(basename "$f" .png)"
done
pack "$tactics/game/prop-cat-sign.png" katzenschild 263
pack "$tactics/game/prop-lantern.png" lampion 136
for hero in hedgehog fox hound rat crow raccoon boss rabbit pigeon; do pack "$tactics/game/portrait-$hero.png" "portrait-$hero"; done
for hero in leader kitten hedgehog fox hound boss rabbit pigeon rat; do pack "$tactics/game/$hero.webp" "cast-$hero" 400; done
for number in 05 06 07 08 09; do pack "$tactics"/concepts/"$number"-*.png "panel-$number" 1170; done
pack "$tactics/game/title.jpg" panel-finale 1440
cp "$tactics/game/"{paper,backdrop,backdrop-courtyard}.jpg art/
for f in "$alley"/music_{swing_01,swing_02,swing_03,alley}.ogg; do
  ffmpeg -loglevel error -y -i "$f" -codec:a libmp3lame -b:a 144k "art/$(basename "$f" .ogg).mp3"
done
cp "$tactics/audio/playback/"{click,defeat,rally,victory,select,callSwarm}.mp3 art/
cp "$alley"/{padded_hit_01,padded_hit_02,umbrella_jab,umbrella_sweep,tatters_hurt,rival_hurt}.wav art/
cp "$street"/Kampfgefuehl/Audio/{parade,warnsignal-rot,treffer-abflug}.wav art/
# The release already bundles the fonts and their license alongside the media sources.
if [[ -d "$fonts" ]]; then
  cp "$fonts/files/skranji-latin-700-normal.woff2" art/title.woff2
  cp "$fonts/files/skranji-latin-400-normal.woff2" art/body.woff2
  cp "$fonts/LICENSE" docs/licensing/Skranji-OFL-1.1.txt
fi
