# Owner Voice and Caption Specification

## Voice source

Use the owner's supplied reference at `/home/thinh/proj/youtube/voice.m4a` or a clean,
project-local WAV derived from it. Keep the reference private and local.

**House TTS model (decided 2026-11-26, 20-model bake-off): KittenTTS 2**
(`KittenML/kitten-tts-2`, 1.7B speech LM, 24 kHz output, `pip install kittenml`).

- Batch narration runs on Kaggle 2xT4 through the canonical pipeline at
  `/home/thinh/proj/youtube/tts/` (copy `tts/` to `<video>/kaggle-tts/`, edit `SLUG`,
  write `manifest/segments.json`, run `./tts.sh`).
- The reference is ALWAYS a single 5-30 s sentence-aligned window of `voice.m4a`
  (whisper supplies the exact `reference_text`); no preset voices, no other audio.
- Keep `reference_text` faithful to the window — the model conditions on the pair.
- Output is 24 kHz mono; let downstream mixing resample.
- Do not batch-generate locally: the 1.7B model does not fit reliably in the local
  6 GB GPU / ~3 GB free RAM. The legacy Chatterbox runtimes
  (`fmstr2/.chatterbox-venv`, `.chatterbox-models`) are retired — do not extend them.

## Performance direction

The voice is an informed hacker teaching a friend:

- confident and conversational;
- faster than a slow tutorial, roughly 155-170 WPM;
- emotionally responsive: curiosity on setup, precision during mechanics, satisfaction at
  the reveal, calm authority during the fix;
- natural contractions and connected phrases;
- short clause pauses and slightly longer section resets;
- no dramatic trailer voice, sing-song cadence, flat monotone, or robotic over-enunciation.

For KittenTTS 2, generation uses default sampling; if a take sounds off, re-roll that
segment (the batch kernel already retries each segment 3x). Judge these by ear and
re-roll rather than tune parameters first.

Do not bulk-generate until three pilots pass:

1. a calm explanatory sentence;
2. a code/pronunciation-heavy sentence;
3. an emotional reveal or payoff.

Use at most two CPU threads, one Torch inter-op thread, and three sections per process.
Preserve completed clips so generation resumes safely.

## Timing

- Let the accepted narration own the timeline whenever practical.
- Prefer editing copy or scene duration over time-stretching the voice.
- Keep final `atempo` within 0.94-1.08 by default and never outside 0.90-1.12.
- Do not create long silent holds to force the voice into a predetermined duration.
- Check the final two minutes for missing audio and unintended silence.

## Caption text

- Caption wording comes from the exact spoken script.
- ASR supplies word timing only. Correct its misheard code terms before delivery.
- Pronunciation substitutions such as `printf` to “print f” may exist in narration, but
  on-screen captions should use the technically correct written form when that reads better.
- Drop filler and accidental repetitions. Preserve meaningful phrasing.
- Use 4-9 words per cue, normally under 42 characters per line, one or two lines maximum.
- Break on clauses, not in the middle of a code token or noun phrase.

## Caption rail design

Preferred HyperFrames DOM style:

```css
.yt-caption-rail {
  position: absolute;
  left: 50%;
  bottom: 42px;
  transform: translateX(-50%);
  max-width: 78%;
  padding: 16px 26px 17px;
  border: 2px solid rgba(140, 203, 154, 0.42);
  border-radius: 14px;
  background: rgba(10, 13, 11, 0.72);
  color: #F1F3EE;
  font: 650 56px/1.16 "JetBrainsMono Nerd Font", "JetBrains Mono", monospace;
  letter-spacing: -0.025em;
  text-align: center;
}
.yt-caption-prompt { color: #8CCB9A; margin-right: 0.35em; }
.yt-caption-code { color: #D8BE73; }
```

The mint prompt chevron is the style signature. Use it once per cue, not as animation
noise. Amber emphasis is reserved for real code or a single technical keyword.

Captions are an overlay. Do not reserve a bottom band or move the whole composition up.
Avoid parking critical small text directly beneath the rail, and validate collisions on
real rendered frames.

