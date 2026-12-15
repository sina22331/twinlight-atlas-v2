// The inspection ledger: a calendar of the twelve nights, every TRUE stamp
// earned so far, and the recorded name of every lie caught on the selected
// page. Clicking a calendar cell reads that page's record.

import { SCENES, TOTAL_DIFFS } from './scenes-data.js';
import { drawGlyph, drawWren } from './scene-render.js';
import { INK, W, H, text, button, parchmentCard, starsRow, SANS, rng, roundRect } from './ui-kit.js';

const NIGHT_EVENTS = [
  'Harbour bell', 'Market day', 'Owl weather', 'First snow',
  'Clock festival', 'Balloon wind', 'Mushroom rain', 'Pier lights',
  'Meteor shower', 'Gift market', 'Moonflowers', 'Midnight fair',
];

export function drawLedger(ctx, game, zones, now) {
  const g = ctx.createRadialGradient(640, 360, 120, 640, 400, 900);
  g.addColorStop(0, '#232a52');
  g.addColorStop(1, '#0b0f26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rand = rng(777);
  for (let i = 0; i < 110; i++) {
    ctx.globalAlpha = 0.2 + rand() * 0.6;
    ctx.fillStyle = '#ffeec2';
    ctx.beginPath();
    ctx.arc(rand() * W, rand() * H, 1.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  parchmentCard(ctx, 56, 44, 1168, 712, 18);
  text(ctx, 'INSPECTION LEDGER', 92, 102, 34, '#33270d', { weight: 'bold', spacing: 2 });
  text(ctx, 'Twelve nights, twelve pages. A page is stamped TRUE when every lie on it has been caught.',
    94, 130, 16, '#6e5636', { font: SANS });
  button(ctx, zones, 'back-atlas', 1010, 66, 178, 44, 'Back to Atlas', { size: 16 });

  // Calendar of the twelve nights: 6 across, 2 down.
  const calX = 92; const calY = 166;
  const cellW = 132; const cellH = 118; const gap = 10;
  text(ctx, 'CALENDAR OF THE TWELVE NIGHTS', calX, calY - 8, 14, '#8a6a34',
    { weight: 'bold', font: SANS, spacing: 1.6 });
  SCENES.forEach((scene, i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = calX + col * (cellW + gap);
    const y = calY + row * (cellH + gap);
    const entry = game.progress.ledger[scene.id];
    const selected = game.selected === i;
    ctx.save();
    roundRect(ctx, x, y, cellW, cellH, 10);
    ctx.fillStyle = entry ? '#fbf3da' : 'rgba(201,168,106,.16)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#9a7434' : 'rgba(154,116,52,.55)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.restore();
    text(ctx, `NIGHT ${i + 1}`, x + 10, y + 20, 12, '#8a6a34',
      { weight: 'bold', font: SANS, spacing: 1 });
    drawGlyph(ctx, scene.glyph, x + 28, y + 52, 18, entry ? '#6e5636' : 'rgba(110,86,54,.45)');
    const shortName = scene.title.split(' ')[0];
    text(ctx, shortName, x + 52, y + 48, shortName.length > 9 ? 12.5 : 14.5,
      '#33270d', { weight: 'bold' });
    text(ctx, NIGHT_EVENTS[i], x + 52, y + 68, 10.5, '#8a6a34', { font: SANS });
    if (entry) {
      starsRow(ctx, x + 34, y + 94, 7.5, entry.stars);
      // The TRUE stamp, slightly askew as stamps are.
      ctx.save();
      ctx.translate(x + cellW - 36, y + cellH - 24);
      ctx.rotate(-0.16);
      ctx.strokeStyle = INK.red;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.roundRect(-30, -13, 60, 26, 5); ctx.stroke();
      text(ctx, 'TRUE', 0, 1, 15, INK.red,
        { align: 'center', baseline: 'middle', weight: 'bold', font: SANS, spacing: 2 });
      ctx.restore();
    } else {
      text(ctx, game.isUnlocked(i) ? 'not yet stamped' : 'locked',
        x + 10, y + cellH - 14, 12, '#a98d5a', { font: SANS });
    }
    zones.push({ id: `ledger-${i}`, x, y, w: cellW, h: cellH });
  });

  // Recorded lies for the selected page.
  const scene = SCENES[game.selected];
  const entry = game.progress.ledger[scene.id];
  const listY = calY + 2 * (cellH + gap) + 26;
  text(ctx, `RECORDED LIES — ${scene.title.toUpperCase()}`,
    calX, listY, 14, '#8a6a34', { weight: 'bold', font: SANS, spacing: 1.4 });
  if (entry) {
    const labels = entry.labels;
    const perCol = Math.ceil(labels.length / 2);
    labels.forEach((label, i) => {
      const col = Math.floor(i / perCol);
      const row = i % perCol;
      const x = calX + col * 430;
      const y = listY + 30 + row * 27;
      text(ctx, `${i + 1}.`, x, y, 14.5, '#9a7434', { weight: 'bold', font: SANS });
      text(ctx, label, x + 30, y, 14.5, '#4a3a1e', { font: SANS });
    });
    text(ctx, `Caught in ${entry.mode} mode · ${labels.length} of ${scene.diffs.length} differences recorded`,
      calX, listY + 30 + perCol * 27 + 8, 13.5, '#8a6a34', { font: SANS });
  } else {
    text(ctx, 'No lies recorded on this page yet. Open it from the atlas and catch them all.',
      calX, listY + 32, 15.5, '#6e5636', { font: SANS });
  }

  // Next-night strip, so the foot of the page carries the story forward
  // instead of trailing off into blank parchment.
  const nextIdx = SCENES.findIndex((s) => !game.progress.ledger[s.id]);
  ctx.save();
  ctx.strokeStyle = 'rgba(154,116,52,.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(calX, 676); ctx.lineTo(924, 676); ctx.stroke();
  ctx.restore();
  if (nextIdx >= 0) {
    const next = SCENES[nextIdx];
    drawGlyph(ctx, next.glyph, calX + 18, 708, 17, '#8a6a34');
    text(ctx, `NEXT NIGHT ${nextIdx + 1} · ${next.title.toUpperCase()}`,
      calX + 48, 702, 15, '#33270d', { weight: 'bold', font: SANS, spacing: 1 });
    text(ctx, game.isUnlocked(nextIdx)
      ? `${next.diffs.length} differences still hiding — open it from the atlas`
      : 'Locked — finish the page before this one first',
    calX + 48, 726, 13.5, '#6e5636', { font: SANS });
  } else {
    text(ctx, 'Every page stamped TRUE — the atlas agrees with itself.',
      calX, 710, 15.5, '#33270d', { weight: 'bold', font: SANS });
  }

  // Right-hand summary column with Wren.
  const sx = 978;
  ctx.save();
  ctx.strokeStyle = 'rgba(154,116,52,.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(sx - 24, 152); ctx.lineTo(sx - 24, 712); ctx.stroke();
  ctx.restore();
  drawWren(ctx, sx + 92, 252, 150);
  text(ctx, 'Wren, cartographer', sx + 92, 352, 16, '#6e5636',
    { align: 'center', font: SANS });
  const rows = [
    ['Pages stamped', `${game.stampedCount()} / 12`],
    ['Stars earned', `${game.totalStars()} / 36`],
    ['Ink collected', String(game.progress.ink)],
    ['Differences in atlas', String(TOTAL_DIFFS)],
    ['Best endless streak', String(game.progress.endlessBest)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 396 + i * 42;
    text(ctx, label, sx, y, 14.5, '#6e5636', { font: SANS });
    text(ctx, value, sx + 196, y, 17, '#33270d',
      { align: 'right', weight: 'bold', font: SANS });
    ctx.save();
    ctx.strokeStyle = 'rgba(154,116,52,.35)';
    ctx.beginPath(); ctx.moveTo(sx, y + 12); ctx.lineTo(sx + 196, y + 12); ctx.stroke();
    ctx.restore();
  });
  text(ctx, 'Stamp all twelve pages', sx + 98, 640, 15, '#8a6a34',
    { align: 'center', font: SANS });
  text(ctx, 'to finish the atlas.', sx + 98, 662, 15, '#8a6a34',
    { align: 'center', font: SANS });
}
