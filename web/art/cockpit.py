# Kokpit rysowany w układzie 640x360, renderowany w Cycles w skali Q (docelowe piksele gry) i sprowadzony do palety gry.
import bpy,math,random,os,sys
from mathutils import Vector as V,Matrix as M
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from models import G,RED,TEAL,YEL,ORG
from palette import P as P0
P=[(8,17,22),(9,9,18),(14,11,21),(17,18,23),(18,18,23),(19,40,76),(22,11,20),(22,13,15),(23,7,6),(23,10,11),(23,19,19),(28,61,71),(36,78,123),(44,37,69),(49,110,115),(55,104,48),(56,60,75),(63,62,75),(63,127,168),(70,44,45),(73,37,60),(75,15,24),(75,38,32),(75,62,61),(76,38,19),(76,63,111),(77,157,151),(93,101,121),(95,142,74),(105,186,212),(107,106,121),(113,79,73),(117,197,181),(118,63,91),(121,31,31),(121,77,56),(121,106,101),(123,83,36),(131,145,165),(139,179,110),(154,153,165),(155,120,107),(162,95,122),(165,70,56),(165,122,86),(165,150,141),(168,134,63),(168,248,255),(172,237,215),(174,193,208),(195,164,146),(202,201,208),(204,136,156),(208,122,97),(208,171,128),(208,195,183),(212,186,105),(222,243,250),(235,211,195),(245,190,202),(250,186,160),(250,223,185),(250,240,230),(250,250,250),(255,237,168)]  # barwy pierwszego kokpitu, żeby kolejne rendery wyglądały tak samo
here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));random.seed(4)
W,H=640,360;OX,OY=80,480;FW,FH=W+2*OX,H+OY   # układ 640x360, obraz większy o margines (wysoki, bo na telefonie w pionie słupki sięgają daleko w górę)
Q=.7;LW,LH=FW/Q,FH/Q   # cały kokpit o 30% mniejszy (życzenie użytkownika 2026-12-26), środek dolnej krawędzi stoi w miejscu; LW x LH: ile układu mieści obraz
K=2*math.tan(math.radians(30))/H
# pulpit bez dolnego paska przełączników (życzenie użytkownika 2026-12-26): boki obniżone o SH, środkowy ekran niższy o 8
SH=34;YO=SH;PS=[(231,332,41,23),(279,310,82,45),(368,332,41,23)]   # ekrany w pikselach gry, te same co PS w js/hud.js
SCR=[(320+(x-320)/Q,360+(y-360)/Q,w/Q,h/Q) for x,y,w,h in PS]   # te same ekrany w układzie rysunku
def at(x,y,z=-1.): return V(((x-W/2)*K*-z,(H/2-y-YO)*K*-z,z))   # YO: przesunięcie w dół rysowanej części
g=G();A=(96,100,114);B=(52,52,64);C=(168,164,158);D=(34,33,42);E=(120,124,136);PAD=(84,78,90);LEA=(92,60,48);BR=(196,150,70);CREAM=(206,198,180)
def slab(x0,y0,x1,y1,z,d,col,bev=.004,glow=0):
  a,b=at(x0,y0,z),at(x1,y1,z);g.box(((a.x+b.x)/2,(a.y+b.y)/2,z-d/2),(abs(b.x-a.x),abs(b.y-a.y),d),col,bev,glow)
px=lambda z=-1.: K*-z
def cylz(x,y,r,z,d,col,r2=None,n=20,glow=0): p=at(x,y,z);g.cyl((p.x,p.y,z-d/2),r*px(z),(r if r2 is None else r2)*px(z),d,col,n,'z',glow)
def screw(x,y,z=-.98,r=1.3): cylz(x,y,r,z,.01,C,n=8);slab(x-r*.7,y-.25,x+r*.7,y+.35,z+.002,.004,D,0)
def lamp(x,y,c,r=1.6,z=-.985,gl=1): cylz(x,y,r+.9,z,.012,D,n=10);cylz(x,y,r,z+.006,.014,c,n=10,glow=gl)
def knob(x,y,r,z=-.97,col=D,a=.6):
  cylz(x,y,r+1.4,z-.02,.01,E);cylz(x,y,r,z,.035,col,r*.86,14);cylz(x,y,r*.7,z+.004,.01,A,n=14)
  p=at(x,y,z+.012);g.box(p+V((math.sin(a)*r*.45*px(),math.cos(a)*r*.45*px(),0)),(.9*px(),r*.8*px(),.006),CREAM,0,.2,rot=M.Rotation(-a,4,'Z'))
def toggle(x,y,up,z=-1.0,tip=C):
  cylz(x,y,2.6,z,.012,E,n=6);cylz(x,y,1.6,z+.006,.01,D,n=10)
  p=at(x,y,z+.004);q=at(x,y+(-4.4 if up else 4.4),z+.045);tube([p,q],.9*px(),C,6);g.dome(q,1.35*px(),tip,8)
def tube(P,r,col,n=8):
  for p,q in zip(P,P[1:]):
    p,q=V(p),V(q);D_=q-p
    import bmesh
    bm=bmesh.new();bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r,depth=D_.length*1.06);g.bm(bm,M.Translation((p+q)/2)@D_.to_track_quat('Z','Y').to_matrix().to_4x4(),col)
def key(x0,y0,x1,y1,col=(70,72,84),z=-.985,gl=0): slab(x0-.6,y0-.6,x1+.6,y1+.6,z-.012,.01,D,0);slab(x0,y0,x1,y1,z,.022,col,.0022,gl)
def hazard(x0,y0,x1,y1,z,n=7):
  slab(x0,y0,x1,y1,z,.008,(34,32,30),0)
  for i in range(n):
    u=x0+(x1-x0)*i/n;w=(x1-x0)/n*.5;a,b=at(u,y1,z+.002),at(u+w,y0,z+.002);s_=w*.6*px(z)
    g.quad([a,a+V((w*px(z),0,0)),b+V((s_*.2,0,0)),b+V((-w*px(z)+s_*.2,0,0))],YEL)
# ---- pulpit ----
slab(-330,276,970,420,-1.07,.05,B)
# okap: miękka krawędź ze szwem, podniesiony daszek pośrodku
slab(40,261,250,270,-.94,.30,PAD,.012);slab(390,261,600,270,-.94,.30,PAD,.012);YO=8;slab(246,262,394,360,-.995,.16,B,.01);slab(232,254,408,266,-.93,.30,PAD,.014);YO=SH;slab(-330,268,60,276,-.96,.2,PAD,.01);slab(580,268,970,276,-.96,.2,PAD,.01)
for x in range(46,232,5): slab(x,264.2,x+2.6,264.9,-.928,.006,LEA if x%2 else CREAM,0)
for x in range(410,598,5): slab(x,264.2,x+2.6,264.9,-.928,.006,CREAM,0)
slab(130,270,246,281,-.99,.05,A,.003);slab(394,270,510,281,-.99,.05,A,.003)
YO=8
for x in range(240,404,5): slab(x,257.6,x+2.6,258.3,-.918,.006,CREAM,0)
slab(250,270,390,281,-.985,.05,A,.003);slab(262,268.6,378,270.4,-.955,.012,(255,150,60),.0005,.55)
YO=SH
for x0 in(134,388):
  slab(x0-1.5,268.6,x0+119.5,282.4,-.965,.02,E,.0015);slab(x0,270,x0+118,281,-.962,.012,(12,16,20),0)
YO=8
for x in(256,384): screw(x,275,-.96)
YO=SH
# wierzch okapu: nawiewy szyby, płyty z wkrętami, głośnik
def top(x0,x1,z0,z1,col,y=261,zf=-.94,h=.004):
  yy=at(0,y,zf).y+h/2;k=lambda x,z:(x-W/2)*K*-z
  a=[V((k(x0,z0),yy,z0)),V((k(x1,z0),yy,z0)),V((k(x1,z1),yy,z1)),V((k(x0,z1),yy,z1))];g.f.append((a,col,0))
for x0,x1 in((134,226),(414,506)):
  top(x0,x1,-.975,-1.16,(104,98,110))
  for i in range(11): top(x0+5+i*8,x0+10+i*8,-1.0,-1.13,D,h=.007)
YO=8
for x0,x1 in((238,304),(336,402)): 
  top(x0,x1,-.965,-1.15,(100,94,106),254,-.93);top(x0+3,x1-3,-.985,-1.0,D,254,-.93,.007);top(x0+3,x1-3,-1.03,-1.045,D,254,-.93,.007);top(x0+3,x1-3,-1.08,-1.095,D,254,-.93,.007)
# żyroskop na daszku
cylz(320,257,8.6,-.90,.05,E,n=24);cylz(320,257,7,-.893,.05,D,n=24);g.dome(at(320,257,-.895),6.2*px(),(40,92,120),16)
for a in range(0,360,30): slab(320+7.8*math.cos(math.radians(a))-.5,257+7.8*math.sin(math.radians(a))-.5,320+7.8*math.cos(math.radians(a))+.5,257+7.8*math.sin(math.radians(a))+.5,-.89,.006,CREAM,0)
slab(313,256.6,327,257.4,-.835,.004,(255,190,90),0,.7)
YO=0
# ramki ekranów: metal, gumowa uszczelka, wkręty i przyciski
for n,(x,y,w,h) in enumerate(SCR):
  for q in((x-6,y-5.5,x+w+6,y-1),(x-6,y+h+1,x+w+6,y+h+7.6),(x-6,y-3,x-1,y+h+3),(x+w+1,y-3,x+w+6,y+h+3)): slab(*q,-.972,.06,C if n!=1 else E,.0035)
  for q in((x-1.6,y-1.6,x+w+1.6,y),(x-1.6,y+h,x+w+1.6,y+h+1.6),(x-1.6,y,x,y+h),(x+w,y,x+w+1.6,y+h)): slab(*q,-.978,.05,D,0)
  slab(x,y,x+w,y+h,-1.02,.01,(8,14,18),0)
  for i in range(7 if n==1 else 4): key(x+(14 if n==1 else 5)+i*13.4,y+h+3,x+22.5+i*13.4,y+h+6,(96,98,112) if i!=(3 if n==1 else 1) else (214,118,48),-.962)
  for a_ in(x-3.4,x+w+3.4):
    for b_ in(y-3,y+h+5): screw(a_,b_,-.966,1.2)
for x in(256.4,383.6):
  for i in range(2): key(x-1.7,294+i*10,x+1.7,299.5+i*10,(88,90,104) if i%2 else (120,122,134),-.958)
# ---- panele boczne ----
YO=SH
def gauge(x,y,r):
  cylz(x,y,r+3.6,-.985,.03,E,n=32);cylz(x,y,r+2,-.975,.03,C,n=32);cylz(x,y,r,-.968,.03,(10,16,20),n=32)
  for a in(45,135,225,315): screw(x+(r+4.6)*math.cos(math.radians(a)),y+(r+4.6)*math.sin(math.radians(a)),-.978,1.1)
for s in(0,1):
  X=lambda x:x if s==0 else 640-x
  def sl(a,b,c,d,*r,**k): slab(min(X(a),X(c)),b,max(X(a),X(c)),d,*r,**k)
  # przy ekranie zegar na własnej płycie, dalej gładka płyta z nawiewem (życzenie użytkownika 2026-12-26: bez suwaków i klawiszy)
  sl(131,281.5,185,357,-1.02,.03,A,.005);gauge(X(158.6),301.7,14)
  for x in(134,182): screw(X(x),284.6,-1.0);screw(X(x),321,-1.0)
  sl(80,281.5,126.6,357,-1.02,.03,(80,84,98),.005)
  for x in(83,123.6): screw(X(x),284.6,-1.0);screw(X(x),321,-1.0)
  sl(88,289,119,316,-1.0,.012,D,.002)
  for i in range(5): sl(89.5,290.6+i*5,117.5,293.4+i*5,-.985,.02,(104,108,122),.003)
  # dalszy panel (szerokie okna)
  sl(-140,284,76,357,-1.03,.03,(80,84,98),.006);screw(X(72),289,-1.01);screw(X(72),352,-1.01)
  sl(40,288,70,318,-1.0,.03,D,.004)
  for i in range(3):
    for j in range(3): key(min(X(43+i*9),X(49+i*9)),291+j*9,max(X(43+i*9),X(49+i*9)),297+j*9,random.choice([(196,190,178),(120,122,134),TEAL,ORG]),-.98,random.choice([0,0,.4]))
  hazard(min(X(8),X(34)),289,max(X(8),X(34)),293,-1.0,6);sl(10,296,32,316,-.98,.04,(176,44,36),.006);cylz(X(21),306,6,-.95,.03,RED,5,18);
  for i in range(5): toggle(X(12+i*13),330,random.random()<.5,-1.0)
  for i in range(5): lamp(X(12+i*13),340,random.choice([(120,255,200),(255,170,60),(255,80,60)]),1.2,-1.0,random.choice([.15,.9]))
  for i in range(4): knob(X(14+i*16),350,4.4,a=random.uniform(-2,2))
  sl(-300,284,-144,357,-1.03,.03,A,.006);sl(-226,292,-156,350,-1.0,.03,(80,84,98),.005)
  for i in range(6): sl(-220,297+i*8.4,-162,301.4+i*8.4,-.985,.02,(104,108,122),.003)
  for x in(-148,-234): screw(X(x),289,-1.01);screw(X(x),352,-1.01)
  # skrajny panel: przepustnica i bezpieczniki
  sl(-52,288,-6,354,-1.0,.03,(66,68,82),.006);sl(-34,294,-24,346,-.985,.01,D,.001);tube([at(X(-29),322,-1.0),at(X(-29),314,-.9)],2*px(),C);p=at(X(-29),312,-.89);g.box(p,(22*px(),7*px(),.03),RED if s==0 else TEAL,.006)
  for i in range(5): slab(min(X(-48),X(-38)),297+i*10,max(X(-48),X(-38)),298+i*10,-.98,.006,CREAM,0);lamp(X(-13),298+i*10,[(120,255,200),(255,170,60)][i%2],1.4,-.985,.9 if i<3 else .15)
  sl(-130,290,-58,352,-1.0,.03,D,.005)
  for i in range(6):
    for j in range(5): key(min(X(-126+i*11),X(-118+i*11)),293+j*12,max(X(-126+i*11),X(-118+i*11)),301+j*12,random.choice([(120,122,134),(88,90,104),(196,190,178)]),-.98,random.choice([0,0,0,.3]))
# ---- wsporniki owiewki ----
def beam(p,q,w,d,col,bev=.006):
  p,q=V(p),V(q);m=(p+q)/2;D_=q-p;R=D_.to_track_quat('Y','Z').to_matrix().to_4x4();g.box(m,(w,D_.length,d),col,bev,rot=R)
for s in(0,1):
  X=lambda x:x if s==0 else 640-x
  T=lambda dx,y,z=-1.: at(X(112+dx-(280-y)*.17),y,z)       # punkt na wsporniku, dx w pikselach od osi
  ln=lambda dx,z,w,d,col,y0=284,y1=-850,bev=.003: beam(T(dx,y0,z),T(dx,y1,z),w*px(),d,col,bev)
  ln(0,-1.06,27,.05,B);ln(8.5,-1.03,8,.08,(118,122,136),bev=.008);ln(-9,-1.03,7,.07,(118,122,136),bev=.008);ln(13.4,-1.0,1.6,.05,D);ln(-13.6,-1.0,1.6,.05,D);ln(5.6,-.985,1,.02,C,bev=.001)
  # wiązka przewodów w kanale, opaski
  for dx,c,r,ph in((-3.4,ORG,1.25,0),(-.6,(40,40,50),1.5,1.7),(2.2,TEAL,1.05,3.1)):
    tube([T(dx+.7*math.sin(i*.9+ph),284-i*12,-1.0) for i in range(96)],r*px(),c,7)
  for y in range(262,-850,-34):
    beam(T(-6.4,y,-.975),T(5,y-1.6,-.975),3.2*px(),.02,E,.002)
    for dx in(-6,4.6): p=T(dx,y,-.963);g.cyl((p.x,p.y,p.z),.9*px(),.9*px(),.012,C,8,'z')
  for y in range(276,-850,-13):
    for dx in(9.6,-10): p=T(dx,y,-.985);g.cyl((p.x,p.y,p.z),1.05*px(),.7*px(),.014,C,8,'z')
  for y in range(250,-850,-41):                       # szczeliny płyt i otwory odciążające
    beam(T(5.4,y,-.988),T(12.4,y,-.988),1.1*px(),.01,D,0)
    for k_ in(10,16): p=T(9,y-k_,-.987);g.cyl((p.x,p.y,p.z),1.7*px(),1.7*px(),.006,D,10,'z')
  # uchwyt
  tube([T(9,196,-.98),T(12,192,-.93),T(12,150,-.93),T(9,146,-.98)],1.7*px(),(196,150,60),10)
  for y in(196,146): p=T(9,y,-.98);g.cyl((p.x,p.y,p.z),3*px(),2.6*px(),.02,E,10,'z')
  # skrzynka z kontrolkami i tabliczka
  p=T(0,226,-.965);g.box(p,(17*px(),25*px(),.05),(70,72,86),.006)
  for i,c in enumerate(((120,255,200),(255,170,60),(255,80,60)) if s==0 else ((255,170,60),(120,255,200),(120,200,255))): g.box(p+V((-3.6*px(),(7-i*7)*px(),.028)),(5*px(),3*px(),.01),c,.001,[1,.8,.35][i])
  for i in range(4): g.box(p+V((4.4*px(),(8-i*5)*px(),.028)),(4.6*px(),1.4*px(),.006),D)
  for dx in(-7,7):
    for dy in(-11,11): g.cyl((p.x+dx*px(),p.y+dy*px(),p.z+.026),.8*px(),.8*px(),.006,C,8,'z')
  # stopa wspornika i dolna rama okna
  q=at(X(112),277,-.96);g.box(q,(40*px(),13*px(),.08),A,.01)
  for dx in(-15,-5,5,15): g.cyl((q.x+dx*px(),q.y+1*px(),q.z+.042),1.6*px(),1.3*px(),.012,C,6,'z')
  beam(at(X(92),274,-1.08),at(X(-310),245,-.96),9*px(),.06,A);beam(at(X(60),266,-1.1),at(X(-320),-880,-.75),10*px(),.05,B);beam(at(X(64),266,-1.07),at(X(-316),-880,-.72),1.4*px(),.03,E,.001)
# ---- drobiazgi pilota: kaktus w doniczce i zdjęcie przypięte do wspornika ----
p=at(466,262,-.88);u=px(-.88);g.cyl(p+V((0,2.2*u,0)),2.8*u,3.8*u,5.4*u,(190,92,56),12);g.cyl(p+V((0,5.2*u,0)),4.3*u,4.3*u,1.4*u,(206,108,68),12);g.cyl(p+V((0,5.8*u,0)),3.4*u,3.4*u,.8*u,(70,46,36),12)
g.cyl(p+V((0,10*u,0)),2.3*u,2.1*u,8*u,(64,140,70),9);g.dome(p+V((0,14*u,0)),2.1*u,(76,156,80),9);tube([p+V((1.8*u,9*u,0)),p+V((4.4*u,9.4*u,0)),p+V((4.6*u,12.6*u,0))],1.15*u,(64,140,70),7);tube([p+V((-1.8*u,10.4*u,0)),p+V((-3.8*u,10.8*u,0)),p+V((-3.9*u,13*u,0))],1*u,(64,140,70),7);g.dome(p+V((0,15.8*u,0)),1.1*u,(240,130,170),7)
q=at(98,252,-.935);R=M.Rotation(.1,4,'Z');g.box(q,(15*px(),12*px(),.003),(232,226,210),0,.08,rot=R);g.box(q+V((0,.9*px(),.002)),(12.6*px(),8*px(),.003),(74,132,170),0,.1,rot=R);g.box(q+V((.3*px(),-1.4*px(),.004)),(12.4*px(),3*px(),.003),(90,136,72),0,.1,rot=R);g.cyl(q+V((3*px(),2.4*px(),.004)),1.4*px(),1.4*px(),.003,(255,214,110),10,'z',.3);g.box(q+V((-2.6*px(),-.2*px(),.005)),(2.6*px(),3.4*px(),.003),(190,70,56),0,.1,rot=R)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
vs=[];fs=[];cs=[];gl=[]
for p,c,w in g.f: fs.append(range(len(vs),len(vs)+len(p)));vs+=[tuple(v) for v in p];cs.append(c);gl.append(w)
me=bpy.data.meshes.new('k');me.from_pydata(vs,[],[tuple(f) for f in fs])
ca=me.color_attributes.new('col','FLOAT_COLOR','CORNER')
for poly in me.polygons:
  for l in poly.loop_indices: ca.data[l].color=(*[(x/255)**2.2 for x in cs[poly.index]],gl[poly.index])
ob=bpy.data.objects.new('k',me);sc.collection.objects.link(ob)
mt=bpy.data.materials.new('m');mt.use_nodes=True;nt=mt.node_tree;bs=nt.nodes['Principled BSDF'];at_=nt.nodes.new('ShaderNodeVertexColor');at_.layer_name='col'
nt.links.new(at_.outputs[0],bs.inputs['Base Color']);nt.links.new(at_.outputs[0],bs.inputs['Emission Color']);mm=nt.nodes.new('ShaderNodeMath');mm.operation='MULTIPLY';mm.inputs[1].default_value=2.2;nt.links.new(at_.outputs[1],mm.inputs[0]);nt.links.new(mm.outputs[0],bs.inputs['Emission Strength'])
bs.inputs['Metallic'].default_value=.35;bs.inputs['Roughness'].default_value=.42;me.materials.append(mt)
def area(loc,to,size,e,col):
  l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
area((-1.3,1.5,.1),(0,-.35,-1),.45,58,(1,.9,.74));area((1.5,.7,-.5),(.1,-.3,-1),.4,30,(.5,.76,1));area((0,.2,.6),(0,-.35,-1),1.4,20,(.92,.9,1))
YO=0
for x,y,w,h in SCR: area(at(x+w/2,y+h/2,-.93),at(x+w/2,y-60,-.9),.1,.3,(.3,1,.85))
w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.13,.14,.2,1);sc.world=w
cam=bpy.data.cameras.new('c');cam.sensor_fit='VERTICAL';cam.angle=2*math.atan(LH/2*K);cam.shift_y=(H/2-(H-LH/2))/LH;cam.clip_start=.01;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
r=sc.render;r.engine='CYCLES';r.resolution_x,r.resolution_y=FW,FH;r.film_transparent=True;r.filter_size=.6;sc.cycles.samples=220;sc.cycles.use_denoising=False;sc.view_settings.view_transform='Standard'
r.filepath='/tmp/cockpit_raw.png';r.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True)
a=np.asarray(Image.open(r.filepath)).astype(float);rgb=a[...,:3];al=a[...,3]>127
by=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
rgb=rgb+np.tile(by,(FH//4,FW//4))[...,None]*6
pal=np.array(P,float);w3=np.array([.55,.75,.42]);d=(((rgb[:,:,None]-pal[None,None])*w3)**2).sum(-1);o=pal[d.argmin(-1)].astype(np.uint8)
# czarny kontur na krawędzi szyby
pad=np.pad(al,1,mode='edge');edge=al&~(pad[:-2,1:-1]&pad[2:,1:-1]&pad[1:-1,:-2]&pad[1:-1,2:]);o[edge]=P0[6]
# tarcze zegarów, lampki i ekrany rysuje gra (współrzędne w pikselach gry, jak w js/hud.js)
yy,xx=np.mgrid[0:FH,0:FW]
for cx in(207,433): o[(xx-OX-cx)**2+(yy-OY-343)**2<9.4**2]=(10,18,24)
for x0 in(190,368): o[OY+321:OY+328,OX+x0:OX+x0+82]=(10,18,24)
for x,y,w_,h in PS: o[OY+y:OY+y+h,OX+x:OX+x+w_]=(10,18,24)
Image.fromarray(np.dstack([o,(al*255).astype(np.uint8)])).save(here+'/data/cockpit.png')
bg=Image.new('RGBA',(FW,FH),(60,90,150,255));bg.alpha_composite(Image.open(here+'/data/cockpit.png'));bg.resize((FW*2,FH*2),0).save('/tmp/cockpit.png')
