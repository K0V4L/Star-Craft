// Wspólne fragmenty GLSL: rozpraszanie w atmosferze, oświetlenie płaskich ścian, obraz końcowy pixel art.
export const ATMO=`
uniform vec3 uC;uniform float uR,uAlt,uH,uTau;uniform vec3 uCol,uLow,uSun;
// kolor i krycie powietrza na promieniu z kamery (jednostki: promień planety)
vec4 atmo(vec3 d,float tmax){
  if(uTau<=0.)return vec4(0.);
  float Ha=uH*7.,b=-dot(uC,d),c=uAlt*(2.+uAlt)-Ha*(2.+Ha),D=b*b-c;if(D<0.)return vec4(0.);
  float tz=uTau*mix(1.,.13,smoothstep(1.,14.,uAlt/uH)),s=sqrt(D),t0=max(0.,-b-s),t1=min(-b+s,tmax);if(t1<=t0)return vec4(0.);
  float inside=uAlt<Ha?1.:0.,tau=0.,lit=0.;vec3 col=vec3(0.);float prev=t0;
  for(int i=1;i<=14;i++){float k=float(i)/14.;k=mix(k,k*k,inside);float t=mix(t0,t1,k),m=(t+prev)*.5,dt=t-prev;prev=t;
    float h=uAlt*(2.+uAlt)+2.*b*m+m*m;h=h/(1.+sqrt(max(0.,1.+h)));float dn=exp(-max(h,0.)/uH)*dt/uH*tz;
    vec3 x=normalize(d*m-uC);float mu=dot(x,uSun),day=smoothstep(-.14,.16,mu);
    vec3 sc=mix(uLow,uCol,smoothstep(-.06,.26,mu));tau+=dn;lit+=dn*day;col+=sc*dn*day;}
  if(lit<=1e-5)return vec4(0.);
  col/=lit;float thick=1.-exp(-tau*.42);col=mix(col,mix(uLow,vec3(1.),.62)*vec3(.9,.95,1.),thick*.5);
  float mie=max(dot(d,uSun),0.);col+=(uLow*.5+.35)*(pow(mie,60.)*.5+pow(mie,7.)*.22)*min(1.,tau*1.4);
  return vec4(col*(.35+.65*lit/tau),1.-exp(-lit*1.35));}
`;
export const worldV=`
attribute vec4 acol;varying vec3 vP,vN,vL;varying vec4 vA;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=position;vN=mat3(modelMatrix)*normal;vA=acol;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`;
export const worldF=`
varying vec3 vP,vN,vL;varying vec4 vA;uniform float uVis,uTerr,uTime,uHas;uniform sampler2D uTex;uniform mat3 uInv;uniform vec3 uLight,uAmb,uP2;uniform float uPat,uPM,uK;
#include <common>
#include <logdepthbuf_pars_fragment>
${ATMO}
// wzór lakieru: 1 pasy, 2 pas wzdłużny, 3 kamuflaż, 4 szachownica, 5 dziób i rufa
// mapa barw planety: 6 ścian sześcianu obok siebie, punkt bez wygładzania
vec3 globe(vec3 p){vec3 q=abs(p);vec2 c;float f,m;if(q.x>=q.y&&q.x>=q.z){m=q.x;f=p.x>0.?0.:1.;c=vec2(p.x>0.?-p.z:p.z,p.y);}else if(q.y>=q.z){m=q.y;f=p.y>0.?2.:3.;c=vec2(p.x,p.y>0.?-p.z:p.z);}else{m=q.z;f=p.z>0.?4.:5.;c=vec2(p.z>0.?p.x:-p.x,p.y);}
  c=clamp(c/m*.5+.5,.002,.998);return texture2D(uTex,vec2((f+c.x)/6.,c.y)).rgb;}
float by4(vec2 p){p=mod(floor(p),4.);vec2 a=mod(p,2.),b=floor(p*.5);float x=mod(a.x+a.y,2.)*2.+a.y,y=mod(b.x+b.y,2.)*2.+b.y;return(x*4.+y+.5)/16.;}
float hs(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float pattern(vec3 p){if(uPat<1.5)return step(.62,fract((p.z+abs(p.x)*.8)*.22));if(uPat<2.5)return step(abs(abs(p.x)-.75),.42);
  if(uPat<3.5)return step(.56,hs(floor(p*.62+3.))*.6+hs(floor(p*1.3+9.))*.4);if(uPat<4.5){vec3 c=floor(p*.55+.01);return mod(c.x+c.y+c.z,2.);}return step(8.,abs(p.z));}
void main(){
#include <logdepthbuf_fragment>
  vec4 A=vA;if(uPat>.5&&A.a>.002&&A.a<.006&&pattern(vL*uK)>.5)A.rgb=uP2*min(1.6,dot(A.rgb,vec3(.3,.59,.11))/uPM);
  // poszycie statków (alfa 1-6/255): linie płyt co najmniej 9 px od siebie, nity i lekko różne odcienie
  float hp=uTerr<.5?max(step(.002,A.a)*step(A.a,.027),step(.309,A.a)*step(A.a,.319)):0.;
  if(hp>.5){vec3 fn=abs(cross(dFdx(vL),dFdy(vL))),o=vec3(abs(vL.x),vL.yz);vec2 q=fn.x>fn.y&&fn.x>fn.z?o.zy:fn.y>fn.z?o.zx:o.xy;
    float fw=max(length(fwidth(q))*.72,1e-4),s=.75*exp2(max(0.,ceil(log2(fw*12.))));
    if(s<7.){vec2 p=q/s;p.x*=.55;float row=floor(p.y);p.x+=hs(vec3(row,3.,1.))*.9;vec2 c=vec2(floor(p.x),row),f=fract(p);float w=fw/s,t=hs(vec3(c,7.));
      A.rgb*=t>.86?.8:t<.1?1.13:.96+.08*t;float ln=max(step(f.x,w*.55),step(f.y,w));A.rgb*=1.-.36*ln;A.rgb*=1.+.16*(1.-ln)*step(f.y,w*2.);
      vec2 rv=min(f,1.-f)/vec2(w*.55,w);A.rgb*=1.-.22*step(rv.x,3.2)*step(2.1,rv.x)*step(rv.y,3.2)*step(2.1,rv.y);}}
  vec3 n=normalize(vN),v=normalize(vP);if(uTerr<.5&&dot(n,v)>0.)n=-n;
  vec3 up=uC==vec3(0.)?vec3(0.,1.,0.):normalize(vP/uR-uC);float mu=dot(up,uSun);
  float l=max(dot(n,uSun),0.)*uVis;if(uTerr>.5)l*=smoothstep(-.05,.12,mu);else if(uC!=vec3(0.)&&uAlt<.02)l*=smoothstep(-.03,.03,mu);
  // z kosmosu: płaska barwa i raster zamiast gładkiego cienia
  float orb=uTerr>.5&&uHas>.5?step(by4(gl_FragCoord.xy),smoothstep(.12,.45,uAlt)):0.;
  if(orb>.5){A.rgb=globe(uInv*up);n=up;l=smoothstep(-.06,.62,mu)*uVis*1.02;float q=l*5.;l=(floor(q)+step(by4(gl_FragCoord.xy),fract(q)))/5.;}
  else l=floor(l*9.+.5)/9.;
  float day=uTau>0.?smoothstep(-.18,.3,mu)*min(1.,uTau*5.)*exp(-uAlt/uH*.15):0.;
  vec3 sunc=uTau>0.?mix(vec3(1.,.55,.3),uLight,smoothstep(0.,.34,mu)):uLight;
  vec3 am=orb>.5?vec3(.045,.05,.075):uAmb+mix(vec3(0.),uCol*.42+.06,day)*(.72+.28*dot(n,up));
  if(orb>.5)sunc=vec3(1.);
  vec3 c=A.rgb*(am*(uTerr>.5?1.:.8+.35*max(0.,dot(n,normalize(vec3(-uSun.z,.6,uSun.x)))))+l*sunc);
  if(hp>.5){float sp=pow(max(dot(n,normalize(uSun-v)),0.),26.),rm=pow(1.-abs(dot(n,v)),3.);c+=sunc*uVis*(floor(sp*4.+.5)/4.)*.3+(uAmb+.08)*rm*.35;}
  if(orb<.5&&uTerr>.5&&vA.a>.01&&vA.a<.03){vec3 h=normalize(uSun-v);float g=pow(max(dot(n,h),0.),uAlt>.02?40.:220.);
    float tw=fract(sin(dot(floor(gl_FragCoord.xy*vec2(.5,1.)),vec2(12.99,78.23))+floor(uTime*3.))*43758.5);c+=sunc*g*uVis*smoothstep(-.02,.1,mu)*(tw>.45?.75:.3);}
  else c=mix(c,vA.rgb*1.12,vA.a);
  vec4 a=atmo(v,length(vP)/uR);gl_FragColor=vec4(mix(c,a.rgb,a.a*(1.-.6*step(.1,vA.a)*vA.a)),1.);}`;
const bg=`#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vP,vL;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=position;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`;
export const passV=bg;
// tło: blisko kamery (bez błędów interpolacji przy ogromnych odległościach), ale z głębią uD
export const farV=`#include <common>
#include <logdepthbuf_pars_vertex>
uniform float uD;varying vec3 vP,vL,vK;
#ifdef STARS
uniform float uQ;attribute vec3 color;
#endif
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vL=position;vK=vec3(1.);
#ifdef STARS
vK=color;gl_PointSize=max(1.,floor(uQ*(max(color.r,max(color.g,color.b))>.5?1.:.5)+.5));
#endif
gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
vFragDepth=1.+uD;}`;
export const shellF=`varying vec3 vP,vL;
#include <common>
#include <logdepthbuf_pars_fragment>
${ATMO}
void main(){
#include <logdepthbuf_fragment>
vec3 d=normalize(vP),z=normalize(-uC);
  // niebo z powierzchni: poziome pasy, węższe przy horyzoncie
  if(uAlt<uH*5.){float e=dot(d,z);float s=floor(sqrt(max(e,0.))*11.)/11.;s=s*s+.012;vec3 h=d-z*e;d=normalize(normalize(h)*sqrt(max(0.,1.-s*s))+z*s);}
  gl_FragColor=atmo(d,1e9);}`;
export const NOISE=`float h3(vec3 p){uvec3 q=uvec3(ivec3(p)+4096);uint n=q.x*1597334677u^q.y*3812015801u^q.z*2798796415u;n=(n^(n>>15))*2246822519u;n^=n>>13;return float(n&65535u)/65535.;}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export const cloudF=`varying vec3 vP,vL;uniform float uTime;
#include <common>
#include <logdepthbuf_pars_fragment>
${ATMO}${NOISE}
void main(){
#include <logdepthbuf_fragment>
  vec3 p=normalize(vL),q=p*3.2+vec3(7.);q+=.7*vec3(vn(q+3.),vn(q+9.)*.4,vn(q+15.));float dist=length(vP),a=.5,s=0.,f=1.;
  float lod=log2(max(1.,uR/dist*90.));for(int i=0;i<11;i++){float w=clamp(lod-float(i)+1.,0.,1.);s+=a*(w>0.?mix(.5,vn(q*f+float(i)*7.),w):.5);a*=.54;f*=2.05;}
  float band=.05*sin(p.y*9.);float k=s+band-.585-.115*smoothstep(.02,.2,uAlt);if(k<.0)discard;
  float mu=dot(normalize(vP/uR-uC),uSun);float day=smoothstep(-.1,.22,mu);
  vec3 c=mix(vec3(.74,.78,.88),vec3(1.),step(.05,k));if(uAlt*uR<6500.)c*=.93;c=mix(uLow*.9,c,smoothstep(0.,.3,mu))*day;
  float al=smoothstep(0.,.012,k)*mix(.92,1.,smoothstep(.02,.2,uAlt));float graz=abs(dot(normalize(vP),normalize(vP/uR-uC)));al*=smoothstep(0.,.05,graz);
  vec4 h=atmo(normalize(vP),dist/uR);gl_FragColor=vec4(mix(c,h.rgb,h.a),al);}`;
export const galaxyF=`varying vec3 vP,vL;uniform float uDim;
#include <common>
#include <logdepthbuf_pars_fragment>
${NOISE}
void main(){
#include <logdepthbuf_fragment>
  vec3 d=normalize(vL),ax=normalize(vec3(.45,.75,-.35));float b=dot(d,ax);vec3 q=d*3.;float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(q);q*=2.1;a*=.5;}
  float band=exp(-b*b*(16.+12.*s)),dust=smoothstep(.42,.62,s)*exp(-b*b*90.);float core=exp(-dot(d-vec3(.55,-.05,.83),d-vec3(.55,-.05,.83))*2.);
  vec3 c=mix(vec3(.10,.10,.26),vec3(.42,.24,.40),core*band+s*.35)*band*(.35+s)*(1.-dust*.75)+vec3(.12,.05,.02)*core*band;
  c+=vec3(.03,.10,.13)*smoothstep(.5,.8,vn(d*2.2+5.))*smoothstep(.4,.7,s);
  gl_FragColor=vec4((vec3(.004,.005,.012)+c*vec3(.10,.13,.24))*uDim,1.);}`;
export const postV=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const postF=n=>`varying vec2 u;uniform sampler2D tC,tD;uniform vec2 px;uniform vec3 pal[${n}];uniform float uFar,uOut,uSky,uQ;
float dp(vec2 o){return exp2(texture2D(tD,u+o*px).x*log2(uFar+1.))-1.;}
float bay(vec2 p){p=mod(p,4.);float x=p.x,y=p.y;vec2 a=mod(p,2.),b=floor(p*.5);float m1=a.x==a.y?(a.x<.5?0.:1.):(a.x>.5?2.:3.),m2=b.x==b.y?(b.x<.5?0.:1.):(b.x>.5?2.:3.);return(m1*4.+m2+.5)/16.-.5;}
void main(){
  vec3 c=texture2D(tC,u).rgb,g=vec3(0.);
  for(int i=0;i<8;i++){float a=float(i)*.785;vec2 o=vec2(cos(a),sin(a))*(mod(float(i),2.)<.5?2.:4.)*uQ;vec3 s=texture2D(tC,u+o*px).rgb;g+=max(s-.86,0.);}c+=g*.22;
  float d=dp(vec2(0)),m=min(min(dp(vec2(1,0)),dp(vec2(-1,0))),min(dp(vec2(0,1)),dp(vec2(0,-1))));
  float far=max(max(dp(vec2(1,0)),dp(vec2(-1,0))),max(dp(vec2(0,1)),dp(vec2(0,-1))));
  float e=step(m*1.22+.6,d)*(1.-smoothstep(4e3,4e4,m));if(d>1e9)e*=.0;
  float r=step(d*1.22+.6,far)*(1.-smoothstep(600.,6e3,d));      // jasna krawędź bryły
  float lum=dot(c,vec3(.3,.59,.11));c=mix(c,c*.5,e*uOut);c+=c*r*.24*uOut*step(lum,.9);
  c+=bay(gl_FragCoord.xy)*.05*clamp(.12+lum*3.2,0.,1.)*(1.-uSky*step(6e4,d));
  vec3 w=vec3(.55,.75,.42),best=pal[0];float bd=9.;for(int i=0;i<${n};i++){vec3 q=(c-pal[i])*w;float k=dot(q,q);if(k<bd){bd=k;best=pal[i];}}
  gl_FragColor=vec4(best,1.);}`;

// skok nadświetlny: gwiazdy rozciągają się w smugi, potem błękitny wirujący tunel, na końcu smugi zwijają się w punkty
export const tunnelF=`varying vec2 u;uniform vec2 uRes;uniform float uT,uIn,uCalm;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
// gwiazdy: w każdym wycinku kąta jedna, od punktu (L=0) do smugi sięgającej krawędzi
vec3 stars(vec2 q,float L){float r=length(q),a=atan(q.y,q.x)/6.28318+.5;vec3 c=vec3(0.);
  for(int k=0;k<4;k++){float K=float(k),m=60.+K*47.,f=a*m+K*.37,id=floor(f)+K*301.,o=h1(id),r0=.03+.95*h1(id+.7)*(.35+.65*h1(id+5.)),w=abs(fract(f)-.5)*r*6.28318/m,px=1./uRes.y,W=px*(o>.8?1.3:.75);
    float s=step(w,W)*step(r0,r+px)*step(r,r0*exp(L)+px*2.);float fade=mix(1.,smoothstep(0.,1.,(r-r0)/(r0*(exp(L)-1.)+px*3.))*.75+.25,min(1.,L));c+=mix(vec3(.5,.74,1.),vec3(1.),o)*s*fade*(.55+.45*o);}
  return c;}
void main(){vec2 q=(gl_FragCoord.xy-.5*uRes)/uRes.y;q.y-=.05;float T=uT*mix(1.,.3,uCalm),A=smoothstep(0.,.2,uIn),Z=smoothstep(1.,.84,uIn);
  float L=5.*min(A*A*A,Z*Z*Z);vec3 st=stars(q,L);
  float in_=smoothstep(.17,.25,uIn)*(1.-smoothstep(.82,.88,uIn));
  vec2 b=vec2(sin(T*.8),cos(T*.6))*.05*(1.-uCalm*.6);float r=length(q);vec2 p=q-b*exp(-r*4.);r=length(p);
  float z=.3/(r+.03),a=atan(p.y,p.x)+z*.22+T*.55,sp=T*4.6;vec2 d=vec2(cos(a),sin(a)),d2=vec2(cos(a-z*.5+T*.3),sin(a-z*.5+T*.3));
  float n=ns(vec3(d*3.4,z*1.3+sp*.7))*.55+ns(vec3(d2*8.,z*2.6+sp*1.2))*.3+ns(vec3(d*21.,z*3.+sp*1.9))*.15;
  float streak=ns(vec3(d*30.,z*.35+sp*.8));n+=(streak-.5)*.28;
  vec3 c=mix(vec3(.02,.05,.2),vec3(.08,.22,.62),smoothstep(.28,.46,n));c=mix(c,vec3(.28,.58,.95),smoothstep(.46,.6,n));c=mix(c,vec3(.78,.93,1.),smoothstep(.64,.82,n)*.85);
  c*=.5+.65*smoothstep(.02,.42,r);c+=vec3(.6,.82,1.)*exp(-r*9.)*1.25+vec3(1.)*smoothstep(.05,.02,r);
  vec3 o=mix(st+vec3(.12,.25,.6)*exp(-length(q)*5.)*L*.2,c+st*.35,in_);
  o+=vec3(.85,.95,1.)*(1.-smoothstep(0.,.045,abs(uIn-.2)))*smoothstep(1.1,.0,length(q))*1.1;
  gl_FragColor=vec4(o,1.);}`;
