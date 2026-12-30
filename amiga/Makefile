# make: oba programy na Amigę (kompilator w obrazie Dockera); make podglad: wersje na PC (GL wymaga libosmesa6-dev)
IMG=amigadev/crosstools:m68k-amigaos
CC68=docker run --rm -v "$(CURDIR)":/w -w /w $(IMG) m68k-amigaos-gcc
AF=-O3 -m68040 -mhard-float -ffast-math -fomit-frame-pointer -fno-strict-aliasing -noixemul -s
HDR=src/sc.h src/data.h src/amiga.h src/gl_inc.h
RDZEN=src/data.c src/game.c
all: wynik/StormCraft wynik/StormCraft3D
wynik/StormCraft: $(RDZEN) src/render.c src/amiga.c src/plat_amiga.c $(HDR)
	$(CC68) $(AF) -o $@ $(filter %.c,$^) -lm
wynik/StormCraft3D: $(RDZEN) src/render_gl.c src/amiga.c src/plat_p3d.c $(HDR)
	$(CC68) $(AF) -Isdk/minigl-shared-library/include -o $@ $(filter %.c,$^) -Lsdk/lib -lminigl -lm
podglad: $(RDZEN) src/render.c src/render_gl.c src/plat_host.c src/plat_osmesa.c $(HDR)
	cc -O2 -o wynik/podglad $(RDZEN) src/render.c src/plat_host.c -lm
	cc -O2 -o wynik/podglad-gl $(RDZEN) src/render_gl.c src/plat_osmesa.c -lOSMesa -lm
