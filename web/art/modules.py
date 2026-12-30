# Ikony broni i wyposażenia 40x40 na okrągłe znaczniki przy żyrokompasie -> data/modules.png (kolejność jak MODS w js/main.js)
import bpy,math,os,sys,random
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector as V,Matrix as M
import numpy as np
from PIL import Image
from models import G,HULL,DARK,MID,RED,TEAL,YEL,WHITE,ORG,BLACK
import ships as Z
here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));S=40;random.seed(5)
ST=(150,158,172);CY=(110,225,255);BR=(206,150,84)
def tarcza(g): # tarcza herbowa z metalową obręczą
  sec=lambda k,z:[(x*k,y*k,z) for x,y in((-1,1),(-.5,1.12),(0,1.2),(.5,1.12),(1,1),(1,.1),(.8,-.6),(.42,-1.05),(0,-1.35),(-.42,-1.05),(-.8,-.6),(-1,.1))]
  g.loft([sec(1.12,-.2),sec(1.12,.08),sec(1,.16)],lambda k,i:ST);g.loft([sec(.9,.1),sec(.8,.3),sec(.3,.46)],lambda k,i:(70,150,230),True);g.box((0,-.05,.45),(.12,1.7,.1),CY,.02,.6);g.box((0,.35,.42),(1.3,.12,.1),CY,.02,.6)
def wzmacniacz(g):
  g.cyl((0,0,0),1.05,1.05,.5,DARK,20,'z')
  for i in range(6):
    a=i*math.pi/3;g.box((math.cos(a)*1.0,math.sin(a)*1.0,.05),(.5,.34,.7),ST,.08,rot=M.Rotation(a,4,'Z'))
  g.torus((0,0,.25),.68,.12,(70,150,230),24,8);g.dome((0,0,.2),.4,CY,16,1);g.cyl((0,0,.28),.42,.42,.2,CY,16,'z',.8)
def chlodzenie(g): # radiator z wentylatorem
  for i in range(7): g.box((0,0,-.75+i*.2),(2.2,2.2,.09),ST,.02)
  g.box((0,0,.62),(2.3,2.3,.24),DARK,.08);g.cyl((0,0,.76),.96,.96,.08,BLACK,24,'z')
  for i in range(7):
    a=i*math.tau/7;g.box((math.cos(a)*.52,math.sin(a)*.52,.84),(.74,.3,.06),CY,.02,.15,rot=M.Rotation(a+.5,4,'Z')@M.Rotation(.4,4,'X'))
  g.cyl((0,0,.88),.24,.24,.18,WHITE,14,'z')
def ecm(g): # antena zakłócacza
  g.cyl((0,-1,0),.7,.85,.4,DARK,16);g.cyl((0,-.4,0),.2,.26,1,ST,10)
  for k,(y,r) in enumerate(((.05,.95),(.5,.72),(.92,.46))): g.torus((0,y,0),r,.09,(170,110,255) if k%2==0 else ST,28,8,axis='y');g.cyl((0,y,0),.16,.16,.16,DARK,10)
  g.cyl((0,.6,0),.08,.1,1.2,ST,8);g.dome((0,1.2,0),.2,(200,140,255),12,1);g.cyl((0,1.22,0),.2,.2,.1,(210,150,255),12,'y',1)
def analizator(g): # celownik
  g.torus((0,0,0),.95,.13,ST,32,8);g.cyl((0,0,-.12),.86,.86,.1,(20,60,64),28,'z')
  g.torus((0,0,0),.48,.05,(110,255,190),24,6)
  for a in range(4):
    r=M.Rotation(a*math.pi/2,4,'Z');g.box(r@V((.98,0,.06)),(.62,.13,.14),(255,120,70),.02,.5,rot=r)
  g.box((0,0,.06),(.16,.16,.1),(255,140,80),.02,1)
def sledzenie(g): # głowica na przegubie z falami sygnału
  g.cyl((0,-1.05,0),.62,.8,.3,DARK,16);g.box((-.52,-.45,0),(.16,1.1,.4),ST,.04);g.box((.52,-.45,0),(.16,1.1,.4),ST,.04);g.dome((0,-.3,0),.5,DARK,16);g.cyl((0,-.1,.0),.5,.5,.5,ST,18,'z');g.cyl((0,-.1,.32),.4,.4,.16,BLACK,18,'z');g.cyl((0,-.1,.42),.24,.24,.1,(255,210,70),14,'z',1)
  for r in(.72,1.06):
    for i in range(9): a=math.radians(38+i*13);g.box((math.cos(a)*r,-.1+math.sin(a)*r,.1),(r*.25,.12,.14),(255,200,70),.02,.7,rot=M.Rotation(a+math.pi/2,4,'Z'))
def naped(g): # silnik: korpus, dysza i płomień
  g.cyl((0,.85,0),.62,.44,.6,ST,20);g.cyl((0,.4,0),.7,.7,.36,DARK,20);g.torus((0,.4,0),.72,.09,ORG,28,8,axis='y')
  for i in range(8):
    a=i*math.tau/8;g.box((math.cos(a)*.66,.85,math.sin(a)*.66),(.14,.66,.14),DARK,.03)
  g.cyl((0,-.16,0),.92,.5,.8,ST,24);g.torus((0,-.56,0),.9,.1,(196,204,216),30,8,axis='y')
  g.cyl((0,-.78,0),.5,.76,.5,(70,160,255),18,'y',1);g.cyl((0,-1.2,0),.06,.42,.6,(190,235,255),16,'y',1)
def kondensator(g): # ogniwo z biegunami i błyskawicą
  g.cyl((0,-.1,0),.86,.86,1.7,(40,120,78),24);g.cyl((0,-1.0,0),.94,.94,.24,DARK,24);g.cyl((0,.8,0),.94,.94,.24,DARK,24)
  for x in(-.4,.4): g.cyl((x,1.1,0),.17,.17,.4,(230,180,90),12)
  L=[(.3,.62),(-.42,-.12),(-.02,-.12),(-.3,-.86),(.44,.06),(.04,.06)]
  for a,b in((0,1),(1,2),(2,3),(3,4),(4,5),(5,0)):
    (x,y),(u,v)=L[a],L[b];g.box(((x+u)/2,(y+v)/2-.02,.98),(math.hypot(u-x,v-y)+.1,.2,.1),(255,236,110),.02,1,rot=M.Rotation(math.atan2(v-y,u-x),4,'Z'))
  g.box((.02,-.02,.98),(.3,.5,.1),(255,236,110),.02,1)
def autopilot(g): # koło sterowe
  g.torus((0,0,0),.85,.14,BR,32,8);g.cyl((0,0,0),.3,.3,.3,DARK,14,'z');g.cyl((0,0,.18),.18,.18,.1,(120,255,170),12,'z',.9)
  for i in range(8):
    r=M.Rotation(i*math.pi/4,4,'Z');g.box(r@V((.68,0,0)),(1.0,.12,.12),BR,.02,rot=r);g.box(r@V((1.16,0,0)),(.3,.18,.18),(236,196,130),.05,rot=r)
def zbiornik(g):
  g.cyl((0,-.05,0),.78,.78,1.6,(196,70,46),20);g.dome((0,.74,0),.78,(214,90,60),20,.5);g.cyl((0,-.95,0),.86,.86,.24,DARK,20)
  for y in(-.45,.4): g.cyl((0,y,0),.83,.83,.14,ST,20)
  g.cyl((0,1.2,0),.18,.18,.24,ST,10);g.box((0,1.32,0),(.6,.1,.14),YEL);g.box((.12,-.02,.78),(.5,.5,.08),WHITE,.03);g.box((.12,-.02,.83),(.18,.32,.05),(60,90,150),.02)
def czerpak(g): # lej z wirnikiem
  g.cyl((0,0,.35),1.15,.66,.9,ST,24,'z') if 0 else g.torus((0,0,.6),1.0,.17,ST,30,8)
  g.cyl((0,0,.1),.62,.98,.9,(120,86,150),24,'z');g.cyl((0,0,.58),.86,.86,.06,BLACK,24,'z')
  for i in range(9):
    a=i*math.tau/9;g.box((math.cos(a)*.48,math.sin(a)*.48,.64),(.74,.2,.06),(236,140,200),.02,.35,rot=M.Rotation(a,4,'Z')@M.Rotation(.5,4,'X'))
  g.cyl((0,0,.7),.22,.12,.3,WHITE,14,'z');g.cyl((0,0,-.7),.5,.6,.8,DARK,16,'z')
def kolektor(g): # kolektor słoneczny: płaty i świecące jądro
  for i in range(6):
    r=M.Rotation(i*math.pi/3,4,'Z');g.box(r@V((.86,0,-.05)),(.72,.62,.08),(44,70,150),.02,.08,rot=r);g.box(r@V((.86,0,0)),(.72,.06,.06),ST,rot=r);g.box(r@V((1.24,0,0)),(.08,.66,.12),ST,.02,rot=r)
  g.cyl((0,0,.05),.44,.44,.3,DARK,18,'z');g.dome((0,0,.1),.36,(255,210,90),16,1);g.cyl((0,0,.24),.32,.32,.14,(255,220,110),16,'z',1)
def wiertnica(g): # świder
  g.box((0,1.0,0),(1.2,.6,1.0),YEL,.12);g.cyl((0,.6,0),.46,.5,.3,DARK,16)
  for i in range(7): g.cyl((0,.38-i*.24,0),.62-i*.08,.48-i*.08,.17,ST if i%2 else (196,204,216),16)
  g.cyl((0,-1.28,0),.02,.1,.3,WHITE,10);g.box((.3,1.05,.52),(.3,.2,.06),(255,140,60),0,1)
def sonda(g): # talerz radaru
  g.cyl((0,-1.05,0),.6,.8,.3,DARK,16);g.cyl((0,-.6,0),.14,.2,.8,ST,10);R=M.Rotation(-.55,4,'X')
  import bmesh
  for k,(r0,r1,z,c) in enumerate(((.2,.66,.0,WHITE),(.66,1.02,.2,WHITE),(1.02,1.08,.36,TEAL))):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=k==0,segments=24,radius1=r0,radius2=r1,depth=.22);g.bm(bm,M.Translation((0,.1,0))@R@M.Translation((0,0,z)),c)
  bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=8,radius1=.06,radius2=.06,depth=.9);g.bm(bm,M.Translation((0,.1,0))@R@M.Translation((0,0,.5)),ST)
  bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.17);g.bm(bm,M.Translation((0,.1,0))@R@M.Translation((0,0,1)),(110,255,190),1)
def rafineria(g): # kadź z roztopionym metalem
  g.cyl((0,-.2,0),.72,.98,1.5,(104,98,104),20);g.torus((0,.56,0),.98,.12,ST,28,8,axis='y');g.cyl((0,.52,0),.88,.88,.12,(255,150,50),20,'y',1);g.cyl((0,-1.02,0),.9,.9,.2,DARK,20)
  for x in(-1.08,1.08): g.box((x,.1,0),(.22,.7,.4),YEL,.05)
  g.box((0,.35,1.0),(.36,.3,.3),ST,.04);g.box((0,-.25,1.02),(.2,1.0,.1),(255,170,70),.02,.9)
def chwytak(g): # szpony
  g.cyl((0,.95,0),.42,.5,.5,YEL,14);g.cyl((0,.55,0),.6,.6,.3,DARK,14)
  for i in range(3):
    a=i*math.tau/3+.52;R=M.Rotation(-a,4,'Y')
    for c,d,t,col in(((.72,.25,0),(.26,.8,.3),.75,ST),((1.0,-.35,0),(.24,.8,.28),-.05,ST),((.72,-.95,0),(.2,.72,.24),-.85,(236,196,80))): g.box(R@V(c),d,col,.05,rot=R@M.Rotation(t,4,'Z'))
def kabina(g): # fotel
  g.box((0,-.35,.15),(1.3,.36,1.2),(60,110,170),.12);g.box((0,.5,-.45),(1.2,1.6,.34),(60,110,170),.14,rot=M.Rotation(-.16,4,'X'));g.box((0,1.2,-.5),(.76,.4,.36),(236,236,226),.1)
  for x in(-.76,.76): g.box((x,-.02,.1),(.2,.24,1.1),DARK,.05)
  g.box((0,-.8,0),(.5,.6,.5),ST,.04);g.box((0,-1.12,0),(1.2,.14,1.1),DARK,.04)
def zycie(g): # serce w szklanej kopule
  g.cyl((0,-1,0),1.0,1.1,.3,DARK,20);g.cyl((0,-.78,0),.9,.9,.12,(120,255,170),20,'y',.7)
  for x in(-.36,.36): g.cyl((x,.42,0),.5,.5,.5,(232,64,72),18,'z')
  g.box((0,.12,0),(.92,.92,.5),(232,64,72),.03,rot=M.Rotation(math.pi/4,4,'Z'));g.box((0,.2,.3),(.18,.7,.08),WHITE,.01,.4);g.box((0,.2,.3),(.7,.18,.08),WHITE,.01,.4)
def naprawa(g): # klucz na kole zębatym
  for i in range(10):
    r=M.Rotation(i*math.tau/10,4,'Z');g.box(r@V((.98,0,-.2)),(.34,.32,.3),(126,132,146),.03,rot=r)
  g.torus((0,0,-.2),.74,.2,(126,132,146),28,6);R=M.Rotation(.78,4,'Z')
  g.box(R@V((0,-.1,.2)),(.32,1.9,.2),ORG,.06,rot=R)
  for x in(-.28,.28): g.box(R@V((x,1.08,.2)),(.22,.56,.22),ORG,.05,rot=R)
  g.box(R@V((0,.8,.2)),(.76,.26,.22),ORG,.05,rot=R);g.torus(R@V((0,-1.05,.2)),.26,.12,ORG,18,6)
def kapsula(g):
  g.cyl((0,-.25,0),.95,.6,1.3,WHITE,18);g.dome((0,.4,0),.6,(226,120,50),18,.8);g.cyl((0,-1,0),1.0,.95,.22,DARK,18);g.cyl((0,-.6,0),.9,.86,.16,ORG,18);g.cyl((0,-.02,.6),.26,.26,.2,ST,14,'z');g.cyl((0,-.02,.72),.18,.18,.06,(140,225,255),14,'z',.8)
  for i in range(3):
    a=i*2.1+.4;g.box((math.cos(a)*.95,-1.1,math.sin(a)*.95),(.22,.36,.22),ST,.03)
def gun(n):
  def f(g):
    q=getattr(Z,'w_'+n)()[0];g.f=q.f;g.gun=1
  return f
L=[gun(n) for n in('laser','laser2','laser3','gornik','gornik2','gornik3','dzialko','rakiety','jon','plazma')]+[tarcza,wzmacniacz,chlodzenie,ecm,analizator,autopilot,zbiornik,czerpak,kolektor,wiertnica,sonda,rafineria,chwytak,kabina,zycie,naprawa,kapsula,sledzenie,naped,kondensator]
def render(fn):
  g=G();fn(g);d=V((-.62,.5,-.6)) if hasattr(g,'gun') else V((.36,.42,1));d.normalize()
  bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;vs=[];fs=[]
  for p,c,w in g.f: fs.append(tuple(range(len(vs),len(vs)+len(p))));vs+=[tuple(v) for v in p]
  x=V((0,1,0)).cross(d).normalized();y=d.cross(x);A=[(V(v).dot(x),V(v).dot(y),V(v).dot(d)) for v in vs];lo=[min(a[i] for a in A) for i in range(3)];hi=[max(a[i] for a in A) for i in range(3)];c=x*(lo[0]+hi[0])/2+y*(lo[1]+hi[1])/2+d*(lo[2]+hi[2])/2
  sz=max(hi[0]-lo[0],hi[1]-lo[1])*1.06;k=2.2/sz;vs=[tuple((V(v)-c)*k) for v in vs]
  me=bpy.data.meshes.new('k');me.from_pydata(vs,[],fs);ca=me.color_attributes.new('col','FLOAT_COLOR','CORNER')
  for q in me.polygons:
    for l in q.loop_indices: ca.data[l].color=(*[(min(255,t)/255)**2.2 for t in g.f[q.index][1]],g.f[q.index][2])
  sc.collection.objects.link(bpy.data.objects.new('k',me));mt=bpy.data.materials.new('m');mt.use_nodes=True;nt=mt.node_tree;b=nt.nodes['Principled BSDF'];a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='col'
  nt.links.new(a.outputs[0],b.inputs['Base Color']);nt.links.new(a.outputs[0],b.inputs['Emission Color']);nt.links.new(a.outputs[1],b.inputs['Emission Strength']);b.inputs['Roughness'].default_value=.32;b.inputs['Metallic'].default_value=.35;me.materials.append(mt)
  def add(o,loc):
    o=bpy.data.objects.new('o',o);o.location=loc;z=V(loc).normalized();X=V((0,1,0)).cross(z).normalized();o.rotation_euler=M((X,z.cross(X),z)).transposed().to_euler();sc.collection.objects.link(o)
    return o
  P=lambda a,b_,e:x*a+y*b_+d*e
  for loc,e,co in((P(-3,4,3.4),420,(1,.93,.82)),(P(4,1,1.2),230,(.5,.75,1)),(P(1,-3,4),70,(.8,.8,1))): l=bpy.data.lights.new('a','AREA');l.size=1.6;l.energy=e;l.color=co;add(l,loc)
  w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.2,.22,.3,1);sc.world=w
  cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=2.36;sc.camera=add(cam,d*8)
  r=sc.render;r.engine='CYCLES';r.resolution_x=r.resolution_y=S;r.film_transparent=True;r.filter_size=.7;sc.cycles.samples=96;sc.cycles.use_denoising=False;sc.view_settings.view_transform='Standard';r.filepath='/tmp/mod.png';r.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True)
  a=np.asarray(Image.open('/tmp/mod.png')).astype(float);al=a[...,3]>110;o=np.clip((np.round(a[...,:3]/255*22)/22-.5)*1.12+.52,0,1)*255
  q=np.pad(al,1);ed=(q[:-2,1:-1]|q[2:,1:-1]|q[1:-1,:-2]|q[1:-1,2:])&~al;o[ed]=(6,9,15);return np.dstack([o,(al|ed)*255]).astype(np.uint8)
if __name__=='__main__':
  # nazwy ikon w argumentach: tylko one, reszta z poprzedniego pliku
  N=sys.argv[1:];old=np.asarray(Image.open(here+'/data/modules.png').convert('RGBA')) if N else None
  im=np.concatenate([render(f) if not N or f.__name__ in N else old[:,i*S:i*S+S] for i,f in enumerate(L)],1);Image.fromarray(im).save(here+'/data/modules.png')
  b=Image.new('RGBA',(im.shape[1],S),(30,38,48,255));b.alpha_composite(Image.fromarray(im));n=9;o=Image.new('RGB',(S*n*3,S*3*3))
  for i in range(len(L)): o.paste(b.crop((i*S,0,i*S+S,S)).resize((S*3,S*3),0).convert('RGB'),(i%n*S*3,i//n*S*3))
  o.save('/tmp/mod_sheet.png')
