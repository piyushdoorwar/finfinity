# Spec 002: Look, feel and publishing

The casting prototype works but looks like placeholders, and is not yet worth playing.
This round makes it look and feel alive, and publishes it.

## Drawing never decides

Rule changes are in spec 003. Everything here reads the game state and never
writes to it. All art and sound is made in code.

## Animation and detail

- **V1** Fish have shaded bodies, fins, eyes and scales, and two different species looks. The body and tail wave, faster for a faster fish, and a hooked fish thrashes.
- **V2** A turning fish flips over a short moment instead of jumping.
- **V3** The scene has sky, sun, drifting clouds, far hills, a moving water surface, light rays, rocks, swaying weeds, rising bubbles and drifting specks.
- **V4** The boat bobs. The fisher's rod bends under a catch, and the fisher cheers when one lands.
- **V5** The line hangs in a curve while the hook flies and is taut while reeling. The hook looks like a hook.
- **V6** Entering and leaving the water splashes. A hit, a landed catch (with its value) and a full quota each have their own effect.
- **V7** The HUD has a quota progress bar, and the time turns urgent in the last 10 seconds.
- **V8** Short synthesized sounds for cast, splash, hit, catch, miss and the end of a round, with a mute button that is remembered.
- **V9** A title screen explains the game in one line. The clock starts when Play is pressed.
- **V10** With "reduce motion" set on the device, drifting and shaking effects are calmed.
- **V11** A portrait phone is told that turning the phone gives a bigger view.

- **V12** Motion has weight: a wind-up before a cast, springs that overshoot and settle, squash on landing, and a landed catch arcs into the boat.

## Publishing

- **D1** A push to `main` runs the tests, builds, and deploys to GitHub Pages. `main` is the only branch (trunk-based development).
- **D2** The site is served at `https://finfinity.piyushdoorwar.com`. Cloudflare only holds the DNS record.

## Done when

- All tests from both specs pass.
- The published site loads and a round can be played there.
- Piyush has played it there and said whether it is worth another round.
