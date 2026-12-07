# Art pack

The symbols are photographs of game pieces (pewter-style tokens, plastic houses and a hotel, dice, a key, a treasure chest, paper money), generated with Higgsfield Soul and cut out onto transparency. The deed and Chance and Community Chest cards, the logo and all lettering are original SVG drawn in `src/render/symbols.ts` and `src/render/scene.ts`. Nothing is taken from Hasbro's artwork, and the game keeps its unofficial, non-affiliated notice.

## Files

| File | Used for |
|------|----------|
| `src/assets/art/*.webp` | 384 px transparent cut-outs of each piece, embedded in the reel symbols |
| `src/assets/art/table.jpg` | the London backdrop behind the cabinet |
| `src/render/art.ts` | loads the files; converts them to data URLs once so the SVG symbols can embed them |
| `scripts/art/generate.sh` | one Higgsfield request, saved as a PNG |
| `scripts/art/key.py` | removes the flat green or magenta background and trims the piece |

## Method

1. Generate each piece against a flat chroma-key background. Use magenta for pieces that contain green (the houses) and green for pieces that contain magenta or red tones (the hotel, the locomotive). A white background leaves pale shadow halos that show on the dark reel cells.
2. Key it with `scripts/art/key.py` (`--silver` for chrome, `--fill-holes` where wheels or glass went see-through).
3. Save it as a 384 px WebP in `src/assets/art/`.

```bash
export HIGGSFIELD_AUTH="Key <your key>"
scripts/art/generate.sh hat "<prompt>" 1:1 1080p
python3 scripts/art/key.py hat.png src/assets/art/hat.webp --bg magenta --silver --fill-holes
```

## Prompts

Every piece used this shared suffix: *professional studio product photograph, macro lens, dramatic soft lighting with crisp specular highlights, razor sharp, photorealistic, the object fills most of the frame and is centred, on a perfectly flat uniform solid chroma-key {magenta (#FF00FF) | green (#00FF00)} background, no floor, no shadow, no reflection, no text*.

| Piece | Background | Subject |
|-------|-----------|---------|
| hat | magenta | A classic tall silver pewter gentleman's top hat with a wide flat brim and a ribbon band, front three-quarter view, like a game token |
| car | magenta | A classic polished silver pewter vintage racing roadster car, side-on three-quarter view, large and detailed, like a game token |
| train | green | A polished silver pewter steam locomotive with chimney and wheels, board game token, three-quarter view |
| houses | magenta | Three small glossy green plastic miniature houses with pitched roofs standing in a row, board game house pieces |
| hotel | green | One glossy red plastic toy hotel building with a long pitched roof, board game hotel piece, three-quarter view |
| key | magenta | A large ornate polished gold antique key standing diagonally |
| dice | magenta | Two classic white six-sided board game dice with black pips, one resting on the other at an angle |
| chest | magenta | An ornate dark wooden treasure chest with gold bands, lid open, overflowing with gold coins |
| crown | magenta | A gold crown with red velvet interior and blue jewels |
| vault (money sack) | magenta | A plump burlap sack of gold coins tied with string with a pound sign on it (the generated sign is covered by a drawn £ in `symbols.ts`) |
| tycoon | white, then cleaned | A polished gold top hat with a monocle and a gold cane resting beside it |
| table | none | Bright sunny daytime London scene: the clock tower and Thames embankment under a blue sky, a giant property trading board game in the foreground, centre kept calm and uncluttered, no text, no logos |

## Why the files load at start-up

An SVG drawn as an image cannot fetch other files, so each photograph has to be inlined as a data URL. Doing that at build time put about 400 kB of images into the main script. `loadArt()` fetches the files separately at start-up, so the browser caches them on their own and the main script is about half the size.

## Empire Edition cosmetic refresh
The approved ChatGPT demo artwork is reused as WebP crops in `src/assets/empire/`. Reviewed SVG derivatives embed the original raster crop and a hand-refined silhouette mask, retaining transparency outside the piece. The Park Lane deed's colour band is corrected to dark blue to match the property group. Original unmodified WebP crops are retained as source reference; several are modest resolution and the masks cannot recover detail that was not in the source. Four unmatched symbols (key, money sack, tycoon and jackpot) still use the original art. The loader fetches replacement SVGs, loads only four required legacy pieces initially, and falls back to the original symbol if a replacement is unavailable or empty. The new board introduction image uses a central detail without the misleading fixed GO award; the live 3D board is unchanged. No fixed jackpot amounts or credits from reference screenshots are used. No engine, RNG, payout or feature logic was changed.

## OVERDRIVE graphics library

The OVERDRIVE art is **procedural**: original SVG drawn by TypeScript in `scripts/overdrive/` (`common.ts` for shared
gradients and glows, `ui.ts` for the switch, strip, status lamps, overlays and frames, `grid.ts` for the reactors, coils,
segments, cash and multiplier tokens and result panels). It is not photographic and was not made with an image generator.
No reference images were available, so nothing is traced from or based on any existing artwork.

| Command | Result |
|---------|--------|
| `npm run art:overdrive` | Rewrites every file in `src/assets/overdrive/` (38 SVG files, about 316 kB in total) |

The files have transparent backgrounds. They are loaded lazily with `import.meta.glob`: `odUrl(name)` returns a URL for
`<img>` use in the interface and `odTexture(name, w, h)` rasterises one for Pixi. Paths are relative, so the files work from a
domain root or a sub-path.
