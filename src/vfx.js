// vfx.js — Juicy Sci-Fi Toon Combat Effects (Starbursts, Onomatopoeia, Speech Bubbles, Plasma Beams, Dust)
import {
  INK, TAU, clamp, lerp,
  push, pop, translate, rotate, scale,
  shape, fillOnly, stroke, ell, rr, spline, dot, text
} from './toon.js';

export class VFXManager {
  constructor() {
    this.particles = [];
    this.bursts = [];
    this.popups = [];
    this.bubbles = [];
    this.shockwaves = [];
    this.projectiles = [];
    this.afterimages = [];
    this.flashAlpha = 0;
    this.flashCol = '#FFFFFF';
  }

  clear() {
    this.particles.length = 0;
    this.bursts.length = 0;
    this.popups.length = 0;
    this.bubbles.length = 0;
    this.shockwaves.length = 0;
    this.projectiles.length = 0;
    this.afterimages.length = 0;
    this.flashAlpha = 0;
  }

  screenFlash(col = '#FFFFFF', alpha = 0.55) {
    this.flashCol = col;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnHitBurst(x, y, col = '#FFE066', heavy = false, label = null) {
    this.bursts.push({
      x, y,
      col,
      r: heavy ? 72 : 44,
      age: 0,
      dur: heavy ? 0.28 : 0.20,
      rot: Math.random() * TAU,
      spikes: heavy ? 11 : 8,
    });

    this.shockwaves.push({
      x, y,
      col,
      r0: 14,
      r1: heavy ? 128 : 74,
      age: 0,
      dur: heavy ? 0.28 : 0.20,
    });

    const count = heavy ? 16 : 9;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (Math.random() - 0.5) * 0.5;
      const spd = (heavy ? 240 : 160) + Math.random() * (heavy ? 360 : 220);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        r: (heavy ? 7 : 4.5) + Math.random() * 4.5,
        col: i % 2 === 0 ? col : '#FFFFFF',
        age: 0,
        dur: 0.28 + Math.random() * 0.22,
        gravity: 680,
        kind: i % 3 === 0 ? 'star' : 'spark',
      });
    }

    if (label) {
      this.spawnPopup(x + (Math.random() - 0.5) * 34, y - 38, label, col, heavy ? 42 : 30);
    }
  }

  spawnBlockSpark(x, y, col = '#38BDF8', parry = false) {
    this.shockwaves.push({
      x, y, col: parry ? '#FFE066' : col,
      r0: 16, r1: parry ? 135 : 78, age: 0, dur: parry ? 0.30 : 0.18,
    });
    for (let i = 0; i < (parry ? 14 : 7); i++) {
      const a = Math.random() * TAU;
      const spd = 150 + Math.random() * 240;
      this.particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        r: 4 + Math.random() * 3.5, col: parry ? '#FFE066' : '#E0F2FE',
        age: 0, dur: 0.24 + Math.random() * 0.14, gravity: 240, kind: 'spark',
      });
    }
    this.spawnPopup(x, y - 48, parry ? 'PARRY!!' : 'TANGKIS!', parry ? '#FFE066' : '#7DD3FC', parry ? 38 : 26);
  }

  spawnDust(x, y, dir = 0, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y - Math.random() * 10,
        vx: -dir * (70 + Math.random() * 130) + (Math.random() - 0.5) * 90,
        vy: -30 - Math.random() * 90,
        r: 9 + Math.random() * 10,
        col: '#F1F5F9',
        age: 0,
        dur: 0.28 + Math.random() * 0.18,
        gravity: -40,
        kind: 'dust',
      });
    }
  }

  spawnPopup(x, y, str, col = '#FFE066', size = 34) {
    this.popups.push({
      x, y, str, col, size,
      age: 0,
      dur: 0.72,
      rot: (Math.random() - 0.5) * 0.26,
    });
  }

  spawnSpeechBubble(fighter, str, dur = 1.65) {
    // Replace existing bubble for same fighter
    this.bubbles = this.bubbles.filter(b => b.fighter !== fighter);
    this.bubbles.push({ fighter, str, age: 0, dur });
  }

  spawnProjectile(owner, x, y, facing, col, hiCol, dmg = 22) {
    this.projectiles.push({
      owner,
      x, y,
      vx: facing * 820,
      facing,
      col,
      hiCol,
      dmg,
      r: 44,
      age: 0,
      dur: 1.35,
      hit: false,
    });
  }

  spawnAfterimage(x, y, facing, col) {
    this.afterimages.push({ x, y, facing, col, age: 0, dur: 0.20 });
  }

  update(dt) {
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.8);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.dur) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].age += dt;
      if (this.bursts[i].age >= this.bursts[i].dur) this.bursts.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].age += dt;
      if (this.shockwaves[i].age >= this.shockwaves[i].dur) this.shockwaves.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.age += dt;
      p.y -= 52 * dt;
      if (p.age >= p.dur) this.popups.splice(i, 1);
    }

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      this.bubbles[i].age += dt;
      if (this.bubbles[i].age >= this.bubbles[i].dur) this.bubbles.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].age += dt;
      if (this.afterimages[i].age >= this.afterimages[i].dur) this.afterimages.splice(i, 1);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;
      pr.x += pr.vx * dt;
      // Trail sparks
      if (Math.random() < 0.65) {
        this.particles.push({
          x: pr.x - pr.facing * 26,
          y: pr.y + (Math.random() - 0.5) * 34,
          vx: -pr.facing * 120,
          vy: (Math.random() - 0.5) * 80,
          r: 5 + Math.random() * 5,
          col: Math.random() < 0.5 ? pr.col : pr.hiCol,
          age: 0, dur: 0.2, gravity: 0, kind: 'spark',
        });
      }
      if (pr.age >= pr.dur || pr.hit || pr.x < -120 || pr.x > 1400) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  drawBack() {
    // Dash afterimage speed silhouettes
    for (const a of this.afterimages) {
      const k = 1 - a.age / a.dur;
      fillOnly(ell(a.x, a.y - 115, 36, 92, 14), a.col, { boil: 0, alpha: k * 0.32 });
      stroke([[a.x - a.facing * 10, a.y - 160], [a.x - a.facing * 86, a.y - 160]], 5, { line: '#FFFFFF', alpha: k * 0.55, boil: 0 });
      stroke([[a.x - a.facing * 10, a.y - 95], [a.x - a.facing * 98, a.y - 95]], 5, { line: a.col, alpha: k * 0.65, boil: 0 });
    }
  }

  drawFront(t) {
    // Shockwave rings
    for (const s of this.shockwaves) {
      const u = s.age / s.dur;
      const r = lerp(s.r0, s.r1, 1 - (1 - u) * (1 - u));
      stroke(ell(s.x, s.y, r, r * 0.88, 22), 6 * (1 - u) + 1.5, {
        line: s.col, alpha: 1 - u, boil: 0.3,
      });
    }

    // Comic jagged impact starbursts
    for (const b of this.bursts) {
      const u = b.age / b.dur;
      const sc = u < 0.25 ? lerp(0.4, 1.15, u / 0.25) : lerp(1.15, 0.2, (u - 0.25) / 0.75);
      const pts = [];
      for (let i = 0; i < b.spikes * 2; i++) {
        const a = b.rot + (i / (b.spikes * 2)) * TAU;
        const rad = (i % 2 === 0 ? b.r : b.r * 0.38) * sc;
        pts.push([b.x + Math.cos(a) * rad, b.y + Math.sin(a) * rad]);
      }
      shape(pts, { fill: b.col, lw: 4, alpha: 1 - u * 0.6, boil: 0.2 });
      fillOnly(ell(b.x, b.y, b.r * 0.35 * sc, b.r * 0.35 * sc, 10), '#FFFFFF', { boil: 0, alpha: 1 - u });
    }

    // Sci-Fi Plasma Projectiles (Atam Turbo Mercy Wave / Aiman Void Plasma Surge!)
    for (const pr of this.projectiles) {
      push();
      translate(pr.x, pr.y);
      scale(pr.facing, 1);
      const pulse = 1 + 0.14 * Math.sin(t * 36);
      // Long energy comet tail
      shape(spline([
        [-120, 0], [-42, -34 * pulse], [28, -28 * pulse], [54, 0],
        [28, 28 * pulse], [-42, 34 * pulse],
      ]), { fill: pr.col, lw: 5, boil: 0.5 });
      fillOnly(spline([
        [-75, 0], [-20, -18 * pulse], [24, -14 * pulse], [40, 0],
        [24, 14 * pulse], [-20, 18 * pulse],
      ]), pr.hiCol, { boil: 0.3 });
      fillOnly(ell(14, 0, 16, 12, 12), '#FFFFFF', { boil: 0 });
      pop();
    }

    // Particles (sparks, dust clouds, comic stars)
    for (const p of this.particles) {
      const k = 1 - p.age / p.dur;
      if (p.kind === 'dust') {
        shape(ell(p.x, p.y, p.r * (1.2 - k * 0.3), p.r * 0.85, 10), {
          fill: p.col, lw: 2.5, alpha: k * 0.65, boil: 0.2,
        });
      } else if (p.kind === 'star') {
        const pts = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + p.age * 8;
          const rad = (i % 2 === 0 ? p.r * 1.4 : p.r * 0.45) * k;
          pts.push([p.x + Math.cos(a) * rad, p.y + Math.sin(a) * rad]);
        }
        shape(pts, { fill: p.col, lw: 2.4, alpha: k, boil: 0 });
      } else {
        dot(p.x, p.y, p.r * k, p.col);
      }
    }

    // Floating Comic Onomatopoeia Popups ("BUAGH!", "DUAR!", "TANGKIS!")
    for (const popItem of this.popups) {
      const u = popItem.age / popItem.dur;
      const sc = u < 0.18 ? lerp(0.35, 1.22, u / 0.18) : (u < 0.35 ? lerp(1.22, 1.0, (u - 0.18) / 0.17) : 1.0);
      const alpha = u > 0.72 ? clamp(1 - (u - 0.72) / 0.28) : 1;
      push();
      translate(popItem.x, popItem.y);
      rotate(popItem.rot);
      scale(sc, sc);
      text(popItem.str, 0, 0, {
        font: `900 ${popItem.size}px "Baloo 2", "Fredoka", sans-serif`,
        fill: popItem.col,
        outlineW: 9,
        outlineCol: INK,
        alpha,
      });
      pop();
    }

    // YT-Shorts Style Speech Bubbles above fighters!
    for (const b of this.bubbles) {
      const u = b.age / b.dur;
      const sc = u < 0.12 ? lerp(0.3, 1.08, u / 0.12) : (u < 0.2 ? lerp(1.08, 1.0, (u - 0.12) / 0.08) : 1.0);
      const alpha = u > 0.82 ? clamp(1 - (u - 0.82) / 0.18) : 1;
      const bx = clamp(b.fighter.x, 145, 1135);
      const by = Math.max(135, b.fighter.y - 355);
      const bw = Math.max(145, b.str.length * 13 + 38);
      push();
      translate(bx, by);
      scale(sc, sc);
      shape(rr(-bw / 2, -26, bw, 46, 18), { fill: '#FFFFFF', lw: 4.5, alpha, boil: 0.35 });
      // Bubble tail
      shape([[-10, 18], [8, 18], [-2, 34]], { fill: '#FFFFFF', lw: 4, alpha, boil: 0.2 });
      fillOnly(rr(-bw / 2 + 5, -20, bw - 10, 34, 12), '#FFFFFF', { alpha, boil: 0 });
      text(b.str, 0, -2, {
        font: '900 20px "Baloo 2", sans-serif',
        fill: INK,
        alpha,
      });
      pop();
    }

    // Full-screen impact flash overlay
    if (this.flashAlpha > 0.01) {
      fillOnly([[-200, -200], [1600, -200], [1600, 960], [-200, 960]], this.flashCol, {
        boil: 0, alpha: this.flashAlpha,
      });
    }
  }
}
