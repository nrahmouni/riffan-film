#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p media
make_sample() {
  ffmpeg -hide_banner -loglevel error -y -f lavfi -i "testsrc2=size=$2:rate=24" -t "$3" -c:v libx264 -preset fast -crf 24 -pix_fmt yuv420p -movflags +faststart -threads 2 "media/$1.mp4"
}
make_sample horizonte-720 1280x720 20
make_sample horizonte-480 854x480 20
make_sample orbita-1 854x480 12
make_sample orbita-2 854x480 12
