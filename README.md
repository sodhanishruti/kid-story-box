# Kabir's story box

A mobile-first audiobook app with 100+ narrated stories for a 4-year-old, in simple English and conversational Hinglish. It is a static site: no server and no build step.

## Run it

Browsers block parts of the app when `index.html` is opened directly, so serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Host it on GitHub Pages

Settings → Pages → Deploy from a branch → `main`, `/ (root)`.

## What is where

| Path | What it holds |
|---|---|
| `index.html`, `app.css`, `app.js` | The app |
| `sound.js` | Playback, background music and story sounds |
| `art.js` | The pictures, drawn as SVG |
| `claude.js` | Writing and changing stories; only used when the app runs inside Claude |
| `stories.json` | Story text, tags and line timings (generated) |
| `audio/`, `bgm/`, `sfx/` | Narration, music and sounds |
| `tools/` | Story sources and the scripts that record them |

Writing new stories, changing a story and tellings longer than 2 minutes need Claude, so those controls are hidden on any other host.

## Changing a recorded story

Edit the text in `tools/stories/`. Each line is `<shortest length it plays in: 1-3><voice>[?][!|~]{sound} English || Hinglish`. New Hindi words need an entry in `tools/lex.txt` (Roman spelling, Devanagari).

You need Python, `ffmpeg`, and the Kokoro model files `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases) in `tools/models/`. From inside `tools/`:

```bash
pip install -r requirements.txt
python synth.py en
python synth.py hi
python assemble.py
```

The first run records every line, which took about an hour. Later runs only record lines that changed. A new story also needs a line in `tempo.json`.

## Recording with Google voices (optional)

`tools/google/` records the same stories with Gemini text-to-speech: one narrator plus a separate voice for each character. Stories are being moved to these voices a few at a time; `audio/` holds the finished ones. They are for the owner's personal use: Google's API terms do not allow use in apps meant for under-18s, so do not reuse or share these recordings.

You need `ffmpeg`, the packages in `tools/requirements.txt`, a key in the `GEMINI_API_KEY` environment variable (never put it in a file), and the [omnilingual 300M CTC int8 model](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) unpacked as `tools/models/omnilingual/`. From inside `tools/google/`:

```bash
./record-day.sh
python join.py
```

The text to record is `next.json` (the same text as `tools/stories/`); the app's own `stories.json` keeps the old text of a story until its new recording is finished. English is recorded first, then Hinglish. `record-day.sh` records until the free daily limit is reached, then checks every line and queues skipped ones for the next run. `join.py` writes finished stories and their timings to `tools/google/app/`. Voices are set in `CAST` in `common.py`.

## Credits

Voices: Kokoro and Gemini text-to-speech. Nature and household sounds: public-domain (CC0) clips from the ESC-50 collection; clip ids are in `tools/sfx-used.json`. Music and the lion's roar were made for this app. Parent tips are general guidance, not professional advice.
