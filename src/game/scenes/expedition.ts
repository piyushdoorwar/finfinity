import * as Phaser from 'phaser';
import { CURRENT, FISH, INK, TWIN, WATER_Y } from '../rules/config';
import { guideEnd } from '../rules/guide';
import { drift, hookPoints, originOf } from '../rules/game';
import type { Fish, Game } from '../rules/types';
import { bindInput } from '../input';
import type { Session } from '../session';
import { BLEED, fitZoom } from '../view/viewport';
import { BACK_RES, createArt, RES, speciesOf, STRIPS, textureOf } from '../view/art';
import { BOAT, HOOK, INK_ART, JELLY_ART, paintJellyfish, OCTOPUS_ART, paintAnemone, paintOctopus, WEEDS, type Weed } from '../view/scenery';
import type { Audio } from '../view/audio';
import { detect, watch, type GameEvent, type Seen } from '../view/events';
import { FishSprite } from '../view/fish';
import { lineCurve, spring, type Point } from '../view/motion';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  colour: number;
  gravity: number;
  ring?: boolean;
}

/** Draws the game state and reacts to what happened. It never changes a result. */
class ExpeditionScene extends Phaser.Scene {
  private controls!: ReturnType<typeof bindInput>;
  private behind!: Phaser.GameObjects.Graphics;
  private rig!: Phaser.GameObjects.Graphics;
  private front!: Phaser.GameObjects.Graphics;
  private boat!: Phaser.GameObjects.Image;
  private fisher!: Phaser.GameObjects.Image;
  private fish = new Map<number, FishSprite>();
  private particles: Particle[] = [];
  private bubbles: { x: number; y: number; size: number; speed: number }[] = [];
  private shown: Game | null = null;
  private seen!: Seen;
  private time_ = 0;
  private last = 0;
  private cheer = 0;
  private things = new Map<number, Phaser.GameObjects.Image>();
  // Springs give the boat and rod their weight.
  private dip = spring(90, 7);
  private bend = spring(160, 9);
  private windUp = 0;
  private hooks: Phaser.GameObjects.Image[] = [];
  private weeds: { strips: Phaser.GameObjects.Image[]; x: number; phase: number }[] = [];
  private turtle!: Phaser.GameObjects.Image;
  private anemones!: Phaser.Textures.CanvasTexture;
  private redraw = 0;
  private octopus!: Phaser.GameObjects.Image;
  private octopusArt!: Phaser.Textures.CanvasTexture;
  private clouds: Phaser.GameObjects.Image[] = [];
  private jellies: Phaser.GameObjects.Image[] = [];
  private jellyArt!: Phaser.Textures.CanvasTexture;
  /** How far the streaks have been carried. */
  private flow = 0;
  private stunned = 0;
  /** The size of the lake this renderer painted. */
  private lake!: { width: number; height: number };
  private origin!: Point;
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private session: Session, private stage: HTMLElement, private audio: Audio) {
    super('expedition');
  }

  create() {
    const { width, height } = this.session.game;
    this.lake = { width, height };
    this.origin = originOf(this.session.game);
    createArt(this, this.lake);
    this.octopusArt = this.textures.createCanvas('octopus', OCTOPUS_ART.width * RES, OCTOPUS_ART.height * RES)!;
    this.jellyArt = this.textures.createCanvas('jellyfish', JELLY_ART.width * RES, JELLY_ART.height * RES)!;
    this.octopus = this.add.image(0, 0, 'octopus').setScale(1 / RES).setDepth(3.5).setVisible(false);
    this.frame();
    this.scale.on('resize', this.frame, this);
    this.add.image(-BLEED.x, -BLEED.top, 'sky').setOrigin(0).setScale(1 / BACK_RES);
    this.add.image(-BLEED.x, WATER_Y, 'deep').setOrigin(0).setScale(1 / BACK_RES);
    this.behind = this.add.graphics().setDepth(1);
    this.boat = this.add.image(this.origin.x - 6, WATER_Y, 'boat').setOrigin(0.5, BOAT.waterline / BOAT.height).setScale(1 / RES).setDepth(5);
    this.fisher = this.add.image(this.origin.x - 28, WATER_Y, 'fisher').setOrigin(0.5, 1).setScale(1 / RES).setDepth(4);
    this.rig = this.add.graphics().setDepth(6);
    this.hooks = [0, 1].map(() => this.add.image(0, 0, 'hook').setOrigin(0.4, HOOK.bendY / HOOK.height).setScale(1 / RES).setDepth(6.5));
    this.plant();
    this.front = this.add.graphics().setDepth(7);
    for (let i = 0; i < 26; i++) {
      this.bubbles.push({
        x: Math.random() * this.lake.width,
        y: WATER_Y + Math.random() * (this.lake.height - WATER_Y),
        size: 1 + Math.random() * 2.6,
        speed: 8 + Math.random() * 22,
      });
    }
    this.controls = bindInput(this.stage, this.game.canvas, this.session);
    this.events.once('destroy', () => this.controls.destroy());
    this.stage.dataset.ready = 'true';
  }

  /** Keeps the play area as large as fits, in the middle of whatever shape the window is. */
  private frame() {
    const { width, height } = this.scale;
    this.cameras.main.setSize(width, height).setZoom(fitZoom(width, height, this.lake)).centerOn(this.lake.width / 2, this.lake.height / 2);
  }

  /** Scenery that moves. It sits behind the fish and cannot be caught. */
  private plant() {
    this.turtle = this.add.image(-120, 250, 'turtle').setScale(1 / RES).setAlpha(0.55).setTint(0x8fd0d8).setDepth(1.2);
    const beds: [Weed, number, number][] = [
      ['kelp', 14, 1], ['eelgrass', 112, 0.9], ['branching', 168, 0.8], ['eelgrass', 300, 0.55], ['branching', 352, 0.6],
      ['eelgrass', 468, 0.7], ['branching', 588, 0.75], ['eelgrass', 700, 0.95], ['kelp', 790, 0.85],
      // Kelp curtains mark where the fish turn back.
      ['kelp', -14, 1.5], ['kelp', -52, 1.15], ['eelgrass', -120, 1.2], ['kelp', -230, 1.3], ['branching', -330, 1.1], ['kelp', -450, 1.6],
      ['kelp', 816, 1.45], ['kelp', 858, 1.1], ['eelgrass', 930, 1.25], ['kelp', 1040, 1.35], ['branching', 1140, 1.1], ['kelp', 1260, 1.6],
    ];
    const across = this.lake.width / 800;
    const floor = this.lake.height;
    beds.forEach(([weed, at, scale], n) => {
      // Inner beds spread across the lake; the curtains stay just outside its sides.
      const x = at < 0 ? at : at > 800 ? at - 800 + this.lake.width : at * across;
      const { height } = WEEDS[weed];
      const strips = Array.from({ length: STRIPS }, (_, i) => {
        const y = floor - 6 - height * scale * (1 - i / STRIPS);
        return this.add.image(x, y, weed, i).setOrigin(0.5, 0).setScale(scale / RES).setDepth(1.5);
      });
      this.weeds.push({ strips, x, phase: n * 1.3 });
    });
    this.anemones = this.textures.createCanvas('anemones', this.lake.width * RES, 100 * RES)!;
    this.add.image(0, floor - 100, 'anemones').setOrigin(0).setScale(1 / RES).setDepth(1.6);
  }

  private drawScenery(seconds: number) {
    const t = this.calm ? this.time_ * 0.25 : this.time_;
    for (const weed of this.weeds) {
      weed.strips.forEach((strip, i) => {
        const up = 1 - i / STRIPS;
        strip.x = weed.x + (Math.sin(t * 1.1 + weed.phase + up * 2.4) * 11 + this.session.game.current * 22) * up * up;
      });
    }
    // It crosses now and then, left to right.
    const x = ((t * 17 + 700) % (this.lake.width + 2 * BLEED.x)) - BLEED.x;
    this.turtle.setPosition(x, 250 + Math.sin(t * 0.5) * 26).setRotation(Math.sin(t * 1.6) * 0.07);
    // Twenty redraws a second are plenty for drifting arms.
    this.redraw -= seconds;
    if (this.redraw > 0 && t > 0) return;
    this.redraw = 0.05;
    const c = this.anemones.context;
    c.setTransform(RES, 0, 0, RES, 0, 0);
    c.clearRect(0, 0, this.lake.width, 100);
    paintAnemone(c, this.lake.width * 0.12, 92, 52, t);
    paintAnemone(c, this.lake.width * 0.84, 90, 40, t + 2);
    this.anemones.refresh();
  }

  update() {
    // Real elapsed time: Phaser smooths its delta, which would slow the clock on slow frames.
    const now = performance.now();
    const delta = this.last ? now - this.last : 0;
    this.last = now;
    const paused = this.session.paused && this.shown !== null;
    this.controls.update(delta / 1000);
    this.session.advance(delta);
    const { game } = this.session;
    if (game !== this.shown) this.reset(game);
    const result = detect(this.seen, game);
    this.seen = result.seen;
    result.events.forEach((event) => this.react(event, game));
    // The water keeps moving on the title screen, but holds still while paused mid-round.
    const seconds = paused && game.tick > 0 ? 0 : Math.min(delta / 1000, 0.05);
    this.time_ += seconds;
    this.cheer = Math.max(0, this.cheer - seconds);
    this.tweens.timeScale = seconds ? 1 : 0;
    this.drawWater(seconds);
    this.drawScenery(seconds);
    this.drawFish(game, seconds);
    this.drawOctopus(game);
    this.drawJellies(game);
    this.drawCurrent(game, seconds);
    this.stunned = Math.max(0, this.stunned - seconds);
    this.drawRig(game, seconds);
    this.drawParticles(seconds);
  }

  private reset(game: Game) {
    this.shown = game;
    this.seen = watch(game);
    this.fish.forEach((sprite) => sprite.destroy());
    this.fish.clear();
    this.things.forEach((image) => image.destroy());
    this.things.clear();
    this.particles = [];
    this.cheer = 0;
  }

  private drawOctopus(game: Game) {
    const { octopus } = game;
    this.octopus.setVisible(octopus !== null);
    if (octopus) {
      const c = this.octopusArt.context;
      c.setTransform(RES, 0, 0, RES, 0, 0);
      c.clearRect(0, 0, OCTOPUS_ART.width, OCTOPUS_ART.height);
      paintOctopus(c, this.time_);
      this.octopusArt.refresh();
      this.octopus.setPosition(octopus.x, octopus.y).setFlipX(octopus.vx < 0);
    }
    // The ink billows out, hangs, and thins away in its last moments.
    game.ink.forEach((cloud, i) => {
      const image = (this.clouds[i] ??= this.add.image(0, 0, 'ink').setDepth(4));
      const age = INK.seconds - cloud.ticks / 60;
      const spread = Math.min(1, 0.25 + age * 1.8);
      image
        .setVisible(true)
        .setPosition(cloud.x, cloud.y)
        .setScale((spread * INK.radius * 2.3) / (INK_ART * RES))
        .setRotation(age * 0.12)
        .setAlpha(Math.min(1, cloud.ticks / 90));
    });
    this.clouds.slice(game.ink.length).forEach((image) => image.setVisible(false));
  }

  private drawJellies(game: Game) {
    if (game.jellies.length) {
      const c = this.jellyArt.context;
      c.setTransform(RES, 0, 0, RES, 0, 0);
      c.clearRect(0, 0, JELLY_ART.width, JELLY_ART.height);
      paintJellyfish(c, this.time_);
      this.jellyArt.refresh();
    }
    game.jellies.forEach((jelly, i) => {
      const image = (this.jellies[i] ??= this.add.image(0, 0, 'jellyfish').setOrigin(0.5, 0.32).setScale(1 / RES).setDepth(3.4));
      image.setVisible(true).setPosition(jelly.x, jelly.y).setRotation((jelly.vx > 0 ? 1 : -1) * 0.12);
    });
    this.jellies.slice(game.jellies.length).forEach((image) => image.setVisible(false));
  }

  /** W3: streaks and arrows that follow the water's push. */
  private drawCurrent(game: Game, seconds: number) {
    if (!CURRENT.bend[game.level]) return;
    const { current } = game;
    const strength = Math.abs(current);
    const way = Math.sign(current) || 1;
    this.flow += current * 150 * seconds;
    const span = this.lake.width + 200;
    for (let i = 0; i < 26; i++) {
      const x = ((((i * 173 + this.flow * (0.6 + (i % 4) * 0.2)) % span) + span) % span) - 100;
      const y = WATER_Y + 40 + ((i * 97) % (this.lake.height - WATER_Y - 100));
      this.behind.lineStyle(2, 0xd9fbff, 0.3 * strength).lineBetween(x, y, x + way * (16 + 30 * strength), y);
    }
    // Arrows under the boat: more of them the harder it runs.
    const arrows = Math.ceil(strength * 3);
    const x = this.origin.x + way * 62;
    const y = WATER_Y + 24;
    for (let i = 0; i < arrows; i++) {
      const at = x + way * (i * 14 + ((this.time_ * 18) % 14));
      this.behind.lineStyle(4, 0x06202f, 0.45).lineBetween(at - way * 6, y - 7, at + way * 2, y).lineBetween(at + way * 2, y, at - way * 6, y + 7);
      this.behind.lineStyle(2.4, 0xffe36b, 0.95).lineBetween(at - way * 6, y - 7, at + way * 2, y).lineBetween(at + way * 2, y, at - way * 6, y + 7);
    }
  }

  private react(event: GameEvent, game: Game) {
    this.audio.play(event, game.status === 'cleared');
    const { x, y } = game.line;
    if (event.type === 'splash') this.splash(event.x);
    if (event.type === 'hit') {
      this.burst(x, y, 12, 0xffffff, 90);
      this.particles.push({ x, y, vx: 0, vy: 0, age: 0, life: 0.35, size: 34, colour: 0xfff3b0, gravity: 0, ring: true });
      if (!this.calm) this.cameras.main.shake(110, 0.004);
    }
    if (event.type === 'cast') {
      this.windUp = 0.16;
      this.bend.kick(-9);
    }
    if (event.type === 'hit') this.dip.kick(46);
    if (event.type === 'sting') {
      this.stunned = 1;
      this.burst(x, y, 18, 0xff9be6, 140);
      this.popup(x, Math.max(WATER_Y + 60, y - 40), 'Stung!', 30, '#ffb8ee');
    }
    if (event.type === 'ink') this.popup(x, Math.max(WATER_Y + 60, y - 40), 'Inked!', 30, '#d9c4ff');
    if (event.type === 'miss' && game.line.y > WATER_Y) this.popup(x, Math.min(y, this.lake.height - 30), 'Miss', 20, '#cfe9f5');
    if (event.type === 'landed') {
      this.dip.kick(event.fish.some((f) => f.kind === 'large') ? 75 : 40);
      event.fish.forEach((fish, i) => this.time.delayedCall(i * 140, () => this.toCrate(fish)));
      if (event.value === 0) this.popup(this.origin.x + 56, this.origin.y - 24, 'Just a boot', 24, '#d9c79a');
      else {
        this.cheer = 0.8;
        this.burst(this.origin.x, this.origin.y, event.value > 80 ? 26 : 14, 0xffd84d, 150);
        this.popup(this.origin.x + 56, this.origin.y - 24, `+${event.value}`, event.value > 80 ? 34 : 26);
        if (event.streak > 1) this.popup(this.origin.x + 60, this.origin.y + 8, `${event.streak} in a row!`, 20, '#8ff7c8');
      }
    }
    if (event.type === 'quota') {
      this.popup(this.lake.width / 2, 210, 'Quota reached!', 40);
      this.burst(this.lake.width / 2, 210, 40, 0x9ff0c8, 260);
    }
  }

  /** The catch arcs from the rod into the crate, then squashes as it lands. */
  private toCrate(fish: { id: number; kind: Fish['kind'] }) {
    const image = this.add.image(this.origin.x, this.origin.y - 12, textureOf(fish)).setScale(0.8 / RES).setDepth(8);
    const from = { x: image.x, y: image.y };
    const to = { x: this.origin.x - 52, y: WATER_Y - 18 };
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 420,
      onUpdate: (tween) => {
        const k = tween.getValue() ?? 1;
        image.setPosition(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * 58);
        image.setRotation(-k * Math.PI * 1.5);
      },
      onComplete: () => {
        this.tweens.add({ targets: image, scaleX: 0.7, scaleY: 0.15, alpha: 0, duration: 200, onComplete: () => image.destroy() });
      },
    });
  }

  private popup(x: number, y: number, label: string, size: number, color = '#ffe36b') {
    const text = this.add
      .text(x, y, label, { fontFamily: "'Anek Latin Variable', system-ui, sans-serif", fontSize: `${size}px`, fontStyle: 'bold', color, stroke: '#3a2400', strokeThickness: 5 })
      .setOrigin(0.5)
      .setResolution(RES)
      .setDepth(8)
      .setScale(0.5);
    this.tweens.add({ targets: text, scale: 1, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: text, y: y - 40, alpha: 0, delay: 500, duration: 700, onComplete: () => text.destroy() });
  }

  private burst(x: number, y: number, count: number, colour: number, force: number) {
    for (let i = 0; i < (this.calm ? count / 3 : count); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = force * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 0.5 + Math.random() * 0.4, size: 1.5 + Math.random() * 2.5, colour, gravity: 160 });
    }
  }

  private splash(x: number) {
    for (let i = 0; i < 16; i++) {
      this.particles.push({ x: x + (Math.random() - 0.5) * 14, y: WATER_Y, vx: (Math.random() - 0.5) * 110, vy: -40 - Math.random() * 130, age: 0, life: 0.6, size: 1.5 + Math.random() * 2, colour: 0xeafcff, gravity: 420 });
    }
    this.particles.push({ x, y: WATER_Y, vx: 0, vy: 0, age: 0, life: 0.5, size: 28, colour: 0xffffff, gravity: 0, ring: true });
  }

  private wave(x: number) {
    return WATER_Y + Math.sin(x * 0.045 + this.time_ * 2.1) * 2.2 + Math.sin(x * 0.017 - this.time_ * 1.3) * 1.6;
  }

  private drawWater(seconds: number) {
    const g = this.behind.clear();
    const t = this.calm ? this.time_ * 0.25 : this.time_;
    // Clouds.
    for (const [offset, y, scale, speed] of [[60, 28, 1, 6], [330, 18, 0.7, 4], [590, 52, 0.55, 8], [-340, 40, 0.8, 5], [1050, 24, 0.9, 7]]) {
      const x = ((offset + BLEED.x + t * speed) % (this.lake.width + 2 * BLEED.x)) - BLEED.x;
      g.fillStyle(0xffffff, 0.85);
      for (const [dx, dy, r] of [[-22, 4, 13], [-4, -4, 19], [18, 2, 15], [34, 7, 9]]) {
        g.fillEllipse(x + dx * scale, y + dy * scale, r * 2.4 * scale, r * 1.5 * scale);
      }
    }
    // Light rays.
    for (let i = -4; i < 10; i++) {
      const x = 60 + i * 135 + Math.sin(t * 0.35 + i * 1.7) * 30;
      const alpha = 0.055 + 0.025 * Math.sin(t * 0.8 + i * 2.3);
      // Stacked bands fade each ray out with depth.
      const bands = 14;
      const at = (dx: number, lean: number, k: number) => new Phaser.Math.Vector2(x + dx - lean * k, WATER_Y + this.lake.height * 0.72 * k);
      for (let band = 0; band < bands; band++) {
        const [top, bottom] = [band / bands, (band + 1) / bands];
        g.fillStyle(0xd8fff2, alpha * (1 - top) ** 1.4);
        g.fillPoints([at(0, 150, top), at(34, 94, top), at(34, 94, bottom), at(0, 150, bottom)], true);
      }
    }
    // Caustic glints below the surface.
    for (let i = 0; i < 22; i++) {
      const x = (i * 41 + Math.sin(t + i) * 14 + this.lake.width) % this.lake.width;
      g.lineStyle(1.5, 0xe8fffb, 0.12 + 0.1 * Math.sin(t * 2 + i * 1.3));
      g.lineBetween(x - 9, WATER_Y + 10 + (i % 4) * 9, x + 9, WATER_Y + 12 + (i % 4) * 9);
    }
    // Bubbles and specks.
    for (const b of this.bubbles) {
      b.y -= b.speed * seconds;
      if (b.y < WATER_Y + 6) {
        b.y = this.lake.height - 10;
        b.x = Math.random() * this.lake.width;
      }
      const x = b.x + Math.sin(t * 2 + b.speed) * 3;
      g.lineStyle(0.8, 0xdffaff, 0.5).strokeCircle(x, b.y, b.size);
      g.fillStyle(0xffffff, 0.55).fillCircle(x - b.size * 0.3, b.y - b.size * 0.3, b.size * 0.25);
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + t * (3 + (i % 5))) % this.lake.width;
      const y = WATER_Y + 20 + ((i * 53) % (this.lake.height - 150)) + Math.sin(t * 0.7 + i) * 6;
      g.fillStyle(0xd9fff6, 0.25).fillCircle(x, y, 1);
    }
    // Surface.
    const surface: Phaser.Math.Vector2[] = [];
    for (let x = -BLEED.x; x <= this.lake.width + BLEED.x; x += 10) surface.push(new Phaser.Math.Vector2(x, this.wave(x)));
    g.fillStyle(0x35c4b4, 1);
    g.fillPoints([...surface, new Phaser.Math.Vector2(this.lake.width + BLEED.x, WATER_Y + 8), new Phaser.Math.Vector2(-BLEED.x, WATER_Y + 8)], true);
    g.lineStyle(2.5, 0xf2ffff, 0.85).strokePoints(surface);
  }

  private drawFish(game: Game, seconds: number) {
    const alive = new Set<number>();
    const { line } = game;
    const show = (fish: Fish, x: number, y: number, hooked: boolean, side?: 1 | -1) => {
      alive.add(fish.id);
      if (fish.kind === 'pearl' || fish.kind === 'boot') return this.drawThing(fish, x, y, hooked);
      const heading = side ?? (fish.vx < 0 ? -1 : 1);
      let sprite = this.fish.get(fish.id);
      if (!sprite) this.fish.set(fish.id, (sprite = new FishSprite(this, speciesOf(fish)!, heading)));
      // A nearby hook makes a fish beat its tail harder. It does not change its path.
      const near = line.phase === 'casting' ? Math.max(0, 1 - Math.hypot(line.x - x, line.y - y) / 130) : 0;
      // Nose follows the climb or dive.
      const tilt = FISH[fish.kind].dip ? Math.cos(game.tick / 60 * 1.7 + fish.id * 2) * 0.28 : 0;
      sprite.update(seconds, x, y, heading, Math.abs(fish.vx), hooked, this.calm, near * 2, tilt);
    };
    for (const fish of game.fish) show(fish, fish.x, fish.y, false);
    // The hook is in the mouth, so the body hangs below it.
    const points = hookPoints(game);
    // Two catches hang side by side, each turned away from the other.
    line.caught.forEach((fish, i) => {
      if (fish) show(fish, points[i].x, points[i].y + FISH[fish.kind].radius, true, points.length > 1 ? (i ? 1 : -1) : undefined);
    });
    for (const [id, sprite] of this.fish) {
      if (!alive.has(id)) {
        sprite.destroy();
        this.fish.delete(id);
      }
    }
    for (const [id, image] of this.things) {
      if (!alive.has(id)) {
        image.destroy();
        this.things.delete(id);
      }
    }
  }

  private drawThing(fish: Fish, x: number, y: number, hooked: boolean) {
    let image = this.things.get(fish.id);
    if (!image) this.things.set(fish.id, (image = this.add.image(x, y, fish.kind).setScale(1 / RES).setDepth(2)));
    const sway = Math.sin(this.time_ * (hooked ? 7 : 1.4) + fish.id) * (hooked ? 0.3 : fish.kind === 'boot' ? 0.14 : 0);
    image.setPosition(x, y).setRotation(sway);
    // The pearl glints now and then.
    const glint = Math.max(0, Math.sin(this.time_ * 2.4 + fish.id)) ** 6;
    if (fish.kind === 'pearl' && glint > 0.05) {
      this.behind.lineStyle(2, 0xffffff, glint);
      this.behind.lineBetween(x - 20 * glint, y - 4, x + 20 * glint, y - 4).lineBetween(x, y - 4 - 20 * glint, x, y - 4 + 20 * glint);
      this.behind.fillStyle(0xfff6c8, glint * 0.3).fillCircle(x, y, 22);
    }
  }

  private drawRig(game: Game, seconds: number) {
    const { line } = game;
    const bob = Math.sin(this.time_ * 1.8) * (this.calm ? 0.6 : 2);
    const roll = Math.sin(this.time_ * 1.2) * (this.calm ? 0.008 : 0.03);
    const dip = this.dip.step(0, seconds);
    this.windUp = Math.max(0, this.windUp - seconds);
    this.boat.setPosition(this.origin.x - 6, WATER_Y + bob + dip * 0.5).setRotation(roll + dip * 0.004);
    // Squash on a heavy landing.
    this.boat.setScale((1 + dip * 0.006) / RES, (1 - dip * 0.006) / RES);
    const jump = this.cheer > 0 ? Math.abs(Math.sin(this.cheer * 12)) * 7 : 0;
    const seat = WATER_Y - 6 + bob + dip * 0.5 - jump;
    this.fisher.setPosition(this.origin.x - 28, seat).setRotation(roll);

    // The rod tip is the line's start in the rules; the bend only nudges what is drawn.
    const holding = line.caught.some(Boolean);
    const load = holding ? (line.caught.some((f) => f?.kind === 'large') ? 1 : 0.5) : 0;
    // A wind-up: the rod draws back before it whips forward.
    const draw = this.windUp / 0.16;
    const bend = this.bend.step(load, seconds);
    const tip: Point = { x: this.origin.x + bend * 3 - draw * 26, y: this.origin.y - 24 + bend * 8 - draw * 10 };
    const hand: Point = { x: this.origin.x - 16, y: seat - 14 };
    const g = this.rig.clear();
    const rod = lineCurve(hand, tip, -9 - bend * 3, 10).map((p) => new Phaser.Math.Vector2(p.x, p.y));
    g.lineStyle(3, 0x4a2a12).strokePoints(rod);
    g.lineStyle(5, 0xc77f16).lineBetween(this.origin.x - 27, seat - 20, hand.x, hand.y);
    g.fillStyle(0xe8b48c).fillCircle(hand.x, hand.y, 3.4);
    g.fillStyle(0x30363d).fillCircle(hand.x + 5, hand.y - 2, 3);

    const end: Point = line.phase === 'ready' ? { x: tip.x, y: WATER_Y - 6 + Math.sin(this.time_ * 3) * 1.5 } : { x: line.x, y: line.y };
    const sag = line.phase === 'casting' ? 14 : line.phase === 'returning' && !holding ? 5 : 0;
    const path = lineCurve(tip, end, sag, 16);
    // Carried by the current, a flying line bows the same way the hook went.
    if (line.phase === 'casting' && game.current) {
      const whole = drift(game, end.y);
      path.forEach((p, i) => (p.x += drift(game, p.y) - whole * (i / 16)));
    }
    g.lineStyle(1.4, 0xf5fbff, 0.95).strokePoints(path.map((p) => new Phaser.Math.Vector2(p.x, p.y)));
    const twin = line.caught.length === 2;
    if (!twin) {
      this.hooks[1].setVisible(false);
      this.hooks[0].setVisible(!line.caught[0]).setPosition(end.x, end.y).setRotation(0).setScale(1 / RES).setFlipX(false);
    } else this.spinner(g, game, end);

    const f = this.front.clear();
    if (line.phase === 'tangled') {
      // A spinning knot shows the wait.
      const spin = this.time_ * 9;
      for (let i = 0; i < 8; i++) {
        const a = spin + (i / 8) * Math.PI * 2;
        f.fillStyle(game.tangle > 72 || this.stunned > 0 ? 0xff9be6 : 0xff8a73, i / 8).fillCircle(this.origin.x + Math.cos(a) * 14, WATER_Y + 26 + Math.sin(a) * 14, 3);
      }
    }
    // Bubbles trail a flying hook.
    if (line.phase === 'casting' && line.y > WATER_Y && seconds && Math.random() < 0.6) {
      this.particles.push({ x: line.x, y: line.y, vx: (Math.random() - 0.5) * 20, vy: -20 - Math.random() * 30, age: 0, life: 0.5, size: 1 + Math.random() * 2, colour: 0xdffaff, gravity: -30 });
    }
    if (line.phase === 'ready' && game.status === 'playing') {
      const to = guideEnd(game.aim, this.origin);
      for (let i = 2; i <= 9; i++) {
        const k = (i + (this.time_ * 2) % 1) / 10;
        f.fillStyle(0xffffff, 0.95 - k * 0.7);
        f.fillCircle(this.origin.x + (to.x - this.origin.x) * k, this.origin.y + (to.y - this.origin.y) * k, 3.2 - k * 1.4);
      }
    }
  }

  /** T1: two hooks on arms from a swivel: circling on the way out, level on the way back and at rest. */
  private spinner(g: Phaser.GameObjects.Graphics, game: Game, end: Point) {
    const { line } = game;
    const out = line.phase === 'casting';
    const centre = line.phase === 'ready' || line.phase === 'tangled' ? { x: end.x, y: end.y + 6 } : end;
    const points = line.phase === 'ready' || line.phase === 'tangled'
      ? [{ x: centre.x - TWIN.apart, y: centre.y + 8 }, { x: centre.x + TWIN.apart, y: centre.y + 8 }]
      : hookPoints(game);
    this.hooks.forEach((hook, i) => {
      const tip = points[i];
      const angle = Math.atan2(tip.y - centre.y, tip.x - centre.x);
      // A short, faint trail shows which way they turn.
      if (out) {
        for (let k = 0; k < 4; k++) {
          g.lineStyle(2.5 - k * 0.5, 0xbff4ff, 0.35 - k * 0.08);
          g.beginPath();
          g.arc(centre.x, centre.y, TWIN.radius, angle - (k + 1) * 0.22, angle - k * 0.22);
          g.strokePath();
        }
      }
      g.lineStyle(3, 0x1b2228, 0.85).lineBetween(centre.x, centre.y, tip.x, tip.y);
      g.lineStyle(1.6, 0xdfe7ec, 1).lineBetween(centre.x, centre.y, tip.x, tip.y);
      hook
        .setVisible(!line.caught[i])
        .setPosition(tip.x, tip.y)
        .setRotation(out ? angle - Math.PI / 2 : 0)
        .setScale(1 / RES)
        .setFlipX(i === 1);
    });
    g.fillStyle(0x6b4a10).fillCircle(centre.x, centre.y, 4.5);
    g.fillStyle(0xffc94a).fillCircle(centre.x, centre.y, 3.2);
  }

  private drawParticles(seconds: number) {
    // Drawn on the front layer, which drawRig has just cleared.
    this.particles = this.particles.filter((p) => (p.age += seconds) < p.life);
    for (const p of this.particles) {
      const k = p.age / p.life;
      p.vy += p.gravity * seconds;
      p.x += p.vx * seconds;
      p.y += p.vy * seconds;
      if (p.ring) this.front.lineStyle(2.5, p.colour, 1 - k).strokeEllipse(p.x, p.y, p.size * 2 * k + 6, (p.size * 2 * k + 6) * (p.y <= WATER_Y ? 0.3 : 1));
      else this.front.fillStyle(p.colour, 1 - k).fillCircle(p.x, p.y, p.size);
    }
  }
}

export function startRenderer(stage: HTMLElement, session: Session, audio: Audio) {
  // One canvas pixel per screen pixel, up to twice the page's.
  const size = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    return { width: Math.round(stage.clientWidth * ratio), height: Math.round(stage.clientHeight * ratio) };
  };
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: stage,
    ...size(),
    banner: false,
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE },
    scene: new ExpeditionScene(session, stage, audio),
  });
  const observer = new ResizeObserver(() => {
    const { width, height } = size();
    if (width && height && game.isBooted) game.scale.resize(width, height);
  });
  observer.observe(stage);
  return () => {
    delete stage.dataset.ready;
    observer.disconnect();
    game.destroy(true);
  };
}
