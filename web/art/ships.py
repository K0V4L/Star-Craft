# Statki, kontener, rakieta i odłamek (Blender) -> data/ships.json. Oś: dziób -z, góra +y, podwozie sięga y=-3.
# Styl jak na okładce gry: masywne bryły, łaty kolorów, wielkie silniki z pierścieniem wlotu, wieżyczki i osprzęt.
import sys,os,json,math,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from models import *
CY=(130,225,255);NAVY=(56,72,112);SAND=(214,180,122);GLASS=(38,92,116);GL2=(104,206,212);GL3=(66,146,168);WIN=(255,226,150);STEEL=(120,124,136);PINK=(200,66,122);LIME=(124,176,66);AQUA=(74,142,156);OR2=(232,128,40)
sgn=lambda v:(v>0)-(v<0)
def S(z,w,t,b,y=0,p=2.8,n=12): # przekrój: zaokrąglony prostokąt; ściany: 2 góra, 1/3 barki, 0/4 skosy, 5/11 burty, 6/10 7/9 dół, 8 spód
  o=[]
  for i in range(n):
    a=(i+.5)*math.tau/n;c,s=math.cos(a),math.sin(a);o.append((w*sgn(c)*abs(c)**(2/p),y+(t if s>0 else b)*sgn(s)*abs(s)**(2/p),z))
  return o
GRP=['skos','bark','gora','bark','skos','burta','dol','dol','spod','dol','dol','burta']
def hull(g,secs,f): g.loft(secs,lambda k,i:f(k,GRP[i%12]) if len(secs[0])==12 else f(k,i))
def sh(c,k): return tuple(v*k for v in c)
def lamp(g,p,c=(255,70,50),s=.2): g.box(p,(s,s,s),c,0,1)
def bar(g,p,q,r,col,n=6):
  p,q=V(p),V(q);D=q-p;bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r,depth=D.length);g.bm(bm,M.Translation((p+q)/2)@D.to_track_quat('Z','Y').to_matrix().to_4x4(),col)
class Ship(G):
  def __init__(s): super().__init__();s.e=[]
  def flame(s,x,y,z,k): s.e.append([round(v,2) for v in(x,y,z,k)])
def nacelle(g,c,r,l,body,ring,acc=None,intake=True,n=14,glow=CY,flame=True):
  # c: środek; dysza z tyłu (+z), pierścień wlotu z przodu
  x,y,z=c;h=l/2;acc=acc or body
  g.cyl((x,y,z-h*.35),r,r*1.02,l*.42,body,n,'z');g.cyl((x,y,z+h*.12),r*1.02,r*.96,l*.12,acc,n,'z');g.cyl((x,y,z+h*.36),r*.96,r*.9,l*.13,body,n,'z')
  for i in range(3): g.cyl((x,y,z+h*(.54+i*.16)),r*(.95-i*.03),r*(.84-i*.03),l*.075,(DARK,BLACK,STEEL)[i],n,'z')
  g.cyl((x,y,z+h*1.0),r*.82,r*.94,l*.07,DARK,n,'z');g.cyl((x,y,z+h*1.07+.02),r*.74,r*.74,.06*r+.03,glow,n,'z',.9)
  if intake:
    g.cyl((x,y,z-h*.86),r*1.02,r*1.16,l*.14,ring,n,'z');g.cyl((x,y,z-h*.99),r*1.16,r*1.04,l*.03,sh(ring,1.1),n,'z')
    g.cyl((x,y,z-h*1.03),r*.86,r*.86,.05,BLACK,n,'z');g.cyl((x,y,z-h*1.03-.05),r*.4,r*.4,.06,CY,10,'z',.9)
    for i in range(8):
      a=i*math.tau/8;g.box((x+math.cos(a)*r*.62,y+math.sin(a)*r*.62,z-h*1.03-.04),(r*.42,r*.07,.05),STEEL,rot=M.Rotation(a,4,'Z'))
  g.box((x,y+r*.98,z-h*.35),(r*.6,r*.14,l*.26),DARK,r*.03)
  for i in range(4): g.box((x,y+r*1.06,z-h*.55+i*l*.065),(r*.5,r*.05,l*.02),STEEL)
  if flame: g.flame(x,y,z+h*1.08,r*.86)
def exhaust(g,c,r,l=1.2,n=12):
  x,y,z=c;g.cyl((x,y,z-l*.3),r*1.12,r*1.12,l*.3,STEEL,n,'z');g.cyl((x,y,z),r,r*.84,l*.5,DARK,n,'z');g.cyl((x,y,z+l*.3),r*.82,r*.95,l*.22,BLACK,n,'z');g.cyl((x,y,z+l*.42),r*.74,r*.74,.08,CY,n,'z',.9);g.flame(x,y,z+l*.46,r*.86)
def turret(g,p,r,col,barrels=2,l=2.6):
  x,y,z=p;g.cyl((x,y+r*.1,z),r*1.25,r*1.2,r*.3,DARK,14);g.cyl((x,y+r*.32,z),r*1.05,r,r*.2,STEEL,14)
  g.box((x,y+r*.85,z+r*.1),(r*1.5,r*.9,r*1.7),col,r*.14,taper=.72);g.box((x,y+r*.8,z-r*.72),(r*.95,r*.55,r*.4),STEEL,r*.06);g.box((x,y+r*1.36,z+r*.3),(r*.5,r*.14,r*.7),DARK,r*.03)
  for i in range(barrels):
    X=x+(i-(barrels-1)/2)*r*.62;g.cyl((X,y+r*.82,z-r*.9-r*l*.35),r*.17,r*.15,r*l*.8,DARK,8,'z');g.cyl((X,y+r*.82,z-r*.9-r*l*.2),r*.23,r*.23,r*l*.2,STEEL,8,'z');g.cyl((X,y+r*.82,z-r*.9-r*l*.74),r*.22,r*.22,r*.3,BLACK,8,'z')
def podstawa(g,p,r): # puste gniazdo broni na grzbiecie
  x,y,z=p;g.cyl((x,y+r*.1,z),r*1.2,r*1.15,r*.34,DARK,12);g.cyl((x,y+r*.32,z),r,r*.95,r*.2,STEEL,12)
def cannon(g,p,r,l,n=2,col=DARK,gap=.5):
  x,y,z=p
  for i in range(n):
    Y=y+(i-(n-1)/2)*gap;g.cyl((x,Y,z-l/2),r,r*.9,l,col,8,'z');g.cyl((x,Y,z-l*.25),r*1.5,r*1.5,l*.18,STEEL,8,'z');g.cyl((x,Y,z-l*.96),r*1.45,r*1.3,l*.12,BLACK,8,'z')
def missile(g,p,r=.2,l=2):
  x,y,z=p;g.box((x,y+r*1.4,z),(r*.7,r*1,l*.6),DARK);g.cyl((x,y,z),r,r,l,(206,204,200),8,'z');g.cyl((x,y,z-l*.5-r),.02,r,r*2.2,RED,8,'z');g.cyl((x,y,z+l*.42),r*1.12,r*1.12,l*.08,YEL,8,'z')
  g.box((x,y,z+l*.4),(r*4,r*.2,l*.16),STEEL);g.box((x,y,z+l*.4),(r*.2,r*4,l*.16),STEEL)
def wing(g,a,b,cols,t=.35,edge=None):
  # a,b: (x,y,z0,z1) nasada i koniec, prawa strona; edge: kolor listwy natarcia
  P=lambda q,z,s,th:V((q[0],q[1]+s*th,z));tb=t*.45
  T=[P(a,a[2],1,t),P(a,a[3],1,t),P(b,b[3],1,tb),P(b,b[2],1,tb)];B=[P(a,a[2],-1,t),P(a,a[3],-1,t),P(b,b[3],-1,tb),P(b,b[2],-1,tb)]
  n=len(cols);up=(T[1]-T[0]).cross(T[2]-T[0]).y>0
  for i in range(n):
    A_,E=i/n,(i+1)/n
    for q,s,c in((T,up,cols[i]),(B,not up,STEEL if i%2 else sh(STEEL,.88))):
      p=[q[0].lerp(q[3],A_),q[1].lerp(q[2],A_),q[1].lerp(q[2],E),q[0].lerp(q[3],E)];g.f.append((p if s else p[::-1],c,0))
  for p,c in(([T[0],B[0],B[3],T[3]],edge or DARK),([T[1],T[2],B[2],B[1]],DARK),([T[3],B[3],B[2],T[2]],DARK)): g.f.append((p,c,0))
  # klapy i zawias
  for u in(.2,.62):
    p=T[1].lerp(T[2],u);q=T[1].lerp(T[2],u+.26);d=(p-T[0].lerp(T[3],u)).normalized();o=V((0,.05,0));k=[p+o,q+o,q-d*(a[3]-a[2])*.16+o,p-d*(a[3]-a[2])*.16+o]
    if (k[1]-k[0]).cross(k[2]-k[0]).y<0:k=k[::-1]
    g.f.append((k,sh(DARK,1.1),0))
def fin(g,a,b,t,col,acc):
  # a: (x,y,z0,z1) dół, b: (x,y,z0,z1) góra
  f=lambda q,w:[(q[0]-w,q[1],q[2]),(q[0]+w,q[1],q[2]),(q[0]+w,q[1],q[3]),(q[0]-w,q[1],q[3])];m=lambda u:[a[i]+(b[i]-a[i])*u for i in range(4)]
  g.loft([f(a,t),f(m(.62),t*.7),f(m(.84),t*.6),f(b,t*.45)],lambda k,i:(col,acc,col)[k]);g.box((b[0],b[1]+.06,(b[2]+b[3])/2),(t*1.6,.2,(b[3]-b[2])*1.04),acc,.03)
def canopy(g,pts,c1=GL2,c2=GLASS,fr=DARK):
  # pts: (z, szer. dołu, y dołu, y góry); szkło z ramami
  Q=[[(-w,y0,z),(-w*.62,y0+(y1-y0)*.78,z),(-w*.26,y1,z),(w*.26,y1,z),(w*.62,y0+(y1-y0)*.78,z),(w,y0,z)] for z,w,y0,y1 in pts]
  g.loft(Q,lambda k,i:c1 if i==2 else GL3 if i in(1,3) else c2);r=.05*pts[1][1]+.02
  for q in Q[1:-1]:
    for i in range(5): bar(g,q[i],q[i+1],r,fr,5)
  for i in(0,2,3,5):
    for p,q in zip(Q,Q[1:]): bar(g,p[i],q[i],r*(1.3 if i in(0,5) else .8),fr,5)
def legs(g,pts,top=-1):
  for x,z in pts:
    g.cyl((x,(top-2.7)/2,z),.2,.17,top+2.7+.3,STEEL,8);g.cyl((x,(top-1.6)/2,z),.3,.3,max(.3,(top+1.6)),DARK,8);bar(g,(x,top-.2,z+1),(x,-2.2,z+.1),.09,STEEL)
    g.box((x,-2.86,z),(1.2,.28,1.6),DARK,.08);g.box((x,-2.66,z),(.7,.2,.9),YEL,.04)
def hatch(g,x,y,z,w,l,c=STEEL): g.box((x,y,z),(w,.12,l),DARK,.03);g.box((x,y+.06,z),(w*.76,.1,l*.76),c,.02)
def grille(g,x,y,z,w,l,n=5):
  g.box((x,y,z),(w,.12,l),BLACK)
  for i in range(n): g.box((x,y+.07,z-l/2+(i+.5)*l/n),(w*.9,.1,l/n*.42),STEEL)
def hazard(g,x,y,z,w,l,n=6,ax='x'):
  g.box((x,y,z),(w,.07,l),BLACK)
  for i in range(n):
    u=(i+.5)/n-.5;g.box((x+(u*w if ax=='x' else 0),y+.04,z+(u*l if ax=='z' else 0)),(w/n*.5 if ax=='x' else w*.96,.05,l*.96 if ax=='x' else l/n*.5),YEL)
def mast(g,x,y,z,h,c=(255,70,50)): g.cyl((x,y+h/2,z),h*.022+.02,.02,h,STEEL,5);g.box((x,y+h*.6,z),(h*.3,.05,.05),STEEL);lamp(g,(x,y+h,z),c,.14+h*.015)

def H6(z,w,t,b,y=0,c=.55): return [(w,y,z),(w*c,y+t,z),(-w*c,y+t,z),(-w,y,z),(-w*c,y-b,z),(w*c,y-b,z)] # sześciokąt; ściany: 0/2 skos góra, 1 góra, 3/5 skos dół, 4 spód
def O8(z,w,h,c,x=0,y=0): return [(x+w,y-h+c,z),(x+w,y+h-c,z),(x+w-c,y+h,z),(x-w+c,y+h,z),(x-w,y+h-c,z),(x-w,y-h+c,z),(x-w+c,y-h,z),(x+w-c,y-h,z)] # skrzynia ze ściętymi krawędziami; ściany: 0/4 burty, 2 góra, 6 spód
def truss(g,p,q,h,r,col,n=3): # kratownica między p i q, wysokość h
  p,q=V(p),V(q);u=V((0,h/2,0))
  for s in(1,-1): bar(g,p+u*s,q+u*s,r,col)
  for i in range(n): bar(g,p.lerp(q,i/n)+u*(1 if i%2 else -1),p.lerp(q,(i+1)/n)-u*(1 if i%2 else -1),r*.7,STEEL)
def sponson(g,x,y,z,w,h,l,c,col,acc): # pancerny blok burtowy ze ściętym przodem i tyłem
  g.loft([O8(z-l*.5,w*.55,h*.5,c*.5,x,y),O8(z-l*.36,w,h,c,x,y),O8(z-l*.02,w,h,c,x,y),O8(z+l*.02,w*.93,h*.93,c*.93,x,y),O8(z+l*.06,w,h,c,x,y),O8(z+l*.4,w,h,c,x,y),O8(z+l*.5,w*.8,h*.8,c*.8,x,y)],lambda k,i:DARK if k==3 or k==2 else acc if k==0 else STEEL if i in(5,6,7) else sh(col,.88) if i in(0,4) and k>3 else col)
def around(g,a,ea,angs,cy=0): # kopie części od a (i dysz od ea) obrócone wokół osi podłużnej na wysokości cy
  F=g.f[a:];E=g.e[ea:]
  for d in angs:
    R=M.Translation((0,cy,0))@M.Rotation(math.radians(d),4,'Z')@M.Translation((0,-cy,0));g.f+=[([R@p for p in f],c,gl) for f,c,gl in F]
    for x,y,z,s in E: q=R@V((x,y,z));g.flame(q.x,q.y,z,s)
def oct(g,cy,secs,f): g.loft([O8(z,w,h,c,0,cy) for z,w,h,c in secs],f)
def skrzynia(g,c,d,col): # kontener z żebrami na wszystkich ścianach
  x,y,z=c;w,h,l=d;g.box(c,d,col,.1)
  for i in range(5): g.box((x,y,z-l*.4+i*l*.2),(w+.14,h+.14,l*.06),sh(col,.78))
  for s in(1,-1): g.box((x,y,z+s*l*.485),(w+.2,h+.2,l*.035),sh(col,.62))

def osa(): # widelec: dwie płozy z działami, kabina w środku, jeden blok silnika
  g=Ship();Y=(232,178,48);K=(58,54,66)
  g.loft([H6(-5.4,.55,.35,.4,.25),H6(-4.4,1.05,.75,.7,.25),H6(-2.4,1.35,1.05,.85,.25),H6(.2,1.5,1.15,.95,.25)],lambda k,i:K if k==0 else STEEL if i in(3,4,5) else Y)
  canopy(g,[(-4.9,.5,.62,.8),(-4,.78,.9,1.75),(-2.5,.86,1.15,2.1),(-1.1,.7,1.3,1.85)])
  g.loft([O8(.2,2,1.15,.5,0,.25),O8(1,2.25,1.4,.55,0,.25),O8(3.6,2.25,1.4,.55,0,.25),O8(4.6,1.6,1.1,.45,0,.25)],lambda k,i:K if k==0 else STEEL if i in(5,6,7) else K if i in(1,3) else Y)
  g.box((0,1.72,2.2),(1.5,.36,2.2),K,.1);grille(g,0,1.93,2.2,1.1,1.6,5);hazard(g,0,1.67,.75,1.8,.3,6);exhaust(g,(0,.3,5.1),1.05,1.5,8)
  a=len(g.f)
  sponson(g,3.25,.05,-.4,.72,1.05,10.4,.32,Y,K);g.box((2.2,.2,1.6),(1.7,.9,2.4),K,.12);g.box((2.2,.2,-1.6),(1.6,.5,.7),STEEL,.08)
  g.box((4.0,.1,-2.2),(.1,.8,1.5),K,.03);g.box((4.0,.15,2.6),(.1,.5,1.8),K,.03);hatch(g,3.25,1.12,-1.7,.7,1.2,K);grille(g,3.25,1.12,2.4,.7,1.2,4)
  exhaust(g,(3.25,.05,5.1),.46,.9,8);lamp(g,(3.95,.95,3.9),(120,255,200));lamp(g,(3.25,1.2,-4.2),(255,70,50),.16);g.mirror(a)
  for x,y,zz,s in [e for e in g.e if e[0]]: g.flame(-x,y,zz,s)
  mast(g,.7,1.9,3.2,1.3);lamp(g,(0,.1,-5.5),(255,244,200),.2);q=G();legs(q,((0,-3),(3.25,2.6),(-3.25,2.6)),-.7);return g,q
def krogulec(): # młot: szeroka graniasta kabina, kratownica z ładownią-bębnem, cztery silniki na wysięgnikach
  g=Ship();H=HULL;R_=RED;U=AQUA
  g.loft([H6(-11.6,2.3,.55,.6,.4,.75),H6(-10.2,3.5,1.35,1.2,.4,.72),H6(-7,3.9,1.75,1.45,.4,.7),H6(-5.2,3.6,1.6,1.35,.4,.7),H6(-4.3,2.2,1.2,1,.4,.7)],lambda k,i:R_ if k==0 else DARK if k==3 else STEEL if i==4 else MID if i in(3,5) else R_ if k==1 and i!=1 else H)
  canopy(g,[(-10.9,1.7,1.35,1.5),(-9.6,2.1,1.75,2.85),(-7.7,2.1,2.1,3.2),(-6.3,1.7,2.1,2.75)])
  g.box((0,.25,0),(2,1.7,9.4),DARK,.15)
  for z,c in((-2.35,H),(1.05,U)): # ładownia: dwa ośmiokątne moduły z obręczami
    r=2.55
    g.loft([O8(z-1.55,r*.9,1.75,.9,0,.3),O8(z-1.3,r,1.95,1,0,.3),O8(z+1.3,r,1.95,1,0,.3),O8(z+1.55,r*.9,1.75,.9,0,.3)],lambda k,i,c=c:STEEL if k!=1 or i==6 else sh(c,.88) if i in(0,4) else c)
    for d in(-.75,.75): g.loft([O8(z+d-.14,r+.1,2.05,1,0,.3),O8(z+d+.14,r+.1,2.05,1,0,.3)],lambda k,i:DARK)
    hatch(g,0,2.3,z,1.3,.9,R_ if c==H else H)
  g.loft([O8(3.1,2.2,1.5,.6,0,.4),O8(3.7,2.7,1.9,.7,0,.4),O8(7,2.7,1.9,.7,0,.4),O8(8,2,1.4,.5,0,.4)],lambda k,i:DARK if k!=1 else STEEL if i in(5,6,7) else R_ if i in(1,3) else H)
  grille(g,0,2.34,5.3,2.2,2.2,6);g.cyl((-1.4,2.9,3.9),.14,.14,1.3,STEEL,6);g.cyl((-1.4,3.6,3.7),.85,.15,.34,H,10,'z');mast(g,1.4,2.3,3.9,2);g.box((0,.4,8.1),(2,1.2,.5),STEEL,.1);lamp(g,(0,1.2,8.3),(255,70,50),.24)
  a=len(g.f)
  for y in(1.75,-.75):
    g.box((3.2,.4+(y-.5)*.7,5.4),(1.9,.7,2.2),STEEL,.1);nacelle(g,(4.45,y,5.8),1.02,5.6,H,OR2,R_ if y>0 else U,n=8)
  g.box((4.45,.5,5.2),(.5,1,2),DARK,.05)
  g.box((3.78,.42,-7.6),(.3,1.1,1.6),U,.06);g.box((3.35,.95,-9.9),(.3,.5,.8),GL2,.04,.3);g.box((2.9,-.75,-9.4),(.9,.7,1.4),DARK,.1);podstawa(g,(2,1.95,-1.3),.85);podstawa(g,(-2,1.95,-1.3),.85)
  bar(g,(2.3,1.9,-4.6),(2.3,1.9,3.4),.1,STEEL);g.box((2.62,.35,-2.35),(.06,.8,1),WHITE);hazard(g,2.0,2.3,3.55,1,.3,4);lamp(g,(3.95,1.0,-6.3),(120,255,200),.22);lamp(g,(1.4,.0,-11.6),(255,244,200),.26);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  q=G();legs(q,((0,-8),(2,4.8),(-2,4.8)),-1);return g,q
def jaskolka(): # prom: kanciasta dwupokładowa kabina z panoramiczną szybą, zbiorniki kuliste i rama silników
  g=Ship();W_=WHITE;B2=(86,148,186)
  B=lambda z,w,h,c,y=.95:O8(z,w,h,c,0,y)
  # skrzynia kabiny: moduły rozdzielone szczelinami, przód ścięty z panoramiczną szybą
  g.loft([B(-8.6,2.5,1.1,.5,-.05),B(-8.2,2.9,1.5,.7,.05),B(-6.9,3.1,2.75,.9),B(-6.3,3.1,2.75,.9),B(-6.1,2.95,2.6,.85),B(-5.9,3.1,2.75,.9),B(-1.2,3.1,2.75,.9),B(-1,2.95,2.6,.85),B(-.8,3.1,2.75,.9),B(3.6,3.1,2.75,.9),B(4.3,2.5,2.1,.8)],
   lambda k,i:RED if k in(0,) else (GL2 if i==2 else GL3 if i in(1,3) else STEEL if i in(5,6,7) else W_) if k==1 else DARK if k in(3,4,6,7,9) else STEEL if i==6 else B2 if i in(5,7) else RED if k==2 else W_)
  for x in(-1.5,-.5,.5,1.5): bar(g,(x*.95,1.58,-8.2),(x,3.74,-6.9),.07,DARK,5)
  g.box((0,1.5,-8.25),(4.3,.16,.2),DARK);g.box((0,.1,-8.62),(2.6,.5,.12),CY,.03,.8);g.box((0,3.85,-6.6),(3.4,.4,.9),RED,.1)
  a=len(g.f)
  for zz in(-5,-3.55,-2.1,.05,1.45,2.85): # dwa pokłady okien panoramicznych
    for y in(2.15,.45): g.box((3.1,y,zz),(.16,.95,1.16),DARK,.05);g.box((3.17,y,zz),(.1,.66,.86),WIN,0,.8)
  g.box((3.14,1.3,-3.55),(.12,.2,4.5),RED);g.box((3.14,1.3,1.4),(.12,.2,4.2),RED);g.box((3.15,.6,-7),(.16,1.8,.9),STEEL,.05);g.box((3.1,-.75,-1),(.4,1,1.5),STEEL,.06);hazard(g,2.6,-1.3,-1,.9,1.5,4,'z')
  g.box((3.16,-.85,-3.6),(.12,.5,2.4),B2,.03)
  bar(g,(1.6,.9,4.4),(1.9,.9,9),.18,STEEL);bar(g,(1.4,2.6,4.4),(1.4,2.3,9),.16,STEEL)
  for y in(2.45,-.55): # kuliste zbiorniki
    g.dome((1.75,y,6.3),1.35,W_ if y>1 else HULL,12);bm=len(g.f);g.dome((1.75,-y,6.3),1.35,B2,12);g.f[bm:]=[([V((p.x,-p.y,p.z)) for p in f][::-1],c,gl) for f,c,gl in g.f[bm:]];g.cyl((1.75,y,6.3),1.42,1.42,.22,DARK,12)
  g.box((3.0,.9,8.2),(2.4,.6,1.8),STEEL,.1);nacelle(g,(4.1,.9,8.2),1.0,4.6,W_,OR2,RED,n=8);lamp(g,(2.9,3.2,3.7),(120,255,200),.24);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  g.loft([H6(8.2,2.7,2,2,.9),H6(9.2,2.9,2.1,2.1,.9),H6(9.9,2.2,1.6,1.6,.9)],lambda k,i:RED if k==0 else DARK);exhaust(g,(0,.9,10.4),1.15,1.6)
  hatch(g,0,3.73,-3.8,2.2,2,B2);grille(g,0,3.73,.6,2,1.6);mast(g,1.4,3.6,3,2);g.cyl((-1.2,4.1,2.6),.12,.12,.8,STEEL,6);g.cyl((-1.2,4.7,2.5),.8,.12,.3,W_,10,'z')
  for x in(-1,1): lamp(g,(x*2,-.35,-8.6),(255,244,200),.3)
  q=G();legs(q,((0,-5),(2,4),(-2,4)),-1.6);return g,q
def szerszen(): # statek z okładki: limonkowe płyty, morskie i różowe łaty, pomarańczowe pierścienie
  g=Ship();L=LIME;U=AQUA;R_=PINK
  z=[-15,-14,-12.4,-10.4,-8.2,-5.8,-5.7,-4.1,-4,-.8,2.4,5.4,8.4];w=[1.5,2.0,2.45,2.75,2.95,3.05,2.8,2.8,3.4,3.7,3.8,3.6,2.9];t=[.6,.95,1.3,1.6,1.8,1.9,1.65,1.65,2.1,2.3,2.3,2.1,1.6];b=[.5,.85,1.15,1.35,1.5,1.55,1.3,1.3,1.65,1.75,1.75,1.6,1.2]
  def c(k,s):
    if k==6:return DARK
    if k in(5,7):return STEEL
    if k==0:return OR2
    if k==1:return OR2 if s!='gora' else U
    if s=='spod' or s=='dol':return sh(U,.8) if k%2 else STEEL
    if s=='burta':return U if k in(2,4,9) else L
    if s=='skos':return R_ if k in(2,3,4,8) else L if k%2 else U
    return L if (k+(s=='bark'))%4 else U
  hull(g,[S(*q,p=3.2) for q in zip(z,w,t,b)],c)
  g.box((0,.05,-15.05),(2,.5,.2),CY,.03,.9);g.box((0,.62,-14.7),(1.6,.4,.8),OR2,.1)
  canopy(g,[(-12.7,.8,1.2,1.4),(-11.2,1.35,1.45,2.35),(-9.2,1.5,1.7,2.85),(-7.2,1.35,1.8,2.75),(-6,.8,1.85,2.2)],fr=STEEL)
  # nadbudówka, dwie wieżyczki
  hull(g,[S(-3.9,1.9,1.0,.5,2.1,3.4),S(-2.2,2.2,1.9,.5,2.1,3.4),S(3.2,2.1,1.9,.5,2.1,3.4),S(5.6,1.6,1.1,.5,2.1,3.4)],lambda k,s:L if s in('gora','bark') else U if k!=1 else R_)
  g.box((0,3.0,-3.35),(1.7,.5,.3),CY,.04,.6,rot=M.Rotation(.75,4,'X'));podstawa(g,(-1.9,3.1,.6),1.05);podstawa(g,(1.9,3.1,.6),1.05);grille(g,0,4.02,2.6,1.6,1.8);mast(g,1.1,3.9,3,2.2);mast(g,-1.2,3.9,2.4,1.5,(120,255,200))
  a=len(g.f)
  g.box((4.4,.1,1.4),(2.2,1.3,5),STEEL,.2);g.box((4.5,.86,1.4),(1.8,.3,3.4),U,.08);grille(g,4.5,1.06,1.6,1,1.8,5)
  sponson(g,6,-.15,.6,1.25,1.55,11,.5,L,R_);g.box((6,1.5,1.6),(1.3,.3,3.4),U,.08);hazard(g,6,1.43,-2.1,1.6,.6,6);g.box((7.3,.1,-1.6),(.12,1.2,2),R_,.04);g.box((7.3,.1,3),(.12,.9,2.6),U,.04)
  exhaust(g,(6,-.15,6.4),.75,1.2,10);lamp(g,(7.3,.8,4.6),(255,70,50),.26)
  g.box((3.75,.2,-1.6),(.7,1.7,2.4),R_,.14);g.box((4.12,.35,-1.6),(.1,.9,1.6),YEL,.03);g.box((3.7,-.05,-2.95),(.5,1.1,.3),CY,.04,.55);hazard(g,3.4,1.2,-3.4,.9,.4,4)
  # silniki: dwa duże wysoko, mniejszy pod spodem
  nacelle(g,(3.7,1.75,7),1.5,7.2,L,OR2,U);g.box((3.7,3.5,7.4),(1.3,.7,2.6),U,.14);nacelle(g,(3.2,-.75,8),1.0,5.4,L,OR2,R_);g.box((2.6,.9,6),(1.6,1,3),STEEL,.15);g.box((5.0,1.8,6),(.16,.8,1.8),R_,.03)
  g.box((6,-1.8,.6),(1.4,.3,3),DARK,.08)
  g.box((2.86,.1,-10.3),(.16,.6,2.6),STEEL,.05);g.box((2.95,.1,-10.6),(.1,.26,.9),CY,0,.8);bar(g,(1.6,-1.2,-12.6),(1.6,-1.3,-15.6),.1,DARK);lamp(g,(1.6,-1.3,-15.7),(255,90,60),.24);bar(g,(3.7,-1.2,-3.6),(3.5,-1.2,3.6),.16,OR2);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  g.box((0,-1.85,0),(2.6,.5,6),DARK,.12)
  q=G();legs(q,((0,-9),(3,4.5),(-3,4.5)),-1.3);return g,q
def wol():
  g=Ship();A=SAND;B=(140,112,78);R_=(200,84,48)
  z=[-17.4,-16.2,-14.4,-12.2,-10];w=[1.7,2.6,3.1,3.3,3.2];t=[1.2,2.1,2.9,3.3,3.2];b=[.9,1.4,1.7,1.8,1.7]
  hull(g,[S(*q,.2,p=3.6) for q in zip(z,w,t,b)],lambda k,s:R_ if k==0 or (k==2 and s in('burta','skos')) else A if s not in('dol','spod') else STEEL)
  canopy(g,[(-16.5,1.3,1.5,1.9),(-15.4,2,2.1,3.2),(-14.1,2.2,2.7,3.75),(-12.6,1.8,3.2,3.7)],fr=DARK)
  for i in range(5): g.box((-1.6+i*.8,-.35,-17.5),(.2,1.5,.3),STEEL)
  g.box((0,.45,-17.6),(4,.22,.3),STEEL);g.box((0,-1.1,-17.55),(4.2,.3,.34),YEL,.04);hatch(g,0,3.55,-11.2,1.8,1.6,R_);mast(g,1.5,3.4,-11,2.4);mast(g,-1.7,3.4,-10.8,1.6,(120,255,200));g.cyl((0,3.9,-10.6),.8,.8,.3,DARK,12)
  g.box((0,.8,2),(1.7,1.7,24),DARK,.12);cols=[R_,TEAL,(170,160,150),TEAL,R_,OR2]
  for k in range(3):
    zz=-5.9+k*6.4
    for s in(1,-1):
      c=cols[(k*2+(s>0))%6];g.box((s*3.05,1.05,zz),(4.3,4.5,5.8),c,.1)
      for i in range(9): g.box((s*5.24,1.05,zz-2.5+i*.625),(.14,3.9,.26),sh(c,.8))
      for i in range(5): g.box((s*3.05,3.34,zz-2.2+i*1.1),(3.7,.1,.5),sh(c,.88))
      for y in(-1.05,3.15):
        for d in(-2.78,2.78): g.box((s*5.12,y,zz+d),(.34,.34,.34),STEEL)
      g.box((s*5.33,1.9,zz+.2),(.05,.9,1.8),WHITE if k!=1 else YEL);g.box((s*5.35,1.9,zz+.2),(.05,.3,1.2),DARK)
    for y in(3.45,-1.35): g.box((0,y,zz+3.2),(11.3,.36,.4),B,.04)
    for s in(1,-1):
      g.box((s*5.55,1.05,zz+3.2),(.36,5,.4),B,.04);lamp(g,(s*5.78,3.2,zz+3.2),(255,170,60),.24)
  for s in(1,-1): g.box((s*5.62,-1.45,2),(.24,.3,22),B);g.box((s*1.2,3.5,2),(.18,.2,20),STEEL)
  g.box((0,4.1,3.6),(2,.7,2),YEL,.12);bar(g,(0,4.4,3.6),(0,6.0,-1.4),.22,YEL);bar(g,(0,6,-1.4),(0,4.6,-5.6),.18,YEL);bar(g,(0,4.6,-5.6),(0,3.8,-5.6),.06,DARK);g.box((0,3.85,-5.6),(.5,.3,.5),RED,.05);g.cyl((0,6,-1.4),.32,.32,.6,DARK,8,'x')
  # maszynownia
  hull(g,[S(12.9,4.2,2.4,2.4,1,3.8),S(13.8,4.5,2.7,2.5,1,3.8),S(17,4.4,2.6,2.4,1,3.8),S(18.2,3.6,2,2,1,3.8)],lambda k,s:R_ if k==0 else A if s in('gora','bark','skos') else B);g.box((0,3.9,15.4),(3.6,.8,3),B,.16);grille(g,0,4.34,15.4,2.8,2.2,6)
  a=len(g.f);exhaust(g,(2.3,2.2,18.6),1.3,2);exhaust(g,(2.3,-.5,18.5),1.1,1.8);nacelle(g,(5.6,1.2,15),1.15,6.4,A,OR2,R_);g.box((4.8,1.2,15),(1,.7,2.6),STEEL,.1)
  g.box((3.3,3.6,15.6),(1.5,1,3.2),R_,.18);g.cyl((4.6,-1.9,13.6),.55,.55,3.4,WHITE,10,'z');lamp(g,(4.6,3.3,13.4),(255,70,50),.3);g.box((3.25,1.4,-13),(.12,1,1),DARK,.04);g.box((3.32,1.4,-13),(.06,.6,.6),WIN,0,.7);g.box((3.2,0,-14.8),(.3,.5,1.4),YEL,.05);lamp(g,(1.9,.35,-17.2),(255,244,200),.4);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  q=G();legs(q,((1.6,-12.4),(-1.6,-12.4),(4,12.6),(-4,12.6),(4,-1),(-4,-1)),-1.2);return g,q
def tabor(): # ciężki frachtowiec: kostka kontenerów 3x3 wokół dźwigara, spięta ośmiokątnymi wręgami; kabina z przodu, blok napędu z tyłu
  g=Ship();A=(88,116,126);B=(178,182,176);Y=YEL;K=(62,66,80);cy=4.1
  g.box((0,cy,-1.5),(3.2,3.2,35),K,.2)
  P=[OR2,TEAL,RED,(170,160,150),AQUA,Y,(120,124,136),TEAL,RED];random.seed(12)
  for k in range(4):
    z=-13.4+k*7.8
    for i in(-1,0,1):
      for j in(-1,0,1):
        if (i or j) and (k,i,j) not in((1,1,1),(1,0,1),(2,-1,1),(3,1,0)): skrzynia(g,(i*3.42,cy+j*3.42,z),(3.2,3.2,6.6),random.choice(P))
  for k in range(5): # wręgi
    z=-17.3+k*7.8;oct(g,cy,[(z-.45,5.5,5.5,1.5),(z-.3,5.75,5.75,1.6),(z+.3,5.75,5.75,1.6),(z+.45,5.5,5.5,1.5)],lambda k_,i:K if k_!=1 else Y if i in(1,3,5,7) else B)
  for x,y in((1.71,1.71),(-1.71,1.71)): g.box((x,cy+5.45,-1.7),(.36,.36,31),STEEL)
  # kabina: tępy, graniasty blok z panoramiczną szybą i węzłem cumowniczym pod nią
  oct(g,cy,[(-29.4,4.1,2.7,1.2),(-28.6,4.9,3.7,1.5),(-26.2,5.5,4.7,1.7),(-24,5.5,4.7,1.7),(-23.6,5.1,4.3,1.6),(-23.2,5.5,4.7,1.7),(-19.6,5.5,4.7,1.7),(-18.6,3.6,3.2,1.3)],lambda k,i:Y if k==0 else (GL2 if i==2 else GL3 if i in(1,3) else STEEL if i in(5,6,7) else A) if k==1 else DARK if k in(3,4,6) else STEEL if i==6 else A if i in(5,7) or k==2 else B)
  for x in(-2.4,-.8,.8,2.4): bar(g,(x,cy+3.72,-28.6),(x,cy+4.74,-26.2),.12,K,5)
  g.cyl((0,cy-.6,-29.7),1.7,1.9,.7,STEEL,14,'z');g.cyl((0,cy-.6,-30.1),1.4,1.4,.3,BLACK,14,'z');g.cyl((0,cy-.6,-30.2),.8,.8,.3,CY,12,'z',.8)
  a=len(g.f)
  for z in(-22.2,-20.8): g.box((5.52,cy+1,z),(.14,.9,.9),WIN,0,.8)
  g.box((6.1,cy-.4,-25.6),(1.4,3,3.6),A,.3);g.box((6.85,cy-.4,-25.6),(.14,1.6,2.2),K,.04);lamp(g,(3.4,cy-1.6,-29.3),(255,244,200),.5);lamp(g,(5.6,cy+3.4,-19.6),(120,255,200),.36)
  podstawa(g,(1.25,cy+4.65,-21.2),1.05);podstawa(g,(3.75,cy+4.6,-21.2),1.05)
  for z in(-13.4,-5.6,2.2,10): lamp(g,(5.3,cy+5.3,z+3.9),(255,170,60),.34)
  # napęd: cztery wielkie dysze w kwadracie i gondole na wysięgnikach
  exhaust(g,(2.5,cy+2.5,24.4),2.15,3.6,14);exhaust(g,(2.5,cy-2.5,24.4),2.15,3.6,14)
  g.box((6.6,cy,18.6),(2.2,1.8,4.4),STEEL,.2);nacelle(g,(8.6,cy,18.8),1.8,10.5,B,OR2,Y,n=12);g.box((5.6,cy,18.8),(.2,5.6,4),A,.05)
  for i in range(4): g.box((5.74,cy-2.1+i*1.4,18.8),(.14,.6,3.6),K)
  g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  oct(g,cy,[(14.8,4,4,1.4),(15.6,5.6,5.6,1.9),(21.4,5.6,5.6,1.9),(22.8,4.6,4.6,1.6)],lambda k,i:Y if k==0 else DARK if k==2 else STEEL if i==6 else B if i in(1,3,5,7) else A)
  grille(g,0,cy+5.62,18.6,4,4,8);mast(g,2.6,cy+5.6,16.4,2.6);mast(g,-2.6,cy+5.6,16.4,1.8,(120,255,200))
  q=G();legs(q,((3,-24.6),(-3,-24.6),(4,18),(-4,18),(3.6,-1.7),(-3.6,-1.7)),-.9);return g,q
def fregata(): # okręt-działo: dwie pionowe szyny wokół akceleratora, graniasty kadłub środkowy, cztery silniki na krzyż
  g=Ship();A=NAVY;B=(140,150,168);R_=RED;K=(60,64,80);cy=2
  g.cyl((0,cy,-27),1.5,1.5,42,K,12,'z')
  for i in range(9): z=-46+i*4.6;g.cyl((0,cy,z),2.3,2.3,1.1,STEEL if i%2 else A,12,'z');g.cyl((0,cy,z+1.6),1.75,1.75,.8,CY,12,'z',.8)
  g.cyl((0,cy,-48.8),1.9,2.5,1.6,DARK,12,'z');g.cyl((0,cy,-49.8),1.3,1.3,.4,CY,12,'z',1)
  a=len(g.f)
  Z=[(-55,1.5,.9),(-52,2.6,1.7),(-44,3.2,2.1),(-43,2.9,1.8),(-42,3.4,2.2),(-29,4,2.6),(-28,3.6,2.3),(-27,4.2,2.7),(-10,5.4,3.4)]
  g.loft([O8(z,w,h,h*.5,0,cy+3.6+h) for z,w,h in Z],lambda k,i:R_ if k==0 or (k==4 and i in(1,3)) else DARK if k in(2,3,5,6) else K if i==6 else B if (k+(i in(1,2,3)))%2 else A)
  for z in(-46,-36,-20): g.box((0,cy+3.2,z),(1.6,2.4,2),STEEL,.2)
  hatch(g,0,cy+8.9,-32.5,2.6,4,A);turret(g,(0,cy+9.2,-20.5),1.9,R_)
  for z in range(-40,-12,4): 
    for s in(1,-1): g.box((s*(3.5+(z+42)*.055),cy+5.8+(z+42)*.03,z),(.3,.6,1.4),WIN,0,.75)
  around(g,a,len(g.e),(180,),cy)
  # kadłub środkowy
  oct(g,cy,[(-13,5.5,6.4,3),(-9,9,9.4,4.4),(0,10,10.4,4.8),(1,9.4,9.8,4.5),(2,10,10.4,4.8),(15,10,10.4,4.8),(19,7,7.4,3.4)],lambda k,i:R_ if k==0 and i%2 else DARK if k in(2,3,5) else A if (i%2==0)^(k==4) else B)
  oct(g,cy,[(20,4.6,4.6,2),(38,4.6,4.6,2)],lambda k,i:K)
  for z in(-6.6,-4.8,-3): # szczelina mostka na skosie pancerza, bez nadbudówki
    for s in(1,-1): g.box((s*7.4,cy+7.9,z),(1.7,.6,1.2),CY if z==-4.8 else WIN,.05,.85,rot=M.Rotation(-s*math.pi/4,4,'Z'))
  a=len(g.f);turret(g,(0,cy+10.4,8.4),2.2,B);around(g,a,len(g.e),(180,),cy)
  a=len(g.f)
  sponson(g,13.4,cy,5,2.6,4.4,25,1.5,B,R_);g.box((16.05,cy,4),(.3,4,8),A,.1);g.box((16.05,cy,13),(.3,2.4,4),R_,.1);cannon(g,(13.4,cy,-7),.6,9,2,gap=3);g.box((10.6,cy,5),(3,4,12),STEEL,.3);hazard(g,13.4,cy+4.42,8,3,1.6,6);turret(g,(13.4,cy+4.4,2),1.4,A)
  for i in range(3): missile(g,(12.2+i*1.2,cy-5,8),.4,5)
  g.mirror(a);a=len(g.f);e=len(g.e)
  # silniki na krzyż
  for z in(26,33): bar(g,(0,cy+4,z),(0,cy+9,z),1.1,STEEL,8)
  g.box((0,cy+7,29.6),(.8,4,9),A,.1);nacelle(g,(0,cy+11.6,30),3,21,B,OR2,R_,n=12);g.box((0,cy+14.8,30),(2.6,.6,8),A,.15);lamp(g,(0,cy+15.4,33),(255,70,50),.7)
  k=len(g.f);around(g,a,e,(-50,50,130,-130),cy);del g.f[a:k];del g.e[e]
  for z in(23,28,33): oct(g,cy,[(z-.8,5.2,5.2,2.2),(z+.8,5.2,5.2,2.2)],lambda k,i:STEEL)
  exhaust(g,(0,cy,41),3.9,5,16);return g,None
def krazownik(): # okręt liniowy: szeroka głowa z hangarem, długi dźwigar z wieżami na cztery strony, pierścień mieszkalny, blok napędu
  g=Ship();A=(92,92,108);B=(164,160,156);C=(150,52,44);K=(62,62,76);random.seed(8)
  oct(g,0,[(-172,30,8,4),(-164,38,14,7),(-140,44,18,9),(-138,42,16.5,8),(-136,44,18,9),(-118,44,18,9),(-108,26,15,7)],lambda k,i:C if k==0 or (k==4 and i in(0,4)) else DARK if k in(2,3) else K if i==6 else B if (k+(i in(1,2,3)))%2 else A)
  g.box((0,0,-172.4),(44,9,1.6),BLACK);g.box((0,5.2,-172.6),(46,1,1.4),CY,.1,.85);g.box((0,-5.2,-172.6),(46,1,1.4),YEL,.1,.4)
  for i in range(5): g.box((-17.6+i*8.8,0,-172.6),(1.2,9,1.6),STEEL)
  oct(g,0,[(-110,13,13,6),(60,15,15,7)],lambda k,i:K)
  for j,z in enumerate((-96,-72,-48,-24,22,42)): # pancerne kołnierze dźwigara
    w=17+j*.9;oct(g,0,[(z-9,w-3,w-3,7),(z-7,w,w,8),(z+7,w,w,8),(z+9,w-3,w-3,7)],lambda k,i:DARK if k!=1 else C if (i+j)%6==1 else B if i%2 else A)
  a=len(g.f)
  for j,z in enumerate((-96,-48,22)): turret(g,(0,16.8+j*1.9,z),(5,5,4.4)[j],(B,C,A)[j],3 if j<2 else 2)
  for z in(-72,-24): 
    for x in(-3.5,0,3.5): g.box((x,18.2 if z<-50 else 19.9,z),(2.2,1.6,9),STEEL,.2)
  around(g,a,len(g.e),(90,180,270))
  for x in(-26,26): # wieże na głowie, góra i dół
    a=len(g.f);turret(g,(x,18,-126),4.6,C,3);around(g,a,len(g.e),(180,))
  for x in(-9,-3,3,9): g.box((x,18.4,-146),(3.4,1.6,9),A if x%2 else STEEL,.3)
  # mostek: przeszklona szczelina w czole głowy, bez wieży
  for i in range(12): g.box((-19.2+i*3.5,11.2,-168.2),(2.4,1.6,1.4),WIN,.1,.85,rot=M.Rotation(.64,4,'X'))
  for s in(1,-1):
    for i in range(9):
      for y in(5,0,-5): g.box((s*44.2,y,-137+4+i*1.9),(.6,1.2,1.1),WIN,0,.75)
  # pierścień mieszkalny
  Rr=54;N=24
  for i in range(N):
    t=i*math.tau/N;rot=M.Rotation(t,4,'Z');p=lambda r,z:(-math.sin(t)*r,math.cos(t)*r,z);c=C if i%6==0 else B if i%2 else A
    g.box(p(Rr,0),(14.6,9,17),c,1.4,rot=rot);g.box(p(Rr+4.6,0),(9,1,12),K,.2,rot=rot);g.box(p(Rr,0),(15.4,6.6,12),K,.2,rot=rot)
    for z in(8.7,-8.7):
      for x in(-4,0,4): q=V(p(Rr,z))+rot@V((x,0,0));g.box(q,(2.4,1.8,.5),WIN if (i*3+x)%7 else CY,0,.8,rot=rot)
    for z in(-3.4,0,3.4): g.box(p(Rr+5.2,z),(6,.5,1.5),WIN,0,.75,rot=rot)
  for d in range(0,360,60):
    t=math.radians(d);rot=M.Rotation(t,4,'Z');g.box((-math.sin(t)*34,math.cos(t)*34,0),(5.4,34,7),STEEL,.6,rot=rot);g.box((-math.sin(t)*46,math.cos(t)*46,0),(8,6,10),C if d%120 else B,.8,rot=rot);bar(g,(-math.sin(t)*18,math.cos(t)*18,18),(-math.sin(t)*49,math.cos(t)*49,4),.9,STEEL)
  g.cyl((0,0,0),20,20,20,A,16,'z');g.cyl((0,0,0),21.4,21.4,9,C,16,'z');g.cyl((0,0,0),21.9,21.9,2,CY,16,'z',.7)
  # napęd
  oct(g,0,[(54,18,18,8),(62,28,26,12),(84,30,28,13),(86,27.5,25.5,12),(88,30,28,13),(112,30,28,13),(122,22,20,9)],lambda k,i:C if k==0 else DARK if k in(2,3,5) else B if (i+k)%2 else A)
  for x in(-9,9):
    for y in(28.2,-28.2): g.box((x,y,74),(12,1.6,16),K,.2);[g.box((x,y*1.03,67.5+i*3.2),(11,1.4,1.4),STEEL) for i in range(5)]
  exhaust(g,(0,0,128),15,18,20);a=len(g.f);e=len(g.e)
  g.box((0,32,96),(6,12,34),STEEL,1);nacelle(g,(0,42,98),9.6,60,B,OR2,C,n=16);g.box((0,52.4,98),(9,2,26),A,.4);lamp(g,(0,54,112),(255,70,50),2.2)
  around(g,a,e,(60,120,180,240,300))
  for x,h in((-14,22),(-10,13)): mast(g,x,17,-128,h)
  g.cyl((12,20,-140),1.2,1.2,5,STEEL,8);g.cyl((12,25,-142),7,1.4,3,WHITE,16,'z');return g,None
def gzik(): # prom towarowy: kabina-kostka z przodu, otwarta rama z jednym kontenerem, dwa małe silniki
  g=Ship();Y=(236,146,52);K=(62,66,82);C=(92,150,168)
  g.loft([O8(-6.9,1.25,.8,.4,0,.1),O8(-6.3,1.7,1.25,.5,0,.2),O8(-3.6,1.75,1.4,.5,0,.25),O8(-3.1,1.4,1.1,.4,0,.25)],lambda k,i:K if k!=1 else STEEL if i in(5,6,7) else K if i in(1,3) else Y)
  canopy(g,[(-6.5,1.05,1.2,1.35),(-5.8,1.25,1.4,2.3),(-4.6,1.2,1.6,2.5),(-3.7,.9,1.6,2.1)])
  g.box((0,-1.05,.6),(3.1,.5,8),K,.08)
  for z in(-2.7,.45,3.5):
    g.box((0,1.95,z),(3.9,.26,.3),Y,.04)
    for x in(-1.85,1.85): g.box((x,.45,z),(.26,3.1,.3),Y,.04)
  g.box((0,.5,-1.15),(3.1,2.3,2.7),C,.1);g.box((0,.5,1.95),(3.1,2.3,2.6),(196,78,62),.1)
  for z in(-1.95,-1.15,-.35,1.2,1.95,2.7):
    for x in(-1.58,1.58): g.box((x,.5,z),(.1,1.9,.3),DARK)
    g.box((0,1.69,z),(2.6,.08,.3),DARK)
  g.box((0,.3,4.4),(3.4,2.3,1.5),STEEL,.14);hazard(g,0,1.5,4.4,2.6,.5,6)
  a=len(g.f);bar(g,(1.85,1.9,-3.4),(1.85,1.9,4.2),.1,STEEL);nacelle(g,(2.75,.35,4.2),.78,3.2,Y,OR2,K,n=8);g.box((2.0,.35,4.4),(.8,.6,1.2),K,.06);lamp(g,(1.75,1.1,-6),(120,255,200),.18);lamp(g,(.8,-.35,-6.95),(255,244,200),.22);g.box((1.76,.3,-5),(.1,.6,1.3),K,.03);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  podstawa(g,(0,2.0,.45),.8);mast(g,1.2,1.6,-3.3,1.4);q=G();legs(q,((0,-4.8),(1.7,3.4),(-1.7,3.4)),-1.0);return g,q
def wedrowiec(): # statek dalekiego zasięgu: moduł mieszkalny, długa kratownica z antenami, pierścień kulistych zbiorników, wielki napęd
  g=Ship();A=(226,224,214);B=(70,92,150);C=(238,176,60)
  g.loft([O8(-17.6,1.5,.8,.5,0,.5),O8(-16.6,2.3,1.5,.7,0,.5),O8(-12.2,2.6,1.9,.8,0,.6),O8(-11.9,2.35,1.7,.7,0,.6),O8(-11.6,2.6,1.9,.8,0,.6),O8(-8.6,2.6,1.9,.8,0,.6),O8(-7.8,1.7,1.3,.6,0,.6)],lambda k,i:C if k==0 else DARK if k in(2,3,5) else STEEL if i in(5,6,7) else B if i in(1,3) or k==4 else A)
  canopy(g,[(-16.9,1.2,1.75,1.95),(-15.6,1.6,2.2,3.15),(-13.9,1.6,2.5,3.4),(-12.7,1.2,2.5,3.0)])
  truss(g,(1.0,.6,-8),(1.0,.6,4.6),1.9,.14,A,6);truss(g,(-1.0,.6,-8),(-1.0,.6,4.6),1.9,.14,A,6);g.box((0,.6,-1.8),(1.1,1.1,12.4),DARK,.1)
  for z,c in((-5.9,B),(-3.2,C)): g.loft([O8(z-1.0,2.0,1.5,.7,0,.6),O8(z+1.0,2.0,1.5,.7,0,.6)],lambda k,i,c=c:STEEL if i==6 else c)
  hatch(g,0,2.14,-5.9,1.4,1,A)
  a=len(g.f)
  for z in(-.4,2.6): # zbiorniki kuliste po obu stronach kratownicy
    g.dome((2.75,.6,z),1.45,A,12);n=len(g.f);g.dome((2.75,-.6,z),1.45,sh(A,.8),12);g.f[n:]=[([V((p.x,-p.y,p.z)) for p in f][::-1],c,gl) for f,c,gl in g.f[n:]];g.cyl((2.75,.6,z),1.52,1.52,.26,B,12);bar(g,(1,.6,z),(2.4,.6,z),.24,STEEL)
  for z in(-14.8,-13.5,-10.6,-9.5): g.box((2.6,1.0,z),(.12,.6,.8),WIN,0,.8)
  g.box((2.62,-.2,-13.6),(.1,.4,3.2),C,.03);bar(g,(2.2,.4,-10),(4.6,.2,-10),.13,STEEL);g.box((5.2,.2,-10),(1.2,.9,2.2),DARK,.1);g.box((5.2,.72,-10),(.9,.12,1.8),CY,.02,.45);lamp(g,(5.2,.9,-11),(120,255,200),.2)
  g.box((3.2,.9,8.4),(1.8,.9,2.6),STEEL,.12);nacelle(g,(4.7,.9,8.6),1.35,7.6,A,OR2,B,n=10);g.box((4.7,2.35,8.8),(1.0,.5,3),C,.1);lamp(g,(4.7,2.8,9.9),(255,70,50),.26)
  podstawa(g,(1.35,2.1,6.4),.95);lamp(g,(1.1,.1,-17.5),(255,244,200),.28);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  g.loft([O8(4.4,1.8,1.3,.6,0,.7),O8(5,2.5,1.8,.8,0,.7),O8(10.6,2.5,1.8,.8,0,.7),O8(11.6,1.9,1.4,.6,0,.7)],lambda k,i:DARK if k!=1 else STEEL if i in(5,6,7) else B if i in(1,3) else A)
  exhaust(g,(0,.7,12.2),1.5,2.2);grille(g,0,2.52,9,2.2,1.8,6)
  g.cyl((0,2.6,-1.4),.16,.16,2.4,STEEL,6);g.cyl((0,3.9,-1.8),1.9,.3,.6,A,14,'z');bar(g,(0,3.9,-1.8),(0,3.9,-3.2),.07,C);mast(g,.9,2.3,-9.2,2.6);mast(g,-.8,2.3,-8.9,1.6,(120,255,200))
  q=G();legs(q,((0,-12.5),(2.2,6.5),(-2.2,6.5)),-.9);return g,q
def bizon(): # średni frachtowiec: szeroki dziób z mostkiem, trzy pary bębnów ładowni w klamrach, czterodyszowa rufa
  g=Ship();A=(150,64,58);B=(206,196,172);K=(66,64,78);T_=(66,132,132)
  g.loft([O8(-22.6,3.2,1.2,.7,0,.6),O8(-21.2,4.6,2.1,1,0,.9),O8(-16.4,5,2.9,1.2,0,1.2),O8(-16,4.6,2.6,1.1,0,1.2),O8(-15.6,5,2.9,1.2,0,1.2),O8(-13.2,5,2.9,1.2,0,1.2),O8(-12.4,3.6,2.1,.9,0,1.2)],lambda k,i:YEL if k==0 else DARK if k in(2,3,5) else STEEL if i in(5,6,7) else B if i in(1,3) else A)
  g.loft([O8(-19.6,2,.6,.3,0,4.0),O8(-18.4,2.7,1.2,.5,0,4.5),O8(-14.4,2.7,1.2,.5,0,4.5),O8(-13.8,2.2,.9,.4,0,4.4)],lambda k,i:(GL2 if i==2 else GL3 if i in(1,3) else B) if k==0 else K if k==2 else B if i!=2 else A)
  for x in(-1.8,-.6,.6,1.8): g.box((x,4.75,-18.9),(.12,1.1,1.2),DARK)
  mast(g,1.6,5.6,-15,3);mast(g,-1.8,5.6,-14.8,2,(120,255,200));g.cyl((0,6,-15.2),.2,.2,.8,STEEL,6);g.cyl((0,6.6,-15.5),1,.2,.4,WHITE,12,'z')
  g.box((0,1.2,1),(2,2.2,27),K,.15);g.box((0,3.5,1),(1.3,.5,25),STEEL,.08)
  a=len(g.f);cols=[T_,YEL,B]
  for k in range(3):
    z=-8.4+k*7.7;c=cols[k]
    g.cyl((3.9,1.3,z),2.75,2.75,6,c,14,'z');g.cyl((3.9,1.3,z-3.25),2.1,2.7,.5,sh(c,.75),14,'z');g.cyl((3.9,1.3,z+3.25),2.7,2.1,.5,sh(c,.75),14,'z')
    for d in(-1.9,1.9): g.cyl((3.9,1.3,z+d),2.92,2.92,.42,DARK,14,'z')
    g.box((6.7,1.3,z),(.14,1.1,1.8),WHITE,.03);g.box((6.78,1.3,z),(.08,.4,1.2),DARK);g.box((2.4,3.6,z+3.85),(3,.5,.6),A,.06);g.box((3.9,-1.65,z),(1.6,.4,5),STEEL,.05);lamp(g,(3.9,4.2,z+3.85),(255,170,60),.26)
  for z in(-20,-18.4,-14.5): g.box((4.95,1.5,z),(.14,.7,1),WIN,0,.75)
  g.box((4.7,-.6,-18.6),(.5,.8,3),YEL,.06);lamp(g,(2.4,.4,-22.6),(255,244,200),.4);podstawa(g,(3.3,4.0,-14.5),1.05)
  exhaust(g,(2.6,2.7,21.4),1.55,2.6,12);exhaust(g,(2.6,-.6,21.2),1.35,2.4,12);g.box((5.6,1.4,17),(1,1.2,4),STEEL,.12);nacelle(g,(7.1,1.4,17.4),1.5,8.4,A,OR2,B,n=10);g.box((3.4,4.3,17.4),(2,.8,4),B,.16);lamp(g,(5,4,20),(255,70,50),.32);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  g.loft([O8(14,4,2.4,1,0,1.2),O8(14.8,5,3,1.2,0,1.2),O8(19.6,5,3,1.2,0,1.2),O8(20.6,4.2,2.5,1,0,1.2)],lambda k,i:YEL if k==0 else DARK if k==2 else STEEL if i in(5,6,7) else B if i in(1,3) else A)
  grille(g,0,4.24,17.4,3,3,7);podstawa(g,(0,4.2,14.95),1.1)
  q=G();legs(q,((2,-17),(-2,-17),(3.4,16.4),(-3.4,16.4),(3.4,0),(-3.4,0)),-1.4);return g,q
# broń montowana w gniazdach (js/ships.js: SLOTS). Początek układu to miejsce mocowania, lufy w stronę -z
VIO=(190,120,255)
def podstawka(g): g.box((0,0,.1),(.8,.62,1.5),DARK,.1);g.box((0,.34,.1),(.5,.12,1),STEEL,.03)
def w_laser():
  g=G();podstawka(g);g.box((0,.1,-.5),(1.05,.8,1.3),RED,.14)
  for x in(-.26,.26):
    g.cyl((x,.1,-1.9),.15,.13,1.9,STEEL,8,'z');g.cyl((x,.1,-1.5),.22,.22,.3,DARK,8,'z');g.cyl((x,.1,-2.2),.2,.2,.2,DARK,8,'z');g.cyl((x,.1,-2.9),.2,.16,.24,DARK,8,'z');g.cyl((x,.1,-3.04),.12,.12,.08,(255,150,70),8,'z',1)
  g.box((0,.54,-.5),(.5,.1,.8),(255,190,90),.02,.7);return g,None
def w_laser2(): # jedna długa lufa z cewkami
  g=G();podstawka(g);g.box((0,.12,-.5),(1.0,.9,1.5),(58,104,170),.16);g.cyl((0,.14,-2.3),.22,.18,2.6,STEEL,10,'z')
  for z in(-1.5,-2.1,-2.7): g.cyl((0,.14,z),.36,.36,.22,(58,104,170),10,'z')
  g.cyl((0,.14,-3.55),.3,.24,.3,DARK,10,'z');g.cyl((0,.14,-3.72),.17,.17,.08,(120,230,255),8,'z',1);g.box((0,.62,-.5),(.5,.1,1),(120,230,255),.02,.7);return g,None
def w_laser3(): # ciężka dwulufa z radiatorami
  g=G();podstawka(g);g.box((0,.22,-.6),(1.7,1.15,2),(150,52,62),.18)
  for x in(-.42,.42):
    g.cyl((x,.24,-2.7),.28,.24,2.8,STEEL,10,'z');g.cyl((x,.24,-1.9),.38,.38,.5,DARK,10,'z');g.cyl((x,.24,-4),.36,.3,.4,DARK,10,'z');g.cyl((x,.24,-4.22),.21,.21,.08,(255,110,90),8,'z',1)
  for i in range(5): g.box((0,.86,-1.3+i*.34),(1.4,.24,.14),STEEL)
  for x in(-.9,.9): g.box((x,.22,-.6),(.12,.5,1.3),(255,110,90),.02,.6)
  return g,None
def w_plazma(): # gruby akcelerator z pierścieniami i komorą
  g=G();podstawka(g);GR=(120,255,170);g.box((0,.4,-.1),(1.9,1.5,1.7),(70,84,78),.2);g.cyl((0,.45,-1.6),.72,.66,1.6,(96,112,104),12,'z');g.cyl((0,.45,-3.1),.5,.44,1.8,DARK,12,'z')
  for i,z in enumerate((-1.2,-1.9,-2.6,-3.3)): g.cyl((0,.45,z),.92-i*.08,.92-i*.08,.22,YEL if i%2 else STEEL,12,'z')
  g.cyl((0,.45,-4.1),.66,.52,.4,(96,112,104),12,'z');g.cyl((0,.45,-4.33),.4,.4,.08,GR,12,'z',1)
  for x in(-1,1): g.box((x*.98,.45,-.1),(.1,.7,1),GR,.02,.8)
  g.cyl((0,1.2,-.1),.4,.34,.3,GR,10,'y',.7) if 0 else g.box((0,1.2,-.1),(.7,.14,.9),GR,.03,.7);return g,None
def w_dzialko():
  g=G();podstawka(g);g.box((0,.1,-.45),(1.1,.9,1.3),YEL,.14);g.cyl((.68,.1,-.3),.44,.44,.8,(140,112,78),10,'x')
  for i in range(6):
    a=i*math.tau/6;g.cyl((math.cos(a)*.24,.1+math.sin(a)*.24,-2.1),.09,.09,2.2,DARK,6,'z')
  for z in(-1.3,-2.2,-3.1): g.cyl((0,.1,z),.4,.4,.16,STEEL,10,'z')
  g.cyl((0,.1,-3.22),.13,.13,.06,BLACK,8,'z');return g,None
def w_rakiety():
  g=G();podstawka(g);g.box((0,.2,-.9),(1.7,1.4,2.6),(108,122,96),.12);g.box((0,.2,-2.22),(1.5,1.2,.1),DARK)
  for x in(-.4,.4):
    for y in(-.12,.52): g.cyl((x,y,-2.24),.27,.27,.12,BLACK,10,'z');g.cyl((x,y,-2.42),.03,.2,.4,RED,8,'z')
  g.box((0,.94,-.9),(1.2,.1,.4),YEL);g.box((.88,.2,-.9),(.06,.8,1.6),STEEL);g.box((-.88,.2,-.9),(.06,.8,1.6),STEEL);return g,None
def w_jon():
  g=G();podstawka(g);g.cyl((0,.12,-.5),.62,.56,1.3,(86,82,128),10,'z');g.cyl((0,.12,-1.9),.2,.2,1.8,WHITE,8,'z')
  for i,z in enumerate((-1.35,-1.8,-2.25,-2.7)): g.cyl((0,.12,z),.56-i*.06,.56-i*.06,.18,STEEL if i%2 else (86,82,128),12,'z')
  for x in(-1,1): g.box((x*.6,.12,-.5),(.1,.4,.9),VIO,.02,.9)
  g.cyl((0,.12,-3.0),.3,.12,.36,VIO,10,'z',1);return g,None
def kontener():
  g=G();g.box((0,0,0),(3,3,4.6),ORG,.25)
  for z in(-1.9,0,1.9): g.box((0,0,z),(3.2,3.2,.36),DARK,.04)
  for s in(1,-1): g.box((s*1.55,0,.95),(.1,1.2,1),YEL);g.box((s*1.55,0,-.95),(.1,1.6,.5),sh(ORG,.8))
  lamp(g,(0,1.7,0),(120,255,200),.5);return g,None
def rakieta():
  g=G();g.cyl((0,0,0),.28,.28,3,WHITE,8,'z');g.cyl((0,0,-1.8),.02,.28,.7,RED,8,'z');g.cyl((0,0,1.55),.22,.22,.1,CY,8,'z',1);g.cyl((0,0,.2),.3,.3,.3,YEL,8,'z');g.box((0,0,1.2),(1.4,.08,.6),RED);g.box((0,0,1.2),(.08,1.4,.6),RED);return g,None
def odlamek():
  g=G();o=lambda z,w,ht,hb:[(-w,0,z),(-w*.55,ht,z),(w*.55,ht,z),(w,0,z),(w*.8,-hb*.75,z),(w*.35,-hb,z),(-w*.35,-hb,z),(-w*.8,-hb*.75,z)];g.loft([o(-1.4,.5,.3,.2),o(.2,1.1,.5,.4),o(1.5,.4,.5,.2)],lambda k,i:DARK if i%2 else MID);return g,None
def kret(): # mały statek górniczy: głowica skrawająca na dziobie, kabina nad nią, kosze z urobkiem po bokach
  g=Ship();Y=(228,164,44);K=(60,60,72);C=(188,92,52);ORE=(140,96,78)
  # głowica: stożki z zębami
  for i,(z,r) in enumerate(((-11.6,.55),(-10.6,1.05),(-9.6,1.5),(-8.6,1.85))):
    g.cyl((0,-.35,z),r*.72,r,1.0,STEEL if i%2 else K,12,'z')
    for j in range(6+i):
      a=j*math.tau/(6+i)+i*.4;g.box((math.cos(a)*r*.95,-.35+math.sin(a)*r*.95,z+.15),(.34,.34,.5),YEL if i%2 else (214,216,224),.05,rot=M.Rotation(a,4,'Z'))
  g.cyl((0,-.35,-12.35),.04,.42,.7,(214,216,224),8,'z');g.cyl((0,-.35,-7.8),2.05,2.05,.7,K,14,'z');g.cyl((0,-.35,-7.2),1.7,1.9,.7,STEEL,14,'z')
  g.loft([O8(-7,2.3,1.6,.7,0,.2),O8(-6.4,2.8,2.1,.9,0,.3),O8(-2.6,2.8,2.1,.9,0,.3),O8(-2,2.3,1.7,.7,0,.3)],lambda k,i:K if k!=1 else STEEL if i in(5,6,7) else C if i in(1,3) else Y)
  canopy(g,[(-7.1,1.3,2.0,2.2),(-6.0,1.7,2.3,3.5),(-4.4,1.7,2.4,3.8),(-3.1,1.3,2.4,3.3)])
  g.box((0,.2,3),(2.4,2,10.6),K,.15)
  a=len(g.f)
  for z in(-.1,3.9): # kosze z urobkiem, otwarte od góry
    g.loft([O8(z-1.8,1.35,1.5,.4,2.75,.3),O8(z+1.8,1.35,1.5,.4,2.75,.3)],lambda k,i,z=z:STEEL if i in(5,6,7) else Y if z<1 else C)
    g.box((2.75,1.84,z),(2.3,.24,3.2),BLACK,.03)
    for q in range(9):
      c=ORE if q%3 else (232,150,78) if q%2 else (120,170,190);g.box((2.75+random.uniform(-.8,.8),1.95+random.uniform(0,.3),z+random.uniform(-1.3,1.3)),(random.uniform(.6,1.0),random.uniform(.4,.8),random.uniform(.6,1.0)),c,.1,rot=M.Rotation(random.uniform(0,3),4,'Y'))
    for d in(-1.2,0,1.2): g.box((4.13,.3,z+d),(.14,2.4,.26),K)
    lamp(g,(4.1,1.75,z+1.6),(255,170,60),.2)
  hazard(g,2.75,1.86,1.9,2.4,.5,6)
  # wysięgnik z chwytakiem
  g.cyl((2.9,-.2,-4.9),.6,.6,1.1,K,10,'x');bar(g,(3.5,-.2,-4.9),(4.3,.5,-7.6),.24,Y);bar(g,(4.3,.5,-7.6),(3.4,-.6,-9.9),.19,Y);g.cyl((4.3,.5,-7.6),.36,.36,.6,DARK,8,'x')
  for q in(-.4,.4): bar(g,(3.4,-.6,-9.9),(3.3+q,-.8,-10.9),.09,STEEL)
  g.box((2.4,.4,7),(1.2,.9,2),STEEL,.1);nacelle(g,(3.7,.6,7.6),1.15,5.6,Y,OR2,K,n=8);lamp(g,(2.6,1.2,-6.3),(255,244,200),.34);g.box((2.83,.3,-4.2),(.1,.8,1.4),WIN,0,.6);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  g.loft([O8(5.6,2,1.5,.6,0,.5),O8(6.2,2.5,2,.8,0,.5),O8(8.4,2.5,2,.8,0,.5),O8(9.2,1.8,1.4,.6,0,.5)],lambda k,i:K if k!=1 else STEEL if i in(5,6,7) else C if i in(1,3) else Y)
  exhaust(g,(0,.5,9.8),1.2,1.7,10);grille(g,0,2.52,7.5,2,1.4);
  podstawa(g,(2.75,1.85,-1.3),.8);podstawa(g,(-2.75,1.85,-1.3),.8);mast(g,1.5,2.3,6.4,2);mast(g,-1.5,2.3,6.4,1.4,(120,255,200))
  q=G();legs(q,((0,-5),(2.3,5.6),(-2.3,5.6)),-1.1);return g,q
def walen(): # kombajn planetoid: chwytne ramiona wokół paszczy pieca, obrotowy bęben z urobkiem, kabina operatora nad paszczą
  g=Ship();A=(70,104,124);B=(214,204,180);C=(226,140,44);K=(58,62,74);ORE=((140,96,78),(168,120,84),(112,92,92),(120,170,190));cy=3.3
  g.cyl((0,cy,0),4.7,4.7,17,BLACK,20,'z')
  for i in range(10): # klepki bębna, co druga szczelina pokazuje urobek
    t=i*36;R=M.Translation((0,cy,0))@M.Rotation(math.radians(t),4,'Z')
    for j,z in enumerate((-5.4,0,5.4)):
      n=len(g.f)
      if (i+j*3)%5<3:
        g.box((0,4.85,z),(2.7,.6,4.7),(A,B,A,C)[(i*2+j)%4],.12);g.box((0,5.2,z),(1.5,.16,3.2),(sh(A,.8),K)[i%2],.04)
      else:
        for q in range(7): r=random.uniform(.8,1.5);g.box((random.uniform(-.9,.9),4.6,z+random.uniform(-1.9,1.9)),(r,r,r),ORE[q%4] if q%3 else (232,150,78),.16,rot=M.Rotation(random.uniform(0,3),4,'Y'))
      g.f[n:]=[([R@p for p in f],c,gl) for f,c,gl in g.f[n:]]
  for z in(-8.2,-2.7,2.7,8.2): g.cyl((0,cy,z),5.65,5.65,.8,K,20,'z');g.cyl((0,cy,z),5.8,5.8,.3,C,20,'z')
  # paszcza: lej, obręcz z zębami i żar pieca w głębi
  g.cyl((0,cy,-10.4),5.9,5.0,3.6,A,20,'z');g.cyl((0,cy,-12.9),6.1,6.1,1.5,C,20,'z');g.cyl((0,cy,-13.7),5.7,6.1,.3,K,20,'z');g.cyl((0,cy,-13.9),5.0,5.0,.2,BLACK,20,'z')
  g.cyl((0,cy,-14.05),3.1,3.1,.2,(255,120,40),16,'z',.9);g.cyl((0,cy,-14.2),1.7,1.7,.2,(255,214,120),12,'z',1)
  for i in range(14):
    t=math.radians(i*360/14);c,s=math.cos(t),math.sin(t);g.box((-s*4.2,cy+c*4.2,-14.5),(.9,1.7,1.3),YEL if i%2 else (214,216,224),.12,rot=M.Rotation(t,4,'Z'))
  for d in(28,82,124,-28,-82,-124): # ramiona chwytne
    n=len(g.f);P=[(0,6,-12.6),(0,8.6,-16.4),(0,7.6,-20.6),(0,4.6,-23.6)]
    g.box((0,6.2,-12.4),(2,1.6,2.6),K,.2)
    for p,q,r,c in zip(P,P[1:],(.62,.54,.4),(C,B,C)): bar(g,p,q,r,c,8)
    for p in P[1:3]: g.cyl(p,.85,.85,1.5,DARK,10,'x')
    bar(g,(0,5.4,-13.8),(0,7.5,-17.6),.24,STEEL);bar(g,P[3],(0,2.9,-24.4),.22,(214,216,224));g.cyl(P[3],.55,.55,1,DARK,8,'x')
    R=M.Translation((0,cy,0))@M.Rotation(math.radians(d),4,'Z');g.f[n:]=[([R@V(p) for p in f],c,gl) for f,c,gl in g.f[n:]]
  # kabina operatora
  g.box((0,cy+6,-9.4),(2.8,1.2,3.4),K,.2);oct(g,cy+7.4,[(-12.2,1.5,.7,.35),(-11.4,1.9,1.1,.5),(-7.6,1.9,1.1,.5),(-7,1.4,.8,.35)],lambda k,i:C if k==0 else DARK if k==2 else STEEL if i in(5,6,7) else B)
  canopy(g,[(-12,1.2,cy+7.9,cy+8.1),(-11,1.5,cy+8.3,cy+9.8),(-9.2,1.5,cy+8.4,cy+10),(-7.8,1.1,cy+8.4,cy+9.4)])
  a=len(g.f)
  g.box((6.2,cy+1.9,-3.4),(1.7,1.7,6.4),K,.25);g.box((6.2,cy+2.8,-3.4),(1.3,.2,5.4),B,.05);podstawa(g,(6.2,cy+2.75,-4.6),1.05);hazard(g,6.2,cy+2.92,-1.6,1.2,1.6,4,'z')
  g.box((6.3,cy-1.6,0),(1.2,1.3,12),A,.2);lamp(g,(6.95,cy-1.6,-5.6),(255,170,60),.36);lamp(g,(6.95,cy-1.6,5.6),(255,170,60),.36);lamp(g,(1.5,cy+7.2,-12.2),(255,244,200),.4)
  # kuliste zbiorniki przy rafinerii i napęd
  for y in(3.6,-2.4):
    g.dome((5.7,cy+y,12),2,B,12);n=len(g.f);g.dome((5.7,-(cy+y),12),2,sh(B,.8),12);g.f[n:]=[([V((p.x,-p.y,p.z)) for p in f][::-1],c,gl) for f,c,gl in g.f[n:]];g.cyl((5.7,cy+y,12),2.08,2.08,.34,C,12);g.box((4.4,cy+y*.9,12),(1.6,.7,.7),STEEL)
  g.box((6.6,cy+.6,17),(3.4,1.2,3.4),STEEL,.15);nacelle(g,(9,cy+.6,17.4),1.9,9.4,A,OR2,C,n=10);exhaust(g,(2.7,cy+2.6,21.4),1.7,2.8,12);exhaust(g,(2.7,cy-2.2,21.4),1.7,2.8,12)
  for z in(11,12.6): g.box((4.42,cy+.8,z),(.14,.8,.9),WIN,0,.8)
  g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  oct(g,cy,[(8.8,3.6,3.6,1.4),(9.6,4.4,4.6,1.7),(14.4,4.4,4.6,1.7),(14.9,4,4.2,1.6),(15.4,5,5,1.9),(18.8,5,5,1.9),(20.2,4.4,4.4,1.6)],lambda k,i:C if k in(0,3) else DARK if k in(2,5) else STEEL if i==6 else B if i in(1,3) else A)
  podstawa(g,(0,cy+4.6,11.6),1.15);grille(g,0,cy+5.05,17.2,3.6,2.6,6);mast(g,1.6,cy+8.5,-7.3,2.4)
  q=G();legs(q,((3.4,-10.6),(-3.4,-10.6),(3.4,16.8),(-3.4,16.8),(3.6,2.7),(-3.6,2.7)),-1.4);return g,q
def nornik(): # najmniejszy statek górniczy: dwa bębny tnące przed kabiną, otwarty kosz z urobkiem i jeden silnik
  g=Ship();A=(86,150,122);K=(58,62,72);C=(232,178,64);ORE=(140,96,78);TE=(214,216,224)
  g.loft([O8(-4.9,1.2,.85,.4,0,.1),O8(-4.4,1.65,1.3,.5,0,.2),O8(-1.4,1.65,1.4,.5,0,.25),O8(-.9,1.3,1.1,.4,0,.25)],lambda k,i:K if k!=1 else STEEL if i in(5,6,7) else C if i in(1,3) else A)
  canopy(g,[(-4.7,1.0,1.25,1.4),(-3.9,1.25,1.45,2.35),(-2.6,1.25,1.55,2.6),(-1.6,.95,1.6,2.2)])
  g.box((0,-.75,2),(2.6,.8,6.4),K,.12)
  # kosz z urobkiem, otwarty od góry
  g.loft([O8(-.5,1.75,1.25,.4,0,.35),O8(3.3,1.75,1.25,.4,0,.35)],lambda k,i:STEEL if i in(5,6,7) else A);g.box((0,1.63,1.4),(2.9,.22,3.4),BLACK,.03)
  for q in range(14): r=random.uniform(.5,1);g.box((random.uniform(-1,1),1.75+random.uniform(0,.3),1.4+random.uniform(-1.3,1.3)),(r,r*.8,r),ORE if q%3 else (232,150,78) if q%2 else (120,170,190),.1,rot=M.Rotation(q,4,'Y'))
  for z in(-.3,1.4,3.1):
    g.box((0,1.72,z),(3.6,.18,.26),C,.03)
    for x in(-1.8,1.8): g.box((x,.4,z),(.16,2.3,.3),K)
  a=len(g.f)
  # wysięgnik i bęben tnący w osi poprzecznej
  g.cyl((1.95,-.1,-3),.6,.6,.7,K,10,'x');bar(g,(2.2,-.1,-3),(2.2,-.45,-6.2),.26,C,8);bar(g,(2.2,.45,-3.4),(2.2,.0,-5.6),.11,STEEL);g.cyl((1.15,-.45,-6.5),.95,.95,1.8,K,12,'x')
  for j,x in enumerate((.45,1.15,1.85)):
    g.cyl((x,-.45,-6.5),1.04,1.04,.16,STEEL,12,'x')
    for i in range(7): t=i*math.tau/7+j*.3;g.box((x,-.45+math.sin(t)*1.12,-6.5+math.cos(t)*1.12),(.3,.36,.36),TE if (i+j)%2 else YEL,.05,rot=M.Rotation(-t,4,'X'))
  g.box((2.0,.1,3.9),(1,.8,2),K,.1);nacelle(g,(2.7,.25,4),.72,2.8,A,OR2,K,n=8);lamp(g,(1.5,1.25,-4.3),(255,244,200),.26);lamp(g,(1.66,1.1,-1.8),(255,170,60),.18);g.box((1.67,.35,-3),(.1,.6,1.3),WIN,0,.6);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  g.loft([O8(3.3,1.4,1.1,.45,0,.35),O8(3.8,1.75,1.45,.55,0,.35),O8(5.2,1.75,1.45,.55,0,.35),O8(5.7,1.2,1,.4,0,.35)],lambda k,i:K if k!=1 else STEEL if i in(5,6,7) else C if i in(1,3) else A)
  exhaust(g,(0,.35,6.2),.9,1.3,10);podstawa(g,(1.0,1.8,4.5),.55);podstawa(g,(-1.0,1.8,4.5),.55);mast(g,.9,1.6,-1.15,1.3)
  q=G();legs(q,((0,-3.4),(1.6,3.6),(-1.6,3.6)),-1.0);return g,q
def rosomak(): # średni statek bitewny: krępy opancerzony klocek, cztery bloki uzbrojenia na krzyż wokół rdzenia, trzy silniki
  g=Ship();A=(104,96,156);C=(226,120,44);K=(52,50,66);B=(168,172,184);cy=.6
  oct(g,cy,[(-9.6,1.3,.9,.4),(-8.8,2.1,1.5,.7),(-6.2,2.5,1.9,.85),(-5.9,2.2,1.6,.75),(-5.4,2.2,1.6,.75),(-5.1,2.9,2.2,1),(-.6,2.9,2.2,1),(-.2,2.5,1.9,.85),(.5,2.5,1.9,.85),(.9,2.8,2.1,1),(5,2.8,2.1,1),(5.8,2.2,1.6,.8)],lambda k,i:C if k==0 else DARK if k in(2,3,4,6,7,8) else STEEL if i in(5,6,7) else K if k==10 else C if i in(1,3) and k in(1,9) else B if i in(1,3) else A)
  g.box((0,cy-.1,-9.7),(1.6,.35,.2),CY,.03,.9)
  # niska, opancerzona kabina
  canopy(g,[(-8.6,1.1,cy+1.2,cy+1.35),(-7.7,1.45,cy+1.45,cy+2.35),(-6.6,1.45,cy+1.7,cy+2.6),(-5.6,1.1,cy+1.7,cy+2.2)],fr=STEEL)
  for x in(-1.6,1.6): g.box((x,cy+1.75,-7),(.35,.7,2.8),A,.08)
  # górny grzbiet z gniazdem
  g.loft([O8(-4.6,1.1,.6,.3,0,cy+2.4),O8(-3.8,1.4,.9,.4,0,cy+2.5),O8(1.6,1.4,.9,.4,0,cy+2.5),O8(2.6,1,.5,.3,0,cy+2.3)],lambda k,i:K if k!=1 else C if i==2 else A);podstawa(g,(0,cy+3.4,-1.6),.95)
  grille(g,0,cy+2.12,3.6,1.7,1.8,5);mast(g,.7,cy+3.3,1.2,1.5);mast(g,-.7,cy+3.3,1.2,1,(120,255,200))
  a=len(g.f)
  # bloki uzbrojenia na skos: górne nad burtami, dolne pod nimi
  g.box((3.3,cy+1.5,-1.2),(1.6,.8,2.6),STEEL,.12);g.box((3.3,cy-1.5,-1.2),(1.6,.8,2.6),STEEL,.12)
  sponson(g,4.7,cy+1.75,-1.2,1.15,1.05,8.4,.42,A,C);sponson(g,4.5,cy-1.7,-.6,1.0,.9,7.2,.36,B,K)
  podstawa(g,(4.7,cy+2.75,-1.6),.85);g.box((5.87,cy+1.75,1),(.1,1,2),C,.03);g.box((5.52,cy-1.7,.6),(.1,.8,1.6),C,.03);hazard(g,4.7,cy+2.82,1.2,1.4,.5,5)
  for y in(1.75,): g.cyl((4.7,cy+y,-5.5),.4,.4,.5,BLACK,10,'z');g.cyl((4.7,cy+y,-5.8),.24,.24,.1,CY,8,'z',.8)
  lamp(g,(5.4,cy+2.5,2.4),(255,70,50),.24);lamp(g,(2.1,cy+.4,-8.9),(255,244,200),.3);g.box((2.93,cy,-3),(.1,.8,2.6),K,.03);g.box((2.97,cy,-3),(.08,.3,1.8),CY,0,.6)
  nacelle(g,(2.6,cy+1.0,6.4),1.25,5.2,A,OR2,K,n=8);g.box((1.7,cy+.6,5),(1.6,1.2,2.4),STEEL,.12);g.mirror(a)
  for x,y,zz,s in list(g.e): g.flame(-x,y,zz,s)
  exhaust(g,(0,cy-.7,6.8),1.05,1.8,10);g.box((0,cy-2.2,.4),(2.6,.4,6),DARK,.1)
  q=G();legs(q,((0,-6.6),(2.6,3.4),(-2.6,3.4)),-1.2);return g,q
def kiel(g,p,d,r,col=(214,202,172)): # kolec: stożek od p w kierunku d
  p,d=V(p),V(d);bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=7,radius1=r,radius2=.02,depth=d.length);g.bm(bm,M.Translation(p+d/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),col)
PH=(84,76,92);PR=(176,42,44);PB=(206,192,160);PRU=(150,86,52);PG=(255,74,44) # barwy piratów: ciemny kadłub, krwista czerwień, kość, rdza i czerwony żar
def lata(g,p,d,col,rot=None): # przyspawana łata z nitami na rogach
  g.box(p,d,col,.03,rot=rot) if rot else g.box(p,d,col,.03)
  k=min(range(3),key=lambda i:d[i]);a,b=[i for i in range(3) if i!=k]
  if not rot:
    for u in(-.4,.4):
      for v in(-.4,.4): q=list(p);q[a]+=d[a]*u;q[b]+=d[b]*v;g.box(tuple(q),tuple(d[i]+.05 if i==k else .12 for i in range(3)),STEEL)
def szczur(): # piracki, najmniejszy: zębata paszcza, kabina z lewej, jeden wielki silnik i mały dokładany z prawej
  g=Ship()
  g.loft([O8(-3.2,1.3,1.0,.45,0,.3),O8(-2.6,1.7,1.35,.6,0,.35),O8(1.6,1.75,1.4,.6,0,.35),O8(2.3,1.35,1.1,.5,0,.35)],lambda k,i:DARK if k!=1 else STEEL if i in(5,6,7) else PR if i==1 else PH)
  # szczęki
  g.loft([O8(-6.4,.75,.28,.12,0,1.0),O8(-5.2,1.25,.42,.18,0,1.0),O8(-2.9,1.5,.5,.2,0,.95)],lambda k,i:PR if i in(1,2,3) else DARK if i>4 else PH)
  g.loft([O8(-5.9,.8,.26,.12,0,-.75),O8(-4.8,1.25,.36,.16,0,-.75),O8(-2.9,1.5,.45,.2,0,-.65)],lambda k,i:STEEL if i>4 else DARK if i in(1,2,3) else PH)
  g.box((0,.1,-3.35),(1.9,.9,.2),PG,0,.9)
  for x in(-.95,-.45,.05,.5,1.0):
    z=-5.9+abs(x)*.9;kiel(g,(x,.75,z),(0,-.85,-.12),.17);kiel(g,(x+.2 if x<.9 else x-.2,-.55,z+.35),(0,.7,-.1),.15)
  n=len(g.f);canopy(g,[(-2.5,.68,1.5,1.6),(-1.8,.82,1.6,2.45),(-.8,.82,1.65,2.55),(.0,.6,1.6,2.05)],c1=(232,120,72),c2=(120,44,36));g.f[n:]=[([V((p[0]-.62,p[1],p[2])) for p in f],c,gl) for f,c,gl in g.f[n:]]
  lata(g,(.95,1.8,-1.4),(1.1,.14,1.5),PRU);lata(g,(1.8,.4,-.9),(.14,1.3,1.7),PB);lata(g,(-1.8,.2,.4),(.14,1.1,1.3),PRU);lata(g,(-1.8,.7,-1.6),(.14,.8,.9),PB)
  # stelaż i silniki
  bar(g,(-1.7,1.0,1),(-1.2,1.3,4.6),.12,STEEL);bar(g,(-1.7,-.5,1),(-1.2,-.7,4.6),.12,STEEL);nacelle(g,(-.35,.35,4.5),1.45,5,PH,PR,PRU,n=10)
  nacelle(g,(2.5,.1,2.6),.72,3.4,PRU,PB,PH,n=8);g.box((1.95,.1,1.6),(.8,.6,1.2),DARK,.08);bar(g,(1.6,1.5,2.0),(2.5,.8,3.0),.09,STEEL)
  sponson(g,-2.5,.1,-.6,.62,.62,4.6,.24,PH,PR);kiel(g,(-2.5,.1,-2.8),(0,0,-1.3),.24)
  podstawa(g,(-2.5,.78,-.6),.62);podstawa(g,(.95,1.85,.9),.62);podstawa(g,(2.5,.95,1.4),.55)
  mast(g,.3,1.6,1.7,2.2);g.box((.75,3.15,1.7),(.9,.5,.05),PR,.02);kiel(g,(-1.3,1.4,1.4),(-.35,1.0,.3),.15);lamp(g,(1.0,.2,-3.3),PG,.2)
  q=G();legs(q,((0,-2.2),(1.5,1.9),(-1.6,1.9)),-1.0);return g,q
def hiena(): # piracki, średni: klatka z żeber wokół rdzenia, z lewej pancerny blok, z prawej zrabowany kontener i hak
  g=Ship();cy=.5
  g.loft([O8(-9.2,.9,.7,.3,0,cy),O8(-8.2,1.7,1.3,.55,0,cy),O8(-5.2,2.1,1.7,.7,0,cy),O8(-4.8,1.6,1.3,.55,0,cy)],lambda k,i:PR if k==0 else DARK if k==2 else STEEL if i>4 else PB if i==2 else PH)
  canopy(g,[(-7.9,.95,cy+1.2,cy+1.35),(-7.0,1.25,cy+1.5,cy+2.35),(-5.9,1.25,cy+1.65,cy+2.5),(-5.0,.9,cy+1.6,cy+2.1)],c1=(232,120,72),c2=(120,44,36))
  for x in(-1.1,1.1): g.box((x,cy+.25,-8.55),(.6,.34,.5),PG,.04,.9)
  for x,y in((-1.5,-.7),(1.5,-.7),(-.6,-1.1),(.6,-1.1)): kiel(g,(x,cy+y,-8.0),(x*.18,-.1,-2.6),.26)
  # rdzeń i żebra klatki
  g.cyl((0,cy,0),1.35,1.35,10.4,DARK,10,'z')
  for i,z in enumerate((-3.8,-1.9,0,1.9,3.8)):
    g.cyl((0,cy,z),1.6,1.6,.5,(PRU,STEEL)[i%2],10,'z')
    for s in(1,-1):
      P=[(0,cy+1.5,z),(s*1.9,cy+1.9,z),(s*2.5,cy+.2,z),(s*1.7,cy-1.6,z)]
      for a,b in zip(P,P[1:]): bar(g,a,b,.17,PB if i%2 else PR,6)
  g.box((0,cy+1.95,.2),(1.3,.5,8.4),PH,.12);g.box((0,cy+2.24,-2.6),(.8,.12,1.8),PR,.03);grille(g,0,cy+2.22,2.6,.9,1.6,4)
  # lewa: blok pancerny z kolcami
  sponson(g,-4.1,cy+.2,-.2,1.25,1.5,9.4,.5,PH,PR);g.box((-2.7,cy+.2,-.6),(1.2,.8,3),STEEL,.1);lata(g,(-5.38,cy+.4,-1.6),(.14,1.5,1.8),PRU);lata(g,(-5.38,cy+.1,1.8),(.14,1.3,1.5),PB)
  for y in(-.7,.2,1.1): kiel(g,(-4.1,cy+y,-4.6),(0,0,-1.9),.26)
  # prawa: kontener na wyrwanych klamrach, pod nim wysięgnik z hakiem
  skrzynia(g,(4.0,cy+.55,.9),(2.1,2.1,4.8),PRU);g.box((2.9,cy+.5,.6),(1.2,.7,2.6),STEEL,.1);lata(g,(5.15,cy+.7,.4),(.14,1.2,1.4),PB)
  bar(g,(3.0,cy-.7,-2.2),(4.4,cy-1.0,-5.2),.24,PR);bar(g,(4.4,cy-1.0,-5.2),(3.5,cy-.6,-7.6),.19,PR);g.cyl((4.4,cy-1.0,-5.2),.38,.38,.6,DARK,8,'y')
  for d in(-.45,0,.45): kiel(g,(3.5+d*.4,cy-.6,-7.5),(d*1.2,.1,-1.5),.15,STEEL)
  # napęd: dwa różne silniki z tyłu i mały na kontenerze
  nacelle(g,(-1.75,cy+.5,6.6),1.6,5.6,PH,PR,PRU,n=10);nacelle(g,(1.7,cy+.3,6.4),1.35,5.0,PRU,PB,PH,n=8);nacelle(g,(4.0,cy+.5,4.6),.8,3.0,PH,PR,PB,n=8)
  g.box((0,cy,5.2),(2.4,1.8,1.4),DARK,.12)
  podstawa(g,(-4.1,cy+1.72,-1.2),.9);podstawa(g,(0,cy+2.2,-.6),.85);podstawa(g,(4.0,cy+1.62,-.4),.85);podstawa(g,(-1.75,cy+2.1,5.2),.75)
  mast(g,.4,cy+2.2,3.9,2.4);g.box((.95,cy+4.05,3.9),(1.1,.62,.06),PR,.02);mast(g,-.4,cy+2.2,1.2,1.2,(255,160,60));lamp(g,(5.0,cy+1.65,3.1),PG,.26);lamp(g,(-5.3,cy+1.2,-3),PG,.26)
  q=G();legs(q,((0,-6),(3.4,3),(-3.6,3)),-1.0);return g,q
def warg(): # piracki, największy: łeb z żarzącymi się oczami i kłami, kręgosłup z żebrami, cztery silniki na krzyż
  g=Ship();cy=1.6
  oct(g,cy,[(-13.6,1.2,.8,.4),(-12.6,2.1,1.5,.7),(-9.4,2.9,2.3,1),(-7.6,3.0,2.5,1.1),(-6.8,2.3,1.9,.8)],lambda k,i:PB if k==0 else DARK if k==3 else STEEL if i>4 else PR if i in(1,3) else PB if i==2 and k==1 else PH)
  for s in(1,-1):
    g.box((s*1.15,cy+1.05,-12.75),(1.2,.7,1.0),DARK,.08,rot=M.Rotation(s*.35,4,'Z'));g.box((s*1.15,cy+1.05,-13.3),(.9,.42,.2),PG,.03,.95,rot=M.Rotation(s*.35,4,'Z'))
    kiel(g,(s*1.7,cy-.9,-11.8),(s*.3,-.5,-4.2),.5);kiel(g,(s*.7,cy-1.1,-12.2),(0,-.3,-2.6),.34);kiel(g,(s*2.7,cy+1.6,-8.4),(s*1.3,1.5,1.6),.42)
    g.box((s*3.0,cy,-8.6),(.2,1.5,1.6),PRU,.04)
  canopy(g,[(-10.6,1.1,cy+1.9,cy+2.1),(-9.5,1.5,cy+2.2,cy+3.4),(-8.0,1.5,cy+2.4,cy+3.6),(-6.9,1.1,cy+2.2,cy+2.9)],c1=(232,120,72),c2=(120,44,36))
  # kręgosłup, żebra i zbiorniki
  oct(g,cy,[(-6.9,1.3,1.3,.5),(8,1.3,1.3,.5)],lambda k,i:DARK)
  for i in range(6):
    z=-5.4+i*2.3;oct(g,cy,[(z-.45,1.7,1.7,.7),(z+.45,1.7,1.7,.7)],lambda k,j:PH if i%2 else PRU)
    kiel(g,(0,cy+1.6,z),(0,1.7,1.1),.36)
    for s in(1,-1):
      P=[(s*1.4,cy+1.1,z),(s*3.3,cy+1.5,z+.2),(s*3.9,cy-.4,z+.1),(s*2.6,cy-2.1,z-.2)]
      if i in(1,2,3):
        for a,b,r in zip(P,P[1:],(.3,.27,.2)): bar(g,a,b,r,PB,7)
  # pancerne barki, lewy cięższy
  a=len(g.f);sponson(g,5.0,cy+.9,-.4,1.2,1.35,8.6,.5,PH,PR);g.box((3.4,cy+.9,-.8),(1.8,.8,3.2),STEEL,.12)
  for y in(.2,1.5): kiel(g,(5.0,cy+y,-4.5),(0,0,-1.8),.27)
  g.mirror(a);sponson(g,-5.0,cy-1.9,.4,1.0,.95,6.8,.4,PRU,PB);g.box((-3.6,cy-1.5,.4),(1.8,.6,2),STEEL,.1);lata(g,(-6.24,cy+1,-1.8),(.14,1.4,1.7),PB);lata(g,(6.24,cy+.9,1.4),(.14,1.5,2),PRU);lata(g,(6.24,cy+1.1,-2.0),(.14,1.0,1.2),PB)
  for x,z in((4.6,3.2),(5.4,2.2)): g.cyl((x,cy-1.3,z),.75,.75,2.6,(PRU,PR)[z<3],10,'z')
  # blok napędu
  oct(g,cy,[(7.6,2.0,1.9,.8),(8.4,2.7,2.5,1),(11.6,2.7,2.5,1),(12.4,2,1.9,.8)],lambda k,i:DARK if k!=1 else STEEL if i>4 else PR if i==2 else PH)
  a=len(g.f);e=len(g.e);nacelle(g,(3.5,cy+1.9,10.4),1.55,6.4,PH,PR,PRU,n=10);nacelle(g,(3.3,cy-1.6,10.8),1.2,5.2,PRU,PB,PH,n=8);g.box((2.7,cy+.2,9.6),(1.4,3,2.6),STEEL,.15);g.mirror(a)
  for x,y,zz,k in list(g.e): g.flame(-x,y,zz,k)
  podstawa(g,(5.0,cy+2.3,-1.4),1);podstawa(g,(-5.0,cy+2.3,-1.4),1);podstawa(g,(5.0,cy+2.3,1.8),.9);podstawa(g,(-5.0,cy+2.3,1.8),.9)
  g.box((0,cy+2.6,9.9),(2,.4,2.4),DARK,.08);podstawa(g,(0,cy+2.8,9.9),1);g.box((0,cy+1.8,-3.1),(1.5,.5,1.7),DARK,.08) ;podstawa(g,(0,cy+2.05,-3.2),.95)
  mast(g,1,cy+2.5,7.9,3.4);g.box((1.75,cy+5.1,7.9),(1.5,.85,.07),PR,.02);mast(g,-1,cy+2.5,7.9,2,(255,160,60));lamp(g,(6.1,cy+2.1,3.3),PG,.3);lamp(g,(-6.1,cy+2.1,3.3),PG,.3)
  q=G();legs(q,((1.6,-9),(-1.6,-9),(3,8.4),(-3,8.4)),-1.0);return g,q
PN=(64,70,98);PO=(156,98,58) # przemytnicy: nocny granat; piraccy górnicy: ruda i rdza
def zeby(g,c,R,w,n,ax='x',col=(214,216,224),s=.34): # wieniec zębów na bębnie albo tarczy
  x,y,z=c
  for i in range(n):
    t=i*math.tau/n
    if ax=='x': g.box((x,y+math.sin(t)*R,z+math.cos(t)*R),(w,s,s),col if i%3 else YEL,.04,rot=M.Rotation(-t,4,'X'))
    else: g.box((x+math.cos(t)*R,y+math.sin(t)*R,z),(s,s,w),col if i%3 else YEL,.04,rot=M.Rotation(t,4,'Z'))
def sroka(): # piracki kurier, mały: trzy skrytki-bębny wokół rdzenia jak komory rewolweru, kabina w kapturze i jeden wielki silnik
  g=Ship();cy=.7
  g.loft([O8(-6.6,.7,.5,.25,0,cy-.1),O8(-5.8,1.35,1.0,.45,0,cy),O8(-3.4,1.6,1.3,.55,0,cy),O8(-3.0,1.2,1.0,.4,0,cy)],lambda k,i:PR if k==0 else DARK if k==2 else STEEL if i>4 else PR if i in(1,3) else PN)
  canopy(g,[(-6.0,.7,cy+.8,cy+.95),(-5.2,1.0,cy+1.0,cy+1.8),(-4.2,1.0,cy+1.2,cy+2.0),(-3.4,.75,cy+1.2,cy+1.7)],c1=(232,120,72),c2=(120,44,36))
  for x in(-1.25,1.25): g.box((x,cy+1.35,-4.3),(.28,.9,2.4),PN,.06)
  g.box((0,cy+2.12,-3.9),(2.5,.2,1.6),PR,.05)
  for x in(-.75,.75): lamp(g,(x,cy-.25,-6.65),PG,.3)
  g.cyl((0,cy,.6),.95,.95,7.6,DARK,10,'z')
  a=len(g.f)
  g.cyl((0,cy+1.75,.3),1.12,1.12,5.0,PN,12,'z')
  for z,c in((-2.3,PR),(-.7,STEEL),(1.0,STEEL),(2.8,PB)): g.cyl((0,cy+1.75,z),1.24,1.24,.34,c,12,'z')
  g.cyl((0,cy+1.75,-2.55),.8,1.0,.3,DARK,12,'z');g.cyl((0,cy+1.75,-2.72),.3,.3,.12,STEEL,8,'z');g.box((0,cy+2.86,.2),(.8,.14,1.1),PRU,.03);g.box((0,cy+.9,.3),(.5,.6,4),STEEL,.05)
  around(g,a,len(g.e),(120,240),cy)
  lata(g,(2.3,cy-.35,.9),(.2,.9,1.1),PB);bar(g,(-1.3,cy+1.9,-2),(-2.0,cy-.2,-2),.1,PB);bar(g,(1.3,cy+1.9,2.4),(2.0,cy-.2,2.4),.1,PB)
  g.cyl((0,cy,3.6),1.7,2.0,.8,DARK,12,'z');nacelle(g,(0,cy,5.4),1.75,4.2,PN,PR,PRU,intake=False,n=12)
  for x in(-1.9,1.9): g.box((x*.85,cy+.7,4.4),(.7,.5,2.2),STEEL,.08)
  podstawa(g,(0,cy+2.86,1.9),.7);podstawa(g,(-2.0,cy+.9,3.9),.6);podstawa(g,(2.0,cy+.9,3.9),.6)
  mast(g,.75,cy+2.2,-3.3,1.5);kiel(g,(-.7,cy+2.2,-3.3),(-.2,.7,.5),.13)
  q=G();legs(q,((0,-4.6),(1.7,3.2),(-1.7,3.2)),-1.0);return g,q
def kuna(): # piracki kurier, średni: gruba płyta nad kabiną, skrzynie przypięte łańcuchami z obu stron kręgosłupa, trzy silniki w pionie
  g=Ship();cy=.9
  oct(g,cy,[(-10.2,1.6,.7,.35),(-9.2,2.5,1.3,.6),(-6.0,2.8,1.6,.7),(-5.4,2.1,1.3,.6)],lambda k,i:PB if k==0 else DARK if k==2 else STEEL if i>4 else PR if i in(1,3) else PN)
  canopy(g,[(-9.4,1.5,cy+1.0,cy+1.15),(-8.4,1.9,cy+1.3,cy+2.3),(-7.0,1.9,cy+1.5,cy+2.5),(-5.8,1.5,cy+1.5,cy+2.1)],c1=(232,120,72),c2=(120,44,36))
  g.loft([O8(-8.9,1.7,.18,.1,0,cy+2.75),O8(-7.6,2.3,.3,.14,0,cy+2.85),O8(-4.6,2.3,.34,.14,0,cy+2.6)],lambda k,i:PR if i in(1,3) else DARK if i>4 else PN)
  for x in(-2.05,2.05): g.box((x,cy+2.0,-6.6),(.3,1.6,.5),STEEL,.05);g.box((x*1.32,cy+.2,-7.6),(.16,.7,1.9),PRU,.03)
  for x in(-1.7,1.7): g.box((x,cy-.1,-9.75),(.8,.32,.3),PG,.04,.9)
  oct(g,cy,[(-5.6,1.15,1.35,.45),(7.4,1.15,1.35,.45)],lambda k,i:DARK if i in(0,4) else PN)
  for z in(-4.6,-.9,2.8,6.2): oct(g,cy,[(z-.3,1.45,1.65,.55),(z+.3,1.45,1.65,.55)],lambda k,i:PR)
  # skrzynie: każda z innego napadu
  for (x,y,z),d,c in(((2.75,cy+.75,-2.8),(2.3,2.0,3.1),PRU),((2.75,cy+.75,.95),(2.3,2.0,3.3),(74,118,112)),((-2.8,cy+.55,-2.7),(2.4,2.3,3.2),(74,118,112)),((-2.75,cy+.75,1.0),(2.3,2.0,3.2),PB),((2.4,cy-1.25,-.9),(1.7,1.5,5.4),PN),((-2.4,cy-1.4,.9),(1.7,1.4,3.6),PRU)): skrzynia(g,(x,y,z),d,c)
  for z in(-2.8,1.0):
    P=[(0,cy+1.8,z),(2.0,cy+2.05,z),(4.1,cy+1.4,z),(4.1,cy-.5,z),(3.0,cy-2.1,z)]
    for s in(1,-1):
      for p,r in zip(P,P[1:]): bar(g,(p[0]*s,p[1],p[2]),(r[0]*s,r[1],r[2]),.13,STEEL)
  # napęd: trzy silniki jeden nad drugim i dwa boczne dopalacze
  oct(g,cy,[(4.2,2.2,2.2,.9),(5.0,2.6,2.6,1),(7.6,2.6,2.6,1),(8.2,1.9,2.0,.8)],lambda k,i:DARK if k!=1 else STEEL if i>4 else PR if i in(1,3) else PN)
  nacelle(g,(0,cy+2.3,8.4),1.2,4.4,PN,PR,PB,intake=False,n=10);nacelle(g,(0,cy,8.8),1.35,4.6,PRU,PR,PN,intake=False,n=10);nacelle(g,(0,cy-2.1,8.2),.95,3.8,PN,PB,PR,intake=False,n=10)
  for s in(1,-1): nacelle(g,(s*3.3,cy+.4,6.4),1.0,4.8,PN,PR,PRU,n=8);lamp(g,(s*3.9,cy+1.6,-4.1),PG,.26)
  lata(g,(2.62,cy+.9,6.3),(.14,1.0,1.3),PB) ;podstawa(g,(1.0,cy+3.2,-5.4),.8);podstawa(g,(-1.0,cy+3.2,-5.4),.8);podstawa(g,(1.2,cy+2.7,5.7),.85);podstawa(g,(-1.2,cy+2.7,5.7),.85)
  g.box((0,cy+1.75,-.9),(1.1,.4,5.6),DARK,.08);grille(g,0,cy+1.97,-.9,.8,3.6,7);mast(g,.3,cy+2,2.7,2.6);g.box((.95,cy+4.05,2.7),(1.2,.7,.06),PR,.02)
  q=G();legs(q,((0,-7.4),(2.6,5.2),(-2.6,5.2)),-1.0);return g,q
def szakal(): # piracki kurier, największy: rozwarta głowa, pierścienie wokół kręgosłupa i sześć ładowni między nimi, korona silników
  g=Ship();cy=2.0
  oct(g,cy+.2,[(-13.4,1.5,.5,.25),(-12.0,2.5,1.0,.5),(-8.6,2.9,1.5,.7),(-7.8,2.2,1.3,.6)],lambda k,i:PB if k==0 else DARK if k==2 or i>4 else PR if i in(1,3) else PN)
  oct(g,cy-1.7,[(-12.4,1.2,.35,.18),(-11.0,2.1,.6,.3),(-8.2,2.4,.9,.4)],lambda k,i:PB if k==0 else STEEL if i>4 else DARK if i in(1,2,3) else PN)
  g.box((0,cy-.8,-8.6),(3.6,1.0,.6),PG,.05,.9)
  for s in(1,-1):
    g.box((s*1.7,cy+.75,-12.0),(1.2,.4,.5),PG,.05,.95,rot=M.Rotation(s*.3,4,'Z'))
    for x,z in((.5,-12.9),(1.35,-12.3),(2.1,-11.3)): kiel(g,(s*x,cy-.55,z),(0,-.95,-.2),.22)
    kiel(g,(s*2.2,cy+1.5,-8.8),(s*.5,2.4,1.0),.5)
  canopy(g,[(-11.2,1.2,cy+1.2,cy+1.4),(-10.1,1.6,cy+1.5,cy+2.7),(-8.8,1.6,cy+1.7,cy+2.9),(-7.8,1.2,cy+1.6,cy+2.3)],c1=(232,120,72),c2=(120,44,36))
  g.cyl((0,cy,.6),1.5,1.5,17,DARK,12,'z')
  # dwa piętra po trzy ładownie-kapsuły
  cols=(PN,PRU,(74,118,112))
  for j,z in enumerate((-4.1,2.1)):
    for i in range(3):
      t=math.radians(90+i*120+(60 if j else 0));x,y=math.cos(t)*2.75,cy+math.sin(t)*2.75
      g.cyl((x,y,z),1.5,1.5,4.2,cols[(i+j)%3],10,'z');g.cyl((x,y,z-2.3),1.1,1.5,.5,DARK,10,'z');g.cyl((x,y,z+2.3),1.5,1.1,.5,DARK,10,'z')
      for d in(-1.3,1.3): g.cyl((x,y,z+d),1.62,1.62,.3,STEEL if d<0 else PB,10,'z')
      g.box(((math.cos(t)*4.24),cy+math.sin(t)*4.24,z),(.9,.16,1.3),PR,.03,rot=M.Rotation(t-math.pi/2,4,'Z'))
  for z in(-7.0,-1.0,5.1): # pierścienie
    g.torus((0,cy,z),4.0,.36,PR if z<0 and z>-2 else PN,30,6)
    for i in range(6): t=i*math.tau/6;bar(g,(math.cos(t)*1.4,cy+math.sin(t)*1.4,z),(math.cos(t)*3.9,cy+math.sin(t)*3.9,z),.2,STEEL,6)
  for i in range(4): t=math.radians(45+i*90);kiel(g,(math.cos(t)*4.2,cy+math.sin(t)*4.2,-7.0),(math.cos(t)*.9,math.sin(t)*.9,-1.7),.28)
  # korona pięciu silników
  oct(g,cy,[(5.6,2.2,2.2,.9),(6.6,3.0,3.0,1.2),(9.0,3.0,3.0,1.2),(9.8,2.1,2.1,.9)],lambda k,i:DARK if k!=1 else STEEL if i>4 else PR if i in(1,3) else PN)
  nacelle(g,(0,cy,10.4),1.7,4.2,PRU,PR,PN,intake=False,n=12);a=len(g.f);e=len(g.e);nacelle(g,(3.0,cy+1.7,9.2),1.25,5.6,PN,PR,PB,n=10);around(g,a,e,(119,180,299),cy)
  for x,y,z,s in((0,cy+4.4,-1.0,1),(0,cy+3.2,7.8,1.1),(-3.6,cy+2.2,-1.0,.9),(3.6,cy+2.2,-1.0,.9),(-3.7,cy+1.9,5.1,.9),(3.7,cy+1.9,5.1,.9)): g.box((x,y-.25,z),(1.5*s,.7,1.5*s),DARK,.08);podstawa(g,(x,y,z),.95*s)
  mast(g,1.4,cy+3,7,3.2);g.box((2.1,cy+5.5,7),(1.4,.8,.07),PR,.02);lata(g,(2.92,cy+.4,-9.6),(.2,1.1,1.6),PB)
  q=G();legs(q,((1.6,-9.4),(-1.6,-9.4),(2.6,7.6),(-2.6,7.6)),-.6);return g,q
def kornik(): # piracki górnik, mały: stożkowy świder zamiast dzioba, okrągły pancerny grzbiet i kabina za kratą
  g=Ship();cy=.45
  # świder: coraz węższe pierścienie z zębami po spirali
  R=[(1.75,-3.7),(1.55,-4.4),(1.25,-5.1),(.92,-5.8),(.58,-6.5)]
  for i,(r,z) in enumerate(R): g.cyl((0,cy,z),r*.8,r,.72,(STEEL,DARK)[i%2],14,'z')
  kiel(g,(0,cy,-6.8),(0,0,-1.3),.42,(214,216,224))
  for i in range(34): t=i*.62;u=i/33;r=1.8-1.3*u;z=-3.6-3.1*u;g.box((math.cos(t)*r,cy+math.sin(t)*r,z),(.42,.26,.34),YEL if i%4==0 else (214,216,224),.04,rot=M.Rotation(t,4,'Z'))
  g.cyl((0,cy,-3.1),2.05,1.95,.6,PR,14,'z');g.cyl((0,cy,-2.75),1.7,1.7,.4,BLACK,14,'z')
  g.loft([O8(-2.6,1.7,1.35,.6,0,cy),O8(-2.0,2.15,1.65,.8,0,cy),O8(2.8,2.25,1.75,.85,0,cy),O8(3.6,1.6,1.3,.6,0,cy)],lambda k,i:DARK if k!=1 else STEEL if i>4 else PR if i in(1,3) else PO)
  # pancerz grzbietu w trzech płytach
  for z,w,c in((.2,2.0,PO),(1.55,2.05,PH),(2.8,1.9,PO)): g.loft([O8(z-.62,w*.96,.34,.3,0,cy+1.75),O8(z+.62,w,.46,.36,0,cy+1.85)],lambda k,i,c=c:DARK if i>4 else c)
  canopy(g,[(-2.4,.85,cy+1.5,cy+1.7),(-1.7,1.1,cy+1.6,cy+2.6),(-.9,1.1,cy+1.65,cy+2.75),(-.35,.9,cy+1.65,cy+2.4)],c1=(232,120,72),c2=(120,44,36))
  a=len(g.f)
  for z in(-1.4,.5,2.3): bar(g,(2.1,cy-.2,z),(3.1,cy-.5,z-.3),.2,STEEL);bar(g,(3.1,cy-.5,z-.3),(3.0,cy-1.9,z-.9),.16,PH);kiel(g,(3.0,cy-1.8,z-.9),(-.1,-.7,-.5),.16,STEEL)
  g.cyl((2.35,cy+.9,1.4),.6,.6,2.8,PH,10,'z');g.cyl((2.35,cy+.9,-.05),.42,.6,.3,PR,10,'z');lamp(g,(1.75,cy+1.55,-2.3),(255,214,140),.3);g.mirror(a)
  lata(g,(2.3,cy-.4,-1.0),(.16,.9,1.0),PB);nacelle(g,(-.55,cy+.35,4.6),1.3,3.6,PO,PR,PH,intake=False,n=10);nacelle(g,(1.35,cy-.2,4.2),.8,3.0,PH,PB,PO,intake=False,n=8)
  podstawa(g,(-1.45,cy+2.3,.9),.55);podstawa(g,(1.45,cy+2.3,.9),.55);podstawa(g,(0,cy+2.3,2.8),.6);mast(g,.8,cy+2.3,2.9,1.5)
  q=G();legs(q,((0,-2),(1.5,2.6),(-1.5,2.6)),-1.0);return g,q
def borsuk(): # piracki górnik, średni: dwie wielkie tarcze tnące na ramionach, krępy kadłub i klatka z urobkiem
  g=Ship();cy=.6
  oct(g,cy,[(-5.4,1.5,1.0,.5),(-4.4,2.3,1.6,.75),(-.6,2.5,1.8,.8),(0,2.0,1.4,.65)],lambda k,i:PR if k==0 else DARK if k==2 else STEEL if i>4 else PB if i==2 else PO)
  canopy(g,[(-4.6,1.1,cy+1.2,cy+1.4),(-3.7,1.4,cy+1.55,cy+2.6),(-2.2,1.4,cy+1.75,cy+2.85),(-1.0,1.1,cy+1.75,cy+2.4)],c1=(232,120,72),c2=(120,44,36))
  for x in(-.85,.85): lamp(g,(x,cy+.2,-5.5),PG,.36)
  for x in(-.9,-.3,.3,.9): kiel(g,(x,cy-.7,-5.2),(x*.1,-.35,-1.2),.18)
  # klatka z urobkiem
  g.box((0,cy-.9,3.4),(4.4,.9,6.6),PH,.14);g.box((0,cy+.4,3.3),(3.7,2.0,5.6),BLACK,.1)
  for i in range(22): r=random.uniform(.7,1.3);g.box((random.uniform(-1.4,1.4),cy+1.45+random.uniform(-.2,.4),3.3+random.uniform(-2.3,2.3)),(r,r*.8,r),((140,96,78),(232,150,78),(120,170,190),(140,96,78))[i%4],.12,rot=M.Rotation(i,4,'Y'))
  for z in(.5,2.4,4.3,6.2):
    for s in(1,-1): bar(g,(s*2.05,cy-.6,z),(s*2.15,cy+1.9,z),.15,PR);bar(g,(s*2.15,cy+1.9,z),(0,cy+2.5,z),.15,PR)
  for s in(1,-1): bar(g,(s*2.15,cy+1.9,.4),(s*2.15,cy+1.9,6.3),.15,PB);bar(g,(s*2.1,cy+.6,.4),(s*2.1,cy+.6,6.3),.12,STEEL)
  bar(g,(0,cy+2.5,.4),(0,cy+2.5,6.3),.17,PB)
  a=len(g.f);e=len(g.e)
  # ramię i tarcza
  g.cyl((3.0,cy+.2,-1.6),.95,.95,1.3,PH,12,'x');bar(g,(3.7,cy+.2,-1.6),(3.9,cy-.1,-6.4),.42,PO,8);bar(g,(3.6,cy+1.0,-2),(3.8,cy+.6,-5.4),.15,STEEL)
  g.cyl((4.35,cy-.1,-6.9),2.05,2.05,.3,STEEL,20,'x');g.cyl((4.35,cy-.1,-6.9),1.25,1.25,.5,PR,14,'x');g.cyl((4.35,cy-.1,-6.9),.5,.5,.8,DARK,10,'x');zeby(g,(4.35,cy-.1,-6.9),2.1,.34,16,s=.42)
  g.loft([O8(-6.9,.35,.2,.1,4.35,cy+2.35),O8(-5.2,.45,.24,.1,4.35,cy+2.05)],lambda k,i:PR);bar(g,(4.0,cy+.3,-5.2),(4.35,cy+2.0,-5.6),.14,STEEL)
  sponson(g,3.3,cy+.2,1.9,.95,1.15,5.6,.4,PO,PR);nacelle(g,(3.3,cy+.4,6.2),1.15,4.6,PO,PR,PH,n=10);podstawa(g,(3.3,cy+1.42,.6),.8);lamp(g,(4.2,cy+1.2,-.4),(255,214,140),.3);g.mirror(a)
  for x,y,zz,s in list(g.e[e:]): g.flame(-x,y,zz,s)
  lata(g,(-4.3,cy+.3,2.6),(.16,1.3,1.6),PB);lata(g,(4.3,cy+.1,3.2),(.16,1.2,1.3),PH)
  oct(g,cy,[(6.6,1.8,1.4,.6),(7.6,1.5,1.2,.5)],lambda k,i:DARK);exhaust(g,(0,cy+.1,8.0),1.15,1.6,12)
  g.box((0,cy+2.55,5.4),(1.8,.3,1.7),DARK,.08);podstawa(g,(0,cy+2.7,5.4),.8);g.box((0,cy+2.2,-.3),(1.6,.6,1.4),DARK,.08);podstawa(g,(0,cy+2.5,-.3),.8)
  mast(g,1.3,cy+1.8,-.5,2.2);g.box((1.85,cy+3.6,-.5),(1.0,.6,.06),PR,.02)
  q=G();legs(q,((0,-3.2),(2.4,5),(-2.4,5)),-1.0);return g,q
def dzik(): # piracki górnik, największy: kwadratowa paszcza kruszarki z walcami i kłami, żar pieca w gardle, trzy silosy na grzbiecie
  g=Ship();cy=2.0
  # rama paszczy
  for y,h in((cy+3.0,1.2),(cy-2.6,1.2)): g.loft([O8(-14.2,3.6,h*.42,.3,0,y),O8(-13.0,4.4,h*.6,.4,0,y),O8(-7.4,4.4,h*.7,.45,0,y)],lambda k,i:PR if k==0 else STEEL if i>4 else PO)
  for s in(1,-1):
    g.loft([O8(-13.6,.5,2.4,.3,s*3.9,cy+.2),O8(-12.4,.75,3.0,.4,s*3.9,cy+.2),O8(-7.4,.85,3.2,.4,s*3.9,cy+.2)],lambda k,i:PR if k==0 else PO)
    for z in(-11.6,-9.6): g.box((s*4.75,cy+.2,z),(.3,5.2,.6),PH,.06)
    kiel(g,(s*4.2,cy-2.4,-13.2),(s*.5,1.0,-3.4),.62);kiel(g,(s*4.0,cy-1.4,-13.6),(s*.3,1.5,-2.0),.4)
    g.box((s*2.3,cy+3.3,-14.0),(1.5,.5,.5),PG,.05,.95,rot=M.Rotation(s*.25,4,'Z'))
  g.box((0,cy+.2,-7.6),(7,5,.6),DARK,.05);g.box((0,cy+.2,-8.0),(4.6,3,.3),(255,120,50),.05,.95)
  for y,c in((cy+1.75,PH),(cy-1.35,PH)): # walce kruszące
    g.cyl((0,y,-11.4),.95,.95,6.4,c,12,'x')
    for j in range(6): zeby(g,(-2.7+j*1.08,y,-11.4),1.1,.4,8,s=.44)
  # kadłub, piec i silosy
  oct(g,cy,[(-7.6,3.6,3.2,1.2),(-6.8,4.1,3.6,1.4),(-3.6,4.1,3.6,1.4),(-3.0,3.0,2.8,1)],lambda k,i:DARK if k!=1 else STEEL if i>4 else PR if i in(1,3) else PO)
  canopy(g,[(-7.4,1.6,cy+3.6,cy+3.9),(-6.3,2.1,cy+3.7,cy+5.3),(-4.8,2.1,cy+3.7,cy+5.5),(-3.7,1.6,cy+3.6,cy+4.7)],c1=(232,120,72),c2=(120,44,36))
  oct(g,cy-.6,[(-3.2,2.6,2.2,.8),(8.6,2.6,2.2,.8)],lambda k,i:PH if i in(0,4) else DARK)
  for z,c,t in((-.7,PO,(232,150,78)),(3.4,PRU,(120,170,190)),(7.4,PO,(140,96,78))):
    g.cyl((0,cy+1.6,z),1.85,1.85,6.6,c,14,'x')
    for x in(-3.35,-1.2,1.2,3.35): g.cyl((x,cy+1.6,z),2.0,2.0,.36,PR if abs(x)>3 else STEEL,14,'x')
    for s in(1,-1): g.cyl((s*3.6,cy+1.6,z),1.3,1.5,.3,DARK,14,'x');g.cyl((s*3.78,cy+1.6,z),.8,.8,.14,t,10,'x',.35)
    g.box((0,cy+3.45,z),(2.2,.4,1.5),DARK,.08);g.box((0,cy+3.68,z),(1.6,.16,1.0),t,.05)
  a=len(g.f);e=len(g.e);sponson(g,4.0,cy-1.5,2.0,1.1,1.25,9.6,.45,PO,PR);bar(g,(4.0,cy-.3,-1.6),(3.3,cy+1.2,-3.4),.3,PB);bar(g,(4.0,cy-1.2,-3),(4.2,cy-1,-7),.4,STEEL)
  nacelle(g,(3.6,cy-.9,10.6),1.7,6.0,PO,PR,PH,n=12);g.box((2.4,cy-.6,9.4),(1.8,2.2,2.6),STEEL,.14);lamp(g,(4.6,cy+3.7,-8),PG,.36);g.mirror(a)
  for x,y,zz,s in list(g.e[e:]): g.flame(-x,y,zz,s)
  oct(g,cy+.6,[(8.6,2.4,2.4,.9),(9.4,2.8,2.8,1),(11.2,2.8,2.8,1),(12,2,2,.8)],lambda k,i:DARK if k!=1 else PR if i in(1,3) else PO);nacelle(g,(0,cy+.8,12.4),1.9,4.4,PH,PR,PO,intake=False,n=12)
  lata(g,(-5.15,cy-1.4,3),(.16,1.6,1.9),PB);lata(g,(5.15,cy-1.6,.6),(.16,1.4,1.6),PH);lata(g,(-2.2,cy+3.72,-10),(1.7,.14,1.9),PB)
  for x,z in((-3.3,-9.6),(3.3,-9.6)): podstawa(g,(x,cy+3.85,z),1.15)
  for x in(-2.4,2.4): g.box((x,cy+3.45,1.35),(1.6,.6,1.7),DARK,.08);podstawa(g,(x,cy+3.75,1.35),1.05);g.box((x,cy+3.45,5.4),(1.6,.6,1.7),DARK,.08);podstawa(g,(x,cy+3.75,5.4),1.05)
  mast(g,1.4,cy+3.3,10.2,3.6);g.box((2.2,cy+6,10.2),(1.6,.9,.07),PR,.02);mast(g,-1.4,cy+3.3,10.2,2.2,(255,160,60))
  q=G();legs(q,((2.6,-10),(-2.6,-10),(3.2,7),(-3.2,7)),-.6);return g,q
def w_gornik(): # krótki, gruby laser górniczy z reflektorem
  g=G();podstawka(g);g.box((0,.16,-.4),(1.3,1.1,1.5),YEL,.16);g.box((0,.76,-.4),(.9,.14,1.1),DARK,.02)
  g.cyl((0,.16,-1.5),.5,.42,1,STEEL,10,'z');g.cyl((0,.16,-2.2),.72,.44,.5,K2,12,'z');g.cyl((0,.16,-2.5),.8,.72,.2,(214,216,224),12,'z');g.cyl((0,.16,-2.56),.6,.6,.1,(255,170,70),12,'z',1)
  for x in(-.72,.72): g.cyl((x,.1,-.6),.18,.18,1.4,K2,8,'z')
  return g,None
def w_gornik2(): # dłuższy laser górniczy z cewkami i większym reflektorem
  g=G();podstawka(g);g.box((0,.2,-.4),(1.5,1.25,1.8),OR2,.18);g.box((0,.9,-.4),(1.0,.16,1.3),DARK,.02);g.cyl((0,.2,-1.9),.54,.46,1.4,STEEL,10,'z')
  for z in(-1.45,-1.95): g.cyl((0,.2,z),.72,.72,.2,YEL,12,'z')
  g.cyl((0,.2,-2.75),.95,.5,.6,K2,12,'z');g.cyl((0,.2,-3.1),1.04,.95,.2,(214,216,224),12,'z');g.cyl((0,.2,-3.17),.8,.8,.1,(255,190,80),12,'z',1)
  for x in(-.86,.86): g.cyl((x,.12,-.6),.22,.22,1.8,K2,8,'z')
  return g,None
def w_gornik3(): # przemysłowy: dwa reflektory, radiatory i wspólny zasilacz
  g=G();podstawka(g);g.box((0,.3,-.4),(2.1,1.35,2.1),(178,62,44),.2)
  for i in range(5): g.box((0,1.06,-1.1+i*.36),(1.7,.28,.14),STEEL)
  for x in(-.72,.72):
    g.cyl((x,.3,-2.1),.44,.38,1.6,STEEL,10,'z');g.cyl((x,.3,-1.7),.6,.6,.26,YEL,12,'z');g.cyl((x,.3,-3.0),.7,.42,.5,K2,12,'z');g.cyl((x,.3,-3.3),.76,.7,.16,(214,216,224),12,'z');g.cyl((x,.3,-3.36),.58,.58,.1,(255,214,110),12,'z',1)
  for x in(-1.1,1.1): g.box((x,.3,-.4),(.12,.6,1.4),(255,190,80),.02,.6)
  return g,None
K2=(60,60,72)
def _skala(base,vein,gl,seed,ice=0): # planetoida o promieniu ok. 1
  g=G();random.seed(seed);from mathutils import noise as N;bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1);o=V((seed*3.1,seed*1.7,0));cr=[(V([random.gauss(0,1) for _ in range(3)]).normalized(),random.uniform(.22,.5)) for _ in range(9)]
  for v in bm.verts:
    d=v.co.normalized();h=1+.34*N.noise(d*1.3+o)+.14*N.noise(d*3.1+o)
    for c,r in cr:
      q=(d-c).length/r
      if q<1.25: h+=(-.16*(1-q*q) if q<1 else .035)*r*2
    v.co=d*h
  bm.normal_update()
  for f in bm.faces:
    c=f.calc_center_median();n=N.noise(c*2.4+o);m=N.noise(c*4.7-o);k=.8+.4*n+(.1 if len(f.verts) else 0);w=m>.34
    g.f.append(([v.co.copy() for v in f.verts],vein if w else tuple(max(0,min(255,x*k)) for x in base),gl if w else 0))
  return g,None
def skala(): return _skala((146,120,100),(224,140,74),.12,2)
def skala_m(): return _skala((116,112,120),(232,206,120),.3,5)
def skala_l(): return _skala((176,204,222),(120,236,226),.3,8)
def bryla(): # urobek wyrzucony z rozbitej skały
  g=G();random.seed(4)
  for c,r in(((0,0,0),1.5),((1.1,.4,.5),.9),((-.9,-.3,-.6),1.0)):
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=1,radius=r)
    for v in bm.verts: v.co*=1+random.uniform(-.25,.25)
    g.bm(bm,M.Translation(c),(150,112,86) if r>1.2 else (232,150,78))
  return g,None
def wiertlo(): # wysięgnik z wiertnicą przy burcie: ramię w +x, kolumna sięga gruntu (y=-3)
  g=G();g.box((.9,0,0),(2.4,.5,.7),YEL,.08);g.cyl((2.2,.4,0),.62,.62,1.5,DARK,10);g.cyl((2.2,1.35,0),.42,.5,.5,YEL,10)
  for z in(-.45,.45): bar(g,(.2,-.7,z),(1.8,-.1,z),.09,STEEL)
  return g,None
def swider():
  g=G();g.cyl((0,-1.4,0),.2,.2,3.2,STEEL,8)
  for i in range(9): g.box((0,-.3-i*.3,0),(1.0,.12,.34),(214,216,224) if i%2 else YEL,.02,rot=M.Rotation(i*.7,4,'Y'))
  g.cyl((0,-3.1,0),.42,.06,.5,DARK,8);return g,None
def zloze(): # oznakowane złoże: maszt z lampą, tyczki, odwierty i hałdy; statek siada pośrodku
  g=G();random.seed(9)
  for sx in(-1,1):
    for sz in(-1,1): # maszty w rogach
      x,z=sx*34,sz*40;g.box((x,.5,z),(3,1,3),DARK,.15);g.cyl((x,5,z),.22,.34,9,YEL if sx*sz>0 else STEEL,8);lamp(g,(x,9.8,z),(255,170,60),1.0);g.box((x,7.6,z),(1.8,.9,.16),RED if sx*sz>0 else WHITE)
  for i in range(28):
    a=i*math.tau/28;g.box((math.cos(a)*30,.1,math.sin(a)*30),(2.6,.22,.7),YEL if i%2 else WHITE,.02,rot=M.Rotation(-a+math.pi/2,4,'Y'))
  for x,z,r in((56,-20,7),(64,14,5),(-58,24,8),(-50,-34,5),(20,64,6)): # hałdy
    g.cyl((x,r*.28,z),r,r*.18,r*.6,(134,104,84),11,jit=.12)
    for q in range(7): g.box((x+random.uniform(-r,r)*.8,r*.2,z+random.uniform(-r,r)*.8),(1.4,1.1,1.4),(150,116,90) if q%3 else (232,150,78),.2,rot=M.Rotation(q,4,'Y'))
  for x,z in((44,-46),(-40,52)): # stare odwierty
    g.cyl((x,.3,z),2.6,2.4,.6,DARK,12);g.cyl((x,.62,z),1.6,1.6,.06,BLACK,12);g.box((x+3.4,1.2,z),(1.4,2.4,1.4),STEEL,.1);lamp(g,(x+3.4,2.7,z),(120,255,200),.5)
  g.box((-62,1.8,-6),(7,3.6,4.4),(188,92,52),.25);g.box((-62,3.8,-6),(5.4,.5,3.4),STEEL,.05);g.box((-62,1.9,-3.7),(1.6,2.4,.2),DARK);g.box((-60.2,2.3,-3.75),(1,.9,.16),WIN,0,.8);mast(g,-64.4,3.6,-7,5)
  return g,None
# warstwy lakieru: kadłub, akcent, dodatki. Pierwszy kolor listy to kolor fabryczny; te same wartości trafiają do gry
PAINT={'osa':([(232,178,48)],[(58,54,66)],[STEEL]),'krogulec':([HULL],[RED],[AQUA,MID]),'jaskolka':([WHITE,HULL],[RED],[(86,148,186)]),'szerszen':([LIME],[PINK,OR2],[AQUA]),'wol':([SAND,(140,112,78)],[(200,84,48),OR2],[TEAL]),'tabor':([(178,182,176)],[YEL],[(88,116,126)]),'gzik':([(236,146,52)],[(62,66,82)],[(92,150,168)]),'wedrowiec':([(226,224,214)],[(238,176,60),OR2],[(70,92,150)]),'bizon':([(150,64,58)],[(206,196,172)],[(66,132,132),YEL]),'kret':([(228,164,44)],[(188,92,52),OR2],[(60,60,72)]),'szczur':([PH],[PR],[PRU,PB]),'hiena':([PH],[PR],[PRU,PB]),'warg':([PH],[PR],[PRU,PB]),**{k:([PN],[PR],[PRU,PB]) for k in('sroka','kuna','szakal')},**{k:([PO],[PR],[PH,PB]) for k in('kornik','borsuk','dzik')},'nornik':([(86,150,122)],[(232,178,64),OR2],[(58,62,72)]),'rosomak':([(104,96,156)],[(226,120,44),OR2],[(168,172,184)]),'walen':([(70,104,124)],[(226,140,44),OR2],[(214,204,180)]),
 'fregata':([(140,150,168)],[RED],[NAVY,STEEL]),'krazownik':([(164,160,156)],[(150,52,44)],[(92,92,108),STEEL])}
ALL=(('osa',osa,6),('krogulec',krogulec,8),('jaskolka',jaskolka,8),('szerszen',szerszen,8),('wol',wol,9),('tabor',tabor,14),('gzik',gzik,6),('wedrowiec',wedrowiec,9),('bizon',bizon,11),('kret',kret,7),('walen',walen,11),('nornik',nornik,6),('rosomak',rosomak,8),('szczur',szczur,6),('hiena',hiena,8),('warg',warg,10),('sroka',sroka,7),('kuna',kuna,9),('szakal',szakal,11),('kornik',kornik,6),('borsuk',borsuk,8),('dzik',dzik,12),('w_gornik',w_gornik,2),('w_gornik2',w_gornik2,2),('w_gornik3',w_gornik3,2),('skala',skala,.5),('skala_m',skala_m,.5),('skala_l',skala_l,.5),('bryla',bryla,1),('wiertlo',wiertlo,1),('swider',swider,1),('zloze',zloze,6),('fregata',fregata,20),('krazownik',krazownik,55),('kontener',kontener,3),('rakieta',rakieta,1),('w_laser',w_laser,2),('w_laser2',w_laser2,2),('w_laser3',w_laser3,2),('w_plazma',w_plazma,2),('w_dzialko',w_dzialko,2),('w_rakiety',w_rakiety,2),('w_jon',w_jon,2),('odlamek',odlamek,1))
def one(a):
  n,f,ao=a;random.seed(21);g,q=f();o={n:g.out(ao,24,paint=PAINT.get(n,()))}
  if n in PAINT: o[n]['e']=g.e;o[n]['p']=[l[0] for l in PAINT[n]]
  if q: o[n+'_g']=q.out(3,16)
  return o
if __name__=='__main__':
  from concurrent.futures import ProcessPoolExecutor
  # bez argumentów wszystkie modele, z nazwami tylko podane (reszta zostaje z poprzedniego pliku)
  here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));N=sys.argv[1:];o=json.load(open(here+'/data/ships.json')) if N else {}
  with ProcessPoolExecutor(4) as ex:
    for r in ex.map(one,[a for a in ALL if not N or a[0] in N]): o.update(r)
  json.dump(o,open(here+'/data/ships.json','w'));print(os.path.getsize(here+'/data/ships.json')//1024,'KB')
