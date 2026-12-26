# Harmony

## Changing the palette

1. Edit the four swatches in `app/palette.ts`, ordered from light to dark. The board, logo, favicon, and landscape share these values.
2. Adjust semantic roles in `app/tokens.css` only when needed. Keep component styles in `app/globals.css` and SVGs on named tokens. Neutral colors and danger feedback are independent of the brand palette.
3. Preview the board, list, epics, milestones, and a blocked task on desktop and mobile. Check text contrast, especially white text on the primary color, muted labels, and badges. Aim for at least 4.5:1 for normal text. Rebuild and deploy for the team to see the change.

## Development

With the Sites plugin, use its setup, install, build, and publish workflow. For standalone development, run these commands from the project root.

```sh
npm run install:ci
npm run dev
```

Run `npm run build` to produce `dist/server/index.js` and copy the hosting manifest into `dist/.openai/`. Run `npm start` to serve the built Worker locally. Edit `.openai/hosting.json` in source when configuring the Site.
