# js/realdata.js: jasne gwiazdy nieba (katalog HYG 4.1, CC BY-SA 4.0) i maska lądów Ziemi (Natural Earth 1:50m, domena publiczna).
# Argumenty: hygdata_v41.csv ne_50m_land.geojson
import csv,json,math,os,sys
from PIL import Image,ImageDraw
here=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));E=math.radians(23.4393)
out=[]
for r in csv.DictReader(open(sys.argv[1])):
    d=float(r['dist'])
    if d<=0 or d>=1e5: continue
    if not(float(r['mag'])<5.15 or d<6 and float(r['mag'])<8): continue
    if d<4.95 or r['proper']=='Sol': continue  # najbliższe układy ma js/galaxy.js
    x,y,z=(float(r[k]) for k in'xyz');Y=y*math.cos(E)+z*math.sin(E);Z=-y*math.sin(E)+z*math.cos(E)  # równik -> ekliptyka
    out+=[round(x*3.26156,1),round(Y*3.26156,1),round(Z*3.26156,1),round(float(r['absmag']),1),round(float(r['ci'] or .6),1)]
W,H=1440,720;im=Image.new('1',(W*2,H*2));dr=ImageDraw.Draw(im)
for f in json.load(open(sys.argv[2]))['features']:
    g=f['geometry']
    for poly in([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        for i,ring in enumerate(poly): dr.polygon([((a+180)/360*W*2,(90-b)/180*H*2) for a,b in ring],fill=0 if i else 1)
px=im.convert('L').resize((W,H),Image.BOX).load();rows=[];A='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
for y in range(H):
    runs=[];c=0;n=0
    for x in range(W):
        v=px[x,y]>127
        if v==c:n+=1
        else:runs.append(n);c=v;n=1
    runs.append(n);rows.append(''.join(A[n>>6]+A[n&63] for n in runs))
open(here+'/js/realdata.js','w').write('// generowane przez art/realdata.py: HYG 4.1 (CC BY-SA 4.0, astronexus), Natural Earth (domena publiczna)\n// x,y,z (ekliptyka, lata świetlne), jasność absolutna, barwa B-V\nexport const SKY=['+','.join('%g'%v for v in out)+'];\nexport const LAND_W=1440,LAND_H=720,LAND="'+'.'.join(rows)+'";\n')
print(len(out)//5,'gwiazd',os.path.getsize(here+'/js/realdata.js'))
