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
def podstawa(g,p,r): # puste gniazdo broni na grzbiecie
  x,y,z=p;g.cyl((x,y+r*.1,z),r*1.2,r*1.15,r*.34,DARK,12);g.cyl((x,y+r*.32,z),r,r*.95,r*.2,STEEL,12)
def cannon(g,p,r,l,n=2,col=DARK,gap=.5):
  x,y,z=p
  for i in range(n):
    Y=y+(i-(n-1)/2)*gap;g.cyl((x,Y,z-l/2),r,r*.9,l,col,8,'z');g.cyl((x,Y,z-l*.25),r*1.5,r*1.5,l*.18,STEEL,8,'z');g.cyl((x,Y,z-l*.96),r*1.45,r*1.3,l*.12,BLACK,8,'z')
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
def skrzynia(g,c,d,col): # kontener z żebrami na wszystkich ścianach
  x,y,z=c;w,h,l=d;g.box(c,d,col,.1)
  for i in range(5): g.box((x,y,z-l*.4+i*l*.2),(w+.14,h+.14,l*.06),sh(col,.78))
  for s in(1,-1): g.box((x,y,z+s*l*.485),(w+.2,h+.2,l*.035),sh(col,.62))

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
PH=(84,76,92);PR=(176,42,44);PB=(206,192,160);PRU=(150,86,52);PG=(255,74,44) # barwy piratów: ciemny kadłub, krwista czerwień, kość, rdza i czerwony żar
PN=(64,70,98);PO=(156,98,58) # przemytnicy: nocny granat; piraccy górnicy: ruda i rdza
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
PAINT={'krogulec':([HULL],[RED],[AQUA,MID])}
ALL=(('osa',None,6),('krogulec',krogulec,8),('jaskolka',None,8),('szerszen',None,8),('wol',None,9),('tabor',None,14),('gzik',None,6),('wedrowiec',None,9),('bizon',None,11),('kret',None,7),('walen',None,11),('nornik',None,6),('rosomak',None,8),('szczur',None,6),('hiena',None,8),('warg',None,10),('sroka',None,7),('kuna',None,9),('szakal',None,11),('kornik',None,6),('borsuk',None,8),('dzik',None,12),('w_gornik',w_gornik,2),('w_gornik2',w_gornik2,2),('w_gornik3',w_gornik3,2),('skala',skala,.5),('skala_m',skala_m,.5),('skala_l',skala_l,.5),('bryla',bryla,1),('wiertlo',wiertlo,1),('swider',swider,1),('zloze',zloze,6),('fregata',None,20),('krazownik',None,55),('kontener',kontener,3),('rakieta',rakieta,1),('w_laser',w_laser,2),('w_laser2',w_laser2,2),('w_laser3',w_laser3,2),('w_plazma',w_plazma,2),('w_dzialko',w_dzialko,2),('w_rakiety',w_rakiety,2),('w_jon',w_jon,2),('odlamek',odlamek,1))
def one(a):
  # None: statek z płyt z flota.py; Krogulec (wzór wybrany przez użytkownika) zostaje tutaj
  n,f,ao=a;import flota;P=flota.paint(n) if f is None else PAINT.get(n,());random.seed(21);g,q=(f or flota.NEW[n])();o={n:g.out(ao,24,paint=P)}
  if P: o[n]['e']=[[round(v,2) for v in e] for e in g.e];o[n]['p']=[l[0] for l in P]
  if q: o[n+'_g']=q.out(3,16)
  return o
if __name__=='__main__':
  from concurrent.futures import ProcessPoolExecutor
  # bez argumentów wszystkie modele, z nazwami tylko podane (reszta zostaje z poprzedniego pliku)
  here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));N=sys.argv[1:];o=json.load(open(here+'/data/ships.json')) if N else {}
  with ProcessPoolExecutor(4) as ex:
    for r in ex.map(one,[a for a in ALL if not N or a[0] in N]): o.update(r)
  json.dump(o,open(here+'/data/ships.json','w'));print(os.path.getsize(here+'/data/ships.json')//1024,'KB')
