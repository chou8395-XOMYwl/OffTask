# OffTask Party review guide

OffTask is a browser arcade. The package retains the name `arc-rush`. For the 51-game Party catalog, start at `public/party.html`. The **Spotlight Ten** now share their 3D engine with 22 more games. Another 19 use specialized views. Check camera framing, action timing and feedback in each mode, especially in full rooms. See [the engine guide](SPOTLIGHT.md).

## Local setup

Use Node.js 24 and npm from the repo root. The project uses built-in `node:sqlite` and declares no npm dependencies.

```sh
npm run dev
```

Open [Party](http://localhost:5173/party.html). The dev server applies `drizzle/*.sql` to `.preview/local.sqlite`. To change ports, run `npm run dev -- --port 5174`.

- Start with **Play solo**. Preview small phones at `/qa-party-small` (320 × 568) and `/qa-party-phone` (390 × 844).
- Use separate browser profiles or devices for different seats. Try **Host party** in **Couch** with a paired **TV mode** display, then **Remote** with two phones. **Hybrid** supports a TV in each home.
- Across the catalog, check that the host can play and begin group practice. Watch for clipped objectives, steering reversals, simultaneous taps, and stale input after switching from practice to scoring.

## What to try on a phone

- **Ghost Freight** — Follow the gold trail. Pick the platform where the train will stop. Try changing your mind while the doors are open. Your selection should stay private until the train arrives.
- **Rocket Orchard** — Tap when Bounce turns gold. A normal jump earns 3m and a perfect jump earns 5m. An early tap should let you retry on the same beat. Check that the jump starts on contact and that a delayed reply never launches you twice.
- **Steering** — Drag to an edge, then reverse direction with a short thumb movement while using an action button with your other hand. Repeat with the phone as a TV controller and with the game visible on the phone.

## Tests and build

```sh
node --test party-traffic.test.mjs party-six-controls.test.mjs party-spotlight*.test.mjs party-director.test.mjs party-group-practice.test.mjs
node --test party-skyways.test.mjs party-spark.test.mjs party-rush.test.mjs party-starlight.test.mjs party-firefly.test.mjs
npm test
npm run build
node scripts/validate-artifact.mjs
```

Use the focused checks during iteration. The arcade-wide npm suite also includes them. The build embeds browser assets and Worker code in `dist/server/index.js`. Edit the sources and regenerate the bundle. Validation checks that the generated module loads and exports a fetch handler.

## Where to look

| Files under `public/` | Responsibility |
| --- | --- |
| `party.js`, `party-controls.js`, `party-controls.css` | Phone input, action queue, HUD and controls |
| `party-director.js`, `party-art.js` | Camera framing, follow behavior, offscreen cues and 3D rendering |
| `party-world.js`, `party-festival.js`, `party-show.js` | Simulation, game registration, playlist, practice, scoring and room upgrades |
| `party-feedback.js`, `party-motion.js` | Immediate visual cues and movement prediction |
| `party-link.js`, `party-direct.js`, `party-traffic.js` | TV links, Remote connections and request timing |
| `party-boardwalk.js`, `party-fairground.js` | Spotlight views for 22 more arenas |
| `party-midway.js`, `party-tap-view.js` | Specialized controls, previews and feedback |
| `party-skyways.js` | 52 Cloudburst and 53 Rocket Orchard |
| `party-spark.js` | 54 Stampede Station and 55 Magnet Mayhem |
| `party-rush.js` | 56 Tide Riders and 57 Fuse Garden |
| `party-starlight.js` | 58 Neon Tailors and 59 Ghost Freight |
| `party-firefly.js` | 60 Firefly Feast and 61 Boiler Buddies |

`worker/party-api.mjs` owns room state and handles `/api/party`. Keep game IDs stable across saved rooms. When adding a shared simulation module, check the load order in `public/party.html`, `worker/party-api.mjs` and `scripts/build.mjs`.

## Limits to verify on devices

Direct movement channels depend on browser and network support. HTTP snapshots still determine hits and scores. Keep private choices such as Ghost Freight platform selections out of peer messages. The Node tests simulate input and network behavior. They cannot measure touch-to-screen delay, actual TV overscan, or frame pacing on a physical phone.
