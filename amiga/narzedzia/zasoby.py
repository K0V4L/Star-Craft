#!/usr/bin/env python3
"""Buduje stormcraft.dat (big-endian) z zasobów gry przeglądarkowej.
Użycie: zasoby.py <folder gry> <swiat.json> <wynik.dat>   (wymaga numpy i pillow)"""
import sys,json,gzip,base64,struct,re,os
import numpy as np
from PIL import Image
src,world,out=sys.argv[1:4]
O=bytearray()
def w(f,*a): O.extend(struct.pack('>'+f,*a))
def pad():
    while len(O)%4: O.append(0)
pal=np.array(json.loads(re.search(r'PAL=(\[.*\])',open(src+'/js/palette.js').read()).group(1)),float)
O.extend(b'SCD1');w('I',len(pal))
for c in pal: O.extend(bytes(int(x) for x in c)+b'\0')
# tablica RGB 6-6-6 -> kolor palety, ta sama miara odległości co w shaderze
g=(np.arange(64)*255/63);r,gg,b=np.meshgrid(g,g,g,indexing='ij');q=np.stack([r,gg,b],-1).reshape(-1,3);W=np.array([.55,.75,.42])
lut=np.empty(len(q),np.uint8)
for i in range(0,len(q),8192): lut[i:i+8192]=((((q[i:i+8192,None]-pal[None])*W)**2).sum(-1)).argmin(1)
O.extend(lut.tobytes())
# czcionka „Storm”: 12 wierszy na znak, po bajcie
F=json.loads(re.search(r'FONT=(\{.*\});',open(src+'/js/font.js',encoding='utf8').read()).group(1));im=np.array(Image.open(src+'/data/font.png').convert('RGBA'))[...,3]>127
f='j';top=0 if list(F).index(f)==0 else 24;G=F[f]['m'];rows=[y for y in range(24) if im[top+y].any()];y0,y1=rows[0],rows[-1]+1
w('III',len(G),y1-y0,F[f]['sp'])
for ch,(x,wd) in G.items():
    w('HBB',ord(ch),wd,0)
    for y in range(y0,y1): O.append(sum(128>>i for i in range(min(8,wd)) if im[top+y,x+i]))
    pad()
print('czcionka',len(G),'znaków, wysokość',y1-y0)
D=json.load(open(world))
S=D['sky'];w('I',len(S))
for x,y,z,m,bv in S:
    k=max(.2,min(1.35,1.18-.17*m));t=(.76,.88,1) if bv<.05 else (.94,.97,1) if bv<.45 else (1,.97,.86) if bv<.9 else (1,.88,.68) if bv<1.3 else (1,.7,.5)
    w('fff',x,y,z);O.extend(bytes(int(min(255,255*k*c)) for c in t)+bytes([1 if m<.9 else 0]))
print('gwiazdy',len(S))
for id in('ziemia','ksiezyc'):
    t=D[id];N=t['N'];a=np.array(t['a'],np.uint8).reshape(6*N,N,3);p=Image.fromarray(a).quantize(64,method=Image.Quantize.MEDIANCUT,dither=0);pl=(p.getpalette()+[0]*192)[:192]
    w('If',N,t['R']);O.extend(bytes(pl));O.extend(np.array(p,np.uint8).tobytes());pad()
ships=json.load(open(src+'/data/ships.json'));mod=json.load(open(src+'/data/models.json'))
NAMES=['krogulec','szerszen','jaskolka','osa','wol','tabor','gzik','wedrowiec','bizon','kret','walen','station','hub']
w('I',len(NAMES))
for n in NAMES:
    m=ships.get(n) or mod[n];b=np.frombuffer(gzip.decompress(base64.b64decode(m['d'])),np.uint8).reshape(-1,3,16)
    p=b[:,:,:6].copy().view('<i2').reshape(-1,3);u,inv=np.unique(p,axis=0,return_inverse=True);inv=inv.reshape(-1,3)
    nr=b[:,:,8:11].copy().view('i1').astype(float).mean(1);nr/=np.maximum(np.linalg.norm(nr,axis=1),1e-6)[:,None]
    col=b[:,:,12:15].astype(float).mean(1);al=b[:,:,15].max(1);T=len(inv)
    i=0
    while i<T-1: # dwa trójkąty jednej ściany dostają wspólny kolor
        if len(set(inv[i])&set(inv[i+1]))==2 and nr[i]@nr[i+1]>.999 and al[i]==al[i+1]: col[i]=col[i+1]=(col[i]+col[i+1])/2;i+=2
        else: i+=1
    keep=[k for k in range(T) if len(set(inv[k]))==3]
    v=u*m['s'];rad=float(np.linalg.norm(v,axis=1).max());E=m.get('e',[])
    O.extend(n.encode().ljust(16,b'\0'));w('IIIf',len(v),len(keep),len(E),rad)
    O.extend(v.astype('>f4').tobytes())
    for k in keep: w('HHH',*inv[k]);O.extend(np.round(nr[k]*127).astype(np.int8).tobytes());O.extend(bytes(int(c+.5) for c in col[k]));O.append(int(al[k]));O.append(0)
    for e in E: w('ffff',*e)
    print(n,len(v),len(keep),round(rad,1))
open(out,'wb').write(O);print(len(O)//1024,'KB')
