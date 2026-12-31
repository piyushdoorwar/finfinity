# Spec 003: Rules that reward aim, and five levels

Under spec 001, casting at random cleared 97% of rounds. This spec makes aim matter
and gives a reason to keep playing. It replaces spec 001's F3 counts and S2 quota.

## Rules

- **R1** (Replaced by spec 009, X1.) A cast that catches nothing tangles the line: after it returns, there is a 1.2 s wait before the next cast.
- **R2** Streak: each catch landed in a row adds 25% to the next one's value, up to double. A miss or junk resets it. Values round to whole coins.
- **R3** Three more things to hit: a reef fish (45, faster, rises and dips), a pearl (150, small, rests deep, does not move) and an old boot (worth 0, slow to reel in).

## Levels

Willow Lake, from the design document. Each lasts 60 s.

| Level | Name | New | In the water | Quota |
|---:|---|---|---|---:|
| 1 | First Cast | aiming | minnows, reef fish | 350 |
| 2 | Bigger Catch | big carp | + carp | 800 |
| 3 | Hidden Pearl | pearl | + one pearl | 950 |
| 4 | Lost Tackle | boots | + three boots | 900 |
| 5 | Lake Challenge | faster water | everything, 20% faster | 1000 |

- **R4** Clearing a level unlocks the next. Progress and best scores are saved on the device.

## Balance targets

Checked by simulation in the tests, so a rule change that breaks them fails the build.

- **B1** Casting at random clears level 1 in under 20% of rounds, and levels 3 to 5 in under 5%.
- **B2** A player who leads the target, with aiming error and thinking time, clears every level in over 80% of rounds.

The simulated players are stand-ins. Real playtests overrule them.
