# Stacje orbitalne: cztery typy (handlowa, stocznia, cywilna, przemysłowa), każdy ma obracający się wirnik (rot), nieruchomą piastę (hub) i halę doków (in).
# Uruchomienie: python art/stations.py  ->  data/stations.json. Wymiary wlotu i hali muszą zgadzać się z BAY w js/flight.js.
import sys,os,json,math,random,struct,gzip,base64
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from models import G as Base,V,M,BVHTree
ACC=(186,62,40)                 # barwa stacji: w grze podmieniana na jedną z kilku (slot 1)
I,P,E=.3,.3137,.02              # wnętrze gładkie, wnętrze z płytami poszycia, kadłub z płytami
X,Y0,Y1,ZM=46,-20.2,30,182      # wlot
HX,HY,Z0,Z1=112,56,36,168       # hala za wlotem
RH=150                          # promień piasty
YEL,DK,LAMP,CYAN,WARM,REDL,GRNL=(226,176,56),(52,52,64),(255,246,220),(130,225,255),(255,206,120),(255,90,60),(120,255,200)
def mix(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def sh(c,k): return tuple(min(255,x*k) for x in c)
class G(Base):
  def __init__(s): super().__init__();s.L=[]
  def lamp(s,p,c,r,k=1): s.L.append((V(p),tuple(x/255*k for x in c),r))
  def grid(s,o,u,v,nu,nv,col,g=P,skip=None):
    o,u,v=V(o),V(u),V(v)
    for i in range(nu):
      for j in range(nv):
        if skip and skip(i,j): continue
        s.f.append(([o+u*(i+a)/nu+v*(j+b)/nv for a,b in((0,0),(1,0),(1,1),(0,1))],col(i,j) if callable(col) else col,g))
  def bx(s,x0,x1,y0,y1,z0,z1,col,g=I,bev=0): s.box(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),(abs(x1-x0),abs(y1-y0),abs(z1-z0)),col,bev,g)
  def beam(s,a,b,w,col,g=I,n=4):
    a,b=V(a),V(b);d=(b-a);t=d.orthogonal().normalized();u=d.normalized().cross(t);k=[(t*math.cos(q)+u*math.sin(q))*w for q in[(i+.5)/n*math.tau for i in range(n)]]
    for i in range(n): j=(i+1)%n;s.f.append(([a+k[i],a+k[j],b+k[j],b+k[i]],col,g))
  def ring(s,prof,n,col,g=E,a0=0,a1=math.tau,skip=None): # profil (promień, z) obrócony wokół osi z
    m=len(prof)
    for i in range(n):
      if skip and skip(i): continue
      A,B=a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n
      for j in range(m-1):
        (r,z),(q,w)=prof[j],prof[j+1];s.f.append(([V((r*math.cos(A),r*math.sin(A),z)),V((r*math.cos(B),r*math.sin(B),z)),V((q*math.cos(B),q*math.sin(B),w)),V((q*math.cos(A),q*math.sin(A),w))],*(col(i,j) if callable(col) else (col,g))))
  def man(s,x,y,z,c,k=1): # drobna postać
    s.bx(x-.45,x+.45,y,y+1.1,z-.35,z+.35,(60,64,84));s.bx(x-.55,x+.55,y+1.1,y+2.1,z-.4,z+.4,c,.5);s.bx(x-.3,x+.3,y+2.1,y+2.7,z-.3,z+.3,(236,190,150),.5)
  def out(s,ao_d,rays=32,lo=.36,amb=.62):
    T=[];slot={tuple(round(x*k) for x in ACC):1 for k in(1,.8,.65)}
    for p,c,g in s.f:
      for i in range(1,len(p)-1):
        a,b,d=p[0],p[i],p[i+1];n=(b-a).cross(d-a)
        if n.length>1e-7: T.append((a,b,d,n.normalized(),c,g))
    pts=[];tri=[]
    for t in T: tri.append((len(pts),len(pts)+1,len(pts)+2));pts+=t[:3]
    bvh=BVHTree.FromPolygons(pts,tri);dirs=[]
    for i in range(rays):
      z=1-(i+.5)/rays;r=math.sqrt(1-z*z);a=i*2.39996;dirs.append((r*math.cos(a),r*math.sin(a),z))
    sc=max(max(abs(x) for x in p) for p in pts)/32000;buf=bytearray();memo={}
    for a,b,d,n,c,g in T:
      m=(a+b+d)/3;t=n.orthogonal().normalized();u=n.cross(t);inn=.2<g<.4
      # w hali normalna patrzy na środek hali, bo ściany mają jedną stronę
      if inn and n.dot(V((0,12,102))-m)<0 and bvh.ray_cast(m+n*.05,n,.5)[0] is None and abs(n.dot(V((0,12,102))-m))>30: n=-n if bvh.ray_cast(m-n*.05,-n,6)[0] is None else n;t=n.orthogonal().normalized();u=n.cross(t)
      for p in(a,b,d):
        k=1;q=(1,1,1)
        if g<.4:
          key=(round(p.x,1),round(p.y,1),round(p.z,1),round(n.x,1),round(n.y,1),round(n.z,1))
          if key in memo: k,q=memo[key]
          else:
            o=p.lerp(m,.12)+n*ao_d*.004;h=tw=0
            for x,y,z in dirs:
              r=bvh.ray_cast(o,t*x+u*y+n*z,ao_d);tw+=z
              if r[0] is not None: h+=z*(1-r[3]/ao_d)
            k=lo+(1-lo)*(1-h/tw)
            if inn:
              q=[amb]*3
              for lp,lc,lr in s.L:
                e=lp-o;l=e.length
                if l>lr*3.2: continue
                w=max(.12,n.dot(e)/max(l,.01))/(1+(l/lr)**2*3)
                if w>.03 and l>3 and bvh.ray_cast(o,e/l,l-2.5)[0] is not None: w*=.12
                q=[y+z*w for y,z in zip(q,lc)]
            memo[key]=k,q
        buf+=struct.pack('<hhhxxbbbBBBBB',*(round(x/sc) for x in p),*(round(x*127) for x in n),slot.get(tuple(round(x) for x in c),0),*(int(max(0,min(255,x*k*y))) for x,y in zip(c,q)),round(g*255))
    print(len(T),'trójkątów',flush=True);return{'s':sc,'n':len(T)*3,'d':base64.b64encode(gzip.compress(bytes(buf),9,mtime=0)).decode()}

PAL=[ # podłoga, pas, ściana, ściana 2, sufit, wręgi, lampy
 dict(fl=(104,104,120),run=(74,76,92),w=(150,146,152),w2=(122,120,132),c=(66,68,84),rib=(112,112,128),l=(255,226,176)),
 dict(fl=(96,98,106),run=(70,74,84),w=(134,138,146),w2=(108,112,124),c=(58,62,72),rib=(176,136,52),l=(236,240,255)),
 dict(fl=(168,172,182),run=(112,120,138),w=(212,214,218),w2=(184,190,200),c=(120,130,150),rib=(196,202,212),l=(236,248,255)),
 dict(fl=(92,84,80),run=(66,62,64),w=(124,108,98),w2=(98,86,82),c=(54,48,50),rib=(104,88,80),l=(255,196,120))]
BERTH=(58,102,146)              # środki stanowisk po obu stronach (z)
# stanowiska zajęte zabudową, bez statków: (strona, numer). Ta sama lista jest w js/render.js
BUSY={0:[(1,2)],1:[(1,1),(1,2)],2:[(-1,2)],3:[(-1,1),(-1,2)]}

def interior(k):
  random.seed(40+k);g=G();p=PAL[k];lc=p['l']
  # skorupa hali
  g.grid((-HX,Y0,Z1),(2*HX,0,0),(0,0,Z0-Z1),32,18,lambda i,j:(p['run'] if 9<i<22 else p['fl']) if (i+j)%2 else sh(p['run'] if 9<i<22 else p['fl'],.93))
  g.grid((-HX,HY,Z0),(2*HX,0,0),(0,0,Z1-Z0),16,10,lambda i,j:p['c'] if (i+j)%2 else sh(p['c'],.86))
  for s in(1,-1): g.grid((s*HX,Y0,Z0),(0,0,Z1-Z0),(0,HY-Y0,0),16,9,lambda i,j:p['w'] if (i+j)%2 else p['w2'])
  g.grid((-HX,Y0,Z0),(2*HX,0,0),(0,HY-Y0,0),28,9,lambda i,j:p['w2'] if (i+j)%2 else p['w'])
  for x0,w,n in((-HX,HX-X,8),(X,HX-X,8)): g.grid((x0,Y0,Z1),(w,0,0),(0,Y1-Y0,0),n,6,lambda i,j:p['w'] if (i+j)%2 else p['w2'])
  g.grid((-HX,Y1,Z1),(2*HX,0,0),(0,HY-Y1,0),26,3,lambda i,j:p['w'] if (i+j)%2 else p['w2'])
  # gardziel wlotu z wrotami
  D=ZM-Z1
  g.grid((-X,Y0,ZM),(2*X,0,0),(0,0,-D),12,2,p['run']);g.grid((-X,Y1,Z1),(2*X,0,0),(0,0,D),12,2,p['c'])
  for s in(1,-1):
    g.grid((s*X,Y0,Z1),(0,0,D),(0,Y1-Y0,0),2,6,p['rib'])
    for i in range(10): g.bx(s*(X-.5),s*X,Y0+i*5,Y0+i*5+2.5,Z1+.5,Z1+3,YEL if i%2 else DK,.4)
    g.bx(s*X,s*(X+5),Y0,Y1+5,Z1-3,Z1,p['rib'],P,.5)
    for i in range(6): g.bx(s*(X+1.6),s*(X+3.4),Y0+5+i*8,Y0+8+i*8,Z1-3.5,Z1-3,GRNL if i%2 else CYAN,1)
  g.bx(-X-5,X+5,Y1,Y1+6,Z1-3,Z1,p['rib'],P,.5)
  for i in range(-4,5): g.bx(i*10-2.6,i*10+2.6,Y1+2,Y1+3.6,Z1-3.5,Z1-3,WARM if i%2 else REDL,1)
  # pas kołowania i płyta główna
  for s in(1,-1):
    g.bx(s*44.2,s*45,Y0,Y0+.2,38,ZM,(255,200,90),.8)
    for i in range(15): g.bx(s*47,s*48.4,Y0,Y0+.7,42+i*9,43.4+i*9,GRNL if i%2 else WARM,1)
  for i in range(9): g.bx(-2.4,2.4,Y0,Y0+.12,143+i*4.4,145.2+i*4.4,(206,158,50),I)
  for r,h,c in((37.5,.06,ACC),(35.6,.1,DK),(34.6,.14,p['fl']),(22,.18,YEL),(21,.22,DK),(20.2,.26,p['run'])): g.cyl((0,Y0+h,105),r,r,.1,c,40,'y',I if c in(YEL,DK) else P)
  for i in range(8):
    a=(i+.5)/8*math.tau;R=M.Rotation(-a,4,'Y');g.box(R@V((28.5,0,0))+V((0,Y0+.22,105)),(9,.12,1.8),(206,158,50),0,I,rot=R)
  for i in range(6):
    a=i/6*math.tau;R=M.Rotation(-a,4,'Y');g.box(R@V((13.5,0,0))+V((0,Y0+.33,105)),(7,.1,5),sh(p['run'],.72),0,P,rot=R);g.box(R@V((17.6,0,0))+V((0,Y0+.36,105)),(.6,.1,4.4),(206,158,50),0,I,rot=R)
  g.cyl((0,Y0+.34,105),5.4,5.4,.1,YEL,24,'y',I);g.cyl((0,Y0+.38,105),4.8,4.8,.1,DK,24,'y',I);g.box((0,Y0+.46,105),(6,.1,1),YEL,0,.4);g.box((0,Y0+.46,105),(1,.1,6),YEL,0,.4)
  for i in range(20):
    a=i/20*math.tau;g.box((math.cos(a)*40,Y0+.3,105+math.sin(a)*40),(1.5,.7,1.5),GRNL if i%2 else CYAN,0,1)
  # stanowiska po bokach
  for s in(1,-1):
    for zz in(80,124):
      if k==1 and s>0 and zz==124: continue
      g.bx(s*70,s*HX,Y0,1,zz-1.3,zz+1.3,p['w2'],P,.3);g.bx(s*70,s*HX,1,2.6,zz-1.5,zz+1.5,ACC)
      for i in range(6): g.bx(s*(70+i*3),s*(71.5+i*3),Y0+1,Y0+4,zz-1.4,zz+1.4,YEL if i%2 else DK,.4)
    for zz in(37.6,80,124,166.4): # słupy i wręgi
      if zz==124 and k==1 and s>0: continue
      g.bx(s*64,s*69,Y0,HY,zz-2.2,zz+2.2,p['rib'],P,.6);g.bx(s*63.4,s*69.6,Y0,Y0+4,zz-2.8,zz+2.8,ACC,P,.4)
      if 40<zz<160: g.bx(s*63.7,s*64,-10,8,zz-.7,zz+.7,CYAN,1)
      g.beam((s*66,40,zz),(s*46,HY,zz),1.6,p['rib'])
    for n,cz in enumerate(BERTH):
      free=(s,n) not in BUSY[k]
      g.lamp((s*88,9,cz),lc,17,1.15);g.bx(s*82,s*96,11.2,11.9,cz-9,cz-6,LAMP,1);g.bx(s*82,s*96,11.2,11.9,cz+6,cz+9,LAMP,1)
      if free:
        x0,x1=68,104
        g.bx(s*x0,s*x1,Y0,Y0+.5,cz-16,cz+16,p['run'],P);g.bx(s*x0,s*(x0+1),Y0,Y0+.6,cz-16,cz+16,YEL,.45)
        for q in(-16,15): g.bx(s*x0,s*x1,Y0,Y0+.6,cz+q,cz+q+1,YEL,.45)
        for q in(-14,14):
          for i in range(4): g.bx(s*(71+i*9),s*(72.4+i*9),Y0+.5,Y0+1.2,cz+q-.7,cz+q+.7,CYAN if s>0 else WARM,1)
        # rękaw do statku, wąż paliwowy, wózek i skrzynie
        g.bx(s*101,s*HX,-13,-6.6,cz+3,cz+8,p['rib'],P,.7);g.bx(s*98.6,s*101,-13.6,-6,cz+2.4,cz+8.6,ACC,I,.4);g.bx(s*103,s*110,-10.4,-8.8,cz+2.7,cz+3,WARM,1)
        g.beam((s*HX,-8,cz-6),(s*103,-17,cz-8),.45,(230,120,50));g.beam((s*103,-17,cz-8),(s*95,-19.4,cz-10),.45,(230,120,50))
        g.cyl((s*108,-15.4,cz-12),2.6,2.6,9.4,(214,214,210),12,'y',I);g.cyl((s*108,-13,cz-12),2.75,2.75,1.6,ACC,12,'y',I)
        for i in range(random.choice((1,2,3))): g.bx(s*(98+i*0),s*102,Y0+.5+i*3.4,Y0+3.7+i*3.4,cz-15,cz-11,random.choice([YEL,(80,140,160),(196,110,52),(150,150,160)]),I,.25)
        g.man(s*(74+random.random()*6),Y0+.5,cz+13,random.choice([(230,120,50),(80,170,200),(220,210,90)]));g.man(s*96,Y0+.5,cz+11,(230,120,50))
      # wrota w ścianie stanowiska
      g.bx(s*(HX-1),s*HX,Y0,-7,cz-9 if free else cz-8,cz+1,(84,88,104),P)
      for i in range(4): g.bx(s*(HX-1.4),s*(HX-1),Y0+1.5+i*3,Y0+2.2+i*3,cz-8.5,cz+.5,(46,48,60))
      g.bx(s*(HX-1.6),s*(HX-1),-6.6,-5.6,cz-9.5,cz+1.5,GRNL if free else REDL,1)
    # galeria nad stanowiskami: pomost, bariera, dwa piętra okien i szyldy
    zs=[(Z0,Z1)] if not(k==1 and s>0) else [(Z0,80)]
    for a,b in zs:
      g.bx(s*79,s*HX,12,14,a,b,p['rib'],P,.3);g.bx(s*78.6,s*79,12.2,13.8,a,b,ACC)
      n=int((b-a)/4)
      for i in range(n+1): g.bx(s*79.4,s*79.8,14,17,a+i*(b-a)/n-.2,a+i*(b-a)/n+.2,(170,174,184))
      for y in(15.4,17): g.bx(s*79.3,s*79.9,y-.2,y+.2,a,b,(190,194,204))
      g.grid((s*97,14,a),(0,0,b-a),(0,28,0),int((b-a)/6),5,lambda i,j:p['w'] if j%2 else p['w2']);g.bx(s*97,s*HX,42,43,a,b,p['rib'])
      g.bx(s*96,s*97,26.5,28.5,a,b,ACC);g.bx(s*95.4,s*97,41,43.4,a,b,p['rib'])
      z=a+3;j=0
      while z+7<b: # parter: witryny i drzwi, piętro: okna biur
        w=6.4
        if any(abs(z+3-c)<6 for c in(80,124)): z+=4;continue
        c=random.choice([(255,214,130),(255,190,110),(150,226,240),(255,236,190)])
        if j%3==2: g.bx(s*96.6,s*97,14,21,z+1.2,z+4.4,(44,46,60));g.bx(s*96.2,s*97,21.2,22,z+1,z+4.6,GRNL,1)
        else:
          g.bx(s*96.4,s*97,15.4,22,z,z+w,c,.78)
          for q in range(1,3): g.bx(s*96.1,s*97,15.4,22,z+q*w/3-.2,z+q*w/3+.2,DK)
          if random.random()<.8: g.bx(s*95.9,s*96.4,15.4,17.6+random.random()*2,z+1+random.random()*2,z+3+random.random()*2,mix(c,(40,40,60),.7),.4)
          if k in(0,2) or random.random()<.35: g.bx(s*93.6,s*97,22.4,23.2,z-.3,z+w+.3,random.choice([ACC,(60,140,150),(226,176,56)]));g.bx(s*95.6,s*96.6,23.6,25.6,z+.6,z+w-.6,random.choice([(255,90,150),(90,230,255),(255,190,70),(130,255,150)]) if k==0 else (190,230,255),.9)
        if random.random()<.86: g.bx(s*96.4,s*97,30.6,38,z,z+w,random.choice([(255,214,130),(150,200,230),(70,80,110),(255,226,170)]),.72);g.bx(s*96.1,s*97,34,34.5,z,z+w,DK);g.bx(s*96.1,s*97,30.6,38,z+w/2-.2,z+w/2+.2,DK)
        z+=8.2;j+=1
      for i in range(int((b-a)/12)):
        if random.random()<.85: g.man(s*random.uniform(83,92),14,a+4+i*12+random.random()*6,random.choice([(230,120,50),(80,170,200),(220,210,90),(200,80,110),(230,230,235)]))
      g.lamp((s*86,24,(a+b)/2-40),lc,20,.7);g.lamp((s*86,24,(a+b)/2),lc,20,.7);g.lamp((s*86,24,(a+b)/2+40),lc,20,.7)
      for i in range(int((b-a)/11)): g.bx(s*88,s*91,41.4,42,a+4+i*11,a+9+i*11,LAMP,1)
      g.bx(s*88,s*97,42,43,a,b,p['c'])
    # rury i kanały pod sufitem
    for q,(y,r,c) in enumerate(((50,2.2,(150,154,166)),(46.5,1.2,ACC),(51.5,1.2,(196,150,60)))): g.beam((s*(100-q*5),y,Z0),(s*(100-q*5),y,Z1),r,c,I,8)
    g.beam((s*57,51,Z0),(s*57,51,Z1),2.6,p['rib'],I,8);g.bx(s*52.4,s*54,44.6,46.4,Z0,Z1,(90,92,106)) # szyna suwnicy
    for i in range(5): g.bx(s*52.6,s*53.6,46.4,HY,44+i*28,46+i*28,(90,92,106))
  # kratownice i lampy sufitu
  for i in range(6):
    z=47+i*22
    for y in(53,48.6): g.bx(-52,52,y-.6,y+.6,z-.8,z+.8,p['rib'])
    for j in range(13): x=-52+j*8;g.beam((x,53,z),(x+(8 if j%2 else -8) if -52<=x+(8 if j%2 else -8)<=52 else x,48.6,z),.4,p['rib'])
    if i<5:
      for x in(-34,-11.5,11.5,34):
        g.bx(x-7.5,x+7.5,54,55.4,z+7,z+15,(120,124,138));g.bx(x-6.7,x+6.7,53.6,54,z+7.8,z+14.2,LAMP,1)
      g.lamp((-24,50,z+11),lc,30,.62);g.lamp((24,50,z+11),lc,30,.62)
  # tylna ściana: wieża kontroli, tablice odlotów, wrota ładunkowe, rama na nazwę
  g.bx(-24,24,4.6,8,Z0,Z0+13,p['rib'],P,.6);g.bx(-26,26,8,10.4,Z0,Z0+16,ACC,I,.5)
  g.grid((-25,10.4,Z0+15),(50,0,0),(0,10,3.4),10,1,lambda i,j:mix((130,216,232),(255,226,160),.75 if i in(2,3,6,7) else .1),.72)
  for i in range(11): g.beam((-25+i*5,10.4,Z0+15.3),(-25+i*5,20.4,Z0+18.7),.35,DK)
  for s in(1,-1): g.f.append(([V((s*25,10.4,Z0)),V((s*25,10.4,Z0+15)),V((s*25,20.4,Z0+18.4)),V((s*25,20.4,Z0))],(120,200,216),.6))
  for i in range(5): g.man(-18+i*8.5,10.5,Z0+13.4,random.choice([(230,230,235),(80,170,200),(230,120,50)]))
  g.bx(-27,27,20.4,23,Z0,Z0+20,p['rib'],P,.7)
  for i in range(9): g.bx(-24+i*5.6,-22+i*5.6,21,22.2,Z0+20,Z0+20.4,REDL if i%2 else CYAN,1)
  g.beam((-20,23,Z0+8),(-20,29,Z0+8),.4,(200,204,214));g.cyl((14,25,Z0+9),1,3.2,2.4,(214,214,220),10,'y',I)
  for s in(1,-1): g.beam((s*22,Y0,Z0+11),(s*22,5,Z0+11),1.7,p['rib'],I,8)
  g.bx(-17,17,Y0,3.4,Z0,Z0+1.6,(96,100,116),P) # główne wrota ładunkowe
  for i in range(7): g.bx(-16.4,16.4,Y0+1.4+i*3.2,Y0+2+i*3.2,Z0+1.6,Z0+2,(48,50,62))
  for i in range(12): g.bx(-18+i*3,-16.5+i*3,3.4,4.8,Z0,Z0+2.4,YEL if i%2 else DK,.4);
  for s in(1,-1): g.bx(s*17,s*19,Y0,4,Z0,Z0+2.6,ACC);g.bx(s*17.4,s*18.6,-12,-2,Z0+2.6,Z0+3,GRNL if s>0 else REDL,1)
  g.lamp((0,-6,Z0+16),WARM,14,.6)
  for s in(1,-1): # tablice ruchu
    a,b=(30,58);g.bx(s*a,s*b,7,24,Z0,Z0+2,(34,36,50),I,.3)
    for i in range(6):
      c=(255,190,70) if i else (150,226,240);x=a+1.6
      for w in[random.uniform(2,5) for _ in range(5)]:
        if x+w>b-1: break
        g.bx(s*x,s*(x+w),21.2-i*2.5,22.6-i*2.5,Z0+2,Z0+2.3,GRNL if x>b-9 and i%2 else c,.95);x+=w+1
    g.bx(s*32,s*42,Y0,-4,Z0,Z0+1.2,(80,84,100),P);g.bx(s*46,s*56,Y0,-4,Z0,Z0+1.2,(80,84,100),P)
    for q in(32,46): g.bx(s*(q-.8),s*(q+10.8),-4,-2.6,Z0,Z0+1.6,WARM,.9)
  g.bx(-64,64,29,31,Z0,Z0+2.4,p['rib'],P);g.bx(-64,64,46,48,Z0,Z0+2.4,p['rib'],P);g.bx(-64,64,31,46,Z0,Z0+1,(26,30,46))
  for s in(1,-1): g.bx(s*62,s*64,31,46,Z0,Z0+2.4,ACC)
  for i in range(16): g.bx(-61+i*8,-59.4+i*8,48,49.2,Z0+.4,Z0+2.2,WARM,1)
  # wózki i skrzynie przy ścianie wlotu
  for s in(1,-1):
    for i in range(4):
      for h in range(random.choice((1,2,3))): g.bx(s*(50+i*5),s*(54.6+i*5),Y0+h*4.6,Y0+4.4+h*4.6,157,164.4,random.choice([ACC,(60,140,150),(196,110,52),(170,160,150),YEL]),P,.25)
    x,z=s*55,66;g.bx(x-2.4,x+2.4,Y0+.8,Y0+3,z-4,z+3,YEL,I,.4);g.bx(x-2,x+2,Y0+3,Y0+6.4,z-1,z+2.4,(60,70,90),I,.3);g.bx(x-.2-1.6,x-1.4,Y0+.4,Y0+8,z-4.8,z-4.2,DK);g.bx(x+1.4,x+1.8,Y0+.4,Y0+8,z-4.8,z-4.2,DK);g.bx(x-2.2,x+2.2,Y0+1,Y0+4.6,z-9.4,z-5,(80,140,160),I,.3);g.bx(x-.5,x+.5,Y0+6.4,Y0+7.2,z,z+1,REDL,1)
    g.man(s*51,Y0,94,(230,120,50));g.man(s*53,Y0,97,(220,210,90));g.man(s*52,Y0,128,(80,170,200))
  [trade,yard,civil,industry][k](g,p)
  return g.out(26)
def trade(g,p):
  cs=[ACC,(60,140,150),(196,110,52),(170,160,150),YEL,(96,120,170)]
  for i in range(5): # skład kontenerów na wolnym stanowisku
    for j in range(3):
      for h in range(random.choice((2,3,4,4))):
        x0,z0=72+i*7.6,132+j*10.6;c=random.choice(cs);g.bx(x0,x0+7,Y0+h*5.6,Y0+5.4+h*5.6,z0,z0+10,c,P,.2)
        for q in(2,4.6): g.bx(x0+q,x0+q+.5,Y0+.4+h*5.6,Y0+5+h*5.6,z0-.15,z0,sh(c,.6))
  for s in(1,-1): # stragany na pomoście
    for z in(48,64,94,108,138,154): c=random.choice([(255,120,90),(120,220,160),(255,210,90),(120,180,255)]);g.bx(s*82,s*86,14,16.4,z,z+5,(150,110,80));g.bx(s*81.4,s*86.6,18.6,19.4,z-.5,z+5.5,c,.6);g.bx(s*82.4,s*85.6,16.4,17.2,z+.6,z+4.4,random.choice(cs));g.beam((s*86,14,z),(s*86,18.6,z),.25,DK);g.beam((s*86,14,z+5),(s*86,18.6,z+5),.25,DK)
def yard(g,p):
  # kadłub w budowie na dwóch stanowiskach: wręgi, część poszycia, rusztowanie
  cx,cy=88,-2;z0,z1=88,160;st=(168,150,120);pl=(140,146,158)
  def r(z): t=(z-z0)/(z1-z0);return 11*min(1,.35+t*2.2)*(1 if t<.8 else 1-(t-.8)*1.1)
  zs=[z0+i*6 for i in range(13)]
  for i,z in enumerate(zs):
    q=[(cx+math.cos((j+.5)/10*math.tau)*r(z)*1.25,cy+math.sin((j+.5)/10*math.tau)*r(z),z) for j in range(10)]
    for j in range(10): g.beam(q[j],q[(j+1)%10],.55,st)
    if i:
      for j in range(10):
        g.beam(o[j],q[j],.3,st)
        if (i<5 and j not in(1,2,3)) or (i<10 and j in(6,7,8,5,9)) and random.random()<.92: g.f.append(([V(o[j]),V(o[(j+1)%10]),V(q[(j+1)%10]),V(q[j])],ACC if j==9 else pl if (i+j)%3 else sh(pl,.85),P))
    o=q
  for z in(98,122,146):
    for s in(-1,1): g.bx(cx+s*6-1.4,cx+s*6+1.4,Y0,cy-r(z)*.8,z-1.4,z+1.4,YEL,I,.2)
  for x in(72.5,104.5):
    for z in range(90,164,9): g.beam((x,Y0,z),(x,26,z),.4,YEL)
    for y in(-12,-2,8,18): g.bx(x-1.8,x+1.8,y-.4,y,90,162,(120,124,136));g.beam((x-1.7,y+2.6,90),(x-1.7,y+2.6,162),.2,YEL)
    for z in range(90,154,18): g.beam((x,-12,z),(x,-2,z+9),.25,YEL);g.beam((x,-2,z+9),(x,8,z+18),.25,YEL)
  for i in range(7): g.man(random.choice((72.5,104.5)),random.choice((-12,-2,8,18)),95+i*9,(230,120,50))
  g.lamp((70,14,110),(236,240,255),24,1);g.lamp((70,14,146),(236,240,255),24,1);g.lamp((104,34,126),(236,240,255),30,.9)
  for z in(100,126,150): g.bx(HX-2,HX-1,28,34,z-5,z+5,LAMP,1)
  for i in range(3): g.bx(HX-3,HX,-18+i*13,-9+i*13,92+i*4,104+i*4,(80,84,100),P)
  # płyty poszycia w stojakach
  for i in range(5): g.bx(52+i*1.4,52.8+i*1.4,Y0,Y0+9,132,146,pl if i%2 else ACC,I)
def tree(g,x,y,z,k=1):
  g.beam((x,y,z),(x,y+3.4*k,z),.4*k,(120,84,56))
  for i in range(4): a=i*2.4;g.dome((x+math.cos(a)*1.5*k,y+(2.6+i*.7)*k,z+math.sin(a)*1.5*k),2.3*k,random.choice([(70,150,72),(96,178,84),(52,124,72)]),7,1.1)
  for q in range(len(g.f)-1,-1,-1):
    if g.f[q][2]!=0: break
    g.f[q]=(g.f[q][0],g.f[q][1],I)
def civil(g,p):
  for s in(1,-1):
    for z in(50,72,94,116,138,158): g.bx(s*81,s*85,14,15.6,z-2.4,z+2.4,(224,226,230),I,.4);tree(g,s*83,15.4,z,.9)
    for z in(52,88,122): g.bx(s*52,s*60,Y0,Y0+2,z-4,z+4,(224,226,230),I,.5);tree(g,s*56,Y0+1.8,z,1.15)
  # ogród na wolnym stanowisku
  g.bx(-108,-70,Y0,Y0+1.6,128,164,(224,226,230),I,.5);g.bx(-107,-71,Y0+1.6,Y0+1.8,129,163,(88,150,72))
  for i in range(9): tree(g,-104+(i%3)*14+random.random()*4,Y0+1.8,134+(i//3)*11,1.2+random.random()*.6)
  g.cyl((-80,Y0+2.2,146),6,6,1,(200,206,214),16,'y',I);g.cyl((-80,Y0+2.8,146),5.2,5.2,.3,(90,190,230),16,'y',.7);g.cyl((-80,Y0+5,146),1,.4,5,(200,206,214),8,'y',I);g.cyl((-80,Y0+7.6,146),2.4,2.4,.4,(90,190,230),12,'y',.7)
  for z in(58,102,146):
    for s in(1,-1): g.bx(s*60.5,s*62,26,44,z-4,z+4,ACC,.5);g.bx(s*60.3,s*60.5,30,40,z-2,z+2,(236,240,248),.7) # chorągwie
  for i in range(5): z=58+i*22;g.bx(-50,50,55.4,55.7,z-6,z-4,(140,210,255),.8)
def industry(g,p):
  ru=(150,92,58);gr=(120,116,112)
  for z in(100,120): # leje na rudę i taśmociąg
    g.box((-92,-4,z),(20,14,16),ru,.5,P,None,0,1.25);g.cyl((-92,-14,z),3,6,7,gr,8,'y',I)
    for a in(-9,9):
      for b in(-7,7): g.beam((-92+a,Y0,z+b),(-92+a,-8,z+b),.8,gr)
    for i in range(14): g.dome((-92+random.uniform(-8,8),2.4,z+random.uniform(-6,6)),random.uniform(1.4,2.8),random.choice([(120,100,90),(160,120,80),(96,96,110)]),5)
    for q in range(len(g.f)-1,-1,-1):
      if g.f[q][2]!=0: break
      g.f[q]=(g.f[q][0],g.f[q][1],I)
  g.bx(-95,-89,Y0+2,Y0+3.4,90,162,(56,54,60));g.bx(-95.6,-95,Y0,Y0+4,90,162,YEL);g.bx(-89,-88.4,Y0,Y0+4,90,162,YEL)
  for i in range(14): g.bx(-94+random.random(),-91+random.random()*2,Y0+3.4,Y0+5,92+i*5,94.6+i*5,random.choice([(120,100,90),(160,120,80),(96,96,110)]))
  # piec i kadzie
  g.cyl((-98,-8,150),11,9,24,(110,84,72),12,'y',P);g.cyl((-98,5,150),9.6,9.6,2.4,ACC,12,'y',I);g.bx(-89.5,-86,-16,-8,145,155,(255,140,50),1);g.bx(-88,-85.6,-17.4,-6.6,143.6,145,gr);g.bx(-88,-85.6,-17.4,-6.6,155,156.4,gr);g.beam((-98,6,150),(-98,50,150),4,gr,I,8);g.lamp((-80,-12,150),(255,130,50),22,1.6)
  for s in(1,-1):
    for z in(50,96,140): g.cyl((s*56,-11,z+(4 if s>0 else 0)),5,5,18,(196,120,60) if z==96 else (170,164,156),12,'y',P);g.cyl((s*56,-1.4,z+(4 if s>0 else 0)),5.1,3,1.6,gr,12,'y',I);g.beam((s*56,-1,z+(4 if s>0 else 0)),(s*56,44,z+(4 if s>0 else 0)),1,(196,120,60),I,6)
    for y in(4,8): g.beam((s*60.6,y,Z0),(s*60.6,y,Z1),.9,(196,120,60) if y==4 else gr,I,6)

# ---- z zewnątrz
W1,W2,W3,DARK=(206,206,212),(172,176,188),(120,126,142),(66,68,82)
def wins(g,R,z,n,a0,a1,h,c,s): # rząd okien na czole pierścienia
  for i in range(n):
    if random.random()<.24: continue
    a=a0+(a1-a0)*(i+.5)/n;t=V((-math.sin(a),math.cos(a),0));e=V((math.cos(a),math.sin(a),0));o=e*R+V((0,0,z));w=(a1-a0)*R/n*.3
    g.f.append(([o-t*w-e*h,o+t*w-e*h,o+t*w+e*h,o-t*w+e*h],random.choice([WARM,WARM,(255,236,190),(150,220,240)]),.85))
def spoke(g,a,r0,r1,w,c):
  R=M.Rotation(a,4,'Z');m=(r0+r1)/2;L=r1-r0
  for y in(-w,w):
    for z in(-w,w): g.box(R@V((m,y,z)),(L,3.4,3.4),c,0,E,R)
  n=max(2,round(L/(w*2.6)))
  for i in range(n):
    x,y=r0+L*i/n,r0+L*(i+1)/n
    for z in(-w,w): g.beam(R@V((x,-w if i%2 else w,z)),R@V((y,w if i%2 else -w,z)),1.3,c,E)
    for q in(-w,w): g.beam(R@V((x,q,-w if i%2 else w)),R@V((y,q,w if i%2 else -w)),1.3,c,E)
  g.box(R@V((m,0,0)),(L,w*1.15,w*1.15),W2,1,E,R)
  g.box(R@V((r0+L*.55,0,0)),(26,w*1.7,w*1.7),ACC,2,E,R)
  for s in(1,-1): g.box(R@V((r0+L*.55,0,s*w*.86)),(14,3,1),WARM,0,1,R)
def rotor(k):
  random.seed(70+k);g=G()
  if k==0: # duże koło: pas mieszkalny z oknami, moduły na obwodzie
    n=96;prof=[(384,-22),(384,22),(396,34),(420,40),(446,40),(464,30),(470,14),(470,-14),(464,-30),(446,-40),(420,-40),(396,-34),(384,-22)]
    col=[W2,W1,ACC,W1,W2,W3,DARK,W3,W2,W1,ACC,W1]
    g.ring(prof,n,lambda i,j:(DARK if i%16==0 else col[j] if i%4 else sh(col[j],.9) if col[j]!=ACC else ACC,E))
    for s in(1,-1):
      for q in range(6): a=q/6*math.tau;wins(g,427,s*40.4,26,a+.08,a+math.tau/6-.03,2,WARM,s);wins(g,439,s*40.4,26,a+.08,a+math.tau/6-.03,2,WARM,s)
    for i in range(24):
      a=(i+.5)/24*math.tau;R=M.Rotation(a,4,'Z')
      if i%4==1: g.cyl(R@V((476,0,0)),15,15,60,W2,10,'z',E);g.cyl(R@V((476,0,0)),15.6,15.6,12,ACC,10,'z',E)
      elif i%4==3: g.box(R@V((476,0,0)),(20,44,34),W3,2,E,R);g.box(R@V((487,0,0)),(3,36,6),WARM,0,.9,R)
      else: g.box(R@V((474,0,0)),(12,22,44),DARK,1,E,R)
      if i%6==0: g.beam(R@V((484,0,0)),R@V((512,0,0)),1.4,W1,E);g.box(R@V((513,0,0)),(5,5,5),REDL,0,1,R)
    for i in range(6): spoke(g,(i+.5)/6*math.tau,RH,386,13,W3)
  elif k==1: # trzy ramiona z bębnami mieszkalnymi i cienki pierścień roboczy
    for i in range(3):
      a=i/3*math.tau;R=M.Rotation(a,4,'Z');spoke(g,a,RH,372,17,YEL);c=R@V((430,0,0))
      for z,r,h,col in((0,54,58,W1),(0,55.4,12,ACC),(36,48,14,W2),(-36,48,14,W2),(45,40,6,DARK),(-45,40,6,DARK)): g.cyl(c+V((0,0,z)),r,r,h,col,20,'z',E)
      for j in range(20):
        b=(j+.5)/20*math.tau
        for z in(18,-18):
          if random.random()<.8: g.box(c+V((math.cos(b)*54,math.sin(b)*54,z)),(2,9,5),WARM,0,.85,M.Rotation(b,4,'Z'))
      for j in range(8): b=j/8*math.tau;g.box(c+V((math.cos(b)*30,math.sin(b)*30,48.4)),(8,8,1),(150,220,240),0,.8)
      g.beam(R@V((484,0,0)),R@V((512,0,0)),1.6,W1,E);g.box(R@V((513,0,0)),(6,6,6),REDL,0,1,R)
      a+=math.tau/6;R=M.Rotation(a,4,'Z');spoke(g,a,RH,424,9,W3);g.box(R@V((436,0,0)),(34,70,50),W3,3,E,R);g.box(R@V((454,0,0)),(4,54,14),ACC,0,E,R)
    for z in(-10,10): g.ring([(424,z-3),(424,z+3),(431,z+3),(431,z-3),(424,z-3)],84,lambda i,j:(YEL if i%7 else DARK,E))
    for i in range(84): a=i/84*math.tau;b=(i+1)/84*math.tau;e=lambda t,z:(428*math.cos(t),428*math.sin(t),z);g.beam(e(a,-10 if i%2 else 10),e(b,10 if i%2 else -10),1.2,W3,E)
  elif k==2: # dwa pierścienie, między nimi szklane ogrody
    n=96;q=[(404,0),(410,-12),(430,-16),(450,-12),(458,0),(450,12),(430,16),(410,12),(404,0)]
    for z in(-36,36): g.ring([(r,z+w) for r,w in q],n,lambda i,j:(ACC if j in(3,4) and i%12<6 else W1 if j%3 else W2,E))
    g.ring([(404,-30),(400,0),(404,30)],n,lambda i,j:(((86,176,120) if (i//2)%3 else (70,150,190)) if i%2 else (112,196,150),.35))
    g.ring([(452,-30),(460,0),(452,30)],n,lambda i,j:((120,200,226) if i%6 else W1,.45 if i%6 else E))
    for s in(1,-1):
      for i in range(6): a=i/6*math.tau;wins(g,436,s*51.6,30,a,a+math.tau/6,2.2,WARM,s);wins(g,425,s*51.4,30,a,a+math.tau/6,2,WARM,s)
    for i in range(12):
      a=(i+.5)/12*math.tau;R=M.Rotation(a,4,'Z');g.box(R@V((430,0,0)),(56,10,66),W1,2,E,R)
      if i%3==0: spoke(g,a,RH,406,11,W1);g.beam(R@V((460,0,0)),R@V((508,0,0)),1.4,W1,E);g.box(R@V((509,0,0)),(5,5,5),(150,230,255),0,1,R)
      elif i%3==1: g.dome((0,0,0),1,W1,6);g.f=g.f[:-1];g.cyl(R@V((470,0,0)),20,20,30,(150,220,240),14,'z',.4);g.cyl(R@V((470,0,0)),21,21,6,W1,14,'z',E)
  else: # przemysł: grube ramiona, wieniec zbiorników i rur
    for i in range(4): spoke(g,(i+.5)/4*math.tau,RH,392,20,(150,104,72))
    for r,z,w,c in((392,0,9,(120,112,108)),(468,0,7,(150,104,72))): g.ring([(r-w,z-w),(r-w,z+w),(r+w,z+w),(r+w,z-w),(r-w,z-w)],72,lambda i,j,c=c:(c if i%6 else DARK,E))
    for i in range(16):
      a=i/16*math.tau;R=M.Rotation(a,4,'Z');c=R@V((430,0,0))
      if i%4==2: g.box(c,(64,96,72),(128,116,108),4,E,R);g.box(c,(66,60,40),ACC,2,E,R);[g.box(c+R@V((x,y,36.6)),(9,5,1),WARM,0,.9,R) for x in(-20,0,20) for y in(-34,-16,0,16,34) if random.random()<.8];g.cyl(c+R@V((0,20,52)),9,6,34,W3,10,'z',E);g.cyl(c+R@V((0,20,70)),6,5,4,(255,140,50),10,'z',1)
      else:
        t=(196,190,182) if i%2 else (186,122,70)
        for z in(-26,26): g.cyl(c+V((0,0,z*.5)),30,30,26,t,14,'z',E);g.cyl(c+V((0,0,z*1.35)),30 if z<0 else 18,18 if z<0 else 30,10,sh(t,.85),14,'z',E)
        g.cyl(c,31,31,5,ACC if i%2 else DARK,14,'z',E)
  return g.out(110,28,.42)
def front(g,z): # czoło z prostokątnym wlotem
  R=140;A=sorted([k/32*math.tau for k in range(32)]+[math.atan2(y,x)%math.tau for x in(X,-X) for y in(Y0,Y1)])
  def rect(a):
    c,s=math.cos(a),math.sin(a);t=min(X/abs(c) if abs(c)>1e-9 else 1e9,(Y1/s if s>1e-9 else Y0/s if s<-1e-9 else 1e9));return V((c*t,s*t,z))
  for a,b in zip(A,A[1:]+[A[0]+math.tau]):
    ca,cb=V((math.cos(a)*R,math.sin(a)*R,z)),V((math.cos(b)*R,math.sin(b)*R,z));pa,pb=rect(a),rect(b);n=3
    for i in range(n): g.f.append(([pa.lerp(ca,i/n),pa.lerp(ca,(i+1)/n),pb.lerp(cb,(i+1)/n),pb.lerp(cb,i/n)],W3 if i<2 else W2,E))
  g.ring([(139.6,180.6),(133,180.6)],48,lambda i,j:(ACC,E))
  g.ring([(132,180.4),(112,180.4)],64,lambda i,j:([W1,W2,W3,W2,W1,DARK,W2,W3][i*7%8],E)) # wycinki poszycia
  for i in range(32):
    a=(i+.5)/32*math.tau;R=M.Rotation(a,4,'Z')
    if i%2: g.box(R@V((136,0,0))+V((0,0,181)),(3,5,1.4),WARM,0,.9,R)
    if i%4==0: g.box(R@V((122,0,0))+V((0,0,182)),(12,8,4),W3,.6,E,R);g.box(R@V((122,0,0))+V((0,0,184.2)),(7,3,.6),DARK,0,E,R)
def hub(k):
  random.seed(90+k);g=G();n=32
  body=[(142,170,184),(176,136,52),(206,210,218),(146,104,74)][k]
  prof=[(140,180),(RH,166),(RH,120),(RH+7,114),(RH+7,92),(RH,86),(RH,30),(RH-8,26),(RH-8,-26),(RH,-30),(RH,-84),(RH+7,-90),(RH+7,-112),(RH,-118),(118,-150),(84,-160),(84,-196),(40,-216)]
  col=[W2,W1,DARK,ACC,DARK,W1,DARK,W3,DARK,W1,DARK,body,DARK,W2,W3,W2,W3]
  g.ring(prof,n,lambda i,j:(sh(col[j],.9) if col[j]!=ACC and i%4==0 else col[j],E));g.cyl((0,0,-216),40,40,1,DARK,20,'z',E);front(g,180)
  for z,m in((146,2),(72,2),(58,2),(-44,2),(-58,2),(-70,2)): # okna w kadłubie piasty
    for i in range(64):
      if random.random()<.45: a=(i+.5)/64*math.tau;g.box((math.cos(a)*(RH-.4),math.sin(a)*(RH-.4),z),(2.4,6,2.8),random.choice([WARM,(255,236,190),(150,220,240)]),0,.85,M.Rotation(a,4,'Z'))
  for i in range(46): # skrzynki, klapy i anteny na poszyciu
    a=random.random()*math.tau;z=random.choice([random.uniform(36,80),random.uniform(-80,-36),random.uniform(126,160)]);R=M.Rotation(a,4,'Z');w,h,l=random.uniform(6,18),random.uniform(3,9),random.uniform(6,20)
    g.box(R@V((RH+h/2-2,0,0))+V((0,0,z)),(h,w,l),random.choice([W2,W3,DARK,W1,body]),.8,E,R)
    if random.random()<.25: g.beam(R@V((RH,0,0))+V((0,0,z)),R@V((RH+22,0,0))+V((0,0,z)),.7,W1,E)
  # rama wlotu i światła
  for a,b,c,d,col in((-54,54,Y1,Y1+9,W1),(-54,54,Y0-9,Y0,W3),(-54,-X,Y0,Y1,ACC),(X,54,Y0,Y1,ACC)): g.bx(a,b,c,d,177,188,col,E,1)
  for i in range(-5,6): g.bx(i*9-2.5,i*9+2.5,Y1+1.2,Y1+2.8,188,188.6,GRNL,1);g.bx(i*9-4.4,i*9+4.4,Y0-3,Y0-1,188,188.6,YEL if i%2 else (40,40,50),.4)
  for s in(1,-1):
    for i in range(5): g.bx(s*(X+2),s*(X+4),Y0+4+i*10,Y0+9+i*10,188,188.6,REDL if s<0 else GRNL,1)
    # boczne śluzy: zadokowane kapsuły i rękawy
    for y in(-4,34,-44):
      x=s*(92 if y==-4 else 84);g.cyl((x,y,182),12,11,8,W1,14,'z',E);g.cyl((x,y,187),8.6,8.6,3,DARK,14,'z',E);g.cyl((x,y,189),6,6,1,CYAN,12,'z',.8)
      if y==-4: g.cyl((x,y,197),7,7,14,body,12,'z',E);g.cyl((x,y,207),7,3,7,W1,12,'z',E);g.box((x,y+3.4,205),(5,3,4),(130,216,232),.3,.8);[g.box((x+q*10,y,194),(9,1,8),(42,64,118),0,.1) for q in(1,-1)]
    g.box((s*66,60,184),(9,9,9),YEL,1.4,E);g.cyl((s*66,60,190),3.6,3.6,2,(255,244,214),12,'z',1)
  # tablica z nazwą nad wlotem, pod spodem balkon obserwacyjny
  g.bx(-80,80,48,78,178,185,DARK,E,1);g.bx(-76,76,51,75,185,185.6,(22,26,42),0)
  for i in range(17): g.bx(-79+i*9.6,-76.4+i*9.6,79,80.6,181,184,WARM,1)
  g.ring([(96,181),(96,188),(110,188),(110,181)],20,lambda i,j:(W1 if j!=1 else (140,214,234) if i%2 else (255,226,160),E if j!=1 else .7),math.pi*1.22,math.pi*1.78)
  for i in range(8): a=math.pi*(1.05+i*.13);g.box((math.cos(a)*126,math.sin(a)*126,181),(7,14,2),body if i%2 else W2,.4,E,M.Rotation(a,4,'Z'))
  # pomost przed wlotem ze światłami naprowadzania
  g.bx(-34,34,-25.4,-22,186,240,W3,E,.6);g.bx(-1.5,1.5,-22,-21.7,188,239,YEL,.5)
  for s in(1,-1):
    for i in range(7): g.bx(s*29.4,s*31.4,-22,-20.6,190+i*7.6,191.8+i*7.6,GRNL,1)
    g.beam((s*24,-25,228),(s*24,-62,184),2.4,W3,E)
  # ogon: maszt, talerze, panele słoneczne
  g.cyl((0,0,-262),8,8,100,W3,10,'z',E);g.cyl((0,0,-318),2,1,30,W1,6,'z',E);g.box((0,0,-335),(6,6,6),REDL,0,1)
  for s in(1,-1):
    g.beam((0,0,-268),(s*330,0,-268),4,W2,E,6)
    for j in range(4):
      x=s*(66+j*72)
      for y in(1,-1):
        g.grid((x-31,y*8,-268),(62,0,0),(0,y*78,0),6,6,lambda a,b:(44,70,132) if (a+b)%2 else (36,58,112),0)
        for q in(8,47,86): g.bx(x-32,x+32,y*q-1.2,y*q+1.2,-269.4,-266.6,W2,0)
        for q in(-32,0,32): g.bx(x+q-1,x+q+1,y*8,y*86,-269.4,-266.6,W2,0)
  for a in(.6,2.4,4.1): R=M.Rotation(a,4,'Z');c=R@V((104,0,0))+V((0,0,-176));g.beam(R@V((84,0,0))+V((0,0,-172)),c,2.4,W3,E,6);g.cyl(c+V((0,0,-8)),19,3,9,W1,14,'z',E);g.beam(c,c+V((0,0,-26)),.8,W1,E)
  [xtrade,xyard,xcivil,xind][k](g)
  return g.out(70,28,.4)
def xtrade(g): # stelaże z kontenerami wokół piasty
  cs=[ACC,(60,140,150),(196,110,52),(170,160,150),YEL,(96,120,170)]
  for i in range(8):
    R=M.Rotation((i+.5)/8*math.tau,4,'Z')
    g.box(R@V((RH+4,0,0)),(8,40,48),DARK,1,E,R)
    for a in(-14,0,14):
      for z in(-16,0,16):
        for h in range(random.choice((1,2,2))): g.box(R@V((RH+14+h*12,a,z)),(11,12.6,14.6),random.choice(cs),.6,E,R)
def xyard(g): # suchy dok za piastą, w grze stoi w nim fregata
  for z in(-240,-300,-360,-420):
    p=[(-78,-70),(78,-70),(78,74),(-78,74)]
    for i in range(4): a,b=p[i],p[(i+1)%4];g.beam((*a,z),(*b,z),4,YEL,E)
  for x,y in((-78,-70),(78,-70),(78,74),(-78,74)):
    g.beam((x,y,-190),(x,y,-424),4.4,YEL,E)
    for z in(-240,-300,-360): g.beam((x,y,z),(x,-y if y>0 else 74,z-60),1.8,W3,E)
    g.box((x,y,-428),(8,8,8),REDL,0,1)
  for z in(-270,-330,-390):
    for s in(1,-1): g.box((s*70,0,z),(18,16,26),W3,2,E);g.beam((s*62,0,z),(s*30,0,z),2,W1,E);g.box((s*60,6,z),(2,4,10),(255,244,214),0,1)
def xcivil(g): # kopuły ogrodów na piaście
  for i in range(6):
    R=M.Rotation((i+.5)/6*math.tau,4,'Z');g.cyl(R@V((RH+2,0,0)),24,24,14,W1,16,'z',E);s=len(g.f);g.dome((0,0,0),22,(110,196,160),14,.9)
    for q in range(s,len(g.f)): f=g.f[q];g.f[q]=([R@V((RH+6+v.y,v.x,v.z)) for v in f[0]],(150,226,240) if q%5==0 else (92,178,120) if q%3 else (120,206,150),.45)
def xind(g): # zbiorniki przy ogonie i rury wzdłuż piasty
  for i in range(6):
    R=M.Rotation((i+.5)/6*math.tau,4,'Z');c=R@V((128,0,0))+V((0,0,-190));g.cyl(c,34,34,54,(196,190,182) if i%2 else (186,122,70),14,'z',E);g.cyl(c+V((0,0,-34)),14,34,14,W3,14,'z',E);g.cyl(c,35,35,7,ACC,14,'z',E)
    for q in(-8,8): R=M.Rotation((i+.5)/6*math.tau+q/RH,4,'Z');g.beam(R@V((RH+5,0,0))+V((0,0,-84)),R@V((RH+5,0,0))+V((0,0,84)),3,(196,120,60),E,6)
def crane(): # most suwnicy, jeździ pod sufitem hali
  g=G();g.bx(-54,54,44,47.4,-2.4,2.4,YEL,I,.4)
  for i in range(-8,9): g.bx(i*6-1.4,i*6+1.4,44.4,47,2.4,2.7,DK)
  for s in(1,-1): g.bx(s*50,s*55,43,46,-5,5,DK,I,.4)
  g.bx(8,17,40.6,44,-4,4,(200,96,44),I,.4);g.bx(12.2,12.8,31,40.6,-.3,.3,DK);g.bx(9.6,15.4,29.6,31,-1,1,(200,204,214),I,.2);g.bx(11.5,13.5,47.4,48.6,-1,1,REDL,1)
  g.lamp((12,60,0),LAMP,40,.8);return g.out(8,16)
if __name__=='__main__':
  here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));fn=here+'/data/stations.json';o=json.load(open(fn)) if os.path.exists(fn) else {}
  ALL={**{f'in{k}':lambda k=k:interior(k) for k in range(4)},**{f'rot{k}':lambda k=k:rotor(k) for k in range(4)},**{f'hub{k}':lambda k=k:hub(k) for k in range(4)},'crane':crane}
  for n in sys.argv[1:] or ALL: print(n,end=' ');o[n]=ALL[n]()
  json.dump(o,open(fn,'w'));print(os.path.getsize(fn)//1024,'KB')
