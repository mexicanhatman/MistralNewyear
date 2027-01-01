# Mistral New Year

A tiny browser-based fireworks playground with generative music and a customizable New Year greeting card. Built with vanilla HTML, CSS, and JavaScript—no packages, build step, or external assets.

## Make some magic

- Click anywhere in the sky to launch a firework.
- Choose a color story, tune the sparkle intensity, and personalize the greeting.
- Turn on the generative soundtrack for a live ambient melody.
- Select **Launch the finale** or press **F** for a nine-shell celebration.
- Press **M** to toggle music.
- Select **Save card** to download a personalized 1200 × 630 PNG.
- Select **Copy share link** to send the current name, wish, theme, and intensity in a URL.

Settings are saved locally in the browser. Shared URL parameters take precedence over local settings. Reduced-motion preferences disable automatic launches and soften explosions.

## Run locally

```sh
python3 -m http.server 4173
```

Open `http://localhost:4173`. Audio starts only after you enable it, in line with browser autoplay rules.

## Verify

```sh
npm test
npm run check
```

The tests cover settings normalization, share-link round trips, shell trajectories, explosions, and particle physics.
