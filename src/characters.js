// characters.js — ATAM (Baju Oren) & AIMAN (Baju Hitam)
// Built with the exact @toplessemesta Sci-Fi Toon 2-Bone IK Rig & Cel-Shading Aesthetic!

import {
  INK, TAU, clamp, lerp,
  push, pop, translate, rotate, scale,
  shape, fillOnly, stroke, ell, arc, spline, rr, rect, noodle, quad, dot, text,
  solveIK2, solveNaturalArmIK, drawIKLimb, quadPoint, quadTangent
} from './toon.js';

export const CHAR_META = {
  atam: {
    id: 'atam',
    name: 'ATAM',
    title: 'Turbo Mercy Striker',
    color: '#F97316',
    secondary: '#14B8A6',
    specialName: 'TURBO MERCY BLAST!',
    tauntLines: ['GAS SINI BANG!', 'TOPI GAK JATUH!', 'TURBO MODE ON!', 'SANTUY AJA!'],
    winLines: ['EZ BANGET BOS!', 'MERCY POWER!', 'KO TELAK!'],
    pal: {
      skin: '#DDA67A', skinS: '#BE8458',
      shirt: '#C84B0E', shirtS: '#943207', shirtHi: '#E86A28',
      pants: '#CBD5E1', pantsS: '#94A3B8',
      shoe: '#1E293B', shoeAccent: '#F97316', sole: '#F8FAFC',
      hair: '#1E1A24', cap: '#1A1C24', capS: '#0E1016', capTrim: '#E2E8F0',
      aura: '#FF7A1A', auraHi: '#FFE066',
    },
  },
  aiman: {
    id: 'aiman',
    name: 'AIMAN',
    title: 'Void Shadow Brawler',
    color: '#38BDF8',
    secondary: '#A855F7',
    specialName: 'VOID PLASMA SURGE!',
    tauntLines: ['MARI KITA COBA!', 'KALEM TAPI PEDES!', 'VOID MODE!', 'CUMAN SEGITU?'],
    winLines: ['KALEM MENANG!', 'TERLALU CEPAT!', 'GGWP BRO!'],
    pal: {
      skin: '#E6B58E', skinS: '#C5906A',
      shirt: '#22242E', shirtS: '#12141B', shirtHi: '#343847',
      pants: '#C5AF8E', pantsS: '#9E8766',
      shoe: '#262833', shoeAccent: '#38BDF8', sole: '#F8FAFC',
      hair: '#1A1822', hairS: '#0F0E15', hairHi: '#343045',
      aura: '#38BDF8', auraHi: '#E0F2FE',
    },
  },
};

const SHARED = {
  mouthIn: '#4A1828',
  tongue: '#FF6B7A',
  white: '#FFFFFF',
  blush: 'rgba(255, 118, 132, 0.34)',
};

// —— Expressive Sci-Fi Toon Eyes, Brows & Mouth (from chars.js) ——
function drawEyebrow(cx, cy, level = 1, { w = 44, tilt = 0, arch = 0, side = 1, lw = 4.8 } = {}) {
  const lv = clamp(level, 0, 2);
  const yOff = (1 - lv) * 7;
  const hw = w / 2;
  const innerTilt = tilt * side * 8.5;
  const outerTilt = -tilt * side * 4.5;
  const p0 = [cx - hw, cy + yOff + (side < 0 ? outerTilt : innerTilt)];
  const p2 = [cx + hw, cy + yOff + (side < 0 ? innerTilt : outerTilt)];
  const pMid = [cx, (p0[1] + p2[1]) / 2 - arch * 9];
  stroke(arch !== 0 ? quad(p0, pMid, p2, 8) : [p0, p2], lw, { line: INK });
}

function drawEye(cx, cy, rx, ry, {
  lid = 0, lower = 0, look = [0, 0], pupil = 4.6,
  skin = '#E6B58E', blink = 0, eyeMode = 'normal', lw = 3.4,
} = {}) {
  if (eyeMode === 'ko_x') {
    const r = rx * 0.58;
    stroke([[cx - r, cy - r], [cx + r, cy + r]], lw * 1.15);
    stroke([[cx + r, cy - r], [cx - r, cy + r]], lw * 1.15);
    return;
  }
  if (eyeMode === 'happy_arc') {
    stroke(arc(cx, cy + ry * 0.25, rx * 0.8, ry * 0.52, Math.PI * 1.12, Math.PI * 1.88, 12), lw * 1.1);
    return;
  }
  if (blink >= 0.85) {
    stroke(arc(cx, cy + ry * 0.16, rx * 0.84, ry * 0.36, Math.PI * 0.08, Math.PI * 0.92, 10), lw);
    return;
  }

  const ryEff = ry * (1 - blink * 0.22);
  const effLid = clamp(Math.max(lid, blink * 0.82), 0, 0.94);

  shape(ell(cx, cy, rx, ryEff, 20), {
    fill: SHARED.white, lw,
    shade: () => {
      const px = cx + look[0] * rx * 0.48;
      const py = cy + look[1] * ryEff * 0.42;

      if (eyeMode === 'panic_rings') {
        const ri = Math.max(2.6, pupil * 0.72);
        stroke(ell(px, py, ri * 2.4, ri * 2.4, 14), 2.2, { line: INK, boil: 0 });
        stroke(ell(px, py, ri * 1.5, ri * 1.5, 12), 2.0, { line: INK, boil: 0 });
        dot(px, py, ri, INK);
      } else {
        dot(px, py, pupil, INK);
        if (eyeMode === 'star') {
          const sr = pupil * 1.05;
          const pts = [];
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU;
            const rad = i % 2 === 0 ? sr : sr * 0.32;
            pts.push([px - pupil * 0.1 + Math.cos(a) * rad, py - pupil * 0.1 + Math.sin(a) * rad]);
          }
          fillOnly(pts, '#FFE066', { boil: 0 });
        } else {
          dot(px - pupil * 0.34, py - pupil * 0.34, Math.max(1.6, pupil * 0.34), '#FFFFFF');
        }
      }

      if (effLid > 0.02) {
        const yl = cy - ryEff + effLid * 2 * ryEff;
        fillOnly([[cx - rx * 1.3, cy - ryEff * 1.4], [cx + rx * 1.3, cy - ryEff * 1.4], [cx + rx * 1.3, yl], [cx - rx * 1.3, yl + 2]], skin, { boil: 0.2 });
        stroke([[cx - rx * 1.2, yl + 2], [cx + rx * 1.2, yl]], lw * 0.85, { boil: 0.2 });
      }
      if (lower > 0.02) {
        const yb = cy + ryEff - lower * 2 * ryEff;
        fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ryEff * 1.4], [cx - rx * 1.3, cy + ryEff * 1.4]], skin, { boil: 0.2 });
        stroke([[cx - rx * 1.2, yb], [cx + rx * 1.2, yb]], lw * 0.72, { boil: 0.2 });
      }
    },
  });
}

function drawMouth(cx, cy, mw, { o = 0, sm = 0.2, kind = 'normal', lw = 4.6 } = {}) {
  const hw = mw / 2;
  const k = mw * 0.22;
  if (o < 0.08) {
    const lc = [cx - hw, cy - sm * k];
    const rc = [cx + hw, cy - sm * k];
    stroke(quad(lc, [cx, cy + sm * k * 1.3], rc, 10), lw);
    return;
  }
  if (kind === 'teeth_clench') {
    const rx = Math.max(12, hw * 0.96);
    const ry = Math.max(7, Math.min(13, o * mw * 0.25));
    shape(rr(cx - rx, cy - ry * 0.45, rx * 2, ry * 1.45, ry * 0.6), {
      fill: SHARED.white, lw,
      shade: () => {
        stroke([[cx - rx * 0.9, cy + ry * 0.26], [cx + rx * 0.9, cy + ry * 0.26]], lw * 0.45);
        for (const tx of [-0.45, 0, 0.45]) {
          stroke([[cx + rx * tx, cy - ry * 0.3], [cx + rx * tx, cy + ry * 0.9]], lw * 0.35, { line: 'rgba(27,20,34,0.35)' });
        }
      },
    });
    return;
  }
  if (kind === 'wide_grin') {
    const rx = hw * 1.04;
    const h = Math.max(12, o * mw * 0.56);
    const topC = quad([cx - rx, cy - 2], [cx, cy + 3], [cx + rx, cy - 2], 8);
    const botC = quad([cx + rx, cy - 2], [cx, cy + h * 1.25], [cx - rx, cy - 2], 10);
    shape([...topC, ...botC], {
      fill: SHARED.mouthIn, lw,
      shade: () => {
        fillOnly(rect(cx - rx * 1.1, cy - 7, rx * 2.2, h * 0.38 + 6), SHARED.white, { boil: 0.15 });
        fillOnly(ell(cx, cy + h * 0.88, rx * 0.56, h * 0.36, 10), SHARED.tongue, { boil: 0.15 });
      },
    });
    return;
  }
  // Open battle shout / panic mouth
  const rx = hw * (kind === 'panic' ? 0.86 : 0.94);
  const ry = Math.max(11, o * mw * 0.46);
  shape(ell(cx, cy + ry * 0.22, rx, ry, 16), {
    fill: SHARED.mouthIn, lw,
    shade: () => {
      fillOnly(rect(cx - rx, cy - ry * 0.78, rx * 2, ry * 0.32 + 4), SHARED.white, { boil: 0.15 });
      fillOnly(ell(cx, cy + ry * 0.78, rx * 0.58, ry * 0.36, 10), SHARED.tongue, { boil: 0.15 });
    },
  });
}

function drawHand(x, y, ang, r, skin, { fist = true, glowing = null, fingersUp = false } = {}) {
  push();
  translate(x, y);
  rotate(ang);
  if (glowing) {
    fillOnly(ell(0, 0, r * 1.9, r * 1.9, 14), glowing, { boil: 0, alpha: 0.35 });
    fillOnly(ell(0, 0, r * 1.35, r * 1.35, 12), '#FFFFFF', { boil: 0, alpha: 0.45 });
  }
  if (fingersUp) {
    // Atam's iconic playful photo hand pose (fingers curled/spread upward!)
    shape(ell(0, 0, r * 1.05, r * 0.92, 12), { fill: skin, lw: 4 });
    for (const [fx, fy, fr] of [[-10, -14, 0.25], [-3, -18, 0.08], [5, -18, -0.08], [12, -13, -0.25]]) {
      shape(noodle([fx * 0.5, -2], [fx, fy], 2, 7.5, 6.2), { fill: skin, lw: 3.4 });
    }
    shape(noodle([-11, 2], [-17, -6], -2, 8, 6.5), { fill: skin, lw: 3.4 });
  } else if (fist) {
    shape(ell(2, 0, r * 1.08, r * 0.94, 14), { fill: skin, lw: 4.2 });
    stroke([[2, -r * 0.45], [2, r * 0.45]], 3.2, { line: INK, boil: 0.15 });
    shape(ell(-r * 0.35, -r * 0.45, r * 0.42, r * 0.34, 10), { fill: skin, lw: 3.5 });
  } else {
    shape(ell(0, 0, r * 0.98, r * 0.86, 12), { fill: skin, lw: 4 });
    stroke([[r * 0.4, -r * 0.35], [r * 1.05, -r * 0.42]], 4.2, { line: INK });
    stroke([[r * 0.45, 0], [r * 1.15, 0]], 4.2, { line: INK });
    stroke([[r * 0.4, r * 0.35], [r * 1.02, r * 0.38]], 4.2, { line: INK });
  }
  pop();
}

// —— Expression resolver from fighting state ——
function getExpression(state, stateProgress, id) {
  switch (state) {
    case 'punch1':
    case 'punch2':
    case 'punch3':
    case 'kick':
    case 'airkick':
      return {
        browLevel: 0.55, browTilt: 0.95, lid: 0.22, lower: 0.15,
        mouthO: 0.65, mouthKind: state === 'punch3' ? 'shout' : 'teeth_clench',
        eyeMode: 'normal', look: [0.55, -0.05], blush: false,
      };
    case 'special':
      return {
        browLevel: 0.35, browTilt: 1.2, lid: 0.12, lower: 0.2,
        mouthO: 0.92, mouthKind: 'shout',
        eyeMode: 'star', look: [0.6, 0], blush: false,
      };
    case 'block':
      return {
        browLevel: 0.6, browTilt: 0.85, lid: 0.35, lower: 0.25,
        mouthO: 0.32, mouthKind: 'teeth_clench',
        eyeMode: 'normal', look: [0.45, 0], blush: false,
      };
    case 'hit':
      return {
        browLevel: 1.65, browTilt: -0.9, lid: 0.0, lower: 0.0,
        mouthO: 0.85, mouthKind: 'panic',
        eyeMode: 'panic_rings', look: [-0.2, -0.1], blush: false,
      };
    case 'ko':
      return {
        browLevel: 1.3, browTilt: -0.7, lid: 0, lower: 0,
        mouthO: 0.65, mouthKind: 'panic',
        eyeMode: 'ko_x', look: [0, 0], blush: false,
      };
    case 'win':
      return {
        browLevel: 1.35, browTilt: -0.2, lid: 0.08, lower: 0.1,
        mouthO: 0.68, mouthKind: 'wide_grin',
        eyeMode: 'happy_arc', look: [0.2, -0.1], blush: true,
      };
    case 'taunt':
      return {
        browLevel: 1.25, browTilt: 0.25, lid: 0.24, lower: 0.08,
        mouthO: 0.5, mouthKind: 'wide_grin',
        eyeMode: 'normal', look: [0.45, -0.05], blush: true,
      };
    default:
      // Idle / walk / jump / dash
      return {
        browLevel: id === 'aiman' ? 0.9 : 1.08,
        browTilt: id === 'aiman' ? 0.35 : 0.2,
        lid: id === 'aiman' ? 0.26 : 0.14,
        lower: 0.05,
        mouthO: 0.02,
        mouthSm: id === 'atam' ? 0.38 : 0.22,
        mouthKind: 'normal',
        eyeMode: 'normal',
        look: [0.35, -0.04],
        blush: true,
      };
  }
}

// —— Procedural 2-Bone IK Combat Pose Solver ——
function computeCombatPose(F, t) {
  const st = F.state || 'idle';
  const u = clamp(F.stateTime / Math.max(0.05, F.stateDur || 0.25), 0, 1);
  const breath = Math.sin(t * 4.5 + (F.id === 'atam' ? 0 : 1.8));
  const walkCy = Math.sin(t * 14);
  const walkCy2 = Math.cos(t * 14);

  // Defaults: ready martial-arts toon stance
  let lean = 0.06;
  let headTilt = -0.03;
  let hipDrop = 6 + breath * 3;
  let sq = 1 + breath * 0.015;
  let footL = [-34, 0];
  let footR = [36, 0];
  let handL = [48, -32 + breath * 5];   // Back/guard hand
  let handR = [76, -12 - breath * 5];   // Lead fist
  let fistL = true, fistR = true;
  let fingersUp = false;
  let smearR = false, smearL = false, smearLeg = false;
  let bodyRot = 0;

  if (st === 'walk') {
    const dir = F.vx * F.facing >= 0 ? 1 : -1;
    lean = 0.14 * dir;
    hipDrop = 8 + Math.abs(walkCy) * 6;
    footL = [-28 + walkCy * 42 * dir, Math.max(0, walkCy2) * -28];
    footR = [28 - walkCy * 42 * dir, Math.max(0, -walkCy2) * -28];
    handL = [38 - walkCy * 20, -28 + walkCy2 * 10];
    handR = [68 + walkCy * 22, -16 - walkCy2 * 10];
  } else if (st === 'jump' || st === 'fall') {
    const rising = (F.vy || 0) < 0;
    lean = rising ? 0.12 : -0.06;
    sq = rising ? 1.09 : 0.94;
    hipDrop = rising ? -10 : 8;
    footL = [-24, rising ? -46 : -22];
    footR = [34, rising ? -26 : -44];
    handL = [32, rising ? -62 : -80];
    handR = [68, rising ? -54 : -68];
  } else if (st === 'dash') {
    lean = 0.34;
    headTilt = -0.18;
    sq = 0.90;
    hipDrop = 22;
    footL = [-68, -14];
    footR = [44, -22];
    handL = [-52, 16];
    handR = [98, -22];
    smearR = true;
  } else if (st === 'punch1') {
    // Quick Lead Jab! Anticipation -> Snap -> Return
    const snap = u < 0.2 ? -0.35 * (u / 0.2) : (u < 0.55 ? lerp(-0.35, 1.15, (u - 0.2) / 0.35) : lerp(1.15, 0, (u - 0.55) / 0.45));
    lean = 0.08 + snap * 0.20;
    headTilt = -snap * 0.08;
    hipDrop = 12 + snap * 6;
    sq = 1 - snap * 0.04;
    handR = [lerp(42, 164, clamp(snap, -0.3, 1.15)), lerp(-10, -26, clamp(snap, 0, 1))];
    handL = [22 - snap * 22, -26];
    footR = [48 + snap * 14, 0];
    smearR = u > 0.16 && u < 0.58;
  } else if (st === 'punch2') {
    // Heavy Cross Hook!
    const snap = u < 0.22 ? -0.45 * (u / 0.22) : (u < 0.58 ? lerp(-0.45, 1.22, (u - 0.22) / 0.36) : lerp(1.22, 0, (u - 0.58) / 0.42));
    lean = 0.12 + snap * 0.28;
    hipDrop = 16 + snap * 8;
    sq = 1 - snap * 0.06;
    handL = [lerp(18, 174, clamp(snap, -0.35, 1.2)), lerp(-28, -40, clamp(snap, 0, 1))];
    handR = [20 - snap * 26, 4];
    footR = [56 + snap * 16, 0];
    smearL = u > 0.18 && u < 0.62;
  } else if (st === 'punch3') {
    // Explosive Sci-Fi Uppercut!
    const snap = u < 0.25 ? -0.5 * (u / 0.25) : (u < 0.62 ? lerp(-0.5, 1.25, (u - 0.25) / 0.37) : lerp(1.25, 0, (u - 0.62) / 0.38));
    lean = -0.14 * snap;
    headTilt = -0.16 * snap;
    sq = 1 + snap * 0.12;
    hipDrop = 26 - snap * 36;
    handR = [lerp(36, 136, clamp(snap, -0.3, 1.2)), lerp(36, -155, clamp(snap, -0.3, 1.2))];
    handL = [-28, 16];
    footR = [44, snap > 0.4 ? -28 : 0];
    smearR = u > 0.2 && u < 0.66;
  } else if (st === 'kick' || st === 'airkick') {
    // High Spin / Flying Sci-Fi Kick!
    const snap = u < 0.2 ? -0.3 * (u / 0.2) : (u < 0.6 ? lerp(-0.3, 1.18, (u - 0.2) / 0.4) : lerp(1.18, 0, (u - 0.6) / 0.4));
    lean = -0.26 * clamp(snap, 0, 1);
    headTilt = 0.14 * clamp(snap, 0, 1);
    hipDrop = st === 'airkick' ? -8 : 10;
    footL = [-34, st === 'airkick' ? -36 : 0];
    footR = [lerp(24, 178, clamp(snap, -0.2, 1.15)), lerp(-20, -148, clamp(snap, 0, 1.1))];
    handL = [-46, -18];
    handR = [36, -42];
    smearLeg = u > 0.16 && u < 0.62;
  } else if (st === 'block') {
    lean = -0.12;
    hipDrop = 22;
    sq = 0.93;
    footL = [-42, 0];
    footR = [38, 0];
    handL = [54, -46];
    handR = [64, -22];
  } else if (st === 'special') {
    // Charge -> Kamehameha / Sci-Fi Plasma Blast Pose!
    if (u < 0.36) {
      const c = u / 0.36;
      lean = -0.22 * c;
      hipDrop = 24 + c * 10;
      sq = 0.92;
      handL = [-36 * c, 12];
      handR = [-22 * c, 24];
      fistL = false; fistR = false;
    } else {
      const f = clamp((u - 0.36) / 0.2, 0, 1);
      lean = 0.28 * f;
      hipDrop = 18;
      sq = 1.06;
      handL = [lerp(-20, 138, f), lerp(10, -28, f)];
      handR = [lerp(-10, 152, f), lerp(20, -14, f)];
      fistL = false; fistR = false;
      smearR = f < 0.9;
    }
  } else if (st === 'taunt') {
    const bounce = Math.sin(t * 14);
    lean = -0.06;
    headTilt = Math.sin(t * 10) * 0.12;
    hipDrop = 8 + Math.abs(bounce) * 8;
    if (F.id === 'atam') {
      // Exact iconic photo pose: both hands up showing fingers!
      handL = [-28, -32 + bounce * 6];
      handR = [62, -32 - bounce * 6];
      fingersUp = true;
      fistL = false; fistR = false;
    } else {
      // Aiman cool beckon taunt!
      handL = [-36, 48];
      handR = [78, -56 + bounce * 10];
      fistR = false;
    }
  } else if (st === 'hit') {
    const recoil = Math.sin(clamp(u, 0, 1) * Math.PI);
    lean = -0.34 * recoil;
    headTilt = -0.26 * recoil;
    hipDrop = 14;
    sq = 0.90;
    footL = [-44, 0];
    footR = [28, -18 * recoil];
    handL = [-54, -44];
    handR = [28, -68];
    fistL = false; fistR = false;
  } else if (st === 'ko') {
    const k = clamp(u * 2.2, 0, 1);
    bodyRot = -Math.PI * 0.46 * k;
    hipDrop = 12 + k * 42;
    footL = [-40, -10];
    footR = [42, -24];
    handL = [-66, -12];
    handR = [68, 22];
    fistL = false; fistR = false;
  } else if (st === 'win') {
    const jump = Math.abs(Math.sin(t * 6.5));
    lean = 0.04;
    headTilt = Math.sin(t * 6.5) * 0.1;
    hipDrop = -jump * 28;
    sq = 1 + jump * 0.06;
    handL = [-44, -128 - jump * 14];
    handR = [74, -134 - jump * 14];
    fistL = true; fistR = true;
  }

  return { lean, headTilt, hipDrop, sq, footL, footR, handL, handR, fistL, fistR, fingersUp, smearR, smearL, smearLeg, bodyRot };
}

// —— Character Head Renderer (Shared by In-Game Fighter AND Live HUD Portraits!) ——
export function drawCharacterHead(id, { expr, blink = 0, t = 0, secVelY = 0, rimCol = null } = {}) {
  const meta = CHAR_META[id];
  const P = meta.pal;
  const look = expr?.look || [0.3, 0];
  const turnX = clamp(look[0] * 10, -8, 8);
  const jawDrop = (expr?.mouthO || 0) * 14;
  const bounceY = clamp(-secVelY * 0.025, -10, 10);

  // Back ear
  shape(ell(-74 - turnX * 0.45, 8, 15, 22, 14), {
    fill: P.skin, lw: 4.8,
    shade: () => fillOnly(ell(-72 - turnX * 0.45, 10, 6, 11, 10), P.skinS, { boil: 0.2 }),
  });

  // Main head shape (classic @toplessemesta rounded cartoon jaw)
  const HD = spline([
    [-10, -100], [50, -94], [80, -52], [82, 10], [68, 66 + jawDrop * 0.35],
    [36, 94 + jawDrop], [2, 99 + jawDrop], [-44, 82 + jawDrop * 0.35], [-72, 34], [-76, -30], [-52, -84],
  ]);
  shape(HD, {
    fill: P.skin, lw: 5.5,
    shade: () => {
      fillOnly(spline([[-88, -28], [-46, -108], [-94, -110]]), P.skinS, { boil: 0.25 });
      fillOnly(spline([[-48, 58], [10, 76 + jawDrop * 0.4], [80, 50], [86, 116], [-58, 116]]), P.skinS, { boil: 0.3 });
      if (rimCol) {
        fillOnly(spline([[70, -58], [88, -36], [88, 30], [72, 68], [62, 58], [73, 14], [70, -30]]), rimCol, { boil: 0.15, alpha: 0.32 });
      }
    },
  });

  // Front ear hint
  if (expr?.blush) {
    fillOnly(ell(-40 + turnX * 0.6, 28, 15, 7, 10), SHARED.blush, { boil: 0 });
    fillOnly(ell(54 + turnX * 0.6, 26, 13, 6.5, 10), SHARED.blush, { boil: 0 });
  }

  // —— HAIR & HEADGEAR (Distinctive Real-Life Likeness!) ——
  if (id === 'atam') {
    // Short dark side hair peeking under cap
    shape(spline([[-78, -22], [-80, -58], [-58, -80], [-52, -40], [-66, -18]]), { fill: P.hair, lw: 4.5 });
    shape(spline([[72, -26], [78, -56], [56, -78], [52, -42], [68, -22]]), { fill: P.hair, lw: 4.5 });

    // ICONIC TILTED BLACK MERCEDES-AMG SNAPBACK CAP!
    push();
    translate(4, -76 + bounceY * 0.8);
    rotate(-0.14 + Math.sin(t * 5) * 0.015);
    // Flat snapback brim extending strongly to the right (exact tilted sideways look from photo!)
    shape(spline([
      [-74, 16], [-18, 4], [62, 8], [122, 22], [116, 38], [54, 34], [-22, 26], [-72, 26],
    ]), {
      fill: P.capS, lw: 5.2,
      shade: () => {
        // Crisp white brim trim stripe
        stroke([[52, 28], [116, 33]], 3.2, { line: P.capTrim, boil: 0.15 });
      },
    });
    // Crown dome
    shape(spline([
      [-82, 22], [-84, -22], [-54, -56], [4, -62], [62, -48], [80, -8], [74, 20],
      [18, 14], [-42, 16],
    ]), {
      fill: P.cap, lw: 5.5,
      shade: () => {
        fillOnly(spline([[-88, -16], [-48, -62], [-18, -62], [-34, 18], [-86, 24]]), P.capS, { boil: 0.2 });
        // Panel seam
        stroke([[2, -60], [6, 12]], 2.6, { line: '#2E3242', boil: 0.1 });
      },
    });
    // Top cap button
    shape(ell(2, -62, 9, 5, 10), { fill: P.capS, lw: 3.5 });
    // White Mercedes 3-pointed star emblem on front-left of crown + Petronas teal stripe!
    const ex = -16, ey = -18;
    stroke(ell(ex, ey, 14, 14, 16), 2.8, { line: '#F8FAFC', boil: 0 });
    stroke([[ex, ey - 13], [ex, ey], [ex - 11, ey + 7]], 2.4, { line: '#F8FAFC', boil: 0 });
    stroke([[ex, ey], [ex + 11, ey + 7]], 2.4, { line: '#F8FAFC', boil: 0 });
    // Tiny AMG / Petronas teal-white logo strip beside star
    fillOnly(rr(8, -24, 36, 5, 2), '#F8FAFC', { boil: 0 });
    fillOnly(rr(8, -16, 32, 4, 2), '#2DD4BF', { boil: 0 });
    fillOnly(rr(8, -10, 26, 3, 1.5), '#CBD5E1', { boil: 0 });
    pop();
  } else {
    // AIMAN: Signature voluminous wavy/curly short black hair with bouncy tufts!
    const hLift = bounceY;
    shape(spline([
      [-80, -14 - hLift * 0.3], [-92, -52 - hLift * 0.6], [-80, -96 - hLift * 0.9],
      [-46, -124 - hLift], [-8, -132 - hLift], [30, -126 - hLift], [68, -110 - hLift * 0.9],
      [90, -72 - hLift * 0.6], [84, -22 - hLift * 0.3],
      // Fluffy wavy fringe across forehead!
      [68, -44], [48, -32], [28, -48], [6, -30], [-18, -48], [-42, -32], [-64, -44], [-74, -24],
    ]), {
      fill: P.hair, lw: 5.5,
      shade: () => {
        fillOnly(spline([[-94, -46], [-56, -124], [-14, -128], [-28, -60], [-82, -26]]), P.hairS, { boil: 0.25 });
        // Wavy curl highlights
        fillOnly(spline([[8, -116], [52, -104], [74, -72], [44, -78], [16, -92]]), P.hairHi, { boil: 0.2 });
        fillOnly(ell(-28, -88, 22, 12, 12), P.hairHi, { boil: 0.2, alpha: 0.7 });
      },
    });
    // Wavy curl ink lines on bangs
    stroke(quad([-42, -62], [-26, -78], [-8, -60], 8), 3.2, { line: P.hairHi, boil: 0.15 });
    stroke(quad([14, -64], [32, -82], [54, -62], 8), 3.2, { line: P.hairHi, boil: 0.15 });
  }

  // —— FACE FEATURES (Eyes, Brows, Nose, Mustache, Mouth) ——
  const fX = turnX * 0.75;
  drawEye(-16 + fX, -8, 25, 27, {
    lid: expr?.lid ?? 0.18, lower: expr?.lower ?? 0.05, look,
    pupil: 4.8, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal',
  });
  drawEye(38 + fX, -10, 23, 25, {
    lid: expr?.lid ?? 0.18, lower: expr?.lower ?? 0.05, look,
    pupil: 4.5, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal',
  });

  drawEyebrow(-18 + fX, -42, expr?.browLevel ?? 1, { w: 46, tilt: expr?.browTilt ?? 0.2, side: -1, lw: id === 'aiman' ? 5.6 : 4.8 });
  drawEyebrow(38 + fX, -43, expr?.browLevel ?? 1, { w: 44, tilt: expr?.browTilt ?? 0.2, side: 1, lw: id === 'aiman' ? 5.6 : 4.8 });

  // Cartoon Nose (signature @toplessemesta 2.5D nose)
  const nX = turnX * 1.1;
  shape(spline([[12 + nX, -2], [24 + nX, 20], [38 + nX, 31], [30 + nX, 43], [14 + nX, 39]]), {
    fill: P.skin, lw: 4.5,
    shade: () => fillOnly(ell(30 + nX, 38, 10, 6, 8), P.skinS, { boil: 0.2 }),
  });

  // Atam's subtle thin mustache from his photo!
  const mX = turnX * 0.85;
  if (id === 'atam') {
    stroke(quad([-8 + mX, 55], [14 + mX, 48], [38 + mX, 55], 10), 4.2, { line: '#36231C', boil: 0.2 });
    stroke([[-6 + mX, 58], [4 + mX, 56]], 2.2, { line: '#36231C', alpha: 0.55, boil: 0.1 });
    stroke([[24 + mX, 56], [36 + mX, 58]], 2.2, { line: '#36231C', alpha: 0.55, boil: 0.1 });
  }

  // Mouth
  drawMouth(14 + mX, 68 + jawDrop * 0.22, 48, {
    o: expr?.mouthO ?? 0.02,
    sm: expr?.mouthSm ?? 0.25,
    kind: expr?.mouthKind || 'normal',
    lw: 4.6,
  });
}

// —— Main Full-Body 2-Bone IK Fighter Renderer ——
export function drawFighter(F, t, { rimCol = null } = {}) {
  const meta = CHAR_META[F.id];
  const P = meta.pal;
  const pose = computeCombatPose(F, t);
  const expr = getExpression(F.state, F.stateTime / Math.max(0.1, F.stateDur), F.id);

  // Periodic natural blink
  const blinkPhase = (t * 0.42 + (F.id === 'atam' ? 0.1 : 0.65)) % 1;
  const blink = (F.state === 'idle' || F.state === 'walk') && blinkPhase > 0.94
    ? Math.sin(((blinkPhase - 0.94) / 0.06) * Math.PI)
    : 0;

  const invSqX = 1 / Math.sqrt(Math.max(0.6, pose.sq));
  const charScale = 0.56; // Bold arcade presence (~280px tall!)

  // Ground shadow
  const shadowScale = clamp(1 - (F.groundDist || 0) / 360, 0.35, 1);
  fillOnly(ell(F.x, F.groundY + 6, 56 * shadowScale, 13 * shadowScale, 16), 'rgba(15, 10, 26, 0.45)', { boil: 0 });

  // Energy aura when Ulti is ready (100% energy) or during Special!
  if (F.energy >= 100 || F.state === 'special') {
    const pulse = 1 + 0.12 * Math.sin(t * 14);
    fillOnly(ell(F.x, F.y - 120, 74 * pulse, 128 * pulse, 18), P.aura, { boil: 0.6, alpha: F.state === 'special' ? 0.34 : 0.16 });
  }

  push();
  translate(F.x, F.y);
  if (pose.bodyRot) rotate(pose.bodyRot * F.facing);
  scale(charScale * F.facing * invSqX, charScale * pose.sq);

  // Hit flash tint overlay flag
  const flashWhite = F.hitFlash > 0;
  const skinCol = flashWhite ? '#FFF5EB' : P.skin;
  const shirtCol = flashWhite ? '#FFFFFF' : P.shirt;

  // —— 2-BONE IK LEGS ——
  const legs = [
    { sx: -1, dx: -26, foot: pose.footL, kickSmear: false },
    { sx: 1, dx: 26, foot: pose.footR, kickSmear: pose.smearLeg },
  ];
  for (const leg of legs) {
    const hip = [leg.dx, -196 + pose.hipDrop];
    const ank = [leg.foot[0], -22 + leg.foot[1]];
    const legIK = solveIK2(hip, ank, 96, 94, 1);

    // Kick motion smear arc!
    if (leg.kickSmear) {
      fillOnly([
        [hip[0] + 20, hip[1] + 55],
        [ank[0] - 25, ank[1] + 95],
        [ank[0] + 18, ank[1] + 10],
        [ank[0] - 10, ank[1] - 22],
      ], P.aura, { boil: 0, alpha: 0.42 });
      stroke([[ank[0] - 50, ank[1] + 75], [ank[0] + 12, ank[1] + 4]], 6, { line: '#FFFFFF', alpha: 0.85, boil: 0 });
    }

    drawIKLimb(legIK.root, legIK.elbow, legIK.end, 38, 33, 28, {
      fill: P.pants, shadeFill: P.pantsS, lw: 5.5, seamlessRoot: false,
    });

    // Jogger cuff for Atam
    if (F.id === 'atam') {
      shape(rr(ank[0] - 16, ank[1] - 10, 32, 14, 5), { fill: P.pantsS, lw: 4.5 });
    }

    // Cartoon Sneaker
    push();
    translate(ank[0], ank[1]);
    if (leg.foot[1] < -20) rotate(-0.35);
    shape(spline([[-20, 22], [-18, 2], [12, -2], [42, 9], [40, 24]]), {
      fill: P.shoe, lw: 5,
      shade: () => {
        fillOnly(rect(-26, 15, 76, 12), P.sole, { boil: 0.2 });
        stroke([[6, 5], [26, 11]], 4.2, { line: P.shoeAccent, boil: 0.1 });
      },
    });
    pop();
  }

  // —— UPPER BODY (Hip Pivot) ——
  push();
  translate(0, pose.hipDrop);
  rotate(pose.lean);

  const shB = [-50, -342];
  const shF = [50, -340];

  const drawFighterArm = (shBase, handRel, sideSign, fist, hasSmear, isFront) => {
    const target = [shBase[0] + handRel[0], shBase[1] + handRel[1]];
    const ik = solveNaturalArmIK(shBase, target, 72, 70, sideSign);

    if (hasSmear) {
      fillOnly([
        ik.root,
        [ik.end[0] - 55, ik.end[1] - 28],
        [ik.end[0] + 18, ik.end[1]],
        [ik.end[0] - 55, ik.end[1] + 28],
      ], P.aura, { boil: 0, alpha: 0.42 });
      stroke([[ik.end[0] - 75, ik.end[1]], [ik.end[0] + 12, ik.end[1]]], 6, { line: '#FFFFFF', alpha: 0.85, boil: 0 });
    }

    // Bare forearm in skin tone (since both wear oversized short-sleeve T-shirts!)
    drawIKLimb(ik.root, ik.elbow, ik.end, 28, 24, 21, {
      fill: skinCol, shadeFill: P.skinS, lw: 5.5, seamlessRoot: true,
    });

    // Oversized T-shirt short sleeve covering upper arm (0 -> 0.56 along arm)
    const sleeveEnd = quadPoint(ik.root, ik.elbow, ik.end, 0.52);
    const sleeveMid = quadPoint(ik.root, ik.elbow, ik.end, 0.26);
    drawIKLimb(ik.root, sleeveMid, sleeveEnd, 42, 40, 36, {
      fill: shirtCol, shadeFill: P.shirtS, lw: 5.5, seamlessRoot: true,
    });

    // AIMAN's iconic thin black cord bracelet on his wrist!
    if (F.id === 'aiman' && isFront) {
      const wr = quadPoint(ik.root, ik.elbow, ik.end, 0.88);
      const [wtX, wtY] = quadTangent(ik.root, ik.elbow, ik.end, 0.88);
      const nx = -wtY * 12, ny = wtX * 12;
      stroke([[wr[0] - nx, wr[1] - ny], [wr[0] + nx, wr[1] + ny]], 5, { line: '#111116', boil: 0.1 });
      dot(wr[0] + nx * 0.4, wr[1] + ny * 0.4, 3.2, '#475569');
    }

    const glowCol = (hasSmear || F.state === 'special') ? P.auraHi : null;
    drawHand(ik.end[0], ik.end[1], ik.lowerAng, 16, skinCol, {
      fist,
      glowing: glowCol,
      fingersUp: pose.fingersUp,
    });
    return ik;
  };

  // Back Arm
  drawFighterArm(shB, pose.handL, -1, pose.fistL, pose.smearL, false);

  // Oversized T-Shirt Torso
  const torso = spline([
    [-28, -368], [-64, -348], [-68, -262], [-58, -184],
    [0, -176], [58, -184], [66, -262], [62, -348], [28, -368],
  ]);
  shape(torso, {
    fill: shirtCol, lw: 5.8,
    shade: () => {
      // Cel-shaded shadow on left/bottom side of shirt
      fillOnly(spline([[-78, -372], [-26, -350], [-32, -262], [-22, -172], [-80, -172]]), P.shirtS, { boil: 0.3 });
      fillOnly(rect(-68, -200, 136, 26), P.shirtS, { boil: 0.25 });
      // Subtle sci-fi rim light on facing edge
      if (rimCol) {
        fillOnly(spline([[52, -352], [68, -346], [70, -262], [62, -180], [48, -184], [56, -262]]), rimCol, { boil: 0.15, alpha: 0.30 });
      }
      // Signature photo shirt details!
      if (F.id === 'aiman') {
        // Tiny white chest logo on left chest (from Aiman's black tee photo!)
        stroke([[30, -284], [33, -268]], 3.2, { line: '#E2E8F0', boil: 0.1 });
        dot(31, -286, 2.2, '#94A3B8');
      } else {
        // Tiny black woven label tag on Atam's orange shirt lower hem!
        shape(rr(34, -198, 22, 11, 2), { fill: '#18181B', lw: 2.5, boil: 0.1 });
      }
    },
  });
  // Crew-neck collar
  shape(spline([[-32, -368], [-15, -344], [15, -344], [32, -368], [16, -375], [-16, -375]]), { fill: P.shirtS, lw: 4.8 });
  // Natural shirt fold strokes
  stroke([[-34, -274], [-10, -264]], 2.8, { line: P.shirtS });
  stroke([[10, -228], [38, -222]], 2.8, { line: P.shirtS });

  // Sci-Fi Nameplate badge on chest (subtle callback to @toplessemesta Bima vest badge!)
  shape(rr(-32, -330, 64, 19, 6), { fill: F.id === 'atam' ? '#FFE066' : '#38BDF8', lw: 3, boil: 0.2 });
  text(meta.name, 0, -320, { font: '900 12px "Baloo 2", sans-serif', fill: INK });

  // Neck
  shape(noodle([2, -364], [10, -400], 1, 24, 22), { fill: skinCol, lw: 4.8 });

  // Head
  push();
  translate(12, -464);
  rotate(pose.headTilt);
  scale(0.86, 0.86);
  drawCharacterHead(F.id, { expr, blink, t, secVelY: F.vy || 0, rimCol });
  pop();

  // Front Arm
  drawFighterArm(shF, pose.handR, 1, pose.fistR, pose.smearR, true);

  pop(); // end upper body
  pop(); // end fighter transform

  // —— SCI-FI HEXAGONAL GUARD SHIELD ——
  if (F.state === 'block') {
    push();
    translate(F.x + F.facing * 44, F.y - 118);
    const r = 68 + Math.sin(t * 20) * 3;
    const hex = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Math.PI / 6;
      hex.push([Math.cos(a) * r * 0.65, Math.sin(a) * r]);
    }
    shape(hex, { fill: P.aura, lw: 4.5, line: P.auraHi, alpha: 0.42, boil: 0.5 });
    stroke(hex, 3, { line: '#FFFFFF', alpha: 0.75, boil: 0.3 });
    pop();
  }

  // —— P1 / P2 Floating Indicator Triangle above Head ——
  if (F.tagLabel) {
    const py = F.y - 308 + Math.sin(t * 6) * 4;
    shape(rr(F.x - 32, py - 14, 64, 23, 8), { fill: F.tagCol || P.aura, lw: 3, boil: 0.2 });
    text(F.tagLabel, F.x, py - 2, { font: '900 13px "Baloo 2", sans-serif', fill: INK });
  }
}

// —— Live Mini Portrait Renderer for HUD Canvases ——
export function drawPortraitCanvas(canvas, id, fighterState, t) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const meta = CHAR_META[id];
  // Background radial comic burst inside portrait circle
  ctx.save();
  ctx.fillStyle = id === 'atam' ? '#431407' : '#0C2340';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Temporarily render head using toon.js on this mini ctx
  import('./toon.js').then(T => {
    T.setContext(ctx, w, h);
    T.frame(t, { amp: 0.5, lw: 3.6, lwScale: 1 });
    T.push();
    T.translate(w * 0.5, h * 0.62);
    T.scale(w / 245, w / 245);
    const expr = getExpression(fighterState || 'idle', 0.5, id);
    drawCharacterHead(id, { expr, blink: 0, t, secVelY: 0, rimCol: meta.color });
    T.pop();
    T.restoreMainContext();
  });
}

// Synchronous helper used inside main render loop (no async import overhead!)
export function renderPortraitSync(T, ctx, w, h, id, fighterState, t) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = id === 'atam' ? '#431407' : '#0B2239';
  ctx.fillRect(0, 0, w, h);

  T.setContext(ctx, w, h);
  T.frame(t, { amp: 0.45, lw: 3.4, lwScale: 1 });
  T.push();
  T.translate(w * 0.50, h * 0.64);
  T.scale(w / 248, w / 248);
  const expr = getExpression(fighterState || 'idle', 0.5, id);
  drawCharacterHead(id, { expr, blink: 0, t, secVelY: 0, rimCol: CHAR_META[id].color });
  T.pop();
  T.restoreMainContext();
}
