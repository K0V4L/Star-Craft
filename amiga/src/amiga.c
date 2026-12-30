#include "amiga.h"
#include <exec/exec.h>
#include <exec/execbase.h>
#include <devices/timer.h>
#include <proto/exec.h>
#include <proto/intuition.h>
#include <proto/timer.h>

struct Device *TimerBase; extern struct ExecBase *SysBase;
static struct timerequest treq; static u32 efreq;

int clock_open(void){ struct EClockVal e; if(OpenDevice((STRPTR)"timer.device",UNIT_ECLOCK,(struct IORequest*)&treq,0)) return 0; TimerBase=treq.tr_node.io_Device; efreq=ReadEClock(&e); return 1; }
void clock_close(void){ if(TimerBase){ CloseDevice((struct IORequest*)&treq); TimerBase=0; } }
int fpu_init(void){ ULONG c=0x10; if(!(SysBase->AttnFlags&(AFF_68881|AFF_68882|AFF_FPU40))) return 0; __asm__ volatile("fmove%.l %0,%/fpcr"::"d"(c)); return 1; }
double now(void){ struct EClockVal e; ReadEClock(&e); return ((double)e.ev_hi*4294967296.0+e.ev_lo)/efreq; }
void say(const char *s){ struct EasyStruct es={sizeof es,0,(STRPTR)"Storm Craft",(STRPTR)"%s",(STRPTR)"OK"}; ULONG a[1]; a[0]=(ULONG)s; if(IntuitionBase) EasyRequestArgs(0,&es,0,a); }


u32 keys; int quit;
void poll(struct Window *win,int bench){ struct IntuiMessage *m; static const struct { u8 code; u16 k; } T[]={{0x4C,K_UP},{0x4D,K_DOWN},{0x4F,K_LEFT},{0x4E,K_RIGHT},{0x10,K_Q},{0x12,K_E},{0x11,K_W},{0x21,K_S},{0x20,K_A},{0x22,K_D},{0x13,K_R},{0x23,K_F}};
  static const u8 A[][2]={{0x42,P_SHIP},{0x37,P_MODE},{0x19,P_PIX},{0x27,P_LINE},{0x25,P_HELP},{0x50,P_HELP},{0x41,P_RESET}}; unsigned i;
  while((m=(struct IntuiMessage*)GetMsg(win->UserPort))){ UWORD c=m->Code, q=m->Qualifier; ULONG cl=m->Class; ReplyMsg((struct Message*)m); if(cl==IDCMP_CLOSEWINDOW) quit=1;
    if(cl==IDCMP_INACTIVEWINDOW){ keys=0; continue; } if(cl!=IDCMP_RAWKEY) continue;
    if(c==0x45) quit=1; if(bench) continue; for(i=0;i<12;i++) if((c&127)==T[i].code){ if(c&128) keys&=~T[i].k; else keys|=T[i].k; }
    if(!(c&128)&&!(q&IEQUALIFIER_REPEAT)) for(i=0;i<7;i++) if(c==A[i][0]) game_press(A[i][1]); } }

void libver(FILE *f,const char *n){ struct Library *l=OpenLibrary((STRPTR)n,0); if(l){ fprintf(f,"%s %d.%d\n",n,l->lib_Version,l->lib_Revision); CloseLibrary(l); } else fprintf(f,"%s: brak\n",n); }
void log_machine(FILE *f){ UWORD a=SysBase->AttnFlags;
  fprintf(f,"procesor: 680%s, FPU: %s, flagi 0x%04x\n",a&AFF_68040?"40":a&AFF_68030?"30":a&AFF_68020?"20":"00",a&AFF_FPU40?"68040":a&AFF_68881?"68881":"brak",a);
  fprintf(f,"exec %d.%d, chip wolne %lu KB, fast wolne %lu KB\n",SysBase->LibNode.lib_Version,SysBase->SoftVer,(unsigned long)AvailMem(MEMF_CHIP)/1024,(unsigned long)AvailMem(MEMF_FAST)/1024); }
