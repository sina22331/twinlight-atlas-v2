// The illustrated vocabulary: one painter per kind of thing that can stand
// in a scene. All art is procedural canvas, drawn in a local box whose width
// is the object's `s`; the origin is the object's centre. `pc` is always a
// small part — a sail, a scarf, a ribbon, two ferris cabins — so a recolour
// difference stays local and fair instead of repainting the whole object.

const OUT = 'rgba(24,20,48,.55)';

function shape(ctx, fill, draw, line = true) {
  ctx.beginPath();
  draw(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) { ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, w = 2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}
function dot(ctx, x, y, r, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
}
function shadow(ctx, w, y) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, y, w * 0.42, w * 0.09, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,10,36,.28)'; ctx.fill();
  ctx.restore();
}
function glow(ctx, x, y, r, color = 'rgba(255,217,138,.5)') {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
// Lit windows: first `lit` of the positions glow, the rest stay dark.
function windows(ctx, pts, lit, w = 9, h = 12) {
  pts.forEach((p, i) => {
    const on = i < lit;
    if (on) glow(ctx, p[0], p[1], w * 1.7, 'rgba(255,205,110,.45)');
    shape(ctx, on ? '#ffd98a' : '#2c3358', (c) => c.rect(p[0] - w / 2, p[1] - h / 2, w, h));
    line(ctx, p[0], p[1] - h / 2, p[0], p[1] + h / 2, OUT, 1);
  });
}

const painters = {
  moon(ctx, o) {
    const r = o.s / 2;
    glow(ctx, 0, 0, r * 1.9, 'rgba(247,231,187,.35)');
    // Crescent as a single path (outer arc, inner arc back) so the sky
    // behind it is never erased from the pre-rendered panel.
    shape(ctx, o.c, (c) => {
      c.arc(0, 0, r, Math.PI * 0.42, Math.PI * 1.58, false);
      c.quadraticCurveTo(r * 0.16, 0, Math.cos(Math.PI * 0.42) * r, Math.sin(Math.PI * 0.42) * r);
      c.closePath();
    }, false);
    dot(ctx, -r * 0.45, r * 0.3, r * 0.1, 'rgba(180,150,90,.5)');
    dot(ctx, -r * 0.2, -r * 0.45, r * 0.07, 'rgba(180,150,90,.5)');
  },
  star(ctx, o) {
    const r = o.s / 2;
    glow(ctx, 0, 0, r * 2.2, 'rgba(255,233,176,.4)');
    shape(ctx, o.c, (c) => {
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.34;
        const a = -Math.PI / 2 + (i * Math.PI) / 4;
        const px = Math.cos(a) * rad; const py = Math.sin(a) * rad;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
    }, false);
  },
  cloud(ctx, o) {
    const w = o.s; const h = w * 0.34;
    ctx.save(); ctx.globalAlpha = 0.92;
    shape(ctx, o.c, (c) => {
      c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    }, false);
    shape(ctx, o.c, (c) => c.arc(-w * 0.22, -h * 0.28, h * 0.62, 0, Math.PI * 2), false);
    shape(ctx, o.c, (c) => c.arc(w * 0.14, -h * 0.4, h * 0.78, 0, Math.PI * 2), false);
    ctx.restore();
  },
  gull(ctx, o) {
    const w = o.s;
    ctx.save();
    ctx.strokeStyle = o.c; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w / 2, 2);
    ctx.quadraticCurveTo(-w * 0.22, -w * 0.3, 0, 0);
    ctx.quadraticCurveTo(w * 0.22, -w * 0.3, w / 2, 2);
    ctx.stroke();
    dot(ctx, 0, 1, 3.2, o.c);
    ctx.restore();
  },
  lighthouse(ctx, o) {
    const w = o.s; const h = w * 1.9;
    shadow(ctx, w, h / 2);
    // Tapered tower with two red bands.
    shape(ctx, o.c, (c) => {
      c.moveTo(-w * 0.3, h / 2); c.lineTo(-w * 0.2, -h * 0.32);
      c.lineTo(w * 0.2, -h * 0.32); c.lineTo(w * 0.3, h / 2); c.closePath();
    });
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, h / 2); ctx.lineTo(-w * 0.2, -h * 0.32);
    ctx.lineTo(w * 0.2, -h * 0.32); ctx.lineTo(w * 0.3, h / 2); ctx.closePath();
    ctx.clip();
    ctx.fillStyle = o.pc || '#c8503f';
    ctx.fillRect(-w / 2, -h * 0.08, w, h * 0.16);
    ctx.fillRect(-w / 2, h * 0.24, w, h * 0.16);
    ctx.restore();
    windows(ctx, [[0, -h * 0.2], [0, h * 0.16], [0, h * 0.42]], o.lit ?? 3, 8, 11);
    // Lamp room and its beam.
    glow(ctx, 0, -h * 0.42, w * 0.85);
    shape(ctx, '#3a4066', (c) => c.rect(-w * 0.24, -h * 0.5, w * 0.48, h * 0.18));
    dot(ctx, 0, -h * 0.41, w * 0.11, '#ffe9b0');
    shape(ctx, o.pc || '#c8503f', (c) => {
      c.moveTo(-w * 0.32, -h * 0.5); c.lineTo(0, -h * 0.66); c.lineTo(w * 0.32, -h * 0.5); c.closePath();
    });
    ctx.save();
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.moveTo(w * 0.1, -h * 0.41); ctx.lineTo(w * 1.7, -h * 0.62); ctx.lineTo(w * 1.7, -h * 0.16);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  house(ctx, o) {
    const w = o.s; const h = w * 0.92;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => c.rect(-w * 0.42, -h * 0.08, w * 0.84, h * 0.58));
    // Roof, with snow along the ridge when the variant asks for it.
    shape(ctx, o.pc || '#4a3560', (c) => {
      c.moveTo(-w * 0.52, -h * 0.06); c.lineTo(0, -h * 0.52); c.lineTo(w * 0.52, -h * 0.06); c.closePath();
    });
    if (o.variant === 'snow') {
      ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-w * 0.44, -h * 0.14); ctx.lineTo(0, -h * 0.52); ctx.lineTo(w * 0.44, -h * 0.14); ctx.stroke();
      ctx.restore();
    }
    // Chimney with a curl of smoke.
    shape(ctx, '#6e5a72', (c) => c.rect(w * 0.22, -h * 0.52, w * 0.13, h * 0.26));
    ctx.save(); ctx.globalAlpha = 0.55;
    dot(ctx, w * 0.3, -h * 0.62, w * 0.07, '#dfe7ff');
    dot(ctx, w * 0.38, -h * 0.74, w * 0.09, '#dfe7ff');
    ctx.restore();
    windows(ctx, [[-w * 0.24, h * 0.12], [w * 0.24, h * 0.12], [-w * 0.24, h * 0.36], [w * 0.24, h * 0.36]],
      o.lit ?? 2, Math.max(8, w * 0.13), Math.max(10, w * 0.16));
    shape(ctx, '#4a3421', (c) => {
      c.moveTo(-w * 0.09, h / 2); c.lineTo(-w * 0.09, h * 0.18);
      c.quadraticCurveTo(0, h * 0.08, w * 0.09, h * 0.18); c.lineTo(w * 0.09, h / 2); c.closePath();
    });
    dot(ctx, w * 0.045, h * 0.36, 2.2, '#ffd98a');
  },
  boat(ctx, o) {
    const w = o.s; const h = w * 0.78;
    ctx.save(); ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(0, h * 0.52, w * 0.44, h * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(190,220,255,.35)'; ctx.fill(); ctx.restore();
    line(ctx, 0, -h * 0.52, 0, h * 0.3, '#5e4020', 3.5);
    // Main sail (the part that can change colour) and a small jib.
    shape(ctx, o.pc || '#f3e5c3', (c) => {
      c.moveTo(3, -h * 0.5); c.quadraticCurveTo(w * 0.34, -h * 0.18, w * 0.3, h * 0.24);
      c.lineTo(3, h * 0.24); c.closePath();
    });
    shape(ctx, '#e8e2d2', (c) => {
      c.moveTo(-3, -h * 0.42); c.quadraticCurveTo(-w * 0.26, -h * 0.1, -w * 0.22, h * 0.24);
      c.lineTo(-3, h * 0.24); c.closePath();
    });
    shape(ctx, '#c8503f', (c) => {
      c.moveTo(0, -h * 0.52); c.lineTo(w * 0.16, -h * 0.46); c.lineTo(0, -h * 0.4); c.closePath();
    });
    shape(ctx, o.c, (c) => {
      c.moveTo(-w * 0.48, h * 0.26); c.lineTo(w * 0.48, h * 0.26);
      c.lineTo(w * 0.34, h * 0.52); c.lineTo(-w * 0.3, h * 0.52); c.closePath();
    });
    line(ctx, -w * 0.48, h * 0.26, w * 0.48, h * 0.26, '#f3e5c3', 3);
    dot(ctx, -w * 0.2, h * 0.4, 3.4, '#ffd98a');
    dot(ctx, 0, h * 0.42, 3.4, '#ffd98a');
    dot(ctx, w * 0.2, h * 0.4, 3.4, '#ffd98a');
  },
  buoy(ctx, o) {
    const w = o.s;
    ctx.save(); ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(0, w * 0.62, w * 0.55, w * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(190,220,255,.35)'; ctx.fill(); ctx.restore();
    shape(ctx, o.c, (c) => {
      c.moveTo(-w * 0.42, w * 0.5); c.lineTo(-w * 0.2, -w * 0.1);
      c.lineTo(w * 0.2, -w * 0.1); c.lineTo(w * 0.42, w * 0.5); c.closePath();
    });
    ctx.fillStyle = o.pc || '#f3e5c3';
    ctx.fillRect(-w * 0.31, w * 0.14, w * 0.62, w * 0.16);
    line(ctx, 0, -w * 0.1, 0, -w * 0.42, '#5e4020', 3);
    glow(ctx, 0, -w * 0.5, w * 0.55);
    dot(ctx, 0, -w * 0.5, w * 0.13, '#ffe9b0');
  },
  barrel(ctx, o) {
    const w = o.s; const h = w * 1.12;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => {
      c.moveTo(-w * 0.36, -h / 2);
      c.quadraticCurveTo(-w * 0.52, 0, -w * 0.36, h / 2);
      c.lineTo(w * 0.36, h / 2);
      c.quadraticCurveTo(w * 0.52, 0, w * 0.36, -h / 2);
      c.closePath();
    });
    ctx.save(); ctx.strokeStyle = 'rgba(60,40,16,.65)'; ctx.lineWidth = 2.4;
    [-h * 0.3, 0, h * 0.3].forEach((y) => {
      ctx.beginPath(); ctx.moveTo(-w * 0.47, y); ctx.quadraticCurveTo(0, y + 4, w * 0.47, y); ctx.stroke();
    });
    ctx.restore();
    shape(ctx, '#c9a86a', (c) => c.ellipse(0, -h / 2, w * 0.36, w * 0.1, 0, 0, Math.PI * 2));
  },
  crate(ctx, o) {
    const w = o.s; const h = w * 0.82;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => c.rect(-w / 2, -h / 2, w, h));
    ctx.save(); ctx.strokeStyle = 'rgba(60,40,16,.7)'; ctx.lineWidth = 2.4;
    ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(w / 2, -h / 2); ctx.lineTo(-w / 2, h / 2);
    ctx.stroke(); ctx.restore();
    dot(ctx, -w * 0.2, -h / 2 - 2, w * 0.11, '#e4574d');
    dot(ctx, w * 0.05, -h / 2 - 4, w * 0.12, '#e0a83c');
    dot(ctx, w * 0.28, -h / 2 - 2, w * 0.1, '#7fc97f');
  },
  cat(ctx, o) {
    const w = o.s; const h = w * 0.94;
    shadow(ctx, w, h / 2);
    // Tail curling round the side.
    ctx.save(); ctx.strokeStyle = o.c; ctx.lineWidth = w * 0.13; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.42);
    ctx.quadraticCurveTo(w * 0.62, h * 0.3, w * 0.52, -h * 0.08);
    ctx.stroke(); ctx.restore();
    // Sitting body, head, ears.
    shape(ctx, o.c, (c) => c.ellipse(0, h * 0.2, w * 0.34, h * 0.34, 0, 0, Math.PI * 2));
    shape(ctx, o.c, (c) => {
      c.moveTo(-w * 0.26, -h * 0.3); c.lineTo(-w * 0.3, -h * 0.56); c.lineTo(-w * 0.05, -h * 0.42); c.closePath();
    });
    shape(ctx, o.c, (c) => {
      c.moveTo(w * 0.26, -h * 0.3); c.lineTo(w * 0.3, -h * 0.56); c.lineTo(w * 0.05, -h * 0.42); c.closePath();
    });
    shape(ctx, o.c, (c) => c.arc(0, -h * 0.24, w * 0.3, 0, Math.PI * 2));
    // Scarf / collar: the small part that can change colour.
    ctx.save(); ctx.strokeStyle = o.pc || '#c8503f'; ctx.lineWidth = w * 0.13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -h * 0.06, w * 0.26, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.2, h * 0.08); ctx.lineTo(w * 0.3, h * 0.34); ctx.stroke();
    ctx.restore();
    dot(ctx, -w * 0.11, -h * 0.26, 2.6, '#241f3d');
    dot(ctx, w * 0.11, -h * 0.26, 2.6, '#241f3d');
    dot(ctx, 0, -h * 0.17, 2.2, '#e58bb1');
    line(ctx, -w * 0.3, -h * 0.16, -w * 0.13, -h * 0.14, 'rgba(36,31,61,.6)', 1.2);
    line(ctx, w * 0.3, -h * 0.16, w * 0.13, -h * 0.14, 'rgba(36,31,61,.6)', 1.2);
  },
  lamp(ctx, o) {
    const w = o.s; const h = w * 2.5;
    shadow(ctx, w * 1.4, h / 2);
    line(ctx, 0, h / 2, 0, -h * 0.34, o.c, 4.5);
    shape(ctx, o.c, (c) => c.rect(-w * 0.3, h * 0.4, w * 0.6, h * 0.1));
    const on = (o.lit ?? 1) > 0;
    if (on) glow(ctx, 0, -h * 0.42, w * 1.15);
    shape(ctx, '#3a4066', (c) => {
      c.moveTo(-w * 0.34, -h * 0.3); c.lineTo(-w * 0.24, -h * 0.54);
      c.lineTo(w * 0.24, -h * 0.54); c.lineTo(w * 0.34, -h * 0.3); c.closePath();
    });
    shape(ctx, on ? (o.pc || '#ffd98a') : '#2c3358', (c) => c.rect(-w * 0.19, -h * 0.5, w * 0.38, h * 0.17), false);
    shape(ctx, o.c, (c) => {
      c.moveTo(-w * 0.42, -h * 0.54); c.lineTo(0, -h * 0.68); c.lineTo(w * 0.42, -h * 0.54); c.closePath();
    });
  },
  sign(ctx, o) {
    const w = o.s; const h = w * 0.78;
    shadow(ctx, w, h / 2 + 16);
    line(ctx, -w * 0.3, h * 0.1, -w * 0.3, h / 2 + 16, '#5e4020', 4);
    line(ctx, w * 0.3, h * 0.1, w * 0.3, h / 2 + 16, '#5e4020', 4);
    shape(ctx, o.c, (c) => c.rect(-w / 2, -h / 2, w, h * 0.72));
    ctx.save(); ctx.strokeStyle = 'rgba(255,240,200,.55)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h * 0.72 - 8); ctx.restore();
    ctx.save();
    ctx.font = `bold ${Math.max(11, w * 0.2)}px Georgia, serif`;
    ctx.fillStyle = '#f7ebcb'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.text || '', 0, -h * 0.13);
    ctx.restore();
  },
  stall(ctx, o) {
    const w = o.s; const h = w * 0.86;
    shadow(ctx, w, h / 2);
    line(ctx, -w * 0.44, -h * 0.1, -w * 0.44, h / 2, '#5e4020', 5);
    line(ctx, w * 0.44, -h * 0.1, w * 0.44, h / 2, '#5e4020', 5);
    // Striped awning.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-w * 0.56, -h * 0.14); ctx.lineTo(-w * 0.4, -h * 0.52);
    ctx.lineTo(w * 0.4, -h * 0.52); ctx.lineTo(w * 0.56, -h * 0.14);
    ctx.closePath(); ctx.clip();
    const stripes = 7;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? o.c : (o.pc || '#f3e5c3');
      ctx.fillRect(-w * 0.56 + (i * w * 1.12) / stripes, -h * 0.56, (w * 1.12) / stripes + 1, h * 0.46);
    }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-w * 0.56, -h * 0.14); ctx.lineTo(-w * 0.4, -h * 0.52);
    ctx.lineTo(w * 0.4, -h * 0.52); ctx.lineTo(w * 0.56, -h * 0.14);
    ctx.stroke(); ctx.restore();
    // Scalloped awning edge.
    for (let i = 0; i < 7; i++) {
      dot(ctx, -w * 0.48 + i * w * 0.16, -h * 0.13, w * 0.055, i % 2 === 0 ? o.c : (o.pc || '#f3e5c3'));
    }
    if (o.text) {
      // Lettering on a parchment plaque so it reads over the stripes.
      ctx.save();
      ctx.font = `bold ${Math.max(10, w * 0.115)}px Georgia, serif`;
      const tw = ctx.measureText(o.text).width + 18;
      ctx.beginPath();
      ctx.roundRect(-tw / 2, -h * 0.33 - 11, tw, 22, 6);
      ctx.fillStyle = '#f7ebcb'; ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,30,.65)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#33270d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(o.text, 0, -h * 0.33 + 1);
      ctx.restore();
    }
    // Counter with goods.
    shape(ctx, '#7a5630', (c) => c.rect(-w * 0.46, h * 0.14, w * 0.92, h * 0.36));
    line(ctx, -w * 0.46, h * 0.14, w * 0.46, h * 0.14, '#a97c46', 5);
    const goods = ['#e4574d', '#e0a83c', '#7fc97f', '#e58bb1', '#57c4b8', '#f3e5c3'];
    goods.forEach((g, i) => {
      dot(ctx, -w * 0.34 + i * w * 0.135, h * 0.06, w * 0.055, g);
      dot(ctx, -w * 0.34 + i * w * 0.135 + 4, h * 0.0, w * 0.045, goods[(i + 2) % goods.length]);
    });
  },
  lantern(ctx, o) {
    const w = o.s; const h = w * 1.24;
    line(ctx, 0, -h * 0.78, 0, -h / 2, 'rgba(36,31,61,.8)', 1.6);
    glow(ctx, 0, 0, w * 1.05, 'rgba(255,190,110,.45)');
    shape(ctx, o.c, (c) => c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2));
    ctx.save(); ctx.strokeStyle = 'rgba(90,40,20,.45)'; ctx.lineWidth = 1.4;
    [-0.55, -0.28, 0, 0.28, 0.55].forEach((f) => {
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.abs(f) * w + 2, h / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
    shape(ctx, o.pc || '#ffd98a', (c) => c.rect(-w * 0.2, -h * 0.58, w * 0.4, h * 0.12), false);
    shape(ctx, o.pc || '#ffd98a', (c) => c.rect(-w * 0.2, h * 0.46, w * 0.4, h * 0.12), false);
    line(ctx, 0, h * 0.58, 0, h * 0.82, o.pc || '#ffd98a', 2.4);
  },
  bunting(ctx, o) {
    const w = o.s;
    ctx.save();
    ctx.strokeStyle = 'rgba(36,31,61,.75)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -14);
    ctx.quadraticCurveTo(0, 22, w / 2, -14);
    ctx.stroke();
    const cols = [o.c, o.pc || '#ffd98a', '#57c4b8', '#e58bb1', '#f3e5c3'];
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = -w / 2 + t * w;
      const y = -14 + 36 * (1 - Math.pow(2 * t - 1, 2)) * 0.5 + 18 * t * (1 - t) * 2 - 4;
      const col = o.flip ? cols[(n - 1 - i) % cols.length] : cols[i % cols.length];
      shape(ctx, col, (c) => {
        c.moveTo(x - 9, y); c.lineTo(x + 9, y); c.lineTo(x, y + 20); c.closePath();
      });
    }
    ctx.restore();
  },
  cart(ctx, o) {
    const w = o.s; const h = w * 0.72;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => c.rect(-w * 0.46, -h * 0.34, w * 0.92, h * 0.52));
    ctx.save(); ctx.strokeStyle = 'rgba(60,40,16,.6)'; ctx.lineWidth = 2;
    [-0.14, 0.02].forEach((f) => {
      ctx.beginPath(); ctx.moveTo(-w * 0.46, h * f); ctx.lineTo(w * 0.46, h * f); ctx.stroke();
    });
    ctx.restore();
    // Load: sacks and parcels, one in the accent colour.
    dot(ctx, -w * 0.26, -h * 0.42, w * 0.15, '#c9b18a');
    dot(ctx, w * 0.02, -h * 0.48, w * 0.16, o.pc || '#c8503f');
    dot(ctx, w * 0.3, -h * 0.4, w * 0.14, '#a8c8a0');
    line(ctx, w * 0.46, -h * 0.1, w * 0.66, h * 0.14, '#5e4020', 4);
    [-w * 0.3, w * 0.3].forEach((x) => {
      shape(ctx, '#4a3421', (c) => c.arc(x, h * 0.34, w * 0.14, 0, Math.PI * 2));
      dot(ctx, x, h * 0.34, w * 0.05, '#d8b26a');
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.4;
        line(ctx, x, h * 0.34, x + Math.cos(a) * w * 0.13, h * 0.34 + Math.sin(a) * w * 0.13, '#c9a86a', 1.8);
      }
    });
  },
  umbrella(ctx, o) {
    const w = o.s; const h = w * 0.9;
    shadow(ctx, w, h / 2);
    line(ctx, 0, -h * 0.3, 0, h / 2, '#5e4020', 3.5);
    ctx.save();
    ctx.beginPath(); ctx.arc(0, -h * 0.08, w / 2, Math.PI, 0); ctx.closePath(); ctx.clip();
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? o.c : (o.pc || '#f3e5c3');
      ctx.fillRect(-w / 2 + (i * w) / stripes, -h * 0.62, w / stripes + 1, h * 0.56);
    }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -h * 0.08, w / 2, Math.PI, 0); ctx.stroke(); ctx.restore();
    for (let i = 0; i < 6; i++) {
      dot(ctx, -w * 0.42 + i * w * 0.168, -h * 0.07, w * 0.045, i % 2 === 0 ? o.c : (o.pc || '#f3e5c3'));
    }
    dot(ctx, 0, -h * 0.6, 3.4, '#d8b26a');
  },
  gift(ctx, o) {
    const w = o.s; const h = w * 0.92;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => c.rect(-w * 0.42, -h * 0.28, w * 0.84, h * 0.78));
    shape(ctx, o.c, (c) => c.rect(-w * 0.48, -h * 0.46, w * 0.96, h * 0.2));
    // Ribbon and bow: the only part that changes.
    ctx.fillStyle = o.pc || '#ffd98a';
    ctx.fillRect(-w * 0.09, -h * 0.46, w * 0.18, h * 0.96);
    ctx.fillRect(-w * 0.48, -h * 0.4, w * 0.96, h * 0.09);
    shape(ctx, o.pc || '#ffd98a', (c) => c.ellipse(-w * 0.16, -h * 0.56, w * 0.16, h * 0.1, -0.5, 0, Math.PI * 2));
    shape(ctx, o.pc || '#ffd98a', (c) => c.ellipse(w * 0.16, -h * 0.56, w * 0.16, h * 0.1, 0.5, 0, Math.PI * 2));
  },
  pine(ctx, o) {
    const w = o.s; const h = w * 1.7;
    shadow(ctx, w, h / 2);
    shape(ctx, '#5e4020', (c) => c.rect(-w * 0.07, h * 0.28, w * 0.14, h * 0.22));
    const tiers = [[0.52, 0.34], [0.42, 0.02], [0.3, -0.3]];
    tiers.forEach(([half, y]) => {
      shape(ctx, o.c, (c) => {
        c.moveTo(-w * half, h * y + h * 0.2);
        c.lineTo(0, h * y - h * 0.24);
        c.lineTo(w * half, h * y + h * 0.2);
        c.closePath();
      });
    });
    if (o.variant === 'decorated') {
      const baubles = [[-0.2, 0.18], [0.16, 0.06], [-0.1, -0.08], [0.12, -0.2], [0, 0.3], [-0.26, 0.36], [0.24, 0.3]];
      baubles.forEach((p) => dot(ctx, p[0] * w, p[1] * h, Math.max(3, w * 0.035), o.pc || '#ffd98a'));
      ctx.save(); ctx.translate(0, -h * 0.56);
      painters.star(ctx, { s: w * 0.24, c: '#ffe9b0' });
      ctx.restore();
    }
  },
  tree(ctx, o) {
    const w = o.s; const h = w * 1.25;
    shadow(ctx, w, h / 2);
    shape(ctx, o.pc || '#5e4020', (c) => {
      c.moveTo(-w * 0.09, h / 2); c.lineTo(-w * 0.05, -h * 0.05);
      c.lineTo(w * 0.05, -h * 0.05); c.lineTo(w * 0.09, h / 2); c.closePath();
    });
    line(ctx, 0, -h * 0.02, -w * 0.3, -h * 0.26, o.pc || '#5e4020', 5);
    line(ctx, 0, -h * 0.02, w * 0.3, -h * 0.3, o.pc || '#5e4020', 5);
    const blobs = [[0, -0.34, 0.34], [-0.28, -0.18, 0.26], [0.28, -0.2, 0.27], [-0.12, -0.44, 0.24], [0.16, -0.46, 0.22]];
    blobs.forEach((b) => shape(ctx, o.c, (c) => c.arc(b[0] * w, b[1] * h, b[2] * w, 0, Math.PI * 2)));
    ctx.save(); ctx.globalAlpha = 0.35;
    blobs.forEach((b) => dot(ctx, b[0] * w - b[2] * w * 0.3, b[1] * h - b[2] * w * 0.3, b[2] * w * 0.45, '#ffffff'));
    ctx.restore();
    if (o.variant === 'hollow') {
      shape(ctx, '#3a2a16', (c) => {
        c.moveTo(-w * 0.11, h / 2); c.lineTo(-w * 0.11, h * 0.22);
        c.quadraticCurveTo(0, h * 0.1, w * 0.11, h * 0.22); c.lineTo(w * 0.11, h / 2); c.closePath();
      });
      windows(ctx, [[w * 0.2, h * 0.18]], o.lit ?? 1, 9, 12);
    }
  },
  owl(ctx, o) {
    const w = o.s; const h = w * 1.15;
    shape(ctx, o.c, (c) => c.ellipse(0, 0, w * 0.42, h / 2, 0, 0, Math.PI * 2));
    shape(ctx, o.c, (c) => {
      c.moveTo(-w * 0.34, -h * 0.34); c.lineTo(-w * 0.4, -h * 0.58); c.lineTo(-w * 0.1, -h * 0.44); c.closePath();
    });
    shape(ctx, o.c, (c) => {
      c.moveTo(w * 0.34, -h * 0.34); c.lineTo(w * 0.4, -h * 0.58); c.lineTo(w * 0.1, -h * 0.44); c.closePath();
    });
    shape(ctx, o.pc || '#f3e5c3', (c) => c.ellipse(0, h * 0.16, w * 0.26, h * 0.3, 0, 0, Math.PI * 2), false);
    // Head-turn difference: the face shifts to one side when flipped.
    const fx = o.flip ? w * 0.14 : 0;
    dot(ctx, fx - w * 0.15, -h * 0.24, w * 0.13, '#f7ebcb');
    dot(ctx, fx + w * 0.15, -h * 0.24, w * 0.13, '#f7ebcb');
    dot(ctx, fx - w * 0.15, -h * 0.24, w * 0.055, '#241f3d');
    dot(ctx, fx + w * 0.15, -h * 0.24, w * 0.055, '#241f3d');
    shape(ctx, '#e0a83c', (c) => {
      c.moveTo(fx - 4, -h * 0.13); c.lineTo(fx + 4, -h * 0.13); c.lineTo(fx, -h * 0.05); c.closePath();
    }, false);
    line(ctx, -w * 0.2, h * 0.52, w * 0.2, h * 0.52, '#5e4020', 3.5);
  },
  mushroom(ctx, o) {
    const w = o.s; const h = w * 1.05;
    shadow(ctx, w, h / 2);
    shape(ctx, '#f3e5c3', (c) => {
      c.moveTo(-w * 0.16, h / 2); c.quadraticCurveTo(-w * 0.12, 0, -w * 0.08, -h * 0.12);
      c.lineTo(w * 0.08, -h * 0.12);
      c.quadraticCurveTo(w * 0.12, 0, w * 0.16, h / 2); c.closePath();
    });
    shape(ctx, o.c, (c) => {
      c.moveTo(-w / 2, -h * 0.08);
      c.quadraticCurveTo(0, -h * 0.78, w / 2, -h * 0.08);
      c.quadraticCurveTo(0, h * 0.06, -w / 2, -h * 0.08);
      c.closePath();
    });
    // Spots are the part that can change colour.
    dot(ctx, -w * 0.24, -h * 0.3, w * 0.09, o.pc || '#f3e5c3');
    dot(ctx, w * 0.1, -h * 0.42, w * 0.11, o.pc || '#f3e5c3');
    dot(ctx, w * 0.3, -h * 0.2, w * 0.07, o.pc || '#f3e5c3');
    dot(ctx, -w * 0.02, -h * 0.18, w * 0.06, o.pc || '#f3e5c3');
  },
  fence(ctx, o) {
    const w = o.s; const h = 34;
    ctx.save(); ctx.strokeStyle = o.c; ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-w / 2, -6); ctx.lineTo(w / 2, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w / 2, 8); ctx.lineTo(w / 2, 8); ctx.stroke();
    ctx.restore();
    const n = Math.max(4, Math.round(w / 26));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i * w) / (n - 1);
      shape(ctx, o.c, (c) => {
        c.moveTo(x - 5, h / 2); c.lineTo(x - 5, -h / 2 + 6);
        c.lineTo(x, -h / 2); c.lineTo(x + 5, -h / 2 + 6); c.lineTo(x + 5, h / 2); c.closePath();
      });
    }
  },
  flower(ctx, o) {
    const w = o.s;
    line(ctx, 0, w * 0.7, 0, 0, '#3f7d4f', 2.6);
    shape(ctx, '#3f7d4f', (c) => c.ellipse(-w * 0.18, w * 0.42, w * 0.2, w * 0.09, -0.6, 0, Math.PI * 2), false);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      shape(ctx, o.c, (c) => c.ellipse(Math.cos(a) * w * 0.26, Math.sin(a) * w * 0.26 - w * 0.1, w * 0.2, w * 0.13, a, 0, Math.PI * 2), false);
    }
    dot(ctx, 0, -w * 0.1, w * 0.15, '#ffd98a');
  },
  kite(ctx, o) {
    const w = o.s; const h = w * 1.2;
    shape(ctx, o.c, (c) => {
      c.moveTo(0, -h / 2); c.lineTo(w / 2, -h * 0.08); c.lineTo(0, h * 0.34); c.lineTo(-w / 2, -h * 0.08); c.closePath();
    });
    line(ctx, 0, -h / 2, 0, h * 0.34, 'rgba(36,31,61,.5)', 1.6);
    line(ctx, -w / 2, -h * 0.08, w / 2, -h * 0.08, 'rgba(36,31,61,.5)', 1.6);
    // Tail bows are the part that changes.
    ctx.save(); ctx.strokeStyle = 'rgba(36,31,61,.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, h * 0.34);
    ctx.quadraticCurveTo(w * 0.3, h * 0.6, w * 0.1, h * 0.92); ctx.stroke(); ctx.restore();
    [[0.12, 0.52], [0.22, 0.7], [0.14, 0.88]].forEach((p) => {
      shape(ctx, o.pc || '#ffd98a', (c) => {
        c.moveTo(p[0] * w - 6, p[1] * h); c.lineTo(p[0] * w + 6, p[1] * h);
        c.lineTo(p[0] * w, p[1] * h + 7); c.closePath();
      }, false);
    });
  },
  snowman(ctx, o) {
    const w = o.s; const h = w * 1.35;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => c.arc(0, h * 0.24, w * 0.44, 0, Math.PI * 2));
    shape(ctx, o.c, (c) => c.arc(0, -h * 0.2, w * 0.31, 0, Math.PI * 2));
    // Twig arms.
    line(ctx, -w * 0.36, h * 0.08, -w * 0.68, -h * 0.14, '#5e4020', 3.4);
    line(ctx, w * 0.36, h * 0.08, w * 0.68, -h * 0.2, '#5e4020', 3.4);
    line(ctx, -w * 0.6, -h * 0.08, -w * 0.72, -h * 0.2, '#5e4020', 2.4);
    // Scarf: the only part that changes colour.
    ctx.save(); ctx.strokeStyle = o.pc || '#c8503f'; ctx.lineWidth = w * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -h * 0.02, w * 0.28, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.22, h * 0.1); ctx.lineTo(w * 0.34, h * 0.42); ctx.stroke();
    ctx.restore();
    dot(ctx, -w * 0.1, -h * 0.26, 2.8, '#241f3d');
    dot(ctx, w * 0.1, -h * 0.26, 2.8, '#241f3d');
    shape(ctx, '#e07a2c', (c) => {
      c.moveTo(0, -h * 0.2); c.lineTo(w * 0.3, -h * 0.15); c.lineTo(0, -h * 0.12); c.closePath();
    }, false);
    dot(ctx, 0, h * 0.18, 3, '#241f3d');
    dot(ctx, 0, h * 0.32, 3, '#241f3d');
    // Top hat.
    shape(ctx, '#332e4a', (c) => c.rect(-w * 0.24, -h * 0.52, w * 0.48, h * 0.2));
    shape(ctx, '#332e4a', (c) => c.ellipse(0, -h * 0.33, w * 0.36, w * 0.07, 0, 0, Math.PI * 2));
  },
  clocktower(ctx, o) {
    const w = o.s; const h = w * 2.5;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => c.rect(-w * 0.34, -h * 0.28, w * 0.68, h * 0.78));
    ctx.save(); ctx.strokeStyle = 'rgba(36,31,61,.35)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const y = -h * 0.14 + i * h * 0.14;
      ctx.beginPath(); ctx.moveTo(-w * 0.34, y); ctx.lineTo(w * 0.34, y); ctx.stroke();
    }
    ctx.restore();
    shape(ctx, o.pc || '#4a3d63', (c) => {
      c.moveTo(-w * 0.46, -h * 0.28); c.lineTo(0, -h * 0.58); c.lineTo(w * 0.46, -h * 0.28); c.closePath();
    });
    dot(ctx, 0, -h * 0.6, 4, '#ffd98a');
    // Clock face; the hour hand is the difference.
    glow(ctx, 0, -h * 0.1, w * 0.55, 'rgba(255,233,176,.4)');
    shape(ctx, '#f7ebcb', (c) => c.arc(0, -h * 0.1, w * 0.27, 0, Math.PI * 2));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      dot(ctx, Math.cos(a) * w * 0.21, -h * 0.1 + Math.sin(a) * w * 0.21, 1.8, '#4a3d63');
    }
    const hour = parseInt(o.text || '7', 10) || 7;
    const ha = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    line(ctx, 0, -h * 0.1, Math.cos(ha) * w * 0.15, -h * 0.1 + Math.sin(ha) * w * 0.15, '#33270d', 4);
    line(ctx, 0, -h * 0.1, w * 0.05, -h * 0.1 - w * 0.2, '#33270d', 3);
    dot(ctx, 0, -h * 0.1, 3.4, '#c8503f');
    windows(ctx, [[0, h * 0.16], [0, h * 0.36]], o.lit ?? 2, 10, 14);
    shape(ctx, '#3a2a16', (c) => {
      c.moveTo(-w * 0.12, h / 2); c.lineTo(-w * 0.12, h * 0.34);
      c.quadraticCurveTo(0, h * 0.24, w * 0.12, h * 0.34); c.lineTo(w * 0.12, h / 2); c.closePath();
    });
  },
  fountain(ctx, o) {
    const w = o.s; const h = w * 0.72;
    shadow(ctx, w, h / 2);
    shape(ctx, '#8c9ec4', (c) => c.ellipse(0, h * 0.34, w / 2, h * 0.2, 0, 0, Math.PI * 2));
    shape(ctx, o.c, (c) => c.ellipse(0, h * 0.3, w * 0.44, h * 0.16, 0, 0, Math.PI * 2), false);
    shape(ctx, '#8c9ec4', (c) => c.rect(-w * 0.05, -h * 0.2, w * 0.1, h * 0.52));
    shape(ctx, '#8c9ec4', (c) => c.ellipse(0, -h * 0.2, w * 0.2, h * 0.09, 0, 0, Math.PI * 2));
    // Water arcs.
    ctx.save(); ctx.strokeStyle = o.pc || '#bfe0ff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    [-0.34, -0.18, 0.18, 0.34].forEach((f) => {
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.34);
      ctx.quadraticCurveTo(f * w * 0.7, -h * 0.52, f * w, h * 0.28);
      ctx.stroke();
    });
    ctx.restore();
    dot(ctx, 0, -h * 0.38, 4, o.pc || '#bfe0ff');
  },
  balloon(ctx, o) {
    const w = o.s;
    if (o.variant === 'big') {
      const h = w * 1.3;
      shape(ctx, o.c, (c) => c.ellipse(0, -h * 0.18, w / 2, h * 0.36, 0, 0, Math.PI * 2));
      // One accent stripe down the middle.
      ctx.save();
      ctx.beginPath(); ctx.ellipse(0, -h * 0.18, w / 2, h * 0.36, 0, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = o.pc || '#f3e5c3';
      ctx.fillRect(-w * 0.11, -h * 0.56, w * 0.22, h * 0.76);
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      ctx.fillRect(-w * 0.34, -h * 0.56, w * 0.1, h * 0.76);
      ctx.restore();
      line(ctx, -w * 0.3, h * 0.1, -w * 0.14, h * 0.34, '#5e4020', 2);
      line(ctx, w * 0.3, h * 0.1, w * 0.14, h * 0.34, '#5e4020', 2);
      shape(ctx, '#8a6238', (c) => c.rect(-w * 0.16, h * 0.34, w * 0.32, h * 0.2));
    } else {
      shape(ctx, o.c, (c) => c.ellipse(0, -w * 0.2, w / 2, w * 0.6, 0, 0, Math.PI * 2));
      ctx.save(); ctx.globalAlpha = 0.4;
      dot(ctx, -w * 0.18, -w * 0.42, w * 0.12, '#ffffff');
      ctx.restore();
      shape(ctx, o.c, (c) => {
        c.moveTo(-4, w * 0.38); c.lineTo(4, w * 0.38); c.lineTo(0, w * 0.5); c.closePath();
      }, false);
      ctx.save(); ctx.strokeStyle = 'rgba(36,31,61,.75)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, w * 0.5);
      ctx.quadraticCurveTo(w * 0.16, w * 0.8, 0, w * 1.05); ctx.stroke(); ctx.restore();
    }
  },
  bench(ctx, o) {
    const w = o.s; const h = w * 0.52;
    shadow(ctx, w, h / 2);
    [-0.34, -0.18].forEach((f) => {
      shape(ctx, o.c, (c) => c.rect(-w / 2, h * f, w, h * 0.13));
    });
    shape(ctx, o.c, (c) => c.rect(-w / 2, h * 0.08, w, h * 0.14));
    [-w * 0.42, w * 0.42].forEach((x) => {
      shape(ctx, o.pc || '#4a3560', (c) => c.rect(x - 4, -h * 0.42, 8, h * 0.92));
    });
  },
  windmill(ctx, o) {
    const w = o.s; const h = w * 1.7;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => {
      c.moveTo(-w * 0.3, h / 2); c.lineTo(-w * 0.17, -h * 0.24);
      c.lineTo(w * 0.17, -h * 0.24); c.lineTo(w * 0.3, h / 2); c.closePath();
    });
    shape(ctx, o.pc || '#a34a3a', (c) => {
      c.moveTo(-w * 0.24, -h * 0.24); c.lineTo(0, -h * 0.42); c.lineTo(w * 0.24, -h * 0.24); c.closePath();
    });
    windows(ctx, [[0, h * 0.02], [0, h * 0.28]], 2, 9, 12);
    // Four sails; flipping turns them the other way.
    const dir = o.flip ? -1 : 1;
    ctx.save(); ctx.translate(0, -h * 0.3);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + dir * 0.5;
      ctx.save(); ctx.rotate(a);
      shape(ctx, '#f3e5c3', (c) => c.rect(4, -w * 0.09, w * 0.52, w * 0.18));
      ctx.save(); ctx.strokeStyle = 'rgba(90,60,30,.6)'; ctx.lineWidth = 1.6;
      for (let j = 1; j < 4; j++) {
        ctx.beginPath(); ctx.moveTo(4 + j * w * 0.13, -w * 0.09);
        ctx.lineTo(4 + j * w * 0.13, w * 0.09); ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }
    dot(ctx, 0, 0, 6, '#7a5630');
    ctx.restore();
  },
  haystack(ctx, o) {
    const w = o.s; const h = w * 0.86;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => {
      c.moveTo(-w / 2, h / 2);
      c.quadraticCurveTo(-w * 0.34, -h * 0.42, 0, -h / 2);
      c.quadraticCurveTo(w * 0.34, -h * 0.42, w / 2, h / 2);
      c.closePath();
    });
    ctx.save(); ctx.strokeStyle = 'rgba(140,105,30,.65)'; ctx.lineWidth = 2;
    [-0.28, -0.1, 0.1, 0.28].forEach((f) => {
      ctx.beginPath();
      ctx.moveTo(f * w, -h * 0.4);
      ctx.quadraticCurveTo(f * w * 1.5, 0, f * w * 1.7, h * 0.44);
      ctx.stroke();
    });
    ctx.restore();
    line(ctx, 0, -h / 2, 0, -h * 0.66, '#7a5630', 3);
  },
  bridge(ctx, o) {
    const w = o.s; const h = w * 0.42;
    ctx.save();
    ctx.strokeStyle = o.c; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-w / 2, h * 0.3);
    ctx.quadraticCurveTo(0, -h * 0.55, w / 2, h * 0.3); ctx.stroke();
    ctx.strokeStyle = o.pc || '#5e4020'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-w / 2, h * 0.02);
    ctx.quadraticCurveTo(0, -h * 0.82, w / 2, h * 0.02); ctx.stroke();
    ctx.restore();
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const x = -w / 2 + t * w;
      const yTop = h * 0.02 - Math.sin(t * Math.PI) * h * 0.42;
      const yBot = h * 0.3 - Math.sin(t * Math.PI) * h * 0.42;
      line(ctx, x, yTop, x, yBot, o.pc || '#5e4020', 3);
    }
    line(ctx, -w * 0.32, h * 0.34, -w * 0.32, h * 0.62, o.pc || '#5e4020', 6);
    line(ctx, w * 0.32, h * 0.34, w * 0.32, h * 0.62, o.pc || '#5e4020', 6);
  },
  ferris(ctx, o) {
    const w = o.s; const r = w / 2;
    shadow(ctx, w * 0.8, r + 34);
    line(ctx, 0, 0, -r * 0.55, r + 34, '#4a4066', 6);
    line(ctx, 0, 0, r * 0.55, r + 34, '#4a4066', 6);
    ctx.save();
    ctx.strokeStyle = o.c; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.2;
      line(ctx, 0, 0, Math.cos(a) * r, Math.sin(a) * r, 'rgba(216,178,106,.8)', 2.2);
    }
    ctx.restore();
    // Eight cabins; only cabins 1 and 4 take the accent colour, so the
    // recolour difference touches exactly two of them.
    const cabinCols = ['#e0a83c', null, '#57c4b8', '#e58bb1', null, '#7fc97f', '#8cb4d9', '#f3e5c3'];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.2;
      const x = Math.cos(a) * r; const y = Math.sin(a) * r;
      const col = cabinCols[i] === null ? (o.pc || '#e4574d') : cabinCols[i];
      line(ctx, x, y, x, y + 9, '#4a4066', 2.4);
      shape(ctx, col, (c) => {
        c.moveTo(x - 11, y + 9); c.lineTo(x + 11, y + 9);
        c.lineTo(x + 8, y + 26); c.lineTo(x - 8, y + 26); c.closePath();
      });
      shape(ctx, '#f7ebcb', (c) => c.rect(x - 6, y + 12, 12, 8), false);
    }
    glow(ctx, 0, 0, 26, 'rgba(255,217,138,.5)');
    dot(ctx, 0, 0, 8, '#d8b26a');
    dot(ctx, 0, 0, 3.5, '#7a5a20');
  },
  carousel(ctx, o) {
    const w = o.s; const h = w * 0.94;
    shadow(ctx, w, h / 2);
    // Striped canopy.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-w * 0.54, -h * 0.18); ctx.lineTo(0, -h * 0.56); ctx.lineTo(w * 0.54, -h * 0.18);
    ctx.closePath(); ctx.clip();
    const stripes = 9;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? o.c : '#f3e5c3';
      ctx.fillRect(-w * 0.54 + (i * w * 1.08) / stripes, -h * 0.58, (w * 1.08) / stripes + 1, h * 0.42);
    }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-w * 0.54, -h * 0.18); ctx.lineTo(0, -h * 0.56); ctx.lineTo(w * 0.54, -h * 0.18);
    ctx.stroke(); ctx.restore();
    for (let i = 0; i < 9; i++) {
      dot(ctx, -w * 0.48 + i * w * 0.12, -h * 0.17, w * 0.035, i % 2 === 0 ? '#ffd98a' : '#e58bb1');
    }
    dot(ctx, 0, -h * 0.58, 5, '#ffd98a');
    // Centre drum with mirrors.
    shape(ctx, '#6d4a6e', (c) => c.rect(-w * 0.13, -h * 0.18, w * 0.26, h * 0.5));
    [-0.07, 0, 0.07].forEach((f) => {
      shape(ctx, '#bfe0ff', (c) => c.ellipse(f * w * 1.4, h * 0.02, w * 0.035, h * 0.1, 0, 0, Math.PI * 2), false);
    });
    // Three horses on poles; the middle horse takes the accent colour.
    const horseCols = ['#e8e2d2', o.pc || '#f3e5c3', '#c9a86a'];
    [-0.35, 0, 0.35].forEach((f, i) => {
      const x = f * w; const y = h * (i === 1 ? 0.12 : 0.2);
      line(ctx, x, -h * 0.16, x, h * 0.42, '#d8b26a', 3);
      ctx.save(); ctx.translate(x, y);
      if (i === 2) ctx.scale(-1, 1); // outer horses face outward
      const s = w * 0.125;
      const col = horseCols[i];
      // Galloping legs, tail, body, arched neck and head with a mane.
      line(ctx, -s * 0.62, s * 0.34, -s * 1.05, s * 0.95, col, 5.5);
      line(ctx, -s * 0.4, s * 0.42, -s * 0.55, s * 1.1, col, 5.5);
      line(ctx, s * 0.55, s * 0.36, s * 1.0, s * 0.85, col, 5.5);
      line(ctx, s * 0.38, s * 0.44, s * 0.6, s * 1.08, col, 5.5);
      ctx.save(); ctx.strokeStyle = '#7a5630'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-s * 0.95, -s * 0.25);
      ctx.quadraticCurveTo(-s * 1.45, s * 0.25, -s * 1.25, s * 0.85); ctx.stroke();
      ctx.restore();
      shape(ctx, col, (c) => c.ellipse(0, 0, s, s * 0.54, -0.1, 0, Math.PI * 2));
      shape(ctx, col, (c) => {
        c.moveTo(s * 0.45, -s * 0.42);
        c.quadraticCurveTo(s * 0.95, -s * 1.05, s * 1.3, -s * 1.12);
        c.lineTo(s * 1.62, -s * 0.82);
        c.quadraticCurveTo(s * 1.25, -s * 0.55, s * 1.05, -s * 0.3);
        c.lineTo(s * 0.8, s * 0.22);
        c.closePath();
      });
      ctx.save(); ctx.strokeStyle = '#7a5630'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s * 0.62, -s * 0.55);
      ctx.quadraticCurveTo(s * 0.95, -s * 1.0, s * 1.28, -s * 1.14); ctx.stroke();
      ctx.restore();
      dot(ctx, s * 1.34, -s * 0.92, 2.4, '#241f3d');
      // Saddle blanket and bridle.
      shape(ctx, '#c8503f', (c) => {
        c.moveTo(-s * 0.42, -s * 0.52); c.lineTo(s * 0.34, -s * 0.56);
        c.lineTo(s * 0.42, -s * 0.05); c.lineTo(-s * 0.34, 0); c.closePath();
      });
      line(ctx, s * 1.05, -s * 0.42, s * 1.5, -s * 0.78, '#c8503f', 2.6);
      ctx.restore();
    });
    shape(ctx, '#4a3560', (c) => c.ellipse(0, h * 0.42, w * 0.52, h * 0.09, 0, 0, Math.PI * 2));
  },
  tent(ctx, o) {
    const w = o.s; const h = w * 1.05;
    shadow(ctx, w, h / 2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2); ctx.lineTo(0, -h * 0.42); ctx.lineTo(w / 2, h / 2);
    ctx.closePath(); ctx.clip();
    const stripes = 7;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? o.c : '#f3e5c3';
      ctx.fillRect(-w / 2 + (i * w) / stripes, -h * 0.45, w / stripes + 1, h);
    }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2); ctx.lineTo(0, -h * 0.42); ctx.lineTo(w / 2, h / 2);
    ctx.stroke(); ctx.restore();
    // Door flap.
    shape(ctx, '#33270d', (c) => {
      c.moveTo(-w * 0.14, h / 2); c.lineTo(0, h * 0.02); c.lineTo(w * 0.14, h / 2); c.closePath();
    });
    // Flag: the only part that changes colour.
    line(ctx, 0, -h * 0.42, 0, -h * 0.62, '#5e4020', 3);
    shape(ctx, o.pc || '#ffd98a', (c) => {
      c.moveTo(0, -h * 0.62); c.lineTo(w * 0.3, -h * 0.54); c.lineTo(0, -h * 0.45); c.closePath();
    });
  },
  telescope(ctx, o) {
    const w = o.s; const h = w * 0.95;
    shadow(ctx, w, h / 2);
    line(ctx, 0, h * 0.05, -w * 0.34, h / 2, o.pc || '#7a5a20', 5);
    line(ctx, 0, h * 0.05, w * 0.34, h / 2, o.pc || '#7a5a20', 5);
    line(ctx, 0, h * 0.05, 0, h / 2, o.pc || '#7a5a20', 4);
    ctx.save(); ctx.translate(0, -h * 0.08); ctx.rotate(-0.62);
    shape(ctx, o.c, (c) => c.rect(-w * 0.5, -w * 0.1, w, w * 0.2));
    shape(ctx, '#7a5a20', (c) => c.rect(w * 0.36, -w * 0.13, w * 0.14, w * 0.26));
    shape(ctx, '#bfe0ff', (c) => c.ellipse(w * 0.5, 0, w * 0.035, w * 0.1, 0, 0, Math.PI * 2), false);
    shape(ctx, '#5e4020', (c) => c.rect(-w * 0.58, -w * 0.06, w * 0.1, w * 0.12));
    ctx.restore();
    dot(ctx, 0, h * 0.05, 6, '#7a5a20');
  },
  observatory(ctx, o) {
    const w = o.s; const h = w * 0.92;
    shadow(ctx, w, h / 2);
    shape(ctx, o.c, (c) => c.rect(-w * 0.44, h * 0.02, w * 0.88, h * 0.48));
    ctx.save(); ctx.strokeStyle = 'rgba(36,31,61,.35)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const y = h * 0.14 + i * h * 0.13;
      ctx.beginPath(); ctx.moveTo(-w * 0.44, y); ctx.lineTo(w * 0.44, y); ctx.stroke();
    }
    ctx.restore();
    // Dome with its slit open to the stars.
    shape(ctx, o.pc || '#4a5f96', (c) => c.arc(0, h * 0.04, w * 0.42, Math.PI, 0));
    ctx.save();
    ctx.beginPath(); ctx.arc(0, h * 0.04, w * 0.42, Math.PI, 0); ctx.closePath(); ctx.clip();
    ctx.fillStyle = '#141c3d';
    ctx.save(); ctx.translate(w * 0.1, -h * 0.2); ctx.rotate(0.5);
    ctx.fillRect(-w * 0.07, -h * 0.34, w * 0.14, h * 0.5);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(-w * 0.4, -h * 0.4, w * 0.16, h * 0.46);
    ctx.restore();
    dot(ctx, 0, -h * 0.42, 4.5, '#ffd98a');
    windows(ctx, [[-w * 0.28, h * 0.2], [0, h * 0.2], [w * 0.28, h * 0.2], [-w * 0.28, h * 0.38]],
      o.lit ?? 3, 11, 15);
    shape(ctx, '#3a2a16', (c) => {
      c.moveTo(w * 0.16, h / 2); c.lineTo(w * 0.16, h * 0.3);
      c.quadraticCurveTo(w * 0.26, h * 0.2, w * 0.36, h * 0.3); c.lineTo(w * 0.36, h / 2); c.closePath();
    });
  },
  arch(ctx, o) {
    const w = o.s; const h = w * 1.05;
    shadow(ctx, w, h / 2);
    // Two vine pillars and the arc between them.
    [-w * 0.38, w * 0.38].forEach((x) => {
      shape(ctx, '#5e6d42', (c) => c.rect(x - w * 0.055, -h * 0.18, w * 0.11, h * 0.68));
    });
    ctx.save();
    ctx.strokeStyle = '#5e6d42'; ctx.lineWidth = w * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -h * 0.16, w * 0.38, Math.PI, 0); ctx.stroke();
    ctx.restore();
    // Leaves along the arc, blossoms in the accent colour.
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI - (i / 10) * Math.PI;
      const x = Math.cos(a) * w * 0.38;
      const y = -h * 0.16 - Math.sin(a) * w * 0.38;
      dot(ctx, x, y, w * 0.055, i % 2 === 0 ? '#3f7d4f' : '#57a05e');
      if (i % 2 === 1) dot(ctx, x + 6, y + 8, w * 0.04, o.pc || '#f3e5c3');
    }
    [-0.38, 0.38].forEach((f) => {
      for (let i = 0; i < 4; i++) {
        dot(ctx, f * w + (i % 2 === 0 ? -8 : 8), -h * 0.05 + i * h * 0.14, w * 0.045,
          i % 2 === 0 ? '#3f7d4f' : (o.pc || '#f3e5c3'));
      }
    });
    // Hanging lantern at the crown.
    line(ctx, 0, -h * 0.52, 0, -h * 0.36, 'rgba(36,31,61,.8)', 1.8);
    glow(ctx, 0, -h * 0.28, 26, 'rgba(255,217,138,.5)');
    dot(ctx, 0, -h * 0.28, 7, '#ffe9b0');
  },
};

export function paintObject(ctx, obj) {
  const painter = painters[obj.kind];
  if (!painter) return;
  ctx.save();
  ctx.translate(obj.x, obj.y);
  if (obj.flip && obj.kind !== 'owl' && obj.kind !== 'windmill' && obj.kind !== 'bunting') {
    ctx.scale(-1, 1);
  }
  painter(ctx, obj);
  ctx.restore();
}

export const PAINTER_KINDS = Object.keys(painters);
