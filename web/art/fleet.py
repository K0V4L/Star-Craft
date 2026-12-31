# Podgląd statków do stoczni 84x42, z gotowej geometrii w data/*.json -> data/fleet.png (kolejność jak forSale w js/ships.js)
import bpy,gzip,json,base64,os,sys
from mathutils import Vector as V,Matrix as M
import numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from palette import P
here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));W,H=84,42
D={**json.load(open(here+'/data/models.json')),**json.load(open(here+'/data/ships.json'))}
def render(k,W=W,H=H,Q=(-2.6,1.7,-2.2),raw=0):
  d=D[k];b=np.frombuffer(gzip.decompress(base64.b64decode(d['d'])),np.uint8).reshape(-1,16);p=b[:,:6].copy().view('<i2').astype(float)*d['s'];c=b[:,12:16]
  bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;n=len(p);me=bpy.data.meshes.new('k');me.from_pydata([tuple(v) for v in p],[],[(i,i+1,i+2) for i in range(0,n,3)])
  ca=me.color_attributes.new('col','FLOAT_COLOR','POINT');f=np.ones((n,4),np.float32);f[:,:3]=(c[:,:3]/255)**2.2;f[:,3]=c[:,3]/255*2;ca.data.foreach_set('color',f.ravel())
  sc.collection.objects.link(bpy.data.objects.new('k',me));mt=bpy.data.materials.new('m');mt.use_nodes=True;nt=mt.node_tree;s=nt.nodes['Principled BSDF'];a=nt.nodes.new('ShaderNodeVertexColor');a.layer_name='col'
  nt.links.new(a.outputs[0],s.inputs['Base Color']);nt.links.new(a.outputs[0],s.inputs['Emission Color']);nt.links.new(a.outputs[1],s.inputs['Emission Strength']);s.inputs['Roughness'].default_value=.45;me.materials.append(mt)
  mid=V((p.min(0)+p.max(0))/2);R=np.linalg.norm(p.max(0)-p.min(0))
  def add(o,z,loc):
    o=bpy.data.objects.new('o',o);o.location=loc;z=V(z).normalized();x=V((0,1,0)).cross(z).normalized();o.rotation_euler=M((x,z.cross(x),z)).transposed().to_euler();sc.collection.objects.link(o);return o,x,z.cross(x)
  for z,e,col in(((-3,4.5,-2),4,(1,.92,.78)),((4,1,2),1.6,(.5,.75,1))): l=bpy.data.lights.new('a','SUN');l.energy=e;l.color=col;add(l,z,mid)
  w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.22,.23,.33,1);sc.world=w
  z=V(Q).normalized();cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.clip_end=9999;sc.camera,x,y=add(cam,z,mid+z*R*2)
  u=p@np.array(x);v=p@np.array(y);cam.ortho_scale=max(np.ptp(u),np.ptp(v)*2)*1.08;sc.camera.location+=x*((u.max()+u.min())/2-mid.dot(x))+y*((v.max()+v.min())/2-mid.dot(y))
  r=sc.render;r.engine='CYCLES';r.resolution_x=W;r.resolution_y=H;r.film_transparent=True;r.filter_size=.5;sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.view_settings.view_transform='Standard';r.filepath='/tmp/fl.png';r.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True)
  if raw: return Image.open('/tmp/fl.png').convert('RGBA')
  a=np.asarray(Image.open('/tmp/fl.png')).astype(float);al=a[...,3]>110;pal=np.array(P,float);o=pal[(((a[:,:,None,:3]-pal[None,None])*np.array([.55,.75,.42]))**2).sum(-1).argmin(-1)].astype(np.uint8);return np.dstack([o,(al*255).astype(np.uint8)])
if __name__=='__main__':
 K=['gzik','krogulec','jaskolka','wol','bizon','tabor','wedrowiec','osa','rosomak','szerszen','nornik','kret','walen','szczur','hiena','warg','sroka','kuna','szakal','kornik','borsuk','dzik'];im=np.concatenate([render(k) for k in K],0);Image.fromarray(im).save(here+'/data/fleet.png')
 b=Image.new('RGBA',(W,H*len(K)),(31,29,43,255));b.alpha_composite(Image.fromarray(im));b.resize((W*4,H*4*len(K)),0).save('/tmp/fleet_sheet.png')
