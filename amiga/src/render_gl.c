/* Renderer na GPU: tylko OpenGL 1.x w zakresie MiniGL (PiStorm3D), bez shaderów.
   Kolejność: gwiazdy, Słońce, planety bez bufora głębi, potem bryły z głębią, kontury, raster na cały obraz, przyrządy. */
#include "data.h"
#include "gl_inc.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

#define NEAR 1.f
#define FAR 400000.f          /* bryły, w metrach */
#define PNEAR 10.f
#define PFAR 2000000.f        /* planety, w kilometrach */
#define TAN30 .57735f

u8 *fb; int W, H; u32 st_tris, st_pix;
const char *opt_big_name="raster";
static int Y0, Y1; static float CX, CY, FX, FY; static Mat cam; static V3 sun;

typedef struct { u16 a, b, f, g; } Edge;     /* wierzchołki i dwie sąsiednie ściany */
typedef struct { float *v; u8 *c; u8 *front; Edge *e; u32 ne; } GMesh;
static GMesh *gm; static float *lv; static u8 *lc; static u32 lmax;
static GLuint t2d, traster, tplanet[2][6];
static float *sv1; static u8 *sc1; static u32 nsmall, nbig;

/* ---- pomocnicze ---- */
static inline V3 view(V3 p){ return v3(vdot(p,cam.r),vdot(p,cam.u),-vdot(p,cam.b)); }
int project(V3 p,int *sx,int *sy){ V3 v=view(p); if(v.z<=0) return 0; *sx=I(CX+FX*v.x/v.z); *sy=I(CY-FY*v.y/v.z); return 1; }
void set_view(int w,int h,int top,int bot,float aspect){ W=w; H=h; Y0=top; Y1=h-bot; CX=w*.5f; CY=(Y0+Y1)*.5f; FY=(Y1-Y0)*.5f/TAN30; FX=FY*aspect; }
static u8 byte(float x){ return x<=0?0:x>=1?255:(u8)I(x*255); }

static void lens(float n,float f){ float h=n*TAN30, w=n*W*.5f/FX;
  glViewport(0,H-Y1,W,Y1-Y0); glMatrixMode(GL_PROJECTION); glLoadIdentity(); glFrustum(-w,w,-h,h,n,f); glMatrixMode(GL_MODELVIEW); }
/* Macierz: układ bryły -> świat -> kamera; k<1 przysuwa do kamery bez zmiany położenia na ekranie */
static void place(V3 pos,const Mat *o,float k){ float m[16]; const V3 *a[3]; V3 v; int i; a[0]=&o->r; a[1]=&o->u; a[2]=&o->b;
  for(i=0;i<3;i++){ v=view(*a[i]); m[i*4]=v.x*k; m[i*4+1]=v.y*k; m[i*4+2]=-v.z*k; m[i*4+3]=0; }
  v=view(pos); m[12]=v.x*k; m[13]=v.y*k; m[14]=-v.z*k; m[15]=1; glLoadMatrixf(m); }
static void arrays(const float *v,const u8 *c,const float *t){ glVertexPointer(3,GL_FLOAT,0,v); glColorPointer(4,GL_UNSIGNED_BYTE,0,c);
  if(t){ glTexCoordPointer(2,GL_FLOAT,0,t); glEnableClientState(GL_TEXTURE_COORD_ARRAY); glEnable(GL_TEXTURE_2D); }
  else { glDisableClientState(GL_TEXTURE_COORD_ARRAY); glDisable(GL_TEXTURE_2D); } }
/* Po 1020 wierzchołków, wielokrotność 2 i 3, żeby podział na porcje MiniGL (1024) nie wypadał w środku trójkąta */
static void draw(GLenum mode,int first,int n){ while(n>0){ int k=n>1020?1020:n; glDrawArrays(mode,first,k); first+=k; n-=k; } }
static GLuint texture(int w,int h,const u8 *rgba,int repeat){ GLuint t; glGenTextures(1,&t); glBindTexture(GL_TEXTURE_2D,t);
  glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_NEAREST); glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_NEAREST);
  glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_S,repeat?GL_REPEAT:GL_CLAMP); glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_WRAP_T,repeat?GL_REPEAT:GL_CLAMP);
  glTexImage2D(GL_TEXTURE_2D,0,GL_RGBA,w,h,0,GL_RGBA,GL_UNSIGNED_BYTE,rgba); return t; }

/* ---- 2D: jedna paczka czworokątów z atlasem czcionki, biały teksel służy prostokątom ---- */
#define Q2 256                /* 1024 wierzchołki: tyle MiniGL bierze w jednej porcji */
#define AT 256              /* atlas AT x AT */
static float bv[Q2*12], bt[Q2*8]; static u8 bc[Q2*16]; static u16 bi[Q2*6]; static int bn; static u8 *gx, *gy;
static void ortho(void){ glViewport(0,0,W,H); glMatrixMode(GL_PROJECTION); glLoadIdentity(); glOrtho(0,W,H,0,-1,1); glMatrixMode(GL_MODELVIEW); glLoadIdentity(); }
static void flush2d(void){ if(!bn) return; ortho(); glDisable(GL_DEPTH_TEST); glEnable(GL_BLEND); glBlendFunc(GL_SRC_ALPHA,GL_ONE_MINUS_SRC_ALPHA);
  glBindTexture(GL_TEXTURE_2D,t2d); arrays(bv,bc,bt); glDrawElements(GL_TRIANGLES,bn*6,GL_UNSIGNED_SHORT,bi); glDisable(GL_BLEND); bn=0; }
static void quad(float x,float y,float w,float h,float u,float v,float tw,float th,const u8 *c,int al){ float *p,*t; u8 *k; int i; if(bn>=Q2) flush2d(); p=bv+bn*12; t=bt+bn*8; k=bc+bn*16;
  for(i=0;i<4;i++){ int r=i==1||i==2, d=i>1; p[i*3]=x+(r?w:0); p[i*3+1]=y+(d?h:0); p[i*3+2]=0; t[i*2]=(u+(r?tw:0))/AT; t[i*2+1]=(v+(d?th:0))/AT; k[i*4]=c[0]; k[i*4+1]=c[1]; k[i*4+2]=c[2]; k[i*4+3]=al; } bn++; }
void rect(int x,int y,int w,int h,int c){ if(w>0&&h>0) quad(x,y,w,h,1,1,0,0,pal[c],255); }
void hline(int x,int y,int w,int c){ rect(x,y,w,1,c); } void vline(int x,int y,int h,int c){ rect(x,y,1,h,c); } void dot(int x,int y,int c){ rect(x,y,1,1,c); }
int text(int x,int y,const char *s,int col){ while(*s){ u32 c=utf(&s); int i; if(c==' '){ x+=glsp; continue; } i=glyph(c); if(i<0) continue;
  quad(x,y,8,glh,gx[i],gy[i],8,glh,pal[col],255); x+=gl[i].w; } return x; }

/* ---- przygotowanie ---- */
static const u8 bayer[16]={0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5};
static u8 *pix; static int make_2d(void){ u32 i,r; int b,x=4,y=0; gx=malloc(ngl); gy=malloc(ngl); if(!gx||!gy) return 0;
  memset(pix,255,AT*AT*4); for(i=0;i<AT*AT;i++) pix[i*4+3]=0;
  for(r=0;r<3;r++) for(b=0;b<3;b++) pix[(r*AT+b)*4+3]=255;
  for(i=0;i<ngl;i++){ if(x+9>AT){ x=0; y+=glh+1; } if(y<4&&x<4) x=4; if(y+(int)glh>AT) return 0; gx[i]=x; gy[i]=y;
    for(r=0;r<glh;r++) for(b=0;b<8;b++) if(gl[i].bits[r]&(128>>b)) pix[((y+r)*AT+x+b)*4+3]=255; x+=9; }
  t2d=texture(AT,AT,pix,0);
  for(i=0;i<64;i++){ int v=I(127.5f+((bayer[((i>>3)&3)*4+(i&3)]+.5f)/16-.5f)*22); pix[i*4]=pix[i*4+1]=pix[i*4+2]=v; pix[i*4+3]=255; } traster=texture(8,8,pix,1);
  for(i=0;i<Q2;i++){ u16 *q=bi+i*6; int k=i*4; q[0]=k;q[1]=k+1;q[2]=k+2;q[3]=k;q[4]=k+2;q[5]=k+3; } return 1; }

/* Planeta: sześcian PN x PN rzucony na kulę; teksele w kolorach palety gry */
#define PN 24
#define PV ((PN+1)*(PN+1))
static V3 pv[6][PV]; static float pf[6][PV*3], pt[PV*2]; static u8 pcol[PV*4], phaze[PV*4];
static V3 cube(int f,float a,float b){ switch(f){ case 0: return v3(1,b,-a); case 1: return v3(-1,b,a); case 2: return v3(a,1,-b); case 3: return v3(a,-1,b); case 4: return v3(a,b,1); default: return v3(-a,b,-1); } }
static void make_planets(void){ int i,f,x,y,k; for(f=0;f<6;f++) for(y=0;y<=PN;y++) for(x=0;x<=PN;x++){ V3 p=vnorm(cube(f,x*2.f/PN-1,y*2.f/PN-1)); k=y*(PN+1)+x; pv[f][k]=p; pf[f][k*3]=p.x; pf[f][k*3+1]=p.y; pf[f][k*3+2]=p.z; pt[k*2]=x/(float)PN; pt[k*2+1]=y/(float)PN; }
  for(i=0;i<2;i++){ u8 tab[64]; const Planet *P=planet+i; int N=P->n, c;
    for(c=0;c<64;c++){ const u8 *p=P->pal+c*3; tab[c]=lookup(p[0],p[1],p[2]); }
    for(f=0;f<6;f++){ const u8 *T=P->tex+f*N*N; for(y=0;y<N;y++) for(x=0;x<N;x++){ const u8 *q=pal[tab[T[y*N+x]]]; u8 *o=pix+(y*N+x)*4; o[0]=q[0];o[1]=q[1];o[2]=q[2];o[3]=255; } tplanet[i][f]=texture(N,N,pix,0); } } }

/* Bryła: trójkąty bez wspólnych wierzchołków (każda ściana ma swój kolor) i lista krawędzi do konturów */
static int make_mesh(const Mesh *m,GMesh *g){ u32 i,k,hs=1,*hd; int j; u32 *nx,ne=0; while(hs<m->nf*3) hs<<=1;
  g->v=malloc(m->nf*36); g->c=malloc(m->nf*12); g->front=malloc(m->nf); g->e=malloc(m->nf*3*sizeof(Edge)); hd=calloc(hs,4); nx=malloc(m->nf*12); if(!g->v||!g->c||!g->front||!g->e||!hd||!nx) return 0;
  for(i=0;i<m->nf;i++){ const Face *f=m->f+i; u16 v[3]; v[0]=f->a; v[1]=f->b; v[2]=f->c;
    for(j=0;j<3;j++){ u16 a=v[j], b=v[(j+1)%3]; const V3 *p=m->v+a; float *o=g->v+i*9+j*3; o[0]=p->x;o[1]=p->y;o[2]=p->z; g->c[i*12+j*4+3]=255;
      if(a>b){ u16 t=a;a=b;b=t; } k=((a*40503u+b)*2654435761u)>>7&(hs-1);
      { u32 q=hd[k]; while(q&&!(g->e[q-1].a==a&&g->e[q-1].b==b&&g->e[q-1].g==0xFFFF)) q=nx[q-1]; if(q) g->e[q-1].g=i; else { Edge *e=g->e+ne; e->a=a; e->b=b; e->f=i; e->g=0xFFFF; nx[ne]=hd[k]; hd[k]=++ne; } } } }
  for(i=k=0;i<ne;i++) if(g->e[i].g!=0xFFFF) g->e[k++]=g->e[i]; g->ne=k; if(k>lmax) lmax=k; free(hd); free(nx); return 1; }

int render_init(void){ u32 i,j; int big; pix=malloc(512*512*4); if(!pix||planet[0].n>512||planet[1].n>512) return 2;
  if(!make_2d()) return 2; make_planets(); free(pix); pix=0;
  gm=calloc(nmesh,sizeof *gm); if(!gm) return 2; for(i=0;i<nmesh;i++) if(mesh[i].nf>=0xFFFF||!make_mesh(mesh+i,gm+i)) return 2;
  lv=malloc(lmax*24+24); lc=malloc(lmax*8+8); sv1=malloc(nstar*12+12); sc1=malloc(nstar*4+4); if(!lv||!lc||!sv1||!sc1) return 2;
  for(j=0,big=0;big<2;big++){ for(i=0;i<nstar;i++) if(star[i].big==big){ sv1[j*3]=star[i].d.x*1000; sv1[j*3+1]=star[i].d.y*1000; sv1[j*3+2]=star[i].d.z*1000; memcpy(sc1+j*4,pal[star[i].col],3); sc1[j*4+3]=255; j++; } if(!big) nsmall=j; }
  nbig=j-nsmall; return glGetError()==GL_NO_ERROR?0:4; }

/* ---- klatka ---- */
void frame_begin(Quat q,V3 s){ const u8 *p=pal[lookup(3,4,10)]; cam=q_mat(q); sun=s; st_tris=st_pix=0; bn=0;
  glViewport(0,0,W,H); glDepthMask(GL_TRUE); glClearColor(p[0]/255.f,p[1]/255.f,p[2]/255.f,1); glClearDepth(1); glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
  glDisable(GL_CULL_FACE); glDisable(GL_DEPTH_TEST); glDisable(GL_BLEND); glShadeModel(GL_SMOOTH); glTexEnvi(GL_TEXTURE_ENV,GL_TEXTURE_ENV_MODE,GL_MODULATE); glDepthFunc(GL_LEQUAL);
  glEnableClientState(GL_VERTEX_ARRAY); glEnableClientState(GL_COLOR_ARRAY); }
static const Mat ID={{1,0,0},{0,1,0},{0,0,1}};
void draw_stars(void){ int k=H/480; if(k<1)k=1; lens(PNEAR,PFAR); place(v3(0,0,0),&ID,1); arrays(sv1,sc1,0);
  glPointSize(k); draw(GL_POINTS,0,nsmall); if(nbig){ glPointSize(k*2); draw(GL_POINTS,nsmall,nbig); } }
/* koło z przejściem barwy od środka do brzegu */
static void disc(float x,float y,float r,const u8 *a,const u8 *b){ float v[14*3*3]; u8 c[14*3*4]; int i,j=0; for(i=0;i<14;i++){ int k; for(k=0;k<3;k++,j++){ float t=(i+(k==2))*6.2831853f/14; v[j*3]=k?x+cosf(t)*r:x; v[j*3+1]=k?y+sinf(t)*r:y; v[j*3+2]=0; memcpy(c+j*4,k?b:a,4); } }
  arrays(v,c,0); draw(GL_TRIANGLES,0,14*3); }
void draw_sun(void){ static const u8 g0[4]={255,200,110,200},g1[4]={150,80,40,0},s[4]={255,250,226,255}; V3 v=view(sun); float x,y,R=H/90+2; if(v.z<.2f) return; x=CX+FX*v.x/v.z; y=CY-FY*v.y/v.z;
  ortho(); glEnable(GL_BLEND); glBlendFunc(GL_SRC_ALPHA,GL_ONE_MINUS_SRC_ALPHA); disc(x,y,R*5,g0,g1); disc(x,y,R,s,s); glDisable(GL_BLEND); }

static u16 pidx[PN*PN*6];
void draw_planet(int i,V3 pos,float spin,int atm){ const Planet *P=planet+i; float R=P->R*.001f, cs=cosf(spin), sn=sinf(spin), D; Mat o; V3 eye,S,n; int f,x,y,k;
  pos=vmul(pos,.001f); D=vlen(pos); if(D<=R) return; n=vmul(pos,1/D);
  { V3 c=view(n); if(c.z<-R*1.02f/D) return; }
  o.r=v3(cs,0,-sn); o.u=v3(0,1,0); o.b=v3(sn,0,cs); /* odwrotność obrotu z renderera programowego */
  eye=vmul(v3(vdot(pos,o.r),vdot(pos,o.u),vdot(pos,o.b)),-1/R); S=v3(vdot(sun,o.r),vdot(sun,o.u),vdot(sun,o.b));
  lens(PNEAR,PFAR); { Mat q; q.r=vmul(o.r,R); q.u=vmul(o.u,R); q.b=vmul(o.b,R); place(pos,&q,1); }
  for(f=0;f<6;f++){ int cnt=0; static u8 vis[PV];
    for(k=0;k<PV;k++){ V3 p=pv[f][k], e=vsub(eye,p); float mu=vdot(p,S), m=mu*1.47f+.09f, h, cz=vdot(p,e); vis[k]=cz>-.02f; m=m<0?0:m>1?1:m;
      pcol[k*4]=byte(.045f+m); pcol[k*4+1]=byte(.05f+m); pcol[k*4+2]=byte(.075f+m); pcol[k*4+3]=255;
      if(atm){ h=1-(cz>0?cz/vlen(e):0); h=h*h*h*.75f; phaze[k*4]=byte(.42f*m); phaze[k*4+1]=byte(.66f*m); phaze[k*4+2]=byte(m); phaze[k*4+3]=byte(h); } }
    for(y=0;y<PN;y++) for(x=0;x<PN;x++){ int a=y*(PN+1)+x; if(vis[a]|vis[a+1]|vis[a+PN+1]|vis[a+PN+2]){ u16 *q=pidx+cnt; q[0]=a;q[1]=a+1;q[2]=a+PN+2;q[3]=a;q[4]=a+PN+2;q[5]=a+PN+1; cnt+=6; } }
    if(!cnt) continue; st_tris+=cnt/3;
    glBindTexture(GL_TEXTURE_2D,tplanet[i][f]); glEnable(GL_CULL_FACE); glCullFace(GL_BACK); glFrontFace(GL_CCW);
    arrays(pf[f],pcol,pt); glDrawElements(GL_TRIANGLES,cnt,GL_UNSIGNED_SHORT,pidx);
    if(atm){ glEnable(GL_BLEND); glBlendFunc(GL_SRC_ALPHA,GL_ONE_MINUS_SRC_ALPHA); arrays(pf[f],phaze,0); glDrawElements(GL_TRIANGLES,cnt,GL_UNSIGNED_SHORT,pidx); glDisable(GL_BLEND); } }
  glDisable(GL_CULL_FACE);
  if(atm){ /* poświata nad horyzontem: pierścienie między brzegiem tarczy a górą atmosfery */
#define RS 96
#define RL 4
    static float v[RS*RL*6*3]; static u8 c[RS*RL*6*4]; V3 e1=vnorm(vcross(fabsf(n.y)<.9f?v3(0,1,0):v3(1,0,0),n)), e2=vcross(n,e1); float Ra=1.013f; int l; k=0;
    for(l=0;l<RL;l++) for(x=0;x<RS;x++){ static const u8 Q[6][2]={{0,0},{1,0},{1,1},{0,0},{1,1},{0,1}}; int j; for(j=0;j<6;j++,k++){ float t=(l+Q[j][1])/(float)RL, r=.998f+(Ra-.998f)*t, ca=r*R/D, sa=fsqrt(1-ca*ca), an=(x+Q[j][0])*6.2831853f/RS, q=1-t, mu; V3 d=vadd(vmul(e1,cosf(an)),vmul(e2,sinf(an))), p=vadd(vmul(n,-ca),vmul(d,sa));
          mu=vdot(p,sun)*3+.4f; mu=mu<0?0:mu>1?1:mu; p=vmul(p,r); v[k*3]=p.x;v[k*3+1]=p.y;v[k*3+2]=p.z; c[k*4]=byte(.012f+.30f*q*q); c[k*4+1]=byte(.016f+.60f*q); c[k*4+2]=byte(.04f+.95f*q); c[k*4+3]=byte(mu*(q*1.6f)); } }
    { Mat q={{0,0,0},{0,0,0},{0,0,0}}; q.r.x=q.u.y=q.b.z=R; place(pos,&q,1); }
    glEnable(GL_BLEND); glBlendFunc(GL_SRC_ALPHA,GL_ONE_MINUS_SRC_ALPHA); arrays(v,c,0); draw(GL_TRIANGLES,0,k); glDisable(GL_BLEND); } }

/* ---- bryły ---- */
static struct { int i; V3 pos; Mat o; } seen[8]; static int nseen;
static void solid(void){ lens(NEAR,FAR); glEnable(GL_DEPTH_TEST); glDepthMask(GL_TRUE); }
void draw_mesh(const Mesh *m,V3 pos,const Mat *o){ GMesh *g=gm+(m-mesh); V3 c=view(pos), S, V, sideV; u32 i; float hx=W*.5f/FX, hy=(Y1-Y0)*.5f/FY;
  if(c.z<-m->rad) return;
  { float kx=fsqrt(1+hx*hx),ky=fsqrt(1+hy*hy); if(c.x-hx*c.z>m->rad*kx||-c.x-hx*c.z>m->rad*kx||c.y-hy*c.z>m->rad*ky||-c.y-hy*c.z>m->rad*ky) return; }
  S=v3(vdot(sun,o->r),vdot(sun,o->u),vdot(sun,o->b)); V=v3(-vdot(pos,o->r),-vdot(pos,o->u),-vdot(pos,o->b)); sideV=vnorm(v3(-S.z,.6f,S.x));
  for(i=0;i<m->nf;i++){ const Face *f=m->f+i; u8 *q=g->c+i*12; float l,am,r,gg,b,e; V3 n=v3(f->n[0]*(1/127.f),f->n[1]*(1/127.f),f->n[2]*(1/127.f));
    g->front[i]=vdot(n,vsub(V,m->v[f->a]))>=0; if(!g->front[i]) n=vmul(n,-1);
    l=vdot(n,S); if(l<0)l=0; l=(float)I(l*9+.5f)*(1/9.f); am=vdot(n,sideV); am=.8f+.35f*(am>0?am:0);
    r=f->col[0]*(1/255.f); gg=f->col[1]*(1/255.f); b=f->col[2]*(1/255.f); e=f->al>6?f->al*(1/255.f):0;
    { float r1=r*(.20f*am+l*1.06f), g1=gg*(.21f*am+l), b1=b*(.32f*am+l*.9f); r=r1+(r*1.12f-r1)*e; gg=g1+(gg*1.12f-g1)*e; b=b1+(b*1.12f-b1)*e; }
    q[0]=q[4]=q[8]=byte(r); q[1]=q[5]=q[9]=byte(gg); q[2]=q[6]=q[10]=byte(b); }
  solid(); place(pos,o,1); arrays(g->v,g->c,0); draw(GL_TRIANGLES,0,m->nf*3); st_tris+=m->nf;
  if(nseen<8){ seen[nseen].i=m-mesh; seen[nseen].pos=pos; seen[nseen].o=*o; nseen++; } }

void draw_flame(V3 pos,const Mat *o,const float *e,float len,u32 seed){ static const float C[3][3]={{.95f,.36f,.10f},{1,.70f,.26f},{1,.97f,.82f}}; static const float cs[8]={1,.707f,0,-.707f,-1,-.707f,0,.707f};
  float v[3*14*9]; u8 c[3*14*12]; int k,i,n; if(len<.02f) return; solid();
  for(k=0;k<3;k++){ float R=e[3]*(.85f-.25f*k), L=e[3]*len*(7.5f-2.2f*k)*(1+.06f*(((seed>>(k*3))&7)-3.5f)); V3 r[8],tip=v3(e[0],e[1],e[2]+L);
    for(i=0;i<8;i++) r[i]=v3(e[0]+cs[i]*R,e[1]+cs[(i+6)&7]*R,e[2]+.05f*k);
    for(n=i=0;i<14;i++){ V3 t[3]; int j; if(i<8){ t[0]=r[i]; t[1]=r[(i+1)&7]; t[2]=tip; } else { t[0]=r[0]; t[1]=r[i-7]; t[2]=r[i-6]; } for(j=0;j<3;j++,n++){ v[n*3]=t[j].x;v[n*3+1]=t[j].y;v[n*3+2]=t[j].z; c[n*4]=byte(C[k][0]);c[n*4+1]=byte(C[k][1]);c[n*4+2]=byte(C[k][2]);c[n*4+3]=255; } }
    place(pos,o,1/(1+.025f*k)); arrays(v,c,0); draw(GL_TRIANGLES,0,n); st_tris+=14; } }

/* Kontury: krawędzie między ścianą zwróconą do kamery a odwróconą, jaśniejsze od ściany */
void outline(void){ int s; solid(); glLineWidth(1); for(s=0;s<nseen;s++){ const Mesh *m=mesh+seen[s].i; const GMesh *g=gm+seen[s].i; u32 i,n=0; if(vlen(seen[s].pos)-m->rad>3000) continue;
    for(i=0;i<g->ne;i++){ const Edge *e=g->e+i; int a=g->front[e->f], j; const u8 *q; const V3 *p; if(a==g->front[e->g]) continue; q=g->c+(a?e->f:e->g)*12;
      for(j=0;j<2;j++,n++){ int t; p=m->v+(j?e->b:e->a); lv[n*3]=p->x; lv[n*3+1]=p->y; lv[n*3+2]=p->z; for(t=0;t<3;t++){ int x=q[t]+(q[t]>>2)+8; lc[n*4+t]=x>255?255:x; } lc[n*4+3]=255; } }
    if(n){ place(seen[s].pos,&seen[s].o,.998f); arrays(lv,lc,0); draw(GL_LINES,0,n); } } }

/* Raster Bayera na całą scenę: wynik = 2 * obraz * wzór, więc czerń zostaje czernią */
void scene_end(void){ nseen=0; glDisable(GL_DEPTH_TEST); if(!opt_big){ float a=W/8.f,b=H/8.f, v[12], t[8]; u8 c[16]; static const u16 q[6]={0,1,2,0,2,3}; int i; for(i=0;i<4;i++){ int r=i==1||i==2,d=i>1; v[i*3]=r?W:0; v[i*3+1]=d?H:0; v[i*3+2]=0; t[i*2]=r?a:0; t[i*2+1]=d?b:0; } memset(c,255,16);
    ortho(); glBindTexture(GL_TEXTURE_2D,traster); glEnable(GL_BLEND); glBlendFunc(GL_DST_COLOR,GL_SRC_COLOR); arrays(v,c,t); glDrawElements(GL_TRIANGLES,6,GL_UNSIGNED_SHORT,q); glDisable(GL_BLEND); } }
void frame_end(void){ flush2d(); }
