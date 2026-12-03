# FIX-DMAUDIO (TASK) — Manage decks window makes the music stutter on iPhone
Branch `claude/fix-dm-audio`, from live Version 318 (790ec388).

## Cause (measured in Chromium, 390px touch viewport, CPU throttle 6x, 80 saved decks, music on; iPhone Safari not available here)
- Opening the window re-parsed every saved deck (`summarize`) and built all rows in one go: a 284 ms main-thread block. The music scheduler only planned 1.5 s ahead, so the audio-clock margin fell from 1.75 s to 1.1 s.
- Idle style recalculation with the window open was 109 ms per 4 s (vs 85 closed); the live `backdrop-filter: blur(3px)` over the whole page is the continuing compositor cost on iOS (cannot be measured in Chromium).
## Fix
- app.js: `summarize` memoised; rows built 12 first, then 8 per 30 ms.
- styles.css: no backdrop blur on `(pointer: coarse)`, overlay a little darker (.9).
- audio.js: lookahead 3.5 s on touch (1.5 s elsewhere, 25 s hidden unchanged).
## Test
`tests/ui/manager-audio.ui.js`.
