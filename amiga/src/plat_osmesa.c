/* Podgląd wersji GL na PC (OSMesa): osmesa <dat> <szer> <wys> <prefiks>, te same klatki co plat_host.c */
#include "sc.h"
#include <GL/osmesa.h>
#include <GL/gl.h>
#include <stdio.h>
#include <stdlib.h>
int main(int c,char **v){ int i=0,j=0,x,y; u8 *o; OSMesaContext k; GLenum e; Perf p={"podgląd",9,3,60}; if(c<5||(i=load_data(v[1]))){ printf("blad danych %d\n",i); return 1; }
  W=atoi(v[2]); H=atoi(v[3]); o=malloc(W*H*4); k=OSMesaCreateContextExt(OSMESA_RGBA,24,0,0,0); if(!o||!k||!OSMesaMakeCurrent(k,o,GL_UNSIGNED_BYTE,W,H)){ printf("brak kontekstu\n"); return 1; }
  if((i=render_init())){ printf("render_init %d\n",i); return 1; } game_reset();
  for(i=0;i<900;i++){ u32 q=0; if(i==20){ game_press(P_HELP); game_press(P_SHIP); } if(i>30&&i<190) q|=K_W; if(i>200&&i<230) q|=K_LEFT|K_UP; if(i==300){ game_press(P_SHIP); game_press(P_MODE); } if(i>300&&i<360) q|=K_RIGHT|K_Q; if(i>420&&i<460) q|=K_DOWN|K_W; if(i==600) game_press(P_SHIP);
    game_step(1/30.f,q); if(i==5||i==120||i==225||i==330||i==450||i==700){ char s[200]; FILE *f; game_draw(&p); glFinish(); sprintf(s,"%s%d.ppm",v[4],j++); f=fopen(s,"wb"); fprintf(f,"P6\n%d %d\n255\n",W,H); for(y=H-1;y>=0;y--) for(x=0;x<W;x++) fwrite(o+(y*W+x)*4,1,3,f); fclose(f); printf("%d tri %u\n",i,st_tris); } }
  e=glGetError(); printf("blad GL: 0x%x\n",e); return e!=0; }
