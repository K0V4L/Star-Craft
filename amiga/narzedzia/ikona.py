#!/usr/bin/env python3
"""Ikona Workbencha (4 kolory systemowe) z obrazka gry: ikona.py <obraz.png> <StormCraft.info>"""
import sys,struct
from PIL import Image
W,H=64,48;im=Image.open(sys.argv[1]).convert('RGB');w,h=im.size;c=int(w*H/W);im=im.crop((0,(h-c)//2,w,(h-c)//2+c)).resize((W,H),Image.LANCZOS)
p=Image.new('P',(1,1));p.putpalette([170,170,170,0,0,0,255,255,255,102,136,187]+[0,0,0]*252);q=im.quantize(palette=p,dither=Image.Dither.FLOYDSTEINBERG)
planes=b''
for b in range(2):
    for y in range(H):
        for x in range(0,W,16): planes+=struct.pack('>H',sum(((min(q.getpixel((x+i,y)),3)>>b)&1)<<(15-i) for i in range(16)))
gad=struct.pack('>IhhhhHHHIIIiIHI',0,0,0,W,H+1,4|1,3,1,1,0,0,0,0,0,1) # GADGIMAGE, RELVERIFY+GADGIMMEDIATE, BOOLGADGET, wersja 1
assert len(gad)==44
NOPOS=0x80000000
do=struct.pack('>HH',0xE310,1)+gad+struct.pack('>BBIIIIIII',3,0,0,0,NOPOS,NOPOS,0,0,131072)
assert len(do)==78
img=struct.pack('>hhhhhIBBI',0,0,W,H,2,1,3,0,0)
open(sys.argv[2],'wb').write(do+img+planes)
