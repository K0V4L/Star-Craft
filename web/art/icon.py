# Obraz użytkownika art/StormCraft.jpeg w odcieniach niebieskiego (art/logo_blue.py) -> okładka ekranu tytułowego, miniatura i ikony w data/
import os
from PIL import Image
h=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));I=Image.open(h+'/art/StormCraft-niebieskie.jpeg').convert('RGB');L=Image.LANCZOS
I.resize((1100,1100),L).save(h+'/data/cover.jpg',quality=86)
I.crop((0,335,2048,1410)).resize((1200,630),L).save(h+'/data/thumb.jpg',quality=88)
k=I.crop((477,307,1664,1494))
for s in(64,192):k.resize((s,s),L).save(h+f'/data/icon{s}.png')
