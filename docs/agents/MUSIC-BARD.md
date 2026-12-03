# MUSIC-BARD (task note)
Ten generative bardcore tracks added to `goldfish/static/audio.js` (13 in all). Entries with `style: 'bard'` use `scheduleBard()`;
pond, tide and spires still use `scheduleBar()` untouched. Parts: lute / harp (periodic-wave plucks), flute (breathy, shared vibrato),
wordless choir pad, saw drone (root + fifth), frame drum + tambourine. Melody = a 4-bar call-and-answer phrase from a seeded motif,
varied each cycle; strong beats snap to chord tones. `__isfAudio.render(id, secs)` renders a track offline and returns peak, rms, bars, nodes.
`BARD_LEVEL` (2.3) keeps their RMS level with the old tracks. Not heard on an iPhone.
