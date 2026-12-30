#!/bin/bash
# aga.sh <nazwa> <nr ekranu> <polecenie> <sekundy zrzutów...> ; opcje w EXTRA, klawisze w KEYS
n=$1; D=$2; C=$3; shift 3; B=${T:-/tmp/am}/t-$n; rm -rf $B; mkdir -p $B/hd/S $B/hd/StormCraft; cp ${WYNIK:-wynik}/{StormCraft,StormCraft3D,stormcraft.dat} $B/hd/StormCraft/
[ -n "$MINIGL" ] && { mkdir -p $B/hd/Libs; cp $MINIGL $B/hd/Libs/; }
[ -n "$LIBS" ] && { mkdir -p $B/hd/Libs; cp /tmp/aros/mnt/Libs/cybergraphics.library $B/hd/Libs/; }
printf 'Stack 100000\ncd SYS:StormCraft\n%s\n' "$C" > $B/hd/S/Startup-Sequence
export DISPLAY=:$D SDL_AUDIODRIVER=dummy LIBGL_ALWAYS_SOFTWARE=1
Xvfb :$D -screen 0 1024x768x24 >/dev/null 2>&1 & X=$!; sleep 1
fs-uae --amiga-model=A1200/020 --base-dir=$B/base --hard-drive-0=$B/hd --zorro-iii-memory=65536 --cpu=68040 --jit-compiler=1 --fullscreen=0 --window-width=1000 --window-height=740 --audio-driver=dummy --video-sync=0 --fsaa=0 $EXTRA >$B/out.log 2>&1 &
P=$!; T=0
for s in "$@"; do sleep $((s-T)); T=$s; if [ -n "$MULTI" ]; then ffmpeg -loglevel error -y -f x11grab -framerate 25 -video_size 1024x768 -i :$D -frames:v 12 $B/m%02d.png; fi; if [ -n "$KEYS" ]; then for k in $KEYS; do { xdotool keydown $k; sleep 1.5; xdotool keyup $k; }; done; fi; ffmpeg -loglevel error -y -f x11grab -video_size 1024x768 -i :$D -frames:v 1 $B/$s.png; done
kill $P; sleep 1; kill $X; cat $B/hd/StormCraft/*.log
