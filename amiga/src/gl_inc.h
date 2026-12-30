/* Nagłówki OpenGL: na Amidze minigl.library z PiStorm3D, na PC zwykłe GL */
#include <stdio.h> /* przed minigl.h, bo ten zasłania dprintf makrem */
#ifdef __amigaos__
#include <proto/minigl.h>
#else
#include <GL/gl.h>
#endif
