// The play screen: twin panels with brass frames, the counter, lantern-oil
// timer, Wren in her sidebar with the inspection card beneath her (it never
// covers the pictures), control buttons, and the pause / finish overlays.

import { CHAPTERS, TOTAL_DIFFS } from './scenes-data.js';
import { PANEL_W, PANEL_H, drawWren } from './scene-render.js';
import { MODES } from './game-state.js';
import {
  INK, W, H, text, button, deskCard, parchmentCard, starsRow,
  SANS, fmtClock, roundRect, wrapText, clamp,
} from './ui-kit.js';

export const PANELS = [
  { x: 24, y: 124, label: 'THE ORIGINAL' },
  { x: 540, y: 124, label: 'THE COPY' },
];
const SIDE_X = 1056;
const SIDE_W = 200;

const KIND_NAMES = {
  missing: 'MISSING', recolor: 'RECOLOURED', moved: 'MOVED', scale: 'RESIZED',
  text: 'RE-LETTERED', extra: 'APPEARED', lit: 'DARKENED', flip: 'TURNED',
};

function header(ctx, game) {
  text(ctx, 'TWINLIGHT ATLAS', 24, 38, 15, INK.brass,
    { weight: 'bold', font: SANS, spacing: 2.4 });
  text(ctx, game.scene.title, 24, 76, 32, INK.text, { weight: 'bold' });
  text(ctx, `${CHAPTERS[game.scene.chapter]} · Page ${game.sceneIndex + 1} of 12`,
    24, 102, 14.5, INK.muted, { font: SANS });

  // The counter, dead centre and impossible to miss.
  deskCard(ctx, 432, 18, 416, 88, 14);
  text(ctx, `${game.foundCount} of ${game.total} found — ${game.remaining} remain`,
    640, 58, 27, INK.text, { align: 'center', weight: 'bold' });
  // Progress pips, one per difference.
  const pipGap = Math.min(30, 360 / Math.max(1, game.total));
  const startX = 640 - ((game.total - 1) * pipGap) / 2;
  for (let i = 0; i < game.total; i++) {
    const x = startX + i * pipGap;
    ctx.beginPath(); ctx.arc(x, 84, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < game.foundCount ? INK.brassBright : 'rgba(139,144,189,.35)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(216,178,106,.7)'; ctx.lineWidth = 1.2; ctx.stroke();
  }

  // Mode card: lantern oil in Timed, calm reassurance otherwise.
  deskCard(ctx, 872, 18, 384, 88, 14);
  if (game.mode === 'timed') {
    const frac = game.timeTotal ? clamp(game.timeLeft / game.timeTotal, 0, 1) : 0;
    text(ctx, 'LANTERN OIL', 896, 44, 13, INK.brass,
      { weight: 'bold', font: SANS, spacing: 1.8 });
    text(ctx, fmtClock(game.timeLeft), 1232, 48, 26,
      frac < 0.22 ? INK.red : INK.text,
      { align: 'right', weight: 'bold', font: SANS });
    roundRect(ctx, 896, 60, 336, 16, 8);
    ctx.fillStyle = 'rgba(139,144,189,.3)'; ctx.fill();
    if (frac > 0) {
      const g = ctx.createLinearGradient(896, 0, 1232, 0);
      g.addColorStop(0, frac < 0.22 ? '#e4574d' : '#e0a83c');
      g.addColorStop(1, '#f0cd8a');
      roundRect(ctx, 896, 60, Math.max(16, 336 * frac), 16, 8);
      ctx.fillStyle = g; ctx.fill();
    }
    text(ctx, 'Wrong marks spill 5 seconds', 896, 96, 13, INK.muted, { font: SANS });
  } else if (game.mode === 'endless') {
    text(ctx, 'ENDLESS ATLAS', 896, 46, 14, INK.brass,
      { weight: 'bold', font: SANS, spacing: 1.8 });
    text(ctx, `Streak ${game.streak} · Re-ink #${game.endlessRound + 1}`,
      896, 78, 20, INK.text, { weight: 'bold', font: SANS });
    text(ctx, 'Finish the page to keep the streak', 896, 100, 13, INK.muted, { font: SANS });
  } else {
    text(ctx, 'CALM MODE', 896, 46, 14, INK.brass,
      { weight: 'bold', font: SANS, spacing: 1.8 });
    text(ctx, 'No clock — take your time', 896, 78, 20, INK.text,
      { weight: 'bold', font: SANS });
    text(ctx, `Hints ${game.hints} · Wrong marks ${game.wrong}`, 896, 100, 13,
      INK.muted, { font: SANS });
  }
}

function panelFrame(ctx, panel, canvas) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
  roundRect(ctx, panel.x - 5, panel.y - 5, PANEL_W + 10, PANEL_H + 10, 12);
  ctx.fillStyle = '#2c3468'; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = INK.brass; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.save();
  roundRect(ctx, panel.x, panel.y, PANEL_W, PANEL_H, 8);
  ctx.clip();
  ctx.drawImage(canvas, panel.x, panel.y, PANEL_W, PANEL_H);
  ctx.restore();
  // Label chip inside the top-left corner of each picture.
  ctx.save();
  ctx.font = `bold 12px ${SANS}`;
  const w = ctx.measureText(panel.label).width + 24;
  roundRect(ctx, panel.x + 12, panel.y + 12, w, 26, 13);
  ctx.fillStyle = 'rgba(16,13,40,.82)'; ctx.fill();
  ctx.strokeStyle = 'rgba(216,178,106,.75)'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.restore();
  text(ctx, panel.label, panel.x + 12 + w / 2, panel.y + 26, 12, INK.brassBright,
    { align: 'center', baseline: 'middle', weight: 'bold', font: SANS, spacing: 1.2 });
}

function magnifierLens(ctx, panel, canvas, mx, my) {
  const r = 54;
  const cx = panel.x + mx;
  const cy = panel.y + my;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  // Panel canvases are supersampled 2x; zooming 2x means showing an
  // 88px-wide slice of panel space across the 176px lens.
  const src = r; // in supersampled pixels: 88 panel px * 2 / zoom 2
  ctx.drawImage(canvas,
    mx * 2 - src, my * 2 - src, src * 2, src * 2,
    cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = INK.brassBright; ctx.lineWidth = 5; ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(60,40,8,.7)'; ctx.lineWidth = 2; ctx.stroke();
  // Handle.
  ctx.strokeStyle = '#7a5630'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.68, cy + r * 0.68);
  ctx.lineTo(cx + r * 1.08, cy + r * 1.08);
  ctx.stroke();
  ctx.strokeStyle = INK.brass; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.68, cy + r * 0.68);
  ctx.lineTo(cx + r * 1.08, cy + r * 1.08);
  ctx.stroke();
  ctx.restore();
}

function sidebar(ctx, game, now) {
  // Wren's card.
  deskCard(ctx, SIDE_X, 124, SIDE_W, 196, 14);
  const bob = Math.sin(now * 1.6) * 2.5;
  drawWren(ctx, SIDE_X + SIDE_W / 2, 214 + bob, 138);
  text(ctx, 'WREN', SIDE_X + SIDE_W / 2, 302, 14, INK.brassBright,
    { align: 'center', weight: 'bold', font: SANS, spacing: 3 });

  // Inspection card: names every difference found, counts the rest.
  const cardY = 334;
  const cardH = 282;
  parchmentCard(ctx, SIDE_X, cardY, SIDE_W, cardH, 12);
  if (game.inspect) {
    ctx.save();
    roundRect(ctx, SIDE_X - 3, cardY - 3, SIDE_W + 6, cardH + 6, 14);
    ctx.strokeStyle = INK.brassBright; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  text(ctx, 'INSPECTION CARD', SIDE_X + SIDE_W / 2, cardY + 28, 13.5, '#8a6a34',
    { align: 'center', weight: 'bold', font: SANS, spacing: 1.4 });
  text(ctx, `${game.foundCount} found · ${game.remaining} still hiding`,
    SIDE_X + SIDE_W / 2, cardY + 50, 13, '#6e5636',
    { align: 'center', font: SANS });
  ctx.save();
  ctx.strokeStyle = 'rgba(154,116,52,.55)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(SIDE_X + 16, cardY + 62);
  ctx.lineTo(SIDE_X + SIDE_W - 16, cardY + 62);
  ctx.stroke();
  ctx.restore();

  const foundDiffs = game.diffs.filter((d) => game.found.has(d.id));
  if (!foundDiffs.length) {
    wrapText(ctx, 'Nothing ringed yet. Click either map where the two pictures disagree.',
      SIDE_X + 18, cardY + 92, SIDE_W - 36, 13.5, '#6e5636', 19, { font: SANS });
  } else if (foundDiffs.length <= 5) {
    // Roomy entries: kind label spaced above the recorded name of the lie,
    // on a fixed rhythm so five entries fit the card without clipping.
    let y = cardY + 80;
    foundDiffs.forEach((diff, i) => {
      text(ctx, `${i + 1} · ${KIND_NAMES[diff.kind] || diff.kind}`,
        SIDE_X + 18, y, 10.5, '#9a7434', { weight: 'bold', font: SANS, spacing: 1 });
      wrapText(ctx, diff.label, SIDE_X + 18, y + 14, SIDE_W - 36, 12, '#4a3a1e', 14,
        { font: SANS });
      y += 39;
    });
  } else {
    // Compact entries so all twelve can be listed without clipping:
    // short labels measured to fit the card, tighter rhythm past ten.
    const step = foundDiffs.length > 10 ? 17 : 19;
    let y = cardY + (foundDiffs.length > 10 ? 80 : 84);
    foundDiffs.forEach((diff, i) => {
      text(ctx, `${i + 1}.`, SIDE_X + 16, y, 11.5, '#9a7434',
        { weight: 'bold', font: SANS });
      let label = diff.label.length > 26 ? `${diff.label.slice(0, 25)}…` : diff.label;
      ctx.save();
      ctx.font = `11.5px ${SANS}`;
      while (label.length > 8 && ctx.measureText(label).width > SIDE_W - 50) {
        label = `${label.slice(0, -2)}…`;
      }
      ctx.restore();
      text(ctx, label, SIDE_X + 38, y, 11.5, '#4a3a1e', { font: SANS });
      y += step;
    });
  }
}

function footer(ctx, game, zones) {
  const y = 640;
  button(ctx, zones, 'hint', 24, y, 150, 46, `Hint (H) · ${game.hints}`,
    { size: 15, disabled: game.hints <= 0 });
  button(ctx, zones, 'magnifier', 188, y, 196, 46, 'Magnifier (M)',
    { size: 15, active: game.magnifier });
  button(ctx, zones, 'inspect', 398, y, 170, 46, 'Inspect (I)',
    { size: 15, active: game.inspect });
  button(ctx, zones, 'pause', 582, y, 140, 46, game.paused ? 'Resume (P)' : 'Pause (P)', { size: 15 });
  button(ctx, zones, 'restart', 736, y, 150, 46, 'Restart (R)', { size: 15 });
  button(ctx, zones, 'atlas', 900, y, 140, 46, 'Atlas (Esc)', { size: 15 });
  button(ctx, zones, 'sound', 1054, y, 202, 46, 'Sound On/Off', { size: 15 });

  // Wren's latest word, then the quantified depth strip.
  if (game.message) {
    text(ctx, game.message, 24, 726, 17, INK.brassBright, { font: SANS });
  }
  text(ctx, `12 SCENES · ${TOTAL_DIFFS} DIFFERENCES · 4 CHAPTERS · 3 MODES — ${MODES[game.mode].name} · Ink ${game.progress.ink} · ★ ${game.totalStars()}/36`,
    24, 766, 15, INK.muted, { weight: 'bold', font: SANS, spacing: 0.8 });
  text(ctx, 'Arrows + Enter mark · Tab swaps map · Shift magnifies',
    1256, 766, 13.5, INK.faint, { align: 'right', font: SANS });
}

function overlayCard(ctx, game, zones) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,6,28,.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  const cx = 640; const cy = 400;
  parchmentCard(ctx, cx - 300, cy - 190, 600, 380, 18);
  drawWren(ctx, cx - 208, cy - 52, 150);

  if (game.paused) {
    text(ctx, 'Paused', cx + 40, cy - 96, 40, '#33270d',
      { align: 'center', weight: 'bold' });
    text(ctx, 'The lantern waits. The copy is not going anywhere.',
      cx + 40, cy - 58, 16, '#6e5636', { align: 'center', font: SANS });
    button(ctx, zones, 'pause', cx - 60, cy - 16, 220, 50, 'Resume (P)', { active: true, size: 17 });
    button(ctx, zones, 'atlas', cx - 60, cy + 52, 220, 50, 'Back to Atlas', { size: 16 });
    return;
  }

  if (game.failed) {
    text(ctx, 'The oil ran out', cx + 40, cy - 96, 38, '#33270d',
      { align: 'center', weight: 'bold' });
    wrapText(ctx, `You ringed ${game.foundCount} of ${game.total} differences on ${game.scene.title}. ` +
      'Wren refills the lantern — try the page again, or wander it in Calm mode.',
      cx - 96, cy - 52, 330, 16, '#6e5636', 23, { font: SANS });
    button(ctx, zones, 'restart', cx - 60, cy + 44, 220, 50, 'Try Again', { active: true, size: 17 });
    button(ctx, zones, 'atlas', cx - 60, cy + 110, 220, 50, 'Back to Atlas', { size: 16 });
    return;
  }

  // Finished.
  const result = game.lastResult || { stars: 3, ink: 0 };
  text(ctx, 'Page stamped TRUE', cx + 40, cy - 104, 38, '#33270d',
    { align: 'center', weight: 'bold' });
  starsRow(ctx, cx + 40, cy - 62, 17, result.stars);
  const lines = game.mode === 'endless'
    ? [`Streak ${game.streak} — the atlas re-inks another page.`,
       `+${result.ink} ink · ${game.total} lies caught`]
    : [`${game.scene.title} agrees with itself again.`,
       `+${result.ink} ink · ${game.total} lies caught · ${game.wrong} wrong marks`];
  lines.forEach((line, i) => {
    text(ctx, line, cx + 40, cy - 22 + i * 26, 16, '#6e5636',
      { align: 'center', font: SANS });
  });
  if (game.mode === 'endless') {
    button(ctx, zones, 'next', cx - 170, cy + 52, 220, 50, 'Next Re-inked Page', { active: true, size: 16 });
  } else if (game.sceneIndex < 11) {
    button(ctx, zones, 'next', cx - 170, cy + 52, 220, 50, 'Next Page', { active: true, size: 17 });
  } else {
    button(ctx, zones, 'ledger', cx - 170, cy + 52, 220, 50, 'See the Ledger', { active: true, size: 16 });
  }
  button(ctx, zones, 'replay', cx + 70, cy + 52, 180, 50, 'Replay Page', { size: 16 });
  button(ctx, zones, 'atlas', cx - 110, cy + 118, 200, 46, 'Atlas', { size: 15 });
  button(ctx, zones, 'ledger', cx + 110, cy + 118, 200, 46, 'Ledger', { size: 15 });
}

export function drawPlay(ctx, game, zones, now, view) {
  const g = ctx.createRadialGradient(640, 360, 140, 640, 400, 920);
  g.addColorStop(0, '#232a52');
  g.addColorStop(1, '#0b0f26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  header(ctx, game);
  PANELS.forEach((panel, i) => panelFrame(ctx, panel, view.canvases[i]));

  const foundDiffs = game.diffs.filter((d) => game.found.has(d.id));
  PANELS.forEach((panel) => {
    view.effects.drawRings(ctx, panel.x, panel.y, foundDiffs, (d) => game.diffPos(d), now);
  });
  view.effects.drawHint(ctx, PANELS, PANEL_W, PANEL_H, now);
  view.effects.drawWrong(ctx, PANELS, now);

  // Twin magnifier: both lenses track the same point on each map.
  if (game.magnifier && view.mouse.panel !== null && !game.paused) {
    PANELS.forEach((panel, i) => {
      magnifierLens(ctx, panel, view.canvases[i], view.mouse.px, view.mouse.py);
    });
  }

  // Keyboard cursor.
  if (view.cursor.visible && !game.paused && !game.finished) {
    const panel = PANELS[view.cursor.panel];
    const x = panel.x + view.cursor.x;
    const y = panel.y + view.cursor.y;
    ctx.save();
    ctx.strokeStyle = INK.brassBright;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 26, y); ctx.lineTo(x - 9, y);
    ctx.moveTo(x + 9, y); ctx.lineTo(x + 26, y);
    ctx.moveTo(x, y - 26); ctx.lineTo(x, y - 9);
    ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 26);
    ctx.stroke();
    ctx.restore();
  }

  sidebar(ctx, game, now);
  footer(ctx, game, zones);
  view.effects.drawSparksAndFloats(ctx, now);
  if (game.finished) view.effects.drawStamp(ctx, 532, 370, now);
  if (game.paused || game.finished || game.failed) overlayCard(ctx, game, zones);
}
