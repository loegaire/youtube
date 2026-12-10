# TTS voice bake-off — 20 leading small/medium voice-cloning models

> **DECISION (2026-11-26): KittenTTS 2 wins.** All skills, scripts, and videos now use
> KittenTTS 2 (`KittenML/kitten-tts-2`) via the canonical pipeline at `../tts/`.
> Winning sample: `kitten2-winning-sample.wav` (ASR WER 0.04, clean timbre).
> The five unresolved rows in RESULTS.md (glm_tts, cosyvoice3, chatterbox, f5tts,
> xtts2 — fixed runners were on kaggle kernel k11) were abandoned when the decision
> landed; the comparison had enough signal to choose. This directory is kept as the
> decision record only: winning sample, RESULTS.md, the test paragraph, and the
> reference window (prep/w15.wav) reused by the production pipeline.


One reference clip (`../voice.m4a`, 70 s, your narration voice) cloned by 20 open-weights
TTS models, each saying the same short paragraph (TEXT.txt). All runs on Kaggle 2xT4,
isolated subprocess per model, prompt = 14.9 s sentence-aligned window (w15) with its
whisper-large-v3 transcript (w8 = 9.8 s window where the model prefers short refs).

- Reference: `prep/w15.wav` (+ transcript `prep/prep.json` -> windows_large)
- Paragraph: `TEXT.txt` (~45 words, includes digits "47" + the word "hexadecimal")
- Generated audio: `out-k*/audio/<model>.wav` (named by model)
- Per-model run logs + timings: `out-k*/logs/*.log`, `out-k*/results/results.json`

## The 20 models

| # | Model | Org | Params | Cloning input | License | Why it is on the list (searched Nov 2026) |
|---|-------|-----|--------|---------------|---------|--------------------------------------------|
| 1 | VoxCPM2 | OpenBMB | 2.29B | ref wav + transcript | Apache-2.0 | Current production pipeline (this repo); 48 kHz, 30 langs; ~962k HF downloads |
| 2 | Qwen3-TTS-12Hz-1.7B-Base | Alibaba Qwen | 1.7B | 3 s ref + transcript (ICL) | Apache-2.0 | Strongest permissive cloner per 2026 roundups; 4.1M downloads; 97 ms streaming; llama.cpp GGUF |
| 3 | Qwen3-TTS-12Hz-0.6B-Base | Alibaba Qwen | 0.6B | 3 s ref + transcript | Apache-2.0 | Same family, smaller; size-scaling data point |
| 4 | ZONOS3-Mini | Zyphra | 0.8B total / 100M active | ref clip (no transcript needed) | Apache-2.0 | Newest small cloner (Nov 2026); 43 langs; real-time on phones |
| 5 | KittenTTS 2 | KittenML | 1.7B | 5-30 s ref | Stellon Community | Nov 2026 release; in-context cloning; pip install |
| 6 | OuteTTS-1.0-0.6B | OuteAI | 0.6B | ~10 s ref (speaker profile) | Apache-2.0 | LLM-style TTS, one-shot cloning via WavTokenizer/DAC profiles |
| 7 | Ming-3.0-tts-0.5b | Ant inclusionAI | 0.5B dense | ref + transcript (spk emb) | MIT | #1 open-weights Controlled Voice (AA Elo 1069), #1 pronunciation robustness (93.2%) |
| 8 | GLM-TTS | Zhipu | ~1-2B (LLM+flow) | 3-10 s prompt | Apache-2.0 | Dec 2025 open SOTA CER (zh 0.89 RL); multi-reward GRPO |
| 9 | MOSS-TTS-Nano | OpenMOSS/MOSI | 0.1B | ref clip | Apache-2.0 | Smallest serious cloner (Apr 2026); 48 kHz stereo; CPU realtime |
| 10 | Fun-CosyVoice3-0.5B | Alibaba FunAudioLLM | 0.5B | ref + transcript | Apache-2.0 | Dec 2025; 9 langs + 18 zh dialects; 150 ms streaming; CosyVoice3 open release |
| 11 | IndexTTS-2.5 | Bilibili | 0.8B | ref wav (single clip) | Bilibili conditional | Aug 2026; emotion/timbre disentanglement; 5 langs |
| 12 | Chatterbox (Turbo/English) | Resemble AI | 350M-0.5B | ref wav | MIT (retired Aug 2026) | 2025's most-recommended open cloner; PerTh watermarked |
| 13 | F5-TTS v1 | SWivid | 0.3B | ref + transcript | CC-BY-NC-4.0 | Seed-TTS-Eval EN WER 2.00 / SIM 67.0; 1.2M downloads |
| 14 | XTTS-v2 | Coqui (idiap fork) | 0.75B | 6 s ref | CPML (non-commercial) | 4.7M downloads; 17 langs; the classic baseline |
| 15 | Spark-TTS | SparkAudio | 0.5B | ref + transcript | CC-BY-NC-SA-4.0 | Single-stream decoupled tokens; Qwen2.5 backbone |
| 16 | Dia-1.6B | Nari Labs | 1.6B | 5-10 s audio prompt + transcript | Apache-2.0 | Dialogue-grade expressivity; in HF transformers |
| 17 | VibeVoice-1.5B-hf | Microsoft (community port) | 1.5B | ref wav (voice prompt) | MIT code / research card | Long-form multi-speaker; diffusion head; HF-native port |
| 18 | OmniVoice | k2-fsa | ~1B | 3-10 s ref (+ transcript) | Apache code / CC-BY-NC weights | 600+ languages; 4.3M downloads; RTF 0.025 |
| 19 | Breeze-TTS-2 | BreezeBlue | 3.47B | ref + exact transcript | Research/NC (Apache code) | #2-3 open-weights on AA Provider Voice (Elo 1229); 12.5 Hz codec |
| 20 | FireRedTTS-2 | FireRedTeam | ~1.5B | prompt wav + text | Apache-2.0 (research disclaimer) | Long-form dialogue cloning; 12.5 Hz streaming; Seed-TTS zh SIM 73.6 |

## Excluded (checked, with reasons)

- Fish Audio Drama 3 (35B-A3B) — #1 open-weights on AA but needs 48 GB GPU (FP8).
- Fish S2-Pro — 24 GB VRAM; S1-mini (0.5B) — HF-gated (no token available).
- MOSS-TTS 8B / v1.5 — >10 GB VRAM served via vLLM-Omni; Nano covers the family.
- Sesame CSM-1B, Orpheus-3B, NeuTTS Air — HF-gated (`gated: auto`); would need an HF token added to Kaggle.
- Maya1/Maya2 — voice *design* from text description, no reference-audio cloning.
- MegaTTS3 — zero-shot cloning needs their cloud queue for voice latents (WaveVAE encoder unreleased).
- KaniTTS, Kokoro, Piper, Phonon — no zero-shot voice cloning.
- GPT-SoVITS — strong but heavy multi-stage install; kept as fallback for round 2.

## Leaderboard context (Nov 2026 searches)

- Artificial Analysis open-weights Provider Voice: Fish Drama 3 (1277) > Breeze TTS 2 (1229) >
  Ming-3.0-tts (1180) > Phonon 31M (1109) > Fish S2 Pro (1103). Controlled Voice (all models
  clone the same 8 voices): Ming-3.0-tts #1 open-weights (1069).
- Seed-TTS-Eval zero-shot cloning (VoxCPM2 tech report, arXiv 2606.06928):
  EN WER/SIM — F5-TTS 2.00/67.0, MaskGCT 2.62/71.7; zh CER/SIM — VoxCPM 0.93/77.2,
  IndexTTS2 1.03/76.5, GLM-TTS_RL 0.89/76.4, FireRedTTS-2 1.14/73.6, VibeVoice 1.16/74.4,
  HiggsAudio-v2 1.50/74.0, F5-TTS 1.53/76.0.
- Qwen3-TTS: Apache-2.0, 10 langs, 3 s cloning, ~97 ms streaming, 4.1M downloads (30d to Nov 11 2026).

## Run status (filled after Kaggle kernels complete)

| Model | Kernel | Status | Output | Duration | Notes |
|-------|--------|--------|--------|----------|-------|
| voxcpm2 | k1 | pending | out-k1/audio/voxcpm2.wav | - | baseline |
| qwen3_17b | k1 | pending | out-k1/audio/qwen3_17b.wav | - | |
| qwen3_06b | k1 | pending | out-k1/audio/qwen3_06b.wav | - | |
| zonos3 | k1 | pending | out-k1/audio/zonos3.wav | - | |
| kitten2 | k1 | pending | out-k1/audio/kitten2.wav | - | |
| outetts06 | k1 | pending | out-k1/audio/outetts06.wav | - | |
| ming05b | k2 | pending | out-k2/audio/ming05b.wav | - | |
| glm_tts | k2 | pending | out-k2/audio/glm_tts.wav | - | custom-prompt glue via gradio recipe |
| moss_nano | k2 | pending | out-k2/audio/moss_nano.wav | - | |
| cosyvoice3 | k2 | pending | out-k2/audio/cosyvoice3.wav | - | |
| index25 | k3 | pending | out-k3/audio/index25.wav | - | |
| chatterbox | k3 | pending | out-k3/audio/chatterbox.wav | - | |
| f5tts | k3 | pending | out-k3/audio/f5tts.wav | - | |
| xtts2 | k3 | pending | out-k3/audio/xtts2.wav | - | |
| spark | k3 | pending | out-k3/audio/spark.wav | - | |
| dia | k4 | pending | out-k4/audio/dia.wav | - | |
| vibevoice | k4 | pending | out-k4/audio/vibevoice.wav | - | |
| omnivoice | k4 | pending | out-k4/audio/omnivoice.wav | - | |
| breeze2 | k4 | pending | out-k4/audio/breeze2.wav | - | T4 bf16 risk |
| firered2 | k4 | pending | out-k4/audio/firered2.wav | - | T4 fp32 14GB, tight |

## Reproduce

```bash
cd tts-voice-bakeoff
./push_all.sh      # build + push k1..k4, poll, download (2 concurrent GPU session cap!)
./watcher.sh       # pushes k3/k4 when k1/k2 free their slots
```
