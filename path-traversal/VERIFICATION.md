

## Focus-sync audit (v3.1, 2026-12-09)
- Root causes: focus cue outside the camera node (displaced 60-150px on posed shots) + beat windows sliced by equal word count. Fixed (cue into cam; focus_map_trav.py hand-authored all 261 beats + focus_sync_trav.py two-phase word-anchor cutting).
- Full-beat audit: 261/261 MATCH, 0 MISMATCH (16 sub-OCR-floor beats read from 3x crops, recorded verbatim).
- Gates: verify_master PASS (sync +0.000s, -15.2/-3.9 dB), qa_coverage 118/118 PASS, phone-scale 17/17 clean.
- Live: Z-eExIcBBvc (replaced 3DF8x9L1ap4, deleted + re-uploaded).
