// Boot and wiring: owns the canvas loop, routes actions from input to the
// game state, re-renders the twin panels when the page changes, and stages
// the four deterministic screenshots (?shot=cover|atlas|inspect|ledger).

import { SCENES } from './scenes-data.js';
import { Game, loadProgress, freshProgress } from './game-state.js';
import { renderPanel } from './scene-render.js';
import { drawAtlas } from './atlas.js';
import { drawLedger } from './ledger.js';
import { drawPlay, PANELS } from './ui-panels.js';
import { Effects } from './effects.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { quadrantName } from './ui-kit.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const staged = ['cover', 'atlas', 'inspect', 'ledger'].includes(shot);

const progress = staged ? freshProgress() : loadProgress();
const game = new Game(progress);
const effects = new Effects();
const audio = new AudioEngine();

let zones = [];
let panelCanvases = null;
let panelKey = '';
let magnifierToggled = false;
let clock = 0; // seconds; frozen while staging screenshots

function refreshPanels() {
  const key = `${game.scene.id}|${game.diffs.map((d) => d.id).join(',')}|${game.tint || ''}`;
  if (key === panelKey && panelCanvases) return;
  panelKey = key;
  panelCanvases = [
    renderPanel(game.scene, game.diffs, 'original', game.tint),
    renderPanel(game.scene, game.diffs, 'copy', game.tint),
  ];
}

function announce() {
  if (statusEl) statusEl.textContent = game.message || '';
}

function startSelected() {
  if (game.mode !== 'endless' && !game.isUnlocked(game.selected)) {
    game.atlasMessage = 'Locked — finish the page before this one first';
    game.atlasMessageAt = clock;
    game.lockedIndex = game.selected;
    return;
  }
  effects.clear();
  magnifierToggled = false;
  game.magnifier = false;
  if (game.mode === 'endless') game.startEndless();
  else game.startScene(game.selected, game.mode);
  refreshPanels();
  announce();
}

function restartPage() {
  effects.clear();
  const index = game.sceneIndex;
  const mode = game.mode;
  game.startScene(index, mode);
  refreshPanels();
  announce();
}

function doMark(panel, px, py) {
  if (game.screen !== 'play') return;
  const result = game.mark(px, py);
  if (!result) return;
  if (result === 'already') {
    // No wrong-mark X, no thud, no oil spilled — just the reminder.
  } else if (result === 'wrong') {
    effects.wrong(px, py, panel, clock);
    audio.thud();
  } else {
    const p = game.diffPos(result);
    const screenPanel = PANELS[panel];
    effects.found(p.x, p.y, clock, screenPanel.x + p.x, screenPanel.y + p.y);
    audio.chime();
    if (game.finished) {
      effects.stamp(clock);
      audio.stamp();
    }
  }
  announce();
}

function doHint() {
  if (game.screen !== 'play') return;
  const diff = game.useHint();
  if (!diff) {
    if (game.hints <= 0) game.message = 'No hints left — ring three more to earn one';
    announce();
    return;
  }
  const p = game.diffPos(diff);
  effects.hint(p.x, p.y, quadrantName(p.x, p.y, 500, 492), clock);
  audio.hintBell();
  announce();
}

function onAction(id) {
  if (id.startsWith('mode-')) {
    game.mode = id.slice(5);
    return;
  }
  if (id.startsWith('locked-')) {
    game.atlasMessage = 'Locked — finish the page before this one first';
    game.atlasMessageAt = clock;
    game.lockedIndex = Number(id.slice(7));
    return;
  }
  if (id.startsWith('node-')) {
    const index = Number(id.slice(5));
    if (game.selected === index && game.screen === 'atlas') startSelected();
    else game.selected = index;
    return;
  }
  if (id.startsWith('ledger-')) {
    game.selected = Number(id.slice(7));
    return;
  }
  switch (id) {
    case 'start':
    case 'confirm':
      if (game.screen === 'atlas') startSelected();
      break;
    case 'ledger':
      game.screen = 'ledger';
      break;
    case 'back-atlas':
    case 'atlas':
      game.screen = 'atlas';
      game.paused = false;
      break;
    case 'escape':
      if (game.screen === 'play' && game.paused) game.paused = false;
      else game.screen = 'atlas';
      break;
    case 'hint':
      doHint();
      break;
    case 'magnifier':
      magnifierToggled = !magnifierToggled;
      break;
    case 'inspect':
      game.inspect = !game.inspect;
      break;
    case 'pause':
      if (game.screen === 'play' && !game.finished && !game.failed) {
        game.paused = !game.paused;
      }
      break;
    case 'restart':
    case 'replay':
      if (game.screen === 'play') restartPage();
      break;
    case 'next':
      effects.clear();
      if (game.mode === 'endless') {
        game.nextEndless();
      } else {
        game.startScene(Math.min(11, game.sceneIndex + 1), game.mode);
      }
      refreshPanels();
      announce();
      break;
    case 'sound':
      audio.ensure();
      audio.toggle();
      break;
    default:
      break;
  }
}

const input = new Input(canvas, {
  zones: () => zones,
  onAction,
  onMark: doMark,
  onInteract: () => audio.ensure(),
});

// ---- Screenshot staging -------------------------------------------------
// Deterministic mid-game states, frozen clock, so the four shots always
// show the same honest moment of play.
function stageProgress(stamped, unlocked) {
  progress.unlocked = unlocked;
  progress.ink = 486;
  const starPattern = [3, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2, 0];
  SCENES.forEach((scene, i) => {
    if (i < stamped) {
      progress.stars[scene.id] = starPattern[i];
      progress.ledger[scene.id] = {
        labels: scene.diffs.map((d) => d.label),
        mode: i % 2 ? 'timed' : 'calm',
        stars: starPattern[i],
      };
    }
  });
  progress.endlessBest = 6;
}

// One shared story across all four shots: eleven pages stamped TRUE
// (28 stars, ink 486), page 12 unlocked and in progress on the cover.
function stageShot() {
  clock = 40;
  if (shot === 'cover') {
    stageProgress(11, 12);
    game.startScene(11, 'timed');
    // Five found, seven still hiding — the rest are the quiet ones.
    ['d1', 'd3', 'd4', 'd5', 'd7'].forEach((id) => game.found.add(id));
    game.hints = 2;
    game.wrong = 1;
    game.timeLeft = game.timeTotal * 0.62;
    game.message = 'The fair cat crept sideways';
    const cat = game.diffPos(game.diffs.find((d) => d.id === 'd7'));
    effects.found(cat.x, cat.y, clock - 0.12, PANELS[1].x + cat.x, PANELS[1].y + cat.y);
    input.mouse.panel = 1;
    input.mouse.px = cat.x;
    input.mouse.py = cat.y;
  } else if (shot === 'atlas') {
    stageProgress(11, 12);
    game.screen = 'atlas';
    game.mode = 'timed';
    game.selected = 11;
  } else if (shot === 'inspect') {
    // A Calm replay of a stamped page, so the scene differs from the
    // cover while the progress story stays the same.
    stageProgress(11, 12);
    game.startScene(8, 'calm');
    ['d2', 'd4', 'd5', 'd6'].forEach((id) => game.found.add(id));
    game.inspect = true;
    game.hints = 2;
    game.wrong = 1;
    game.message = 'Calm replay of a stamped page — magnifier on a star that should not be there';
    magnifierToggled = true;
    // Lens centred on a small detail: the copy-only constellation star.
    input.mouse.panel = 0;
    input.mouse.px = 318;
    input.mouse.py = 140;
  } else if (shot === 'ledger') {
    stageProgress(11, 12);
    game.screen = 'ledger';
    game.selected = 10;
  }
  refreshPanels();
  announce();
}

if (staged) stageShot();
else {
  game.screen = 'atlas';
  refreshPanels();
}

// ---- Main loop ----------------------------------------------------------
let lastTime = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  if (!staged) {
    clock += dt;
    game.tick(dt);
    if (game.failed && effects.stampAt === null && game.mode === 'timed') {
      // Oil ran out mid-frame; nothing to stamp, just announce once.
      announce();
    }
  }
  game.magnifier = magnifierToggled || input.shiftHeld;
  zones = [];
  if (game.screen === 'atlas') {
    drawAtlas(ctx, game, zones, clock);
  } else if (game.screen === 'ledger') {
    drawLedger(ctx, game, zones, clock);
  } else {
    refreshPanels();
    drawPlay(ctx, game, zones, clock, {
      canvases: panelCanvases,
      mouse: input.mouse,
      cursor: input.cursor,
      effects,
    });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for automated playtests: real state, real mark path.
window.__game = {
  game,
  effects,
  markAt: (panel, x, y) => doMark(panel, x, y),
  action: (id) => onAction(id),
  diffScreenPos: (diffId, panel = 0) => {
    const diff = game.diffs.find((d) => d.id === diffId);
    if (!diff) return null;
    const p = game.diffPos(diff);
    return { x: PANELS[panel].x + p.x, y: PANELS[panel].y + p.y, px: p.x, py: p.y };
  },
  snapshot: () => ({
    screen: game.screen,
    mode: game.mode,
    scene: game.scene.id,
    found: game.foundCount,
    total: game.total,
    remaining: game.remaining,
    hints: game.hints,
    wrong: game.wrong,
    paused: game.paused,
    finished: game.finished,
    failed: game.failed,
    inspect: game.inspect,
    magnifier: game.magnifier,
    unlocked: progress.unlocked,
    message: game.message,
  }),
};
