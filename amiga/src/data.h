/* Dane i pomocnicze funkcje widoczne tylko dla rendererów */
#ifndef DATA_H
#define DATA_H
#include "sc.h"
typedef struct { u32 code; u8 w; u8 *bits; } Glyph;
extern Star *star; extern u32 nstar;
extern Glyph *gl; extern u32 ngl, glh, glsp;   /* glh: wiersze na znak, glsp: szerokość odstępu */
extern u8 darker[NPAL_MAX], lighter[NPAL_MAX];
u8  lookup(int r, int g, int b);               /* najbliższy kolor palety */
u32 utf(const char **s); int glyph(u32 code);  /* -1 = brak znaku */
#endif
