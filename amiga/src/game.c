/* Próbka lotu: niska orbita Ziemi, stacja z hangarem, statek gracza i newtonowska fizyka (metry, sekundy). */
#include "sc.h"
#include <stdio.h>
#include <string.h>
#include <math.h>

#define MU 3.98600441e14
#define RST 7471000.0          /* promień orbity stacji, jak w grze */
#define AMAX 196.f
static const char *NAZWY[]={"Krogulec","Szerszeń","Jaskółka","Osa","Wół","Tabor","Gzik","Wędrowiec","Bizon","Kret","Walen"};
#define NSHIP 11
int opt_big, opt_line=1; static int ship, newton, help; static float t, thr, setv, helpt; static D3 P, VV, SP, SV; static Quat q, cq; static V3 w; static const Mesh *Ring, *Hub;
static V3 SUN, MOON;

static D3 d3(double x,double y,double z){ D3 a={x,y,z}; return a; }
static V3 dsub(D3 a,D3 b){ return v3((float)(a.x-b.x),(float)(a.y-b.y),(float)(a.z-b.z)); }
static float clampf(float x,float a,float b){ return x<a?a:x>b?b:x; }
void game_reset(void){ u32 i; V3 u=vnorm(v3(.62f,.42f,.50f)), v=vnorm(vcross(v3(0,1,0),u)); double s=sqrt(MU/RST);
  for(i=0;i<nmesh;i++){ if(!strcmp(mesh[i].name,"station")) Ring=mesh+i; if(!strcmp(mesh[i].name,"hub")) Hub=mesh+i; }
  SUN=vnorm(v3(.80f,.22f,.56f)); MOON=vmul(vnorm(v3(.30f,.16f,-.94f)),384399000.f);
  SP=d3(u.x*RST,u.y*RST,u.z*RST); SV=d3(v.x*s,v.y*s,v.z*s); P=d3(SP.x+260,SP.y+120,SP.z+1900); VV=SV;
  q=q_look(vnorm(v3(-.13f,-.05f,-1)),v3(0,1,0)); cq=q; w=v3(0,0,0); setv=0; thr=0; t=0; help=1; helpt=14; newton=0; }
void game_press(int p){ switch(p){ case P_SHIP: ship=(ship+1)%NSHIP; break; case P_MODE: newton=!newton; { V3 f=vmul(q_mat(q).b,-1); setv=vdot(dsub(VV,SV),f); } break; case P_PIX: opt_big=!opt_big; break; case P_LINE: opt_line=!opt_line; break;
  case P_HELP: help=!help; helpt=1e9f; break; case P_RESET: game_reset(); } }

static void fall(D3 *p,D3 *v,V3 a,double dt){ double r2=p->x*p->x+p->y*p->y+p->z*p->z, k=-MU/(r2*sqrt(r2));
  v->x+=(p->x*k+a.x)*dt; v->y+=(p->y*k+a.y)*dt; v->z+=(p->z*k+a.z)*dt; p->x+=v->x*dt; p->y+=v->y*dt; p->z+=v->z*dt; }
void game_step(float dt,u32 k){ Mat m; V3 a=v3(0,0,0), rot, f; float e=1-expf(-dt*6), an, mainc=(k&K_W?1:0)-(k&K_S?1:0), side=(k&K_D?1:0)-(k&K_A?1:0), vert=(k&K_R?1:0)-(k&K_F?1:0);
  if(dt>.1f) dt=.1f; if(dt<=0) return; t+=dt; if(help&&(helpt-=dt)<0) help=0;
  rot=v3((k&K_DOWN?1:0)-(k&K_UP?1:0),(k&K_LEFT?1:0)-(k&K_RIGHT?1:0),(k&K_Q?1:0)-(k&K_E?1:0));
  w=vadd(w,vmul(vsub(vmul(rot,1.1f),w),e)); an=vlen(w); if(an*dt>1e-6f) q=q_norm(q_mul(q,q_axis(vmul(w,1/an),an*dt)));
  m=q_mat(q); f=vmul(m.b,-1);
  if(newton) a=vadd(vmul(f,mainc>0?AMAX:mainc*AMAX*.5f),vadd(vmul(m.r,side*AMAX*.25f),vmul(m.u,vert*AMAX*.25f)));
  else { V3 v=dsub(VV,SV), want; float l, r=fabsf(setv)*1.1f; if(r<40)r=40; setv=clampf(setv+mainc*r*dt,-3000,20000); if(!mainc&&fabsf(setv)<.4f) setv=0;
    want=vadd(vmul(f,setv),vadd(vmul(m.r,side*25),vmul(m.u,vert*25))); a=vmul(vsub(want,v),1/.4f); l=vlen(a); if(l>AMAX) a=vmul(a,AMAX/l); }
  { float l=clampf(vdot(a,f)/60,0,1); thr+=(l-thr)*(1-expf(-dt*9)); }
  fall(&P,&VV,a,dt); fall(&SP,&SV,v3(0,0,0),dt);
  { float s=cq.x*q.x+cq.y*q.y+cq.z*q.z+cq.w*q.w<0?-1:1, c=1-expf(-dt*4.5f); cq.x+=(q.x*s-cq.x)*c; cq.y+=(q.y*s-cq.y)*c; cq.z+=(q.z*s-cq.z)*c; cq.w+=(q.w*s-cq.w)*c; cq=q_norm(cq); } }

static void dist(char *s,float d){ if(d<10000) sprintf(s,"%d m",(int)d); else { int k=(int)(d/100); sprintf(s,"%d,%d km",k/10,k%10); } }
static void plate(int x,int y,int w0,int h,int bg,int ed,int hi){ rect(x+2,y,w0-4,h,bg); rect(x,y+2,w0,h-4,bg); hline(x+2,y,w0-4,hi); hline(x+2,y+h-1,w0-4,ed); vline(x,y+2,h-4,hi); vline(x+w0-1,y+2,h-4,ed); }
static void segs(int x,int y,int n,int on,int c,int off){ int i; for(i=0;i<n;i++) rect(x+i*4,y,3,5,i<on?c:off); }
void game_draw(const Perf *pf){ const Mesh *M=mesh+ship; Mat o=q_mat(q), c=q_mat(cq), R; int top=15, bot=46, wide=W>=480; float rad=M->rad, ang; V3 cam, st, off; char b[96]; int i,x,y;
  int white=nearest(240,242,248), dim=nearest(140,152,176), blue=nearest(18,44,118), bl2=nearest(80,141,204), bl0=nearest(7,21,73), org=nearest(121,54,20), or2=nearest(250,183,120), or0=nearest(75,30,10), cy=nearest(144,211,245), yel=nearest(255,229,163), grn=nearest(118,191,128), blk=nearest(3,4,10), nav=nearest(10,14,40);
  set_view(W,H,top,bot,W>=640&&H==256?2.13f:H==256?1.067f:1.f);
  off=vadd(vmul(c.b,rad*2.7f),vmul(c.u,rad*.78f)); cam=vadd(dsub(P,d3(0,0,0)),off); st=vsub(dsub(SP,P),off);
  frame_begin(cq,SUN); draw_stars(); draw_sun(); draw_planet(1,vsub(MOON,cam),2.1f,0); draw_planet(0,vmul(cam,-1),1.15f+t*7.292e-5f,1);
  ang=t*.12f; R.r=v3(cosf(ang),sinf(ang),0); R.u=v3(-sinf(ang),cosf(ang),0); R.b=v3(0,0,1); if(Ring) draw_mesh(Ring,st,&R);
  R.r=v3(1,0,0); R.u=v3(0,1,0); if(Hub) draw_mesh(Hub,st,&R);
  draw_mesh(M,vmul(off,-1),&o); for(i=0;i<(int)M->ne;i++) draw_flame(vmul(off,-1),&o,M->e+i*4,.10f+thr,(u32)(t*30)*2654435761u>>((i&3)+8));
  if(opt_line) outline();
  scene_end();
  { V3 v=dsub(VV,SV), d=dsub(SP,P); float D=vlen(d), sp=vlen(v), cl=D>0?vdot(v,d)/D:0; double al=sqrt(P.x*P.x+P.y*P.y+P.z*P.z)-planet[0].R;
    if(project(st,&x,&y)&&x>8&&x<W-8&&y>top+8&&y<H-bot-8){ int s=D>9000?6:(int)(520*H/D*.6f); if(s<6)s=6; if(s<H/3){ hline(x-s,y-s,4,cy); vline(x-s,y-s,4,cy); hline(x+s-3,y-s,4,cy); vline(x+s,y-s,4,cy); hline(x-s,y+s,4,cy); vline(x-s,y+s-3,4,cy); hline(x+s-3,y+s,4,cy); vline(x+s,y+s-3,4,cy); } }
    if(sp>1&&project(v,&x,&y)&&y>top+3&&y<H-bot-3&&x>3&&x<W-3){ hline(x-4,y,3,grn); hline(x+2,y,3,grn); vline(x,y-4,3,grn); vline(x,y+2,3,grn); }
    rect(0,0,W,top,nav); hline(0,top-1,W,bl2); x=text(5,1,"STORM CRAFT",yel); text(x+8,1,NAZWY[ship],white); { const char *s=newton?"Lot newtonowski":"Lot ze wspomaganiem"; text(W-5-text_w(s),1,s,cy); }
    rect(0,H-bot,W,bot,blk); hline(0,H-bot,W,bl2); y=H-bot+3; { int pw=W*3/8-4, rx=W/2, ry=y+21, rw=W/8-6;
      plate(3,y,pw,bot-6,blue,bl0,bl2); text(9,y+1,"Prędkość",dim); sprintf(b,"%d m/s",(int)(sp+.5f)); text(pw-4-text_w(b),y+1,b,white);
      if(newton){ text(9,y+13,"Wysokość",dim); dist(b,(float)al); } else { text(9,y+13,"Zadana",dim); sprintf(b,"%d m/s",(int)setv); } text(pw-4-text_w(b),y+13,b,white);
      text(9,y+25,"Ciąg",dim); { int n=(pw-46)/4; segs(pw-3-n*4,y+30,n,(int)(thr*n+.5f),thr>.6f?or2:cy,bl0); }
      x=W-3-pw; plate(x,y,pw,bot-6,org,or0,or2); text(x+6,y+1,wide?"Cel: Węzeł Kamień":"Węzeł Kamień",yel); dist(b,D); text(W-9-text_w(b),y+1,b,white);
      text(x+6,y+13,"Zbliżanie",or2); sprintf(b,"%d m/s",(int)cl); text(W-9-text_w(b),y+13,b,white);
      if(pf){ sprintf(b,wide?"%d kl./s, obraz %d ms, wysyłka %d ms":"%d kl./s  %d+%d ms",(int)(pf->fps+.5f),(int)(pf->ms_draw+.5f),(int)(pf->ms_show+.5f)); text(x+6,y+25,b,white); }
      /* radar */ { V3 r; float l; int j; plate(rx-rw,y,rw*2,bot-6,nav,bl0,bl2); for(j=0;j<32;j++){ float a=j*.19635f; x=rx+(int)(cosf(a)*(rw-6)); i=ry-2+(int)(sinf(a)*15); dot(x,i,bl2); x=rx+(int)(cosf(a)*(rw-6)*.5f); i=ry-2+(int)(sinf(a)*7.5f); dot(x,i,blue); }
        r=v3(vdot(d,o.r),vdot(d,o.u),vdot(d,o.b)); l=log10f(D+1)/5; if(l>1)l=1; l/=D+1; x=rx+(int)(r.x*l*(rw-8)); i=ry-2+(int)(r.z*l*14); { int h=(int)(r.y*l*10); if(h>0) vline(x,i-h,h,grn); else if(h<0) vline(x,i,-h,grn); rect(x-1,i-h-1,3,3,grn); } rect(rx-1,ry-3,2,2,white); } } }
  if(help){ static const char *H1[]={"Strzałki","Q, E","W, S","A, D, R, F","M","Tab","P","K","Backspace","H","Esc",0}, *H2[]={"obrót statku","przechył","szybciej, wolniej (ciąg)","silniczki boczne","wspomaganie albo lot newtonowski","następny statek",0,"kontury","od początku","pomoc","koniec",0};
    int n=11, hh=n*13+8, ww=wide?290:276, x0=(W-ww)/2, y0=top+8; plate(x0,y0,ww,hh,bl0,blk,bl2); for(i=0;i<n;i++){ text(x0+8,y0+4+i*13,H1[i],yel); text(x0+78,y0+4+i*13,H2[i]?H2[i]:opt_big_name,white); } }  frame_end(); }
