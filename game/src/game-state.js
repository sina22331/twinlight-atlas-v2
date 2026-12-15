// Game state: modes, timers, hints, stars, ink, unlock progression, the
// ledger record, and endless re-inking. Pure logic — drawing lives in the
// UI modules, input in input.js, and main.js wires actions to both.

import { SCENES, sceneById, objectById } from './scenes-data.js';
import { rng } from './ui-kit.js';

export const MODES = {
  calm: { id: 'calm', name: 'Calm', blurb: 'No clock. Just the two maps and the lamplight.' },
  timed: { id: 'timed', name: 'Timed', blurb: 'Lantern oil burns down. Wrong marks cost 5 seconds.' },
  endless: { id: 'endless', name: 'Endless Atlas', blurb: 'Pages re-inked with fresh lies. Keep the streak alive.' },
};

const SAVE_KEY = 'twinlight-atlas-progress-v2';

export function freshProgress() {
  return {
    unlocked: 1,               // scenes are unlocked in atlas order
    stars: {},                 // sceneId -> best stars (1..3)
    ink: 0,                    // cartographer's ink, earned by finishing pages
    ledger: {},                // sceneId -> { labels: [...], mode, stars }
    endlessBest: 0,
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshProgress();
    const parsed = JSON.parse(raw);
    return { ...freshProgress(), ...parsed };
  } catch {
    return freshProgress();
  }
}

export function saveProgress(progress) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* private mode */ }
}

// Endless re-ink: keep some of the page's own lies, then invent fresh ones
// about other named objects — a part recoloured, a short move, a small
// thing gone — so no two endless visits to a page lie the same way.
export function reinkDiffs(scene, round) {
  const rand = rng(7919 * (round + 1) + scene.id.length * 131);
  const own = [...scene.diffs].sort(() => rand() - 0.5).slice(0, 5);
  const used = new Set(own.map((d) => d.obj));
  const candidates = scene.objects.filter((o) =>
    !o.copyOnly && !used.has(o.id) && o.s >= 26 && o.s <= 130 &&
    !['bunting', 'fence'].includes(o.kind));
  const fresh = [];
  const recolors = ['#57c4b8', '#e58bb1', '#ffd98a', '#b8d8e8', '#e4574d'];
  let guard = 0;
  while (fresh.length < 3 && guard++ < 60 && candidates.length) {
    const obj = candidates[Math.floor(rand() * candidates.length)];
    if (used.has(obj.id)) continue;
    used.add(obj.id);
    const roll = rand();
    if (roll < 0.45 && obj.pc) {
      fresh.push({
        id: `reink-${round}-${fresh.length}`, obj: obj.id, kind: 'recolor',
        label: `The ${obj.name} was re-inked in a new colour`,
        apply: { pc: recolors[Math.floor(rand() * recolors.length)] }, r: 38,
      });
    } else if (roll < 0.75) {
      fresh.push({
        id: `reink-${round}-${fresh.length}`, obj: obj.id, kind: 'moved',
        label: `The ${obj.name} shifted in the re-inking`,
        apply: { dx: rand() < 0.5 ? -24 : 24, dy: rand() < 0.5 ? -6 : 6 }, r: 38,
      });
    } else {
      fresh.push({
        id: `reink-${round}-${fresh.length}`, obj: obj.id, kind: 'missing',
        label: `The ${obj.name} vanished in the re-inking`,
        apply: { hide: true }, r: 36,
      });
    }
  }
  return [...own, ...fresh];
}

const ENDLESS_TINTS = ['#57c4b8', '#e58bb1', '#ffd98a', '#8cb4d9', '#7fc97f'];

export class Game {
  constructor(progress) {
    this.progress = progress;
    this.screen = 'atlas'; // 'atlas' | 'play' | 'ledger'
    this.mode = 'calm';
    this.selected = 0;     // atlas selection index
    this.scene = SCENES[0];
    this.diffs = this.scene.diffs;
    this.found = new Set();
    this.hints = 3;
    this.wrong = 0;
    this.elapsed = 0;
    this.timeLeft = 0;
    this.timeTotal = 0;
    this.paused = false;
    this.finished = false;
    this.failed = false;
    this.inspect = false;
    this.magnifier = false;
    this.streak = 0;
    this.endlessRound = 0;
    this.tint = null;
    this.lastResult = null;
    this.message = '';
    this.atlasMessage = '';   // locked-node feedback toast on the atlas
    this.atlasMessageAt = -99;
    this.lockedIndex = -1;
  }

  get total() { return this.diffs.length; }
  get foundCount() { return this.found.size; }
  get remaining() { return this.total - this.foundCount; }
  get sceneIndex() { return SCENES.indexOf(this.scene); }

  isUnlocked(index) { return index < this.progress.unlocked; }

  startScene(index, mode = this.mode) {
    this.mode = mode;
    this.scene = SCENES[index] || SCENES[0];
    this.selected = index;
    if (mode === 'endless') {
      this.diffs = reinkDiffs(this.scene, this.endlessRound);
      this.tint = ENDLESS_TINTS[this.endlessRound % ENDLESS_TINTS.length];
    } else {
      this.diffs = this.scene.diffs;
      this.tint = null;
    }
    this.found = new Set();
    this.hints = 3;
    this.wrong = 0;
    this.elapsed = 0;
    this.paused = false;
    this.finished = false;
    this.failed = false;
    this.inspect = false;
    this.timeTotal = mode === 'timed' ? 75 + this.total * 14 : 0;
    this.timeLeft = this.timeTotal;
    this.screen = 'play';
    this.message = mode === 'endless'
      ? `Re-ink #${this.endlessRound + 1} — streak ${this.streak}`
      : `${this.scene.title} — find ${this.total} differences`;
  }

  startEndless() {
    this.endlessRound = 0;
    this.streak = 0;
    const index = Math.floor(rng(Date.now() % 100000)() * Math.min(this.progress.unlocked, SCENES.length));
    this.startScene(index, 'endless');
  }

  nextEndless() {
    this.endlessRound += 1;
    const rand = rng(104729 * (this.endlessRound + 3));
    const index = Math.floor(rand() * Math.min(this.progress.unlocked, SCENES.length));
    this.startScene(index, 'endless');
  }

  // Position a difference is clicked at (panel space), whichever side.
  diffPos(diff) {
    const obj = objectById(this.scene, diff.obj);
    return obj ? { x: obj.x, y: obj.y } : { x: 250, y: 246 };
  }

  // Try to mark a point in panel space. Returns the diff found, 'already'
  // for a ringed lie, 'wrong', or null when not in a markable state.
  mark(x, y) {
    if (this.screen !== 'play' || this.paused || this.finished || this.failed) return null;
    let best = null;
    let bestDist = Infinity;
    for (const diff of this.diffs) {
      if (this.found.has(diff.id)) continue;
      const p = this.diffPos(diff);
      const dist = Math.hypot(x - p.x, y - p.y);
      if (dist <= diff.r && dist < bestDist) { best = diff; bestDist = dist; }
    }
    if (best) {
      this.found.add(best.id);
      if (this.foundCount % 3 === 0) this.hints += 1; // a hint for every three finds
      this.message = best.label;
      if (this.remaining === 0) this.finish();
      return best;
    }
    // Re-marking a ringed lie is a no-op, never a wrong mark: no penalty,
    // just a reminder that it is already on the inspection card.
    for (const diff of this.diffs) {
      if (!this.found.has(diff.id)) continue;
      const p = this.diffPos(diff);
      if (Math.hypot(x - p.x, y - p.y) <= diff.r) {
        this.message = 'Already ringed — that lie is on your card';
        return 'already';
      }
    }
    this.wrong += 1;
    if (this.mode === 'timed') {
      this.timeLeft = Math.max(0, this.timeLeft - 5);
      this.message = 'No difference there — 5 seconds of oil spilled';
      if (this.timeLeft <= 0) this.fail();
    } else {
      this.message = 'No difference there. The copy is patient.';
    }
    return 'wrong';
  }

  useHint() {
    if (this.hints <= 0 || this.finished || this.failed || this.paused) return null;
    const hiding = this.diffs.filter((d) => !this.found.has(d.id));
    if (!hiding.length) return null;
    this.hints -= 1;
    const diff = hiding[Math.floor(Math.random() * hiding.length)];
    this.message = 'Wren\u2019s lantern pulses over one hiding place';
    return diff;
  }

  tick(dt) {
    if (this.screen !== 'play' || this.paused || this.finished || this.failed) return;
    this.elapsed += dt;
    if (this.mode === 'timed') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.fail();
      }
    }
  }

  starsEarned() {
    if (this.mode === 'calm') {
      if (this.wrong <= 2) return 3;
      if (this.wrong <= 6) return 2;
      return 1;
    }
    const frac = this.timeTotal ? this.timeLeft / this.timeTotal : 0;
    if (frac > 0.45 && this.wrong <= 2) return 3;
    if (frac > 0.18) return 2;
    return 1;
  }

  finish() {
    this.finished = true;
    const stars = this.mode === 'endless' ? 3 : this.starsEarned();
    const ink = this.total * 2 + stars * 5 + (this.mode === 'endless' ? this.streak * 3 : 0);
    this.progress.ink += ink;
    if (this.mode === 'endless') {
      this.streak += 1;
      this.progress.endlessBest = Math.max(this.progress.endlessBest, this.streak);
    } else {
      const prev = this.progress.stars[this.scene.id] || 0;
      this.progress.stars[this.scene.id] = Math.max(prev, stars);
      this.progress.ledger[this.scene.id] = {
        labels: this.diffs.map((d) => d.label),
        mode: this.mode,
        stars: Math.max(prev, stars),
      };
      const next = this.sceneIndex + 2;
      if (next > this.progress.unlocked) {
        this.progress.unlocked = Math.min(SCENES.length, next);
      }
    }
    saveProgress(this.progress);
    this.lastResult = { stars, ink, scene: this.scene, mode: this.mode, streak: this.streak };
    this.message = 'Page stamped TRUE';
  }

  fail() {
    this.failed = true;
    if (this.mode === 'endless') this.streak = 0;
    this.message = 'The lantern oil ran out';
  }

  totalStars() {
    return Object.values(this.progress.stars).reduce((a, b) => a + b, 0);
  }

  stampedCount() {
    return Object.keys(this.progress.ledger).length;
  }
}

export { sceneById };
