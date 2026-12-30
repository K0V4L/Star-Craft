/* Storm Craft na Amigę: wspólny nagłówek. Rdzeń (render.c, game.c) nie zna systemu, całą resztę robi plat_*.c */
#ifndef SC_H
#define SC_H
#include <stdint.h>
typedef uint8_t u8; typedef uint16_t u16; typedef uint32_t u32; typedef int32_t s32;
typedef struct { float x, y, z; } V3;
typedef struct { double x, y, z; } D3;
typedef struct { float x, y, z, w; } Quat;
typedef struct { V3 r, u, b; } Mat;            /* osie: prawo, góra, tył (dziób to -b) */

#define MAXW 800
#define MAXH 600
#define NPAL_MAX 128

typedef struct { u16 a, b, c; signed char n[3]; u8 col[3], al, pad; } Face; /* 14 bajtów */
typedef struct { char name[16]; u32 nv, nf, ne; float rad; V3 *v; Face *f; float *e; } Mesh;
typedef struct { u32 n; float R; u8 *pal, *tex; } Planet;
typedef struct { V3 d; u8 col, big; } Star;

extern u8 pal[NPAL_MAX][3]; extern u32 npal;
extern Mesh *mesh; extern u32 nmesh; extern Planet planet[2];
extern u8 *fb; extern int W, H;                /* bufor 8-bitowy, jeden bajt na piksel */
extern u32 st_tris, st_pix;

/* Obcięcie do liczby całkowitej. Na 68k bez zmiany trybu FPU przy każdym rzutowaniu: main() raz ustawia zaokrąglanie do zera. */
#ifdef __m68k__
static inline s32 I(float x){ s32 r; __asm__("fmove%.l %1,%0":"=d"(r):"f"(x)); return r; }
#else
static inline s32 I(float x){ return (s32)x; }
#endif

/* render.c */
int  load_data(const char *path);              /* data.c; 0 = dobrze */
int  render_init(void);                        /* po load_data (a w wersji GL po utworzeniu kontekstu); 0 = dobrze */
void set_view(int w, int h, int top, int bot, float aspect);
void frame_begin(Quat cam, V3 sun);
void draw_stars(void);
void draw_sun(void);
void draw_planet(int i, V3 pos, float spin, int atm); /* pos względem kamery w metrach */
void draw_mesh(const Mesh *m, V3 pos, const Mat *o);
void draw_flame(V3 pos, const Mat *o, const float *e, float len, u32 seed);
void outline(void);
void scene_end(void);                          /* koniec sceny 3D, dalej tylko przyrządy */
void frame_end(void);
int  project(V3 p, int *sx, int *sy);          /* 1 = przed kamerą */
void dot(int x, int y, int c);
void rect(int x, int y, int w, int h, int c);
void hline(int x, int y, int w, int c); void vline(int x, int y, int h, int c);
int  text(int x, int y, const char *utf8, int c); int text_w(const char *utf8);
u8   nearest(int r, int g, int b);

static inline V3 v3(float x, float y, float z){ V3 a={x,y,z}; return a; }
static inline V3 vadd(V3 a, V3 b){ return v3(a.x+b.x,a.y+b.y,a.z+b.z); }
static inline V3 vsub(V3 a, V3 b){ return v3(a.x-b.x,a.y-b.y,a.z-b.z); }
static inline V3 vmul(V3 a, float s){ return v3(a.x*s,a.y*s,a.z*s); }
static inline float vdot(V3 a, V3 b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
static inline V3 vcross(V3 a, V3 b){ return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x); }
float fsqrt(float x); V3 vnorm(V3 a); float vlen(V3 a);
Mat  q_mat(Quat q); Quat q_mul(Quat a, Quat b); Quat q_axis(V3 ax, float a); Quat q_norm(Quat q); Quat q_look(V3 fwd, V3 up);
static inline V3 m_apply(const Mat *m, V3 p){ return v3(m->r.x*p.x+m->u.x*p.y+m->b.x*p.z, m->r.y*p.x+m->u.y*p.y+m->b.y*p.z, m->r.z*p.x+m->u.z*p.y+m->b.z*p.z); }

/* game.c */
enum { K_UP=1, K_DOWN=2, K_LEFT=4, K_RIGHT=8, K_Q=16, K_E=32, K_W=64, K_S=128, K_A=256, K_D=512, K_R=1024, K_F=2048 };
enum { P_SHIP=1, P_MODE, P_PIX, P_LINE, P_HELP, P_RESET };
typedef struct { const char *display; float ms_draw, ms_show, fps; } Perf;
void game_reset(void); void game_press(int p);
void game_step(float dt, u32 keys);
void game_draw(const Perf *p);
extern int opt_big, opt_line; extern const char *opt_big_name; /* co przełącza klawisz P, zależnie od renderera */
#endif
