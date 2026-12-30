// Wektory [x,y,z] i kwaterniony [x,y,z,w] na liczbach podwójnej precyzji.
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
export const mad=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]);
export const norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const limit=(a,m)=>{const l=len(a);return l>m?mul(a,m/l):a};
export const rotY=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c]};
export const anyPerp=a=>norm(Math.abs(a[1])<.9?cross([0,1,0],a):cross([1,0,0],a));

export const qAxis=(ax,a)=>{const s=Math.sin(a/2);return[ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(a/2)]};
export const qMul=(a,b)=>[
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const qNorm=q=>{const l=Math.hypot(...q)||1;return q.map(x=>x/l)};
export const qRot=(q,v)=>{const u=[q[0],q[1],q[2]],t=mul(cross(u,v),2);return add(mad(v,t,q[3]),cross(u,t))};
export const qConj=q=>[-q[0],-q[1],-q[2],q[3]];
// Orientacja statku: dziób to -Z, góra to +Y.
export function qLook(f,up){
  const z=norm(mul(f,-1));let x=cross(up,z);if(len(x)<1e-6)x=anyPerp(z);x=norm(x);const y=cross(z,x);
  const t=x[0]+y[1]+z[2];let q;
  if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}
  else if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}
  else if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}
  else{const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}
  return qNorm(q)}
export function qToward(a,b,maxA){
  let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=b.map(x=>-x);d=-d}
  const ang=2*Math.acos(Math.min(1,d));if(ang<1e-5)return b;
  const t=Math.min(1,maxA/ang),h=ang/2,s=Math.sin(h);
  if(s<1e-4)return b;
  const p=Math.sin((1-t)*h)/s,r=Math.sin(t*h)/s;return qNorm(a.map((x,i)=>x*p+b[i]*r))}

// Szum Perlina 3D
const P=new Uint8Array(512);{let s=1337;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[p[i],p[j]]=[p[j],p[i]]}
  for(let i=0;i<512;i++)P[i]=p[i&255]}
const G=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:h===12||h===14?x:z;return((h&1)?-u:u)+((h&2)?-v:v)};
export function noise(x,y,z){
  const X0=Math.floor(x),Y0=Math.floor(y),Z0=Math.floor(z);x-=X0;y-=Y0;z-=Z0;const X=X0&255,Y=Y0&255,Z=Z0&255;
  const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10);
  const A=P[X]+Y,AA=P[A]+Z,AB=P[A+1]+Z,B=P[X+1]+Y,BA=P[B]+Z,BB=P[B+1]+Z;
  const a=G(P[AA],x,y,z),b=G(P[BA],x-1,y,z),c=G(P[AB],x,y-1,z),d=G(P[BB],x-1,y-1,z),
    e=G(P[AA+1],x,y,z-1),f=G(P[BA+1],x-1,y,z-1),g=G(P[AB+1],x,y-1,z-1),h=G(P[BB+1],x-1,y-1,z-1);
  const p=a+(b-a)*u,q=c+(d-c)*u,r=e+(f-e)*u,s=g+(h-g)*u,m=p+(q-p)*v,n=r+(s-r)*v;return m+(n-m)*w}
export function fbm(d,f,s,oct,gain=.5){let a=1,r=0;for(let i=0;i<oct;i++){r+=a*noise(d[0]*f+s,d[1]*f+s*1.7,d[2]*f-s);a*=gain;f*=2.03}return r}
export function ridge(d,f,s,oct,gain=.5){let a=.5,r=0,w=1;for(let i=0;i<oct;i++){let n=1-Math.abs(noise(d[0]*f+s,d[1]*f-s,d[2]*f+s*2.3))*1.6;n=n<0?0:n*n;r+=a*n*w;w=n>1?1:n;a*=gain;f*=2.07}return r}
export const hash=(x,y,z,k)=>P[P[P[(x+k*31)&255]+(y&255)]+(z&255)]/255;
// Kratery: po jednym w komórce siatki 3D, sprawdzane 8 najbliższych komórek
export function craters(d,f,s){
  const x=d[0]*f+s+100,y=d[1]*f+s+100,z=d[2]*f+s+100,X=Math.floor(x-.5),Y=Math.floor(y-.5),Z=Math.floor(z-.5);let h=0;
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let k=0;k<2;k++){
    const a=X+i,b=Y+j,c=Z+k,R=.12+.3*hash(a,b,c,4)**2;if(hash(a,b,c,5)>.7)continue;
    const dx=x-a-.4-.2*hash(a,b,c,1),dy=y-b-.4-.2*hash(a,b,c,2),dz=z-c-.4-.2*hash(a,b,c,3),q=Math.sqrt(dx*dx+dy*dy+dz*dz)/R;
    if(q<1.5)h+=R*(q<1?q*q*1.25-1:.25*(1-smooth(1,1.5,q)))}
  return h}
