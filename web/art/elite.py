# Zestaw do budowy kadłubów z płyt pancerza (życzenie użytkownika 2026-12-31: poziom wykonania jak w Elite Dangerous, projekty własne, pixel art).
# Każda ściana bryły to ciemny podkład i wypukłe płyty ze szczelinami; na części płyt są luki, żaluzje i listwy.
import bpy,math,random
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from ships import *
GR=(46,46,58);GUN=(92,94,108);LT=(206,208,212)
def flip(p,n):
  a=V()
  for i in range(1,len(p)-1): a+=(p[i]-p[0]).cross(p[i+1]-p[0])
  return p if a.dot(n)>0 else p[::-1]
def slab(g,q,n,ins,h,col,side=None,glow=0,lo=0):
  # płyta na czworokącie q: odsunięta od krawędzi o ins, wysoka na h, ze ściętym brzegiem
  c=sum(q,V())/4
  def inn(d):
    o=[]
    for i in range(4):
      a,b,p=q[i-1],q[(i+1)%4],q[i];u=(a-p);v=(b-p);lu,lv=u.length or 1,v.length or 1
      o.append(p+u/lu*min(d,lu*.4)+v/lv*min(d,lv*.4))
    return o
  A=[p+n*lo for p in inn(ins)];B=[p+n*(lo+h) for p in inn(ins+abs(h)*.8)]
  g.f.append((flip(B,n),col,glow));m=sum(B,V())/4
  for i in range(4):
    j=(i+1)%4;s=[A[i],A[j],B[j],B[i]];o=(A[i]+A[j])/2-c+n*.2
    g.f.append((flip(s,o),side or col,0))
def sub4(q,u0,u1,v0,v1): # wycinek czworokąta: u wzdłuż q0-q3 (oś z), v w poprzek q0-q1
  f=lambda u,v:q[0].lerp(q[3],u).lerp(q[1].lerp(q[2],u),v)
  return[f(u0,v0),f(u0,v1),f(u1,v1),f(u1,v0)]
def detail(g,q,n,col,L,W,R):
  k=R.random();s=min(L,W)
  if s<.55:return
  if k<.16: # żaluzja
    slab(g,sub4(q,.22,.78,.2,.8),n,0,.05,BLACK,DARK)
    for i in range(4): slab(g,sub4(q,.27+i*.13,.33+i*.13,.25,.75),n,0,.05,STEEL,lo=.05)
  elif k<.3: # luk
    slab(g,sub4(q,.2,.62,.25,.75),n,0,.04,DARK);slab(g,sub4(q,.24,.58,.31,.69),n,0,.05,sh(col,.88),lo=.04)
  elif k<.42: slab(g,sub4(q,.12,.88,.44,.56),n,0,.08,GUN) # listwa
  elif k<.52: slab(g,sub4(q,.16,.3,.14,.4),n,0,.07,STEEL);slab(g,sub4(q,.7,.84,.6,.86),n,0,.07,STEEL)
  elif k<.58: slab(g,sub4(q,.3,.7,.3,.7),n,0,.09,GUN,DARK);slab(g,sub4(q,.38,.62,.38,.62),n,0,.05,STEEL,lo=.09)
KR=dict(gap=.05,up=.07,seg=1.0) # szczeliny i grubość płyt; mniejsze statki mają drobniejsze
def tube(g,secs,col,seg=1.8,faces=None,up=None,gap=None,det=.5,seed=1,caps=1,wide=2.6):
  # secs: przekroje (listy punktów 3D, z rośnie ku rufie); col(k,i,z,j) -> kolor, 'x' oznacza zagłębienie bez płyty
  up=up or KR['up'];gap=gap or KR['gap'];seg*=KR['seg'];wide*=KR['seg'];R=random.Random(seed);S_=[[V(p) for p in s] for s in secs];n=len(S_[0]);cen=lambda P:sum(P,V())/len(P)
  for k in range(len(S_)-1):
    A,B=S_[k],S_[k+1];ref=(cen(A)+cen(B))/2
    for i in(faces if faces is not None else range(n)):
      j=(i+1)%n;q=[A[i],A[j],B[j],B[i]];N=(q[2]-q[0]).cross(q[3]-q[1])
      if N.length<1e-5: continue
      N.normalize();m=cen(q)
      if N.dot(m-ref)<0:N=-N
      L=((q[3]-q[0]).length+(q[2]-q[1]).length)/2;W=((q[1]-q[0]).length+(q[2]-q[3]).length)/2;c0=col(k,i,m.z,0)
      g.f.append((flip(q,N),GR if c0 not in(DARK,BLACK) else c0,0))
      if L<.35 or W<.2 or c0 in('x',DARK,BLACK): continue
      nu=max(1,round(L/seg));nv=2 if W>wide else 1
      for a in range(nu):
        for b in range(nv):
          if nv>1 and R.random()<.3 and b==0: p=sub4(q,a/nu,(a+1)/nu,0,1);sk=1;w=W
          elif nv>1 and b==1 and sk: sk=0;continue
          else: p=sub4(q,a/nu,(a+1)/nu,b/nv,(b+1)/nv);sk=0;w=W/nv
          z=cen(p).z;c=col(k,i,z,1);c=c0 if c is None else c
          r=R.random();c1=c if r>.22 else sh(c,.88)
          slab(g,p,N,gap,up,c1,None)
          if det and N.y>-.8 and R.random()<det:
            detail(g,[x+N*up for x in sub4(p,.06,.94,.08,.92)],N,c,L/nu,w,R)
  if caps:
    for s,o in((S_[0],-1),(S_[-1],1)):
      m=cen(s);d=(cen(S_[1])-m) if o<0 else (cen(S_[-2])-m)
      g.f.append((flip(list(s),-d),GR,0))
def H5(z,w,t,b,y=0,kt=.5,kb=.6,cu=.12,cd=.12,r=0): # połowa przekroju: 0 dach, 1 skos górny, 2 burta, 3 skos dolny, 4 spód; r: grzbiet
  return[(0,y+t+r,z),(kt*w,y+t,z),(w,y+cu,z),(w,y-cd,z),(kb*w,y-b,z),(0,y-b,z)]
def body(g,secs,col,**k): # kadłub symetryczny: prawa połowa i odbicie
  a=len(g.f);tube(g,secs,col,faces=range(len(secs[0])-1),caps=0,**k);g.mirror(a)
  for s,c in((secs[0],GR),(secs[-1],GR)):
    p=[V(q) for q in s];p+=[V((-q.x,q.y,q.z)) for q in p[::-1] if abs(q.x)>1e-6];n=V((0,0,-1 if s is secs[0] else 1));g.f.append((flip(p,n),c,0))
def mal(m,a=None,d=None,band=(),low=None,rows=(2,)): # malowanie: m kadłub, a akcent na burtach (rows) i w pasach band=(z0,z1), d dół
  def f(k,i,z,j):
    if any(z0<=z<=z1 for z0,z1 in band) and i in(0,1,2): return a
    if i in rows and a: return a
    if i==3: return d or sh(m,.88)
    if i==4: return low or STEEL
    return m
  return f
def blok(g,x,y,z0,z1,w,h,c,col,nose=(1.2,.45,-.1),tail=(.8,.8,0),seg=1.8,seed=3,det=.5,acc=None,skew=0,step=None):
  # pancerny blok burtowy (O8) o ściętym dziobie i rufie; nose: długość, skala, przesunięcie w pionie; skew: przesunięcie dziobu w bok
  nl,ns,ny=nose;tl,ts,ty=tail;S=[O8(z0,w*ns,h*ns,c*ns,x+skew,y+ny),O8(z0+nl,w,h,c,x,y)]
  if step: S+=[O8(step-.18,w,h,c,x,y),O8(step-.12,w*.93,h*.93,c*.93,x,y),O8(step+.12,w*.93,h*.93,c*.93,x,y),O8(step+.18,w,h,c,x,y)]
  S+=[O8(z1-tl,w,h,c,x,y),O8(z1,w*ts,h*ts,c*ts,x,y+ty)];n=len(S)
  def f(k,i,z,j):
    if step and k in(2,3,4): return DARK
    if k==0 and acc: return acc
    if i in(5,6,7): return STEEL if i==6 else sh(col,.88)
    return col
  tube(g,S,f,seg=seg,seed=seed,det=det)
def dysza(g,x,y,z,r,flame=True,n=12): # okrągła dysza wpuszczona w osłonę; z to krawędź osłony
  g.cyl((x,y,z+.02),r*1.12,r*1.12,.1,STEEL,n,'z');g.cyl((x,y,z+r*.22),r*1.02,r*.94,r*.44,DARK,n,'z')
  for i in range(8):
    a=(i+.5)*math.tau/8;g.box((x+math.cos(a)*r*.98,y+math.sin(a)*r*.98,z+r*.3),(r*.3,r*.16,r*.62),GUN,0,rot=M.Rotation(a+math.pi/2,4,'Z'))
  g.cyl((x,y,z+r*.45),r*.84,r*.84,.05,BLACK,n,'z');g.cyl((x,y,z+r*.47),r*.7,r*.7,.05,CY,n,'z',.9)
  if flame: g.flame(x,y,z+r*.55,r*.8)
def silnik(g,x,y,z0,z1,w,h,c,col,acc,n=1,seed=5,vert=0,seg=1.7): # gondola: blok z żebrami, za nim n dysz w jednej osłonie
  L=z1-z0;S=[O8(z0,w*.5,h*.45,c*.45,x,y-.1*h),O8(z0+L*.16,w*.94,h*.94,c,x,y),O8(z0+L*.2,w,h,c,x,y),O8(z0+L*.62,w,h,c,x,y),O8(z0+L*.65,w*.9,h*.9,c*.9,x,y),O8(z0+L*.71,w*.9,h*.9,c*.9,x,y),O8(z0+L*.74,w*1.04,h*1.04,c*1.04,x,y),O8(z0+L*.93,w*1.04,h*1.04,c*1.04,x,y),O8(z1,w*.94,h*.94,c*.94,x,y)]
  tube(g,S,lambda k,i,z,j:GUN if k==0 else DARK if k in(1,3,4,5) else acc if k==6 else STEEL if i==6 else sh(col,.88) if i in(5,7) else col if k<6 else GUN,seg=seg,seed=seed)
  r=min(w/(1 if vert else n),h/(n if vert else 1))*.8
  for i in range(n): o=(i-(n-1)/2)*2;dysza(g,x+(0 if vert else o*w/n),y+(o*h/n if vert else 0),z1,r)
def lustro(g,a,e=0): # odbicie części od a i dysz od e
  g.mirror(a)
  for x,y,z,s in g.e[e:]: g.flame(-x,y,z,s)
def szyba(g,z0,z1,w,y0,y1,h,c1=GL2,fr=DARK,k=.42): # niska, kanciasta kabina wtopiona w kadłub: z0 dziób, y0/y1 podstawa z przodu i z tyłu, h wysokość; k: gdzie jest szczyt
  L=z1-z0;f=lambda u:y0+(y1-y0)*u
  canopy(g,[(z0,w*.62,f(0)-.05,f(0)+h*.08),(z0+L*k,w,f(k)-.05,f(k)+h*.94),(z0+L*.72,w,f(.72)-.05,f(.72)+h),(z1,w*.86,f(1)-.05,f(1)+h*.72)],c1,fr=fr)
  for s in(1,-1):
    P=[(z0-.12,w*.62),(z0+L*k,w),(z0+L*.72,w),(z1+.1,w*.86)]
    for a,b in zip(P,P[1:]): u=(a[0]-z0)/L;v=(b[0]-z0)/L;bar(g,(s*(a[1]+.08),f(u)+.04,a[0]),(s*(b[1]+.08),f(v)+.04,b[0]),.13,fr,6)
  bar(g,(-w*.66,y0+.02,z0-.1),(w*.66,y0+.02,z0-.1),.14,fr,6)
  g.box((0,f(1)+h*.3,z1+.12),(w*1.75,h*.86,.3),fr,.06)
def okna(g,x,y,z0,z1,n,h=.34,rot=0,c=WIN): # rząd świecących okien na burcie w płaszczyźnie x
  d=(z1-z0)/n
  for i in range(n): g.box((x,y,z0+d*(i+.5)),(.12,h+.16,d*.86),DARK,.02,rot=M.Rotation(rot,4,'Z'));g.box((x+.04,y,z0+d*(i+.5)),(.12,h,d*.66),c,0,.75,rot=M.Rotation(rot,4,'Z'))
def dach(g,x,z): # wysokość wierzchu w punkcie (x,z)
  T=[];P=[]
  for p,c,gl in g.f:
    for i in range(1,len(p)-1): n=len(P);P+=[p[0],p[i],p[i+1]];T.append((n,n+1,n+2))
  r=BVHTree.FromPolygons(P,T).ray_cast(V((x,60,z)),V((0,-1,0)));return r[0].y if r[0] else 0
SL={}
def gniazda(g,name,L): # gniazda broni [(x,z,skala)]: płaska podstawa w poszyciu; pozycje trafiają do SLOTS w js/ships.js
  H=[max(dach(g,x+a*s*.35,z+b*s*.5) for a in(-1,0,1) for b in(-1,0,1)) for x,z,s in L];SL[name]=[]
  for(x,z,s),y in zip(L,H):
    g.box((x,y-.16,z),(s*1.5,.44,s*2.1),GUN,.12*s);g.box((x,y+.07,z),(s*1.05,.08,s*1.6),DARK,.02)
    for a in(-1,1):
      for b in(-1,1): g.box((x+a*s*.62,y+.08,z+b*s*.88),(.16*s,.06,.16*s),YEL)
    SL[name].append([x,round(y+.1+.34*s,2),z,s])
