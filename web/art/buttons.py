# Ikony przycisków lotu i menu 40x40 -> data/buttons.png (kolejność jak BTN w js/main.js)
import bpy,math,sys
import numpy as np
from mathutils import Vector as V,Matrix as M
from PIL import Image
from models import DARK,MID,YEL,WHITE,BLACK
from modules import render,here,S,ST,CY,wiertnica
GN=(110,235,140);RD=(214,52,44);OR=(255,166,60);CROSS=(30,165,75) # krzyżyk apteczki: zielony, bo czerwony na białym to znak chroniony
Z=lambda a:M.Rotation(a,4,'Z')
def turn(g,a): # obrót całej ikony w płaszczyźnie obrazu
  r=Z(a);g.f=[([tuple(r@V(v)) for v in p],c,w) for p,c,w in g.f]
def bar(g,a,b,w,c,e=0,d=.3): # belka między punktami
  a,b=V((*a,0)),V((*b,0));v=b-a;g.box((a+b)/2,(v.length+w*.5,w,d),c,.05,e,rot=Z(math.atan2(v.y,v.x)))
def arrow(g,c,e,z=0,k=1,a=0): # strzałka w górę, obracana o a
  r=Z(a)
  for s in(-1,1): g.box(r@V((s*.3*k,.42*k,z)),(.95*k,.26*k,.22),c,.03,e,rot=r@Z(-s*.8))
  g.box(r@V((0,-.2*k,z)),(.27*k,1.3*k,.22),c,.03,e,rot=r)
def auto(g): bar(g,(-.8,-1),(0,1.05),.38,GN,.45);bar(g,(.8,-1),(0,1.05),.38,GN,.45);bar(g,(-.42,-.3),(.42,-.3),.34,GN,.45)
def leave(g):
  for i in range(2): bar(g,(-.75+i*.85,.85),(.05+i*.85,0),.34,GN,.5);bar(g,(-.75+i*.85,-.85),(.05+i*.85,0),.34,GN,.5)
def start(g): # statek z odpalonymi silnikami
  g.cyl((0,.35,0),.4,.3,1.3,WHITE,14);g.cyl((0,1.25,0),.3,.04,.6,RD,14);g.box((0,.75,.3),(.26,.42,.2),CY,.05,.5)
  for s in(-1,1): g.box((s*.42,.1,0),(.3,.5,.26),MID,.06);g.cyl((s*.62,.0,0),.2,.17,1.1,ST,12);g.cyl((s*.62,.66,0),.17,.03,.26,RD,12);g.cyl((s*.62,-.68,0),.22,.16,.22,DARK,12);g.cyl((s*.62,-1.1,0),.05,.17,.66,OR,12,'y',1);g.cyl((s*.62,-.96,.1),.02,.1,.4,(255,244,190),10,'y',1)
  g.cyl((0,-.42,0),.32,.24,.26,DARK,14);g.cyl((0,-1.0,0),.03,.25,.95,OR,14,'y',1);g.cyl((0,-.84,.14),.02,.15,.6,(255,244,190),10,'y',1);turn(g,-.7)
def port(g): # stacja kosmiczna z pierścieniem (życzenie użytkownika 2026-12-28: brama ze strzałką kojarzyła się ze startem)
  g.torus((0,0,0),1.12,.15,(196,206,224),28,10)
  for a in(0,1): g.box((0,0,0),(2.1,.15,.12),MID,.02,rot=Z(a*math.pi/2+.78))
  for i in range(12): a=(i+.5)*math.tau/12;g.box((math.cos(a)*1.2525,math.sin(a)*1.2525,.03),(.12,.26,.165),YEL,.02,1,rot=Z(a))
  R=M.Rotation(1.64,4,'X');g.f=[([tuple(R@V(v)) for v in p],c,w) for p,c,w in g.f] # pierścień widziany z góry pod kątem
  g.cyl((0,0,0),.3,.3,.5,WHITE,16);g.cyl((0,.6,0),.19,.24,.8,(70,120,200),16);g.cyl((0,1.08,0),.36,.36,.2,WHITE,16);g.cyl((0,1.27,0),.14,.29,.2,CY,14,'y',.7)
  g.cyl((0,-.6,0),.24,.19,.8,(70,120,200),16);g.cyl((0,-1.05,0),.36,.36,.22,WHITE,16);g.cyl((0,-1.22,0),.26,.17,.16,DARK,14);turn(g,-.12)
def stop2(g): g.box((0,0,0),(1.5,1.5,.4),RD,.12,.3)
def jump(g): # gwiazdy rozciągnięte w smugi wokół wylotu tunelu
  for i in range(14):
    a=i*math.tau/14+.1;l=.75 if i%2 else .5;r=.62+l/2;g.box((math.cos(a)*r,math.sin(a)*r,.1),(l,.11,.1),(150,205,255) if i%2 else (90,140,255),.02,.8,rot=Z(a))
  g.torus((0,0,0),.46,.1,(70,110,235),24,8,);g.dome((0,0,0),.3,(236,246,255),16,1);g.cyl((0,0,.16),.24,.24,.16,(240,248,255),16,'z',1)
def gear(g): # goleń podwozia ze stopą
  g.box((0,1.05,0),(1.5,.32,.7),MID,.08);g.cyl((0,.5,0),.26,.26,.9,ST,14);g.cyl((0,-.3,0),.15,.15,.9,WHITE,12);g.box((0,-.86,0),(.5,.24,.44),DARK,.05);g.box((0,-1.08,0),(1.6,.26,.8),YEL,.09)
  g.box((.42,.35,0),(.16,1.2,.18),ST,.03,rot=Z(-.62))
def engine(g): # dysza z płomieniem
  g.box((0,1.0,0),(1.0,.4,.8),MID,.08);g.cyl((0,.62,0),.36,.36,.4,ST,16);g.cyl((0,.1,0),.82,.36,.75,ST,20);g.cyl((0,-.26,0),.86,.86,.12,DARK,20)
  g.cyl((0,-.75,0),.08,.6,.9,(80,160,255),18,'y',1);g.cyl((0,-.56,.24),.04,.34,.55,(225,244,255),14,'y',1)
def stop(g): g.cyl((0,0,0),1.12,1.12,.3,WHITE,8,'z');turn(g,math.pi/8);n=len(g.f);g.cyl((0,0,.1),.98,.98,.3,RD,8,'z',.2);r=Z(math.pi/8);g.f=g.f[:n]+[([tuple(r@V(v)) for v in p],c,w) for p,c,w in g.f[n:]];g.box((0,0,.3),(1.2,.3,.12),WHITE,.03,.5)
def follow(g): # ramka celownika na wrogu
  for a in range(4): r=Z(a*math.pi/2);g.box(r@V((.72,1.0,0)),(.62,.2,.24),YEL,.03,.5,rot=r);g.box(r@V((1.0,.72,0)),(.2,.62,.24),YEL,.03,.5,rot=r)
  g.box((0,0,0),(.72,.72,.4),RD,.08,.5,rot=Z(math.pi/4))
def drop(g): # skrzynia i strzałka na zewnątrz
  g.box((-.25,-.42,0),(1.35,1.25,.9),(176,122,66),.05)
  for y in(-.95,.1): g.box((-.25,y,.03),(1.45,.2,.95),(120,80,44),.03)
  g.box((-.25,-.42,.48),(.3,.85,.05),YEL,.02);arrow(g,OR,.7,.55,.72,-.8);n=len(g.f)
  k=0
  for i in range(len(g.f)):
    p,c,w=g.f[i]
    if c==OR: g.f[i]=([(v[0]+.62,v[1]+.55,v[2]) for v in p],c,w)
def mapa(g): # składana mapa z trasą i znacznikiem
  for i in range(3):
    y=M.Rotation(.42 if i%2 else -.42,4,'Y');g.box((-.8+i*.8,0,0),(.86,1.8,.08),(226,208,160) if i%2 else (246,232,190),.0,.05,rot=y);g.box((-.8+i*.8,-.5+i*.2,.05),(.7,.42,.06),(96,170,120),.05,rot=y);g.box((-.8+i*.8,.55-i*.1,.05),(.55,.26,.06),(86,150,214),.05,rot=y)
  for x,y in((-.85,-.1),(-.5,.08),(-.15,.0),(.15,.18)): g.box((x,y,.3),(.2,.13,.08),RD,.02,.3)
  g.cyl((.55,.62,.42),.3,.3,.26,RD,16,'z',.3);g.box((.55,.3,.42),(.24,.5,.18),RD,.02,.3,rot=Z(0));g.cyl((.55,.62,.58),.12,.12,.1,WHITE,12,'z',.4)
def eye(g):
  n=12;up=[(-1.2+2.4*i/n,.74*math.sin(math.pi*i/n)**.85) for i in range(n+1)];pts=up+[(x,-y) for x,y in up[-2:0:-1]];sec=lambda k,z:[(x*k,y*k,z) for x,y in pts[::-1]]
  g.loft([sec(1.1,-.12),sec(1.1,.06)],lambda k,i:(40,52,78));g.f.append(([V((x*.96,y*.92,.14)) for x,y in pts[::-1]],WHITE,.25))
  g.cyl((0,0,.2),.52,.52,.14,(46,140,220),22,'z',.25);g.cyl((0,0,.26),.4,.4,.12,(110,215,255),22,'z',.3);g.cyl((0,0,.32),.24,.24,.12,BLACK,16,'z');g.box((.16,.18,.42),(.17,.17,.06),WHITE,.02,1)
def disk(g): # dyskietka
  g.box((0,0,0),(2.1,2.1,.24),(52,104,196),.1,.1);g.box((.05,.7,.12),(1.2,.7,.12),(206,212,222),.03);g.box((.32,.7,.2),(.28,.48,.06),(40,50,70),.02);g.box((0,-.42,.12),(1.56,1.12,.08),WHITE,.03,.15)
  for i in range(3): g.box((0,-.14-i*.28,.17),(1.16,.08,.04),(120,140,176))
def aid(g): # biała, kwadratowa apteczka
  g.box((0,-.1,0),(2.1,1.9,.6),WHITE,.16,.2);g.torus((0,.92,0),.36,.1,MID,20,8);g.box((0,-.1,.3),(.44,1.3,.12),CROSS,.03,.35);g.box((0,-.1,.3),(1.3,.44,.12),CROSS,.03,.35)
def pause(g): [g.box((s*.48,0,0),(.5,1.8,.4),OR,.08,.4) for s in(-1,1)]
def play(g): g.cyl((-.1,0,0),1.1,1.1,.4,GN,3,'z',.4);turn(g,-math.pi/2)
def setw(g): # zestaw bojowy: dwie skrzyżowane rakiety
  for s in(-1,1):
    n=len(g.f);z=s*.28;g.cyl((0,-.05,z),.27,.27,1.5,(206,214,228),14);g.cyl((0,.98,z),.27,.03,.56,RD,14);g.cyl((0,.42,z),.29,.29,.16,YEL,14);g.box((0,-.72,z),(.92,.42,.1),RD,.03);g.cyl((0,-.92,z),.2,.26,.2,DARK,12);g.cyl((0,-1.18,z),.05,.2,.36,OR,12,'y',1)
    r=Z(-s*.75);g.f=g.f[:n]+[([tuple(r@V(v)) for v in p],c,w) for p,c,w in g.f[n:]]
def setm(g): # zestaw górniczy: kilof nad kryształami rudy
  for x,h,a,c in((-.5,.9,.3,(70,200,235)),(.0,1.15,-.05,(120,230,250)),(.5,.8,-.4,(60,170,225))): r=Z(a);g.cyl((x,-.95+h*.3,-.1),.28,.24,h*.7,c,6,'y',.35);g.cyl((x-math.sin(a)*h*.5,-.95+h*.3+h*.5,-.1),.24,.02,h*.36,c,6,'y',.45)
  n=len(g.f);g.box((0,-.1,.5),(.2,2.2,.2),(168,112,60),.05);g.box((0,.95,.5),(.4,.36,.34),DARK,.05)
  for s in(-1,1): g.box((s*.42,.93,.5),(.6,.27,.24),(226,232,242),.04,rot=Z(-s*.16));g.box((s*.92,.76,.5),(.52,.18,.18),(226,232,242),.04,rot=Z(-s*.5))
  turn2=Z(-.62);g.f=g.f[:n]+[([tuple(turn2@V(v)+V((.1,.15,0))) for v in p],c,w) for p,c,w in g.f[n:]]
L=[auto,leave,start,port,wiertnica,stop2,jump,gear,engine,stop,follow,drop,mapa,eye,disk,aid,pause,play,setw,setm]
if __name__=='__main__':
  # nazwy ikon w argumentach: tylko one, reszta z poprzedniego pliku
  N=sys.argv[1:];old=np.asarray(Image.open(here+'/data/buttons.png').convert('RGBA')) if N else None
  im=np.concatenate([render(f) if not N or f.__name__ in N else old[:,i*S:i*S+S] for i,f in enumerate(L)],1);Image.fromarray(im).save(here+'/data/buttons.png')
  b=Image.new('RGBA',(im.shape[1],S),(30,38,48,255));b.alpha_composite(Image.fromarray(im));o=Image.new('RGB',(S*6*4,S*4*4))
  for i in range(len(L)): o.paste(b.crop((i*S,0,i*S+S,S)).resize((S*4,S*4),0).convert('RGB'),(i%6*S*4,i//6*S*4))
  o.save('/tmp/btn_sheet.png')
