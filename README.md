# Fourfold Engine

Fourfold is a small TypeScript game engine for four spatial dimensions. An object has a position `[x, y, z, w]`. Two objects at the same XYZ coordinates can pass through each other when their extents along W are disjoint.

**Try the wall experiment.** Start Phase Relay and face the amber wall. Hold **E** until the wall turns dotted, cross it with **D**, then hold **Q** to return to your original W position. In the geometry lab, rotate a tesseract through any of six planes to see how the projection changes.

[Run locally](#run-the-demo) · [Explore the controls](#explore-the-fourth-dimension) · [Build a scene](#build-with-the-engine)

## Run the demo

With Node.js 24 or newer, run the following from the checkout. The project has no package dependencies.

```sh
npm start
```

Open http://127.0.0.1:4173. To build the standalone demo, run `npm run build` and open `dist/index.html` in a modern browser with import-map support. The file includes all scripts and works offline. Run `npm test` for the engine and gameplay tests.

## Explore the fourth dimension

**Geometry lab** projects a rotating tesseract into 3D and then onto Canvas. Choose any of the six rotation planes, pause, or scrub the angle. The green and amber cells start on opposite sides of W. Dashed lines connect their corresponding corners.

**Phase relay** is a three-room puzzle. The display follows the player's W position. Amber walls overlap the player's W interval. Dotted outlines show walls and beacons at other W positions. The coordinate panel pairs your current value with the beacon value on each axis.

| Axis | Decrease | Increase |
| --- | --- | --- |
| X | A | D |
| Y (height) | F | R |
| Z | S | W |
| W (fourth spatial axis) | Q | E |

Touch or hold the on-screen axis buttons on mobile. In the first room, hold E until the wall turns dotted, move across with D, then return toward W = 0 with Q. Later rooms require switching sides along W and matching a beacon's height and depth.

## Build with the engine

| Module | Responsibility |
| --- | --- |
| `engine/geometry.ts` | Four-component vectors, plane rotations, indexed box meshes, and near-plane clipping before 4D perspective division |
| `engine/world.ts` | Axis-aligned 4D overlap queries, swept axis movement against static boxes, and fixed 60 Hz updates |
| `engine/renderer.ts` | Converts 3D points to an angled orthographic view and draws 4D meshes on Canvas |
| `demo/relay.ts` | Room definitions, movement input, and the four-axis beacon trigger |
| `demo/main.ts` | Lab controls, keyboard and touch input, and the relay's W cross-section display |

For a new scene, construct a `Box4` for the player, a set of static obstacles and world bounds. Keep the initial body inside the bounds and outside solids. Apply displacement during fixed updates.

```ts
import { FixedClock, move } from '#world';
import type { Box4 } from '#world';

const clock = new FixedClock();
const player: Box4 = { center: [-2,0,0,0], half: [0.2,0.2,0.2,0.2] };
const wall: Box4 = { center: [0,0,0,0], half: [0.2,2,2,1] };
const bounds: Box4 = { center: [0,0,0,0], half: [5,2,2,3] };

// Call once per rendered frame with elapsed time in seconds.
function advanceFrame(seconds: number) {
  clock.advance(seconds, dt => move(player, [0,0,0,2*dt], [wall], bounds));
}
```

Version 0.1 uses wireframes and kinematic, axis-aligned collisions. Rotating a rendered mesh changes its appearance independently of its collider. The lab projects the full object. The game uses a W slice expanded by the player's half-width so the wall indicator agrees with collision.
