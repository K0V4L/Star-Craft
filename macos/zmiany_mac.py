"""Różnice aplikacji na Maca względem gry w wersji web. Nakłada je przygotuj.py na kopię w gra/, plików gry nie zmienia.
Każdy wpis: plik, dawny fragment, nowy fragment. Gdy gra zmieni taki fragment, budowa staje z komunikatem i wpis trzeba dopasować."""

# Życzenie użytkownika z 28.12.2026: okrągłe ikony i obie siatki na macOS i Amidze o 50% większe niż w grze z 27.12.
# Gra w wersji web powiększyła je potem sama (do 75%, zależnie od ekranu), więc tutaj tylko trzymamy wielkość z Maca: 1,5 boku z 27.12.
ZMIANY = [
    ('js/main.js', "$('bar').querySelector('.tm').style.bottom='';", "$('bar').querySelector('.tm').style.bottom='';C.gl=0;"),
    # szeroki ekran
    ('js/main.js', "cap=Math.min(1.75*Math.max(11,", "cap=Math.min(1.5*Math.max(11,"),
    # małe okno: siatka może sięgnąć krawędzi, a wskaźniki po lewej kończą się wtedy nad nią (C.gl to góra siatki)
    ('js/main.js', "const E=C.padY?4:22,", "const E=4,"),
    ('js/main.js', "if(up)tm.style.bottom=(H-y+3)*u+'px';", "if(up)tm.style.bottom=(H-y+3)*u+'px';if(!C.padY&&cx-48-6*c<42)C.gl=y;"),
    ('js/hud.js', "Math.min(H-34,b+56):b]", "Math.min(H-34,b+56,C.gl?C.gl-7:1e9):b]"),
    # układ dla wąskiego obrazu (małe okno z „Większymi pikselami”)
    ('js/main.js', "Math.min((W/C.hk-14)/12,66.5/px/C.hk,H/C.hk*.19/3)", "Math.min((W/C.hk-14)/12,57/px/C.hk,H/C.hk*.2025/3)"),
]


def naloz(gra):
    for plik, stare, nowe in ZMIANY:
        f = gra / plik
        t = f.read_text('utf-8')
        if t.count(stare) != 1:
            raise SystemExit(f'{plik}: zmiana dla Maca nie pasuje do tej wersji gry, popraw zmiany_mac.py: {stare[:70]}')
        f.write_text(t.replace(stare, nowe), 'utf-8')
