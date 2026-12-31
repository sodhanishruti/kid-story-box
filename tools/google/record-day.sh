#!/bin/bash
# one day's recording: both models at once, then check new batches
cd "$(dirname "$0")"; P=${PYTHON:-python3}; mkdir -p raw
$P record.py gemini-3.8-flash-tts & $P record.py gemini-3.8-flash-lite-tts & wait
shopt -s nullglob; for f in raw/*.npy; do n=$(basename $f .npy); [ -e raw/$n.json ] || echo $n; done | xargs -r -P 2 -I{} $P check.py {}
$P plan.py
