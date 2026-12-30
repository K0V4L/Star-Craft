/* Programowy renderer 8-bitowy: ta sama paleta 73 kolorów, raster Bayera i kontury co w wersji przeglądarkowej. */
#include "data.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

u8 *fb; int W, H; u32 st_tris, st_pix;
const char *opt_big_name="duże piksele";
static u32 *zb; static int Y0, Y1; static float CX, CY, FX, FY; static Mat cam; static V3 sun;
#define ZK 536870912.0f   /* bufor głębi trzyma ZK/z */
#define NEAR 0.5f
static float zbias=1;       /* płomienie: jaśniejszy rdzeń rysuje się przed otoczką */

int render_init(void){ fb=malloc(MAXW*MAXH); zb=malloc(MAXW*MAXH*4); return fb&&zb?0:2; }
void scene_end(void){}
void frame_end(void){}

/* ---- klatka ---- */
void set_view(int w,int h,int top,int bot,float aspect){ W=w; H=h; Y0=top; Y1=h-bot; CX=w*.5f; CY=(Y0+Y1)*.5f; FY=(Y1-Y0)*.5f/.57735f; FX=FY*aspect; }
void frame_begin(Quat q, V3 s){ cam=q_mat(q); sun=s; memset(fb+Y0*W,nearest(3,4,10),(Y1-Y0)*W); memset(zb+Y0*W,0,(Y1-Y0)*W*4); st_tris=st_pix=0; }
static inline V3 view(V3 p){ return v3(vdot(p,cam.r),vdot(p,cam.u),-vdot(p,cam.b)); } /* z rośnie w głąb ekranu */
int project(V3 p,int *sx,int *sy){ V3 v=view(p); if(v.z<=0) return 0; *sx=I(CX+FX*v.x/v.z); *sy=I(CY-FY*v.y/v.z); return 1; }
static inline void dot_(int x,int y,u8 c){ if(x>=0&&x<W&&y>=Y0&&y<Y1) fb[y*W+x]=c; }
void draw_stars(void){ u32 i; for(i=0;i<nstar;i++){ V3 v=view(star[i].d); int x,y; float k; if(v.z<.3f) continue; k=1/v.z; x=I(CX+FX*v.x*k); y=I(CY-FY*v.y*k);
  dot_(x,y,star[i].col); if(star[i].big){ dot_(x+1,y,star[i].col); dot_(x,y+1,star[i].col); dot_(x+1,y+1,star[i].col); } } }

static const u8 bayer[16]={0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5};
/* Wzór 4x4 dla barwy: raster jak w postF */
static void dither(u8 out[16], float r, float g, float b){ float l=.3f*r+.59f*g+.11f*b, k=.12f+3.2f*l; int i; if(k>1)k=1; k*=.05f*255; r*=255;g*=255;b*=255;
  for(i=0;i<16;i++){ float d=((bayer[i]+.5f)/16-.5f)*k; out[i]=lookup(I(r+d),I(g+d),I(b+d)); } }

void draw_sun(void){ V3 v=view(sun); int cx,cy,x,y,R=H/90+2,G=R*5; if(v.z<.2f) return; cx=I(CX+FX*v.x/v.z); cy=I(CY-FY*v.y/v.z);
  { u8 a=nearest(255,250,226), b=nearest(255,220,140), c=nearest(170,110,60);
  for(y=-G;y<=G;y++) for(x=-G;x<=G;x++){ int d=x*x+y*y; if(d<=R*R) dot_(cx+x,cy+y,a); else if(d<=G*G){ int t=I(16*(float)R*R*1.6f/d); if(t>bayer[((cy+y)&3)*4+((cx+x)&3)]) dot_(cx+x,cy+y,d<R*R*4?b:c); } } } }

/* ---- planeta: promień przez każdy piksel, mapa barw na sześcianie ---- */
#define NL 6
#define NA 5
static u8 ptab[2][NL][NA][64][16]; static int pready[2]; static u8 rim[NA+1][16];
static void planet_tables(int i,int atm){ int l,a,c; for(l=0;l<NL;l++) for(a=0;a<NA;a++) for(c=0;c<64;c++){ const u8 *p=planet[i].pal+c*3; float L=l/(float)(NL-1)*1.02f, k=atm?a/(float)(NA-1)*.75f:0, day=l/(float)(NL-1);
    dither(ptab[i][l][a][c], (p[0]/255.f*(.045f+L))*(1-k)+.42f*k*day, (p[1]/255.f*(.05f+L))*(1-k)+.66f*k*day, (p[2]/255.f*(.075f+L))*(1-k)+1.f*k*day); }
  for(a=0;a<=NA;a++){ float k=a/(float)NA; dither(rim[a],.012f+.30f*k*k,.016f+.60f*k,.04f+.95f*k); } pready[i]=1; }
void draw_planet(int i, V3 pos, float spin, int atm){
  const Planet *P=planet+i; float R=P->R, D2=vdot(pos,pos), c2=D2-R*R, Ra=atm?R*1.013f:R, ca=D2-Ra*Ra, cs=cosf(spin), sn=sinf(spin); V3 c=view(pos); int x,y,x0=0,x1=W,y0=Y0,y1=Y1; int N=P->n;
  if(!pready[i]) planet_tables(i,atm); if(c2<=0) return;
  { float D=sqrtf(D2), sa=Ra/D; V3 n=vmul(c,1/D); if(n.z<-sa) return;
    if(sa<.6f&&n.z>.5f){ float r=sa/sqrtf(1-sa*sa)/n.z/n.z*1.2f; int u=I(CX+FX*n.x/n.z), v=I(CY-FY*n.y/n.z), rx=I(r*FX)+2, ry=I(r*FY)+2; if(u-rx>x0)x0=u-rx; if(u+rx<x1)x1=u+rx; if(v-ry>y0)y0=v-ry; if(v+ry<y1)y1=v+ry; } }
  /* promień d=(dx,dy,1) w układzie kamery, a jego osie w układzie świata */
  { V3 cr=cam.r, cu=cam.u, cf=vmul(cam.b,-1); float iR=1/R; V3 S=sun;
  for(y=y0;y<y1;y++){ float dy=(CY-y-.5f)/FY, dx=(x0+.5f-CX)/FX, sx=1/FX; u8 *o=fb+y*W+x0; const int by=(y&3)*4;
    float ky=c.y*dy+c.z; /* ograniczenie wiersza: tylko piksele, które mogą trafić w tarczę */
    for(x=x0;x<x1;x++,dx+=sx,o++){ float dd=dx*dx+dy*dy+1, b=c.x*dx+ky, q=b*b-dd*c2;
      if(b<=0) continue;
      if(q>0){ float t=(b-sqrtf(q))/dd; V3 p; float mu,ax,ay,az; int l,a,f; float m,u,v; const u8 *T;
        p.x=((cr.x*dx+cu.x*dy+cf.x)*t-pos.x)*iR; p.y=((cr.y*dx+cu.y*dy+cf.y)*t-pos.y)*iR; p.z=((cr.z*dx+cu.z*dy+cf.z)*t-pos.z)*iR;
        mu=vdot(p,S); m=mu*1.47f+.09f; m=m<0?0:m>1?1:m; m=m*(NL-1)+bayer[by+(x&3)]*(1/16.f); l=I(m); if(l>NL-1)l=NL-1;
        a=0; if(atm){ float g=q/(dd*R*R); /* cos^2 kąta padania */ g=1-sqrtf(g>1?1:g); g=g*g*g*(NA-1)+bayer[by+(x&3)]*(1/16.f); a=I(g); if(a>NA-1)a=NA-1; }
        { float X=p.x*cs-p.z*sn, Z=p.x*sn+p.z*cs; p.x=X; p.z=Z; } /* obrót planety */
        ax=p.x<0?-p.x:p.x; ay=p.y<0?-p.y:p.y; az=p.z<0?-p.z:p.z;
        if(ax>=ay&&ax>=az){ m=ax; f=p.x>0?0:1; u=p.x>0?-p.z:p.z; v=p.y; } else if(ay>=az){ m=ay; f=p.y>0?2:3; u=p.x; v=p.y>0?-p.z:p.z; } else { m=az; f=p.z>0?4:5; u=p.z>0?p.x:-p.x; v=p.y; }
        m=.5f*N/m; { int U=I(u*m+.5f*N), V=I(v*m+.5f*N); if(U<0)U=0; if(V<0)V=0; if(U>=N)U=N-1; if(V>=N)V=N-1; T=P->tex+(f*N+V)*N+U; }
        *o=ptab[i][l][a][*T][by+(x&3)]; }
      else if(atm){ float qa=b*b-dd*ca; if(qa>0){ float t=b/dd, k; V3 p; int a; p.x=(cr.x*dx+cu.x*dy+cf.x)*t-pos.x; p.y=(cr.y*dx+cu.y*dy+cf.y)*t-pos.y; p.z=(cr.z*dx+cu.z*dy+cf.z)*t-pos.z;
          k=(Ra-vlen(p))/(Ra-R); { float mu=vdot(p,S)*iR*3+.4f; k*=mu<0?0:mu>1?1:mu; } k=k*NA+bayer[by+(x&3)]*(1/16.f)-.5f; a=I(k); if(a>NA)a=NA; if(k>=1&&a>0) *o=rim[a][by+(x&3)]; } } } } } }

/* ---- trójkąty ---- */
typedef struct { float x,y,iz; } SV;
static void tri(SV a, SV b, SV c, const u8 *pt){
  SV t; float dy1,dy2,dy3,det,zx,zy; int y,ya,yb; if(a.y>b.y){t=a;a=b;b=t;} if(b.y>c.y){t=b;b=c;c=t;} if(a.y>b.y){t=a;a=b;b=t;}
  if(c.y<=Y0||a.y>=Y1) return; ya=I(a.y+.5f+64)-64; yb=I(c.y+.5f+64)-64; if(ya<Y0)ya=Y0; if(yb>Y1)yb=Y1; if(ya>=yb) return;
  det=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y); if(det>-1e-3f&&det<1e-3f) return; det=1/det;
  zx=((b.iz-a.iz)*(c.y-a.y)-(c.iz-a.iz)*(b.y-a.y))*det; zy=((c.iz-a.iz)*(b.x-a.x)-(b.iz-a.iz)*(c.x-a.x))*det;
  dy1=b.y>a.y?(b.x-a.x)/(b.y-a.y):0; dy2=c.y>b.y?(c.x-b.x)/(c.y-b.y):0; dy3=(c.x-a.x)/(c.y-a.y); st_tris++;
  for(y=ya;y<yb;y++){ float Y=y+.5f, x1=Y<b.y?a.x+(Y-a.y)*dy1:b.x+(Y-b.y)*dy2, x2=a.x+(Y-a.y)*dy3; int xa,xb; if(x1>x2){float q=x1;x1=x2;x2=q;} if(x2<=0||x1>=W) continue; if(x1<0)x1=0; if(x2>W)x2=W;
    xa=I(x1+.5f); xb=I(x2+.5f); if(xa>=xb) continue;
    { float z=a.iz+(xa+.5f-a.x)*zx+(Y-a.y)*zy, z2=z+(xb-1-xa)*zx; s32 zi,dz; u32 *zp=zb+y*W+xa; u8 *o=fb+y*W+xa; const u8 *p=pt+(y&3)*4; int n=xb-xa, x=xa;
      if(z<1)z=1; if(z>2e9f)z=2e9f; if(z2<1)z2=1; if(z2>2e9f)z2=2e9f; zi=I(z); dz=n>1?I((z2-z)/(n-1)):0; st_pix+=n;
      do { if((u32)zi>*zp){ *zp=zi; *o=p[x&3]; } zi+=dz; zp++; o++; x++; } while(--n); } } }
static inline SV persp(V3 v){ SV s; float k=1/v.z; s.x=CX+FX*v.x*k; s.y=CY-FY*v.y*k; s.iz=ZK*k*zbias; return s; }
static void clip_tri(V3 a,V3 b,V3 c,const u8 *pt){ V3 in[3],o[4]; int i,n=0; in[0]=a;in[1]=b;in[2]=c;
  for(i=0;i<3;i++){ V3 p=in[i],q=in[(i+1)%3]; int P=p.z>=NEAR,Q=q.z>=NEAR; if(P) o[n++]=p; if(P!=Q){ float t=(NEAR-p.z)/(q.z-p.z); o[n++]=vadd(p,vmul(vsub(q,p),t)); } }
  if(n>=3){ SV s0=persp(o[0]),s1=persp(o[1]),s2=persp(o[2]); tri(s0,s1,s2,pt); if(n==4) tri(s0,s2,persp(o[3]),pt); } }

static V3 tv[65536]; static SV sv[65536];
/* Wzory rastra dla barw pamiętane w małej tablicy, bo sąsiednie ściany mają często tę samą barwę i światło */
static struct { u32 key; u8 p[16]; } pc[4096];
static const u8 *pattern(float r,float g,float b){ int R=I(r*127),G=I(g*127),B=I(b*127); u32 k,h; if(R>159)R=159; if(G>159)G=159; if(B>159)B=159; k=((u32)R<<16|(u32)G<<8|(u32)B)+1; h=(k*2654435761u)>>20;
  if(pc[h].key!=k){ pc[h].key=k; dither(pc[h].p,R/127.f,G/127.f,B/127.f); } return pc[h].p; }
void draw_mesh(const Mesh *m, V3 pos, const Mat *o){
  V3 c=view(pos), S, V, sideV; Mat q; u32 i; float hx=W*.5f/FX, hy=(Y1-Y0)*.5f/FY;
  if(c.z<-m->rad) return; /* poza stożkiem widzenia */
  { float kx=fsqrt(1+hx*hx),ky=fsqrt(1+hy*hy); if(c.x-hx*c.z>m->rad*kx||-c.x-hx*c.z>m->rad*kx||c.y-hy*c.z>m->rad*ky||-c.y-hy*c.z>m->rad*ky) return; }
  q.r=view(o->r); q.u=view(o->u); q.b=view(o->b);
  S=v3(vdot(sun,o->r),vdot(sun,o->u),vdot(sun,o->b)); V=v3(-vdot(pos,o->r),-vdot(pos,o->u),-vdot(pos,o->b)); /* słońce i kamera w układzie modelu */
  sideV=vnorm(v3(-S.z,.6f,S.x));
  for(i=0;i<m->nv;i++){ V3 p=vadd(m_apply(&q,m->v[i]),c); tv[i]=p; if(p.z>=NEAR) sv[i]=persp(p); }
  for(i=0;i<m->nf;i++){ const Face *f=m->f+i; V3 n; float l,am,r,g,b,gl; const V3 *A=tv+f->a,*B=tv+f->b,*C=tv+f->c; int clip=(A->z<NEAR)+(B->z<NEAR)+(C->z<NEAR); if(clip==3) continue;
    if(!clip){ const SV *a=sv+f->a,*b2=sv+f->b,*c2=sv+f->c; if((a->x<0&&b2->x<0&&c2->x<0)||(a->x>W&&b2->x>W&&c2->x>W)||(a->y<Y0&&b2->y<Y0&&c2->y<Y0)||(a->y>Y1&&b2->y>Y1&&c2->y>Y1)) continue; }
    n=v3(f->n[0]*(1/127.f),f->n[1]*(1/127.f),f->n[2]*(1/127.f)); if(vdot(n,vsub(V,m->v[f->a]))<0) n=vmul(n,-1);
    l=vdot(n,S); if(l<0)l=0; l=(float)I(l*9+.5f)*(1/9.f); am=vdot(n,sideV); am=.8f+.35f*(am>0?am:0);
    r=f->col[0]*(1/255.f); g=f->col[1]*(1/255.f); b=f->col[2]*(1/255.f); gl=f->al>6?f->al*(1/255.f):0;
    { float r1=r*(.20f*am+l*1.06f), g1=g*(.21f*am+l), b1=b*(.32f*am+l*.9f); r=r1+(r*1.12f-r1)*gl; g=g1+(g*1.12f-g1)*gl; b=b1+(b*1.12f-b1)*gl; }
    { const u8 *p=pattern(r,g,b); if(clip) clip_tri(*A,*B,*C,p); else tri(sv[f->a],sv[f->b],sv[f->c],p); } } }

void draw_flame(V3 pos,const Mat *o,const float *e,float len,u32 seed){ /* trzy stożki jeden w drugim */
  static const float C[3][3]={{.95f,.36f,.10f},{1,.70f,.26f},{1,.97f,.82f}}; int k,i; if(len<.02f) return;
  for(k=0;k<3;k++){ float R=e[3]*(.85f-.25f*k), L=e[3]*len*(7.5f-2.2f*k)*(1+.06f*(((seed>>(k*3))&7)-3.5f)); V3 ring[8],tip=view(vadd(pos,m_apply(o,v3(e[0],e[1],e[2]+L)))); const u8 *p=pattern(C[k][0],C[k][1],C[k][2]); zbias=1+.025f*k;
    static const float cs[8]={1,.707f,0,-.707f,-1,-.707f,0,.707f}; for(i=0;i<8;i++) ring[i]=view(vadd(pos,m_apply(o,v3(e[0]+cs[i]*R,e[1]+cs[(i+6)&7]*R,e[2]+.05f*k))));
    for(i=0;i<8;i++) clip_tri(ring[i],ring[(i+1)&7],tip,p); for(i=1;i<7&&k==2;i++) clip_tri(ring[0],ring[i],ring[i+1],p); } zbias=1; }

/* Kontury z głębi: ciemna linia za bryłą, jaśniejsza krawędź przodu */
void outline(void){ int x,y; for(y=Y0+1;y<Y1-1;y++){ u32 *z=zb+y*W+1; u8 *o=fb+y*W+1; for(x=1;x<W-1;x++,z++,o++){ u32 d=*z,a,b,c,e,mx,mn; if(!d) continue;
    a=z[1];b=z[-1];c=z[W];e=z[-W]; mx=a>b?a:b; if(c>mx)mx=c; if(e>mx)mx=e; mn=a<b?a:b; if(c<mn)mn=c; if(e<mn)mn=e;
    if(mx-(mx>>3)-(mx>>5)>d){ float D=ZK/d,m=ZK/mx; if(D>m*1.22f+.6f&&m<2e4f){ *o=darker[*o]; continue; } }
    if(d-(d>>3)-(d>>5)>mn&&d>(u32)(ZK/3000)){ if(!mn||ZK/mn>ZK/d*1.22f+.6f) *o=lighter[*o]; } } } }

/* ---- 2D ---- */
void dot(int x,int y,int c){ if(x>=0&&x<W&&y>=0&&y<H) fb[y*W+x]=c; }
void rect(int x,int y,int w,int h,int c){ if(x<0){w+=x;x=0;} if(y<0){h+=y;y=0;} if(x+w>W)w=W-x; if(y+h>H)h=H-y; if(w<=0) return; while(h-->0) memset(fb+(y++)*W+x,c,w); }
void hline(int x,int y,int w,int c){ rect(x,y,w,1,c); } void vline(int x,int y,int h,int c){ rect(x,y,1,h,c); }
int text(int x,int y,const char *s,int col){ while(*s){ u32 c=utf(&s); int i,r,b; if(c==' '){ x+=glsp; continue; } i=glyph(c); if(i<0) continue;
  for(r=0;r<(int)glh;r++){ u8 m=gl[i].bits[r]; int Y=y+r; if(Y<0||Y>=H) continue; for(b=0;m;b++,m=(u8)(m<<1)) if(m&128&&x+b>=0&&x+b<W) fb[Y*W+x+b]=col; } x+=gl[i].w; } return x; }
