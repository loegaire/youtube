# Binary Defenses Motion Canvas

This Motion Canvas project uses the color palette from the neighboring ROP/SHA videos so the rendered binary-defenses video matches the rest of the series.

## Video Palette

| Role | Color |
| --- | --- |
| Canvas background | `#050B08` |
| Panel fill | `#0D1510` |
| Raised panel fill | `#142019` |
| Rule / divider lines | `#26332B` |
| Main mint accent | `#8CCB9A` |
| Soft mint output accent | `#B3D8C2` |
| Amber important-token accent | `#E4CF82` |
| Red warning / bug accent | `#C96561` |
| Primary text | `#F1F3EE` |
| Muted labels | `#91A097` |

The palette was copied from `/home/thinh/proj/youtube/sha`, which documents it as matching the neighboring ROP video.

## Render

Run the Motion Canvas master render from this directory after starting the audit player in Chrome on the port passed to the script. By default, the renderer includes `audio/narration-with-music.wav` when that file exists; use `--video-only` only for silent preview renders.
