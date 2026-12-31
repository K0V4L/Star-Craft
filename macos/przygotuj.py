#!/usr/bin/env python3
"""Kopiuje bieżącą grę do gra/ i dopasowuje ją do aplikacji. Folder gry jest tylko czytany.
Na koniec nakłada różnice dla Maca z zmiany_mac.py.
Użycie: python3 przygotuj.py [--ikona] [folder gry, domyślnie gra-zrodlo]
--ikona tworzy na nowo zrodla/StormCraft.icns (wymaga: pip install pillow)."""
import pathlib
import re
import shutil
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
args = [a for a in sys.argv[1:] if a != '--ikona']
GAME = pathlib.Path(args[0]).resolve() if args else HERE / 'gra-zrodlo'
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True
from zmiany_mac import naloz
CDN = re.compile(r'https://cdn\.jsdelivr\.net/npm/three@0\.160\.0/build/three\.min\.js')


def icon(out):
    from PIL import Image, ImageDraw
    im = Image.open(HERE.parent / 'StormCraft-gra/art/StormCraft-niebieskie.jpeg').convert('RGB')
    s = im.width / 2048  # kadr ten sam co w art/icon.py gry
    im = im.crop([round(v * s) for v in (477, 307, 1664, 1494)]).resize((824, 824), Image.LANCZOS)
    m = Image.new('L', (824 * 4, 824 * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, 824 * 4 - 1, 824 * 4 - 1), 185 * 4, fill=255)
    o = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    o.paste(im, (100, 100), m.resize((824, 824), Image.LANCZOS))
    o.save(out, format='ICNS')


def main():
    html, n = CDN.subn('three.min.js', (GAME / 'index.html').read_text('utf-8'))
    if n != 1:
        sys.exit('index.html: nie znaleziono three.js 0.160.0, sprawdź wersję')
    for text, name in [(html, 'index.html'), *((f.read_text('utf-8'), f.name) for f in [GAME / 'style.css', *(GAME / 'js').glob('*.js')])]:
        bad = re.findall(r'(?:src|href)="https?://[^"]+|url\(["\']?https?://|(?:fetch|import)\(?\s*["\']https?://', text)
        if bad:
            sys.exit(f'{name}: plik z internetu {bad}')
    g = HERE / 'gra'
    if g.exists():
        shutil.rmtree(g)
    g.mkdir()
    for d in ('js', 'data'):
        shutil.copytree(GAME / d, g / d)
    shutil.copy(GAME / 'style.css', g)
    for f in (HERE / 'three').iterdir():
        shutil.copy(f, g)
    (g / 'index.html').write_text(html, 'utf-8')
    naloz(g)
    ic = HERE / 'zrodla/StormCraft.icns'
    if '--ikona' in sys.argv or not ic.exists():
        icon(ic)
    (HERE / 'wersja.txt').write_text(time.strftime('%Y%m%d.%H%M', time.gmtime()))
    print('Gra skopiowana z', GAME)


main()
