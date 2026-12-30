/* Podgląd na zwykłym komputerze: rysuje wybrane klatki do plików PPM. host <dat> <szer> <wys> <prefiks> */
#include "sc.h"
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
static void save(const char *p,int n){ char s[200]; FILE *f; int i; sprintf(s,"%s%d.ppm",p,n); f=fopen(s,"wb"); fprintf(f,"P6\n%d %d\n255\n",W,H); for(i=0;i<W*H;i++) fwrite(pal[fb[i]],1,3,f); fclose(f); }
int main(int c,char **v){ int i,j=0; clock_t t0; Perf p={"podgląd",9,3,60}; if(c<5||(i=load_data(v[1]))||(i=render_init())){ printf("blad %d\n",i); return 1; } W=atoi(v[2]); H=atoi(v[3]); game_reset(); t0=clock();
  for(i=0;i<900;i++){ u32 k=0; if(i==20){ game_press(P_HELP); game_press(P_SHIP); } if(i>30&&i<190) k|=K_W; if(i>200&&i<230) k|=K_LEFT|K_UP; if(i==300){ game_press(P_SHIP); game_press(P_MODE); } if(i>300&&i<360) k|=K_RIGHT|K_Q; if(i>420&&i<460) k|=K_DOWN|K_W; if(i==600) game_press(P_SHIP);
    game_step(1/30.f,k); if(i==5||i==120||i==225||i==330||i==450||i==700){ game_draw(&p); save(v[4],j++); printf("%d tri %u pix %u\n",i,st_tris,st_pix); } }
  printf("%.0f ms\n",(clock()-t0)*1000./CLOCKS_PER_SEC); return 0; }
