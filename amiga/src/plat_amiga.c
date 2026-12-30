/* Warstwa Amigi: ekran RTG (cybergraphics.library, także z Picasso96) albo AGA, klawiatura, zegar, dziennik.
   Argumenty: AGA/S, WIDTH/K/N, HEIGHT/K/N, MODEID/K, BENCH/S, SINGLE/S (jeden bufor obrazu) */
#include "amiga.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <exec/exec.h>
#include <dos/dos.h>
#include <dos/rdargs.h>
#include <intuition/intuition.h>
#include <graphics/gfxbase.h>
#include <graphics/displayinfo.h>
#include <cybergraphx/cybergraphics.h>
#include <workbench/startup.h>
#include <proto/exec.h>
#include <proto/dos.h>
#include <proto/intuition.h>
#include <proto/graphics.h>
#include <proto/cybergraphics.h>

const char *ver="$VER: StormCraft 0.2 (25.12.2026) probka";
unsigned long __stack=131072;
struct Library *CyberGfxBase;
static struct Screen *scr; static struct Window *win; static struct ScreenBuffer *sb[2]; static struct MsgPort *safe;
static struct BitMap *copybm; static struct RastPort rp; static int cgx, single, back, safeok=1, SW, SH; static ULONG modeid; static UWORD *nullptr_; static char disp[80]; static u8 *big;

/* 8 płatów z bufora bajtowego: transpozycja 8x8 bitów, po 32 piksele naraz */
static void c2p(const u8 *s, struct BitMap *bm, int w, int h){ int x,y,i; int bpr=bm->BytesPerRow;
  for(y=0;y<h;y++){ ULONG *p[8]; for(i=0;i<8;i++) p[i]=(ULONG*)(bm->Planes[i]+y*bpr);
    for(x=0;x<w;x+=32,s+=32){ u32 o[8]={0,0,0,0,0,0,0,0}; for(i=0;i<4;i++){ const u32 *q=(const u32*)(s+i*8); u32 a=q[0],b=q[1],t;
        t=(a^(a>>7))&0x00AA00AA; a^=t^(t<<7); t=(b^(b>>7))&0x00AA00AA; b^=t^(t<<7);
        t=(a^(a>>14))&0x0000CCCC; a^=t^(t<<14); t=(b^(b>>14))&0x0000CCCC; b^=t^(t<<14);
        t=(a&0xF0F0F0F0)|((b>>4)&0x0F0F0F0F); b=((a<<4)&0xF0F0F0F0)|(b&0x0F0F0F0F); a=t;
        o[7]=o[7]<<8|a>>24; o[6]=o[6]<<8|((a>>16)&255); o[5]=o[5]<<8|((a>>8)&255); o[4]=o[4]<<8|(a&255);
        o[3]=o[3]<<8|b>>24; o[2]=o[2]<<8|((b>>16)&255); o[1]=o[1]<<8|((b>>8)&255); o[0]=o[0]<<8|(b&255); }
      for(i=0;i<8;i++) *p[i]++=o[i]; } } }

static void close_all(void){ int i; if(win){ ClearPointer(win); CloseWindow(win); win=0; }
  if(scr){ if(sb[0]&&sb[1]){ if(!safeok) { WaitPort(safe); while(GetMsg(safe)); safeok=1; } if(back==0){ while(!ChangeScreenBuffer(scr,sb[0])) WaitTOF(); WaitPort(safe); while(GetMsg(safe)); } }
    for(i=0;i<2;i++) if(sb[i]){ FreeScreenBuffer(scr,sb[i]); sb[i]=0; } CloseScreen(scr); scr=0; }
  if(safe){ DeleteMsgPort(safe); safe=0; } if(nullptr_){ FreeVec(nullptr_); nullptr_=0; } if(CyberGfxBase){ CloseLibrary(CyberGfxBase); CyberGfxBase=0; } clock_close(); }

static int open_screen(void){ static ULONG cm[NPAL_MAX*3+2]; u32 i; struct TagItem t[]={{SA_Width,SW},{SA_Height,SH},{SA_Depth,8},{SA_DisplayID,modeid},{SA_Type,CUSTOMSCREEN},{SA_Quiet,TRUE},{SA_ShowTitle,FALSE},{SA_Draggable,FALSE},{SA_Colors32,(ULONG)cm},{SA_Exclusive,FALSE},{TAG_DONE,0}};
  cm[0]=npal<<16; for(i=0;i<npal*3;i++) cm[i+1]=pal[i/3][i%3]*0x01010101UL; cm[npal*3+1]=0;
  scr=OpenScreenTagList(0,t); if(!scr) return 0;
  SW=scr->Width; SH=scr->Height; safe=CreateMsgPort(); if(safe&&!single){ sb[0]=AllocScreenBuffer(scr,0,SB_SCREEN_BITMAP); sb[1]=AllocScreenBuffer(scr,0,SB_COPY_BITMAP); if(sb[0]&&sb[1]){ sb[0]->sb_DBufInfo->dbi_SafeMessage.mn_ReplyPort=safe; sb[1]->sb_DBufInfo->dbi_SafeMessage.mn_ReplyPort=safe; back=1; } else for(i=0;i<2;i++) if(sb[i]){ FreeScreenBuffer(scr,sb[i]); sb[i]=0; } }
  win=OpenWindowTags(0,WA_CustomScreen,(ULONG)scr,WA_Left,0,WA_Top,0,WA_Width,SW,WA_Height,SH,WA_Backdrop,TRUE,WA_Borderless,TRUE,WA_Activate,TRUE,WA_RMBTrap,TRUE,WA_NoCareRefresh,TRUE,WA_ReportMouse,FALSE,WA_IDCMP,IDCMP_RAWKEY|IDCMP_INACTIVEWINDOW,TAG_DONE);
  if(!win) return 0; nullptr_=AllocVec(16,MEMF_CHIP|MEMF_CLEAR); if(nullptr_) SetPointer(win,nullptr_,1,16,0,0); return 1; }

static void show(void){ const u8 *src=fb; int w=W,h=H; struct BitMap *bm;
  if(opt_big){ int x,y; for(y=0;y<h;y++){ u8 *d=big+y*2*SW; const u8 *s=fb+y*W; for(x=0;x<w;x++){ d[x*2]=d[x*2+1]=s[x]; } memcpy(d+SW,d,SW); } src=big; w=SW; h=SH&~1; }
  if(sb[1]&&!safeok){ WaitPort(safe); while(GetMsg(safe)); safeok=1; }
  bm=sb[1]?sb[back]->sb_BitMap:scr->RastPort.BitMap; copybm=bm;
  if(cgx){ UBYTE *base=0; ULONG bpr=0, pf=~0UL; APTR l=LockBitMapTags(bm,LBMI_BASEADDRESS,(ULONG)&base,LBMI_BYTESPERROW,(ULONG)&bpr,LBMI_PIXFMT,(ULONG)&pf,TAG_DONE); int ok=l&&base&&pf==PIXFMT_LUT8;
    if(ok){ int y; for(y=0;y<h;y++) CopyMem((APTR)(src+y*w),base+y*bpr,w); } if(l) UnLockBitMap(l);
    if(!ok){ InitRastPort(&rp); rp.BitMap=bm; WriteChunkyPixels(&rp,0,0,w-1,h-1,(APTR)src,w); } } else c2p(src,bm,w,h);
  if(sb[1]){ WaitBlit(); if(ChangeScreenBuffer(scr,sb[back])){ safeok=0; back^=1; } } }

static void log_out(const char *tryb,int n,double td,double ts,double tt){ FILE *f=fopen("PROGDIR:stormcraft.log","a"); struct DisplayInfo di; if(!f) return; memset(&di,0,sizeof di); GetDisplayInfoData(0,(UBYTE*)&di,sizeof di,DTAG_DISP,modeid);
  fprintf(f,"--- Storm Craft 0.2 (procesor), %s\n",tryb); log_machine(f);
  libver(f,"cybergraphics.library"); libver(f,"Picasso96API.library"); libver(f,"minigl.library"); libver(f,"ahi.device");
  fprintf(f,"ekran: %s, tryb 0x%08lx, bufory: %s\n",disp,(unsigned long)modeid,sb[1]?"2":"1"); if(n>0) fprintf(f,"klatki: %d, %.1f kl./s, rysowanie %.2f ms, wysylka %.2f ms\n",n,n/tt,td*1000/n,ts*1000/n); fclose(f); }

int main(int argc,char **argv){ LONG a[6]={0,0,0,0,0,0}; int r,n=0,bench,i,tot=0; double t0,t1,t2,last,tb,sd=0,ss=0,sT=0,SD=0,SS=0; Perf p={disp,0,0,0}; ULONG want=INVALID_ID; struct RDArgs *rd=0;
  if(argc>0){ rd=ReadArgs((STRPTR)"AGA/S,WIDTH/K/N,HEIGHT/K/N,MODEID/K,BENCH/S,SINGLE/S",a,0); if(!rd){ PrintFault(IoErr(),(STRPTR)"StormCraft"); return 20; } }
  if(!fpu_init()){ say("Potrzebny procesor z FPU."); if(rd) FreeArgs(rd); return 20; }
  bench=a[4]; single=a[5]; SW=a[1]?*(LONG*)a[1]:640; SH=a[2]?*(LONG*)a[2]:480; if(a[3]) want=strtoul((char*)a[3],0,0); if(SW>MAXW)SW=MAXW; if(SH>MAXH)SH=MAXH; if(SW<320)SW=320; if(SH<200)SH=200; r=a[0];
  if(rd) FreeArgs(rd);
  i=load_data("PROGDIR:stormcraft.dat"); if(!i) i=render_init(); if(i){ say(i==1?"Brak pliku stormcraft.dat obok programu.":i==2?"Za malo pamieci fast albo uszkodzony plik.":"Zly plik stormcraft.dat."); return 20; }
  if(!clock_open()) return 20;
  /* AROS przy zmianie bufora gasi obraz na jedno pole, więc tam jeden bufor */
  { struct Library *l=OpenLibrary((STRPTR)"aros.library",0); if(l){ single=1; CloseLibrary(l); } }
  if(!r&&(CyberGfxBase=OpenLibrary((STRPTR)"cybergraphics.library",40))){ modeid=want!=INVALID_ID?want:BestCModeIDTags(CYBRBIDTG_Depth,8,CYBRBIDTG_NominalWidth,SW,CYBRBIDTG_NominalHeight,SH,TAG_DONE); if(modeid!=INVALID_ID&&IsCyberModeID(modeid)) cgx=1; }
  if(cgx&&!open_screen()){ int sw=SW,sh=SH; struct Library *k=CyberGfxBase; (void)sw;(void)sh; if(win){CloseWindow(win);win=0;} if(scr){ for(i=0;i<2;i++) if(sb[i]){FreeScreenBuffer(scr,sb[i]);sb[i]=0;} CloseScreen(scr); scr=0; } if(safe){DeleteMsgPort(safe);safe=0;} CyberGfxBase=k; cgx=0; }
  if(!cgx){ if(!(SetChipRev(SETCHIPREV_BEST)&GFXF_AA_LISA)){ say("Nie ma ani ekranu RTG 8-bit, ani AGA."); close_all(); return 20; } SW=320; SH=256; modeid=PAL_MONITOR_ID|LORES_KEY; if(ModeNotAvailable(modeid)) modeid=LORES_KEY; if(!open_screen()){ say("Nie udalo sie otworzyc ekranu AGA."); close_all(); return 20; } SW=320; }
  if(SW>MAXW)SW=MAXW; if(SH>MAXH)SH=MAXH; SW&=~31; big=malloc(SW*SH); if(!big){ close_all(); return 20; }
  sprintf(disp,"%s %dx%dx8",cgx?"RTG":"AGA",SW,SH); log_out(bench?"test predkosci":"start",0,0,0,1);
  game_reset(); if(bench) game_press(P_HELP); tb=last=now();
  while(!quit){ u32 k; if(cgx==0) opt_big=0; W=opt_big?SW/2:SW; H=opt_big?SH/2:SH; poll(win,bench); t0=now(); k=keys; if(bench){ k=tot<150?K_W:tot<250?K_LEFT|K_UP:tot<400?K_RIGHT|K_Q:K_DOWN; if(tot==200||tot==300||tot==400) game_press(P_SHIP); if(tot==300&&cgx) game_press(P_PIX); if(tot==400&&cgx) game_press(P_PIX); if(tot>=500) break; }
    game_step(bench?1/30.f:(float)(t0-last),k); last=t0; game_draw(&p); t1=now(); show(); t2=now(); sd+=t1-t0; ss+=t2-t1; SD+=t1-t0; SS+=t2-t1; sT+=t2-t0; n++; tot++;
    if(sT>.5){ p.ms_draw=sd*1000/n; p.ms_show=ss*1000/n; p.fps=n/sT; n=0; sd=ss=sT=0; } }
  log_out("koniec",tot,SD,SS,now()-tb); close_all(); if(bench) printf("Wynik zapisany w pliku stormcraft.log\n"); return 0; }
