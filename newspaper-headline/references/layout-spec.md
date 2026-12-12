# Layout specification

All numbers are CSS pixels at the 1200×1600 design canvas. Rendering happens at device scale 2, so every value below doubles in the exported PNG.

## Canvas and paper

| Item | Value |
|---|---|
| Canvas | 1200 × 1600 |
| Output | 2400 × 3200 PNG |
| Backdrop | radial gradient, `#A9AAAD` → `#909195` → `#83848A`, centred at 50% / 36% |
| Paper width | 912, horizontally centred, height driven by content |
| Paper fill | `#F7F5F0`, 1px edge `#E4E1D8` |
| Drop shadow | `0 22px 55px rgba(0,0,0,.24)`, `0 2px 6px rgba(0,0,0,.14)` |
| Ink | single black `#0E0E0A`, no colour anywhere |
| Page padding | 46 top / 44 sides / 54 bottom |
| Column area | 824 wide |

## Type scale

| Element | Size / line-height | Face | Notes |
|---|---|---|---|
| Masthead | auto-fit, 40–220 | Anton, uppercase, tracking 0 | binary search until text width fills the column without overflow |
| Dateline | 10 | Arial, tracking .16em, uppercase | three cells, space-between |
| Headline | 64 (V1) / 48–54 (others) | Anton, line-height 1.02 | drops to 42 above 42 characters |
| Deck | 15 / 22 | Source Serif 4, italic | optional, max-width 690 |
| Body | 11 / 17 | Source Serif 4, justified, hyphens auto | 1 paragraph → 1 column, 2+ → 2 columns |
| Caption | 9 / 13 | Arial bold | 5px above, always present |
| Brief heading | 15 | Anton | sits under a 1px rule |
| Brief text | 9 / 13 | Source Serif 4, justified | |

## Photo treatment

- `filter: grayscale(1) contrast(1.14) brightness(.98)`
- Halftone overlay: `radial-gradient(circle, rgba(0,0,0,.62) .8px, transparent .95px)` at 3px pitch, `mix-blend-mode: multiply`, opacity .3
- `object-fit: cover`, centred by default
- Square corners, no border, no gap to the caption
- Gutter between any two photos equals the column gutter, 16

## Variant geometry

Figures are locked to a fixed height with the photo as a flex child, so the caption sits inside the locked height and every bottom edge in a page lines up.

**V1 — one photo**
```
grid: 1 column
figure height 610
headline 64, two lines, deck one line
body: two columns, up to 3 paragraphs
briefs: 3
photo share ≈ 52.3%
```

**V2 — two photos**
```
grid: 610 / 198, gutters 16
both figures height 550
right photo becomes a tall strip: suits people, towers, cranes
body: two columns, up to 3 paragraphs
briefs: 2
photo share ≈ 51.9%
```

**V3 — three photos**
```
grid: 520 / 288
main figure height 550, side figures 267 each (267 + 16 + 267 = 550)
body: one column, 1 paragraph
briefs: 3
photo share ≈ 53.0%
```

**V4 — four photos**
```
grid: 3 columns of 264, gutters 16
lead spans all three columns, height 270; the rest are 240 each
body: one column, 1 paragraph
briefs: 2
photo share ≈ 50.3%
```

## Job schema

```json
{
  "masthead": "THE LEDGER",
  "dateline": ["VOL. XII · NO. 208", "SATURDAY, DECEMBER 12, 2026", "PRICE 25 CENTS"],
  "headline": "Two Shifts, One Harbour",
  "headSize": 54,
  "deck": "The port opens hours before the city does.",
  "photos": [
    { "src": "./a.jpg", "caption": "A courier on the viaduct, five past five." },
    { "src": "./b.jpg", "caption": "Gantry cranes at the north quay." }
  ],
  "body": ["First paragraph.", "Second paragraph."],
  "briefs": [{ "headline": "Ferry Adds Two Boats", "text": "Two vessels cover the morning peak." }]
}
```

| Field | Required | Default |
|---|---|---|
| `photos` | yes, 1–4 items | — |
| `photos[].caption` | yes | — |
| `photos[].position` | no | centre; any CSS `object-position` value such as `center top` or `center bottom` for crop focus |
| `headline` | yes | — |
| `masthead` | no | THE LEDGER |
| `dateline` | no | fixed edition line |
| `deck` | no | hidden when absent |
| `body` | no | hidden when absent |
| `briefs` | no | hidden when absent; columns split evenly by item count |
| `headSize` | no | 64 for one photo, 50 for the rest; 84 / 72 when body and briefs are both absent |

`src` may be absolute or relative to the job file. Photos are copied into a scratch directory, never moved or altered.

## Measured ratios

Photo area ÷ column area, measured from the rendered DOM rather than estimated.

| Case | Ratio |
|---|---|
| V1 with deck, 2 body paragraphs, 3 briefs | 52.3% |
| V2 with 3 paragraphs, 2 briefs | 51.9% |
| V3 with 1 paragraph, 3 briefs | 53.0% |
| V4 with 1 paragraph, 2 briefs | 50.3% |
| V2 with one paragraph, no briefs | 58.5% |
| One photo, headline only | 58.4% |

Copy volume is the only lever. Thin copy pushes the photo share up; the layout stays balanced but the page shortens. Never pad with invented paragraphs to force a number.

## Scratch directory

`assets/.work/` holds the staged fonts, photos and the generated `page.html`. It is rebuilt on every render and safe to delete. Add it to `.gitignore`.
