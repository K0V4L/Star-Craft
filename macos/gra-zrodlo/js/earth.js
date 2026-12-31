// Prawdziwa Ziemia: linia brzegowa z maski Natural Earth, w przybliżeniu pasma górskie, pustynie i lądolody. Także morza Księżyca.
import {clamp,smooth,fbm,ridge} from './math.js';
import {LAND,LAND_W as W,LAND_H as H} from './realdata.js';
const A='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_',R2=180/Math.PI;
let sd=null,mt,dr;const GW=360,GH=180;
// długość 1, szerokość 1, długość 2, szerokość 2, szerokość pasma w stopniach, wysokość
const RANGES=[[74,36,84,30,4,1],[84,30,97,29,4.5,1],[80,34,98,34,5,.8],[68,38,90,44,2.5,.7],[66,33,74,36,2.5,.75],[-77,8,-79,-5,2.2,.8],[-79,-5,-69,-17,3,.95],[-69,-17,-70,-34,3,.95],[-70,-34,-73,-51,2,.55],[-150,62,-134,59,3,.75],[-134,59,-120,51,3.5,.6],[-120,51,-107,38,4.5,.6],[-107,38,-104,21,3.5,.5],[-122,48,-118,36,1.6,.6],
[6,45,14,47,1.3,.65],[19,49.2,25,46,1.1,.3],[39,43.5,48,41,1.3,.7],[44,37,56,28,2.6,.5],[36,37,43,39,2.5,.45],[-8,31,8,35,1.8,.5],[37,14,39,6,3,.5],[30,1,35,-10,2.6,.4],[29,-29,29,-31,2,.45],[7,60,18,68,1.8,.32],[59,66,58,52,1.3,.2],[86,49,104,52,3,.45],[125,66,160,62,5,.3],[158,57,160,54,1.5,.5],[146,-19,148,-37,1.8,.22],[168,-45,172,-42,1,.5],[137,36,138,35.5,1.3,.5],[-84,35,-74,43,1.6,.2],[135,-4,147,-7,1.4,.6],[-1,42.7,2,42.6,.7,.45],[-46,-18,-43,-21,4,.18],[48,-19,47,-22,1.5,.25],[14,-13,16,-16,3,.25],[98,2,102,-3,1,.35],[109,-7.3,114,-8,.7,.4],[-90,15,-86,13,1.2,.4],[103,24,108,27,4,.3],[43,15,44,13,1.2,.5]];
const DRY=[[8,23,27,8],[47,23,11,9],[58,38,13,7],[71,27,4,4],[85,40,10,4],[105,43,11,4],[130,-24,15,8],[20,-24,6,6],[14,-22,2.5,7],[-70,-22,2,8],[-68,-44,3,6],[-110,32,8,6],[-114,40,5,5],[47,7,5,5],[55,31,6,5]];
const MARE=[[-16,33,14],[17,28,9],[31,8,11],[59,17,7],[51,-8,9],[35,-15,5],[-16,-21,9],[-39,-24,5],[-55,18,18],[-25,-3,9],[0,57,7],[-3,13,4]];
function init(){const g=new Uint8Array(W*H);LAND.split('.').forEach((r,y)=>{let x=0,v=0;for(let i=0;i<r.length;i+=2){const n=A.indexOf(r[i])*64+A.indexOf(r[i+1]);if(v)g.fill(1,y*W+x,y*W+x+n);x+=n;v=1-v}});
  // odległość od brzegu w km, dodatnia na lądzie
  const K=20015/H,far=v=>{const d=new Float32Array(W*H);for(let i=0;i<d.length;i++)d[i]=g[i]===v?1e4:0;
    for(let pass=0;pass<4;pass++){const up=pass%2===0;for(let q=0;q<H;q++){const y=up?q:H-1-q,c=Math.max(.03,Math.cos((90-(y+.5)*180/H)/R2))*K,dg=Math.hypot(c,K),y2=up?y-1:y+1,ok=y2>=0&&y2<H;
      for(let p=0;p<W;p++){const x=up?p:W-1-p,i=y*W+x,l=y*W+(x+(up?W-1:1))%W;let b=Math.min(d[i],d[l]+c);if(ok){const o=y2*W;b=Math.min(b,d[o+x]+K,d[o+(x+1)%W]+dg,d[o+(x+W-1)%W]+dg)}d[i]=b}}}return d};
  const a=far(1),b=far(0);sd=new Float32Array(W*H);for(let i=0;i<sd.length;i++)sd[i]=g[i]?a[i]-K/2:-(b[i]-K/2);
  mt=new Float32Array(GW*GH);dr=new Float32Array(GW*GH);for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const lo=x-179.5,la=89.5-y,c=Math.cos(la/R2);let m=0,q=0;
    for(const[x1,y1,x2,y2,w,h]of RANGES){if(la>Math.max(y1,y2)+w*3||la<Math.min(y1,y2)-w*3)continue;const ax=(lo-x1)*c,ay=la-y1,bx=(x2-x1)*c,by=y2-y1,k=clamp((ax*bx+ay*by)/(bx*bx+by*by),0,1),d=Math.hypot(ax-bx*k,ay-by*k)/w;if(d<2.6)m=Math.max(m,h*Math.exp(-d*d*.7))}
    for(const[X,Y,w,h]of DRY){const d=Math.hypot((lo-X)/w,(la-Y)/h);if(d<2)q=Math.max(q,1-smooth(.35,1.6,d))}mt[y*GW+x]=m;dr[y*GW+x]=q}}
const smp=(g,w,h,lo,la)=>{const x=(lo+180)/360*w-.5,y=clamp((90-la)/180*h-.5,0,h-1.001),i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=(i+w)%w,b=(i+1)%w,o=j*w,p=o+w;return(g[o+a]*(1-u)+g[o+b]*u)*(1-v)+(g[p+a]*(1-u)+g[p+b]*u)*v};
const ll=d=>[Math.atan2(-d[2],d[0])*R2,Math.asin(clamp(d[1],-1,1))*R2];
export function earthLand(d){if(!sd)init();const[lo,la]=ll(d);return{dry:smp(dr,GW,GH,lo,la),ice:la<-63||la>60&&la<84&&lo>-56+(la<70?0:-12)&&lo<-22&&smp(sd,W,H,lo,la)>40?1:0}}
export function earthRaw(d,L,s,oc){if(!sd)init();const[lo,la]=ll(d),k=smp(sd,W,H,lo,la)+fbm(d,130,s,oc(L,130,7),.55)*24;if(k<=0)return Math.max(-5200,k*14);
  const m=Math.max(0,smp(mt,GW,GH,lo,la)-.02),ice=la<-63||la>60&&lo>-56&&lo<-22&&k>60,q=smooth(0,60,k);
  return 6*Math.min(k,10)+q*(fbm(d,40,s+3,oc(L,40,5),.5)*260+110+(ice?1700*smooth(0,500,k):0)+(m?m*(900+ridge(d,95,s,oc(L,95,12),.5)*5600):0))+smooth(0,12,k)*fbm(d,900,s,oc(L,900,8),.5)*(40+m*200)}
export function mare(d){const[lo,la]=ll(d),c=Math.cos(la/R2);let q=0;for(const[X,Y,r]of MARE){const k=Math.hypot((lo-X)*c,la-Y)/r;if(k<1.6)q=Math.max(q,1-smooth(.6,1.4,k))}return q}
