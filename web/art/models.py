# Modele 3D gry budowane w Blenderze (bpy). Układ gry: x w prawo, y w górę, dziób -z, metry.
# Uruchomienie: python art/models.py  ->  data/models.json
import bpy,bmesh,math,random,json,base64,struct,os,gzip
from mathutils import Vector as V,Matrix as M
from mathutils.bvhtree import BVHTree
random.seed(7)
HULL=(196,190,178);DARK=(74,72,84);MID=(128,126,132);RED=(186,62,40);TEAL=(52,150,160);YEL=(226,176,56);WHITE=(232,230,222);BLACK=(34,32,42);CONC=(148,142,136);ORG=(214,118,48)
class G:
  def __init__(s): s.f=[]                      # (wierzchołki, kolor, świecenie)
  def bm(s,bm,mat,col,glow=0,jit=0):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for f in bm.faces:
      k=1+random.uniform(-jit,jit); c=col(f) if callable(col) else col
      s.f.append(([mat@v.co for v in f.verts],tuple(min(255,x*k) for x in c),glow))
    bm.free()
  def box(s,c,d,col,bev=0,glow=0,rot=None,jit=0,taper=1):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
      if v.co.y>0: v.co.x*=taper;v.co.z*=taper
      v.co=V((v.co.x*d[0],v.co.y*d[1],v.co.z*d[2]))
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=1,affect='EDGES')
    s.bm(bm,M.Translation(c)@(rot or M()),col,glow,jit)
  def cyl(s,c,r0,r1,h,col,n=12,axis='y',glow=0,cap=True,jit=0):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=cap,segments=n,radius1=r0,radius2=r1,depth=h)
    R={'y':M.Rotation(-math.pi/2,4,'X'),'z':M(),'x':M.Rotation(math.pi/2,4,'Y')}[axis]
    s.bm(bm,M.Translation(c)@R,col,glow,jit)
  def dome(s,c,r,col,n=14,sq=1,jit=0):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=10,radius=r)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<-.01],context='VERTS')
    s.bm(bm,M.Translation(c)@M.Diagonal((1,sq,1,1))@M.Rotation(-math.pi/2,4,'X'),col,0,jit)
  def quad(s,p,col,glow=0): s.f.append(([V(q) for q in p],col,glow))
  def torus(s,c,R,r,col,n=40,m=8,sx=1,jit=0,axis='z'):
    for i in range(n):
      for j in range(m):
        def p(i,j):
          a=2*math.pi*i/n;b=2*math.pi*(j+.5)/m;q=R+r*math.cos(b)*sx;w=(q*math.cos(a),q*math.sin(a),r*math.sin(b))
          return V(c)+V(w if axis=='z' else (w[0],w[2],-w[1]))
        k=1+random.uniform(-jit,jit);C=col(i,j) if callable(col) else col
        s.f.append(([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],tuple(min(255,x*k) for x in C),0))
  def loft(s,secs,col,cap=True):
    # przekroje: listy punktów (tyle samo), z rosnące ku rufie
    n=len(secs[0]);cen=lambda P:sum((V(p) for p in P),V())/len(P)
    def put(p,ref,c):
      a=(p[1]-p[0]).cross(p[2]-p[0]);m=cen(p)
      if a.length<1e-6: a=(p[2]-p[0]).cross(p[3]-p[0]) if len(p)>3 else a
      s.f.append((p if a.dot(m-ref)>0 else p[::-1],c,0))
    for k in range(len(secs)-1):
      A=[V(p) for p in secs[k]];B=[V(p) for p in secs[k+1]];ref=(cen(A)+cen(B))/2
      for i in range(n):
        j=(i+1)%n;put([A[i],A[j],B[j],B[i]],ref,col(k,i) if callable(col) else col)
    if cap:
      put([V(p) for p in secs[0]],cen(secs[1]),col(0,0) if callable(col) else col);put([V(p) for p in secs[-1]],cen(secs[-2]),DARK)
  def mirror(s,start):
    for p,c,g in s.f[start:]: s.f.append(([V((-q.x,q.y,q.z)) for q in p][::-1],c,g))if True else 0
  def out(s,ao_d,rays=40,lo=.42,paint=()):
    # paint: listy kolorów kolejnych warstw lakieru (1 kadłub, 2 akcent, 3 dodatki); 4 to dysze silników
    slot={tuple(round(x*k) for x in c):i+1 for k in(.8,.88,1,1.1) for i,l in enumerate(paint) for c in l}
    if paint: slot.update({(130,225,255):4,(120,220,255):4})
    T=[];vs=[];
    for p,c,g in s.f:
      for i in range(1,len(p)-1):
        a,b,d=p[0],p[i],p[i+1];n=(b-a).cross(d-a)
        if n.length<1e-7: continue
        T.append((a,b,d,n.normalized(),c,g))
    pts=[];tri=[]
    for t in T: tri.append((len(pts),len(pts)+1,len(pts)+2));pts+=t[:3]
    bvh=BVHTree.FromPolygons(pts,tri)
    dirs=[]
    for i in range(rays):
      z=1-(i+.5)/rays;r=math.sqrt(1-z*z);a=i*2.39996;dirs.append((r*math.cos(a),r*math.sin(a),z))
    mx=max(max(abs(x) for x in p) for p in pts);sc=mx/32000;buf=bytearray()
    for a,b,d,n,c,g in T:
      t=n.orthogonal().normalized();u=n.cross(t);m=(a+b+d)/3
      for p in(a,b,d):
        ao=1
        if g in(0,.3): # .3: doświetlone wnętrze, cieniowanie zostaje
          o=p.lerp(m,.12)+n*ao_d*.004;h=0;tw=0
          for x,y,z in dirs:
            r=bvh.ray_cast(o,(t*x+u*y+n*z),ao_d);tw+=z
            if r[0] is not None: h+=z*(1-r[3]/ao_d)
          ao=1-h/tw
        k=lo+(1-lo)*round(ao*16)/16 # mniej odcieni cienia: ten sam wygląd w palecie, mniejszy plik
        buf+=struct.pack('<hhhxxbbbBBBBB',*(round(x/sc) for x in p),*(round(x*127) for x in n),slot.get(tuple(round(x) for x in c),0),*(int(min(255,x*k)) for x in c),int(g*255))
    print(len(T),'trójkątów');return{'s':sc,'n':len(T)*3,'d':base64.b64encode(gzip.compress(bytes(buf),9,mtime=0)).decode()}

def windows(g,c,d,cols,rows,col=(255,214,130),p=.55):
  for sx,sz in((0,1),(0,-1),(1,0),(-1,0)):
    w=d[0] if sx==0 else d[2]
    for i in range(cols):
      for j in range(rows):
        if random.random()>p: continue
        u=(i+.5)/cols-.5;y=c[1]-d[1]/2+(j+.6)/rows*d[1]*.95;q=w*.32/cols;h=d[1]*.17/rows*1.6;e=.12
        X=c[0]+(sx*(d[0]/2+e) if sx else u*w);Z=c[2]+(sz*(d[2]/2+e) if sz else u*w)
        t=V((0,0,-sx)) if sx else V((sz,0,0));o=V((X,y,Z));up=V((0,h,0))
        g.quad([o-t*q-up,o+t*q-up,o+t*q+up,o-t*q+up],col,.8)

def port():
  g=G()
  # płyta główna i lądowisko
  g.cyl((0,-1.2,0),78,74,2.2,(116,112,112),24);g.cyl((0,-.45,0),46,45,.9,(92,90,98),32)
  for i in range(32):
    if i%2: continue
    a,b=(i-.4)/32*math.tau,(i+.4)/32*math.tau
    g.quad([(r*math.cos(t),.05,r*math.sin(t)) for r,t in((42,a),(39,a),(39,b),(42,b))],YEL)
  def flat(x0,z0,x1,z1,c,y=.06,gl=0): g.quad([(x0,y,z0),(x0,y,z1),(x1,y,z1),(x1,y,z0)],c,gl)
  flat(-13,-14,-8,14,WHITE);flat(8,-14,13,14,WHITE);flat(-8,-2.5,8,2.5,WHITE)
  for i in range(16):
    a=i/16*math.tau;g.box((44.5*math.cos(a),.35,44.5*math.sin(a)),(1,.7,1),(120,255,200) if i%2 else (255,90,60),0,1)
  # drogi
  for ang in(0,math.pi/2,math.pi,-math.pi/2):
    R=M.Rotation(ang,4,'Y');g.box(R@V((0,-.75,130)),(18,.8,120) if ang in(0,math.pi) else (120,.8,18),(104,102,106))
    for k in range(9): g.box(R@V((0,-.3,80+k*12)),(1,.1,5) if ang in(0,math.pi) else(5,.1,1),YEL)
  # stanowiska postojowe
  for x,z in((62,168),(-66,172)):
    g.cyl((x,-.95,z),34,32,1.7,(100,98,106),20);g.cyl((x,-.06,z),29,29,.1,(126,122,122),20)
    for i in range(8):
      a=i/8*math.tau;g.box((x+31*math.cos(a),.2,z+31*math.sin(a)),(.8,.6,.8),(120,255,200) if i%2 else(255,214,130),0,1)
  # wieża kontroli
  x,z=-88,-62
  g.cyl((x,4,z),13,11,8,CONC,8);g.cyl((x,26,z),5,3.8,38,HULL,8)
  for y in(14,24,34): g.cyl((x,y,z),5.6,5.6,1,RED,8)
  g.cyl((x,47,z),5,10,5,DARK,8);g.cyl((x,51.5,z),10.4,11.4,4,(120,210,220),8,glow=.45);g.cyl((x,54.5,z),12,9,2.2,HULL,8);g.cyl((x,58,z),3,2,5,MID,6)
  g.cyl((x,68,z),.4,.15,16,WHITE,5);g.box((x,76.5,z),(1.1,1.1,1.1),(255,60,50),0,1)
  # hangary łukowe
  for k,(x,z,ry) in enumerate(((96,-58,0),(96,0,0),(96,58,0))):
    n=9;L=44;w=22;prof=[(math.cos(math.pi*i/n)*w,math.sin(math.pi*i/n)*19) for i in range(n+1)]
    for s in range(5):
      a,b=x-L/2+s*L/5+8,x-L/2+(s+1)*L/5+8
      for i in range(n):
        p,q=prof[i],prof[i+1];c=(RED if s==0 else (170,166,160) if (s+i)%2 else (152,150,150))
        g.quad([(a,p[1],z+p[0]),(b,p[1],z+p[0]),(b,q[1],z+q[0]),(a,q[1],z+q[0])][::-1],c)
    for X,rev in((x-L/2+8,0),(x+L/2+8,1)):
      f=[V((X,p[1],z+p[0])) for p in prof];g.f.append((f if rev else f[::-1],DARK,0))
    g.box((x-L/2+7.6,6,z),(.8,12,24),(60,58,70));g.box((x-L/2+7.1,12.6,z),(.5,1,25),(255,214,130),0,.9)
    for i in range(6): g.box((x-L/2+7.1,1+i*1.9,z),(.4,.3,24),(96,94,104))
  # kopuły mieszkalne
  for x,z,r in((-20,-128,27),(28,-140,20),(-62,-140,17)):
    g.cyl((x,2,z),r*1.05,r*1.05,5,CONC,18);g.dome((x,4.4,z),r,lambda f:(86,172,176) if int((f.calc_center_median().z/r)*5+20)%2 else (190,206,204),18,.82)
    for i in range(12):
      a=i/12*math.tau;g.box((x+math.cos(a)*r*1.06,2.4,z+math.sin(a)*r*1.06),(1.6,1.6,1.6),(255,214,130),0,.8)
  g.cyl((4,4,-134),3,3,24,MID,8,'x')
  # zbiorniki paliwa i rurociągi
  for i in range(3):
    for j in range(2):
      x,z=-104-i*24,24+j*26;g.cyl((x,8,z),9.5,9.5,16,HULL if (i+j)%2 else WHITE,14);g.dome((x,16,z),9.5,MID,14,.35);g.cyl((x,12,z),9.8,9.8,2,ORG,14);g.box((x+9.8,9,z),(.7,16,1.6),DARK)
  g.cyl((-128,2,37),.9,.9,70,ORG,6,'x');g.cyl((-128,4.4,38.5),.6,.6,70,MID,6,'x')
  # zabudowa
  spots=[]
  for i in range(400):
    a=random.uniform(0,math.tau);r=random.uniform(150,420);x,z=r*math.cos(a),r*math.sin(a)
    if abs(x)<16 or abs(z)<16 or (z<-100 and abs(x+15)<95 and z>-175)or(x<-85 and 0<z<70 and x>-170) or any(math.hypot(x-p,z-q)<54 for p,q in((62,168),(-66,172))):continue
    if any(abs(x-p)<27 and abs(z-q)<27 for p,q in spots):continue
    spots.append((x,z))
  for x,z in spots[:105]:
    near=max(.35,1-math.hypot(x,z)/520);t=random.random();c=random.choice([HULL,CONC,(170,152,136),(142,150,158),WHITE,(186,160,128)])
    if t<.62:
      w,d,h=random.uniform(11,20),random.uniform(11,20),random.uniform(8,20)+max(0,random.gauss(20,26))*near
      g.box((x,h/2-1,z),(w,h+2,d),c,.5,jit=.05);windows(g,(x,h/2,z),(w,h,d),max(2,int(w/4)),max(1,int(h/4.5)))
      g.box((x+w*.15,h+1.2,z-d*.1),(w*.45,2.4,d*.4),MID,.2)
      if h>32:
        g.box((x,h+4,z),(w*.6,8,d*.6),c,.4);g.cyl((x,h+15,z),.35,.1,16,WHITE,5);g.box((x,h+23,z),(.9,.9,.9),(255,60,50),0,1)
      if random.random()<.4: g.box((x,h*.72,z),(w+.6,1.6,d+.6),random.choice([RED,TEAL,ORG]))
    elif t<.8:
      r=random.uniform(6,11);g.cyl((x,2,z),r,r,6,CONC,12);g.dome((x,4.8,z),r,random.choice([TEAL,HULL,WHITE]),12,.8,.06)
    else:
      w=random.uniform(16,24);g.box((x,3.5,z),(w,8,w*.7),c,.4,jit=.04);g.box((x,8.3,z),(w*.8,1.8,w*.3),DARK,.2);windows(g,(x,3.5,z),(w,7,w*.7),5,1)
  # radar
  g.cyl((60,5,104),3,2,12,MID,8);g.cyl((60,14,104),1.5,8,4,WHITE,14);g.cyl((60,19,104),.3,.2,8,DARK,5);g.box((60,23,104),(.9,.9,.9),(255,60,50),0,1)
  return g.out(45,32)

if __name__=='__main__':
  o={'port':port()} # stacje orbitalne: art/stations.py
  here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));json.dump(o,open(here+'/data/models.json','w'));print(os.path.getsize(here+'/data/models.json')//1024,'KB')
