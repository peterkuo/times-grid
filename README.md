# Times Grid

- Live site: [https://peterkuo.github.io/times-grid/](https://peterkuo.github.io/times-grid/)
- Source code: [https://github.com/peterkuo/times-grid](https://github.com/peterkuo/times-grid)
- Public app catalog: [https://peterkuo.github.io/webApps/](https://peterkuo.github.io/webApps/)

Times Grid is a calm, visual dot-array manipulative for understanding the 9×9 multiplication table on phones, tablets, and desktops — designed as a quiet alternative to timed speed drills.

## Features

- **Tactile 9×9 Dot Array**: Tap any dot or heatmap square (e.g., `7 × 8`) to immediately light up `7` rows of `8` dots and see area directly.
- **Commutative Swap (`Swap`)**: Flip `7 × 8` ↔ `8 × 7` with a brief dashed ghost outline of the previous orientation so learners see that both rectangles hold the exact same `56` dots.
- **Gentle Marimba Row Rhythm (`Count rows`)**: Sweeps one row at a time with soft pentatonic WebAudio marimba tones and a running skip-count sequence (`8 · 16 · 24 · … · 56`). Audio is generated strictly on user gesture with zero silent keep-alive audio.
- **Table Family Filter**: Multi-select any tables (`2`–`9`, such as `7`, `8`, `9`) to focus exploration and practice exclusively on those facts.
- **Missing-Number Practice (`Missing`)**: Practice `? × 8 = 56`, `7 × ? = 56`, and `7 × 8 = ?` with zero countdowns, no penalty colors, and an optional silhouette **Hint**.
- **Pressure-Free 9×9 Familiarity Heatmap**: Tracks exploration and practice calmly in local storage with soft sage shades (no scores or red failure marks), including two-step clear + Undo inside Help (`?`).
- **Shareable Links**: Copy a clean hash link (e.g. `#a=7&b=8&mode=missing&f=7,8,9`) without sending any personal data to a server.

## Updates and offline use

Browser tabs (and launches from the public catalog) check for a new release when opened or reloaded. An installed Home Screen app keeps a separate cached copy and updates only when you tap **? → Check for updates and install**. Both modes run offline after the first complete online load.

Press **Ctrl+S** (**⌘S** on macOS) or open **? → Download offline HTML** to save a standalone `times-grid.html` file with zero runtime external requests. Saved HTML files stay pinned to that version even when online; download again to get a newer release.

## Install to Home Screen

- **iPhone / iPad (Safari)**: Open the site, tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome)**: Open the **⋮** menu and choose **Install** or **Add to Home screen**, then follow the prompts.

## Languages and privacy

Includes 18 interface languages (including Traditional Chinese `九九乘法點陣盤`, English `Times Grid`, Simplified Chinese, Japanese, Korean, and RTL Arabic). Automatic mode uses the browser’s primary language or English if unsupported.

Familiarity progress, selected families, sound preference, and manual language preference stay strictly in local browser storage on your device. On the official GitHub Pages site only, [GoatCounter](https://www.goatcounter.com/help/privacy) counts anonymous online page visits under `/times-grid/` with a fixed title and random cache buster, excluding URL parameters, fragments, local previews, and offline files.

## Version history

Open **? → Version history** while online to open or download earlier verified releases in separate tabs with isolated storage. Release `v001` is the initial Beta release, so the history list starts empty (`[]`).

## Development

Requires Node.js 22.15+ (or 24+) and Git.

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Preview opens at [http://127.0.0.1:4173/](http://127.0.0.1:4173/). To publish an authorized release from a clean `main` branch, run `node tools/publish.mjs` (or via `../webapp-kit/tools/publish-app.mjs times-grid --publish --queue`).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Rights](docs/RIGHTS.md)
