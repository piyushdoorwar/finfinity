# Spec 004: A run of ten levels, a shop, and art from reference photos

Asked for on 2026-12-30 after playing the five-level version.
This replaces spec 003's level table, R4 and B2.

## The run

- **G1** A run is ten levels (now endless: spec 011). The score carries from each level into the next.
- **G2** Targets are running totals. Whatever is over one target is a head start on the next.
- **G3** Failing a level returns to its shop with the score held on arriving there. Power-ups bought for the failed try are refunded.
- **G4** The level reached, the score held and the best total are saved on the device. "New game" starts over.
- **G5** A new kind, the angelfish (70, medium, quick), joins from level 6.

## Shop

- **P1** Before every level after the first, power-ups can be bought with the score. The price leaves the score when the level starts. Each lasts that level only.
- **P2** A power-up cannot be chosen if the score does not cover it.

| Power-up | Price | Effect |
|---|---:|---|
| Twin spinner | 250 | Two hooks circle each other, and both can catch |
| Big hook | 300 | Contact reaches 9 units further |
| Extra time | 200 | 15 more seconds |
| Slow water | 100 | Everything swims 35% slower |

- **P3** With the twin spinner the line flies on a short way after the first catch, so the other hook can take one too. It reels in at the slower catch's speed. Catches count in the order made.

## Balance, checked by simulation

- **B1** Casting at random clears level 1 in under 20% of rounds, and a random run almost never passes level 3.
- **B2** A player who leads the target, with aiming error and thinking time, finishes a run without buying anything in over 80% of runs.
- **B3** Each power-up earns more than its price on average for a casual player (nearest fish, half the lead, wobbly aim).

## Art

- **A1** All art is still drawn in code, using the user's photos as reference. No photo is shipped.
- **A2** Species are looks only; kind sets size, value and movement. Minnows: tiger barb and platy. Reef fish: clownfish, blue tang and anthias. Carp: common and grass. Angelfish: regal angelfish.
- **A3** Pearl in an open scallop shell, worn laced boot, barbed steel hook, wooden rowboat, and eelgrass, kelp and branching weed that sway.

## Welcome, news and icon

- **W1** An opening animation plays once per visit: a hook drops, a fish takes it, the name appears. A tap or key skips it, and "reduce motion" turns it off.
- **N1** Before each level a card says what is new in it, with a picture.
- **I1** A new icon: a fish drawn as an infinity loop.
- **A4** From the second set of photos: mountain valley behind the lake, sandy bed with coral, anemone and starfish, and a turtle passing far behind. Scenery cannot be caught.
