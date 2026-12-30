/* Wspólne dla obu programów na Amigę: zegar, klawiatura, komunikaty, opis sprzętu do dziennika */
#ifndef AMIGA_H
#define AMIGA_H
#include "sc.h"
#include <stdio.h>
#include <exec/types.h>
#include <intuition/intuition.h>
extern u32 keys; extern int quit;
int    clock_open(void); void clock_close(void); /* 1 = dobrze */
double now(void);                                /* sekundy */
void   say(const char *s);                       /* okienko z komunikatem */
void   poll(struct Window *w, int bench);        /* czyta klawisze do keys i quit */
void   libver(FILE *f, const char *n);
void   log_machine(FILE *f);                     /* procesor, pamięć, exec */
int    fpu_init(void);                           /* 1 = jest FPU; ustawia zaokrąglanie do zera, zob. I() w sc.h */
#endif
