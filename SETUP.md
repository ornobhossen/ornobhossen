# Pixel Room (your own)

An original pixel-art profile built from **your own** public GitHub data. Everything is drawn locally as SVG and animated GIF by `scripts/generate.mjs` + `scripts/animations.mjs`, then committed to this repo — no third-party image endpoints, no borrowed templates, no watermark.

The scene: a window showing your local day/night (or live weather if you set coordinates), a monitor scrolling your latest commits, a bookshelf with one book per language you write, plus an About card with your real avatar decoded into a full-frame 48×48 posterized pixel portrait, a HUD with a playable-looking signal mini-game directly beneath it, project cards with generated identicons, and an animated contribution heatmap. The bitmap font, sprites, identicons and room are written from scratch in the generator.

## What's here

| File | Purpose |
| --- | --- |
| `config.mjs` | Name, role, quote, links, optional weather coordinates, palette. **Edit this file.** |
| `scripts/generate.mjs` | Fetches GitHub data and draws every SVG card (including the one-shot contribution animation) + the README. |
| `scripts/animations.mjs` | Draws the original animated signal GIF and a fallback contribution GIF. |
| `README.md` | Generated profile README. **Don't edit by hand.** |
| `assets/*.svg`, `assets/*.gif` | Generated pixel graphics and animations. **Don't edit by hand.** |
| `preview.html` | Open in a browser to see all cards together. |
| `.github/workflows/refresh.yml` | Regenerates on every push to `main`, every 5 minutes, and on manual dispatch; commits changes. |

## Use it

1. Copy these files into your profile repo (`<your-username>/<your-username>`), replacing the old README and widget images.
2. Edit `config.mjs` — especially `quote`, `links`, and `weather`.
3. Install the two small dependencies and generate:

   ```bash
   npm ci
   npm run generate
   ```

   `jpeg-js` decodes your GitHub avatar into a pixel grid; `gifenc` encodes the animated signal GIF. The contribution card is an SVG with independent timelines, so the calendar loads once while `LIVE` blinks forever. If the avatar can't load, the generator falls back to a drawn sprite.

4. Commit and push. The Action regenerates on every push to `main` and every 5 minutes, so stats, activity and animations stay fresh without you touching the files again. GitHub's profile cache can still lag a few minutes after a commit.

## Live weather (optional)

Set `weather.lat`, `weather.lon` and `weather.city` in `config.mjs` to show the real sky over that place via Open-Meteo (free, no key). Leave them `null` to use a day/night sky based on your local time. The generator falls back gracefully if the weather service is unavailable.

## Full-year activity

The generator reads GitHub's public contribution calendar directly, so the full year and total match your profile even without a token. Commit counts come from the commits API and pull requests from public search. If a `GITHUB_TOKEN` is available (Actions provides one automatically), GraphQL is tried first for the same numbers.

## GitHub token (optional)

You do **not** need to add a token for the scheduled Action — `.github/workflows/refresh.yml` already passes the built-in `secrets.GITHUB_TOKEN`. If you want to regenerate locally with authenticated limits, create a Personal Access Token with `read:user` access, then set it before running:

```powershell
$env:GITHUB_TOKEN = "your_token_here"
npm run generate
```

To use a custom token in Actions instead, add a repository secret named `PROFILE_TOKEN` under **Settings → Secrets and variables → Actions → New repository secret**, then change the workflow env line to `GITHUB_TOKEN: ${{ secrets.PROFILE_TOKEN }}`.

## Make it yours

Change `colors` in `config.mjs` to recolor the room, or edit the drawing functions in `scripts/generate.mjs` — they're plain SVG rectangles and paths. Add furniture, change the sprite, swap the bitmap glyphs. The output is committed SVG because GitHub strips inline SVG and scripts from Markdown, but renders image files normally.
