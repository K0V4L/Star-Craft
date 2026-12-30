# Ikony towarów 28x28 renderowane w Cycles i sprowadzone do palety gry -> data/goods.png (kolejność jak w js/trade.js)
import bpy,math,random,os,sys
from mathutils import Vector as V,Matrix as M
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from models import G,HULL,DARK,MID,RED,TEAL,YEL,WHITE,ORG
from palette import P
here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));random.seed(3);S=28
def rock(g,c,r,col,sq=1,sub=1,j=.25):
  import bmesh
  bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r)
  for v in bm.verts: v.co*=1+random.uniform(-j,j)
  g.bm(bm,M.Translation(c)@M.Diagonal((1,sq,1,1)),col,0,.12)
def crystal(g,c,r,h,col,tilt=(0,0),gl=.15):
  R=M.Rotation(tilt[0],4,'X')@M.Rotation(tilt[1],4,'Z');import bmesh
  for y0,r0,r1,hh in((h*.35,r,r,h*.7),(h*.85,r,.01,h*.3)):
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=6,radius1=r0,radius2=r1,depth=hh);g.bm(bm,M.Translation(c)@R@M.Translation((0,y0,0))@M.Rotation(-math.pi/2,4,'X'),col,gl,.1)
def woda(g):
  g.cyl((0,.95,0),.72,.72,1.5,(70,160,220),14,glow=.12);g.cyl((0,.1,0),.82,.82,.25,HULL,14);g.cyl((0,1.8,0),.82,.6,.3,HULL,14);g.cyl((0,2.05,0),.25,.25,.25,RED,8);g.cyl((0,.95,0),.76,.76,.14,WHITE,14)
def zywnosc(g):
  g.box((0,.45,0),(1.9,.9,1.4),(190,130,70),.05);g.box((0,.45,.72),(1.9,.14,.04),(130,84,48))
  for x,z,c in((-.55,-.2,(210,60,40)),(.05,.15,(110,170,60)),(.6,-.15,(236,170,50)),(-.1,-.45,(210,60,40)),(.45,.35,(120,180,70)),(-.55,.38,(236,170,50))): rock(g,(x,1.02,z),.34,c,1,2,.04)
def ruda(g):
  for c,r in(((-.55,.5,0),.62),((.5,.45,.2),.55),((0,1.1,-.1),.6),((.1,.35,.75),.4)): rock(g,c,r,(140,92,76))
  for c in((-.45,.95,.45),(.65,.8,.55),(.15,1.55,.35)): rock(g,c,.2,(236,150,80))
def siarka(g):
  g.cyl((0,.12,0),1.15,1.1,.24,DARK,14);g.cyl((0,.8,0),1.05,.12,1.2,(240,206,60),12,jit=.1);rock(g,(.75,.4,.6),.26,(250,220,90));rock(g,(-.7,.4,.65),.2,(250,220,90))
def tkaniny(g):
  for x,y,c in((-.5,.45,RED),(.5,.45,TEAL),(0,1.3,(220,180,120))):
    g.cyl((x,y,0),.45,.45,1.7,c,14,'z');g.cyl((x,y,.86),.16,.16,.06,(110,80,60),8,'z');g.torus((x,y,.86),.3,.03,WHITE,14,4)
def metale(g):
  for x,y,z in((-.6,.25,0),(.6,.25,0),(0,.75,0)): g.box((x,y,z),(1.05,.46,1.9),(168,184,204),.03,taper=.75)
def szklo(g):
  for c,r,h,t in(((0,0,0),.42,2,(0,.1)),((-.6,0,.2),.32,1.4,(.2,.45)),((.6,0,.1),.34,1.5,(.1,-.45)),((.1,0,.6),.26,1,(.5,-.1))): crystal(g,c,r,h,(88,52,128),t,.1)
def maszyny(g):
  n=9
  for i in range(n):
    a=i/n*math.tau;R=M.Rotation(a,4,'Z');g.box(V((0,1,0))+R@V((.95,0,0)),(.4,.36,.5),(200,140,70),.03,rot=R)
  g.cyl((0,1,0),.85,.85,.46,(200,140,70),18,'z');g.cyl((0,1,.25),.5,.5,.1,MID,14,'z');g.cyl((0,1,.32),.2,.2,.12,DARK,8,'z')
def hel(g):
  for x in(-.55,.55):
    g.cyl((x,.9,0),.45,.45,1.5,(120,230,255),12,glow=.35)
    for y in(.12,.9,1.68): g.cyl((x,y,0),.5,.5,.18,MID,12)
    g.dome((x,1.75,0),.45,HULL,12,.6)
def leki(g):
  g.box((0,.8,0),(2,1.4,.9),WHITE,.08);g.box((0,.8,.47),(.8,.26,.06),RED);g.box((0,.8,.47),(.26,.8,.06),RED);g.box((0,1.62,0),(.7,.14,.2),MID,.03)
  for x in(-.7,.7): g.box((x,1.2,.47),(.16,.3,.06),MID)
def elektronika(g):
  g.box((0,.25,0),(2.1,.16,2.1),(40,120,84),.02);g.box((0,.5,0),(1.05,.36,1.05),(48,46,60),.04);g.box((0,.7,0),(.5,.04,.5),(120,255,220),0,.8)
  for i in range(4):
    for s in(1,-1): g.box((-.6+i*.4,.36,s*.75),(.14,.08,.42),YEL);g.box((s*.75,.36,-.6+i*.4),(.42,.08,.14),YEL)
def optyka(g):
  for c,r,h,t in(((0,0,0),.4,2.1,(0,-.06)),((-.62,0,.1),.3,1.4,(.1,.4)),((.6,0,.2),.3,1.3,(.15,-.42)),((0,0,.6),.24,.9,(.5,.1))): crystal(g,c,r,h,(130,240,226),t,.3)
def sztuka(g):
  g.box((0,.2,0),(1.3,.4,1.3),(120,90,140),.05);prof=[(.3,.4),(.55,.9),(.62,1.3),(.3,1.75),(.42,2.05)]
  for(a,y),(b,z) in zip(prof,prof[1:]): g.cyl((0,(y+z)/2,0),a,b,z-y,(230,180,70),14)
  g.torus((0,1.25,0),.62,.07,RED,18,5,axis='y')
  for s in(1,-1): g.torus((s*.6,1.45,0),.26,.06,(230,180,70),12,5)
def zwierzeta(g): # zagroda: łaciata krowa w skrzyni ze szczeblami
  g.box((0,.12,0),(2.1,.24,1.5),(150,104,60),.03);g.box((0,.95,-.1),(1.15,.62,.6),WHITE,.12)
  for x,y,z,w in((-.25,1.1,.21,.36),(.3,.88,.21,.3)): g.box((x,y,z),(w,.3,.04),DARK,.02)
  for x in(-.42,.42):
    for z in(-.3,.1): g.box((x,.45,z),(.16,.5,.16),WHITE)
  g.box((.78,1.35,-.05),(.46,.46,.42),WHITE,.08);g.box((1.0,1.24,-.05),(.16,.24,.34),(226,150,150),.04);g.box((.7,1.62,.22),(.12,.12,.12),DARK);g.box((.7,1.62,-.3),(.12,.12,.12),DARK);g.box((.9,1.45,.17),(.08,.08,.06),DARK)
  for x in(-.95,.95): g.box((x,.6,.7),(.14,1,.14),(190,130,70),.02)
  for y in(.42,): g.box((0,y,.72),(2.05,.16,.1),(190,130,70),.02)
def rzadkie(g): # sztabki o różnych barwach na skale
  rock(g,(0,.35,0),.95,(96,88,104),.5)
  for c,col,t in(((-.5,.95,.1),(214,120,190),.3),((.45,.9,.25),(120,214,170),-.25),((.05,1.45,-.1),(238,206,120),.1),((.1,.8,.75),(150,150,238),.5)): g.box(c,(.62,.42,.5),col,.06,.12,rot=M.Rotation(t,4,'Z')@M.Rotation(t*2,4,'Y'))
def platyna(g): # zwój drutu i dwa krążki
  for y,r in((.14,.95),(.42,.95),(.7,.95)): g.torus((0,y,0),r-.2,.17,(206,216,232) if y!=.42 else (150,164,190),20,6,axis='y')
  g.cyl((0,.3,0),.3,.3,.6,(236,206,120),12);g.cyl((.0,1.25,.1),.62,.62,.2,(228,234,244),16,'z');g.cyl((0,1.25,.23),.36,.36,.06,(236,206,120),14,'z')
# rudy: ta sama bryła skały, inna barwa żył i kształt; gazy: butle z barwnym paskiem
def ore(base,vein,gl=0,n=3,cr=False):
  def f(g):
    for c,r in(((-.5,.5,0),.66),((.55,.42,.15),.52),((.02,1.05,-.1),.6),((.05,.36,.78),.42)): rock(g,c,r,base)
    for i,c in enumerate(((-.5,.98,.42),(.68,.8,.5),(.12,1.52,.32),(-.05,.62,1.08),(-.92,.7,.4))[:n+2]):
      if cr: crystal(g,(c[0],c[1]-.15,c[2]),.17,.62,vein,(.5*math.sin(i*2),.6*math.cos(i*2)),gl)
      else: rock(g,c,.27,vein,1,1,.15)
  return f
zelazo=ore((120,66,54),(206,96,56));miedz=ore((96,92,88),(70,184,140));tytan=ore((78,88,120),(170,190,236),0,3,True);uran=ore((74,80,70),(170,240,70),.5,3,True);zloto=ore((112,100,96),(252,206,70),.15)
def butla(col,glow=.1,big=True):
  def f(g):
    for x,z,h in(((-.5,0,1.5),(.5,.1,1.2)) if big else((-.62,-.1,1.35),(.62,-.1,1.35),(0,.45,1.05))):
      r=.5 if big else .4
      g.cyl((x,h/2+.1,z),r,r,h,HULL,14);g.cyl((x,h*.55,z),r+.03,r+.03,h*.42,col,14,glow=glow);g.cyl((x,.1,z),r+.06,r+.06,.2,DARK,14);g.dome((x,h+.1,z),r,HULL,12,.6);g.cyl((x,h+.45,z),.13,.13,.26,MID,8);g.box((x,h+.6,z),(.36,.1,.12),RED)
  return f
def balon(col,glow=.1): # kulisty zbiornik na stojaku
  def f(g):
    g.cyl((0,.12,0),.85,.95,.24,DARK,14)
    for i in range(4):
      a=i*math.pi/2+.4;g.box((math.cos(a)*.72,.5,math.sin(a)*.72),(.12,.8,.12),MID)
    g.dome((0,1.1,0),.85,col,16,1);g.cyl((0,1.05,0),.9,.9,.16,WHITE,16);g.cyl((0,.75,0),.62,.85,.5,col,16,glow=glow);g.cyl((0,2,0),.16,.16,.24,MID,8);g.box((0,2.12,0),(.4,.1,.12),RED)
  return f
wodor=balon((236,120,140));metan=butla((250,150,60));amoniak=balon((110,214,120));ksenon=butla((60,110,240),.15,False)
kobalt=ore((74,76,96),(70,110,236),.1);lit=ore((128,116,112),(250,196,214),.1);srebro=ore((86,92,104),(232,240,250),.12);iryd=ore((66,58,84),(186,120,246),.35,3,True)
def diamenty(g):
  rock(g,(0,.4,0),.95,(70,66,82),.55)
  for c,r,h,t in(((0,.45,0),.42,1.5,(0,.05)),((-.6,.4,.25),.28,1,(.1,.5)),((.6,.4,.2),.3,1.05,(.1,-.5)),((.1,.4,.7),.22,.8,(.5,-.1))): crystal(g,c,r,h,(206,244,255),t,.35)
neon=butla((255,96,50),.45);krypton=butla((206,196,255),.35,False);tryt=balon((90,255,150),.6)
L=[woda,zywnosc,ruda,siarka,tkaniny,metale,szklo,maszyny,hel,leki,elektronika,optyka,sztuka,zwierzeta,rzadkie,platyna,zelazo,miedz,tytan,uran,zloto,wodor,metan,amoniak,ksenon,kobalt,lit,srebro,iryd,diamenty,neon,krypton,tryt]
def render(fn):
  g=G();fn(g);bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;vs=[];fs=[]
  for p,c,w in g.f: fs.append(tuple(range(len(vs),len(vs)+len(p))));vs+=[tuple(v) for v in p]
  me=bpy.data.meshes.new('k');me.from_pydata(vs,[],fs);ca=me.color_attributes.new('col','FLOAT_COLOR','CORNER')
  for q in me.polygons:
    for l in q.loop_indices: ca.data[l].color=(*[(x/255)**2.2 for x in g.f[q.index][1]],g.f[q.index][2])
  sc.collection.objects.link(bpy.data.objects.new('k',me));mt=bpy.data.materials.new('m');mt.use_nodes=True;nt=mt.node_tree;b=nt.nodes['Principled BSDF'];a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='col'
  nt.links.new(a.outputs[0],b.inputs['Base Color']);nt.links.new(a.outputs[0],b.inputs['Emission Color']);nt.links.new(a.outputs[1],b.inputs['Emission Strength']);b.inputs['Roughness'].default_value=.4;me.materials.append(mt)
  def add(d,loc,to):
    o=bpy.data.objects.new('o',d);o.location=loc;z=(V(loc)-V(to)).normalized();x=V((0,1,0)).cross(z).normalized();o.rotation_euler=M((x,z.cross(x),z)).transposed().to_euler();sc.collection.objects.link(o);return o
  for loc,e,c in(((-3,4.5,3),330,(1,.92,.78)),((4,1.5,-2),160,(.5,.75,1)),((3,2,4),60,(.8,.75,1))): l=bpy.data.lights.new('a','AREA');l.size=1.5;l.energy=e;l.color=c;add(l,loc,(0,.8,0))
  w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.16,.17,.26,1);sc.world=w
  cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=2.95;sc.camera=add(cam,(2.6,3.6,6),(0,.95,0))
  r=sc.render;r.engine='CYCLES';r.resolution_x=r.resolution_y=S;r.film_transparent=True;r.filter_size=.5;sc.cycles.samples=96;sc.cycles.use_denoising=False;sc.view_settings.view_transform='Standard';r.filepath='/tmp/ic.png';r.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True)
  a=np.asarray(Image.open('/tmp/ic.png')).astype(float);al=a[...,3]>120;pal=np.array(P,float);d=(((a[:,:,None,:3]-pal[None,None])*np.array([.55,.75,.42]))**2).sum(-1);o=pal[d.argmin(-1)].astype(np.uint8)
  p=np.pad(al,1);ed=(p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:])&~al;o[ed]=P[72];return np.dstack([o,((al|ed)*255).astype(np.uint8)])
im=np.concatenate([render(f) for f in L],1);Image.fromarray(im).save(here+'/data/goods.png')
b=Image.new('RGBA',(im.shape[1],S),(42,40,56,255));b.alpha_composite(Image.fromarray(im));b=b.resize((S*len(L)*4,S*4),0);o=Image.new('RGB',(S*7*4,S*8));o.paste(b,(0,0));o.paste(b,(-S*7*4,S*4));o.save('/tmp/ic_sheet.png')
