/* Amiga z PiStorm3D: obraz liczy GPU Raspberry Pi przez minigl.library (wersja 30, Aminet util/libs/PiStorm3D).
   Argumenty: WIDTH/K/N, HEIGHT/K/N, WINDOW/S (okno zamiast pełnego ekranu), NOSYNC/S, BENCH/S */
#include "amiga.h"
#include "gl_inc.h"
#include <stdlib.h>
#include <string.h>
#include <dos/dos.h>
#include <dos/rdargs.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <proto/intuition.h>

const char *ver="$VER: StormCraft3D 0.2 (25.12.2026) probka";
unsigned long __stack=262144;
static int SW=640, SH=480, lib, ctx; static struct Window *win; static char disp[80];

/* Dziennik zamykany po każdym wpisie: po zawieszeniu widać ostatni krok */
static void note(const char *a,const char *b){ FILE *f=fopen("PROGDIR:stormcraft3d.log","a"); if(f){ fprintf(f,"%s%s\n",a,b?b:"brak"); fclose(f); } }
static void head(const char *tryb){ FILE *f=fopen("PROGDIR:stormcraft3d.log","a"); if(!f) return; fprintf(f,"--- Storm Craft 0.2 (PiStorm3D), %s\n",tryb); log_machine(f);
  libver(f,"cybergraphics.library"); libver(f,"Picasso96API.library"); libver(f,"rtg.library"); libver(f,"minigl.library"); fclose(f); }
static void close_all(void){ if(ctx){ mglDeleteContext(); ctx=0; } if(lib){ MiniGLClose(); lib=0; } clock_close(); }
static int fail(const char *s){ note("blad: ",s); close_all(); say(s); return 20; }

int main(int argc,char **argv){ LONG a[5]={0,0,0,0,0}; struct RDArgs *rd=0; int i,n=0,tot=0,bench,okno,nosync; double t0,t1,t2,last,tb,sd=0,ss=0,sT=0,SD=0,SS=0; Perf p={disp,0,0,0};
  if(argc>0){ rd=ReadArgs((STRPTR)"WIDTH/K/N,HEIGHT/K/N,WINDOW/S,NOSYNC/S,BENCH/S",a,0); if(!rd){ PrintFault(IoErr(),(STRPTR)"StormCraft3D"); return 20; } }
  if(a[0]) SW=*(LONG*)a[0]; if(a[1]) SH=*(LONG*)a[1]; okno=a[2]!=0; bench=a[4]!=0; nosync=a[3]||bench; if(rd) FreeArgs(rd);
  if(SW<320)SW=320; if(SH<240)SH=240; if(SW>1920)SW=1920; if(SH>1200)SH=1200;
  if(!fpu_init()){ say("Potrzebny procesor z FPU."); return 20; }
  head(bench?"test predkosci":"start"); if(!clock_open()) return fail("Brak timer.device.");
  i=load_data("PROGDIR:stormcraft.dat"); if(i) return fail(i==1?"Brak pliku stormcraft.dat obok programu.":i==2?"Za malo pamieci fast albo uszkodzony plik.":"Zly plik stormcraft.dat.");
  note("krok: ","otwieram minigl.library"); if(!MiniGLOpen()) return fail("Nie moge otworzyc minigl.library.\nPotrzebna jest wersja 30 z pakietu PiStorm3D\n(Aminet: util/libs/PiStorm3D), skopiowana do LIBS:.");
  lib=1; mglChooseWindowMode(okno?GL_TRUE:GL_FALSE); note("krok: ",okno?"otwieram okno":"otwieram ekran");
  if(!mglCreateContext(0,0,SW,SH)) return fail("PiStorm3D nie otworzyl obrazu.\nSprawdz: tryby 32-bitowe tylko BGRA32, brak fast_page_zero\nw config.txt, wszystkie biblioteki z jednej wersji Picasso96.\nMozna tez sprobowac: StormCraft3D WINDOW");
  ctx=1; note("GPU: ",(const char*)glGetString(GL_RENDERER)); note("GL: ",(const char*)glGetString(GL_VERSION));
  win=(struct Window*)mglGetInputWindowHandle(); if(!win) win=(struct Window*)mglGetWindowHandle(); if(!win) return fail("Brak okna do odczytu klawiszy.");
  ModifyIDCMP(win,win->IDCMPFlags|IDCMP_RAWKEY|IDCMP_INACTIVEWINDOW|IDCMP_CLOSEWINDOW); if(!win->UserPort) return fail("Brak portu klawiatury."); ActivateWindow(win);
  mglEnableSync(nosync?GL_FALSE:GL_TRUE); note("krok: ","wysylam tekstury i bryly"); i=render_init(); if(i) return fail(i==2?"Za malo pamieci fast.":"PiStorm3D odrzucil tekstury.");
  sprintf(disp,"PiStorm3D %dx%d %s",SW,SH,okno?"okno":"ekran"); note("obraz: ",disp); note("krok: ","rysuje"); W=SW; H=SH;
  game_reset(); if(bench) game_press(P_HELP); tb=last=now();
  while(!quit){ u32 k; W=SW; H=SH; poll(win,bench); t0=now(); k=keys;
    if(bench){ k=tot<150?K_W:tot<250?K_LEFT|K_UP:tot<400?K_RIGHT|K_Q:K_DOWN; if(tot==200||tot==300||tot==400) game_press(P_SHIP); if(tot>=500) break; }
    game_step(bench?1/30.f:(float)(t0-last),k); last=t0; game_draw(&p); t1=now(); mglSwitchDisplay(); t2=now(); if(!tot) note("krok: ","pierwsza klatka gotowa");
    sd+=t1-t0; ss+=t2-t1; SD+=t1-t0; SS+=t2-t1; sT+=t2-t0; n++; tot++; if(sT>.5){ p.ms_draw=sd*1000/n; p.ms_show=ss*1000/n; p.fps=n/sT; n=0; sd=ss=sT=0; } }
  { FILE *f=fopen("PROGDIR:stormcraft3d.log","a"); double t=now()-tb; if(f){ if(tot&&t>0) fprintf(f,"klatki: %d, %.1f kl./s, przygotowanie %.2f ms, GPU i pokazanie %.2f ms\n",tot,tot/t,SD*1000/tot,SS*1000/tot); fprintf(f,"blad GL: 0x%x\nkoniec\n",(unsigned)glGetError()); fclose(f); } }
  close_all(); if(bench) printf("Wynik zapisany w pliku stormcraft3d.log\n"); return 0; }
