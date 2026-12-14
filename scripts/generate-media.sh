#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p media
make_sample() {
  ffmpeg -hide_banner -loglevel error -y -f lavfi -i "testsrc2=size=$2:rate=24" -t "$3" -vf "setdar=16/9:max=65535" -c:v libx264 -preset fast -crf 24 -pix_fmt yuv420p -movflags +faststart -g 48 -keyint_min 48 -sc_threshold 0 -threads 2 "media/$1.mp4"
}
make_sample horizonte-720 1280x720 20
make_sample horizonte-480 854x480 20
make_sample orbita-1 854x480 12
make_sample orbita-2 854x480 12

# Generate adaptive manifests without re-encoding the synthetic assets.
mkdir -p media/adaptive/720 media/adaptive/480 media/adaptive/dash
for q in 720 480; do
  ffmpeg -hide_banner -loglevel error -y -i "media/horizonte-$q.mp4" -map 0:v:0 -c copy -hls_time 2 -hls_playlist_type vod -hls_segment_filename "media/adaptive/$q/seg%03d.ts" "media/adaptive/$q/index.m3u8"
done
cat > media/adaptive/master.m3u8 <<'EOF'
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-STREAM-INF:BANDWIDTH=2200000,RESOLUTION=1280x720
720/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=854x480
480/index.m3u8
EOF
ffmpeg -hide_banner -loglevel error -y -i media/horizonte-720.mp4 -i media/horizonte-480.mp4 -map 0:v:0 -map 1:v:0 -c copy -f dash -seg_duration 2 -use_timeline 1 -use_template 1 -adaptation_sets 'id=0,streams=v' media/adaptive/dash/manifest.mpd
cat > media/horizonte-es.vtt <<'EOF'
WEBVTT

00:00:00.000 --> 00:00:05.000
Riffan Film · Prueba de reproducción

00:00:05.000 --> 00:00:12.000
Subtítulos WebVTT de demostración
EOF
