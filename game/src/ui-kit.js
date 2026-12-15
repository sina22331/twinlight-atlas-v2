// Shared furniture for the atlas: palette, parchment cards, brass buttons,
// seeded randomness (staging must be deterministic), and text helpers.
// Everything is drawn on the one canvas; there are no DOM widgets to drift
// out of sync with the pictures.

export const W = 1280;
export const H = 800;

// The night-atlas palette: deep indigo desk, warm parchment, old brass.
export const INK = {
  desk: '#141936', deskDeep: '#0b0f26', panel: '#1c2247', panelSoft: '#252c57',
  parchment: '#f3e5c3', parchmentDim: '#e2cf9f', paperEdge: '#c9a86a',
  brass: '#d8b26a', brassBright: '#f0cd8a', brassDeep: '#9a7434',
  text: '#f6ecd2', muted: '#b9b3d9', faint: '#8b90bd',
  red: '#e4574d', green: '#7fc97f', teal: '#57c4b8', rose: '#e58bb1',
};

export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Trebuchet MS", Verdana, sans-serif';

// Deterministic RNG so staged screenshots and endless re-inks are stable.
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// A parchment card with a brass rule — inspection cards, ledger pages.
export function parchmentCard(ctx, x, y, w, h, r = 12) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f7ebcb'); g.addColorStop(1, '#ecd9ab');
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = INK.paperEdge; ctx.lineWidth = 2; ctx.stroke();
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, Math.max(4, r - 4));
  ctx.strokeStyle = 'rgba(154,116,52,.45)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

// A dark indigo card with a brass edge — HUD blocks on the desk.
export function deskCard(ctx, x, y, w, h, r = 12, fill = INK.panel) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.4)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(216,178,106,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, size, color, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight || ''} ${size}px ${opts.font || SERIF}`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = opts.baseline || 'alphabetic';
  if (opts.spacing) {
    // Manual letter-spacing for engraved small caps labels.
    let cx = x;
    if (opts.align === 'center') {
      const total = [...str].reduce((s, ch) => s + ctx.measureText(ch).width + opts.spacing, -opts.spacing);
      cx = x - total / 2;
    }
    ctx.textAlign = 'left';
    for (const ch of str) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + opts.spacing; }
  } else {
    ctx.fillText(str, x, y);
  }
  ctx.restore();
}

export function wrapText(ctx, str, x, y, maxW, size, color, lineH, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight || ''} ${size}px ${opts.font || SERIF}`.trim();
  const words = str.split(' ');
  let line = ''; let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, x, cy, size, color, opts);
      line = word; cy += lineH;
    } else line = trial;
  }
  if (line) text(ctx, line, x, cy, size, color, opts);
  ctx.restore();
  return cy;
}

// Brass-rimmed button. Registers its hit zone in `zones` when given.
export function button(ctx, zones, id, x, y, w, h, label, opts = {}) {
  const active = !!opts.active;
  const disabled = !!opts.disabled;
  ctx.save();
  roundRect(ctx, x, y, w, h, h / 2);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (active) { g.addColorStop(0, '#e9c67e'); g.addColorStop(1, '#c39a4e'); }
  else { g.addColorStop(0, '#2c3468'); g.addColorStop(1, '#20265a'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = active ? INK.brassBright : 'rgba(216,178,106,.7)';
  ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 15,
    disabled ? INK.faint : (active ? '#33270d' : INK.text),
    { align: 'center', baseline: 'middle', weight: 'bold', font: SANS });
  if (zones && !disabled) zones.push({ id, x, y, w, h });
  return { x, y, w, h };
}

export function star(ctx, cx, cy, r, filled, color = INK.brassBright) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (filled) { ctx.fillStyle = color; ctx.fill(); }
  ctx.strokeStyle = filled ? INK.brassDeep : 'rgba(216,178,106,.55)';
  ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
}

export function starsRow(ctx, cx, cy, r, earned, total = 3) {
  const gap = r * 2.5;
  for (let i = 0; i < total; i++) {
    star(ctx, cx + (i - (total - 1) / 2) * gap, cy, r, i < earned);
  }
}

// The brass ring that marks a found difference on both panels.
export function brassRing(ctx, x, y, r, pulse = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r + pulse, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(60,40,8,.65)';
  ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r + pulse, 0, Math.PI * 2);
  ctx.strokeStyle = INK.brassBright;
  ctx.lineWidth = 3; ctx.stroke();
  // Four rivets so the ring reads as a cartographer's instrument.
  ctx.fillStyle = INK.brassBright;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * (r + pulse), y + Math.sin(a) * (r + pulse), 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function fmtClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function quadrantName(x, y, w, h) {
  const vert = y < h / 2 ? 'upper' : 'lower';
  const horiz = x < w / 2 ? 'left' : 'right';
  return `${vert}-${horiz} quarter`;
}
