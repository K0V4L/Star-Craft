# Statki gry zbudowane z płyt (zestaw w elite.py). Każda funkcja: kadłub, podwozie; ustawia też gniazda broni SL i miejsce pilota CAM.
# Zasady: bez skrzydeł i stateczników (życzenie użytkownika: nie samolot), bez nadbudówek i pokładów (nie okręt morski).
from elite import *
import elite
CAM={}
C_={ # kadłub, akcent, dodatek
 'gzik':((214,206,190),(226,120,40),(74,84,104)),'jaskolka':((224,226,226),(186,62,40),(78,96,124)),'wol':((184,170,140),(196,92,44),(86,84,88)),
 'bizon':((158,66,56),(214,204,180),(76,78,92)),'tabor':((150,158,164),(226,176,56),(70,86,104)),'wedrowiec':((226,222,210),(52,120,160),(82,84,98)),
 'osa':((230,172,44),(58,56,68),(150,148,152)),'rosomak':((118,124,140),(224,112,40),(66,70,88)),'szerszen':((104,124,92),(222,132,44),(62,70,70)),
 'nornik':((92,140,118),(232,178,64),(66,68,80)),'kret':((222,158,46),(72,70,82),(170,92,52)),'walen':((78,108,128),(226,140,44),(190,186,172)),
 'szczur':((92,84,98),(176,42,44),(150,86,52)),'hiena':((84,78,94),(188,48,44),(58,54,68)),'warg':((92,86,108),(176,42,44),(206,192,160)),
 'sroka':((66,74,104),(206,192,160),(176,42,44)),'kuna':((64,76,100),(200,96,44),(108,112,128)),'szakal':((72,76,106),(176,42,44),(120,122,140)),
 'kornik':((152,98,60),(206,192,160),(78,70,80)),'borsuk':((140,92,62),(176,42,44),(84,78,92)),'dzik':((134,88,62),(200,60,44),(74,68,80))}
def start(k,gap=.05,up=.07,seg=1.15): elite.KR.update(gap=gap,up=up,seg=seg);m,a,d=C_[k];return Ship(),m,a,d
def swiatla(g,x,y,z,s=.22): # reflektory dziobowe i światła pozycyjne
  for q in(x,-x): lamp(g,(q,y,z),(255,244,200),s)
def poz(g,x,y,z,s=.2): lamp(g,(x,y,z),(120,255,200),s);lamp(g,(-x,y,z),(255,70,50),s)
def nogi(pts,top): q=G();legs(q,pts,top);return q

def osa(): # mały myśliwiec: płaski klin, dwa masywne wysięgniki z bronią wysunięte przed dziób
  g,m,a,d=start('osa',.03,.05)
  body(g,[H5(-5.6,.5,.2,.2,.1,.5,.6),H5(-4.9,.95,.42,.35,.12),H5(-2.4,1.7,.85,.6,.15,.45),H5(.4,2.2,1.05,.75,.2,.5),H5(.55,2.05,.95,.68,.2,.5),H5(.8,2.05,.95,.68,.2,.5),H5(.95,2.3,1.15,.8,.2,.55),H5(3.6,2.3,1.15,.8,.2,.55),H5(4.6,1.9,.85,.6,.2,.55)],lambda k,i,z,j:DARK if k in(3,4,5) else a if k==0 or i==2 else STEEL if i==4 else a if k==7 else m,seg=1.4)
  szyba(g,-4.2,-.9,.72,.5,1.0,.62)
  p=len(g.f)
  blok(g,3.05,.05,-4.6,4.4,.62,.72,.28,m,nose=(1.5,.4,-.12),tail=(.6,.75,0),acc=a,step=-.6,seg=1.3,skew=-.12)
  blok(g,2.3,.12,-.2,3.6,.8,.42,.16,a,nose=(.9,.5,0),seg=1.2)
  g.box((3.05,.62,2.2),(.62,.3,2.2),d,.1);cannon(g,(3.05,.0,-4.4),.13,1.2,1);lustro(g,p)
  p=len(g.f);e=len(g.e);silnik(g,1.05,.3,2.4,5.2,.95,.8,.3,d,a,1);dysza(g,3.05,.05,4.4,.42);lustro(g,p,e)
  poz(g,3.7,.3,2.9,.18);swiatla(g,.4,.08,-5.62,.14)
  elite.gniazda(g,'osa',[(-3.05,-1.9,.85),(3.05,-1.9,.85)]);CAM['osa']=[0,1.45,-2.6];return g,nogi(((0,-2.6),(2.3,2.4),(-2.3,2.4)),-.5)
def rosomak(): # szturmowy: szeroki grot z grubymi barkami pancerza, kabina głęboko między nimi
  g,m,a,d=start('rosomak',.04,.06)
  body(g,[H5(-9.4,1.1,.25,.35,.0,.6),H5(-8.6,1.9,.65,.6,.05,.6),H5(-5,2.9,1.25,.95,.15,.5),H5(-4.8,2.75,1.15,.88,.15,.5),H5(-4.5,2.75,1.15,.88,.15,.5),H5(-4.3,3.1,1.4,1.0,.15,.5),H5(1,3.6,1.75,1.15,.25,.5),H5(5.6,3.5,1.75,1.1,.3,.5),H5(6.6,2.9,1.3,.85,.3,.5)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or(i==2 and k<6) else d if i>2 or k==7 else m,seg=1.8)
  szyba(g,-7.4,-2.6,1.05,.85,1.5,.85)
  body(g,[H5(-2.3,1.25,.5,.2,1.6,.6),H5(-1.4,1.7,1.15,.2,1.6,.6),H5(4.4,1.7,1.2,.2,1.7,.6),H5(5.8,1.2,.6,.2,1.7,.6)],mal(d,a,band=((-9,-1.4),)),seg=1.6,seed=4)
  p=len(g.f)
  blok(g,4.5,.55,-6.2,4.6,1.25,1.15,.5,m,nose=(2.6,.38,-.35),tail=(1.1,.8,0),acc=a,step=-1.5,skew=-.5,seg=1.7)
  tube(g,[O8(-3.2,.7,.3,.14,4.5,1.75),O8(-2.5,.95,.42,.18,4.5,1.8),O8(2.6,.95,.42,.18,4.5,1.8),O8(3.4,.6,.25,.1,4.5,1.7)],lambda k,i,z,j:a if k==0 else d,seg=1.5)
  blok(g,3.3,-1.0,-3.6,2.8,.75,.5,.2,d,nose=(1.2,.5,.1),seg=1.5)
  cannon(g,(5.1,.45,-5.2),.17,2,2,gap=.55);g.box((5.8,.55,.9),(.12,.9,2.4),a,.04);lustro(g,p)
  p=len(g.f);e=len(g.e);silnik(g,2.15,.85,4,9,1.7,1.15,.45,m,a,2);silnik(g,4.7,.55,4.2,7.6,.95,.85,.35,d,a,1);lustro(g,p,e)
  okna(g,3.03,.32,-7.6,-6,0) if 0 else None;poz(g,5.75,1.1,3.4);swiatla(g,.9,.05,-9.45,.2);mast(g,.9,2.7,4.6,1)
  elite.gniazda(g,'rosomak',[(-4.5,-.4,.95),(0,1.2,1.05),(4.5,-.4,.95)]);CAM['rosomak']=[0,2.1,-5.2];return g,nogi(((0,-6.4),(3,3.4),(-3,3.4)),-.8)
def szerszen(): # ciężki myśliwiec: rozdwojony dziób, szeroki romb kadłuba, cztery silniki w dwóch osłonach
  g,m,a,d=start('szerszen')
  body(g,[H5(-11,1.5,.4,.4,.2,.55),H5(-9.8,2.2,.95,.75,.2,.55),H5(-6.6,3,1.6,1.1,.25,.5),H5(-6.4,2.85,1.5,1.02,.25,.5),H5(-6.1,2.85,1.5,1.02,.25,.5),H5(-5.9,3.2,1.75,1.2,.25,.5),H5(-1,4.4,2.15,1.45,.3,.5),H5(4.6,4.6,2.25,1.45,.35,.5),H5(7,3.9,1.8,1.1,.35,.5)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or(i==2) else d if i>2 or k==7 else m,seg=2)
  szyba(g,-9.2,-3.6,1.2,1.15,1.95,1.0)
  body(g,[H5(-3.2,1.5,.7,.2,2.0,.6),H5(-2.1,2.1,1.45,.2,2.0,.6),H5(1,2.2,1.55,.2,2.1,.6),H5(1.2,2,1.4,.2,2.1,.6),H5(1.5,2,1.4,.2,2.1,.6),H5(1.7,2.2,1.55,.2,2.1,.6),H5(5.4,2.1,1.45,.2,2.1,.6),H5(7,1.4,.7,.2,2.1,.6)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 else d if i>1 else m,seg=1.8,seed=4)
  p=len(g.f)
  blok(g,2.55,-.15,-14.6,-6.4,.85,.75,.3,m,nose=(2.4,.35,-.1),tail=(.4,.9,0),acc=a,step=-10.4,skew=-.3,seg=1.6)
  cannon(g,(2.35,-.15,-14.2),.18,1.6,2,gap=.5)
  blok(g,5.6,.3,-6.4,6.4,1.55,1.4,.6,m,nose=(3.2,.36,-.4),tail=(1.2,.8,0),acc=a,step=-.6,skew=-.7,seg=1.9)
  tube(g,[O8(-2.6,.9,.3,.14,5.6,1.8),O8(-1.8,1.15,.45,.2,5.6,1.85),O8(4.2,1.15,.45,.2,5.6,1.85),O8(5.2,.7,.25,.1,5.6,1.7)],lambda k,i,z,j:a if k==0 else d,seg=1.6)
  g.box((7.2,.3,1.4),(.12,1.1,3),a,.04);g.box((7.2,.3,-2.4),(.12,.8,1.6),d,.04);blok(g,3.6,-1.25,-4.6,3.6,1.1,.55,.22,d,nose=(1.5,.5,.1),seg=1.7);lustro(g,p)
  p=len(g.f);e=len(g.e);silnik(g,2.5,1.0,4.6,10.6,2.2,1.4,.55,m,a,2);silnik(g,5.7,.35,5.2,9.4,1.25,1.05,.45,d,a,1);lustro(g,p,e)
  poz(g,7.1,1.1,5);swiatla(g,1.1,.2,-11.05,.24);mast(g,1,3.5,5.4,1.4)
  elite.gniazda(g,'szerszen',[(-5.6,-1,1.1),(-1.25,.2,1.0),(0,3.6,1.1),(1.25,.2,1.0),(5.6,-1,1.1)]);CAM['szerszen']=[0,2.8,-6.6];return g,nogi(((0,-7.6),(3.4,4),(-3.4,4)),-1.1)
def gzik(): # prom towarowy: krótka, graniasta kabina z wielką szybą i jeden kontenerowy kadłub z zasuwanymi bokami
  g,m,a,d=start('gzik',.03,.05)
  body(g,[H5(-6.6,1.1,.4,.5,.1,.7),H5(-6,1.6,.85,.75,.1,.65),H5(-3.8,2,1.5,.95,.2,.6),H5(-3.1,2,1.55,.95,.2,.6),H5(-2.95,1.8,1.4,.85,.2,.6),H5(-2.6,1.8,1.4,.85,.2,.6)],lambda k,i,z,j:DARK if k>2 else a if k==0 or i==2 else d if i>2 else m,seg=1.3)
  szyba(g,-6,-3.3,1.0,.75,1.55,.75)
  o=lambda z,w,h,c:O8(z,w,h,c,0,.55)
  tube(g,[o(-2.6,1.9,1.5,.5),o(-2.4,2.2,1.75,.6),o(-.3,2.2,1.75,.6),o(-.2,2.05,1.6,.55),o(.2,2.05,1.6,.55),o(.3,2.2,1.75,.6),o(3.6,2.2,1.75,.6),o(4.4,1.7,1.3,.45)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i in(1,3) else STEEL if i==6 else d if i in(5,7) or k==6 else m,seg=1.5)
  p=len(g.f)
  for z in(-1.4,1.9): slab(g,[V((2.21,y,z+u)) for y,u in((1.5,-.8 if z<0 else -1.3),(-.45,-.8 if z<0 else -1.3),(-.45,.8 if z<0 else 1.3),(1.5,.8 if z<0 else 1.3))],V((1,0,0)),.1,.12,d);[g.box((2.36,.52,z-.5+i*.5),(.08,1.6,.14),GUN) for i in range(3)]
  e=len(g.e);silnik(g,2.75,.15,.6,5.4,.8,.8,.32,m,a,1,seg=1.3);g.box((2.2,-.2,2.6),(.9,.7,2),GUN,.1);lustro(g,p,e)
  g.box((0,.6,4.42),(2.2,1.7,.12),d,.05);g.box((0,.6,4.5),(1.7,1.3,.1),GUN,.04);hazard(g,0,2.32,3.2,1.6,.3,5);lamp(g,(0,1.75,4.5),(255,70,50),.18)
  poz(g,1.75,1.2,-3.5,.16);swiatla(g,.75,-.05,-6.66,.2);hatch(g,0,2.34,-1.4,1.3,1.2,d);mast(g,1.2,2.2,3.2,.9)
  elite.gniazda(g,'gzik',[(0,.9,.85),(0,3.0,.8)]);CAM['gzik']=[0,2.0,-4.6];return g,nogi(((0,-4.6),(1.6,2.8),(-1.6,2.8)),-.9)
def jaskolka(): # prom pasażerski: gładki, niski kadłub z ciągłą taśmą okien i przeszklonym tarasem na grzbiecie
  g,m,a,d=start('jaskolka')
  body(g,[H5(-9.2,1.3,.35,.4,.2,.6),H5(-8.4,2.1,.9,.75,.2,.6),H5(-5.4,3.1,1.75,1.15,.35,.55),H5(-2.6,3.5,2.15,1.3,.45,.55),H5(-2.45,3.35,2.05,1.22,.45,.55),H5(-2.15,3.35,2.05,1.22,.45,.55),H5(-2,3.5,2.15,1.3,.45,.55),H5(5.4,3.5,2.15,1.3,.45,.55),H5(7.4,2.9,1.6,.95,.45,.55)],lambda k,i,z,j:DARK if k in(3,4,5) else a if k==0 or i==2 else d if i==3 else STEEL if i==4 else m,seg=2,det=.45)
  szyba(g,-8,-3.8,1.25,1.15,2.2,.85)
  # przeszklony taras
  canopy(g,[(-1.6,.9,2.55,2.62),(-1,1.35,2.55,3.15),(3.4,1.35,2.55,3.15),(4.2,.9,2.55,2.7)],GL2,fr=d);g.box((0,2.62,1.3),(3.1,.22,6.4),d,.08)
  p=len(g.f)
  import math as _m
  th=_m.atan2(2.15-.12,3.5*.45)
  for z0,z1,n in((-1.7,5.2,8),(-5.2,-2.8,2)): # okna na skosie burty
    dz=(z1-z0)/n
    for i in range(n):
      z=z0+dz*(i+.5);k=0 if z>-2.6 else(-2.6-z)/2.8*.4
      for v in(.3,.62):
        x=3.5-k-(3.5*.45)*v;y=.57+(2.03-k)*v;R_=M.Rotation(_m.pi-th,4,'Z')
        g.box((x,y,z),(.34,.16,dz*.8),DARK,.02,rot=R_);g.box((x,y,z),(.24,.26,dz*.6),WIN,0,.75,rot=R_)
  blok(g,3.7,-.25,-3.2,4.6,.55,.65,.25,d,nose=(1.6,.4,0),acc=a,seg=1.7)
  e=len(g.e);silnik(g,3.5,.75,4.2,10.4,1.35,1.35,.55,m,a,1);lustro(g,p,e)
  p=len(g.f);e=len(g.e);silnik(g,0,.6,6.6,10,1.9,1.1,.45,d,a,2)
  poz(g,4.7,1.6,8,.24);swiatla(g,.95,.15,-9.26,.24);mast(g,1.2,2.4,6,1.5)
  elite.gniazda(g,'jaskolka',[(-2.2,6.2,.85),(2.2,6.2,.85)]);CAM['jaskolka']=[0,2.75,-5.8];return g,nogi(((0,-5.6),(2.4,4),(-2.4,4)),-1)
def wedrowiec(): # zwiadowca: długi smukły kadłub, przeszklony dziób, radiatory wzdłuż burt i zbiorniki dalekiego zasięgu
  g,m,a,d=start('wedrowiec')
  body(g,[H5(-16.4,1,.3,.35,.4,.6),H5(-15.6,1.7,.8,.75,.4,.6),H5(-11.6,2.5,1.5,1.2,.5,.55),H5(-9.8,2.6,1.6,1.25,.5,.55),H5(-9.6,2.2,1.3,1.05,.5,.55),H5(-9,2.2,1.3,1.05,.5,.55),H5(-8.8,2.6,1.6,1.25,.5,.55),H5(-2.6,2.6,1.6,1.25,.5,.55),H5(-2.2,2.1,1.2,.95,.5,.55),H5(5,2.1,1.2,.95,.5,.55)],lambda k,i,z,j:DARK if k in(3,4,5,7) else a if k==0 or(i==2 and k<8) else d if k==8 or i>2 else m,seg=2)
  canopy(g,[(-15.9,1.0,.95,1.05),(-14.2,1.6,1.1,2.35),(-12.4,1.7,1.6,2.75),(-10.6,1.4,1.9,2.5)],GL2,fr=d);g.box((0,2.3,-10.4),(2.5,.7,.3),d,.06)
  p=len(g.f)
  okna(g,2.58,.52,-8.4,-3.2,5,.3)
  for z in(-1.4,1.8): # zbiorniki
    tube(g,[O8(z-.1,1.0,1.0,.42,2.9,.7),O8(z+.3,1.35,1.35,.56,2.9,.7),O8(z+2.5,1.35,1.35,.56,2.9,.7),O8(z+2.9,1.0,1.0,.42,2.9,.7)],lambda k,i,z,j:a if k!=1 else m,seg=1.5,seed=int(z*3+9))
    g.cyl((2.9,.7,z+1.4),1.46,1.46,.3,GUN,8,'z')
  for i in range(3): # składane radiatory pod kadłubem i nad nim
    slab(g,[V((2.2,2.1,-1.2+i*2)),V((4.2,2.35,-1.2+i*2)),V((4.2,2.35,.5+i*2)),V((2.2,2.1,.5+i*2))],V((0,1,0)),.06,.12,GUN)
    for j in range(4): g.box((2.55+j*.42,2.36+j*.05,-.35+i*2),(.14,.12,1.4),STEEL)
  bar(g,(2.1,2.1,-1.6),(2.1,2.1,5),.12,STEEL)
  e=len(g.e);silnik(g,3.6,.8,5,12.6,1.75,1.65,.7,m,a,1,seg=2);lustro(g,p,e)
  body(g,[H5(4.6,2.4,1.5,1.2,.6,.6),H5(5.4,2.7,1.9,1.4,.6,.6),H5(9.2,2.7,1.9,1.4,.6,.6),H5(10.4,2.1,1.4,1,.6,.6)],mal(m,a,d,band=((0,5.4),)),seg=1.9)
  silnik(g,0,.7,9.4,12.4,1.7,1.2,.5,d,a,2)
  # antena dalekiego zasięgu
  g.cyl((0,2.3,-7),.5,.4,.6,GUN,10);g.cyl((0,2.95,-7),1.25,.3,.5,LT,12);g.cyl((0,3.25,-7),.08,.05,.9,STEEL,6);lamp(g,(0,3.7,-7),(255,170,60),.18)
  poz(g,5.2,1.7,9.4,.26);swiatla(g,.7,.35,-16.45,.22)
  elite.gniazda(g,'wedrowiec',[(-3.6,8,1.0),(-1.3,7.2,1.0),(0,-4.4,1.05),(1.3,7.2,1.0),(3.6,8,1.0)]);CAM['wedrowiec']=[0,2.35,-13];return g,nogi(((0,-11.4),(2.8,7),(-2.8,7)),-.8)
def ramy(g,z0,z1,x,y0,y1,n,col,P,seed=2,dx=.9): # wnęka ładunkowa na burcie: ramy i kolorowe kontenery między nimi
  R=random.Random(seed);dz=(z1-z0)/n
  for i in range(n):
    z=z0+dz*(i+.5);h=(y1-y0)/2
    for j in(0,1):
      c=R.choice(P);y=y0+h*(j+.5);g.box((x-dx/2,y,z),(dx,h*.9,dz*.84),c,.08)
      for q in range(4): g.box((x+.02,y,z-dz*.32+q*dz*.21),(.1,h*.74,dz*.07),sh(c,.78))
  for i in range(n+1): g.box((x,(y0+y1)/2,z0+dz*i),(dx*.5,y1-y0+.3,.3),col,.05)
  for y in(y0,y1): g.box((x,y,(z0+z1)/2),(dx*.5,.26,z1-z0),col,.05)
def wol(): # transportowiec: szeroki, kanciasty kadłub z otwartymi wnękami kontenerów po bokach i opuszczoną kabiną
  g,m,a,d=start('wol',seg=1.35);P=[(176,74,52),(70,128,134),(168,160,146),(204,150,60)]
  body(g,[H5(-16.6,1.8,.4,.6,.2,.7),H5(-15.6,2.8,1.1,1.1,.2,.65),H5(-12.4,3.9,2.6,1.6,.4,.6),H5(-9.6,4.2,3.3,1.7,.6,.6),H5(-9.4,3.9,3.1,1.6,.6,.6),H5(-8.6,3.9,3.1,1.6,.6,.6),H5(-8.4,4.4,3.4,1.75,.6,.6),H5(-7.4,4.4,3.4,1.75,.6,.6)],lambda k,i,z,j:DARK if k in(3,4,5) else a if k==0 or i==2 else d if i>2 else m,seg=1.9)
  szyba(g,-15,-9.9,1.7,1.75,3.6,1.0)
  body(g,[H5(-7.4,2.9,3.0,1.5,.6,.9,.9),H5(11.4,2.9,3.0,1.5,.6,.9,.9)],mal(d,None,GUN),seg=2.4)
  body(g,[H5(-7.6,3.6,1.1,.3,2.9,.78,.9,.1,0),H5(-6.6,4.5,1.75,.3,2.9,.78,.9,.1,0),H5(10.8,4.5,1.75,.3,2.9,.78,.9,.1,0),H5(11.4,3.6,1.3,.3,2.9,.78,.9,.1,0)],lambda k,i,z,j:a if k!=1 else (a if 1.2<z<2.4 else m) if i<3 else GUN,seg=2.4)
  p=len(g.f);ramy(g,-7,11,4.3,-1.35,2.75,5,m,P);blok(g,3.9,-1.6,-7.4,11.4,.7,.4,.16,d,seg=2.6);lustro(g,p)
  body(g,[H5(11,4.2,3.2,1.6,.7,.6),H5(11.8,5,3.9,1.9,.7,.6),H5(15.2,5,3.9,1.9,.7,.6),H5(16.8,4,3,1.4,.7,.6)],lambda k,i,z,j:a if k==0 or i==2 else d if i>2 or k==2 else m,seg=1.9)
  p=len(g.f);e=len(g.e);silnik(g,5.0,.7,9.4,18.4,1.5,1.7,.6,m,a,2,vert=1,seg=2);lustro(g,p,e);silnik(g,0,1.4,14.6,18.6,2.9,1.5,.6,d,a,2)
  grille(g,0,4.75,13.6,3,2.2,6);poz(g,5.2,3.0,14,.3);swiatla(g,1.3,.1,-16.7,.34);mast(g,2,4.4,12.6,1.8)
  elite.gniazda(g,'wol',[(-2,-5,1.2),(2,-5,1.2)]);CAM['wol']=[0,3.75,-12.4];return g,nogi(((1.8,-12),(-1.8,-12),(3.6,12.6),(-3.6,12.6),(3.6,0),(-3.6,0)),-1.2)
def bizon(): # średni frachtowiec: dwa wielkie magazyny po bokach klinowej osi, między nimi wysunięta głowa
  g,m,a,d=start('bizon',.06,.09,1.5)
  body(g,[H5(-22,1.9,.5,.6,.6,.65),H5(-20.8,3,1.4,1.2,.6,.65),H5(-16.4,4,3.0,1.9,.9,.55),H5(-12.4,4.1,3.6,2.0,1.1,.55),H5(-12.1,3.7,3.3,1.8,1.1,.55),H5(-11.2,3.7,3.3,1.8,1.1,.55),H5(-10.9,4.1,3.6,2.0,1.1,.55),H5(13,4.1,3.6,2.0,1.1,.55)],lambda k,i,z,j:DARK if k in(3,4,5) else a if k==0 or i==2 else d if i>2 else m,seg=2.2)
  szyba(g,-19.6,-13.6,1.8,2.2,4.4,1.1)
  p=len(g.f);b=lambda z,w,h,c:O8(z,w,h,c,6.0,1.6)
  S=[b(-14.6,1.3,1.6,.7),b(-11.6,2.7,3.2,1.2)]
  for i in range(3): z=-11.6+i*8.2;S+=[b(z+.02,2.7,3.2,1.2),b(z+7.3,2.7,3.2,1.2),b(z+7.4,2.45,2.95,1.1),b(z+8.1,2.45,2.95,1.1)]
  S+=[b(13.02,2.7,3.2,1.2),b(14.6,1.8,2.2,.8)]
  tube(g,S,lambda k,i,z,j:a if k==0 else DARK if k>1 and (k-2)%4 in(1,2,3) and k<14 else a if i in(1,3) and k<14 else d if i in(5,6,7) else m,seg=2.4,seed=7)
  for i in range(3): # wrota ładowni
    z=-8+i*8.2;slab(g,[V((8.72,3.4,z-2.6)),V((8.72,-.1,z-2.6)),V((8.72,-.1,z+2.6)),V((8.72,3.4,z+2.6))],V((1,0,0)),.1,.2,(a,d,a)[i]);[g.box((8.95,1.65,z-1.8+q*.9),(.1,2.8,.22),GUN) for q in range(5)];hazard(g,8.0,4.1,z,.05,.05,1)
  g.box((4.2,3.0,0),(1.2,1.2,22),GUN,.2);lustro(g,p)
  for z in(-6,2.2,10.4): g.box((0,4.4,z),(9,.5,1.4),d,.12)
  body(g,[H5(12,4.4,4.2,2.3,1,.6),H5(13.2,5.4,5.0,2.6,1,.6),H5(17,5.4,5.0,2.6,1,.6),H5(18.6,4.2,3.8,1.9,1,.6)],lambda k,i,z,j:a if k==0 else d if i>1 or k==2 else m,seg=2.2)
  p=len(g.f);e=len(g.e);silnik(g,6.4,1.5,12.6,21.4,2.1,2.4,.9,m,a,2,vert=1,seg=2.2);lustro(g,p,e);silnik(g,0,1.8,16.6,21.6,3.6,2.1,.8,d,a,2)
  grille(g,0,6.15,15.2,3.6,2.4,6);poz(g,8.7,4.4,11.6,.4);swiatla(g,1.3,.5,-22.1,.42);mast(g,2.4,5.8,14,2.4)
  elite.gniazda(g,'bizon',[(-6,-9.4,1.25),(0,-8.6,1.3),(6,-9.4,1.25)]);CAM['bizon']=[0,4.6,-16.4];return g,nogi(((2,-16.4),(-2,-16.4),(4.6,14.4),(-4.6,14.4),(5,0),(-5,0)),-1.3)
def tabor(): # ciężki frachtowiec: potężna bryła o ściętych narożach, wnęki kontenerów na obu burtach, kabina wtopiona w czoło
  g,m,a,d=start('tabor',.07,.1,1.9);P=[(170,84,56),(66,124,132),(160,158,150),(206,158,62),(96,110,140)]
  B=lambda z,w,t,b,cu=1.4,cd=1.0:H5(z,w,t,b,3.2,.62,.7,cu,cd)
  body(g,[B(-29,3.6,1.6,1.8),B(-27.4,5.4,3.0,2.8),B(-21.6,7.6,5.8,4.0),B(-18.6,8.2,6.6,4.3),B(-18.2,7.6,6.1,4),B(-16.8,7.6,6.1,4),B(-16.4,8.4,6.8,4.4),B(-14,8.4,6.8,4.4)],lambda k,i,z,j:DARK if k in(3,4,5) else a if k==0 or(i==2 and k<3) else d if i>2 else m,seg=2.2)
  szyba(g,-25.6,-18.8,2.6,6.6,9.6,1.35)
  body(g,[B(-14,5.4,5.6,3.6,2,1),B(13.4,5.4,5.6,3.6,2,1)],mal(d,None,GUN),seg=3)
  T=lambda z,w,t:[(0,3.2+t,z),(5.4,3.2+t,z),(w,3.2+t-2.2,z),(w,3.2+t-2.9,z),(5,3.2+t-2.9,z),(0,3.2+t-2.9,z)]
  S=[T(-14,8.4,6.8)]
  for i in range(3): z=-14+i*9.2;S+=[T(z+.05,8.6,7),T(z+8.2,8.6,7),T(z+8.3,8,6.6),T(z+9.1,8,6.6)]
  body(g,S+[T(13.6,8.4,6.8)],lambda k,i,z,j:DARK if k%4 in(0,2,3) else GUN if i>2 else a if i==2 else m,seg=1.5,seed=6)
  body(g,[[(0,.6,z),(5,.6,z),(w,.6,z),(w,-.1,z),(5.4,-1.2,z),(0,-1.2,z)] for z,w in((-14,8.4),(13.6,8.4))],lambda k,i,z,j:a if i==2 else d,seg=3)
  p=len(g.f);ramy(g,-13.8,13.4,8.1,.7,7.0,6,d,P,seed=5,dx=2.4);g.box((8.35,7.3,0),(.4,.5,27),a,.08);lustro(g,p)
  body(g,[B(13.2,7.2,5.8,3.8),B(14.4,8.8,7.2,4.6),B(19.4,8.8,7.2,4.6),B(21.4,7,5.4,3.4)],lambda k,i,z,j:a if k==0 or i==2 else d if i>2 or k==2 else m,seg=2.4)
  p=len(g.f);e=len(g.e);silnik(g,8.2,3.4,14,25,2.2,3.0,1.1,m,a,2,vert=1,seg=2.4);silnik(g,2.7,5.3,19.6,25,2.4,2.1,.9,d,a,1);silnik(g,2.7,1.1,19.6,25,2.4,1.9,.9,d,a,1);lustro(g,p,e)
  grille(g,0,10.5,17,4.4,3,8);poz(g,8.9,8.6,13,.5);swiatla(g,2.6,2.6,-29.1,.55);mast(g,3.2,10.2,15,3)
  elite.gniazda(g,'tabor',[(-3,-9.6,1.35),(0,-.6,1.4),(3,-9.6,1.35)]);CAM['tabor']=[0,9.5,-22];return g,nogi(((3,-23),(-3,-23),(4.6,17),(-4.6,17),(4.6,-1),(-4.6,-1)),-.6)
def paszcza(g,z,w,h,y,l,col,acc,n=4,glow=(255,176,70)): # przednia komora przeróbki: gruba rama, w środku walce kruszące i żar
  b=lambda q,k,c=.3:O8(q,w*k,h*k,min(w,h)*c,0,y)
  tube(g,[b(z,.9),b(z+l*.25,1),b(z+l*.7,1),b(z+l,.86)],lambda k,i,Z,j:acc if k==0 else col,seg=1.4,seed=8)
  g.box((0,y,z-.02),(w*1.5,h*1.42,.12),BLACK);g.box((0,y,z-.1),(w*1.35,h*.16,.08),glow,.02,.9)
  for i in range(n):
    Y=y-h*.52+h*1.04*i/(n-1);g.cyl((0,Y,z-.06),h*.2,h*.2,w*1.42,GUN,8,'x')
    for q in range(5): g.box((-w*.56+q*w*.28+(i%2)*w*.07,Y,z-.06-h*.2),(w*.09,h*.14,h*.12),STEEL)
  for s in(1,-1): g.box((s*w*.93,y,z+l*.1),(w*.16,h*1.2,l*.5),acc,.06)
def ramie(g,x,y,z,l,col,acc,s=1): # złożone ramię górnicze wzdłuż burty z głowicą lasera
  g.box((x,y,z),(.7*s,.9*s,1.3*s),GUN,.12*s);g.cyl((x+.1*s,y,z-.3*s),.42*s,.42*s,.9*s,STEEL,10,'x');tube(g,[O8(z-l*.62,.26*s,.3*s,.1*s,x+.15*s,y),O8(z-l*.5,.36*s,.42*s,.14*s,x+.15*s,y),O8(z-.3*s,.36*s,.42*s,.14*s,x+.15*s,y)],lambda k,i,Z,j:acc if k==0 else col,seg=1.2)
  g.cyl((x+.15*s,y,z-l*.62-.35*s),.3*s,.22*s,.8*s,DARK,10,'z');g.cyl((x+.15*s,y,z-l*.62-.78*s),.34*s,.34*s,.14*s,STEEL,10,'z');g.cyl((x+.15*s,y,z-l*.62-.88*s),.2*s,.2*s,.08,(255,190,90),10,'z',1);bar(g,(x,y+.5*s,z),(x+.15*s,y+.42*s,z-l*.45),.09*s,STEEL)
def zasobnik(g,x,y,z0,z1,w,h,col,acc,n=3): # zamknięty zasobnik urobku z ukośnym czołem i wziernikiem
  blok(g,x,y,z0,z1,w,h,min(w,h)*.35,col,nose=(w*.9,.6,-.1),tail=(w*.5,.8,0),acc=acc,seg=1.8)
  d=(z1-z0-w*1.8)/n
  for i in range(n): z=z0+w*1.1+d*(i+.5);g.box((x+w+.06,y+h*.1,z),(.12,h*.9,d*.6),DARK,.03);g.box((x+w+.12,y+h*.1,z),(.08,h*.5,d*.42),(214,132,62),0,.3)
def nornik(): # mały górnik: zwarta bryła z komorą przeróbki pod kabiną, dwa złożone ramiona i zasobniki
  g,m,a,d=start('nornik',.035,.05)
  body(g,[H5(-6.2,1.2,.5,.5,.4,.65),H5(-5.4,1.8,1.1,.9,.4,.6),H5(-3,2.2,1.75,1.2,.4,.55),H5(-2.8,2,1.6,1.1,.4,.55),H5(-2.4,2,1.6,1.1,.4,.55),H5(-2.2,2.3,1.85,1.25,.4,.55),H5(3.4,2.3,1.85,1.25,.4,.55),H5(4.4,1.8,1.3,.9,.4,.55)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i==2 else d if i>2 or k==6 else m,seg=1.4)
  szyba(g,-5.2,-2.7,1.0,1.2,2.05,.7);paszcza(g,-6.9,1.2,.62,-.45,1.6,d,a,3)
  p=len(g.f);e=len(g.e);ramie(g,2.35,.5,-1.7,4.6,a,d,.8);zasobnik(g,2.6,.05,-1.2,3.2,.65,.95,m,a,2);silnik(g,2.3,.6,2.6,6,.85,.95,.35,d,a,1);lustro(g,p,e);silnik(g,0,.55,3.8,6.2,1.1,.95,.35,d,a,1)
  hazard(g,0,2.28,-1.8,1.7,.3,6);poz(g,2.4,1.9,3.4,.18);swiatla(g,1.0,.75,-6.1,.2);mast(g,.9,2.2,3,1)
  elite.gniazda(g,'nornik',[(-1.0,.6,.85),(1.0,.6,.85)]);CAM['nornik']=[0,2.35,-3.9];return g,nogi(((0,-3.8),(1.7,2.8),(-1.7,2.8)),-.8)
def kret(): # statek górniczy: kadłub-klin z wysuniętą komorą kruszącą, po bokach duże zasobniki i ramiona
  g,m,a,d=start('kret')
  body(g,[H5(-9.6,1.7,.6,.6,.6,.65),H5(-8.4,2.4,1.5,1.2,.6,.6),H5(-5,2.9,2.4,1.6,.6,.55),H5(-4.7,2.6,2.15,1.45,.6,.55),H5(-4.1,2.6,2.15,1.45,.6,.55),H5(-3.8,3,2.5,1.65,.6,.55),H5(5.6,3,2.5,1.65,.6,.55),H5(7.2,2.3,1.7,1.1,.6,.55)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i==2 or(k==5 and 1.2<z<2.6 and i<2) else d if i>2 or k==6 else m,seg=1.7)
  szyba(g,-8.2,-4.4,1.35,1.8,2.95,.9);paszcza(g,-11.2,1.75,.95,-.35,2.6,d,a,4)
  p=len(g.f);e=len(g.e);ramie(g,3.1,1.0,-3.4,7,m,a,1.05);zasobnik(g,3.85,.25,-2.2,5.4,1.0,1.4,d,m,3);silnik(g,3.1,1.3,4.6,9.8,1.35,1.3,.5,m,a,1);lustro(g,p,e);silnik(g,0,.8,6.2,10,1.7,1.3,.5,d,a,2)
  hazard(g,0,3.2,-3.2,2.2,.4,6);grille(g,0,3.2,4.4,1.8,1.4,5);poz(g,4.7,1.9,4.6,.24);swiatla(g,1.5,1.0,-9.5,.28);mast(g,1.2,3.0,5.2,1.6)
  elite.gniazda(g,'kret',[(-1.7,-1.1,1.0),(0,1.9,1.0),(1.7,-1.1,1.0)]);CAM['kret']=[0,3.35,-6.4];return g,nogi(((0,-6.4),(2.9,4.6),(-2.9,4.6)),-1)
def walen(): # kombajn planetoid: ogromna komora krusząca w czole, za nią kadłub-rafineria z kulistymi zbiornikami w gniazdach
  g,m,a,d=start('walen',.07,.1,1.7)
  B=lambda z,w,t,b,cu=1.4,cd=1.2:H5(z,w,t,b,3.4,.6,.65,cu,cd)
  body(g,[B(-18,5,3.6,3.2),B(-16.6,5.8,4.6,3.8),B(-9,6.4,5.6,4.3),B(-8.6,5.8,5.1,3.9),B(-7.4,5.8,5.1,3.9),B(-7,6.2,5.5,4.2),B(9,6.2,5.5,4.2),B(9.4,5.7,5,3.8),B(10.4,5.7,5,3.8),B(10.8,6.6,5.9,4.4),B(15.6,6.6,5.9,4.4),B(17.6,5,4.2,3)],lambda k,i,z,j:DARK if k in(2,3,4,6,7,8) else a if k==0 or i==2 else GUN if i>2 else d if k==10 else m,seg=2.3)
  szyba(g,-15.6,-9.6,2.2,7.6,8.7,1.4);paszcza(g,-22.6,5.6,3.7,3.2,5.4,GUN,a,5)
  p=len(g.f);e=len(g.e)
  for z in(-3.4,2.4): # zbiorniki w gniazdach
    g.cyl((6.6,4.0,z),2.6,2.6,1.6,GUN,12,'x');g.dome((7.2,4.0,z),2.35,d,14);b=len(g.f);g.dome((7.2,-4.0,z),2.35,m,14);g.f[b:]=[([V((q.x,-q.y,q.z)) for q in f][::-1],c,gl) for f,c,gl in g.f[b:]];g.cyl((7.2,4.0,z),2.44,2.44,.3,a,14)
  ramie(g,6.8,4.6,-8,12,a,GUN,1.9);ramie(g,6.0,.6,-8,12,a,GUN,1.6);zasobnik(g,6.9,.2,-5.6,8.6,1.6,1.4,m,a,4)
  g.box((6.9,6.9,1),(1.4,.8,15),GUN,.2)
  silnik(g,7.4,3.6,10.4,21.8,2.3,2.7,1,m,a,2,vert=1,seg=2.3);lustro(g,p,e);silnik(g,0,3.6,16.6,22,4,2.7,1,d,a,2)
  for z in(-5.6,8): hazard(g,0,9.02,z,4.6,.7,9)
  grille(g,0,9.4,13.4,4,3,7);poz(g,8,7.4,9.6,.5);swiatla(g,3.8,6.4,-18.1,.6);mast(g,3,9,12,2.6)
  elite.gniazda(g,'walen',[(-3.4,-3.6,1.3),(-3.4,4.6,1.3),(0,1,1.35),(3.4,-3.6,1.3),(3.4,4.6,1.3)]);CAM['walen']=[0,9.4,-12.6];return g,nogi(((3,-12),(-3,-12),(4.4,13),(-4.4,13)),-.8)
def ostrze(g,x,y,z0,z1,h,w,col,acc): # tarcza taranująca: gruba, kątowa płyta wysunięta przed dziób
  P=[(z0,y-h*.15,y-h*.55),(z0+(z1-z0)*.35,y+h*.35,y-h*.75),(z0+(z1-z0)*.8,y+h*.5,y-h*.5),(z1,y+h*.3,y-h*.25)]
  tube(g,[[(x+w/2,a,z),(x+w/2,b,z),(x-w/2,b,z),(x-w/2,a,z)] for z,a,b in P],lambda k,i,z,j:acc if k==0 else col,seg=1.3)
def latki(g,L,seed=9): # przyspawane płyty pancerza w innych kolorach: (x,y,z,szer.,wys.,dł.,kolor)
  for x,y,z,w,h,l,c in L:
    g.box((x,y,z),(w,h,l),c,.04)
    for a in(-1,1):
      for b in(-1,1): g.box((x+(a*w*.4 if w>h else (w/2+.02)*(1 if x>0 else -1)),y+(h/2+.02 if w>h else a*h*.4),z+b*l*.42),(.1,.1,.1),STEEL)
def oczy(g,x,y,z,w=.5,rot=.35): # wąskie, czerwone reflektory
  for s in(1,-1): g.box((s*x,y,z),(w*1.25,.24,.2),BLACK,.02,rot=M.Rotation(s*rot,4,'Z'));g.box((s*x,y,z-.08),(w,.12,.1),(255,74,44),0,.95,rot=M.Rotation(s*rot,4,'Z'))
KOSC=(206,192,160);RDZA=(150,86,52)
def szczur(): # rabuś: wąski kadłub, jeden wielki silnik i ciężki wysięgnik z bronią tylko z jednej strony
  g,m,a,d=start('szczur',.035,.055)
  body(g,[H5(-6.2,.5,.15,.35,.1,.6),H5(-5.2,1.2,.55,.6,.1,.55),H5(-2.6,1.9,1.1,.85,.2,.5),H5(-2.4,1.7,1,.75,.2,.5),H5(-2,1.7,1,.75,.2,.5),H5(-1.8,2,1.2,.9,.2,.5),H5(2.4,2.1,1.35,.95,.3,.5),H5(3.4,1.6,1,.7,.3,.5)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i==2 else GUN if i>2 else m,seg=1.3)
  szyba(g,-4.6,-2.2,.75,.55,1.25,.6)
  p=len(g.f);ostrze(g,1.3,-.1,-7.2,-3,1.1,.3,m,a);lustro(g,p)
  blok(g,2.7,.1,-4.6,3.8,.75,.85,.3,d,nose=(1.5,.4,-.1),tail=(.7,.8,0),acc=a,step=-.8,seg=1.3,skew=-.2);cannon(g,(2.6,.0,-4.3),.15,1.4,2,gap=.42)
  blok(g,-2.5,-.05,-1.8,3.4,.6,.6,.22,m,nose=(1.2,.5,0),acc=a,seg=1.3);bar(g,(-1.8,.9,-1.2),(-2.7,.6,1.6),.13,STEEL)
  latki(g,[(-.75,1.62,1.3,.9,.12,1.1,KOSC),(3.48,.15,1.2,.12,.8,1.3,m),(1.55,-.0,-3.6,.1,.4,.8,d)])
  silnik(g,-.2,.5,1.8,6.8,1.5,1.25,.5,m,a,1,seg=1.4);silnik(g,2.7,.1,2.6,5,.7,.7,.28,d,a,1)
  oczy(g,.55,.1,-6.0,.5);poz(g,2.2,1.3,2.9,.16);mast(g,-.8,1.8,2.6,1.4)
  elite.gniazda(g,'szczur',[(-2.5,.6,.75),(.55,.3,.8),(2.7,.9,.75)]);CAM['szczur']=[0,1.65,-3.3];return g,nogi(((0,-3.6),(2.2,2.2),(-2.2,2.2)),-.6)
def hiena(): # łupieżca: masywna głowa z tarczami taranującymi, przewężony tułów i dwa nierówne bloki uzbrojenia
  g,m,a,d=start('hiena',.045,.065)
  body(g,[H5(-9.4,1.1,.3,.6,.4,.6),H5(-8.2,2.1,1.1,1.1,.4,.55),H5(-5,2.9,1.9,1.4,.5,.5),H5(-3.6,2.8,1.8,1.3,.5,.5),H5(-3.4,1.8,1.3,.95,.5,.5),H5(-1.6,1.8,1.3,.95,.5,.5),H5(-1.4,2.4,1.7,1.2,.5,.5),H5(4.6,2.5,1.85,1.25,.5,.5),H5(6.2,1.9,1.2,.9,.5,.5)],lambda k,i,z,j:DARK if k in(3,4,5) else a if k==0 or(i==2 and k<3) else d if i>2 or k==7 else m,seg=1.6)
  szyba(g,-7.8,-4.2,1.15,1.35,2.35,.8)
  p=len(g.f);ostrze(g,2.0,.2,-10.8,-5.6,1.7,.45,m,a);tube(g,[O8(-4.6,.5,.5,.2,2.9,.6),O8(-3.6,.75,.8,.3,2.9,.6),O8(-2.2,.5,.5,.2,2.9,.6)],lambda k,i,z,j:a);lustro(g,p)
  blok(g,4.2,.6,-5.8,5.6,1.15,1.25,.5,m,nose=(2.2,.4,-.3),tail=(1,.8,0),acc=a,step=-1,skew=-.4,seg=1.6);cannon(g,(4.0,.4,-5.4),.18,1.8,2,gap=.5)
  blok(g,-4.2,.4,-4.6,5.2,1.1,1.0,.4,d,nose=(1.8,.45,-.2),tail=(1,.8,0),acc=KOSC,step=1.2,skew=.3,seg=1.6);cannon(g,(-4.1,.3,-4.4),.22,1.4,1)
  g.box((3.0,.5,1),(1.4,1,3.6),GUN,.12);g.box((-3.0,.5,1),(1.4,1,3.6),GUN,.12)
  latki(g,[(-4.3,1.44,2.6,1.4,.12,1.6,RDZA),(5.4,.7,1.8,.12,1.1,1.6,KOSC),(5.4,.5,-2.6,.12,.9,1.2,RDZA),(1.1,2.42,3.4,1.0,.12,1.2,RDZA),(-5.35,.4,-1.4,.12,1,1.3,m)])
  silnik(g,-1.55,.7,3.6,9.4,1.45,1.35,.5,m,a,1);silnik(g,1.5,.6,4,8.8,1.3,1.15,.45,d,a,1);silnik(g,4.2,.6,4.6,7,.95,.95,.35,d,a,1);silnik(g,-4.2,.4,4.2,6.6,.85,.8,.3,m,a,1)
  oczy(g,.95,.65,-9.1,.7);poz(g,5.1,1.5,4.2,.22);mast(g,-1.2,2.4,3.6,2);mast(g,.9,2.4,4.6,1.2)
  elite.gniazda(g,'hiena',[(-4.2,-.9,1.0),(-1.1,1.2,.95),(1.1,.2,.95),(4.2,-.4,1.0)]);CAM['hiena']=[0,2.75,-5.9];return g,nogi(((0,-6.4),(3.6,3.4),(-3.6,3.4)),-.7)
def warg(): # okręt herszta: szeroki klin z rozwartymi szczękami pancerza, wysoki grzbiet uzbrojenia i cztery silniki
  g,m,a,d=start('warg',.05,.075,1.35);K=KOSC
  body(g,[H5(-11.4,1.7,.5,.8,.9,.6),H5(-10,2.8,1.6,1.4,.9,.55),H5(-6,3.8,2.6,1.8,1,.5),H5(-5.7,3.5,2.4,1.65,1,.5),H5(-5,3.5,2.4,1.65,1,.5),H5(-4.7,4,2.75,1.9,1,.5),H5(6,4.4,3.0,1.9,1.1,.5),H5(8,3.4,2.2,1.4,1.1,.5)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i==2 else GUN if i>2 or k==6 else m,seg=1.7)
  szyba(g,-9.4,-5.2,1.4,2.3,3.55,.95)
  body(g,[H5(-4,1.3,.6,.2,3.4,.6),H5(-2.8,2.1,1.2,.2,3.4,.6),H5(1.4,2.2,1.3,.2,3.5,.6),H5(1.6,2,1.1,.2,3.5,.6),H5(2.1,2,1.1,.2,3.5,.6),H5(2.3,2.2,1.3,.2,3.5,.6),H5(6.4,2.1,1.2,.2,3.5,.6),H5(7.6,1.3,.5,.2,3.5,.6)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 else GUN if i>1 else m,seg=1.6,seed=4)
  p=len(g.f)
  ostrze(g,2.9,.7,-15.4,-7.4,2.7,.7,m,a);blok(g,3.0,.4,-13.2,-7,.55,.8,.25,d if 0 else GUN,nose=(1.2,.5,0),seg=1.5);cannon(g,(3.55,-.2,-10.6),.2,2.6,1)
  blok(g,5.4,1.1,-6.6,6.6,1.35,1.7,.6,m,nose=(3,.36,-.5),tail=(1.2,.8,0),acc=a,step=-.4,skew=-.7,seg=1.7)
  tube(g,[O8(-3,.8,.3,.14,5.4,2.85),O8(-2.2,1.05,.45,.2,5.4,2.9),O8(3.6,1.05,.45,.2,5.4,2.9),O8(4.6,.6,.25,.1,5.4,2.8)],lambda k,i,z,j:a if k==0 else GUN,seg=1.6)
  blok(g,3.9,-.9,-3.6,4,1.0,.5,.2,GUN,nose=(1.4,.5,.1),seg=1.6);lustro(g,p)
  latki(g,[(6.82,1.2,-2.6,.12,1.7,1.7,K),(-6.82,1.0,2.2,.12,1.6,1.8,RDZA),(6.82,1.0,3.4,.12,1.2,1.3,RDZA),(-1.5,4.86,4.6,1.0,.12,1.4,RDZA),(-2.6,3.5,-1.6,.9,.12,1.3,K)])
  p=len(g.f);e=len(g.e);silnik(g,2.4,1.9,5.6,13,2.1,1.4,.6,m,a,2);silnik(g,5.4,1.3,5.4,11.4,1.25,1.5,.5,GUN,a,2,vert=1);lustro(g,p,e)
  oczy(g,1.4,1.3,-11.1,1.0);poz(g,6.6,2.2,5.2,.26);mast(g,1.4,4.6,6,2.4);mast(g,-1.2,4.6,6.4,1.4)
  elite.gniazda(g,'warg',[(-5.4,-1.2,1.05),(-5.4,2.2,1.0),(0,-.9,1.1),(0,4.4,1.1),(5.4,-1.2,1.05),(5.4,2.2,1.0)]);CAM['warg']=[0,4.05,-7.4];return g,nogi(((0,-8.4),(4,5),(-4,5)),-.8)
def sroka(): # przemytnik: niski, gładki klin z dwoma ukrytymi ładowniami w burtach i szerokim blokiem napędu
  g,m,a,d=start('sroka',.04,.055)
  body(g,[H5(-7,1.0,.2,.3,.1,.55),H5(-6.2,1.7,.55,.6,.1,.5),H5(-2.4,2.6,1.3,.95,.2,.45),H5(-2.2,2.4,1.2,.88,.2,.45),H5(-1.8,2.4,1.2,.88,.2,.45),H5(-1.6,2.7,1.45,1,.2,.45),H5(3.6,2.9,1.6,1.05,.25,.45),H5(5,2.3,1.1,.8,.25,.45)],lambda k,i,z,j:DARK if k in(2,3,4) else d if k==0 or i==2 else GUN if i>2 or k==6 else m,seg=1.5)
  szyba(g,-5.6,-2.4,.9,.75,1.5,.68)
  p=len(g.f);e=len(g.e);zasobnik(g,2.95,.1,-3.4,4.2,.8,.85,m,a,2);silnik(g,1.45,.55,3,7.6,1.35,1.05,.4,m,d,1);silnik(g,3.1,.15,3.6,6.4,.7,.7,.26,GUN,d,1);lustro(g,p,e)
  latki(g,[(-1.0,1.78,2.4,1.0,.12,1.2,a),(3.84,.1,3.2,.1,.7,.8,RDZA)])
  oczy(g,.75,.12,-6.95,.6,.2);poz(g,2.2,1.4,4,.18);grille(g,0,1.72,3.0,1.3,.9,4);mast(g,.9,1.7,3.9,1.3)
  elite.gniazda(g,'sroka',[(-1.35,-.2,.8),(0,1.4,.8),(1.35,-.2,.8)]);CAM['sroka']=[0,1.95,-3.9];return g,nogi(((0,-4.2),(2.1,2.8),(-2.1,2.8)),-.7)
def kuna(): # frachtowiec przemytników: przysadzista bryła, kontenery schowane w burtach za ramami, klinowa głowa
  g,m,a,d=start('kuna',.05,.07,1.3);P=[(120,70,52),(56,96,96),(150,140,120),(88,82,100)]
  body(g,[H5(-10,1.7,.4,.7,.6,.6),H5(-8.8,2.7,1.4,1.3,.6,.55),H5(-5.2,3.6,2.5,1.7,.7,.5),H5(-4.9,3.3,2.3,1.55,.7,.5),H5(-4.3,3.3,2.3,1.55,.7,.5),H5(-4,3.5,2.6,1.7,.7,.5)],lambda k,i,z,j:DARK if k in(2,3) else a if k==0 or i==2 else GUN if i>2 else m,seg=1.6)
  szyba(g,-8.4,-5,1.35,1.75,3.05,.85)
  body(g,[H5(-4,2.6,2.4,1.6,.7,.9,.9),H5(6,2.6,2.4,1.6,.7,.9,.9)],mal(GUN),seg=2);body(g,[H5(-4,3.2,.9,.2,2.4,.8,.95,.05,0),H5(-3.4,3.9,1.2,.2,2.4,.8,.95,.05,0),H5(5.4,3.9,1.2,.2,2.4,.8,.95,.05,0),H5(6,3.2,.9,.2,2.4,.8,.95,.05,0)],lambda k,i,z,j:a if k!=1 or i==2 else m,seg=1.8)
  p=len(g.f);ramy(g,-3.8,5.8,3.7,-.9,2.2,4,GUN,P,seed=4,dx=1.2);ostrze(g,2.5,.3,-10.8,-6.4,1.5,.4,m,a);lustro(g,p)
  latki(g,[(4.36,1.4,-1.4,.12,1.5,1.9,m),(-4.36,0,3.2,.12,1.5,1.9,RDZA),(-1.8,3.68,3.6,1.2,.12,1.6,RDZA)])
  body(g,[H5(5.6,3.4,2.4,1.6,.7,.55),H5(6.4,4,2.9,1.9,.7,.55),H5(8.4,4,2.9,1.9,.7,.55),H5(9.4,3,2,1.3,.7,.55)],lambda k,i,z,j:a if k==0 else GUN if i>1 or k==2 else m,seg=1.6)
  p=len(g.f);e=len(g.e);silnik(g,3.7,.8,5.6,11,1.2,1.4,.5,m,a,1);lustro(g,p,e);silnik(g,0,1.0,8.4,11.6,2.2,1.4,.5,GUN,a,2)
  oczy(g,1.3,.85,-9.75,.8);poz(g,4.4,2.2,7,.22);mast(g,1.4,3.4,7.4,1.7)
  elite.gniazda(g,'kuna',[(-1.6,-1.6,.95),(-1.6,1.2,.95),(1.6,-1.6,.95),(1.6,1.2,.95)]);CAM['kuna']=[0,3.45,-6.6];return g,nogi(((0,-7),(3,5),(-3,5)),-.9)
def szakal(): # król przemytu: długi, drapieżny kadłub z żebrowaną ładownią pod pancernym grzbietem i pięcioma silnikami
  g,m,a,d=start('szakal',.05,.075,1.4)
  body(g,[H5(-13.4,1.4,.4,.6,.9,.6),H5(-12,2.5,1.4,1.2,.9,.55),H5(-7.4,3.6,2.5,1.7,1,.5),H5(-7.1,3.3,2.3,1.55,1,.5),H5(-6.4,3.3,2.3,1.55,1,.5),H5(-6.1,3.7,2.6,1.75,1,.5),H5(6,4,2.9,1.8,1.1,.5),H5(8,3,2,1.2,1.1,.5)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i==2 else GUN if i>2 or k==6 else m,seg=1.7)
  szyba(g,-11.4,-6.6,1.35,2.15,3.45,.95)
  body(g,[H5(-5.4,1.2,.6,.2,3.3,.6),H5(-4.2,1.8,1.2,.2,3.3,.6),H5(5,1.9,1.3,.2,3.5,.6),H5(6.6,1.1,.5,.2,3.5,.6)],mal(d,a,GUN,band=((-9,-4.2),(.2,1.0))),seg=1.7,seed=4)
  p=len(g.f)
  for i in range(3): # ładownie w burtach rozdzielone pancernymi żebrami
    z=-4.8+i*3.5;zasobnik(g,4.1,.9,z,z+3.2,1.0,1.35,(m,GUN,m)[i],a,1);ostrze(g,4.6,1.0,z-.7,z+1.3,3.6,.3,d,a)
  ostrze(g,2.3,.7,-15.6,-9,1.9,.5,m,a);cannon(g,(1.5,-.2,-12.6),.2,2.2,1)
  e=len(g.e);silnik(g,2.7,2.3,5.6,12.6,1.35,1.3,.5,m,a,1);silnik(g,3.6,-.1,5.6,11.8,1.35,1.2,.5,GUN,a,1);lustro(g,p,e);silnik(g,0,1.0,7.4,12.8,1.8,1.6,.6,GUN,a,1)
  latki(g,[(2.7,3.62,7.4,1.2,.12,1.2,KOSC),(-5.14,1.0,3.6,.12,1.3,1.2,RDZA),(5.14,1.0,-3.4,.12,1.3,1.2,RDZA)])
  oczy(g,1.15,1.1,-13.1,.8);poz(g,4.6,2.6,5.6,.26);mast(g,1.1,4.6,5,2.4);mast(g,-1.1,4.6,5.4,1.4)
  elite.gniazda(g,'szakal',[(-2.9,-1.6,.95),(-2.9,2.6,.95),(0,-2.4,1.05),(0,3,1.05),(2.9,-1.6,.95),(2.9,2.6,.95)]);CAM['szakal']=[0,3.95,-9];return g,nogi(((0,-9.6),(3.6,5),(-3.6,5)),-.8)
def kornik(): # dziki górnik: krępy kadłub z komorą kruszącą, jedno wielkie ramię i niesymetryczny napęd
  g,m,a,d=start('kornik',.035,.055)
  body(g,[H5(-5.6,1.3,.5,.6,.4,.65),H5(-4.6,2,1.2,1,.4,.6),H5(-2.2,2.4,1.9,1.25,.4,.55),H5(-2,2.1,1.7,1.1,.4,.55),H5(-1.5,2.1,1.7,1.1,.4,.55),H5(-1.3,2.5,2,1.3,.4,.55),H5(3,2.4,1.95,1.25,.4,.55),H5(4.2,1.8,1.3,.9,.4,.55)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i==2 else GUN if i>2 or k==6 else m,seg=1.4)
  szyba(g,-4.5,-1.9,1.0,1.25,2.2,.7);paszcza(g,-7,1.35,.8,-.3,2.2,GUN,(176,42,44),3,(255,90,50))
  ramie(g,2.6,.7,-1,6.2,d,a,1.05);ramie(g,-2.4,.4,-1.6,4,m,(176,42,44),.75)
  p=len(g.f);zasobnik(g,2.7,-.1,-.9,3.0,.6,.95,m,d,1);lustro(g,p)
  latki(g,[(-1.2,2.44,1.2,1.0,.12,1.3,d),(-3.36,.1,1.6,.12,1.0,.8,KOSC),(.2,2.44,-.4,.8,.12,.8,(176,42,44))])
  silnik(g,-.7,.7,2.8,6.6,1.35,1.2,.45,m,(176,42,44),1);silnik(g,1.5,.4,3,6,.9,.9,.35,d,a,1)
  oczy(g,.8,.85,-5.4,.6);poz(g,2.4,1.9,2.6,.18);mast(g,1.2,2.3,2.6,1.4)
  elite.gniazda(g,'kornik',[(-1.35,-.35,.75),(.2,1.9,.8),(1.35,-.2,.75)]);CAM['kornik']=[0,2.5,-3];return g,nogi(((0,-3),(1.9,2.6),(-1.9,2.6)),-.8)
def borsuk(): # złodziej urobku: szeroki przód z dwiema komorami kruszącymi, między nimi kabina, z tyłu zrabowane zasobniki
  g,m,a,d=start('borsuk',.04,.06)
  body(g,[H5(-7.4,1.3,.5,.7,.5,.6),H5(-6.4,2.1,1.4,1.2,.5,.55),H5(-3.4,2.7,2.2,1.5,.5,.5),H5(-3.1,2.4,2,1.35,.5,.5),H5(-2.6,2.4,2,1.35,.5,.5),H5(-2.3,2.8,2.3,1.55,.5,.5),H5(4.6,2.8,2.3,1.55,.5,.5),H5(6,2.1,1.5,1,.5,.5)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i==2 else GUN if i>2 or k==6 else m,seg=1.6)
  szyba(g,-6.2,-3,1.15,1.6,2.75,.8)
  p=len(g.f)
  a0=len(g.f);paszcza(g,-8.8,1.15,1.05,.1,2.6,m,a,4,(255,90,50));g.f[a0:]=[([q+V((3.15,0,0)) for q in f],c,gl) for f,c,gl in g.f[a0:]]
  blok(g,3.2,.15,-6.3,-1.4,.95,.95,.35,GUN,nose=(.5,.9,0),seg=1.5);zasobnik(g,3.6,.3,-1.9,5.0,1.0,1.3,m,a,3);e=len(g.e);silnik(g,3.2,.8,4,8.8,1.2,1.2,.45,GUN,a,1);lustro(g,p,e);silnik(g,0,.7,5,9,1.6,1.25,.45,m,a,2)
  ramie(g,3.6,1.9,-2.4,5,KOSC,GUN,.95)
  latki(g,[(4.68,.4,-1.0,.12,1.1,.8,KOSC),(-4.68,.4,3.0,.12,1.3,1.4,RDZA),(-1.4,2.88,3.6,1.1,.12,1.2,RDZA)])
  oczy(g,.95,1.1,-7.1,.7);poz(g,4.4,1.7,4.6,.2);mast(g,-1.2,2.7,4.2,1.8)
  elite.gniazda(g,'borsuk',[(-1.4,-.9,.9),(0,1.4,.95),(1.4,-.9,.9),(1.4,3.6,.85)]);CAM['borsuk']=[0,3.1,-4.6];return g,nogi(((0,-5),(2.8,4),(-2.8,4)),-.9)
def dzik(): # kruszarka planetoid: ogromna komora o wystających kłach, gruby kadłub-piec i potrójny napęd
  g,m,a,d=start('dzik',.06,.085,1.5)
  B=lambda z,w,t,b,cu=1.1,cd=.9:H5(z,w,t,b,2.4,.6,.6,cu,cd)
  body(g,[B(-11,3.6,2.6,2.2),B(-9.8,4.3,3.6,2.8),B(-5.4,4.8,4.4,3.1),B(-5,4.3,4.0,2.8),B(-4,4.3,4.0,2.8),B(-3.6,4.7,4.4,3.1),B(6,4.7,4.4,3.1),B(8.6,3.6,3.1,2.2)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 or i==2 else GUN if i>2 or k==6 else m,seg=1.9)
  szyba(g,-9.4,-5.2,1.6,5.8,6.7,1.1);paszcza(g,-15.4,4.4,3.0,2.2,4.8,m,a,5,(255,90,50))
  p=len(g.f);e=len(g.e)
  ostrze(g,4.2,-.2,-18,-11.4,2.0,.7,KOSC,KOSC)
  ramie(g,5.0,4.2,-5,8,GUN,a,1.4);zasobnik(g,5.1,.8,-4,7,1.2,1.5,GUN,a,3)
  for z in(-1.6,1.6,4.8): g.cyl((4.6,4.2,z),1.25,1.25,.9,GUN,10,'x');g.cyl((5.1,4.2,z),.95,.95,.2,(255,120,50),10,'x',.6);[g.box((5.24,4.2-.6+q*.4,z),(.1,.14,1.9),DARK) for q in range(4)]
  silnik(g,4.4,2.2,6.6,14.6,1.7,2.1,.8,m,a,2,vert=1,seg=2);lustro(g,p,e);silnik(g,0,2.6,8,15,2.4,2.1,.8,GUN,a,1)
  latki(g,[(6.34,.9,-1.2,.14,1.7,1.9,RDZA),(-6.34,.9,2.6,.14,1.7,2.1,KOSC),(-1.7,6.92,-1.4,1.7,.14,2,RDZA),(1.6,6.92,3.6,1.5,.14,2,GUN)])
  oczy(g,2.4,4.7,-10.9,1.2);poz(g,5.4,5.4,7.2,.34);mast(g,1.8,6.4,6.4,2.6);hazard(g,0,6.94,-3.2,4,.5,8)
  elite.gniazda(g,'dzik',[(-1.9,-2,1.2),(-1.9,1.4,1.15),(-1.9,4.6,1.15),(1.9,-2,1.2),(1.9,1.4,1.15),(1.9,4.6,1.15)]);CAM['dzik']=[0,7.4,-7.4];return g,nogi(((2,-8),(-2,-8),(3.6,6),(-3.6,6)),-.5)
C_['fregata']=((140,150,168),(186,62,40),(62,76,112));C_['krazownik']=((168,166,164),(150,52,44),(84,88,106))
def wieza(g,x,y,z,r,col,acc,dol=0): # niska, kątowa wieża z dwiema lufami; dol: na spodzie kadłuba
  a=len(g.f);g.cyl((x,y+r*.12,z),r*1.25,r*1.15,r*.4,GUN,10)
  tube(g,[O8(z-r*1.1,r*.55,r*.22,r*.12,x,y+r*.62),O8(z-r*.5,r*.95,r*.42,r*.2,x,y+r*.72),O8(z+r*.8,r*.95,r*.42,r*.2,x,y+r*.72),O8(z+r*1.2,r*.6,r*.25,r*.12,x,y+r*.6)],lambda k,i,q,j:acc if k==0 else col,seg=r*.8,gap=r*.03,up=r*.04)
  for s in(1,-1): g.cyl((x+s*r*.4,y+r*.62,z-r*1.9),r*.13,r*.11,r*1.8,GUN,8,'z');g.cyl((x+s*r*.4,y+r*.62,z-r*2.75),r*.18,r*.18,r*.3,DARK,8,'z')
  if dol: g.f[a:]=[([V((q.x,2*y-q.y,q.z)) for q in f][::-1],c,gl) for f,c,gl in g.f[a:]]
def fregata(): # okręt patrolowy: długi klin z odsłoniętym akceleratorem pod dziobem i pancernymi burtami
  g,m,a,d=start('fregata',.12,.18,2.4)
  B=lambda z,w,t,b,cu=1.2,cd=1.2:H5(z,w,t,b,2,.5,.55,cu,cd)
  body(g,[B(-54,2.6,1.2,1.4,.4,.4),B(-49,5,3,2.6),B(-30,8,5.4,4.4),B(-29,7.2,4.9,4),B(-27,7.2,4.9,4),B(-26,8.4,5.7,4.6),B(-6,11,7.6,6,1.6,1.6),B(16,12,8.4,6.4,1.8,1.8),B(17,11,7.8,6,1.8,1.8),B(19,11,7.8,6,1.8,1.8),B(20,11.6,8,6.2,1.8,1.8),B(27,8.6,5.6,4.4,1.8,1.8)],lambda k,i,z,j:DARK if k in(2,3,4,7,8,9) else a if k==0 or i==2 else d if i>2 or k==10 or(-20<z<-14 and i<2) else m,seg=2.6,det=.6)
  body(g,[H5(-24,2.4,1.2,.3,7,.6),H5(-20,3.8,3.4,.3,7,.6),H5(-2,4.6,4.8,.3,7.6,.6),H5(-1,4.1,4.2,.3,7.6,.6),H5(1,4.1,4.2,.3,7.6,.6),H5(2,4.8,5,.3,7.6,.6),H5(18,4.6,4.6,.3,7.8,.6),H5(24,3,2,.3,7.8,.6)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 else d if i>1 or k==6 else m,seg=2.2,seed=4)
  for z in(-19,-17,-15): 
    for s in(1,-1): g.box((s*3.0,10.2,z),(1.1,.6,1.3),CY if z==-17 else WIN,.05,.85,rot=M.Rotation(-s*.85,4,'Z'))
  p=len(g.f)
  for i in range(8): # rząd okien na skosie dziobu
    z=-47+i*2.1;q=(z+49)/19;w=5+3*q;t=3+2.4*q;g.box((w*.84,3.2+(t-1.2)*.32,z),(.7,.55,1.2),WIN,0,.75)
  blok(g,4.2,-1.4,-55,-27,1.6,1.3,.5,GUN,nose=(5,.4,.2),acc=a,step=-40,seg=2.6);cannon(g,(4.2,-1.4,-54),.4,5,2,gap=1)
  blok(g,14,1.6,-22,24,3.4,4.0,1.5,m,nose=(8,.35,-1),tail=(3,.8,0),acc=a,step=4,skew=-1.6,seg=2.4);tube(g,[O8(-12,2,.7,.3,14,5.8),O8(-10,2.8,1,.4,14,6),O8(16,2.8,1,.4,14,6),O8(19,1.8,.6,.3,14,5.8)],lambda k,i,z,j:a if k==0 else d,seg=2.4)
  g.box((17.5,1.6,-4),(.3,3.4,9),a,.1);g.box((17.5,1.6,13),(.3,2.4,6),d,.1);g.box((10.6,.4,2),(4,3,26),GUN,.4)
  wieza(g,14,7,-3,2.0,m,a);wieza(g,14,7,9,2.0,m,a);wieza(g,7,-4.3,8,2.2,d,a,1)
  e=len(g.e);silnik(g,13.6,2.2,18,41,3.6,4.2,1.5,m,a,2,vert=1,seg=2.6);silnik(g,5.4,6.4,24,40,3.6,3.0,1.2,d,a,1,seg=2.4);silnik(g,5.4,-.8,24,40,3.6,3.4,1.2,d,a,1,seg=2.4);lustro(g,p,e)
  g.box((0,2.6,30),(4,7,10),GUN,.6)
  wieza(g,0,11.6,-9,2.5,m,a);wieza(g,0,12.3,10,2.7,d,a)
  # akcelerator pod kadłubem
  for i in range(8): z=-46+i*5.4;g.cyl((0,-1.8-i*.28,z),1.9,1.9,1.4,GUN,10,'z');g.cyl((0,-1.8-i*.28,z+2.4),1.3,1.3,1.6,CY,10,'z',.8)
  bar(g,(0,-1.6,-52),(0,-4.1,-4),.9,DARK,10);poz(g,17,5,16,.9);swiatla(g,2,2,-54.1,.6);mast(g,2.6,12.6,19,5)
  return g,None
def krazownik(): # okręt liniowy: warstwowy klin z hangarem w dziobie, pancernym grzbietem i trzema sekcjami napędu
  g,m,a,d=start('krazownik',.3,.45,5.5)
  B=lambda z,w,t,b,cu=5,cd=5,y=0:H5(z,w,t,b,y,.55,.6,cu,cd)
  body(g,[B(-170,18,9,9,4,4),B(-160,27,16,14),B(-112,39,23,19),B(-109,36,21,17),B(-103,36,21,17),B(-100,40,24,19.5),B(-30,50,30,24,7,7),B(-26,46,27.5,22,7,7),B(-18,46,27.5,22,7,7),B(-14,51,31,25,7,7),B(62,56,34,27,8,8),B(66,52,31.5,25,8,8),B(74,52,31.5,25,8,8),B(78,55,33,26,8,8),B(100,42,24,19,8,8)],lambda k,i,z,j:DARK if k in(2,3,4,6,7,8,10,11,12) else a if k==0 or i==2 else GUN if i>2 else d if k==13 or -76<z<-60 or 20<z<34 else m,seg=2.3,det=.75)
  g.box((0,0,-170.6),(28,10,1.6),BLACK);g.box((0,5.6,-171),(29,1,1.4),CY,.1,.85);g.box((0,-5.6,-171),(29,1,1.4),YEL,.1,.4)
  for i in range(4): g.box((-10.5+i*7,0,-171),(1,10,1.4),STEEL)
  P=lambda z,w,t,y=20:H5(z,w,t,2,y,.6)
  body(g,[P(-84,9,5),P(-72,16,13),P(-22,20,20),P(-19,18,18),P(-13,18,18),P(-10,20.5,21),P(50,22,24),P(70,14,12)],lambda k,i,z,j:DARK if k in(2,3,4) else a if k==0 else d if i>1 or k==6 else m,seg=2,seed=4,det=.75)
  body(g,[P(-2,6,4,40),P(4,10,9,40),P(38,11,10,40),P(48,6,4,40)],lambda k,i,z,j:a if k==0 else d,seg=1.6,seed=5)
  body(g,[[(0,-18,z),(w,-18,z),(w+2,-22,z),(w,-22-h,z),(w*.6,-26-h,z),(0,-26-h,z)] for z,w,h in((-70,12,2),(-56,20,6),(50,24,8),(66,16,3))],lambda k,i,z,j:a if k==0 else GUN if i<2 else d,seg=2.2,seed=6)
  p=len(g.f)
  for i in range(30): # pokłady mieszkalne: rzędy okien w burtach
    z=-96+i*2.1;w=40+(z+100)/70*10
    for y,o in((9,.955),(13,.865)): g.box((w*o,y*.98,z),(1.6,1.0,1.2),WIN if i%5 else CY,0,.75)
  for i in range(26):
    z=-8+i*2.1;w=51+(z+14)/76*5;g.box((w*.94,11.6,z),(1.6,1.0,1.2),WIN if i%6 else CY,0,.75)
  for i in range(9): g.box((13.6,29.2,-66+i*3.6),(1.8,1.3,2.2),WIN,.1,.8)
  blok(g,58,0,-62,72,12,15,6,m,nose=(30,.34,-4),tail=(9,.8,0),acc=a,step=8,skew=-7,seg=2.2,det=.7)
  tube(g,[O8(-30,7,2.4,1,58,15.6),O8(-22,9.6,3.6,1.4,58,16),O8(52,9.6,3.6,1.4,58,16),O8(62,6,2,1,58,15)],lambda k,i,z,j:a if k==0 else d,seg=2)
  g.box((70.4,0,-14),(1,11,24),a,.3);g.box((70.4,0,34),(1,9,18),d,.3)
  for z in(-14,14,42): wieza(g,58,19.4,z,5.4,m,a)
  wieza(g,17,24.2,-93,5.2,m,a);wieza(g,34,28.4,18,5.6,d,a);wieza(g,20,-20.5,-86,5.2,m,a,1);wieza(g,34,-26,24,5.6,d,a,1)
  e=len(g.e);silnik(g,57,0,62,128,13,15,6,m,a,2,vert=1,seg=2.4);silnik(g,24,10,92,134,15,12.5,5,d,a,2,seg=2.2);silnik(g,24,-14,92,130,14,10,4,d,a,2,seg=2.2);lustro(g,p,e)
  g.box((0,-2,100),(20,30,30),GUN,2);wieza(g,0,41,-44,6.4,m,a);poz(g,69,12,60,2.6);mast(g,6,49,40,18);mast(g,-5,49,42,11)
  return g,None
NEW={k:v for k,v in list(globals().items()) if k in C_ and callable(v)}
def paint(k): m,a,d=C_[k];return([m],[a],[d])
if __name__=='__main__': # podgląd: python3 art/flota.py nazwy
  import random as r_
  for k in sys.argv[1:]: r_.seed(21);g,q=NEW[k]();print(k,sum(len(p)-2 for p,_,_ in g.f),SL.get(k))
