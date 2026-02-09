# Phaser + Vue Guideline Tetris

A modern Tetris clone built with Phaser 3 and Vue 3. Gameplay targets the Guideline feel from play.tetris.com: SRS wall kicks, 7-bag, DAS/ARR, lock delay, hold, ghost, T-Spins, combos, B2B, perfect clears, and responsive rendering.

## Quick start

```bash
npm install
npm run dev   # http://localhost:8080
npm run build # production bundle
```

## Controls

- Left / Right: move
- Up or X: rotate clockwise
- Z: rotate counter-clockwise
- Down: soft drop
- Space: hard drop
- Shift or C: hold (one swap per piece)

## Gameplay rules

- 10×20 field with 2 hidden buffer rows
- 7-bag randomizer
- Super Rotation System (including I / O kicks)
- Lock delay with reset caps, DAS 150ms, ARR 30ms
- Hard/soft drop scoring, ghost piece, hold with swap-lock
- Line clears: single/double/triple/Tetris, T-Spin mini/full, combos, back-to-back, perfect clears
- Level ups every 10 lines with faster gravity

## Project layout

- `src/App.vue` – HUD + control overlay
- `src/PhaserGame.vue` – mounts Phaser into Vue and bridges events
- `src/game/scenes/Game.js` – complete Tetris rules, input, scoring, rendering
- `public/style.css` – app shell styling

## Notes

- Rendering is tile-based (no external sprites). Colors approximate modern Tetris.
- All stats are emitted over the shared EventBus so Vue can stay in sync with Phaser.


Before:

```json
"scripts": {
    "dev": "node log.js dev & dev-template-script",
    "build": "node log.js build & build-template-script"
},
```

After:

```json
"scripts": {
    "dev": "dev-template-script",
    "build": "build-template-script"
},
```

Either of these will stop `log.js` from running. If you do decide to do this, please could you at least join our Discord and tell us which template you're using! Or send us a quick email. Either will be super-helpful, thank you.

## Join the Phaser Community!

We love to see what developers like you create with Phaser! It really motivates us to keep improving. So please join our community and show-off your work 😄

**Visit:** The [Phaser website](https://phaser.io) and follow on [Phaser Twitter](https://twitter.com/phaser_)<br />
**Play:** Some of the amazing games [#madewithphaser](https://twitter.com/search?q=%23madewithphaser&src=typed_query&f=live)<br />
**Learn:** [API Docs](https://newdocs.phaser.io), [Support Forum](https://phaser.discourse.group/) and [StackOverflow](https://stackoverflow.com/questions/tagged/phaser-framework)<br />
**Discord:** Join us on [Discord](https://discord.gg/phaser)<br />
**Code:** 2000+ [Examples](https://labs.phaser.io)<br />
**Read:** The [Phaser World](https://phaser.io/community/newsletter) Newsletter<br />

Created by [Phaser Studio](mailto:support@phaser.io). Powered by coffee, anime, pixels and love.

The Phaser logo and characters are &copy; 2011 - 2025 Phaser Studio Inc.

All rights reserved.
