#!/bin/bash
# rtg.sh <nazwa> <ekran> <polecenie> <sekundy...>: pełny AROS z dysku, ekran RTG
n=$1; D=$2; C=$3; shift 3; B=${T:-/tmp/am}/t-$n; rm -rf $B; mkdir -p $B/base $B; cp -r ${AROS:-/tmp/aros/mnt} $B/hd; mkdir $B/hd/StormCraft; cp ${WYNIK:-wynik}/* $B/hd/StormCraft/
printf 'Stack 100000\nC:SetPatch QUIET\nAssign ENV: RAM:\n%s\ncd SYS:StormCraft\n%s\n' "$PRE" "$C" > $B/hd/S/Startup-Sequence
export DISPLAY=:$D SDL_AUDIODRIVER=dummy LIBGL_ALWAYS_SOFTWARE=1
Xvfb :$D -screen 0 1024x768x24 >/dev/null 2>&1 & X=$!; sleep 1
export ROMS; R=$(ls ${AROS:-/tmp/aros/mnt}/boot/amiga/*rom.bin | head -1); E=$(ls ${AROS:-/tmp/aros/mnt}/boot/amiga/*ext.bin | head -1)
[ -z "$ROMS" ] && ROMS="--kickstart-file=$R --kickstart-ext-file=$E"
fs-uae --amiga-model=A4000/040 --base-dir=$B/base $ROMS --hard-drive-0=$B/hd --zorro-iii-memory=131072 --graphics-card=uaegfx --graphics-memory=32768 --cpu=68040 --jit-compiler=0 --fullscreen=0 --window-width=1000 --window-height=740 --audio-driver=dummy --video-sync=0 --fsaa=0 $EXTRA >$B/out.log 2>&1 &
P=$!; T=0
for s in "$@"; do sleep $((s-T)); T=$s; for k in $KEYS; do xdotool key --delay 150 $k; done; ffmpeg -loglevel error -y -f x11grab -video_size 1024x768 -i :$D -frames:v 1 $B/$s.png; done
kill $P; sleep 1; kill $X; cat $B/hd/StormCraft/*.log
