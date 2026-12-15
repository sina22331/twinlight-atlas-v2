// Juice: brass-ring pops, sparkle bursts, floating feedback text, the red
// wrong-mark X, hint quadrant pulses, and the TRUE stamp. Effects are
// timed against the game clock passed in, so staged screenshots can freeze
// them mid-animation deterministically.

import { INK, brassRing, text, SANS, rng } from './ui-kit.js';

export class Effects {
  constructor() {
    this.rings = [];    // {x, y, panel, born} in panel space, drawn on both panels
    this.sparks = [];   // {x, y, vx, vy, born, life, color} screen space
    this.floats = [];   // {x, y, str, born, color} screen space
    this.wrongMark = null; // {x, y, panel, born} panel space
    this.hintPulse = null; // {x, y, label, born} panel space quadrant centre
    this.stampAt = null;
    this.rand = rng(4242);
  }

  clear() {
    this.rings = []; this.sparks = []; this.floats = [];
    this.wrongMark = null; this.hintPulse = null; this.stampAt = null;
  }

  found(x, y, now, screenX, screenY) {
    this.rings.push({ x, y, born: now });
    for (let i = 0; i < 16; i++) {
      const a = this.rand() * Math.PI * 2;
      const sp = 34 + this.rand() * 90;
      this.sparks.push({
        x: screenX, y: screenY,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 42,
        born: now, life: 0.65 + this.rand() * 0.4,
        color: ['#f0cd8a', '#ffe9b0', '#57c4b8', '#e58bb1'][i % 4],
      });
    }
    this.floats.push({ x: screenX, y: screenY - 34, str: '+1 FOUND', born: now, color: INK.brassBright });
  }

  wrong(x, y, panel, now) {
    this.wrongMark = { x, y, panel, born: now };
  }

  hint(x, y, label, now) {
    this.hintPulse = { x, y, label, born: now };
  }

  stamp(now) { this.stampAt = now; }

  // Rings for every found difference, with a pop for the newest.
  drawRings(ctx, panelX, panelY, foundDiffs, posOf, now) {
    for (const diff of foundDiffs) {
      const p = posOf(diff);
      const ring = this.rings.find((r) => Math.hypot(r.x - p.x, r.y - p.y) < 2);
      let pulse = 0;
      if (ring) {
        const age = now - ring.born;
        if (age < 0.45) pulse = Math.sin((age / 0.45) * Math.PI) * 9;
      }
      brassRing(ctx, panelX + p.x, panelY + p.y, Math.max(24, diff.r * 0.82), pulse);
    }
  }

  drawWrong(ctx, panels, now) {
    if (!this.wrongMark) return;
    const age = now - this.wrongMark.born;
    if (age > 0.85) { this.wrongMark = null; return; }
    const panel = panels[this.wrongMark.panel];
    if (!panel) return;
    const x = panel.x + this.wrongMark.x;
    const y = panel.y + this.wrongMark.y;
    const fade = age < 0.6 ? 1 : 1 - (age - 0.6) / 0.25;
    const r = 15 + Math.sin(Math.min(1, age / 0.18) * Math.PI * 0.5) * 3;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = INK.red;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
    ctx.stroke();
    ctx.restore();
  }

  // The hint lantern pulses over the quarter hiding one difference,
  // labelled so the player knows exactly what the glow means.
  drawHint(ctx, panels, panelW, panelH, now) {
    if (!this.hintPulse) return;
    const age = now - this.hintPulse.born;
    if (age > 2.4) { this.hintPulse = null; return; }
    const qx = this.hintPulse.x < panelW / 2 ? 0 : panelW / 2;
    const qy = this.hintPulse.y < panelH / 2 ? 0 : panelH / 2;
    const pulse = 0.5 + 0.5 * Math.sin(age * 6.2);
    const fade = age > 2 ? (2.4 - age) / 0.4 : 1;
    for (const panel of panels) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = `rgba(255,205,110,${0.1 + pulse * 0.13})`;
      ctx.fillRect(panel.x + qx, panel.y + qy, panelW / 2, panelH / 2);
      ctx.strokeStyle = `rgba(240,205,138,${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.strokeRect(panel.x + qx + 3, panel.y + qy + 3, panelW / 2 - 6, panelH / 2 - 6);
      ctx.restore();
    }
    const panel = panels[0];
    const lx = panel.x + qx + panelW / 4;
    const ly = panel.y + qy + (qy === 0 ? 26 : panelH / 2 - 16);
    ctx.save();
    ctx.globalAlpha = fade;
    const label = `HINT · ${this.hintPulse.label}`;
    ctx.font = `bold 14px ${SANS}`;
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(20,16,48,.88)';
    ctx.beginPath();
    ctx.roundRect(lx - w / 2, ly - 15, w, 28, 14);
    ctx.fill();
    ctx.strokeStyle = INK.brass; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
    text(ctx, label, lx, ly + 1, 14, INK.brassBright,
      { align: 'center', baseline: 'middle', weight: 'bold', font: SANS });
  }

  drawSparksAndFloats(ctx, now) {
    this.sparks = this.sparks.filter((s) => now - s.born < s.life);
    for (const s of this.sparks) {
      const age = now - s.born;
      const x = s.x + s.vx * age;
      const y = s.y + s.vy * age + 130 * age * age;
      ctx.save();
      ctx.globalAlpha = 1 - age / s.life;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(x, y, 3.2 * (1 - age / s.life) + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.floats = this.floats.filter((f) => now - f.born < 1.25);
    for (const f of this.floats) {
      const age = now - f.born;
      ctx.save();
      ctx.globalAlpha = age < 0.85 ? 1 : 1 - (age - 0.85) / 0.4;
      ctx.shadowColor = 'rgba(0,0,0,.7)';
      ctx.shadowBlur = 6;
      text(ctx, f.str, f.x, Math.max(146, f.y - age * 38), 19, f.color,
        { align: 'center', weight: 'bold', font: SANS, spacing: 1 });
      ctx.restore();
    }
  }

  // The big TRUE stamp that lands when a page is finished.
  drawStamp(ctx, cx, cy, now) {
    if (this.stampAt === null) return;
    const age = now - this.stampAt;
    const scale = age < 0.22 ? 2.1 - (age / 0.22) * 1.1 : 1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.scale(scale, scale);
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = INK.red;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-118, -42, 236, 84, 12);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-108, -33, 216, 66, 9);
    ctx.stroke();
    text(ctx, 'TRUE', 0, 4, 52, INK.red,
      { align: 'center', baseline: 'middle', weight: 'bold', font: SANS, spacing: 8 });
    ctx.restore();
  }
}
