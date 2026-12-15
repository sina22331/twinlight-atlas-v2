# Twinlight Atlas — The Cartographer's Two Maps

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/sina22331/twinlight-atlas-v2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/sina22331/twinlight-atlas-v2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Wren is a night cartographer. Her atlas of twelve illustrated places was
copied once by a careless hand, so every page now exists twice — the
original and the copy — and the copy lies. Ring every difference in brass,
and the page is stamped TRUE in the inspection ledger.

**12 scenes · 114 differences · 4 chapters · 3 modes · 36 stars**

From Gullwater Harbor (7 differences) to the Midnight Atlas Fair (12), the
lies get quieter as the atlas deepens: two ferris cabins recoloured out of
eight, only a tent flag changed, only a snowman's scarf, only a gift's
ribbon, a sign re-lettered by one letter, clock hands at the wrong hour, a
star that was not there yesterday.

## How to play

- Choose a page on the atlas map and a mode:
  - **Calm** — no clock, no failure pressure. Just the two maps.
  - **Timed** — the lantern oil burns down; wrong marks spill 5 seconds.
  - **Endless Atlas** — pages re-inked with fresh differences and a tint,
    streak scoring, best streak remembered.
- Click or tap **either** map where the two pictures differ. A brass ring
  marks the find on both panels, and the counter tracks
  "X of N found — M remain".
- **Hint (H)** — Wren's lantern pulses over the quarter hiding one
  difference, labelled. Three to start, one more for every three finds.
- **Magnifier (M, or hold Shift)** — twin ×2 lenses zoom both maps at the
  same point at once.
- **Inspect (I)** — the inspection card beside Wren names every difference
  you have found, by kind, and counts the ones still hiding.
- Keyboard: arrows move the brass cursor, Tab swaps maps, Enter marks,
  P pauses, R restarts, Esc returns to the atlas.

Finishing a page earns 1–3 stars and ink, stamps it TRUE in the ledger,
records the name of every lie caught, and unlocks the next page. The
ledger keeps a calendar of the twelve nights — harbour bell, market day,
meteor shower, midnight fair — with every stamp and star. Progress is
saved locally in the browser.

All art is procedural canvas and all music is procedural WebAudio
(plucked-string pentatonic loop, find chimes, stamp thump). There are no
external assets and the game makes no network requests.

## Running it

Static files, no build step. Serve `game/` with any static server, or from
this directory:

```
node serve.ts
```

then open the printed address. `node main.ts` with `MAKEFUN_OUTPUT_DIR`
set produces the hand-in output (`game/`, `screenshots/`, `dossier.json`).

## Structure

- `game/src/scenes-data.js` — the twelve scenes as data: named objects and
  declared differences (114 in total).
- `game/src/object-painters.js` — the illustrated vocabulary: one painter
  per kind of thing that can stand in a scene.
- `game/src/scene-render.js` — layered backdrops, twin-panel pre-rendering
  with the copy's lies applied, Wren herself, atlas glyphs.
- `game/src/game-state.js` — modes, lantern-oil timer, hints, stars, ink,
  unlock progression, endless re-inking.
- `game/src/ui-panels.js` — play screen: twin panels, counter, timer,
  inspection card, overlays. `atlas.js` — the map. `ledger.js` — calendar
  and recorded lies. `ui-kit.js` — palette and shared furniture.
- `game/src/effects.js` — brass rings, sparkles, floating feedback, hint
  pulses, the TRUE stamp. `audio.js` — procedural music and chimes.
  `input.js` — pointer and keyboard. `main.js` — boot, actions, and the
  deterministic screenshot staging (`?shot=cover|atlas|inspect|ledger`).
- `main.ts` / `serve.ts` — hand-in program and local static server
  (Node 22, standard library only). `vendor/makefun-game.ts` is the kit
  library, copied unchanged.
