// The atlas map screen: twelve pages on a winding night road, grouped in
// four chapters, each node with its own glyph, name, difference count and
// stars — spaced so no label is ever overlapped by the next node.

import { SCENES, CHAPTERS, TOTAL_DIFFS } from './scenes-data.js';
import { drawGlyph, drawWren } from './scene-render.js';
import { MODES } from './game-state.js';
import { INK, W, H, text, button, deskCard, starsRow, SANS, rng, roundRect } from './ui-kit.js';

// Snake layout: one chapter per row, three pages per chapter, direction
// alternating so the road winds down the map.
export function nodePos(index) {
  const row = Math.floor(index / 3);
  const col = index % 3;
  const xs = [215, 585, 955];
  const x = row % 2 === 0 ? xs[col] : xs[2 - col];
  const y = 240 + row * 130;
  return { x, y };
}

function deskBackground(ctx, now) {
  const g = ctx.createRadialGradient(640, 360, 120, 640, 400, 900);
  g.addColorStop(0, '#232a52');
  g.addColorStop(1, '#0b0f26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rand = rng(1234);
  for (let i = 0; i < 150; i++) {
    ctx.globalAlpha = 0.2 + rand() * 0.7;
    ctx.fillStyle = '#ffeec2';
    ctx.beginPath();
    ctx.arc(rand() * W, rand() * H, rand() < 0.1 ? 1.8 : 1.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Faint contour rings, like a survey map under the road.
  ctx.strokeStyle = 'rgba(139,144,189,.13)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 5; i++) {
    ctx.beginPath();
    ctx.ellipse(640, 420, i * 150, i * 82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Compass rose, top right corner.
  ctx.save();
  ctx.translate(1216, 64);
  ctx.rotate(Math.sin(now * 0.12) * 0.05);
  ctx.strokeStyle = 'rgba(216,178,106,.65)';
  ctx.fillStyle = 'rgba(216,178,106,.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.lineTo(Math.cos(a + 0.32) * 9, Math.sin(a + 0.32) * 9);
    ctx.lineTo(Math.cos(a - 0.32) * 9, Math.sin(a - 0.32) * 9);
    ctx.closePath(); ctx.fill();
  }
  text(ctx, 'N', 0, -38, 15, INK.brass, { align: 'center', weight: 'bold', font: SANS });
  ctx.restore();
}

export function drawAtlas(ctx, game, zones, now) {
  deskBackground(ctx, now);

  // Title block with quantified depth, always visible.
  text(ctx, 'TWINLIGHT ATLAS', 48, 62, 42, INK.text, { weight: 'bold', spacing: 2 });
  text(ctx, 'The Cartographer\u2019s Two Maps — every page exists twice, and the copy lies.',
    50, 92, 17, INK.muted, { font: SANS });
  text(ctx, `12 SCENES · ${TOTAL_DIFFS} DIFFERENCES · 4 CHAPTERS · 3 MODES`,
    50, 120, 15, INK.brassBright, { weight: 'bold', font: SANS, spacing: 1.5 });

  // Progress summary, top right (left of the compass).
  deskCard(ctx, 872, 34, 292, 92, 12);
  text(ctx, `★ ${game.totalStars()} / 36 stars`, 896, 66, 19, INK.brassBright,
    { weight: 'bold', font: SANS });
  text(ctx, `Ink ${game.progress.ink} · Pages stamped ${game.stampedCount()} / 12`,
    896, 94, 15, INK.muted, { font: SANS });
  if (game.progress.endlessBest > 0) {
    text(ctx, `Best endless streak ${game.progress.endlessBest}`, 896, 116, 14, INK.faint, { font: SANS });
  }

  // Mode selector.
  const modes = ['calm', 'timed', 'endless'];
  modes.forEach((mode, i) => {
    button(ctx, zones, `mode-${mode}`, 48 + i * 196, 138, 184, 38,
      MODES[mode].name, { active: game.mode === mode, size: 16 });
  });
  button(ctx, zones, 'ledger', 872, 138, 184, 38, 'Inspection Ledger', { size: 15 });
  button(ctx, zones, 'sound', 1072, 138, 92, 38, 'Sound', { size: 15 });

  // The winding road through all twelve pages.
  ctx.save();
  ctx.strokeStyle = 'rgba(216,178,106,.55)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([2, 11]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  SCENES.forEach((scene, i) => {
    const p = nodePos(i);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else {
      const prev = nodePos(i - 1);
      const mx = (prev.x + p.x) / 2;
      ctx.bezierCurveTo(mx, prev.y, mx, p.y, p.x, p.y);
    }
  });
  ctx.stroke();
  ctx.restore();

  // Chapter labels above each row, clear of the nodes.
  CHAPTERS.forEach((chapter, row) => {
    text(ctx, chapter.toUpperCase(), 64, 188 + row * 130, 14, INK.faint,
      { weight: 'bold', font: SANS, spacing: 1.6 });
  });

  SCENES.forEach((scene, i) => {
    const p = nodePos(i);
    // A locked node shakes when clicked, so the click never feels dead.
    if (game.lockedIndex === i) {
      const age = now - game.atlasMessageAt;
      if (age >= 0 && age < 0.5) p.x += Math.sin(age * 42) * 6 * (1 - age / 0.5);
    }
    const unlocked = game.isUnlocked(i);
    const selected = game.selected === i;
    const stars = game.progress.stars[scene.id] || 0;
    const r = 39;

    if (selected) {
      ctx.save();
      ctx.strokeStyle = INK.brassBright;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -now * 14;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 9, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // Node medallion in the scene's own sky colours.
    const g = ctx.createLinearGradient(p.x, p.y - r, p.x, p.y + r);
    if (unlocked) { g.addColorStop(0, scene.sky[1]); g.addColorStop(1, scene.sky[0]); }
    else { g.addColorStop(0, '#2c3358'); g.addColorStop(1, '#1a1f42'); }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = unlocked ? INK.brass : 'rgba(139,144,189,.5)';
    ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, r - 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(246,236,210,.35)';
    ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();

    if (unlocked) {
      drawGlyph(ctx, scene.glyph, p.x, p.y, 27, INK.text);
    } else {
      // Padlock for pages Wren has not reached yet.
      ctx.save();
      ctx.strokeStyle = INK.faint; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(p.x, p.y - 6, 10, Math.PI, 0); ctx.stroke();
      roundRect(ctx, p.x - 13, p.y - 6, 26, 22, 4);
      ctx.fillStyle = INK.faint; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y + 5, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#1a1f42'; ctx.fill();
      ctx.restore();
    }
    // Page number badge.
    ctx.beginPath(); ctx.arc(p.x + r - 8, p.y - r + 8, 13, 0, Math.PI * 2);
    ctx.fillStyle = unlocked ? INK.brass : '#2c3358'; ctx.fill();
    ctx.strokeStyle = 'rgba(24,20,48,.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, String(i + 1), p.x + r - 8, p.y - r + 9, 14,
      unlocked ? '#33270d' : INK.faint,
      { align: 'center', baseline: 'middle', weight: 'bold', font: SANS });

    // Name, count and stars beside the medallion — one clear stack each,
    // never under the next node.
    const lx = p.x + r + 16;
    text(ctx, scene.title, lx, p.y - 8, 18,
      unlocked ? INK.text : INK.faint, { weight: 'bold' });
    text(ctx, unlocked ? `${scene.diffs.length} differences` : 'locked — finish the page before',
      lx, p.y + 14, 13.5, INK.muted, { font: SANS });
    if (unlocked) starsRow(ctx, lx + 26, p.y + 34, 8, stars);

    zones.push({
      id: unlocked ? `node-${i}` : `locked-${i}`,
      x: p.x - 52, y: p.y - 52, w: 300, h: 104,
    });
  });

  // Bottom detail bar: selected page, mode blurb, and the way in.
  deskCard(ctx, 48, 688, 1184, 92, 14);
  const scene = SCENES[game.selected];
  drawWren(ctx, 108, 736, 78);
  text(ctx, `${game.selected + 1}. ${scene.title}`, 158, 722, 23, INK.text, { weight: 'bold' });
  text(ctx, `${CHAPTERS[scene.chapter]} · ${scene.diffs.length} differences · ${MODES[game.mode].name}: ${MODES[game.mode].blurb}`,
    158, 750, 15.5, INK.muted, { font: SANS });
  button(ctx, zones, 'start', 1022, 710, 182, 48,
    game.mode === 'endless' ? 'Begin Endless' : 'Open This Page',
    { active: true, size: 17 });

  // Locked-node feedback: a brief toast above the detail bar.
  if (game.atlasMessage && now - game.atlasMessageAt < 3.5) {
    ctx.save();
    ctx.font = `bold 15px ${SANS}`;
    const w = ctx.measureText(game.atlasMessage).width + 36;
    roundRect(ctx, 640 - w / 2, 646, w, 34, 17);
    ctx.fillStyle = 'rgba(20,16,48,.92)'; ctx.fill();
    ctx.strokeStyle = INK.brass; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    text(ctx, game.atlasMessage, 640, 664, 15, INK.brassBright,
      { align: 'center', baseline: 'middle', weight: 'bold', font: SANS });
  }
}
