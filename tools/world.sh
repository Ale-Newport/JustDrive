#!/bin/bash
set -euo pipefail
mkdir -p .cache
curl -fsSL --retry 3 https://github.com/Ale-Newport/JustDrive/releases/download/map-261220/world-261220.zip -o .cache/world-261220.zip
echo "2ff9fb7c59211a05bac467b41ce2608c948fc722ecc2e7f17dd210dec0c05bf7  .cache/world-261220.zip" | shasum -a 256 -c -
unzip -qo .cache/world-261220.zip -d public
curl -fsSL --retry 3 https://github.com/Ale-Newport/JustDrive/releases/download/gc-mdt-1/gc-mdt-1.zip -o .cache/gc-mdt-1.zip
echo "3fdc08a20e5ece94ab97424b4025aa0b03d543cea2ab3fc3d03fc1fb0f68e048  .cache/gc-mdt-1.zip" | shasum -a 256 -c -
unzip -qo .cache/gc-mdt-1.zip -d public
node tools/prepare.mjs
