# Spec 001: Casting prototype

> Spec 003 replaces F3's fish counts and S2's quota.

A cut-down form of Milestone 0 in the Finfinity design document v0.1.

## Question to answer

**Is casting fun enough to want "one more time"?**

Everything here serves that question. Art is placeholder shapes.

## Out of scope

Levels, shop, saves, tension, hazards, audio, journal, real art, deployment.

## World

- Logical size 800 × 600, scaled to fit the window without stretching.
- Water surface at y = 110. A boat sits at the centre; the line starts at (400, 95).
- The simulation runs at a fixed 60 Hz step, independent of the frame rate.
- Random placement comes from a seed, so a run can be reproduced.

## Requirements

Each requirement has a test that carries its ID.

### Fish

- **F1** Two kinds. Small: value 25, radius 14, speed 70/s, weight 1. Large: value 95, radius 28, speed 45/s, weight 3.
- **F2** Fish swim horizontally inside the water and turn around at the edges.
- **F3** There are 5 small and 3 large fish. A landed fish is replaced by one of the same kind, entering from a side edge.

### Line

- **L1** States: `ready` → `casting` → `returning` → `ready`. Only one line exists.
- **L2** A cast is accepted only in `ready`, and only below the boat. Angles flatter than 10° from horizontal are clamped to 10°.
- **L3** The hook travels in a straight line at 600/s.
- **L4** The first fish the hook touches is caught. Contact is checked along the whole path of each step, so a fast hook cannot skip through a fish.
- **L5** A miss returns when the hook reaches 560 units or leaves the water.
- **L6** Return speed: empty 800/s, small 300/s, large 150/s.

### Score and timer

- **S1** A catch scores only when it reaches the boat, and scores once.
- **S2** The expedition lasts 60 s and the quota is 300.
- **S3** At 0 s the expedition ends: cleared if score ≥ quota, else failed. A fish still on the line does not count.
- **S4** The expedition records casts and hits, for playtesting.

### Controls and screen

- **C1** Pointer: press in the water to aim, move to adjust, release to cast. Releasing above the water or outside the field cancels. A mouse also aims by hovering.
- **C2** Keyboard: Left/Right or A/D aim, Space casts. Holding Space casts once.
- **C3** Esc or the Pause button pauses. A hidden tab pauses. Paused time does not count.
- **C4** A guide shows the casting direction. It does not predict the hit.
- **C5** The HUD shows score, quota and time left.
- **C6** The end screen shows result, score, casts, hit rate and a Play again button.

## Done when

- All requirement tests pass and the build succeeds.
- A full round can be played in a browser on desktop and on a phone-sized touch screen.
- Piyush has played it and answered the question above.

## Playtest notes

Play five rounds, then record:

1. Did you want another round?
2. Hit rate, and did aiming or tapping quickly work better?
3. Did you ever choose a small fish on purpose? Why?

## Test hooks

`?seed=N` fixes the layout and `?duration=N` shortens the round. `window.__finfinity.snapshot()` returns a copy of the game state for browser tests.

## Baseline: casting without looking

Simulated on 2026-12-30: 1000 rounds, casting at a random angle the moment the line was ready.

| Measure | Result |
|---|---:|
| Median score (quota 300) | 650 |
| 10th to 90th percentile | 415 to 930 |
| Rounds cleared | 97.4% |
| Hit rate | 29% |
| Casts per round | 37 |

With these numbers, aiming is not needed to win. This is open for Piyush to decide: what a miss should cost, or what aiming should earn.
