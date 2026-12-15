// Input: pointer (mouse and touch share one path), the brass keyboard
// cursor, and the shortcut keys. Hit zones are rebuilt every frame by the
// drawing code; input just asks which zone a point landed in, topmost first.

import { PANELS } from './ui-panels.js';
import { PANEL_W, PANEL_H } from './scene-render.js';
import { clamp } from './ui-kit.js';

export class Input {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks; // { zones(), onAction(id), onMark(panel, px, py), onInteract() }
    this.mouse = { x: 0, y: 0, panel: null, px: 250, py: 246 };
    this.cursor = { panel: 0, x: 250, y: 246, visible: false };
    this.shiftHeld = false;
    this.bind();
  }

  toGame(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  updateMouse(point) {
    this.mouse.x = point.x;
    this.mouse.y = point.y;
    this.mouse.panel = null;
    PANELS.forEach((panel, i) => {
      if (point.x >= panel.x && point.x <= panel.x + PANEL_W &&
          point.y >= panel.y && point.y <= panel.y + PANEL_H) {
        this.mouse.panel = i;
        this.mouse.px = point.x - panel.x;
        this.mouse.py = point.y - panel.y;
      }
    });
  }

  bind() {
    this.canvas.addEventListener('pointermove', (event) => {
      this.updateMouse(this.toGame(event));
    });
    this.canvas.addEventListener('pointerdown', (event) => {
      this.hooks.onInteract();
      const point = this.toGame(event);
      this.updateMouse(point);
      const zones = this.hooks.zones();
      // Topmost zone wins: overlays draw last, so search in reverse.
      for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i];
        if (point.x >= z.x && point.x <= z.x + z.w && point.y >= z.y && point.y <= z.y + z.h) {
          this.hooks.onAction(z.id);
          return;
        }
      }
      if (this.mouse.panel !== null) {
        this.cursor.visible = false;
        this.hooks.onMark(this.mouse.panel, this.mouse.px, this.mouse.py);
      }
    });

    window.addEventListener('keydown', (event) => {
      const key = event.key;
      if (key === 'Shift') { this.shiftHeld = true; return; }
      const step = event.shiftKey ? 6 : 18;
      const move = (dx, dy) => {
        this.cursor.visible = true;
        this.cursor.x = clamp(this.cursor.x + dx, 8, PANEL_W - 8);
        this.cursor.y = clamp(this.cursor.y + dy, 8, PANEL_H - 8);
        // Keep the magnifier lenses following the keyboard cursor too.
        const panel = PANELS[this.cursor.panel];
        this.mouse.panel = this.cursor.panel;
        this.mouse.px = this.cursor.x;
        this.mouse.py = this.cursor.y;
        this.mouse.x = panel.x + this.cursor.x;
        this.mouse.y = panel.y + this.cursor.y;
      };
      switch (key) {
        case 'ArrowLeft': move(-step, 0); event.preventDefault(); break;
        case 'ArrowRight': move(step, 0); event.preventDefault(); break;
        case 'ArrowUp': move(0, -step); event.preventDefault(); break;
        case 'ArrowDown': move(0, step); event.preventDefault(); break;
        case 'Tab':
          this.cursor.panel = this.cursor.panel === 0 ? 1 : 0;
          this.cursor.visible = true;
          move(0, 0);
          event.preventDefault();
          break;
        case 'Enter':
        case ' ':
          this.hooks.onInteract();
          if (this.cursor.visible) {
            this.hooks.onMark(this.cursor.panel, this.cursor.x, this.cursor.y);
          } else {
            this.hooks.onAction('confirm');
          }
          event.preventDefault();
          break;
        case 'h': case 'H': this.hooks.onInteract(); this.hooks.onAction('hint'); break;
        case 'i': case 'I': this.hooks.onAction('inspect'); break;
        case 'm': case 'M': this.hooks.onAction('magnifier'); break;
        case 'p': case 'P': this.hooks.onAction('pause'); break;
        case 'r': case 'R': this.hooks.onAction('restart'); break;
        case 'Escape': this.hooks.onAction('escape'); break;
        default: break;
      }
    });
    window.addEventListener('keyup', (event) => {
      if (event.key === 'Shift') this.shiftHeld = false;
    });
  }
}
