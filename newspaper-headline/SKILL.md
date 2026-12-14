---
name: newspaper-headline
display_name: "Newspaper Headline"
version: "1.2.0"
description: Turn user photos into a black-and-white broadsheet newspaper front page, image-led, with a giant masthead, short headline, captions and a little body copy, output as a 2400x3200 PNG. Use when the user sends photos and asks to put them on a newspaper front page, make a news headline, tabloid cover, front page mockup, or "上头条" / "报纸头版" style image. Supports 1 to 4 photos.
agent_created: true
---

# Newspaper Headline

Compose 1–4 user photos into an English-language broadsheet front page: photo-led layout, halftype masthead, short headline, captions, minimal body copy. Text is rendered by the browser, so every word stays crisp at full resolution. Output is a 2400×3200 PNG.

Do not generate the page with an image model. Image models produce pseudo-text that turns to mush when enlarged; the layout is HTML/CSS rendered through headless Chromium instead.

## Workflow

1. **Count photos and fix the variant.** The photo count decides the layout. Do not ask the user to choose.
   - 1 photo → V1 full-width photo
   - 2 photos → V2 wide left, narrow right
   - 3 photos → V3 wide left, two stacked right
   - 4 photos → V4 banner plus triptych
   - More than 4 → take the first four and say so.

2. **Write the copy** inside the limits below. All copy is fictional or supplied by the user. Never write a real, identifiable person into a negative news event.

3. **Build the job file** (see `references/layout-spec.md` for the full schema) and render:
   ```bash
   node scripts/render.mjs job.json --out out/front-page.png
   ```

4. **Check the result** before handing it over:
   - Photos occupy roughly half the printed area. With body copy and briefs present the measured ratio is 50–53%; with thin copy it drifts to 55–60%, which is expected.
   - The masthead fills the column width without wrapping or overflowing.
   - Every image in the same page has its bottom edge and caption aligned.
   - Body copy is legible when the PNG is viewed at 100%.

## Copy limits

The grid is designed around these counts. Running long crowds the columns; the layout has no overflow handling.

| Element | Limit |
|---|---|
| Masthead | 4–18 characters, fictional names only |
| Headline | 8 words, one line preferred |
| Deck | 20 words, optional |
| Caption | 8 words each, one per photo, never omit |
| Body | 1–3 paragraphs, 45 words each |
| Briefs | 3 items, 5-word heading, 15-word text |

A single body paragraph renders in one column; two or more render in two columns. When both body and briefs are omitted, the headline is enlarged automatically (84 for one photo, 72 for several) so the copy half does not collapse. Do not invent filler copy to reach the target ratio.

## Input checks

The renderer validates the job before touching the browser and refuses it when:

- `headline` is missing or blank
- `photos` is not 1–4 items, or any item has no `src`
- `body` exceeds 3 paragraphs, or `briefs` exceeds 3 items
- any copy field contains Chinese characters

Messages are printed in Chinese with the field name and the actual count, then the process exits non-zero. A rejected job never produces an image, so a half-rendered page cannot reach the user.

Chinese is rejected on purpose: the layout is English-only, and Chinese text falls back to uncondensed system faces with broken justification. Chinese typesetting is in development and will ship in a later version — say so plainly when a user asks for it instead of generating a degraded page.

## Rules

- Use fictional mastheads (THE LEDGER, CITY PRESS, THE DAILY LINE). Never reproduce a real outlet's masthead, logo or signature type combination.
- Keep the page monochrome: black ink on warm newsprint, no colour.
- Never pad the page with invented body copy to fill space. Fewer words and more air is correct.
- State the measured photo-to-copy ratio when delivering, and name the variant used.

## Files

- `assets/newspaper.html` — the layout template, all four variants in one file.
- `assets/fonts/` — Anton and Source Serif 4 (SIL OFL), bundled so the layout never drifts between machines.
- `assets/photos/` — four demo photos for self-testing.
- `scripts/render.mjs` — stages photos and fonts, injects the job, screenshots the page.
- `references/layout-spec.md` — grid, type scale, image treatment, job schema, variant geometry.
