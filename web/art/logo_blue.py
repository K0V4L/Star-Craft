# Logo użytkownika (art/StormCraft.jpeg, brązowo-złote) -> art/StormCraft-niebieskie.jpeg: ta sama kompozycja i jasność, odcienie niebieskiego, słowo CRAFT w czerwieni przycisku (życzenia użytkownika)
# Przebarwienie w OKLCh: jasność bez zmian, barwy ciepłe na niebieskie (żółty na błękit, czerwień na granat)
import os
import numpy as np
from PIL import Image,ImageFilter
h=os.path.dirname(os.path.abspath(__file__))
A=np.asarray(Image.open(h+'/StormCraft.jpeg').convert('RGB'),np.float32)/255
A=np.where(A<=.04045,A/12.92,((A+.055)/1.055)**2.4).astype(np.float32)
M=np.array([[.4122214708,.5363325363,.0514459929],[.2119034982,.6806995451,.1073969566],[.0883024619,.2817188376,.6299787005]],np.float32)
N=np.array([[.2104542553,.7936177850,-.0040720468],[1.9779984951,-2.4285922050,.4505937099],[.0259040371,.7827717662,-.8086757660]],np.float32)
O=np.cbrt(A@M.T)@N.T;L,C,H=O[...,0],np.hypot(O[...,1],O[...,2]),np.degrees(np.arctan2(O[...,2],O[...,1]))
H=np.radians(252-np.clip(H-65,-45,45)*.75);C=C*1.12+.012*np.clip(L*3,0,1)*(1-np.clip((L-.85)/.15,0,1))
Mi,Ni=np.linalg.inv(M).astype(np.float32),np.linalg.inv(N).astype(np.float32)
rgb=lambda c:((np.stack([L,c*np.cos(H),c*np.sin(H)],-1)@Ni.T)**3)@Mi.T
R=rgb(C)
for _ in range(12): # barwy spoza ekranu: mniej nasycenia zamiast przycinania kanałów
    bad=(R.max(-1)>1.0005)|(R.min(-1)<-.0005)
    if not bad.any():break
    C=np.where(bad,C*.86,C);R=rgb(C)
# słowo CRAFT w kolorze tła przycisku „Kontynuuj lot” (--red w style.css), z zachowanym metalicznym cieniowaniem i jaśniejszą krawędzią
RED=(200,67,43);bx=(slice(1714,1935),slice(440,1625))
q=np.array(RED,np.float32)/255;q=np.where(q<=.04045,q/12.92,((q+.055)/1.055)**2.4);q=np.cbrt(M@q)@N.T
l=L[bx];m=np.asarray(Image.fromarray((np.clip((l-.32)/.08,0,1)*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7)),np.float32)/255
l2=np.clip(q[0]+(l-np.median(l[m>.9]))*.55,.2,.86);k=np.clip(1-(l2-q[0])*.9,.5,1.1)
T=np.clip(((np.stack([l2,q[1]*k,q[2]*k],-1)@Ni.T)**3)@Mi.T,0,1);R[bx]=R[bx]*(1-m[...,None])+T*m[...,None]
R=np.clip(R,0,1);R=np.where(R<=.0031308,R*12.92,1.055*R**(1/2.4)-.055)
Image.fromarray((R*255+.5).astype(np.uint8)).save(h+'/StormCraft-niebieskie.jpeg',quality=93)
