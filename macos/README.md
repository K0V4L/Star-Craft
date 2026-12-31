# Storm Craft na macOS
Natywna aplikacja (Swift, WKWebView) z grą w środku. Działa bez internetu. Wymaga macOS 13.3 lub nowszego, na procesorach Apple i Intel (wersji na Intela nie sprawdzano na takim Macu).

## Gotowa gra
`wydania/StormCraft-macOS.zip`: rozpakuj i przenieś „Storm Craft” do folderu Aplikacje. Aplikacja nie ma notaryzacji Apple, więc przy pierwszym uruchomieniu macOS ją zablokuje. Wtedy otwórz Ustawienia systemowe, Prywatność i ochrona, i wybierz „Otwórz mimo to”.

Zapis gry leży w `~/Library/Application Support/Storm Craft/zapis.json`.

## Budowa ze źródeł
1. Raz: `xcode-select --install`.
2. `bash zbuduj.sh` buduje aplikację i kładzie ją w `~/Applications` (zastępuje poprzednią). Do innego folderu: `CEL=folder bash zbuduj.sh`.

Nowa wersja gry: podmień `js`, `data`, `index.html` i `style.css` w `gra-zrodlo/` na te z folderu `web`, potem zbuduj. Na próbę: `GRA=../web CEL=folder bash zbuduj.sh`. Gdy różnica dla Maca nie pasuje do nowej gry, budowa staje i trzeba poprawić `zmiany_mac.py`.

## Pliki
- `gra-zrodlo/`: gra, z której zbudowano tę wersję (30.12.2026, 22:06 UTC).
- `zmiany_mac.py`: różnice dla Maca, czyli rozmiar okrągłych ikon i siatek.
- `zrodla/main.swift`: okno, menu, pliki gry pod `stormcraft://gra/`, zapis i tryb testowy (`--test FOLDER --cicho --czesc N`, folder musi istnieć).
- `zrodla/most.js`: przenosi zapis z localStorage do pliku i zapisuje przy zamykaniu.
- `three/`: three.js 0.160.0.
- `gra/` i `wersja.txt` powstają podczas budowy.

Licencje: `LICENCJE.txt`.
