// vfx.js — Juicy Sci-Fi Toon Combat VFX v2
// Supports Cap Boomerang, Void Orbital Laser Beam, Void Blink Rings, Starbursts, Slash Arcs, Speech Bubbles & Dust!
import {
  INK, TAU, clamp, lerp,
  push, pop, translate, rotate, scale,
  shape, fillOnly, stroke, ell, rr, rect, spline, dot, text
} from './toon.js';

export class VFXManager {
  constructor() {
    this.particles = [];
    this.bursts = [];
    this.popups = [];
    this.bubbles = [];
    this.shockwaves = [];
    this.projectiles = [];
    this.beams = [];
    this.slashes = [];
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
    this.beams.length = 0;
    this.slashes.length = 0;
    this.afterimages.length = 0;
    this.flashAlpha = 0;
  }

  screenFlash(col = '#FFFFFF', alpha = 0.55) {
    this.flashCol = col;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnHitBurst(x, y, col = '#FFE066', heavy = false, label = null) {
    this.bursts.push({
      x, y, col,
      r: heavy ? 78 : 46,
      age: 0,
      dur: heavy ? 0.30 : 0.20,
      rot: Math.random() * TAU,
      spikes: heavy ? 11 : 8,
    });
    this.shockwaves.push({
      x, y, col,
      r0: 14, r1: heavy ? 140 : 78, age: 0, dur: heavy ? 0.30 : 0.20,
    });
    const count = heavy ? 18 : 9;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (Math.random() - 0.5) * 0.5;
      const spd = (heavy ? 260 : 160) + Math.random() * (heavy ? 360 : 220);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        r: (heavy ? 7 : 4.5) + Math.random() * 4.5,
        col: i % 2 === 0 ? col : '#FFFFFF',
        age: 0, dur: 0.28 + Math.random() * 0.24, gravity: 680,
        kind: i % 3 === 0 ? 'star' : 'spark',
      });
    }
    if (label) {
      this.spawnPopup(x + (Math.random() - 0.5) * 34, y - 40, label, col, heavy ? 44 : 30);
    }
  }

  spawnSlashArc(x, y, facing, col = '#38BDF8', hiCol = '#C084FC') {
    this.slashes.push({ x, y, facing, col, hiCol, age: 0, dur: 0.22 });
  }

  spawnVoidBlink(x, y) {
    this.shockwaves.push({ x, y: y - 125, col: '#A855F7', r0: 18, r1: 120, age: 0, dur: 0.28 });
    this.shockwaves.push({ x, y: y - 125, col: '#38BDF8', r0: 6, r1: 84, age: 0, dur: 0.22 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      this.particles.push({
        x: x + Math.cos(a) * 24, y: y - 125 + Math.sin(a) * 60,
        vx: Math.cos(a) * 210, vy: Math.sin(a) * 210,
        r: 6 + Math.random() * 4, col: i % 2 ? '#38BDF8' : '#C084FC',
        age: 0, dur: 0.30, gravity: 0, kind: 'star',
      });
    }
  }

  spawnBlockSpark(x, y, col = '#38BDF8', parry = false) {
    this.shockwaves.push({
      x, y, col: parry ? '#FFE066' : col,
      r0: 16, r1: parry ? 142 : 80, age: 0, dur: parry ? 0.30 : 0.18,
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
    this.spawnPopup(x, y - 50, parry ? 'PARRY!!' : 'TANGKIS!', parry ? '#FFE066' : '#7DD3FC', parry ? 40 : 26);
  }

  spawnDust(x, y, dir = 0, count = 6) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y - Math.random() * 10,
        vx: -dir * (70 + Math.random() * 140) + (Math.random() - 0.5) * 90,
        vy: -30 - Math.random() * 90,
        r: 9 + Math.random() * 10,
        col: '#F1F5F9',
        age: 0, dur: 0.28 + Math.random() * 0.18, gravity: -40, kind: 'dust',
      });
    }
  }

  spawnJumpRing(x, y, col = '#FFFFFF') {
    this.shockwaves.push({ x, y, col, r0: 14, r1: 88, age: 0, dur: 0.24 });
  }

  spawnPopup(x, y, str, col = '#FFE066', size = 34) {
    this.popups.push({
      x, y, str, col, size, age: 0, dur: 0.74, rot: (Math.random() - 0.5) * 0.26,
    });
  }

  spawnSpeechBubble(fighter, str, dur = 1.65) {
    this.bubbles = this.bubbles.filter(b => b.fighter !== fighter);
    this.bubbles.push({ fighter, str, age: 0, dur });
  }

  // ATAM'S UNIQUE SKILL: Spinning Mercedes Cap Boomerang!
  spawnCapBoomerang(owner, x, y, facing) {
    owner.capMissing = true;
    this.projectiles.push({
      kind: 'cap',
      owner,
      x, y,
      vx: facing * 820,
      facing,
      col: '#F97316',
      hiCol: '#2DD4BF',
      dmg: 10,
      returning: false,
      hitOut: false,
      hitBack: false,
      age: 0,
      dur: 2.2,
    });
  }

  // ATAM'S TURBO SHOCKWAVE / ENERGY WAVE
  spawnProjectile(owner, x, y, facing, col, hiCol, dmg = 16) {
    this.projectiles.push({
      kind: 'plasma',
      owner,
      x, y,
      vx: facing * 860,
      facing,
      col, hiCol, dmg,
      age: 0, dur: 1.25, hit: false,
    });
  }

  // AIMAN'S UNIQUE ULTI: Massive Full-Screen Void Orbital Laser Beam!
  spawnBeam(owner, x, y, facing, dmg = 26) {
    this.beams.push({
      owner, x, y, facing, dmg,
      col: '#38BDF8', hiCol: '#A855F7',
      age: 0, dur: 0.52,
      ticksLeft: 4, tickTimer: 0,
    });
  }

  spawnAfterimage(x, y, facing, col) {
    this.afterimages.push({ x, y, facing, col, age: 0, dur: 0.22 });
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

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].age += dt;
      if (this.slashes[i].age >= this.slashes[i].dur) this.slashes.splice(i, 1);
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

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      b.x = b.owner.x + b.facing * 74;
      b.y = b.owner.y - 144;
      if (b.age >= b.dur) this.beams.splice(i, 1);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;

      if (pr.kind === 'cap') {
        // Boomerang physics: fly out, decelerate, then home back to Atam's head!
        if (!pr.returning) {
          pr.vx -= pr.facing * 1480 * dt;
          pr.x += pr.vx * dt;
          if (pr.vx * pr.facing <= 40 || pr.age > 0.56) {
            pr.returning = true;
          }
        } else {
          const tx = pr.owner.x;
          const ty = pr.owner.y - 235;
          const dx = tx - pr.x;
          const dy = ty - pr.y;
          const d = Math.hypot(dx, dy) || 1;
          const spd = 880;
          pr.x += (dx / d) * spd * dt;
          pr.y += (dy / d) * spd * dt;
          if (d < 46 || pr.age >= pr.dur) {
            pr.owner.capMissing = false;
            this.spawnPopup(tx, ty - 28, 'CATCH!', '#2DD4BF', 22);
            this.projectiles.splice(i, 1);
            continue;
          }
        }
        if (Math.random() < 0.6) {
          this.particles.push({
            x: pr.x, y: pr.y,
            vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90,
            r: 4.5, col: Math.random() < 0.5 ? '#2DD4BF' : '#F97316',
            age: 0, dur: 0.18, gravity: 0, kind: 'spark',
          });
        }
      } else {
        pr.x += pr.vx * dt;
        if (Math.random() < 0.65) {
          this.particles.push({
            x: pr.x - pr.facing * 26,
            y: pr.y + (Math.random() - 0.5) * 34,
            vx: -pr.facing * 120, vy: (Math.random() - 0.5) * 80,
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
  }

  drawBack() {
    for (const a of this.afterimages) {
      const k = 1 - a.age / a.dur;
      fillOnly(ell(a.x, a.y - 125, 38, 98, 14), a.col, { boil: 0, alpha: k * 0.34 });
      stroke([[a.x - a.facing * 10, a.y - 170], [a.x - a.facing * 92, a.y - 170]], 5, { line: '#FFFFFF', alpha: k * 0.55, boil: 0 });
      stroke([[a.x - a.facing * 10, a.y - 102], [a.x - a.facing * 104, a.y - 102]], 5, { line: a.col, alpha: k * 0.68, boil: 0 });
    }
  }

  drawFront(t) {
    // Shockwave rings
    for (const s of this.shockwaves) {
      const u = s.age / s.dur;
      const r = lerp(s.r0, s.r1, 1 - (1 - u) * (1 - u));
      stroke(ell(s.x, s.y, r, r * 0.85, 22), 6 * (1 - u) + 1.5, { line: s.col, alpha: 1 - u, boil: 0.3 });
    }

    // Comic Slash Arcs (Void Backfist / Shadow Claw!)
    for (const sl of this.slashes) {
      const u = sl.age / sl.dur;
      const k = 1 - u;
      push();
      translate(sl.x, sl.y);
      scale(sl.facing, 1);
      shape(spline([[-20, -85], [46, -42], [72, 10], [28, 76], [42, 12], [22, -32]]), {
        fill: sl.col, lw: 3.5, line: sl.hiCol, alpha: k * 0.9, boil: 0.3,
      });
      stroke([[-10, -76], [56, 8], [24, 68]], 5, { line: '#FFFFFF', alpha: k, boil: 0 });
      pop();
    }

    // AIMAN'S MASSIVE VOID ORBITAL LASER BEAM!
    for (const b of this.beams) {
      const u = b.age / b.dur;
      const h = (u < 0.15 ? lerp(12, 86, u / 0.15) : lerp(86, 10, (u - 0.15) / 0.85)) * (1 + 0.12 * Math.sin(t * 48));
      const x0 = b.x;
      const x1 = b.facing > 0 ? 1420 : -140;
      const left = Math.min(x0, x1);
      const width = Math.abs(x1 - x0);
      // Outer purple energy casing
      shape(rect(left, b.y - h * 0.62, width, h * 1.24), { fill: b.hiCol, lw: 5, boil: 0.6, alpha: 0.85 });
      // Middle cyan beam
      fillOnly(rect(left, b.y - h * 0.38, width, h * 0.76), b.col, { boil: 0.35 });
      // Blinding white core
      fillOnly(rect(left, b.y - h * 0.18, width, h * 0.36), '#FFFFFF', { boil: 0.15 });
      // Origin muzzle blast orb
      shape(ell(x0, b.y, h * 0.78, h * 0.82, 16), { fill: '#FFFFFF', lw: 4.5, line: b.hiCol, boil: 0.4 });
    }

    // Comic Impact Starbursts
    for (const b of this.bursts) {
      const u = b.age / b.dur;
      const sc = u < 0.25 ? lerp(0.4, 1.18, u / 0.25) : lerp(1.18, 0.2, (u - 0.25) / 0.75);
      const pts = [];
      for (let i = 0; i < b.spikes * 2; i++) {
        const a = b.rot + (i / (b.spikes * 2)) * TAU;
        const rad = (i % 2 === 0 ? b.r : b.r * 0.38) * sc;
        pts.push([b.x + Math.cos(a) * rad, b.y + Math.sin(a) * rad]);
      }
      shape(pts, { fill: b.col, lw: 4, alpha: 1 - u * 0.6, boil: 0.2 });
      fillOnly(ell(b.x, b.y, b.r * 0.35 * sc, b.r * 0.35 * sc, 10), '#FFFFFF', { boil: 0, alpha: 1 - u });
    }

    // Projectiles (ATAM's Spinning Cap Boomerang + Plasma Waves!)
    for (const pr of this.projectiles) {
      push();
      translate(pr.x, pr.y);
      if (pr.kind === 'cap') {
        // Glowing sci-fi spin disc ring!
        stroke(ell(0, 0, 44, 18, 18), 5.5, { line: '#2DD4BF', alpha: 0.85, boil: 0.4 });
        stroke(ell(0, 0, 52, 22, 18), 3.5, { line: '#F97316', alpha: 0.75, boil: 0.4 });
        // Spinning Black Mercedes Snapback Cap!
        rotate(t * 24 * pr.facing);
        shape(ell(0, 0, 28, 22, 14), { fill: '#181922', lw: 4 });
        shape(rr(6, -12, 26, 24, 8), { fill: '#0E1016', lw: 3.5 });
        stroke(ell(-4, 0, 8, 8, 12), 2.4, { line: '#F8FAFC', boil: 0 });
        dot(-4, 0, 2.5, '#2DD4BF');
      } else {
        scale(pr.facing, 1);
        const pulse = 1 + 0.14 * Math.sin(t * 36);
        shape(spline([[-120, 0], [-42, -34 * pulse], [28, -28 * pulse], [54, 0], [28, 28 * pulse], [-42, 34 * pulse]]), { fill: pr.col, lw: 5, boil: 0.5 });
        fillOnly(spline([[-75, 0], [-20, -18 * pulse], [24, -14 * pulse], [40, 0], [24, 14 * pulse], [-20, 18 * pulse]]), pr.hiCol, { boil: 0.3 });
        fillOnly(ell(14, 0, 16, 12, 12), '#FFFFFF', { boil: 0 });
      }
      pop();
    }

    // Particles
    for (const p of this.particles) {
      const k = 1 - p.age / p.dur;
      if (p.kind === 'dust') {
        shape(ell(p.x, p.y, p.r * (1.2 - k * 0.3), p.r * 0.85, 10), { fill: p.col, lw: 2.5, alpha: k * 0.65, boil: 0.2 });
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

    // Comic Onomatopoeia Popups
    for (const popItem of this.popups) {
      const u = popItem.age / popItem.dur;
      const sc = u < 0.18 ? lerp(0.35, 1.24, u / 0.18) : (u < 0.35 ? lerp(1.24, 1.0, (u - 0.18) / 0.17) : 1.0);
      const alpha = u > 0.72 ? clamp(1 - (u - 0.72) / 0.28) : 1;
      push();
      translate(popItem.x, popItem.y);
      rotate(popItem.rot);
      scale(sc, sc);
      text(popItem.str, 0, 0, {
        font: `900 ${popItem.size}px "Baloo 2", "Fredoka", sans-serif`,
        fill: popItem.col, outlineW: 9, outlineCol: INK, alpha,
      });
      pop();
    }

    // YT-Shorts Speech Bubbles
    for (const b of this.bubbles) {
      const u = b.age / b.dur;
      const sc = u < 0.12 ? lerp(0.3, 1.08, u / 0.12) : (u < 0.2 ? lerp(1.08, 1.0, (u - 0.12) / 0.08) : 1.0);
      const alpha = u > 0.82 ? clamp(1 - (u - 0.82) / 0.18) : 1;
      const bx = clamp(b.fighter.x, 145, 1135);
      const by = Math.max(135, b.fighter.y - 365);
      const bw = Math.max(150, b.str.length * 13 + 38);
      push();
      translate(bx, by);
      scale(sc, sc);
      shape(rr(-bw / 2, -26, bw, 46, 18), { fill: '#FFFFFF', lw: 4.5, alpha, boil: 0.35 });
      shape([[-10, 18], [8, 18], [-2, 34]], { fill: '#FFFFFF', lw: 4, alpha, boil: 0.2 });
      fillOnly(rr(-bw / 2 + 5, -20, bw - 10, 34, 12), '#FFFFFF', { alpha, boil: 0 });
      text(b.str, 0, -2, { font: '900 20px "Baloo 2", sans-serif', fill: INK, alpha });
      pop();
    }

    if (this.flashAlpha > 0.01) {
      fillOnly([[-200, -200], [1600, -200], [1600, 960], [-200, 960]], this.flashCol, { boil: 0, alpha: this.flashAlpha });
    }
  }
}
