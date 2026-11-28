# Pixel Room (your own)

An original pixel-art profile built from **your own** public GitHub data. Everything is drawn locally as SVG by `scripts/generate.mjs` and committed to this repo — no third-party image endpoints, no borrowed templates, no watermark.

The scene: a window showing your local day/night (or live weather if you set coordinates), a monitor scrolling your latest commits, a bookshelf with one book per language you write, plus an About card with your real avatar decoded into a full-frame 48×48 posterized pixel portrait, a HUD, project cards with generated identicons, and a contribution log. The bitmap font, identicons and room are written from scratch in the generator.

## What's here

| File | Purpose |
| --- | --- |
| `config.mjs` | Name, role, quote, links, optional weather coordinates, palette. **Edit this file.** |
| `scripts/generate.mjs` | Fetches GitHub data and draws every card + the README. No npm dependencies. |
| `README.md` | Generated profile README. **Don't edit by hand.** |
| `assets/*.svg` | Generated pixel graphics. **Don't edit by hand.** |
| `preview.html` | Open in a browser to see all cards together. |
| `.github/workflows/refresh.yml` | Regenerates daily and commits changes. |

## Use it

1. Copy these files into your profile repo (`<your-username>/<your-username>`), replacing the old README and widget images.
2. Edit `config.mjs` — especially `quote`, `links`, and `weather`.
3. Install the one small dependency and generate:

   ```bash
   npm ci
   npm run generate
   ```

   `jpeg-js` is used only to decode your GitHub avatar into a pixel grid. If it can't load the avatar, the generator falls back to a drawn sprite.

4. Commit and push. The scheduled Action keeps the room, stats and activity log fresh.

## Live weather (optional)

Set `weather.lat`, `weather.lon` and `weather.city` in `config.mjs` to show the real sky over that place via Open-Meteo (free, no key). Leave them `null` to use a day/night sky based on your local time. The generator falls back gracefully if the weather service is unavailable.

## Full-year activity

With `GITHUB_TOKEN` in Actions, the log uses a real contribution calendar and reports commits, PRs and best streak. Locally without a token it uses the last 90 days of public events, labelled accordingly.

## Make it yours

Change `colors` in `config.mjs` to recolor the room, or edit the drawing functions in `scripts/generate.mjs` — they're plain SVG rectangles and paths. Add furniture, change the sprite, swap the bitmap glyphs. The output is committed SVG because GitHub strips inline SVG and scripts from Markdown, but renders image files normally.
