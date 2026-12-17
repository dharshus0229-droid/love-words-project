# 117-language typographic portrait

This version replaces the animated flower with a portrait made from the 117 translations of “I Love You” in `src/utils/languageData.json`.

## Run locally

1. Install Node.js (LTS) if it is not already installed.
2. Open a terminal in this folder (`love-words-flower`).
3. Run:

```bash
npm install
npm run dev
```

4. Open the local URL printed by Vite.

The source photo is `public/myphoto.webp`. Replace that file with another portrait (keep the same filename) to use a different photo.

## How it works

`src/components/TypographicPortrait.jsx` samples the source photograph and draws each row using the language phrases. The source image's brightness controls the brightness of the text, creating the portrait silhouette and its details. The font loader uses the project's bundled script-specific Noto font subsets where available.

All 117 entries in `src/utils/languageData.json` are used repeatedly across the portrait. This is a static typographic portrait rather than the original 3D flower animation.
