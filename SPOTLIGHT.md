# The Spotlight engine

The camera, character animation, hit effects and audio from the Spotlight Ten
(52–61) now drive 32 of the 51 games. The other 19 use custom views for
drawing, swiping, rhythm, racing and other specialized controls. Every view
uses the same room rules for solo, Couch, Hybrid and Remote play.

- `party-boardwalk.js` covers games 0, 3–8, 10 and 13. It adapts the original
  stage art and batches repeated pickups. The room buffers an action for up
  to 100 ms at the end of a cooldown. Reversing direction, getting stunned
  or changing objectives cancels the queued action.
- `party-fairground.js` covers games 30–43 except 37. Check the current view
  against its game module for the rules and the 2D fallback.
- `party-midway.js` handles feedback and controls for specialized views.
  These games have their own input surfaces and timing, so test them in
  the full Party page.
- The phone shows immediate feedback for local input. Wait for the room
  to confirm any hit on another player. Keep private choices off the TV.

| File in `public/` | Job |
| --- | --- |
| `spot-core.js` | Easing, noise, `Spring`, shared colours `Spot.ink`, `Spot.add(id, view)` |
| `spot-camera.js` | Perspective rig: framing, follow, look-ahead, shake, kick, punch, close-up |
| `spot-stage.js` | `kit`: toon/glow/gloss materials, lights, sky, `mesh`, `merge`, `batch`, `slab`, `painted` |
| `spot-juice.js` | `ctx.fx`: burst, ring, glow, mark, trail, pop, flash, hitStop, impact, dust, confetti |
| `spot-cast.js` | `ctx.cast`: mascots with lean, squash, footwork, recoil, hit-stop, own-player marker |
| `spot-audio.js` | Layered synth recipes, positional volume, phone vibration |
| `spot-director.js` | Frame driver, event detection, default shots, quality tiers |
| `spot-skyways.js` … `spot-firefly.js` | The ten game views |
| `party-skyways.js` … `party-firefly.js` | Rules, bots, 2D HUD and the no-WebGL canvas fallback |

## A view

```js
Spot.add(52,{
 look:{sky:[top,mid,low],horizon,sun:[x,y,strength],glow,light,fill,ground,ambient,power,key:[x,y,z],rim,rimPower,bounds:[w,h]},
 bounds:{x:5,z:3.81,top:1.5},  // what must fit in the picture
 tilt:50, span:6.9, tight:.3,  // pitch in degrees, portrait window width, TV crop-in 0..1
 build(root,kit,ctx){…return set}, draw(w,ctx,set){…},           // required
 camera(w,ctx){return {tilt,zoom,roll,z,y,include:[{x,z}],points:[{x,y,z}],x,lead,tight,span}}, // any subset
 watch(w,ctx){…}, press(w,ctx,{axis,button}){…}, scored(w,p,i,gain,ctx){return {text,color,sound,all}||false},
 shoved(w,p,i,ctx){…return false to replace the default hit}, pose(w,p,i,actor,ctx){…}, enter(w,ctx){…},
 floor:(x,z,w)=>height, marker:true, shadows:true, names:true, follow:true, dust, hitColor, vignette
});
```

- `w` is a read-only copy of the room. **Never write to it.** Keep per-round scratch in `ctx.memo('key',()=>({}))`.
- `ctx.t` is smooth room time (compare with `w.play` times). `ctx.time`/`ctx.dt` are wall clock, for idle motion.
- `ctx.me` is −1 on a TV. `ctx.tall`, `ctx.phone`, `ctx.still` (reduced motion), `ctx.preview` (rules demo).
- Detect events with `ctx.edge('key'+i, value)`, plus `ctx.fresh(at)` when the event has a room time. Never fire from a per-frame condition.
- `ctx.once('key')` fires once a round even if a slow link makes the value flicker. Use it with `edge` on predicted fields.
- `press` runs on the very frame the thumb lands, before the network. Confirmed results belong in `watch`.
- `actor` in `pose`: `{base, lean, body, model:{root,rig,head,arms,feet}, x,y,z,size,yaw}`. Transform `lean`/`body`; they are reset each frame.
- Vertical games use `F.games[g].scenePose` for actor positions; the engine respects it.

## Feel rules

1. **Anticipate, strike, settle.** Every action needs a wind-up on press, a one-frame contact with hit-stop, and an overshoot that settles.
2. **Scale to meaning.** Pickup: pop + coin. Hit: `ctx.hit` power .8–1.2. Round-deciding moment: power 1.5+, flash, `cam.hero` on TV only while no input matters.
3. **The camera has a job.** It frames the decision, breathes with danger, and kicks along the hit. No yaw, ever. No shake for things that happen to somebody else on my phone (`ctx.hit` already handles this).
4. **Readability beats spectacle.** Hazards coral, rewards gold, own player mint. Nothing covers a safe edge or a target. Contrast must survive a phone in daylight.
5. **Fair.** Presentation may delay a pose by up to 130 ms. It may never hide or misplace a hazard, a target or a scoring line.
6. **Reduced motion** keeps the information and drops shake, spin, flash and travel.
7. **Budget.** Under about 175 draw calls with 12 seats and 220k triangles. Use `kit.batch` for anything repeated and `kit.merge` for static scenery. No allocation-heavy work per frame.

## Tools

```sh
npm run dev                                              # leave running on :5173
python3 scripts/spot-shots.py 52 --view phone --at 1,3.3 --out /tmp/52.png   # phone|small|land|tv
python3 scripts/spot-shots.py 52 --view tv --seats 8 --seq 3.4:3.9:6         # frames across an impact
node party-boardwalk.test.mjs && node party-fairground.test.mjs && node party-midway.test.mjs
node scripts/spot-check.mjs 52                           # gate: framing, NaN, purity, draw calls
```
`/qa-spot?game=52&view=phone&play` runs it live with bots. `--plan` scripts seat 0's input.
