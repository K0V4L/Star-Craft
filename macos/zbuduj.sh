#!/bin/bash
# Kopiuje grę z gra-zrodlo (albo z folderu GRA=…), nakłada zmiany_mac.py, buduje "Storm Craft.app" i kładzie ją w ~/Applications (zastępuje poprzednią).
# Wymaga narzędzi Apple (raz: xcode-select --install). Użycie: bash zbuduj.sh, a do innego folderu: CEL=folder bash zbuduj.sh
set -euo pipefail
cd "$(dirname "$0")"
xcrun --find swiftc >/dev/null 2>&1 || { echo "Brak narzędzi Apple. Uruchom: xcode-select --install"; exit 1; }
python3 przygotuj.py ${GRA:+"$GRA"}
W="$(mktemp -d)"; trap 'rm -rf "$W"' EXIT
A="$W/Storm Craft.app"; C="$A/Contents"
mkdir -p "$C/MacOS" "$C/Resources"
for arch in arm64 x86_64; do
  xcrun swiftc -O -swift-version 5 -target "$arch-apple-macos13.3" zrodla/main.swift -o "$W/$arch"
done
lipo -create "$W/arm64" "$W/x86_64" -output "$C/MacOS/StormCraft"
cp zrodla/Info.plist "$C/Info.plist"
cp zrodla/StormCraft.icns zrodla/most.js "$C/Resources/"
cp -R gra "$C/Resources/gra"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $(cat wersja.txt)" "$C/Info.plist"
xattr -cr "$A"
codesign --force --sign - "$A"
codesign --verify --strict "$A"
CEL="${CEL:-$HOME/Applications}"; mkdir -p "$CEL"
if pgrep -f "$CEL/Storm Craft.app/Contents/MacOS/StormCraft" >/dev/null; then echo "Gra jest uruchomiona. Zamknij ją i uruchom skrypt ponownie."; exit 1; fi
rm -rf "$CEL/Storm Craft.app"
ditto "$A" "$CEL/Storm Craft.app"
echo "Gotowe: $CEL/Storm Craft.app"
