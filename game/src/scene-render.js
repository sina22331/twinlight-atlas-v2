// Rendering a page of the atlas: layered backdrop (sky, far silhouette,
// terrain), the named objects painted over it, and the twin panels
// pre-rendered to offscreen canvases so the magnifier can zoom real pixels.
// Also Wren the cartographer, and the twelve distinct atlas glyphs.

import { paintObject } from './object-painters.js';
import { rng } from './ui-kit.js';

export const PANEL_W = 500;
export const PANEL_H = 492;
const SS = 2; // supersample factor for crisp panels and magnifier zoom

function seedOf(str) {
  let h = 2166136261;
  for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// The object as one side of the page shows it: the original plain, the copy
// with every declared lie about that object merged in.
export function effectiveObject(obj, diffs, side) {
  if (side === 'original') return obj.copyOnly ? null : obj;
  let out = { ...obj };
  for (const d of diffs) {
    if (d.obj !== obj.id) continue;
    const a = d.apply || {};
    if (a.hide) return null;
    out = { ...out, ...a };
    if (a.dx) out.x = obj.x + a.dx;
    if (a.dy) out.y = obj.y + a.dy;
    if (a.ds) out.s = obj.s * a.ds;
  }
  return out;
}

function backdrop(ctx, scene) {
  const rand = rng(seedOf(scene.id));
  const sky = ctx.createLinearGradient(0, 0, 0, scene.horizon + 60);
  sky.addColorStop(0, scene.sky[0]);
  sky.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  // Pinprick background stars, denser near the top of the sky.
  for (let i = 0; i < 90; i++) {
    const x = rand() * PANEL_W;
    const y = Math.pow(rand(), 1.6) * scene.horizon * 0.92;
    ctx.globalAlpha = 0.25 + rand() * 0.65;
    ctx.fillStyle = '#ffeec2';
    ctx.beginPath();
    ctx.arc(x, y, rand() < 0.12 ? 1.9 : 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Far silhouette: rolling hills and a few rooftops against the sky.
  ctx.fillStyle = scene.far;
  ctx.beginPath();
  ctx.moveTo(0, scene.horizon);
  const peaks = 7;
  for (let i = 0; i <= peaks; i++) {
    const x = (i / peaks) * PANEL_W;
    const y = scene.horizon - 26 - rand() * 54;
    if (i === 0) ctx.lineTo(x, y);
    else {
      const px = ((i - 0.5) / peaks) * PANEL_W;
      ctx.quadraticCurveTo(px, y - 18 - rand() * 22, x, y);
    }
  }
  ctx.lineTo(PANEL_W, scene.horizon);
  ctx.closePath();
  ctx.fill();
  // Tiny lit windows in the far town.
  for (let i = 0; i < 26; i++) {
    const x = 12 + rand() * (PANEL_W - 24);
    const y = scene.horizon - 8 - rand() * 44;
    ctx.globalAlpha = 0.5 + rand() * 0.5;
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x, y, 3, 4);
  }
  ctx.globalAlpha = 1;

  // Terrain.
  const g = ctx.createLinearGradient(0, scene.horizon, 0, PANEL_H);
  g.addColorStop(0, scene.ground);
  g.addColorStop(1, scene.ground2);
  ctx.fillStyle = g;
  ctx.fillRect(0, scene.horizon, PANEL_W, PANEL_H - scene.horizon);
  ctx.fillStyle = 'rgba(255,240,200,.25)';
  ctx.fillRect(0, scene.horizon, PANEL_W, 2);

  if (scene.terrain === 'water') {
    // Moonlit wave strokes and light reflections.
    for (let i = 0; i < 70; i++) {
      const x = rand() * PANEL_W;
      const y = scene.horizon + 10 + rand() * (PANEL_H - scene.horizon - 18);
      const len = 12 + rand() * 30;
      ctx.strokeStyle = rand() < 0.3 ? 'rgba(255,233,176,.5)' : 'rgba(190,220,255,.4)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y);
      ctx.stroke();
    }
  } else if (scene.terrain === 'plaza') {
    // Cobble arcs receding toward the horizon.
    ctx.strokeStyle = 'rgba(20,16,48,.28)';
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 7; row++) {
      const y = scene.horizon + 14 + row * row * 3.4 + row * 12;
      if (y > PANEL_H) break;
      ctx.beginPath();
      ctx.ellipse(PANEL_W / 2, y, PANEL_W * 0.62, 16 + row * 5, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const x = (i / 12) * PANEL_W + (row % 2) * 18;
        ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x - 6, y + 8); ctx.stroke();
      }
    }
    // A warm pool of lamplight in the middle of the square.
    const pool = ctx.createRadialGradient(250, PANEL_H - 60, 10, 250, PANEL_H - 60, 300);
    pool.addColorStop(0, 'rgba(255,205,120,.22)');
    pool.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(0, scene.horizon, PANEL_W, PANEL_H - scene.horizon);
  } else if (scene.terrain === 'snow') {
    for (let i = 0; i < 16; i++) {
      const x = rand() * PANEL_W;
      const y = scene.horizon + 16 + rand() * (PANEL_H - scene.horizon - 24);
      ctx.beginPath();
      ctx.ellipse(x, y, 34 + rand() * 60, 8 + rand() * 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.fill();
    }
    for (let i = 0; i < 60; i++) {
      const x = rand() * PANEL_W;
      const y = scene.horizon + rand() * (PANEL_H - scene.horizon);
      ctx.globalAlpha = 0.4 + rand() * 0.6;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else {
    // Field / garden: a winding path, grass tufts, scattered petals.
    ctx.beginPath();
    ctx.moveTo(228, PANEL_H);
    ctx.quadraticCurveTo(262, scene.horizon + 70, 246, scene.horizon + 4);
    ctx.lineTo(282, scene.horizon + 4);
    ctx.quadraticCurveTo(292, scene.horizon + 76, 308, PANEL_H);
    ctx.closePath();
    ctx.fillStyle = scene.terrain === 'garden' ? 'rgba(220,196,150,.5)' : 'rgba(226,204,150,.42)';
    ctx.fill();
    for (let i = 0; i < 130; i++) {
      const x = rand() * PANEL_W;
      const y = scene.horizon + 8 + rand() * (PANEL_H - scene.horizon - 14);
      ctx.strokeStyle = 'rgba(16,52,34,.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 7 - rand() * 5);
      ctx.moveTo(x + 3, y); ctx.lineTo(x + 5, y - 6 - rand() * 5);
      ctx.stroke();
    }
    if (scene.terrain === 'garden') {
      const petalCols = ['#e58bb1', '#ffd98a', '#a8c8ff', '#ffffff'];
      for (let i = 0; i < 46; i++) {
        const x = rand() * PANEL_W;
        const y = scene.horizon + 12 + rand() * (PANEL_H - scene.horizon - 20);
        ctx.fillStyle = petalCols[i % petalCols.length];
        ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  // Paper grain and a soft vignette, so both pages feel printed, not flat.
  for (let i = 0; i < 260; i++) {
    const x = rand() * PANEL_W;
    const y = rand() * PANEL_H;
    ctx.globalAlpha = 0.05 + rand() * 0.06;
    ctx.fillStyle = rand() < 0.5 ? '#fff6d8' : '#141936';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  const vig = ctx.createRadialGradient(250, 246, 190, 250, 246, 430);
  vig.addColorStop(0, 'rgba(10,8,32,0)');
  vig.addColorStop(1, 'rgba(10,8,32,.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

// Pre-render one side of a page. `tint` re-inks endless rounds.
export function renderPanel(scene, diffs, side, tint = null) {
  const canvas = document.createElement('canvas');
  canvas.width = PANEL_W * SS;
  canvas.height = PANEL_H * SS;
  const ctx = canvas.getContext('2d');
  ctx.scale(SS, SS);
  backdrop(ctx, scene);
  const objs = scene.objects
    .map((o) => effectiveObject(o, diffs, side))
    .filter(Boolean)
    .sort((a, b) => a.y - b.y);
  for (const obj of objs) paintObject(ctx, obj);
  if (tint) {
    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    ctx.restore();
  }
  return canvas;
}

// Wren, the night cartographer: indigo hat with a star pin, rose scarf,
// teal coat, a rolled map under one arm and her lantern in the other hand.
// Drawn centred at (x, y) with total height about `h`.
export function drawWren(ctx, x, y, h, opts = {}) {
  const u = h / 100;
  ctx.save();
  ctx.translate(x, y);
  // Lantern glow first, behind everything.
  const glowG = ctx.createRadialGradient(30 * u, 6 * u, 2, 30 * u, 6 * u, 44 * u);
  glowG.addColorStop(0, 'rgba(255,217,138,.55)');
  glowG.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = glowG;
  ctx.beginPath(); ctx.arc(30 * u, 6 * u, 44 * u, 0, Math.PI * 2); ctx.fill();

  const shape = (fill, draw) => {
    ctx.beginPath(); draw(ctx);
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = 'rgba(24,20,48,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  };
  // Coat skirt and boots.
  shape('#2f6d7a', (c) => {
    c.moveTo(-13 * u, 2 * u); c.lineTo(13 * u, 2 * u);
    c.lineTo(19 * u, 42 * u); c.lineTo(-19 * u, 42 * u); c.closePath();
  });
  shape('#f3e5c3', (c) => {
    c.moveTo(-8 * u, 8 * u); c.lineTo(8 * u, 8 * u);
    c.lineTo(12 * u, 40 * u); c.lineTo(-12 * u, 40 * u); c.closePath();
  });
  shape('#4a3421', (c) => c.rect(-15 * u, 42 * u, 11 * u, 7 * u));
  shape('#4a3421', (c) => c.rect(4 * u, 42 * u, 11 * u, 7 * u));
  // Belt with a brass compass.
  ctx.fillStyle = '#7a5630';
  ctx.fillRect(-13 * u, 4 * u, 26 * u, 5 * u);
  ctx.beginPath(); ctx.arc(0, 10 * u, 4.4 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#d8b26a'; ctx.fill();
  ctx.strokeStyle = 'rgba(24,20,48,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  // Arms: left holds the rolled map, right raises the lantern.
  ctx.strokeStyle = '#2f6d7a'; ctx.lineWidth = 8 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-11 * u, -8 * u); ctx.lineTo(-24 * u, 12 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11 * u, -8 * u); ctx.lineTo(26 * u, -4 * u); ctx.stroke();
  ctx.save();
  ctx.translate(-27 * u, 16 * u); ctx.rotate(0.5);
  shape('#f7ebcb', (c) => c.rect(-5 * u, -17 * u, 10 * u, 34 * u));
  ctx.fillStyle = '#c8503f';
  ctx.fillRect(-5 * u, -3 * u, 10 * u, 5 * u);
  ctx.restore();
  // Lantern.
  ctx.strokeStyle = '#7a5a20'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(26 * u, -4 * u); ctx.lineTo(30 * u, -6 * u); ctx.stroke();
  shape('#3a4066', (c) => c.rect(23 * u, -6 * u, 14 * u, 18 * u));
  ctx.fillStyle = '#ffe9b0';
  ctx.fillRect(26 * u, -3 * u, 8 * u, 12 * u);
  shape('#3a4066', (c) => {
    c.moveTo(21 * u, -6 * u); c.lineTo(30 * u, -13 * u); c.lineTo(39 * u, -6 * u); c.closePath();
  });
  // Head, hair, scarf.
  shape('#f2c9a0', (c) => c.arc(0, -22 * u, 13 * u, 0, Math.PI * 2));
  shape('#5e3a24', (c) => c.arc(0, -27 * u, 13.5 * u, Math.PI * 0.95, Math.PI * 2.05));
  ctx.beginPath(); ctx.arc(11 * u, -36 * u, 6 * u, 0, Math.PI * 2);
  ctx.fillStyle = '#5e3a24'; ctx.fill();
  ctx.strokeStyle = '#e58bb1'; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -11 * u, 11 * u, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9 * u, -6 * u); ctx.lineTo(15 * u, 8 * u); ctx.stroke();
  // Face.
  ctx.fillStyle = '#241f3d';
  ctx.beginPath(); ctx.arc(-4.6 * u, -22 * u, 1.7 * u, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4.6 * u, -22 * u, 1.7 * u, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a34a3a'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, -17 * u, 4 * u, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.fillStyle = 'rgba(229,139,177,.55)';
  ctx.beginPath(); ctx.arc(-8.5 * u, -17.5 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8.5 * u, -17.5 * u, 3 * u, 0, Math.PI * 2); ctx.fill();
  // Wide indigo hat with a brass star pin.
  shape('#2c3468', (c) => c.ellipse(0, -33 * u, 24 * u, 6.5 * u, -0.06, 0, Math.PI * 2));
  shape('#343d78', (c) => {
    c.moveTo(-13 * u, -33 * u);
    c.quadraticCurveTo(-11 * u, -52 * u, 2 * u, -53 * u);
    c.quadraticCurveTo(14 * u, -52 * u, 13 * u, -33 * u);
    c.closePath();
  });
  ctx.fillStyle = '#d8b26a';
  ctx.fillRect(-13 * u, -38 * u, 26 * u, 4.5 * u);
  ctx.save();
  ctx.translate(9 * u, -44 * u);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? 4.6 * u : 2 * u;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * rad; const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#f0cd8a'; ctx.fill();
  ctx.restore();
  if (opts.speech) {
    // Speech is drawn by the caller; Wren just points her lantern up.
  }
  ctx.restore();
}

// One distinct glyph per scene for the atlas map nodes.
export function drawGlyph(ctx, kind, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.lineCap = 'round';
  const u = r / 20;
  const circle = (cx, cy, cr, fill = false) => {
    ctx.beginPath(); ctx.arc(cx * u, cy * u, cr * u, 0, Math.PI * 2);
    if (fill) ctx.fill(); else ctx.stroke();
  };
  const seg = (x1, y1, x2, y2) => {
    ctx.beginPath(); ctx.moveTo(x1 * u, y1 * u); ctx.lineTo(x2 * u, y2 * u); ctx.stroke();
  };
  switch (kind) {
    case 'anchor':
      circle(0, -11, 4.5); seg(0, -7, 0, 13); seg(-8, -2, 8, -2);
      ctx.beginPath(); ctx.arc(0, 2, 11 * u, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      seg(-11, 6, -14, 1); seg(11, 6, 14, 1);
      break;
    case 'lantern':
      ctx.beginPath(); ctx.ellipse(0, 1 * u, 10 * u, 13 * u, 0, 0, Math.PI * 2); ctx.stroke();
      seg(-6, -13, 6, -13); seg(-6, 15, 6, 15); seg(0, 15, 0, 19);
      circle(0, 1, 3.4, true);
      break;
    case 'pine':
      ctx.beginPath();
      ctx.moveTo(0, -16 * u); ctx.lineTo(10 * u, -2 * u); ctx.lineTo(5 * u, -2 * u);
      ctx.lineTo(13 * u, 10 * u); ctx.lineTo(-13 * u, 10 * u); ctx.lineTo(-5 * u, -2 * u);
      ctx.lineTo(-10 * u, -2 * u); ctx.closePath(); ctx.fill();
      seg(0, 10, 0, 17);
      break;
    case 'snow':
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        seg(0, 0, Math.cos(a) * 15, Math.sin(a) * 15);
        const bx = Math.cos(a) * 10; const by = Math.sin(a) * 10;
        seg(bx, by, bx + Math.cos(a + 0.7) * 5, by + Math.sin(a + 0.7) * 5);
        seg(bx, by, bx + Math.cos(a - 0.7) * 5, by + Math.sin(a - 0.7) * 5);
      }
      break;
    case 'clock':
      circle(0, 0, 15); seg(0, 0, 0, -9); seg(0, 0, 7, 3);
      circle(0, 0, 2, true);
      break;
    case 'balloon':
      ctx.beginPath(); ctx.ellipse(0, -5 * u, 11 * u, 13 * u, 0, 0, Math.PI * 2); ctx.stroke();
      seg(-5, 6, -4, 12); seg(5, 6, 4, 12);
      ctx.strokeRect(-5 * u, 12 * u, 10 * u, 6 * u);
      break;
    case 'mushroom':
      ctx.beginPath();
      ctx.moveTo(-15 * u, 2 * u);
      ctx.quadraticCurveTo(0, -20 * u, 15 * u, 2 * u);
      ctx.quadraticCurveTo(0, 7 * u, -15 * u, 2 * u);
      ctx.fill();
      ctx.fillRect(-4 * u, 4 * u, 8 * u, 12 * u);
      break;
    case 'wheel':
      circle(0, -3, 13);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        seg(0, -3, Math.cos(a) * 13, -3 + Math.sin(a) * 13);
        circle(Math.cos(a) * 13, -3 + Math.sin(a) * 13, 2.6, true);
      }
      seg(0, -3, -9, 17); seg(0, -3, 9, 17);
      break;
    case 'telescope':
      ctx.save(); ctx.rotate(-0.6);
      ctx.strokeRect(-15 * u, -4 * u, 28 * u, 8 * u);
      ctx.restore();
      seg(0, 4, -9, 17); seg(0, 4, 9, 17); seg(0, 4, 0, 17);
      break;
    case 'gift':
      ctx.strokeRect(-12 * u, -6 * u, 24 * u, 20 * u);
      seg(0, -6, 0, 14); seg(-14, -11, 14, -11);
      circle(-6, -15, 4.5); circle(6, -15, 4.5);
      break;
    case 'flower':
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 8 * u, Math.sin(a) * 8 * u - 3 * u, 6 * u, 4 * u, a, 0, Math.PI * 2);
        ctx.fill();
      }
      circle(0, -3, 3.6, true);
      seg(0, 6, 0, 17);
      break;
    case 'fair':
      ctx.beginPath();
      ctx.moveTo(-15 * u, 15 * u); ctx.lineTo(0, -9 * u); ctx.lineTo(15 * u, 15 * u);
      ctx.closePath(); ctx.stroke();
      seg(0, -9, 0, -17);
      ctx.beginPath();
      ctx.moveTo(0, -17 * u); ctx.lineTo(10 * u, -14 * u); ctx.lineTo(0, -11 * u);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5 * u, 15 * u); ctx.lineTo(0, 3 * u); ctx.lineTo(5 * u, 15 * u);
      ctx.stroke();
      break;
    default:
      circle(0, 0, 10);
  }
  ctx.restore();
}
