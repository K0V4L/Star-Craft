# Storm Craft na Amigę 1200 (PiStorm32-lite, Raspberry Pi 4B)
Osobny projekt w C. Gra przeglądarkowa jest tylko źródłem modeli, palety, czcionki, gwiazd i zasad.

## Uruchomienie próbki 0.2
W paczce są dwa programy z tą samą grą:
- `StormCraft3D`: obraz liczy GPU Raspberry Pi (PiStorm3D). To jest główna wersja.
- `StormCraft`: obraz liczy procesor, RTG 640x480 w 256 kolorach albo AGA 320x256. Zostaje do porównań i testów w emulatorze.

1. Zainstaluj PiStorm3D 30.0 z Aminetu (`util/libs/PiStorm3D`): plik `bin/minigl.library` do `LIBS:`. Wymaga Pi 4, AmigaOS 3.x, RTG, w config.txt bez `fast_page_zero`, z trybów 32-bitowych tylko BGRA32, wszystkie biblioteki Picasso96 z jednej wersji.
2. Rozpakuj `StormCraft-0.2.lha` (np. `lha x StormCraft-0.2.lha Work:`).
3. W Shellu wejdź do katalogu programu i uruchom `StormCraft3D`. Gdy pełny ekran się nie otworzy: `StormCraft3D WINDOW`.
4. Pomiar: `StormCraft3D BENCH`. Wynik i ostatni wykonany krok są w `stormcraft3d.log`.

Argumenty StormCraft3D: `WIDTH`, `HEIGHT`, `WINDOW`, `NOSYNC` (bez czekania na ramkę), `BENCH`.
Argumenty StormCraft: `AGA`, `WIDTH 800 HEIGHT 600`, `MODEID 0x...`, `SINGLE`, `BENCH`; dziennik `stormcraft.log`.
Klawisze: strzałki, Q/E, W/S, A/D/R/F, M, Tab, P, K, Backspace, H, Esc. Opis pokazuje się na starcie.

## Co sprawdzono, a czego nie
- StormCraft3D: rysowanie sprawdzone tylko na PC (OSMesa, te same wywołania GL). Program na Amigę się kompiluje, a w emulatorze (AROS, bez GPU) wczytuje dane i poprawnie zgłasza brak minigl.library. Ani jedna klatka nie powstała jeszcze na PiStorm3D.
- StormCraft 0.2: po podziale kodu daje na PC te same klatki co 0.1; w emulatorze sprawdzono start na AGA.
- Emulator FS-UAE z systemem AROS: ekran AGA i ekran RTG działają, klawiatura i wyjście też.
- Nie sprawdzono na prawdziwej Amidze, na AmigaOS 3.x, z Picasso96 ani na Emu68. Podwójne buforowanie nie było testowane na AmigaOS (AROS gasi przy nim obraz, więc tam program używa jednego bufora).
- Ikony nie sprawdzono na Workbenchu; w razie kłopotów uruchom program z Shella.
- Próbka nie ma kolizji: przez stację się przelatuje.
- Prędkości z emulatora nie mówią nic o PiStormie.

## Budowa
- `src/data.c` matematyka, wczytywanie danych, czcionka (wspólne).
- `src/render_gl.c` renderer na GPU: OpenGL 1.x w zakresie MiniGL. Tablice wierzchołków, światło na ścianę liczone przez procesor, kontury z krawędzi, raster jako jedna warstwa na scenę.
- `src/render.c` renderer programowy, 8 bitów: paleta 73 kolorów, raster Bayera, bufor głębi, kontury, planeta liczona promieniami.
- `src/game.c` fizyka (grawitacja, lot ze wspomaganiem i newtonowski), kamera, przyrządy.
- `src/plat_p3d.c` program StormCraft3D, `src/plat_amiga.c` program StormCraft, `src/amiga.c` ich wspólne części. `src/plat_osmesa.c` i `src/plat_host.c` podgląd klatek na PC.
- `src/sc.h`: rzutowanie `I()` zakłada zaokrąglanie do zera w FPU, ustawia je `main()`.
- `narzedzia/swiat.mjs` i `narzedzia/zasoby.py` robią `stormcraft.dat` z plików gry, `narzedzia/ikona.py` ikonę.

    node narzedzia/swiat.mjs <kopia gry z package.json {"type":"module"}> /tmp/swiat.json
    python3 narzedzia/zasoby.py <kopia gry> /tmp/swiat.json wynik/stormcraft.dat
    make            # kompilator w Dockerze: amigadev/crosstools:m68k-amigaos
    make podglad    # wersja do podglądu na PC

`test/`: skrypty emulatora FS-UAE (Xvfb, bez okien).

Do budowania StormCraft3D potrzebne jest SDK z archiwum Aminet `util/libs/PiStorm3D.lha` (30.0): zawartość katalogu `PiStorm3D/SDK` skopiuj do `sdk/`. Gotowe paczki dla Amigi są w `wydania/`.
Uwaga: `narzedzia/zasoby.py` pasuje do wersji gry sprzed 25.12.2026, 18:20 UTC. Do nowszych trzeba go dostosować, dlatego gotowy `wynik/stormcraft.dat` jest w repozytorium.

## Droga do pełnej gry
1. Próbka lotu (jest). Pomiar na prawdziwym sprzęcie decyduje o rozdzielczości.
2. Świat i lot: `world.js`, `flight.js`, `galaxy.js` na C. Układy, autopilot, dokowanie, lądowanie, teren.
3. Port i mapy: handel, stocznia, wyposażenie, mapy, zapis gry.
4. Walka, zlecenia, wydobycie, skok.
5. Dźwięk (Paula lub AHI) i szlify.

PiStorm3D: https://aminet.net/package/util/libs/PiStorm3D

Gwiazdy: katalog HYG 4.1 (CC BY-SA 4.0, astronexus). Kształt lądów: Natural Earth.
