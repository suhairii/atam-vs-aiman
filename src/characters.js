// characters.js — ATAM (Baju Oren) & AIMAN (Baju Hitam) v3 PRO BATTLE EDITION
// Features:
//  - Completely distinct body proportions, silhouettes & head anatomy
//  - Studio-revamped ultra-detailed streetwear & athletic outfits (seams, drawstrings, pockets, laces, emblems, under-layers)
//  - EPIC ULTIMATE TRANSFORMATIONS (Berubah Bentuk!):
//      * ATAM  -> OVERDRIVE TURBO FORM (Cyber-Visor Cap, Blazing Aura Hair, Exosuit Reactor, Turbo Gauntlets & Jet Thrusters!)
//      * AIMAN -> VOID EMPEROR FORM (Floating Shoulder Pauldrons, Twin Void Wing-Fins, Electric Spiked Hair, Glowing Eyes & Orbiting Runes!)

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
    role: 'Turbo Street Brawler',
    title: 'Turbo Mercy Striker',
    formName: 'OVERDRIVE TURBO FORM',
    color: '#F97316',
    secondary: '#14B8A6',
    skillName: 'CAP BOOMERANG!',
    skillShort: 'TOPI',
    specialName: 'OVERDRIVE TURBO RUSH!',
    stats: { speed: 480, jump: -895, scaleX: 0.97, scaleY: 0.96 },
    tauntLines: ['GAS SINI BANG!', 'TOPI GAK JATUH!', 'TURBO MODE ON!', 'SANTUY AJA!'],
    winLines: ['EZ BANGET BOS!', 'MERCY POWER!', 'KO TELAK!'],
    pal: {
      skin: '#DDA67A', skinS: '#BC8154',
      shirt: '#CE4B0E', shirtS: '#953106', shirtHi: '#F97316', underShirt: '#27272A',
      pants: '#CBD5E1', pantsS: '#94A3B8', pantsHi: '#E2E8F0',
      shoe: '#1E293B', shoeAccent: '#F97316', sole: '#F8FAFC',
      hair: '#1E1A24', cap: '#1A1C24', capS: '#0E1016', capTrim: '#E2E8F0',
      aura: '#FF7A1A', auraHi: '#FFE066', auraSub: '#2DD4BF',
    },
  },
  aiman: {
    id: 'aiman',
    name: 'AIMAN',
    role: 'Void Martial Master',
    title: 'Void Shadow Brawler',
    formName: 'VOID EMPEROR FORM',
    color: '#38BDF8',
    secondary: '#A855F7',
    skillName: 'VOID BLINK STRIKE!',
    skillShort: 'BLINK',
    specialName: 'VOID ORBITAL BEAM!',
    stats: { speed: 430, jump: -860, scaleX: 1.05, scaleY: 1.06 },
    tauntLines: ['MARI KITA COBA!', 'KALEM TAPI PEDES!', 'VOID MODE!', 'CUMAN SEGITU?'],
    winLines: ['KALEM MENANG!', 'TERLALU CEPAT!', 'GGWP BRO!'],
    pal: {
      skin: '#E6B690', skinS: '#C38F68',
      shirt: '#20222C', shirtS: '#11131A', shirtHi: '#34384A',
      pants: '#C7B08E', pantsS: '#9E8764', pantsHi: '#DBC7A9',
      shoe: '#1F222E', shoeAccent: '#38BDF8', sole: '#F8FAFC',
      hair: '#191722', hairS: '#0D0C14', hairHi: '#342F47',
      aura: '#38BDF8', auraHi: '#C084FC', auraSub: '#E0F2FE',
    },
  },
};

const SHARED = {
  mouthIn: '#4A1828',
  tongue: '#FF6B7A',
  white: '#FFFFFF',
  blush: 'rgba(255, 118, 132, 0.34)',
};

// —— Expressive Sci-Fi Toon Eyes, Brows & Mouth ——
function drawEyebrow(cx, cy, level = 1, { w = 44, tilt = 0, arch = 0, side = 1, lw = 4.6, col = INK } = {}) {
  const lv = clamp(level, 0, 2);
  const yOff = (1 - lv) * 7;
  const hw = w / 2;
  const innerTilt = tilt * side * 8.5;
  const outerTilt = -tilt * side * 4.5;
  const p0 = [cx - hw, cy + yOff + (side < 0 ? outerTilt : innerTilt)];
  const p2 = [cx + hw, cy + yOff + (side < 0 ? innerTilt : outerTilt)];
  const pMid = [cx, (p0[1] + p2[1]) / 2 - arch * 9.5];
  stroke(arch !== 0 ? quad(p0, pMid, p2, 8) : [p0, p2], lw, { line: col });
}

function drawEye(cx, cy, rx, ry, {
  lid = 0, lower = 0, look = [0, 0], pupil = 4.6,
  skin = '#E6B58E', blink = 0, eyeMode = 'normal', lw = 3.4, glowCol = null, neonPure = null,
} = {}) {
  if (eyeMode === 'ko_x') {
    const r = rx * 0.58;
    stroke([[cx - r, cy - r], [cx + r, cy + r]], lw * 1.35);
    stroke([[cx + r, cy - r], [cx - r, cy + r]], lw * 1.35);
    return;
  }
  if (eyeMode === 'happy_arc') {
    stroke(arc(cx, cy + ry * 0.25, rx * 0.8, ry * 0.52, Math.PI * 1.12, Math.PI * 1.88, 12), lw * 1.3);
    return;
  }
  if (blink >= 0.85) {
    stroke(arc(cx, cy + ry * 0.16, rx * 0.84, ry * 0.36, Math.PI * 0.08, Math.PI * 0.92, 10), lw * 1.15);
    return;
  }

  const ryEff = ry * (1 - blink * 0.22);
  const effLid = clamp(Math.max(lid, blink * 0.82), 0, 0.94);

  shape(ell(cx, cy, rx, ryEff, 20), {
    fill: neonPure || glowCol || SHARED.white, lw,
    shade: () => {
      const px = cx + look[0] * rx * 0.46;
      const py = cy + look[1] * ryEff * 0.40;

      if (neonPure) {
        // Void Emperor pure blazing neon iris + white core!
        dot(px, py, pupil * 1.6, '#FFFFFF');
      } else if (eyeMode === 'panic_rings') {
        const ri = Math.max(2.6, pupil * 0.72);
        stroke(ell(px, py, ri * 2.4, ri * 2.4, 14), 2.2, { line: INK, boil: 0 });
        stroke(ell(px, py, ri * 1.5, ri * 1.5, 12), 2.0, { line: INK, boil: 0 });
        dot(px, py, ri, INK);
      } else {
        dot(px, py, pupil, INK);
        if (eyeMode === 'star') {
          const sr = pupil * 1.15;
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
        stroke([[cx - rx * 1.2, yl + 2], [cx + rx * 1.2, yl]], lw * 0.9, { boil: 0.2 });
      }
      if (lower > 0.02) {
        const yb = cy + ryEff - lower * 2 * ryEff;
        fillOnly([[cx - rx * 1.3, yb], [cx + rx * 1.3, yb], [cx + rx * 1.3, cy + ryEff * 1.4], [cx - rx * 1.3, cy + ryEff * 1.4]], skin, { boil: 0.2 });
        stroke([[cx - rx * 1.2, yb], [cx + rx * 1.2, yb]], lw * 0.78, { boil: 0.2 });
      }
    },
  });
}

function drawMouth(cx, cy, mw, { o = 0, sm = 0.2, kind = 'normal', lw = 4.4 } = {}) {
  const hw = mw / 2;
  const k = mw * 0.22;
  if (o < 0.08) {
    const lc = [cx - hw, cy - sm * k];
    const rc = [cx + hw, cy - sm * k];
    stroke(quad(lc, [cx, cy + sm * k * 1.35], rc, 10), lw);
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
  const rx = hw * (kind === 'panic' ? 0.86 : 0.96);
  const ry = Math.max(11, o * mw * 0.48);
  shape(ell(cx, cy + ry * 0.22, rx, ry, 16), {
    fill: SHARED.mouthIn, lw,
    shade: () => {
      fillOnly(rect(cx - rx, cy - ry * 0.78, rx * 2, ry * 0.32 + 4), SHARED.white, { boil: 0.15 });
      fillOnly(ell(cx, cy + ry * 0.78, rx * 0.58, ry * 0.36, 10), SHARED.tongue, { boil: 0.15 });
    },
  });
}

function drawHand(x, y, ang, r, skin, {
  fist = true, glowing = null, fingersUp = false, palmStrike = false,
  awakened = false, id = 'atam', t = 0,
} = {}) {
  push();
  translate(x, y);
  rotate(ang);

  if (glowing || awakened) {
    const gc = glowing || (id === 'atam' ? '#FF7A1A' : '#38BDF8');
    fillOnly(ell(0, 0, r * 2.1, r * 2.1, 14), gc, { boil: 0, alpha: awakened ? 0.42 : 0.32 });
    fillOnly(ell(0, 0, r * 1.35, r * 1.35, 12), '#FFFFFF', { boil: 0, alpha: 0.45 });
  }

  // TRANSFORMED GAUNTLETS!
  if (awakened && id === 'atam') {
    // ATAM OVERDRIVE TURBO MECH-GAUNTLET!
    shape(rr(-r * 1.3, -r * 1.25, r * 2.6, r * 2.5, 9), {
      fill: '#1E293B', lw: 4.2,
      shade: () => {
        fillOnly(rr(-r * 1.1, -r * 1.0, r * 2.1, r * 0.75, 4), '#F97316', { boil: 0.15 });
        fillOnly(rr(-r * 0.3, -r * 0.2, r * 1.3, r * 0.45, 3), '#2DD4BF', { boil: 0 });
      },
    });
    // Exhaust energy ring on wrist
    stroke([[-r * 1.25, -r * 1.05], [-r * 1.25, r * 1.05]], 5, { line: '#FFE066', boil: 0.2 });
    pop();
    return;
  }

  if (awakened && id === 'aiman') {
    // AIMAN VOID EMPEROR ENERGY CLAW + ORBITING PLASMA RING!
    const ringR = r * 1.55 + Math.sin(t * 20) * 2;
    stroke(ell(-r * 0.4, 0, ringR * 0.55, ringR, 14), 3.6, { line: '#38BDF8', boil: 0.4 });
    shape(spline([
      [-r * 0.8, -r * 0.9], [r * 0.6, -r * 1.1], [r * 1.65, -r * 0.55], [r * 1.2, -r * 0.15],
      [r * 1.85, 0], [r * 1.2, r * 0.15], [r * 1.65, r * 0.55], [r * 0.6, r * 1.1], [-r * 0.8, r * 0.9],
    ]), { fill: '#1E1B4B', lw: 3.8, line: '#38BDF8' });
    fillOnly(ell(r * 0.2, 0, r * 0.55, r * 0.45, 10), '#E0F2FE', { boil: 0 });
    pop();
    return;
  }

  if (fingersUp) {
    shape(ell(0, 0, r * 1.05, r * 0.92, 12), { fill: skin, lw: 3.8 });
    for (const [fx, fy] of [[-10, -14], [-3, -18], [5, -18], [12, -13]]) {
      shape(noodle([fx * 0.5, -2], [fx, fy], 2, 7.5, 6.2), { fill: skin, lw: 3.2 });
    }
    shape(noodle([-11, 2], [-17, -6], -2, 8, 6.5), { fill: skin, lw: 3.2 });
  } else if (palmStrike) {
    shape(rr(-r * 0.5, -r * 1.15, r * 1.15, r * 2.2, 6), { fill: skin, lw: 4 });
    stroke([[r * 0.4, -r * 0.75], [r * 0.4, r * 0.75]], 3, { line: INK });
  } else if (fist) {
    shape(ell(2, 0, r * 1.08, r * 0.94, 14), { fill: skin, lw: 4.0 });
    stroke([[2, -r * 0.45], [2, r * 0.45]], 3.0, { line: INK, boil: 0.15 });
    shape(ell(-r * 0.35, -r * 0.45, r * 0.42, r * 0.34, 10), { fill: skin, lw: 3.4 });
  } else {
    shape(ell(0, 0, r * 0.98, r * 0.86, 12), { fill: skin, lw: 3.8 });
    stroke([[r * 0.4, -r * 0.35], [r * 1.05, -r * 0.42]], 4.0, { line: INK });
    stroke([[r * 0.45, 0], [r * 1.15, 0]], 4.0, { line: INK });
    stroke([[r * 0.4, r * 0.35], [r * 1.02, r * 0.38]], 4.0, { line: INK });
  }
  pop();
}

// —— Expression resolver ——
function getExpression(state, id, awakened = false) {
  const baseNeon = awakened && id === 'aiman' ? '#38BDF8' : null;
  switch (state) {
    case 'punch1':
    case 'punch2':
    case 'punch3':
    case 'kick':
    case 'airkick':
    case 'skill':
      return {
        browLevel: 0.5, browTilt: 1.0, browArch: id === 'atam' ? 0.15 : 0,
        lid: id === 'aiman' ? 0.34 : 0.16, lower: 0.16,
        mouthO: state === 'punch3' || state === 'skill' ? 0.82 : 0.56,
        mouthKind: state === 'punch3' || state === 'skill' ? 'shout' : 'teeth_clench',
        eyeMode: state === 'skill' ? 'star' : 'normal', neonPure: baseNeon,
        look: [0.58, -0.05], blush: false,
      };
    case 'special':
    case 'transform':
      return {
        browLevel: 0.28, browTilt: 1.3, lid: 0.08, lower: 0.22,
        mouthO: 0.98, mouthKind: 'shout',
        eyeMode: 'star', neonPure: baseNeon,
        glowCol: id === 'aiman' ? '#BAE6FD' : '#FEF08A',
        look: [0.65, 0], blush: false,
      };
    case 'block':
      return {
        browLevel: 0.58, browTilt: 0.9, lid: 0.36, lower: 0.25,
        mouthO: 0.32, mouthKind: 'teeth_clench',
        eyeMode: 'normal', neonPure: baseNeon, look: [0.45, 0], blush: false,
      };
    case 'hit':
    case 'knockdown':
      return {
        browLevel: 1.7, browTilt: -0.95, lid: 0, lower: 0,
        mouthO: 0.88, mouthKind: 'panic',
        eyeMode: 'panic_rings', look: [-0.25, -0.1], blush: false,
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
        mouthO: 0.72, mouthKind: 'wide_grin',
        eyeMode: id === 'atam' ? 'happy_arc' : 'star', neonPure: baseNeon,
        look: [0.2, -0.1], blush: true,
      };
    case 'taunt':
      return {
        browLevel: 1.25, browTilt: id === 'aiman' ? 0.45 : 0.15,
        lid: id === 'aiman' ? 0.36 : 0.14, lower: 0.1,
        mouthO: id === 'atam' ? 0.58 : 0.06, mouthSm: 0.55,
        mouthKind: id === 'atam' ? 'wide_grin' : 'normal',
        eyeMode: 'normal', neonPure: baseNeon,
        glowCol: id === 'aiman' ? '#E0F2FE' : null,
        look: [0.5, -0.04], blush: id === 'atam',
      };
    default:
      return {
        browLevel: awakened ? 0.62 : (id === 'aiman' ? 0.82 : 1.14),
        browTilt: awakened ? 0.88 : (id === 'aiman' ? 0.44 : 0.14),
        browArch: id === 'atam' ? 0.24 : -0.05,
        lid: id === 'aiman' ? 0.32 : 0.08,
        lower: id === 'aiman' ? 0.09 : 0.02,
        mouthO: awakened ? 0.14 : 0.02,
        mouthSm: id === 'atam' ? 0.48 : 0.18,
        mouthKind: awakened ? 'teeth_clench' : 'normal',
        eyeMode: awakened && id === 'atam' ? 'star' : 'normal',
        neonPure: baseNeon,
        look: [0.38, -0.04],
        blush: id === 'atam' && !awakened,
      };
  }
}

// —— CHARACTER-SPECIFIC 2-BONE IK ANIMATION LIBRARY ——
function computeCombatPose(F, t) {
  const isAtam = F.id === 'atam';
  const awakened = (F.awakened || 0) > 0;
  const st = F.state || 'idle';
  const u = clamp(F.stateTime / Math.max(0.05, F.stateDur || 0.25), 0, 1);

  const bSpeed = isAtam ? (awakened ? 9.5 : 7.2) : (awakened ? 5.2 : 3.8);
  const breath = Math.sin(t * bSpeed + (isAtam ? 0 : 1.6));
  const walkFreq = isAtam ? 16.5 : 12.5;
  const walkCy = Math.sin(t * walkFreq);
  const walkCy2 = Math.cos(t * walkFreq);

  let lean = isAtam ? 0.11 : 0.02;
  let headTilt = isAtam ? -0.05 + breath * 0.03 : 0.02;
  // Aiman levitates slightly in Void Emperor Form!
  let hipDrop = (!isAtam && awakened) ? (-18 + breath * 8) : (isAtam ? 12 + Math.abs(breath) * 9 : 4 + breath * 2.5);
  let sq = 1 + breath * (isAtam ? 0.024 : 0.012);
  let footL = isAtam ? [-32, 0] : [-44, (!isAtam && awakened) ? -14 : 0];
  let footR = isAtam ? [38, 0] : [46, (!isAtam && awakened) ? -22 : 0];
  let handL = isAtam ? [46, -42 + breath * 8] : [-24, 24 - breath * 4];
  let handR = isAtam ? [78, -24 - breath * 8] : [86, -20 + breath * 5];
  let fistL = true;
  let fistR = isAtam ? true : false;
  let palmStrike = false;
  let fingersUp = false;
  let smearR = false, smearL = false, smearLeg = false;
  let bodyRot = 0;
  let alpha = 1;
  let capBounce = 0;

  if (st === 'transform') {
    // Dramatic Power-Up Awakening Pose!
    const surge = Math.sin(u * Math.PI);
    lean = -0.16 * surge;
    headTilt = -0.22 * surge;
    sq = 1 + 0.12 * surge;
    hipDrop = -24 * surge;
    handL = [-76, -64 - surge * 36];
    handR = [94, -68 - surge * 36];
    footL = [-46, 0];
    footR = [48, 0];
    capBounce = -10 * surge;
  } else if (st === 'intro') {
    if (isAtam) {
      const drop = 1 - Math.pow(1 - clamp(u * 1.7, 0, 1), 3);
      hipDrop = lerp(-150, 24, drop) + (u > 0.6 ? lerp(24, 6, (u - 0.6) / 0.4) : 0);
      sq = u < 0.55 ? 1.12 : lerp(0.84, 1.0, (u - 0.55) / 0.45);
      handR = u > 0.58 ? [24, -124] : [86, 40];
      handL = [-54, 12];
      capBounce = u > 0.58 ? -6 : 12;
    } else {
      alpha = clamp(u * 1.6, 0.15, 1);
      hipDrop = lerp(-42, 4, clamp(u * 1.4, 0, 1));
      handL = [-46, -18];
      handR = [62, -48];
      fistR = false;
    }
  } else if (st === 'walk') {
    const dir = F.vx * F.facing >= 0 ? 1 : -1;
    lean = (isAtam ? 0.22 : 0.12) * dir;
    hipDrop = (!isAtam && awakened) ? (-16 + Math.abs(walkCy) * 4) : ((isAtam ? 14 : 6) + Math.abs(walkCy) * (isAtam ? 10 : 5));
    footL = [-30 + walkCy * (isAtam ? 48 : 38) * dir, Math.max(0, walkCy2) * -32];
    footR = [30 - walkCy * (isAtam ? 48 : 38) * dir, Math.max(0, -walkCy2) * -32];
    handL = isAtam ? [36 - walkCy * 24, -36 + walkCy2 * 10] : [-20 - walkCy * 18, 22 + walkCy2 * 10];
    handR = isAtam ? [72 + walkCy * 26, -20 - walkCy2 * 10] : [78 + walkCy * 20, -24 - walkCy2 * 8];
  } else if (st === 'doublejump') {
    bodyRot = u * TAU;
    sq = 0.92;
    hipDrop = 10;
    footL = [-18, -56]; footR = [28, -52];
    handL = [20, -20]; handR = [44, -18];
  } else if (st === 'jump' || st === 'fall') {
    const rising = (F.vy || 0) < 0;
    lean = rising ? 0.14 : -0.06;
    sq = rising ? 1.11 : 0.93;
    hipDrop = rising ? -12 : 8;
    footL = [-24, rising ? -52 : -22];
    footR = [36, rising ? -26 : -48];
    handL = [26, rising ? -72 : -84];
    handR = [72, rising ? -58 : -72];
    capBounce = rising ? 6 : -10;
  } else if (st === 'dash') {
    if (isAtam) {
      lean = 0.44; headTilt = -0.24; sq = 0.86; hipDrop = 36;
      footL = [-74, -8]; footR = [54, -14];
      handL = [-68, 22]; handR = [106, -12];
      smearR = true;
    } else {
      alpha = 0.52; lean = 0.24; sq = 1.06; hipDrop = 12;
      footL = [-54, -24]; footR = [48, -16];
      handL = [-58, -10]; handR = [98, -28];
      fistR = false; smearR = true;
    }
  } else if (st === 'punch1') {
    const snap = u < 0.2 ? -0.35 * (u / 0.2) : (u < 0.56 ? lerp(-0.35, 1.18, (u - 0.2) / 0.36) : lerp(1.18, 0, (u - 0.56) / 0.44));
    if (isAtam) {
      lean = 0.12 + snap * 0.24; hipDrop = 14 + snap * 8;
      handR = [lerp(40, 174, clamp(snap, -0.3, 1.18)), lerp(-14, -28, clamp(snap, 0, 1))];
      handL = [26 - snap * 24, -34]; footR = [52 + snap * 16, 0];
      smearR = u > 0.15 && u < 0.58;
    } else {
      lean = 0.06 + snap * 0.20; hipDrop = 10 + snap * 6;
      handR = [lerp(30, 184, clamp(snap, -0.3, 1.2)), lerp(-22, -32, clamp(snap, 0, 1))];
      handL = [-32, 16]; palmStrike = true; fistR = false; footR = [60 + snap * 18, 0];
      smearR = u > 0.15 && u < 0.6;
    }
  } else if (st === 'punch2') {
    const snap = u < 0.22 ? -0.45 * (u / 0.22) : (u < 0.58 ? lerp(-0.45, 1.24, (u - 0.22) / 0.36) : lerp(1.24, 0, (u - 0.58) / 0.42));
    if (isAtam) {
      lean = 0.16 + snap * 0.30; hipDrop = 24 - snap * 10;
      handL = [lerp(10, 180, clamp(snap, -0.3, 1.22)), lerp(34, -52, clamp(snap, 0, 1))];
      handR = [16 - snap * 26, 8]; smearL = u > 0.18 && u < 0.62;
    } else {
      lean = -0.05 + snap * 0.26; hipDrop = 8;
      handL = [lerp(-30, 190, clamp(snap, -0.3, 1.22)), lerp(-76, -10, clamp(snap, 0, 1))];
      handR = [-38, 12]; fistL = false; smearL = u > 0.18 && u < 0.64;
    }
  } else if (st === 'punch3') {
    const snap = u < 0.24 ? -0.5 * (u / 0.24) : (u < 0.62 ? lerp(-0.5, 1.28, (u - 0.24) / 0.38) : lerp(1.28, 0, (u - 0.62) / 0.38));
    if (isAtam) {
      lean = 0.38 * clamp(snap, 0, 1); sq = 1 - snap * 0.08; hipDrop = 16;
      handR = [lerp(-40, 198, clamp(snap, -0.3, 1.25)), lerp(-40, -34, clamp(snap, 0, 1))];
      handL = [-54, 14]; footR = [68, snap > 0.35 ? -18 : 0];
      smearR = u > 0.18 && u < 0.68;
    } else {
      lean = -0.18 * clamp(snap, 0, 1); headTilt = -0.18 * clamp(snap, 0, 1);
      sq = 1 + snap * 0.14; hipDrop = 26 - snap * 48;
      handR = [lerp(36, 128, clamp(snap, -0.3, 1.2)), lerp(44, -172, clamp(snap, -0.3, 1.25))];
      handL = [-34, 22]; footR = [44, snap > 0.35 ? -44 : 0];
      smearR = u > 0.18 && u < 0.68;
    }
  } else if (st === 'kick') {
    const snap = u < 0.18 ? -0.25 * (u / 0.18) : (u < 0.64 ? lerp(-0.25, 1.18, (u - 0.18) / 0.46) : lerp(1.18, 0, (u - 0.64) / 0.36));
    if (isAtam) {
      lean = -0.46 * clamp(snap, 0, 1); hipDrop = lerp(12, 82, clamp(snap, 0, 1)); sq = 0.90;
      footL = [-54, 0]; footR = [lerp(28, 192, clamp(snap, 0, 1.15)), -8];
      handL = [-68, 54]; handR = [28, -28]; smearLeg = u > 0.16 && u < 0.66;
    } else {
      lean = -0.32 * clamp(snap, 0, 1); headTilt = 0.16 * clamp(snap, 0, 1); hipDrop = 6;
      footL = [-36, 0]; footR = [lerp(20, 196, clamp(snap, -0.2, 1.18)), lerp(-22, -162, clamp(snap, 0, 1.12))];
      handL = [-56, -24]; handR = [42, -52]; smearLeg = u > 0.16 && u < 0.66;
    }
  } else if (st === 'airkick') {
    if (isAtam) {
      lean = 0.32; hipDrop = -6; footL = [48, -56]; footR = [88, -42];
      handL = [-46, -42]; handR = [58, -58]; smearLeg = true;
    } else {
      lean = -0.34; hipDrop = -10; footL = [-38, -56]; footR = [164, 34];
      handL = [-58, -52]; handR = [22, -74]; smearLeg = true;
    }
  } else if (st === 'skill') {
    if (isAtam) {
      lean = lerp(-0.22, 0.32, clamp(u * 2.4, 0, 1)); hipDrop = 16;
      handR = u < 0.3
        ? [lerp(22, -18, u / 0.3), lerp(-120, -110, u / 0.3)]
        : [lerp(-18, 172, clamp((u - 0.3) / 0.25, 0, 1)), lerp(-100, -32, clamp((u - 0.3) / 0.25, 0, 1))];
      handL = [-44, 10]; fistR = false; smearR = u > 0.28 && u < 0.62;
    } else {
      if (u < 0.35) {
        alpha = lerp(1, 0.08, u / 0.35); sq = lerp(1, 1.32, u / 0.35);
        handL = [22, -40]; handR = [28, -40];
      } else {
        const s = clamp((u - 0.35) / 0.28, 0, 1);
        alpha = lerp(0.15, 1, s); lean = 0.28 * s;
        handL = [lerp(-40, 176, s), lerp(-70, 18, s)];
        handR = [lerp(-20, 182, s), lerp(28, -62, s)];
        fistL = false; fistR = false; smearL = s < 0.85; smearR = s < 0.85;
      }
    }
  } else if (st === 'special') {
    if (isAtam) {
      const flurry = Math.sin(t * 56);
      lean = 0.38; sq = 0.94 + Math.abs(flurry) * 0.08; hipDrop = 18;
      footL = [-62, -12]; footR = [58, -16];
      handL = [lerp(60, 192, 0.5 + 0.5 * flurry), -46 + flurry * 24];
      handR = [lerp(60, 192, 0.5 - 0.5 * flurry), -14 - flurry * 24];
      smearL = true; smearR = true;
    } else {
      hipDrop = -32 + Math.sin(t * 24) * 5;
      if (u < 0.35) {
        lean = -0.18 * (u / 0.35); handL = [26, -54]; handR = [44, -14];
        fistL = false; fistR = false;
      } else {
        const f = clamp((u - 0.35) / 0.18, 0, 1);
        lean = 0.22 * f; sq = 1.08;
        handL = [lerp(26, 156, f), lerp(-54, -40, f)];
        handR = [lerp(44, 166, f), lerp(-14, -18, f)];
        fistL = false; fistR = false; palmStrike = true;
      }
    }
  } else if (st === 'block') {
    lean = -0.14; hipDrop = 24; sq = 0.92;
    footL = [-44, 0]; footR = [40, 0];
    handL = [54, -52]; handR = [64, -22];
  } else if (st === 'taunt') {
    const bounce = Math.sin(t * 14);
    if (isAtam) {
      lean = -0.05; headTilt = Math.sin(t * 10) * 0.14; hipDrop = 10 + Math.abs(bounce) * 10;
      handL = [-28, -36 + bounce * 6]; handR = [66, -36 - bounce * 6];
      fingersUp = true; fistL = false; fistR = false; capBounce = bounce * 4;
    } else {
      lean = -0.10; headTilt = -0.06; hipDrop = 4;
      handL = [-36, 46]; handR = [82, -62 + bounce * 9]; fistR = false;
    }
  } else if (st === 'hit' || st === 'knockdown') {
    const recoil = Math.sin(clamp(u, 0, 1) * Math.PI);
    lean = st === 'knockdown' ? -0.62 : -0.36 * recoil;
    headTilt = -0.28 * recoil; hipDrop = st === 'knockdown' ? 28 : 14; sq = 0.88;
    footL = [-46, st === 'knockdown' ? -30 : 0]; footR = [36, -24 * recoil];
    handL = [-58, -48]; handR = [34, -74]; fistL = false; fistR = false;
    capBounce = -12 * recoil;
  } else if (st === 'ko') {
    const k = clamp(u * 2.2, 0, 1);
    bodyRot = -Math.PI * 0.48 * k; hipDrop = 12 + k * 46;
    footL = [-42, -10]; footR = [44, -24]; handL = [-68, -12]; handR = [68, 22];
    fistL = false; fistR = false;
  } else if (st === 'win') {
    if (isAtam) {
      const jump = Math.abs(Math.sin(t * 7.2));
      headTilt = Math.sin(t * 7.2) * 0.12; hipDrop = -jump * 36; sq = 1 + jump * 0.08;
      handL = [-48, -132 - jump * 16]; handR = [78, -138 - jump * 16]; capBounce = -jump * 14;
    } else {
      hipDrop = -28 + Math.sin(t * 4) * 10; lean = -0.04;
      handL = [20, -18]; handR = [-16, -22]; footL = [-24, -18]; footR = [28, -28];
    }
  }

  return {
    lean, headTilt, hipDrop, sq, footL, footR, handL, handR,
    fistL, fistR, palmStrike, fingersUp, smearR, smearL, smearLeg,
    bodyRot, alpha, capBounce,
  };
}

// —— DISTINCT HEAD RENDERERS (Base + Awakened Transformed Head!) ——
export function drawCharacterHead(id, { expr, blink = 0, t = 0, secVelY = 0, rimCol = null, capMissing = false, capBounce = 0, awakened = false } = {}) {
  const meta = CHAR_META[id];
  const P = meta.pal;
  const look = expr?.look || [0.3, 0];
  const turnX = clamp(look[0] * 10, -8, 8);
  const jawDrop = (expr?.mouthO || 0) * 14;
  const bounceY = clamp(-secVelY * 0.024, -10, 10);

  if (id === 'atam') {
    // Blazing Golden-Orange Overdrive Aura Spikes behind Atam's head when Awakened!
    if (awakened) {
      const fl = Math.sin(t * 28) * 8;
      shape(spline([
        [-78, 12], [-118, -24 + fl], [-92, -52], [-128, -94 - fl], [-76, -112],
        [-84, -158 + fl], [-32, -134], [8, -172 - fl], [46, -132], [92, -150 + fl],
        [78, -92], [108, -62 - fl], [74, -18],
      ]), { fill: '#F97316', lw: 4.5, line: INK, shade: () => fillOnly(ell(-10, -82, 74, 62, 16), '#FFE066', { boil: 0.5, alpha: 0.75 }) });
    }

    shape(ell(-68 - turnX * 0.45, 6, 14, 21, 14), {
      fill: P.skin, lw: 4.5,
      shade: () => fillOnly(ell(-66 - turnX * 0.45, 8, 6, 10, 10), P.skinS, { boil: 0.2 }),
    });

    const HD = spline([
      [-8, -96], [46, -90], [74, -48], [74, 12], [58, 66 + jawDrop * 0.35],
      [28, 95 + jawDrop], [0, 99 + jawDrop], [-38, 78 + jawDrop * 0.35], [-66, 30], [-70, -28], [-48, -82],
    ]);
    shape(HD, {
      fill: P.skin, lw: 5.2,
      shade: () => {
        fillOnly(spline([[-82, -26], [-42, -104], [-88, -106]]), P.skinS, { boil: 0.25 });
        fillOnly(spline([[-42, 60], [8, 78 + jawDrop * 0.4], [70, 52], [78, 114], [-52, 114]]), P.skinS, { boil: 0.3 });
        if (rimCol || awakened) {
          fillOnly(spline([[64, -52], [82, -32], [80, 30], [64, 68], [54, 58], [66, 14], [64, -28]]), awakened ? '#FFE066' : rimCol, { boil: 0.15, alpha: awakened ? 0.55 : 0.32 });
        }
      },
    });

    if (expr?.blush) {
      fillOnly(ell(-34 + turnX * 0.6, 28, 14, 7, 10), SHARED.blush, { boil: 0 });
      fillOnly(ell(48 + turnX * 0.6, 26, 13, 6.5, 10), SHARED.blush, { boil: 0 });
    }

    // Short cropped dark hair (flares gold-orange at tips if awakened!)
    shape(spline([
      [-72, -20], [-76, -64], [-48, -98], [4, -106], [52, -94], [74, -58], [70, -24],
      [54, -48], [16, -60], [-30, -56], [-62, -40],
    ]), { fill: awakened ? '#7C2D12' : P.hair, lw: 4.5 });

    // DETAILED MERCEDES-AMG PETRONAS SNAPBACK CAP (+ Cyber Overdrive Mode!)
    if (!capMissing) {
      push();
      translate(4, -74 + bounceY * 0.8 + capBounce);
      rotate(-0.15 + Math.sin(t * 6.5) * 0.02);
      // Rear snapback plastic strap hint on left
      shape(rr(-84, 4, 18, 13, 4), { fill: '#27272A', lw: 3.2 });
      // Flat brim tilted right with under-brim shadow & white/teal trim
      shape(spline([
        [-72, 16], [-16, 4], [60, 8], [122, 22], [116, 39], [52, 34], [-20, 26], [-70, 26],
      ]), {
        fill: P.capS, lw: 5.0,
        shade: () => {
          fillOnly(rect(10, 26, 112, 14), '#090A0E', { boil: 0 });
          stroke([[50, 28], [115, 34]], 3.5, { line: awakened ? '#2DD4BF' : P.capTrim, boil: 0.15 });
        },
      });
      // Multi-panel crown dome
      shape(spline([
        [-78, 22], [-80, -22], [-50, -56], [4, -62], [60, -48], [78, -8], [72, 20], [18, 14], [-40, 16],
      ]), {
        fill: awakened ? '#111827' : P.cap, lw: 5.2,
        shade: () => {
          fillOnly(spline([[-84, -16], [-46, -62], [-18, -62], [-34, 18], [-82, 24]]), P.capS, { boil: 0.2 });
          // Panel stitching lines
          stroke([[2, -60], [6, 12]], 2.4, { line: awakened ? '#2DD4BF' : '#33374A', boil: 0.1 });
          stroke([[-38, -50], [-42, 14]], 2.0, { line: '#2A2D3D', boil: 0.1 });
          stroke([[44, -46], [50, 14]], 2.0, { line: '#2A2D3D', boil: 0.1 });
        },
      });
      shape(ell(2, -62, 9, 5, 10), { fill: awakened ? '#2DD4BF' : P.capS, lw: 3.4 });
      // Crisp Mercedes 3-point star + Petronas teal bar (glows neon when Awakened!)
      const ex = -16, ey = -18;
      const starCol = awakened ? '#FFE066' : '#F8FAFC';
      stroke(ell(ex, ey, 14, 14, 16), 3.0, { line: starCol, boil: 0 });
      stroke([[ex, ey - 13], [ex, ey], [ex - 11, ey + 7]], 2.5, { line: starCol, boil: 0 });
      stroke([[ex, ey], [ex + 11, ey + 7]], 2.5, { line: starCol, boil: 0 });
      fillOnly(rr(8, -24, 34, 5, 2), starCol, { boil: 0 });
      fillOnly(rr(8, -16, 30, 4, 2), '#2DD4BF', { boil: 0 });
      fillOnly(rr(8, -10, 24, 3, 1.5), awakened ? '#F97316' : '#CBD5E1', { boil: 0 });
      pop();
    }

    const fX = turnX * 0.75;
    drawEye(-14 + fX, -8, 25, 29, {
      lid: expr?.lid ?? 0.08, lower: expr?.lower ?? 0.02, look,
      pupil: 5.0, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal', glowCol: expr?.glowCol,
    });
    drawEye(36 + fX, -10, 23, 27, {
      lid: expr?.lid ?? 0.08, lower: expr?.lower ?? 0.02, look,
      pupil: 4.8, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal', glowCol: expr?.glowCol,
    });

    // ATAM OVERDRIVE CYBER-VISOR DEPLOYED OVER EYES!
    if (awakened) {
      const sweep = ((t * 1.4) % 1) * 140 - 70;
      shape(spline([
        [-58 + fX, -28], [66 + fX, -32], [74 + fX, -4], [52 + fX, 16], [-42 + fX, 18], [-64 + fX, -4],
      ]), {
        fill: 'rgba(20, 184, 166, 0.72)', lw: 4.5, line: '#FFE066',
        shade: () => {
          fillOnly([[sweep - 14, -40], [sweep + 6, -40], [sweep - 18, 30], [sweep - 38, 30]], 'rgba(255,255,255,0.65)', { boil: 0 });
          stroke([[-46 + fX, -8], [58 + fX, -10]], 3, { line: '#CCFBF1', boil: 0 });
        },
      });
    } else {
      drawEyebrow(-16 + fX, -44, expr?.browLevel ?? 1.1, { w: 42, tilt: expr?.browTilt ?? 0.14, arch: expr?.browArch ?? 0.2, side: -1, lw: 4.6 });
      drawEyebrow(36 + fX, -45, expr?.browLevel ?? 1.1, { w: 40, tilt: expr?.browTilt ?? 0.14, arch: expr?.browArch ?? 0.2, side: 1, lw: 4.6 });
    }

    const nX = turnX * 1.1;
    shape(spline([[12 + nX, 2], [24 + nX, 20], [34 + nX, 30], [26 + nX, 40], [12 + nX, 36]]), {
      fill: P.skin, lw: 4.2,
      shade: () => fillOnly(ell(26 + nX, 35, 9, 5.5, 8), P.skinS, { boil: 0.2 }),
    });

    const mX = turnX * 0.85;
    stroke(quad([-8 + mX, 53], [13 + mX, 46], [35 + mX, 53], 10), 4.2, { line: '#36231C', boil: 0.2 });
    drawMouth(13 + mX, 66 + jawDrop * 0.22, 46, {
      o: expr?.mouthO ?? 0.02, sm: expr?.mouthSm ?? 0.42, kind: expr?.mouthKind || 'normal', lw: 4.4,
    });
  } else {
    // —— AIMAN HEAD (Base Cool Wavy Hair -> Void Emperor Spiked Electric Crown + Glowing Cyan Eyes!) ——
    shape(ell(-80 - turnX * 0.45, 10, 16, 23, 14), {
      fill: P.skin, lw: 4.6,
      shade: () => fillOnly(ell(-78 - turnX * 0.45, 12, 7, 11, 10), P.skinS, { boil: 0.2 }),
    });

    const HD = spline([
      [-10, -98], [56, -92], [86, -48], [88, 16], [76, 72 + jawDrop * 0.35],
      [40, 100 + jawDrop], [-2, 103 + jawDrop], [-52, 86 + jawDrop * 0.35], [-78, 38], [-82, -28], [-56, -82],
    ]);
    shape(HD, {
      fill: P.skin, lw: 5.4,
      shade: () => {
        fillOnly(spline([[-94, -26], [-50, -108], [-98, -110]]), P.skinS, { boil: 0.25 });
        fillOnly(spline([[-54, 62], [10, 82 + jawDrop * 0.4], [86, 54], [92, 118], [-64, 118]]), P.skinS, { boil: 0.3 });
        if (rimCol || awakened) {
          fillOnly(spline([[76, -54], [94, -32], [94, 34], [78, 72], [68, 62], [79, 16], [76, -28]]), awakened ? '#38BDF8' : rimCol, { boil: 0.15, alpha: awakened ? 0.55 : 0.32 });
        }
      },
    });

    const hLift = bounceY * 1.1;
    if (awakened) {
      // AIMAN VOID EMPEROR SUPER-SPIKED ELECTRIC HAIR!
      const spk = Math.sin(t * 24) * 6;
      shape(spline([
        [-88, -12], [-118, -56 + spk], [-92, -88], [-116, -142 - spk], [-56, -124],
        [-38, -184 + spk], [4, -138], [40, -188 - spk], [64, -126], [116, -144 + spk],
        [94, -78], [114, -44 - spk], [88, -16],
        [68, -46], [42, -26], [14, -50], [-18, -28], [-48, -48], [-74, -24],
      ]), {
        fill: '#131126', lw: 5.2, line: '#38BDF8',
        shade: () => {
          fillOnly(spline([[-60, -130], [-36, -176], [2, -134], [38, -180], [64, -124], [10, -96]]), '#7C3AED', { boil: 0.3, alpha: 0.65 });
          fillOnly(ell(10, -116, 48, 22, 14), '#38BDF8', { boil: 0.3, alpha: 0.45 });
        },
      });
      // Crackling electric hair arcs
      stroke([[-76, -110], [-42, -152], [-12, -122]], 3.2, { line: '#7DD3FC', boil: 0.5 });
      stroke([[30, -158], [62, -122], [92, -132]], 3.2, { line: '#E0F2FE', boil: 0.5 });
    } else {
      // Base voluminous layered wavy/curly short black hair
      shape(spline([
        [-86, -10 - hLift * 0.3], [-98, -46 - hLift * 0.6], [-90, -88 - hLift * 0.9],
        [-64, -124 - hLift], [-26, -138 - hLift * 1.1], [12, -130 - hLift], [48, -134 - hLift * 1.1],
        [82, -108 - hLift * 0.9], [98, -68 - hLift * 0.6], [90, -18 - hLift * 0.3],
        [74, -44], [54, -26], [34, -46], [12, -26], [-14, -48], [-38, -28], [-62, -44], [-78, -22],
      ]), {
        fill: P.hair, lw: 5.4,
        shade: () => {
          fillOnly(spline([[-100, -44], [-60, -132], [-18, -136], [-32, -58], [-88, -24]]), P.hairS, { boil: 0.25 });
          fillOnly(spline([[10, -124], [56, -112], [80, -74], [48, -80], [18, -96]]), P.hairHi, { boil: 0.2 });
          fillOnly(ell(-34, -96, 24, 13, 12), P.hairHi, { boil: 0.2, alpha: 0.72 });
        },
      });
      stroke(quad([-50, -64], [-32, -82], [-14, -60], 8), 3.4, { line: P.hairHi, boil: 0.15 });
      stroke(quad([10, -68], [32, -88], [54, -64], 8), 3.4, { line: P.hairHi, boil: 0.15 });
      stroke(quad([-12, -104], [8, -118], [30, -100], 8), 3.0, { line: P.hairHi, boil: 0.15 });
    }

    const fX = turnX * 0.75;
    drawEye(-18 + fX, -6, 25, 22, {
      lid: expr?.lid ?? 0.34, lower: expr?.lower ?? 0.08, look,
      pupil: 4.5, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal',
      glowCol: expr?.glowCol, neonPure: expr?.neonPure,
    });
    drawEye(40 + fX, -8, 24, 21, {
      lid: expr?.lid ?? 0.34, lower: expr?.lower ?? 0.08, look,
      pupil: 4.3, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal',
      glowCol: expr?.glowCol, neonPure: expr?.neonPure,
    });
    // Electric eye flare trails in Void Emperor Form!
    if (awakened) {
      stroke([[-42 + fX, -10], [-74 + fX, -22 + Math.sin(t * 24) * 5]], 3.6, { line: '#38BDF8', boil: 0.4 });
      stroke([[64 + fX, -12], [94 + fX, -24 - Math.sin(t * 24) * 5]], 3.6, { line: '#38BDF8', boil: 0.4 });
    }

    drawEyebrow(-19 + fX, -38, expr?.browLevel ?? 0.85, { w: 48, tilt: expr?.browTilt ?? 0.42, side: -1, lw: 6.2, col: awakened ? '#38BDF8' : INK });
    drawEyebrow(40 + fX, -39, expr?.browLevel ?? 0.85, { w: 46, tilt: expr?.browTilt ?? 0.42, side: 1, lw: 6.2, col: awakened ? '#38BDF8' : INK });

    const nX = turnX * 1.1;
    shape(spline([[14 + nX, -4], [24 + nX, 22], [40 + nX, 34], [32 + nX, 46], [12 + nX, 42]]), {
      fill: P.skin, lw: 4.4,
      shade: () => fillOnly(ell(32 + nX, 40, 10, 6, 8), P.skinS, { boil: 0.2 }),
    });

    const mX = turnX * 0.85;
    drawMouth(15 + mX, 72 + jawDrop * 0.22, 50, {
      o: expr?.mouthO ?? 0.02, sm: expr?.mouthSm ?? 0.16, kind: expr?.mouthKind || 'normal', lw: 4.6,
    });
  }
}

// —— Main Full-Body 2-Bone IK Fighter Renderer (Base Detailed + Transformed Ultimate!) ——
export function drawFighter(F, t, { rimCol = null } = {}) {
  const isAtam = F.id === 'atam';
  const awakened = (F.awakened || 0) > 0;
  const meta = CHAR_META[F.id];
  const P = meta.pal;
  const pose = computeCombatPose(F, t);
  const expr = getExpression(F.state, F.id, awakened);

  const blinkPhase = (t * 0.42 + (isAtam ? 0.1 : 0.65)) % 1;
  const blink = (F.state === 'idle' || F.state === 'walk') && blinkPhase > 0.94
    ? Math.sin(((blinkPhase - 0.94) / 0.06) * Math.PI)
    : 0;

  const invSqX = 1 / Math.sqrt(Math.max(0.6, pose.sq));
  const baseScale = awakened ? 0.59 : 0.56; // Awakened form grows slightly more imposing!
  const sx = baseScale * meta.stats.scaleX;
  const sy = baseScale * meta.stats.scaleY;

  // Ground shadow (+ Awakening Energy Magic Ring on the floor!)
  const shadowScale = clamp(1 - (F.groundDist || 0) / 360, 0.35, 1);
  fillOnly(ell(F.x, F.groundY + 6, (isAtam ? 60 : 66) * shadowScale, 14 * shadowScale, 16), 'rgba(15, 10, 26, 0.48)', { boil: 0 });
  if (awakened) {
    const rPulse = 1 + 0.08 * Math.sin(t * 14);
    stroke(ell(F.x, F.groundY + 4, 88 * rPulse, 20 * rPulse, 22), 4.2, { line: P.aura, alpha: 0.85, boil: 0.5 });
    stroke(ell(F.x, F.groundY + 4, 58 * rPulse, 13 * rPulse, 18), 3, { line: P.auraHi, alpha: 0.8, boil: 0.3 });
  }

  // Blazing Ultimate Aura Envelope!
  if (awakened || F.energy >= 100 || F.state === 'special' || F.state === 'transform') {
    const pulse = 1 + 0.14 * Math.sin(t * 18);
    fillOnly(ell(F.x, F.y - 140, (awakened ? 96 : 74) * pulse, (awakened ? 168 : 138) * pulse, 20), P.aura, {
      boil: 0.85, alpha: awakened ? 0.30 : (F.state === 'special' ? 0.34 : 0.16),
    });
    if (awakened) {
      // Rising energy aura flames / lightning arcs!
      for (let i = 0; i < 4; i++) {
        const ph = (t * 2.2 + i * 0.25) % 1;
        const ax = F.x + Math.sin(t * 9 + i * 2.1) * 58;
        const ay = F.y - 20 - ph * 255;
        dot(ax, ay, 6 * (1 - ph) + 2, i % 2 ? P.auraHi : P.auraSub);
      }
    }
  }

  push();
  translate(F.x, F.y);
  if (pose.bodyRot) {
    translate(0, -130);
    rotate(pose.bodyRot * F.facing);
    translate(0, 130);
  }
  scale(sx * F.facing * invSqX, sy * pose.sq);

  // —— TRANSFORMED BACK WINGS / TURBO THRUSTERS (Behind Body!) ——
  if (awakened) {
    push();
    translate(0, pose.hipDrop);
    rotate(pose.lean);
    if (isAtam) {
      // ATAM OVERDRIVE: Twin Cyber-Turbo Jet Thruster Fins behind back!
      const jet = 1 + 0.25 * Math.sin(t * 36);
      shape(spline([[-54, -330], [-124, -372], [-146, -330], [-82, -280]]), {
        fill: '#1E293B', lw: 4.5,
        shade: () => fillOnly(spline([[-64, -326], [-118, -360], [-126, -334], [-80, -296]]), '#F97316', { boil: 0.2 }),
      });
      // Blazing thruster exhaust flame!
      shape([[-136, -346], [-192 * jet, -372], [-164, -332], [-198 * jet, -312], [-124, -310]], {
        fill: '#2DD4BF', lw: 3.5, line: '#FFE066', boil: 0.7,
      });
    } else {
      // AIMAN VOID EMPEROR: Floating Twin Energy Wing-Fins & Orbiting Runes!
      const flap = Math.sin(t * 8) * 14;
      for (const sgn of [-1, 1]) {
        shape(spline([
          [sgn * 48, -332], [sgn * 138, -424 + flap], [sgn * 182, -364 + flap * 0.5],
          [sgn * 118, -312], [sgn * 158, -264 - flap * 0.4], [sgn * 58, -262],
        ]), {
          fill: 'rgba(139, 92, 246, 0.58)', lw: 4.2, line: '#38BDF8', boil: 0.6,
          shade: () => fillOnly(spline([[sgn * 62, -326], [sgn * 132, -396 + flap], [sgn * 150, -354], [sgn * 82, -296]]), '#E0F2FE', { boil: 0.3, alpha: 0.6 }),
        });
      }
    }
    pop();
  }

  const flashWhite = F.hitFlash > 0;
  const skinCol = flashWhite ? '#FFF5EB' : P.skin;
  const shirtCol = flashWhite ? '#FFFFFF' : (awakened ? (isAtam ? '#18181B' : '#131126') : P.shirt);
  const shirtShade = awakened ? (isAtam ? '#09090B' : '#090714') : P.shirtS;
  const pantsCol = awakened ? (isAtam ? '#1E293B' : '#1E1B4B') : P.pants;
  const pantsShade = awakened ? (isAtam ? '#0F172A' : '#0F0D29') : P.pantsS;

  // —— 2-BONE IK LEGS (Ultra-Detailed Joggers vs Tailored Chinos!) ——
  const legs = [
    { dx: isAtam ? -24 : -28, foot: pose.footL, kickSmear: false },
    { dx: isAtam ? 24 : 28, foot: pose.footR, kickSmear: pose.smearLeg },
  ];
  for (const leg of legs) {
    const hip = [leg.dx, -196 + pose.hipDrop];
    const ank = [leg.foot[0], -22 + leg.foot[1]];
    const legIK = solveIK2(hip, ank, isAtam ? 92 : 98, isAtam ? 90 : 96, 1);

    if (leg.kickSmear) {
      fillOnly([
        [hip[0] + 20, hip[1] + 55], [ank[0] - 25, ank[1] + 95],
        [ank[0] + 22, ank[1] + 10], [ank[0] - 10, ank[1] - 24],
      ], P.aura, { boil: 0, alpha: 0.48 });
      stroke([[ank[0] - 54, ank[1] + 75], [ank[0] + 16, ank[1] + 4]], 6.5, { line: '#FFFFFF', alpha: 0.88, boil: 0 });
    }

    drawIKLimb(legIK.root, legIK.elbow, legIK.end,
      isAtam ? 47 : 36,
      isAtam ? 43 : 33,
      isAtam ? 24 : 30,
      { fill: pantsCol, shadeFill: pantsShade, lw: 5.4, seamlessRoot: false }
    );

    // Detailed trouser stitching & creases!
    const kneeMid = quadPoint(legIK.root, legIK.elbow, legIK.end, 0.5);
    const thighMid = quadPoint(legIK.root, legIK.elbow, legIK.end, 0.28);
    if (isAtam) {
      // Side streetwear stripe + cargo pocket outline + jogger elastic cuff!
      stroke([legIK.root, legIK.elbow, legIK.end], 3.2, { line: awakened ? '#2DD4BF' : P.pantsHi, alpha: awakened ? 0.9 : 0.7, boil: 0.2 });
      stroke([[thighMid[0] - 8, thighMid[1] - 4], [thighMid[0] + 10, thighMid[1] + 2]], 2.6, { line: pantsShade });
      shape(rr(ank[0] - 16, ank[1] - 11, 32, 15, 5), { fill: awakened ? '#F97316' : P.pantsS, lw: 4.2 });
    } else {
      // Crisp pressed chino crease + folded cuff hem!
      stroke([[kneeMid[0] - 7, kneeMid[1] - 3], [kneeMid[0] + 7, kneeMid[1] + 3]], 2.6, { line: awakened ? '#38BDF8' : P.pantsS });
      if (awakened) stroke([legIK.root, legIK.elbow, legIK.end], 3.0, { line: '#A855F7', alpha: 0.85, boil: 0.25 });
      shape(rr(ank[0] - 16, ank[1] - 6, 32, 9, 2), { fill: pantsShade, lw: 3.4 });
    }

    // Ultra-Detailed Sneakers (with shoelaces, sole tread, pull-tab & jet boosters!)
    push();
    translate(ank[0], ank[1]);
    if (leg.foot[1] < -20) rotate(-0.35);
    if (awakened && isAtam) {
      // Rocket booster flame shooting from Atam's heel!
      shape([[-18, 12], [-56 - Math.sin(t * 40) * 14, 16], [-22, 24]], { fill: '#2DD4BF', lw: 2.8, line: '#FFE066', boil: 0.5 });
    }
    const shoePts = isAtam
      ? spline([[-24, 24], [-22, -2], [10, -7], [48, 8], [46, 25]])
      : spline([[-20, 22], [-18, 3], [14, -1], [44, 10], [42, 23]]);
    shape(shoePts, {
      fill: awakened ? (isAtam ? '#F97316' : '#0F172A') : P.shoe, lw: 4.8,
      shade: () => {
        fillOnly(rect(-28, 15, 82, 13), P.sole, { boil: 0.2 });
        // Midsole stripe & side accent swoosh
        stroke([[4, 4], [30, 11]], 4.5, { line: awakened ? P.auraSub : P.shoeAccent, boil: 0.1 });
        // Shoelace ticks
        stroke([[4, -1], [10, 3]], 2.6, { line: '#F8FAFC', boil: 0 });
        stroke([[12, 1], [18, 5]], 2.6, { line: '#F8FAFC', boil: 0 });
        // Heel pull-tab
        stroke([[-19, 0], [-24, -7]], 3.6, { line: P.shoeAccent, boil: 0 });
      },
    });
    pop();
  }

  // —— UPPER BODY (Hip Pivot) ——
  push();
  translate(0, pose.hipDrop);
  rotate(pose.lean);

  const shB = isAtam ? [-48, -338] : [-58, -352];
  const shF = isAtam ? [48, -336] : [58, -350];

  const drawFighterArm = (shBase, handRel, sideSign, fist, hasSmear, isFront) => {
    const target = [shBase[0] + handRel[0], shBase[1] + handRel[1]];
    const armLen = isAtam ? 70 : 75;
    const ik = solveNaturalArmIK(shBase, target, armLen, armLen - 2, sideSign);

    if (hasSmear) {
      fillOnly([
        ik.root, [ik.end[0] - 58, ik.end[1] - 30],
        [ik.end[0] + 22, ik.end[1]], [ik.end[0] - 58, ik.end[1] + 30],
      ], awakened ? P.auraSub : P.aura, { boil: 0, alpha: 0.48 });
      stroke([[ik.end[0] - 84, ik.end[1]], [ik.end[0] + 16, ik.end[1]]], 6.4, { line: '#FFFFFF', alpha: 0.9, boil: 0 });
    }

    // Forearm (Armored dark sleeve when awakened, natural skin when base!)
    drawIKLimb(ik.root, ik.elbow, ik.end, 27, 23, 20, {
      fill: awakened ? (isAtam ? '#27272A' : '#1E1B4B') : skinCol,
      shadeFill: awakened ? '#09090B' : P.skinS,
      lw: 5.2, seamlessRoot: true,
    });
    if (awakened) {
      // Glowing energy seam along awakened forearm!
      stroke([ik.elbow, ik.end], 3.2, { line: isAtam ? '#2DD4BF' : '#38BDF8', boil: 0.25 });
    }

    // Oversized Short Sleeve with Stitched Hem!
    const sleeveU = isAtam ? 0.56 : 0.48;
    const sleeveEnd = quadPoint(ik.root, ik.elbow, ik.end, sleeveU);
    const sleeveMid = quadPoint(ik.root, ik.elbow, ik.end, sleeveU * 0.5);
    drawIKLimb(ik.root, sleeveMid, sleeveEnd, isAtam ? 47 : 43, isAtam ? 45 : 39, isAtam ? 41 : 35, {
      fill: shirtCol, shadeFill: shirtShade, lw: 5.2, seamlessRoot: true,
    });
    // Sleeve cuff stitch line
    const [stX, stY] = quadTangent(ik.root, ik.elbow, ik.end, sleeveU * 0.92);
    const sp = quadPoint(ik.root, ik.elbow, ik.end, sleeveU * 0.90);
    const snx = -stY * 18, sny = stX * 18;
    stroke([[sp[0] - snx, sp[1] - sny], [sp[0] + snx, sp[1] + sny]], 2.4, {
      line: awakened ? P.aura : shirtShade, alpha: 0.8, boil: 0.1,
    });

    // AIMAN's detailed braided black cord bracelet with metallic clasp bead!
    if (!isAtam && isFront && !awakened) {
      const wr = quadPoint(ik.root, ik.elbow, ik.end, 0.87);
      const [wtX, wtY] = quadTangent(ik.root, ik.elbow, ik.end, 0.87);
      const nx = -wtY * 12.5, ny = wtX * 12.5;
      stroke([[wr[0] - nx, wr[1] - ny], [wr[0] + nx, wr[1] + ny]], 5.5, { line: '#111116', boil: 0.1 });
      stroke([[wr[0] - nx * 0.85, wr[1] - ny * 0.85 + 3], [wr[0] + nx * 0.85, wr[1] + ny * 0.85 + 3]], 2.4, { line: '#334155', boil: 0.1 });
      dot(wr[0] + nx * 0.45, wr[1] + ny * 0.45, 3.6, '#CBD5E1');
    }

    if (!isAtam && isFront && (F.state === 'idle' || F.state === 'taunt' || F.state === 'special' || awakened)) {
      const sp2 = Math.sin(t * 20) * 9;
      stroke([[ik.end[0] - 12, ik.end[1] - 16], [ik.end[0] + sp2, ik.end[1] - 30], [ik.end[0] + 18, ik.end[1] - 10]], 2.8, { line: '#7DD3FC', alpha: 0.85, boil: 0.4 });
    }

    const glowCol = (hasSmear || F.state === 'special' || F.state === 'skill') ? P.auraHi : null;
    drawHand(ik.end[0], ik.end[1], ik.lowerAng, 16, skinCol, {
      fist, glowing: glowCol, fingersUp: pose.fingersUp, palmStrike: isFront && pose.palmStrike,
      awakened, id: F.id, t,
    });
    return ik;
  };

  // Back Arm
  drawFighterArm(shB, pose.handL, -1, pose.fistL, pose.smearL, false);

  // —— REVAMPED ULTRA-DETAILED TORSO & OUTFITS (Base + Awakened Exosuit/Monarch Armor!) ——
  if (isAtam && !awakened) {
    // Layered dark grey streetwear under-tee peeking below Atam's orange shirt!
    shape(rr(-66, -182, 132, 24, 6), { fill: P.underShirt, lw: 4.2 });
    // Dangling jogger waist drawstring cords!
    stroke([[-10, -162], [-14, -128]], 3.2, { line: '#F1F5F9', boil: 0.25 });
    stroke([[8, -162], [12, -132]], 3.2, { line: '#F1F5F9', boil: 0.25 });
    dot(-14, -128, 2.8, '#94A3B8');
    dot(12, -132, 2.8, '#94A3B8');
  } else if (!isAtam && !awakened) {
    // Khaki trouser waistband & pocket seam top peek!
    shape(rr(-56, -190, 112, 18, 4), { fill: P.pantsS, lw: 3.6 });
  }

  const torso = isAtam
    ? spline([[-26, -364], [-64, -342], [-73, -252], [-77, -172], [0, -165], [77, -172], [71, -252], [62, -342], [26, -364]])
    : spline([[-30, -378], [-74, -356], [-65, -264], [-55, -184], [0, -178], [55, -184], [65, -264], [74, -356], [30, -378]]);

  shape(torso, {
    fill: shirtCol, lw: 5.6,
    shade: () => {
      // Cel-shaded side shadow + soft chest highlight
      fillOnly(spline([[-88, -380], [-28, -354], [-34, -262], [-26, -162], [-88, -162]]), shirtShade, { boil: 0.3 });
      fillOnly(rect(-78, -196, 156, 26), shirtShade, { boil: 0.25 });
      if (!awakened) {
        fillOnly(spline([[18, -348], [58, -340], [56, -268], [32, -278]]), P.shirtHi, { boil: 0.2, alpha: isAtam ? 0.38 : 0.45 });
      }
      if (rimCol || awakened) {
        fillOnly(spline([[52, -358], [78, -348], [78, -256], [74, -170], [54, -176], [60, -262]]), awakened ? P.aura : rimCol, { boil: 0.15, alpha: awakened ? 0.42 : 0.28 });
      }

      if (awakened) {
        if (isAtam) {
          // ATAM OVERDRIVE EXOSUIT CHEST PLATES & NEON CIRCUIT LINES!
          shape(spline([[-54, -338], [54, -338], [44, -254], [0, -238], [-44, -254]]), { fill: '#C84B0E', lw: 4 });
          stroke([[-48, -242], [-24, -180], [24, -180], [48, -242]], 4.2, { line: '#2DD4BF', boil: 0.2 });
          // Glowing Hexagonal Turbo Reactor Core on Chest!
          const rPulse = 1 + 0.12 * Math.sin(t * 22);
          shape(ell(0, -288, 22 * rPulse, 22 * rPulse, 6), { fill: '#2DD4BF', lw: 3.8, line: '#FFE066' });
          fillOnly(ell(0, -288, 11 * rPulse, 11 * rPulse, 6), '#FFFFFF', { boil: 0 });
        } else {
          // AIMAN VOID EMPEROR CYBER-MONARCH CHEST ARMOR & GLOWING VOID SIGIL!
          stroke([[-56, -342], [-26, -274], [0, -220], [26, -274], [56, -342]], 4.5, { line: '#A855F7', boil: 0.25 });
          stroke([[-42, -206], [0, -186], [42, -206]], 3.6, { line: '#38BDF8', boil: 0.2 });
          const rPulse = 1 + 0.14 * Math.sin(t * 20);
          shape([[0, -328 - 4 * rPulse], [24 * rPulse, -296], [0, -264 + 4 * rPulse], [-24 * rPulse, -296]], {
            fill: '#38BDF8', lw: 4, line: '#E0F2FE',
          });
          fillOnly(ell(0, -296, 9, 13, 10), '#FFFFFF', { boil: 0 });
        }
      } else {
        // BASE OUTFIT PRO DETAILS!
        if (isAtam) {
          // Bottom hem double-stitch line + crisp woven black-orange streetwear label patch + side slit!
          stroke([[-70, -178], [70, -178]], 2.2, { line: '#7C2D12', boil: 0.15 });
          shape(rr(36, -196, 28, 15, 3), { fill: '#18181B', lw: 2.6, boil: 0.1 });
          fillOnly(rect(40, -190, 20, 4), '#F97316', { boil: 0 });
          // Subtle shoulder drop-seam & natural drapery folds
          stroke([[-56, -328], [-38, -356]], 2.4, { line: P.shirtS });
          stroke([[56, -328], [38, -356]], 2.4, { line: P.shirtS });
        } else {
          // Aiman's realistic embroidered vertical white+silver chest emblem + structured seam lines!
          stroke([[34, -296], [37, -274]], 3.6, { line: '#F1F5F9', boil: 0.08 });
          stroke([[30, -286], [40, -286]], 2.0, { line: '#94A3B8', boil: 0.08 });
          dot(35, -299, 2.4, '#CBD5E1');
          stroke([[-52, -192], [52, -192]], 2.2, { line: '#34384A', alpha: 0.7, boil: 0.1 });
        }
      }
    },
  });

  // Awakened Floating Shoulder Pauldrons!
  if (awakened) {
    if (isAtam) {
      shape(spline([[-74, -360], [-36, -374], [-28, -334], [-72, -324]]), { fill: '#F97316', lw: 4, shade: () => stroke([[-66, -346], [-40, -352]], 4, { line: '#2DD4BF' }) });
      shape(spline([[74, -360], [36, -374], [28, -334], [72, -324]]), { fill: '#F97316', lw: 4, shade: () => stroke([[66, -346], [40, -352]], 4, { line: '#2DD4BF' }) });
    } else {
      const hover = Math.sin(t * 10) * 5;
      shape(spline([[-98, -376 + hover], [-46, -388 + hover], [-42, -342 + hover], [-88, -338 + hover]]), { fill: '#1E1B4B', lw: 4.2, line: '#38BDF8' });
      shape(spline([[98, -376 - hover], [46, -388 - hover], [42, -342 - hover], [88, -338 - hover]]), { fill: '#1E1B4B', lw: 4.2, line: '#38BDF8' });
    }
  }

  // Ribbed Crew-Neck Collar (with inner shadow ring!)
  const colY = isAtam ? -364 : -378;
  shape(spline([[-34, colY], [-16, colY + 26], [16, colY + 26], [34, colY], [18, colY - 8], [-18, colY - 8]]), {
    fill: awakened ? (isAtam ? '#F97316' : '#312E81') : P.shirtS, lw: 4.6,
  });
  stroke([[-34, -274], [-10, -264]], 2.6, { line: shirtShade });
  stroke([[10, -228], [38, -222]], 2.6, { line: shirtShade });

  // Chest Nameplate Badge (Upgrades to OVERDRIVE / EMPEROR when Awakened!)
  if (!awakened) {
    const badgeY = isAtam ? -322 : -336;
    shape(rr(-32, badgeY - 9, 64, 19, 6), { fill: isAtam ? '#FFE066' : '#38BDF8', lw: 3, boil: 0.2 });
    text(meta.name, 0, badgeY + 1, { font: '900 12px "Baloo 2", sans-serif', fill: INK });
  }

  // Neck
  shape(noodle([2, colY + 4], [10, colY - 34], 1, 24, 22), { fill: skinCol, lw: 4.6 });

  // Head
  push();
  translate(12, isAtam ? -460 : -476);
  rotate(pose.headTilt);
  scale(isAtam ? 0.85 : 0.87, isAtam ? 0.85 : 0.87);
  drawCharacterHead(F.id, {
    expr, blink, t, secVelY: F.vy || 0, rimCol,
    capMissing: !!F.capMissing, capBounce: pose.capBounce, awakened,
  });
  pop();

  if (F.state === 'ko') {
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i / 3) * TAU;
      shape(ell(12 + Math.cos(a) * 58, -575 + Math.sin(a) * 18, 10, 10, 8), { fill: '#FFE066', lw: 3, boil: 0 });
    }
  }

  // Front Arm
  drawFighterArm(shF, pose.handR, 1, pose.fistR, pose.smearR, true);

  pop(); // upper body
  pop(); // fighter transform

  // —— SCI-FI HEXAGONAL GUARD SHIELD ——
  if (F.state === 'block') {
    push();
    translate(F.x + F.facing * 46, F.y - 128);
    const r = 74 + Math.sin(t * 20) * 3;
    const hex = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + Math.PI / 6;
      hex.push([Math.cos(a) * r * 0.65, Math.sin(a) * r]);
    }
    shape(hex, { fill: P.aura, lw: 4.5, line: P.auraHi, alpha: 0.42, boil: 0.5 });
    stroke(hex, 3, { line: '#FFFFFF', alpha: 0.78, boil: 0.3 });
    pop();
  }

  // —— P1 / P2 Floating Tag (+ AWAKENED Crown Badge!) ——
  if (F.tagLabel) {
    const py = F.y - (isAtam ? 316 : 338) + Math.sin(t * 6) * 4;
    const lbl = awakened ? (isAtam ? 'OVERDRIVE' : 'EMPEROR') : F.tagLabel;
    const tw = awakened ? 92 : 64;
    shape(rr(F.x - tw / 2, py - 14, tw, 23, 8), {
      fill: awakened ? '#FFE066' : (F.tagCol || P.aura), lw: 3, boil: 0.2,
    });
    text(lbl, F.x, py - 2, { font: '900 12.5px "Baloo 2", sans-serif', fill: INK });
  }
}

// Synchronous live HUD & Cut-In portrait renderer (reflects Awakened Form too!)
export function renderPortraitSync(T, ctx, w, h, id, fighterState, t, awakened = false) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = awakened
    ? (id === 'atam' ? '#7C2D12' : '#1E1B4B')
    : (id === 'atam' ? '#431407' : '#0B2239');
  ctx.fillRect(0, 0, w, h);

  T.setContext(ctx, w, h);
  T.frame(t, { amp: 0.4, lw: 3.2, lwScale: 1 });
  T.push();
  T.translate(w * 0.50, h * 0.65);
  T.scale(w / 258, w / 258);
  const expr = getExpression(fighterState || 'idle', id, awakened);
  drawCharacterHead(id, { expr, blink: 0, t, secVelY: 0, rimCol: CHAR_META[id].color, awakened });
  T.pop();
  T.restoreMainContext();
}
