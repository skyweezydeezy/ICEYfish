# Promotion tracker

Live site: <https://iceyfish.com/> (since 2026-11-30; the earlier address <https://skyweezydeezy.github.io/ICEYfish/> redirects to it)

## Assets
- `goldfish-qr.png` – QR code, 1000px+, for print/social
- `goldfish-qr.svg` – QR code, vector (scales for posters/flyers)
- `goldfish-qr-logo.png` – branded QR with the ice-cube fish logo (error correction H, navy on white)
- `flyer/flyer.png` (300 dpi, US Letter) and `flyer/flyer.svg`: one-page flyer around the logo QR, seven tabs, Scryfall and Wizards Fan Content credit. Source: `flyer/make-flyer.js` (run `node docs/promo/flyer/make-flyer.js` from the repo root).
- `posts.md`: draft Reddit (r/EDH) and Discord posts. Not posted; read each place's rules first.

All three still encode the earlier address https://skyweezydeezy.github.io/ICEYfish/, which redirects to the live site, so they work. Regenerate them for https://iceyfish.com/ before anything is printed: a printed code cannot be changed, and it would depend on that redirect for good. (Plain codes: error correction Q; logo code: H, mask 0. Made 2026-11-23; each was decoded with two OpenCV QR decoders at full size, 300 px and 160 px.) The flyer's text says iceyfish.com; its QR is the logo code.

## Tactics log
| Date | Channel | Status | Notes |
|------|---------|--------|-------|
|      |         |        |       |
