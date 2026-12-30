/* Wspólne dla obu rendererów: matematyka, wczytywanie stormcraft.dat, czcionka */
#include "data.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

u8 pal[NPAL_MAX][3]; u32 npal; Mesh *mesh; u32 nmesh; Planet planet[2]; Star *star; u32 nstar; Glyph *gl; u32 ngl, glh, glsp;
u8 darker[NPAL_MAX], lighter[NPAL_MAX];
static u8 *lut, *data;

float fsqrt(float x){ return sqrtf(x); }
float vlen(V3 a){ return sqrtf(vdot(a,a)); }
V3 vnorm(V3 a){ float l=vlen(a); return l>0?vmul(a,1/l):a; }
Mat q_mat(Quat q){ Mat m; float x=q.x,y=q.y,z=q.z,w=q.w;
  m.r=v3(1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)); m.u=v3(2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)); m.b=v3(2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)); return m; }
Quat q_mul(Quat a, Quat b){ Quat r={a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y, a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x, a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w, a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z}; return r; }
Quat q_norm(Quat q){ float l=1/sqrtf(q.x*q.x+q.y*q.y+q.z*q.z+q.w*q.w); q.x*=l;q.y*=l;q.z*=l;q.w*=l; return q; }
Quat q_axis(V3 a, float t){ float s=sinf(t*.5f); Quat q={a.x*s,a.y*s,a.z*s,cosf(t*.5f)}; return q; }
Quat q_look(V3 f, V3 up){ V3 z=vnorm(vmul(f,-1)), x=vnorm(vcross(up,z)), y=vcross(z,x); float t=x.x+y.y+z.z,s; Quat q;
  if(t>0){ s=sqrtf(t+1)*2; q.x=(y.z-z.y)/s; q.y=(z.x-x.z)/s; q.z=(x.y-y.x)/s; q.w=s/4; }
  else if(x.x>y.y&&x.x>z.z){ s=sqrtf(1+x.x-y.y-z.z)*2; q.x=s/4; q.y=(y.x+x.y)/s; q.z=(z.x+x.z)/s; q.w=(y.z-z.y)/s; }
  else if(y.y>z.z){ s=sqrtf(1+y.y-x.x-z.z)*2; q.x=(y.x+x.y)/s; q.y=s/4; q.z=(z.y+y.z)/s; q.w=(z.x-x.z)/s; }
  else { s=sqrtf(1+z.z-x.x-y.y)*2; q.x=(z.x+x.z)/s; q.y=(z.y+y.z)/s; q.z=s/4; q.w=(x.y-y.x)/s; }
  return q_norm(q); }

/* ---- dane ---- */
static u8 *rp, *rend; static int bad;
static u8 *take(u32 n){ u8 *p=rp; if(n>(u32)(rend-rp)){ bad=1; return data; } rp+=n; return p; }
static u32 r32(void){ u8 *p=take(4); return (u32)p[0]<<24|(u32)p[1]<<16|(u32)p[2]<<8|p[3]; }
static u32 r16(void){ u8 *p=take(2); return (u32)p[0]<<8|p[1]; }
static float rf(void){ union{u32 u;float f;}x; x.u=r32(); return x.f; }
static void align4(void){ while((rp-data)&3) rp++; }
u8 lookup(int r,int g,int b){ if(r<0)r=0; if(g<0)g=0; if(b<0)b=0; if(r>255)r=255; if(g>255)g=255; if(b>255)b=255;
  return lut[(((r*63+127)/255)<<12)|(((g*63+127)/255)<<6)|((b*63+127)/255)]; }
u8 nearest(int r,int g,int b){ return lookup(r,g,b); }

int load_data(const char *path){
  FILE *f=fopen(path,"rb"); long n; u32 i,j; if(!f) return 1;
  fseek(f,0,SEEK_END); n=ftell(f); fseek(f,0,SEEK_SET); if(n<1000){ fclose(f); return 2; }
  data=malloc(n+16); if(!data||fread(data,1,n,f)!=(size_t)n){ fclose(f); return 2; } fclose(f);
  rp=data; rend=data+n; if(memcmp(take(4),"SCD1",4)) return 3;
  npal=r32(); if(npal>NPAL_MAX) return 3; for(i=0;i<npal;i++){ u8 *p=take(4); pal[i][0]=p[0];pal[i][1]=p[1];pal[i][2]=p[2]; }
  lut=take(262144);
  ngl=r32(); glh=r32(); glsp=r32(); if(bad||ngl>1000) return 3; gl=malloc(ngl*sizeof *gl);
  for(i=0;i<ngl;i++){ u8 *p; gl[i].code=r16(); p=take(2); gl[i].w=p[0]; gl[i].bits=take(glh); align4(); }
  nstar=r32(); if(bad||nstar>20000) return 3; star=malloc(nstar*sizeof *star);
  for(i=0;i<nstar;i++){ u8 *p; star[i].d.x=rf(); star[i].d.y=rf(); star[i].d.z=rf(); p=take(4); star[i].col=lookup(p[0],p[1],p[2]); star[i].big=p[3]; }
  for(i=0;i<2;i++){ planet[i].n=r32(); planet[i].R=rf(); planet[i].pal=take(192); planet[i].tex=take(6*planet[i].n*planet[i].n); align4(); }
  nmesh=r32(); if(bad||nmesh>100) return 3; mesh=calloc(nmesh,sizeof *mesh);
  for(i=0;i<nmesh;i++){ Mesh *m=mesh+i; memcpy(m->name,take(16),16); m->nv=r32(); m->nf=r32(); m->ne=r32(); m->rad=rf();
    if(bad||m->nv>65535||m->nf>200000||m->ne>64) return 3;
    m->v=malloc(m->nv*sizeof(V3)); m->f=malloc(m->nf*sizeof(Face)); m->e=malloc(m->ne*16+4); if(!m->v||!m->f||!m->e) return 2;
    for(j=0;j<m->nv;j++){ m->v[j].x=rf(); m->v[j].y=rf(); m->v[j].z=rf(); }
    for(j=0;j<m->nf;j++){ Face *q=m->f+j; u8 *p; q->a=r16(); q->b=r16(); q->c=r16(); p=take(8); q->n[0]=(signed char)p[0]; q->n[1]=(signed char)p[1]; q->n[2]=(signed char)p[2]; q->col[0]=p[3]; q->col[1]=p[4]; q->col[2]=p[5]; q->al=p[6]; if(q->a>=m->nv||q->b>=m->nv||q->c>=m->nv) return 3; }
    for(j=0;j<m->ne*4;j++) m->e[j]=rf(); }
  for(i=0;i<npal;i++){ int r=pal[i][0],g=pal[i][1],b=pal[i][2]; darker[i]=lookup(r/2,g/2,b/2); lighter[i]=(r*3+g*6+b)>2300?i:lookup(r*5/4+4,g*5/4+4,b*5/4+4); }
  return bad?2:0; }


/* ---- czcionka ---- */
u32 utf(const char **s){ const u8 *p=(const u8*)*s; u32 c=*p++; if(c>=0xE0&&p[0]&&p[1]){ c=(c&15)<<12|(p[0]&63)<<6|(p[1]&63); p+=2; } else if(c>=0xC0&&p[0]) c=(c&31)<<6|(*p++&63); *s=(const char*)p; return c; }
int glyph(u32 c){ u32 i; for(i=0;i<ngl;i++) if(gl[i].code==c) return i; return -1; }
int text_w(const char *s){ int w=0,i; while(*s){ u32 c=utf(&s); if(c==' ') w+=glsp; else if((i=glyph(c))>=0) w+=gl[i].w; } return w; }
