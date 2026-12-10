# Canonical TTS — KittenTTS 2 voice cloning (Kaggle GPU)

**Decision (2026-11-26):** after a 20-model bake-off against `voice.m4a`, KittenTTS 2
(KittenML/kitten-tts-2, 1.7B speech LM, 24 kHz) is the house TTS model. All future
narration for every video uses it. Bake-off artifacts and reasoning: see
`../tts-voice-bakeoff/README.md` + `RESULTS.md` (kept as a decision record).

Winner quality: ASR WER 0.04 on the test paragraph, stable timbre across long vowels,
digits ("47") read correctly, clean trailing cadence. Run cost on Kaggle 2xT4:
~1.5 min model+load, ~1-2 s of audio per second of text.

## Usage (per video)

1. Copy this directory to `<video>/kaggle-tts/` and edit `SLUG` in `build_kernel.py`
   (e.g. `hajjilla/bof1-tts`) and the title in the metadata.
2. Write the narration manifest `manifest/segments.json`:
   `[{"id": "00-hook", "text": "..."}, ...]` (see `sqli/kaggle-tts/build_manifest.py`
   for the storyboard-to-manifest generator).
3. `./tts.sh` — builds `kernel-batch/`, pushes, polls, downloads, unzips to
   `batch-out/audio/<id>.wav` + `batch-out/durations.json`.

## Reference rules

- The ONLY voice reference is `../voice.m4a` (embedded base64 into the kernel).
- The kernel picks a sentence-aligned ~15 s window with faster-whisper and passes its
  exact transcript as `reference_text`. No other reference audio, no preset voices.
- Pre-cut window kept for quick local checks: `../tts-voice-bakeoff/prep/w15.wav`.

## Notes

- Output is 24 kHz mono. Downstream assembly (narration.wav mixing) resamples via
  ffmpeg/torchaudio as needed — previous 48 kHz VoxCPM2 outputs were also mono.
- KittenTTS wants a 5-30 s single-speaker reference; the 15 s window fits.
- Params: `m.generate(text, reference=prompt.wav, reference_text=...)` — default
  sampling. If a take sounds off, re-roll that segment (retry loop already does 3).
- Runs on Kaggle 2xT4 (`machine_shape: NvidiaTeslaT4`). Local RTX 3060 6GB with ~3 GB
  free RAM is not reliable for the 1.7B model — do not batch locally.
