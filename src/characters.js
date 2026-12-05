// characters.js — ATAM (Baju Oren) & AIMAN (Baju Hitam) v2
// Completely distinct silhouettes, head shapes, outfits, animations, and unique movesets!
// Built on the authentic @toplessemesta Sci-Fi Toon 2-Bone IK Rig & Cel-Shading Engine.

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
    color: '#F97316',
    secondary: '#14B8A6',
    skillName: 'CAP BOOMERANG!',
    skillShort: 'TOPI',
    specialName: 'TURBO MERCY RUSH!',
    stats: { speed: 475, jump: -890, scaleX: 0.97, scaleY: 0.96 },
    tauntLines: ['GAS SINI BANG!', 'TOPI GAK JATUH!', 'TURBO MODE ON!', 'SANTUY AJA!'],
    winLines: ['EZ BANGET BOS!', 'MERCY POWER!', 'KO TELAK!'],
    pal: {
      skin: '#DDA67A', skinS: '#BC8154',
      shirt: '#CE4B0E', shirtS: '#953106', shirtHi: '#F97316',
      pants: '#CBD5E1', pantsS: '#94A3B8',
      shoe: '#1E293B', shoeAccent: '#F97316', sole: '#F8FAFC',
      hair: '#1E1A24', cap: '#1A1C24', capS: '#0E1016', capTrim: '#E2E8F0',
      aura: '#FF7A1A', auraHi: '#FFE066',
    },
  },
  aiman: {
    id: 'aiman',
    name: 'AIMAN',
    role: 'Void Martial Master',
    title: 'Void Shadow Brawler',
    color: '#38BDF8',
    secondary: '#A855F7',
    skillName: 'VOID BLINK STRIKE!',
    skillShort: 'BLINK',
    specialName: 'VOID ORBITAL BEAM!',
    stats: { speed: 425, jump: -855, scaleX: 1.05, scaleY: 1.06 },
    tauntLines: ['MARI KITA COBA!', 'KALEM TAPI PEDES!', 'VOID MODE!', 'CUMAN SEGITU?'],
    winLines: ['KALEM MENANG!', 'TERLALU CEPAT!', 'GGWP BRO!'],
    pal: {
      skin: '#E6B690', skinS: '#C38F68',
      shirt: '#20222C', shirtS: '#11131A', shirtHi: '#34384A',
      pants: '#C7B08E', pantsS: '#9E8764',
      shoe: '#1F222E', shoeAccent: '#38BDF8', sole: '#F8FAFC',
      hair: '#191722', hairS: '#0D0C14', hairHi: '#342F47',
      aura: '#38BDF8', auraHi: '#C084FC',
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
function drawEyebrow(cx, cy, level = 1, { w = 44, tilt = 0, arch = 0, side = 1, lw = 4.6 } = {}) {
  const lv = clamp(level, 0, 2);
  const yOff = (1 - lv) * 7;
  const hw = w / 2;
  const innerTilt = tilt * side * 8.5;
  const outerTilt = -tilt * side * 4.5;
  const p0 = [cx - hw, cy + yOff + (side < 0 ? outerTilt : innerTilt)];
  const p2 = [cx + hw, cy + yOff + (side < 0 ? innerTilt : outerTilt)];
  const pMid = [cx, (p0[1] + p2[1]) / 2 - arch * 9.5];
  stroke(arch !== 0 ? quad(p0, pMid, p2, 8) : [p0, p2], lw, { line: INK });
}

function drawEye(cx, cy, rx, ry, {
  lid = 0, lower = 0, look = [0, 0], pupil = 4.6,
  skin = '#E6B58E', blink = 0, eyeMode = 'normal', lw = 3.4, glowCol = null,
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
    fill: glowCol || SHARED.white, lw,
    shade: () => {
      const px = cx + look[0] * rx * 0.46;
      const py = cy + look[1] * ryEff * 0.40;

      if (eyeMode === 'panic_rings') {
        const ri = Math.max(2.6, pupil * 0.72);
        stroke(ell(px, py, ri * 2.4, ri * 2.4, 14), 2.2, { line: INK, boil: 0 });
        stroke(ell(px, py, ri * 1.5, ri * 1.5, 12), 2.0, { line: INK, boil: 0 });
        dot(px, py, ri, INK);
      } else {
        dot(px, py, pupil, INK);
        if (eyeMode === 'star') {
          const sr = pupil * 1.12;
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

function drawHand(x, y, ang, r, skin, { fist = true, glowing = null, fingersUp = false, palmStrike = false } = {}) {
  push();
  translate(x, y);
  rotate(ang);
  if (glowing) {
    fillOnly(ell(0, 0, r * 2.0, r * 2.0, 14), glowing, { boil: 0, alpha: 0.38 });
    fillOnly(ell(0, 0, r * 1.35, r * 1.35, 12), '#FFFFFF', { boil: 0, alpha: 0.5 });
  }
  if (fingersUp) {
    // Atam's iconic playful photo hand pose!
    shape(ell(0, 0, r * 1.05, r * 0.92, 12), { fill: skin, lw: 3.8 });
    for (const [fx, fy] of [[-10, -14], [-3, -18], [5, -18], [12, -13]]) {
      shape(noodle([fx * 0.5, -2], [fx, fy], 2, 7.5, 6.2), { fill: skin, lw: 3.2 });
    }
    shape(noodle([-11, 2], [-17, -6], -2, 8, 6.5), { fill: skin, lw: 3.2 });
  } else if (palmStrike) {
    // Aiman's open martial-arts palm strike!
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

// —— Expression resolver tailored per fighter ——
function getExpression(state, id) {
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
        eyeMode: state === 'skill' ? 'star' : 'normal',
        look: [0.58, -0.05], blush: false,
      };
    case 'special':
      return {
        browLevel: 0.3, browTilt: 1.25, lid: 0.10, lower: 0.22,
        mouthO: 0.96, mouthKind: 'shout',
        eyeMode: 'star', glowCol: id === 'aiman' ? '#BAE6FD' : '#FEF08A',
        look: [0.65, 0], blush: false,
      };
    case 'block':
      return {
        browLevel: 0.58, browTilt: 0.9, lid: 0.36, lower: 0.25,
        mouthO: 0.32, mouthKind: 'teeth_clench',
        eyeMode: 'normal', look: [0.45, 0], blush: false,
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
        eyeMode: id === 'atam' ? 'happy_arc' : 'star',
        look: [0.2, -0.1], blush: true,
      };
    case 'taunt':
      return {
        browLevel: 1.25, browTilt: id === 'aiman' ? 0.45 : 0.15,
        lid: id === 'aiman' ? 0.36 : 0.14, lower: 0.1,
        mouthO: id === 'atam' ? 0.58 : 0.06,
        mouthSm: 0.55,
        mouthKind: id === 'atam' ? 'wide_grin' : 'normal',
        eyeMode: 'normal', glowCol: id === 'aiman' ? '#E0F2FE' : null,
        look: [0.5, -0.04], blush: id === 'atam',
      };
    default:
      return {
        browLevel: id === 'aiman' ? 0.82 : 1.14,
        browTilt: id === 'aiman' ? 0.44 : 0.14,
        browArch: id === 'atam' ? 0.24 : -0.05,
        lid: id === 'aiman' ? 0.34 : 0.08,
        lower: id === 'aiman' ? 0.09 : 0.02,
        mouthO: 0.02,
        mouthSm: id === 'atam' ? 0.48 : 0.16,
        mouthKind: 'normal',
        eyeMode: 'normal',
        look: [0.38, -0.04],
        blush: id === 'atam',
      };
  }
}

// —— CHARACTER-SPECIFIC 2-BONE IK ANIMATION LIBRARY ——
function computeCombatPose(F, t) {
  const isAtam = F.id === 'atam';
  const st = F.state || 'idle';
  const u = clamp(F.stateTime / Math.max(0.05, F.stateDur || 0.25), 0, 1);

  const bSpeed = isAtam ? 7.2 : 3.8; // Atam bounces energetically; Aiman breathes calmly!
  const breath = Math.sin(t * bSpeed + (isAtam ? 0 : 1.6));
  const walkFreq = isAtam ? 16 : 12.5;
  const walkCy = Math.sin(t * walkFreq);
  const walkCy2 = Math.cos(t * walkFreq);

  // Distinct default fighting stances!
  let lean = isAtam ? 0.11 : 0.02;
  let headTilt = isAtam ? -0.05 + breath * 0.03 : 0.02;
  let hipDrop = isAtam ? 12 + Math.abs(breath) * 9 : 4 + breath * 2.5;
  let sq = 1 + breath * (isAtam ? 0.024 : 0.012);
  let footL = isAtam ? [-32, 0] : [-44, 0];
  let footR = isAtam ? [38, 0] : [46, 0];
  // Atam: bouncy street-boxer high guard. Aiman: calm martial-arts lead hand + relaxed rear hand!
  let handL = isAtam ? [46, -42 + breath * 8] : [-24, 24 - breath * 4];
  let handR = isAtam ? [78, -24 - breath * 8] : [86, -20 + breath * 5];
  let fistL = true;
  let fistR = isAtam ? true : false; // Aiman keeps open martial-arts lead hand!
  let palmStrike = false;
  let fingersUp = false;
  let smearR = false, smearL = false, smearLeg = false;
  let bodyRot = 0;
  let alpha = 1;
  let capBounce = 0;

  if (st === 'intro') {
    if (isAtam) {
      // Superhero drop landing + hand flicking cap!
      const drop = 1 - Math.pow(1 - clamp(u * 1.7, 0, 1), 3);
      hipDrop = lerp(-150, 24, drop) + (u > 0.6 ? lerp(24, 6, (u - 0.6) / 0.4) : 0);
      sq = u < 0.55 ? 1.12 : lerp(0.84, 1.0, (u - 0.55) / 0.45);
      handR = u > 0.58 ? [24, -124] : [86, 40];
      handL = [-54, 12];
      capBounce = u > 0.58 ? -6 : 12;
    } else {
      // Aiman materializing calmly from Void phase!
      alpha = clamp(u * 1.6, 0.15, 1);
      hipDrop = lerp(-42, 4, clamp(u * 1.4, 0, 1));
      handL = [-46, -18];
      handR = [62, -48];
      fistR = false;
    }
  } else if (st === 'walk') {
    const fwd = F.vx * F.facing >= 0;
    const dir = fwd ? 1 : -1;
    lean = (isAtam ? 0.20 : 0.11) * dir;
    hipDrop = (isAtam ? 14 : 6) + Math.abs(walkCy) * (isAtam ? 10 : 5);
    footL = [-30 + walkCy * (isAtam ? 48 : 38) * dir, Math.max(0, walkCy2) * -32];
    footR = [30 - walkCy * (isAtam ? 48 : 38) * dir, Math.max(0, -walkCy2) * -32];
    handL = isAtam ? [36 - walkCy * 24, -36 + walkCy2 * 10] : [-20 - walkCy * 18, 22 + walkCy2 * 10];
    handR = isAtam ? [72 + walkCy * 26, -20 - walkCy2 * 10] : [78 + walkCy * 20, -24 - walkCy2 * 8];
  } else if (st === 'doublejump') {
    // 360° Front Somersault Flip!
    bodyRot = u * TAU;
    sq = 0.92;
    hipDrop = 10;
    footL = [-18, -56];
    footR = [28, -52];
    handL = [20, -20];
    handR = [44, -18];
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
      // Rocket Skate low slide dash!
      lean = 0.44;
      headTilt = -0.24;
      sq = 0.86;
      hipDrop = 36;
      footL = [-74, -8];
      footR = [54, -14];
      handL = [-68, 22];
      handR = [106, -12];
      smearR = true;
    } else {
      // Aiman Phase Shadow Step!
      alpha = 0.52;
      lean = 0.24;
      sq = 1.06;
      hipDrop = 12;
      footL = [-54, -24];
      footR = [48, -16];
      handL = [-58, -10];
      handR = [98, -28];
      fistR = false;
      smearR = true;
    }
  } else if (st === 'punch1') {
    const snap = u < 0.2 ? -0.35 * (u / 0.2) : (u < 0.56 ? lerp(-0.35, 1.18, (u - 0.2) / 0.36) : lerp(1.18, 0, (u - 0.56) / 0.44));
    if (isAtam) {
      // Quick Snap Street Jab
      lean = 0.12 + snap * 0.24;
      hipDrop = 14 + snap * 8;
      handR = [lerp(40, 170, clamp(snap, -0.3, 1.18)), lerp(-14, -28, clamp(snap, 0, 1))];
      handL = [26 - snap * 24, -34];
      footR = [52 + snap * 16, 0];
      smearR = u > 0.15 && u < 0.58;
    } else {
      // Aiman Open-Palm Void Thrust!
      lean = 0.06 + snap * 0.20;
      hipDrop = 10 + snap * 6;
      handR = [lerp(30, 182, clamp(snap, -0.3, 1.2)), lerp(-22, -32, clamp(snap, 0, 1))];
      handL = [-32, 16];
      palmStrike = true;
      fistR = false;
      footR = [60 + snap * 18, 0];
      smearR = u > 0.15 && u < 0.6;
    }
  } else if (st === 'punch2') {
    const snap = u < 0.22 ? -0.45 * (u / 0.22) : (u < 0.58 ? lerp(-0.45, 1.24, (u - 0.22) / 0.36) : lerp(1.24, 0, (u - 0.58) / 0.42));
    if (isAtam) {
      // Low-to-High Body Hook!
      lean = 0.16 + snap * 0.30;
      hipDrop = 24 - snap * 10;
      handL = [lerp(10, 178, clamp(snap, -0.3, 1.22)), lerp(34, -52, clamp(snap, 0, 1))];
      handR = [16 - snap * 26, 8];
      smearL = u > 0.18 && u < 0.62;
    } else {
      // Aiman Backfist Void Slash (high wide arc)!
      lean = -0.05 + snap * 0.26;
      hipDrop = 8;
      handL = [lerp(-30, 188, clamp(snap, -0.3, 1.22)), lerp(-76, -10, clamp(snap, 0, 1))];
      handR = [-38, 12];
      fistL = false;
      smearL = u > 0.18 && u < 0.64;
    }
  } else if (st === 'punch3') {
    const snap = u < 0.24 ? -0.5 * (u / 0.24) : (u < 0.62 ? lerp(-0.5, 1.28, (u - 0.24) / 0.38) : lerp(1.28, 0, (u - 0.62) / 0.38));
    if (isAtam) {
      // Spinning Turbo Haymaker (explosive horizontal-up lunge)!
      lean = 0.38 * clamp(snap, 0, 1);
      sq = 1 - snap * 0.08;
      hipDrop = 16;
      handR = [lerp(-40, 195, clamp(snap, -0.3, 1.25)), lerp(-40, -34, clamp(snap, 0, 1))];
      handL = [-54, 14];
      footR = [68, snap > 0.35 ? -18 : 0];
      smearR = u > 0.18 && u < 0.68;
    } else {
      // Aiman Rising Dragon Void Uppercut!
      lean = -0.18 * clamp(snap, 0, 1);
      headTilt = -0.18 * clamp(snap, 0, 1);
      sq = 1 + snap * 0.14;
      hipDrop = 26 - snap * 48;
      handR = [lerp(36, 128, clamp(snap, -0.3, 1.2)), lerp(44, -172, clamp(snap, -0.3, 1.25))];
      handL = [-34, 22];
      footR = [44, snap > 0.35 ? -44 : 0];
      smearR = u > 0.18 && u < 0.68;
    }
  } else if (st === 'kick') {
    const snap = u < 0.18 ? -0.25 * (u / 0.18) : (u < 0.64 ? lerp(-0.25, 1.18, (u - 0.18) / 0.46) : lerp(1.18, 0, (u - 0.64) / 0.36));
    if (isAtam) {
      // ATAM UNIQUE: Street Low Slide Kick!
      lean = -0.46 * clamp(snap, 0, 1);
      hipDrop = lerp(12, 82, clamp(snap, 0, 1));
      sq = 0.90;
      footL = [-54, 0];
      footR = [lerp(28, 192, clamp(snap, 0, 1.15)), -8];
      handL = [-68, 54];
      handR = [28, -28];
      smearLeg = u > 0.16 && u < 0.66;
    } else {
      // AIMAN UNIQUE: High Roundhouse Lightning Kick!
      lean = -0.32 * clamp(snap, 0, 1);
      headTilt = 0.16 * clamp(snap, 0, 1);
      hipDrop = 6;
      footL = [-36, 0];
      footR = [lerp(20, 196, clamp(snap, -0.2, 1.18)), lerp(-22, -162, clamp(snap, 0, 1.12))];
      handL = [-56, -24];
      handR = [42, -52];
      smearLeg = u > 0.16 && u < 0.66;
    }
  } else if (st === 'airkick') {
    if (isAtam) {
      // ATAM UNIQUE: Flying Double-Knee Meteor Drop!
      lean = 0.32;
      hipDrop = -6;
      footL = [48, -56];
      footR = [88, -42];
      handL = [-46, -42];
      handR = [58, -58];
      smearLeg = true;
    } else {
      // AIMAN UNIQUE: Diagonal Void Dive Kick!
      lean = -0.34;
      hipDrop = -10;
      footL = [-38, -56];
      footR = [164, 34];
      handL = [-58, -52];
      handR = [22, -74];
      smearLeg = true;
    }
  } else if (st === 'skill') {
    if (isAtam) {
      // ATAM SKILL: Cap Boomerang Whip Throw!
      const whip = u < 0.32 ? (u / 0.32) : lerp(1, 0, (u - 0.32) / 0.68);
      lean = lerp(-0.22, 0.32, clamp(u * 2.4, 0, 1));
      hipDrop = 16;
      handR = u < 0.3
        ? [lerp(22, -18, u / 0.3), lerp(-120, -110, u / 0.3)]
        : [lerp(-18, 172, clamp((u - 0.3) / 0.25, 0, 1)), lerp(-100, -32, clamp((u - 0.3) / 0.25, 0, 1))];
      handL = [-44, 10];
      fistR = false;
      smearR = u > 0.28 && u < 0.62;
    } else {
      // AIMAN SKILL: Void Blink Teleport & Dual Shadow Claw!
      if (u < 0.35) {
        alpha = lerp(1, 0.08, u / 0.35);
        sq = lerp(1, 1.32, u / 0.35);
        handL = [22, -40]; handR = [28, -40];
      } else {
        const s = clamp((u - 0.35) / 0.28, 0, 1);
        alpha = lerp(0.15, 1, s);
        lean = 0.28 * s;
        handL = [lerp(-40, 176, s), lerp(-70, 18, s)];
        handR = [lerp(-20, 182, s), lerp(28, -62, s)];
        fistL = false; fistR = false;
        smearL = s < 0.85; smearR = s < 0.85;
      }
    }
  } else if (st === 'special') {
    if (isAtam) {
      // ATAM ULTI: TURBO MERCY RUSH! Rapid flaming flurry + finisher!
      const flurry = Math.sin(t * 52);
      lean = 0.36;
      sq = 0.94 + Math.abs(flurry) * 0.08;
      hipDrop = 18;
      footL = [-60, -12];
      footR = [56, -16];
      handL = [lerp(60, 186, 0.5 + 0.5 * flurry), -46 + flurry * 24];
      handR = [lerp(60, 186, 0.5 - 0.5 * flurry), -14 - flurry * 24];
      smearL = true; smearR = true;
    } else {
      // AIMAN ULTI: VOID ORBITAL BEAM! Levitate + charge + mega cannon!
      hipDrop = -24 + Math.sin(t * 24) * 5;
      if (u < 0.35) {
        const c = u / 0.35;
        lean = -0.18 * c;
        handL = [26, -54];
        handR = [44, -14];
        fistL = false; fistR = false;
      } else {
        const f = clamp((u - 0.35) / 0.18, 0, 1);
        lean = 0.22 * f;
        sq = 1.07;
        handL = [lerp(26, 152, f), lerp(-54, -40, f)];
        handR = [lerp(44, 162, f), lerp(-14, -18, f)];
        fistL = false; fistR = false;
        palmStrike = true;
      }
    }
  } else if (st === 'block') {
    lean = -0.14;
    hipDrop = 24;
    sq = 0.92;
    footL = [-44, 0];
    footR = [40, 0];
    handL = [54, -52];
    handR = [64, -22];
  } else if (st === 'taunt') {
    const bounce = Math.sin(t * 14);
    if (isAtam) {
      // Iconic Photo Pose: Both hands up with spread fingers!
      lean = -0.05;
      headTilt = Math.sin(t * 10) * 0.14;
      hipDrop = 10 + Math.abs(bounce) * 10;
      handL = [-28, -36 + bounce * 6];
      handR = [66, -36 - bounce * 6];
      fingersUp = true;
      fistL = false; fistR = false;
      capBounce = bounce * 4;
    } else {
      // Aiman: Calm confident one-hand beckon + hip pose!
      lean = -0.10;
      headTilt = -0.06;
      hipDrop = 4;
      handL = [-36, 46];
      handR = [82, -62 + bounce * 9];
      fistR = false;
    }
  } else if (st === 'hit' || st === 'knockdown') {
    const recoil = Math.sin(clamp(u, 0, 1) * Math.PI);
    lean = st === 'knockdown' ? -0.62 : -0.36 * recoil;
    headTilt = -0.28 * recoil;
    hipDrop = st === 'knockdown' ? 28 : 14;
    sq = 0.88;
    footL = [-46, st === 'knockdown' ? -30 : 0];
    footR = [36, -24 * recoil];
    handL = [-58, -48];
    handR = [34, -74];
    fistL = false; fistR = false;
    capBounce = -12 * recoil;
  } else if (st === 'ko') {
    const k = clamp(u * 2.2, 0, 1);
    bodyRot = -Math.PI * 0.48 * k;
    hipDrop = 12 + k * 46;
    footL = [-42, -10];
    footR = [44, -24];
    handL = [-68, -12];
    handR = [68, 22];
    fistL = false; fistR = false;
  } else if (st === 'win') {
    if (isAtam) {
      // Atam celebratory jump + pumping fists!
      const jump = Math.abs(Math.sin(t * 7.2));
      headTilt = Math.sin(t * 7.2) * 0.12;
      hipDrop = -jump * 36;
      sq = 1 + jump * 0.08;
      handL = [-48, -132 - jump * 16];
      handR = [78, -138 - jump * 16];
      capBounce = -jump * 14;
    } else {
      // Aiman levitating cool aura victory!
      hipDrop = -24 + Math.sin(t * 4) * 10;
      lean = -0.04;
      handL = [20, -18];
      handR = [-16, -22];
      footL = [-24, -18];
      footR = [28, -28];
    }
  }

  return {
    lean, headTilt, hipDrop, sq, footL, footR, handL, handR,
    fistL, fistR, palmStrike, fingersUp, smearR, smearL, smearLeg,
    bodyRot, alpha, capBounce,
  };
}

// —— DISTINCT HEAD RENDERERS (Atam vs Aiman!) ——
export function drawCharacterHead(id, { expr, blink = 0, t = 0, secVelY = 0, rimCol = null, capMissing = false, capBounce = 0 } = {}) {
  const meta = CHAR_META[id];
  const P = meta.pal;
  const look = expr?.look || [0.3, 0];
  const turnX = clamp(look[0] * 10, -8, 8);
  const jawDrop = (expr?.mouthO || 0) * 14;
  const bounceY = clamp(-secVelY * 0.024, -10, 10);

  if (id === 'atam') {
    // —— ATAM HEAD: Slightly narrower oval jawline, energetic wide eyes, tilted Mercedes cap, thin mustache! ——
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
        if (rimCol) {
          fillOnly(spline([[64, -52], [82, -32], [80, 30], [64, 68], [54, 58], [66, 14], [64, -28]]), rimCol, { boil: 0.15, alpha: 0.32 });
        }
      },
    });

    if (expr?.blush) {
      fillOnly(ell(-34 + turnX * 0.6, 28, 14, 7, 10), SHARED.blush, { boil: 0 });
      fillOnly(ell(48 + turnX * 0.6, 26, 13, 6.5, 10), SHARED.blush, { boil: 0 });
    }

    // Short cropped dark hair (fully visible if Cap Boomerang is flying!)
    shape(spline([
      [-72, -20], [-76, -64], [-48, -98], [4, -106], [52, -94], [74, -58], [70, -24],
      [54, -48], [16, -60], [-30, -56], [-62, -40],
    ]), { fill: P.hair, lw: 4.5 });

    // ICONIC TILTED MERCEDES-AMG SNAPBACK CAP (hidden while flying as Boomerang!)
    if (!capMissing) {
      push();
      translate(4, -74 + bounceY * 0.8 + capBounce);
      rotate(-0.15 + Math.sin(t * 6.5) * 0.02);
      // Flat brim tilted right with crisp white edge trim
      shape(spline([
        [-72, 16], [-16, 4], [60, 8], [120, 22], [114, 38], [52, 34], [-20, 26], [-70, 26],
      ]), {
        fill: P.capS, lw: 5.0,
        shade: () => stroke([[50, 28], [114, 33]], 3.2, { line: P.capTrim, boil: 0.15 }),
      });
      // Crown dome
      shape(spline([
        [-78, 22], [-80, -22], [-50, -56], [4, -62], [60, -48], [78, -8], [72, 20], [18, 14], [-40, 16],
      ]), {
        fill: P.cap, lw: 5.2,
        shade: () => {
          fillOnly(spline([[-84, -16], [-46, -62], [-18, -62], [-34, 18], [-82, 24]]), P.capS, { boil: 0.2 });
          stroke([[2, -60], [6, 12]], 2.5, { line: '#2E3242', boil: 0.1 });
        },
      });
      shape(ell(2, -62, 9, 5, 10), { fill: P.capS, lw: 3.4 });
      // White Mercedes 3-point star + Petronas teal stripe!
      const ex = -16, ey = -18;
      stroke(ell(ex, ey, 14, 14, 16), 2.8, { line: '#F8FAFC', boil: 0 });
      stroke([[ex, ey - 13], [ex, ey], [ex - 11, ey + 7]], 2.4, { line: '#F8FAFC', boil: 0 });
      stroke([[ex, ey], [ex + 11, ey + 7]], 2.4, { line: '#F8FAFC', boil: 0 });
      fillOnly(rr(8, -24, 34, 5, 2), '#F8FAFC', { boil: 0 });
      fillOnly(rr(8, -16, 30, 4, 2), '#2DD4BF', { boil: 0 });
      fillOnly(rr(8, -10, 24, 3, 1.5), '#CBD5E1', { boil: 0 });
      pop();
    }

    const fX = turnX * 0.75;
    // Bigger, rounder energetic eyes for Atam!
    drawEye(-14 + fX, -8, 25, 29, {
      lid: expr?.lid ?? 0.08, lower: expr?.lower ?? 0.02, look,
      pupil: 5.0, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal', glowCol: expr?.glowCol,
    });
    drawEye(36 + fX, -10, 23, 27, {
      lid: expr?.lid ?? 0.08, lower: expr?.lower ?? 0.02, look,
      pupil: 4.8, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal', glowCol: expr?.glowCol,
    });
    drawEyebrow(-16 + fX, -44, expr?.browLevel ?? 1.1, { w: 42, tilt: expr?.browTilt ?? 0.14, arch: expr?.browArch ?? 0.2, side: -1, lw: 4.6 });
    drawEyebrow(36 + fX, -45, expr?.browLevel ?? 1.1, { w: 40, tilt: expr?.browTilt ?? 0.14, arch: expr?.browArch ?? 0.2, side: 1, lw: 4.6 });

    // Shorter rounded nose
    const nX = turnX * 1.1;
    shape(spline([[12 + nX, 2], [24 + nX, 20], [34 + nX, 30], [26 + nX, 40], [12 + nX, 36]]), {
      fill: P.skin, lw: 4.2,
      shade: () => fillOnly(ell(26 + nX, 35, 9, 5.5, 8), P.skinS, { boil: 0.2 }),
    });

    // Atam's thin signature mustache!
    const mX = turnX * 0.85;
    stroke(quad([-8 + mX, 53], [13 + mX, 46], [35 + mX, 53], 10), 4.2, { line: '#36231C', boil: 0.2 });
    drawMouth(13 + mX, 66 + jawDrop * 0.22, 46, {
      o: expr?.mouthO ?? 0.02, sm: expr?.mouthSm ?? 0.42, kind: expr?.mouthKind || 'normal', lw: 4.4,
    });
  } else {
    // —— AIMAN HEAD: Fuller/broader firm jawline, calm cool half-lidded eyes, thick straight brows, voluminous wavy/curly hair! ——
    shape(ell(-80 - turnX * 0.45, 10, 16, 23, 14), {
      fill: P.skin, lw: 4.6,
      shade: () => fillOnly(ell(-78 - turnX * 0.45, 12, 7, 11, 10), P.skinS, { boil: 0.2 }),
    });

    // Broader, rounder square-ish cheek/jawline matching Aiman's real face!
    const HD = spline([
      [-10, -98], [56, -92], [86, -48], [88, 16], [76, 72 + jawDrop * 0.35],
      [40, 100 + jawDrop], [-2, 103 + jawDrop], [-52, 86 + jawDrop * 0.35], [-78, 38], [-82, -28], [-56, -82],
    ]);
    shape(HD, {
      fill: P.skin, lw: 5.4,
      shade: () => {
        fillOnly(spline([[-94, -26], [-50, -108], [-98, -110]]), P.skinS, { boil: 0.25 });
        fillOnly(spline([[-54, 62], [10, 82 + jawDrop * 0.4], [86, 54], [92, 118], [-64, 118]]), P.skinS, { boil: 0.3 });
        if (rimCol) {
          fillOnly(spline([[76, -54], [94, -32], [94, 34], [78, 72], [68, 62], [79, 16], [76, -28]]), rimCol, { boil: 0.15, alpha: 0.32 });
        }
      },
    });

    // Voluminous layered wavy/curly short black hair with fluffy cloud-like curls!
    const hLift = bounceY * 1.1;
    shape(spline([
      [-86, -10 - hLift * 0.3], [-98, -46 - hLift * 0.6], [-90, -88 - hLift * 0.9],
      [-64, -124 - hLift], [-26, -138 - hLift * 1.1], [12, -130 - hLift], [48, -134 - hLift * 1.1],
      [82, -108 - hLift * 0.9], [98, -68 - hLift * 0.6], [90, -18 - hLift * 0.3],
      // Fluffy wavy curls framing forehead
      [74, -44], [54, -26], [34, -46], [12, -26], [-14, -48], [-38, -28], [-62, -44], [-78, -22],
    ]), {
      fill: P.hair, lw: 5.4,
      shade: () => {
        fillOnly(spline([[-100, -44], [-60, -132], [-18, -136], [-32, -58], [-88, -24]]), P.hairS, { boil: 0.25 });
        fillOnly(spline([[10, -124], [56, -112], [80, -74], [48, -80], [18, -96]]), P.hairHi, { boil: 0.2 });
        fillOnly(ell(-34, -96, 24, 13, 12), P.hairHi, { boil: 0.2, alpha: 0.72 });
      },
    });
    // Distinct curly wave lines in bangs
    stroke(quad([-50, -64], [-32, -82], [-14, -60], 8), 3.4, { line: P.hairHi, boil: 0.15 });
    stroke(quad([10, -68], [32, -88], [54, -64], 8), 3.4, { line: P.hairHi, boil: 0.15 });
    stroke(quad([-12, -104], [8, -118], [30, -100], 8), 3.0, { line: P.hairHi, boil: 0.15 });

    const fX = turnX * 0.75;
    // Cooler, sharper half-lidded eyes for Aiman!
    drawEye(-18 + fX, -6, 25, 22, {
      lid: expr?.lid ?? 0.34, lower: expr?.lower ?? 0.08, look,
      pupil: 4.5, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal', glowCol: expr?.glowCol,
    });
    drawEye(40 + fX, -8, 24, 21, {
      lid: expr?.lid ?? 0.34, lower: expr?.lower ?? 0.08, look,
      pupil: 4.3, skin: P.skin, blink, eyeMode: expr?.eyeMode || 'normal', glowCol: expr?.glowCol,
    });
    // Bold thicker eyebrows!
    drawEyebrow(-19 + fX, -38, expr?.browLevel ?? 0.85, { w: 48, tilt: expr?.browTilt ?? 0.42, arch: 0, side: -1, lw: 6.2 });
    drawEyebrow(40 + fX, -39, expr?.browLevel ?? 0.85, { w: 46, tilt: expr?.browTilt ?? 0.42, arch: 0, side: 1, lw: 6.2 });

    // Stronger nose bridge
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

// —— Main Full-Body 2-Bone IK Fighter Renderer ——
export function drawFighter(F, t, { rimCol = null } = {}) {
  const isAtam = F.id === 'atam';
  const meta = CHAR_META[F.id];
  const P = meta.pal;
  const pose = computeCombatPose(F, t);
  const expr = getExpression(F.state, F.id);

  const blinkPhase = (t * 0.42 + (isAtam ? 0.1 : 0.65)) % 1;
  const blink = (F.state === 'idle' || F.state === 'walk') && blinkPhase > 0.94
    ? Math.sin(((blinkPhase - 0.94) / 0.06) * Math.PI)
    : 0;

  const invSqX = 1 / Math.sqrt(Math.max(0.6, pose.sq));
  const baseScale = 0.56;
  const sx = baseScale * meta.stats.scaleX;
  const sy = baseScale * meta.stats.scaleY;

  // Ground shadow
  const shadowScale = clamp(1 - (F.groundDist || 0) / 360, 0.35, 1);
  fillOnly(ell(F.x, F.groundY + 6, (isAtam ? 58 : 64) * shadowScale, 14 * shadowScale, 16), 'rgba(15, 10, 26, 0.46)', { boil: 0 });

  // Energy aura (flames for Atam / electric void rings for Aiman!)
  if (F.energy >= 100 || F.state === 'special' || (F.state === 'win' && !isAtam)) {
    const pulse = 1 + 0.14 * Math.sin(t * 16);
    fillOnly(ell(F.x, F.y - 132, 76 * pulse, 138 * pulse, 18), P.aura, { boil: 0.7, alpha: F.state === 'special' ? 0.36 : 0.18 });
    if (!isAtam) {
      // Orbiting electric void ring around Aiman!
      stroke(ell(F.x, F.y - 135, 86 * pulse, 26, 20), 3.2, { line: P.auraHi, alpha: 0.65, boil: 0.6 });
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

  const flashWhite = F.hitFlash > 0;
  const skinCol = flashWhite ? '#FFF5EB' : P.skin;
  const shirtCol = flashWhite ? '#FFFFFF' : P.shirt;

  // —— 2-BONE IK LEGS (Baggy Joggers for Atam vs Straight-Leg Chinos for Aiman!) ——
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
        [hip[0] + 20, hip[1] + 55],
        [ank[0] - 25, ank[1] + 95],
        [ank[0] + 22, ank[1] + 10],
        [ank[0] - 10, ank[1] - 24],
      ], P.aura, { boil: 0, alpha: 0.46 });
      stroke([[ank[0] - 54, ank[1] + 75], [ank[0] + 16, ank[1] + 4]], 6.5, { line: '#FFFFFF', alpha: 0.88, boil: 0 });
    }

    drawIKLimb(legIK.root, legIK.elbow, legIK.end,
      isAtam ? 46 : 36,  // Atam baggy thigh vs Aiman tailored thigh
      isAtam ? 42 : 33,  // Atam puffy knee vs Aiman straight knee
      isAtam ? 24 : 30,  // Atam cinched jogger ankle vs Aiman straight hem
      { fill: P.pants, shadeFill: P.pantsS, lw: 5.4, seamlessRoot: false, alpha: pose.alpha }
    );

    if (isAtam) {
      // Elastic grey jogger cuff
      shape(rr(ank[0] - 15, ank[1] - 10, 30, 14, 5), { fill: P.pantsS, lw: 4.2, alpha: pose.alpha });
    }

    // Distinct Sneaker shapes (Atam chunky streetwear vs Aiman sleek runner!)
    push();
    translate(ank[0], ank[1]);
    if (leg.foot[1] < -20) rotate(-0.35);
    const shoePts = isAtam
      ? spline([[-22, 24], [-20, 0], [12, -5], [46, 8], [44, 25]])
      : spline([[-19, 21], [-17, 4], [14, 0], [42, 10], [40, 22]]);
    shape(shoePts, {
      fill: P.shoe, lw: 4.8, alpha: pose.alpha,
      shade: () => {
        fillOnly(rect(-28, 15, 80, 13), P.sole, { boil: 0.2 });
        stroke([[6, 5], [28, 11]], 4.2, { line: P.shoeAccent, boil: 0.1 });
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
        ik.root,
        [ik.end[0] - 58, ik.end[1] - 30],
        [ik.end[0] + 20, ik.end[1]],
        [ik.end[0] - 58, ik.end[1] + 30],
      ], P.aura, { boil: 0, alpha: 0.45 });
      stroke([[ik.end[0] - 80, ik.end[1]], [ik.end[0] + 14, ik.end[1]]], 6.2, { line: '#FFFFFF', alpha: 0.88, boil: 0 });
    }

    drawIKLimb(ik.root, ik.elbow, ik.end, 27, 23, 20, {
      fill: skinCol, shadeFill: P.skinS, lw: 5.2, seamlessRoot: true,
    });

    // Oversized short sleeve (Atam wider/longer drop sleeve vs Aiman athletic cut)
    const sleeveU = isAtam ? 0.56 : 0.48;
    const sleeveEnd = quadPoint(ik.root, ik.elbow, ik.end, sleeveU);
    const sleeveMid = quadPoint(ik.root, ik.elbow, ik.end, sleeveU * 0.5);
    drawIKLimb(ik.root, sleeveMid, sleeveEnd, isAtam ? 46 : 42, isAtam ? 44 : 38, isAtam ? 40 : 34, {
      fill: shirtCol, shadeFill: P.shirtS, lw: 5.2, seamlessRoot: true,
    });

    // AIMAN's thin black cord bracelet!
    if (!isAtam && isFront) {
      const wr = quadPoint(ik.root, ik.elbow, ik.end, 0.87);
      const [wtX, wtY] = quadTangent(ik.root, ik.elbow, ik.end, 0.87);
      const nx = -wtY * 12, ny = wtX * 12;
      stroke([[wr[0] - nx, wr[1] - ny], [wr[0] + nx, wr[1] + ny]], 5, { line: '#111116', boil: 0.1 });
      dot(wr[0] + nx * 0.4, wr[1] + ny * 0.4, 3.2, '#64748B');
    }

    // Ambient void lightning sparks on Aiman's front hand when idle/charging!
    if (!isAtam && isFront && (F.state === 'idle' || F.state === 'taunt' || F.state === 'special')) {
      const sp = Math.sin(t * 18) * 8;
      stroke([[ik.end[0] - 12, ik.end[1] - 16], [ik.end[0] + sp, ik.end[1] - 28], [ik.end[0] + 16, ik.end[1] - 10]], 2.6, { line: '#7DD3FC', alpha: 0.8, boil: 0.4 });
    }

    const glowCol = (hasSmear || F.state === 'special' || F.state === 'skill') ? P.auraHi : null;
    drawHand(ik.end[0], ik.end[1], ik.lowerAng, 16, skinCol, {
      fist, glowing: glowCol, fingersUp: pose.fingersUp, palmStrike: isFront && pose.palmStrike,
    });
    return ik;
  };

  // Back Arm
  drawFighterArm(shB, pose.handL, -1, pose.fistL, pose.smearL, false);

  // —— DISTINCT TORSO SILHOUETTES! ——
  // Atam: Loose baggy streetwear tee flaring wider at the bottom!
  // Aiman: Broad-shouldered athletic V-taper black tee!
  const torso = isAtam
    ? spline([[-26, -364], [-62, -342], [-72, -252], [-76, -172], [0, -164], [76, -172], [70, -252], [60, -342], [26, -364]])
    : spline([[-30, -378], [-72, -356], [-64, -264], [-54, -184], [0, -178], [54, -184], [64, -264], [72, -356], [30, -378]]);

  shape(torso, {
    fill: shirtCol, lw: 5.6, alpha: pose.alpha,
    shade: () => {
      fillOnly(spline([[-86, -380], [-28, -354], [-34, -262], [-26, -162], [-88, -162]]), P.shirtS, { boil: 0.3 });
      fillOnly(rect(-78, -196, 156, 30), P.shirtS, { boil: 0.25 });
      if (rimCol) {
        fillOnly(spline([[52, -358], [76, -348], [76, -256], [72, -170], [52, -176], [58, -262]]), rimCol, { boil: 0.15, alpha: 0.28 });
      }
      if (!isAtam) {
        // Tiny white chest logo on Aiman's black tee!
        stroke([[34, -292], [37, -274]], 3.2, { line: '#E2E8F0', boil: 0.1 });
        dot(35, -295, 2.2, '#94A3B8');
      } else {
        // Black woven street label tag on Atam's baggy orange hem!
        shape(rr(40, -188, 24, 12, 2), { fill: '#18181B', lw: 2.5, boil: 0.1 });
      }
    },
  });

  // Collar
  const colY = isAtam ? -364 : -378;
  shape(spline([[-32, colY], [-15, colY + 24], [15, colY + 24], [32, colY], [16, colY - 7], [-16, colY - 7]]), { fill: P.shirtS, lw: 4.6 });
  stroke([[-34, -274], [-10, -264]], 2.8, { line: P.shirtS });
  stroke([[10, -228], [38, -222]], 2.8, { line: P.shirtS });

  // Chest Nameplate Badge
  const badgeY = isAtam ? -322 : -336;
  shape(rr(-32, badgeY - 9, 64, 19, 6), { fill: isAtam ? '#FFE066' : '#38BDF8', lw: 3, boil: 0.2 });
  text(meta.name, 0, badgeY + 1, { font: '900 12px "Baloo 2", sans-serif', fill: INK });

  // Neck
  shape(noodle([2, colY + 4], [10, colY - 34], 1, 24, 22), { fill: skinCol, lw: 4.6 });

  // Head
  push();
  translate(12, isAtam ? -460 : -476);
  rotate(pose.headTilt);
  scale(isAtam ? 0.85 : 0.87, isAtam ? 0.85 : 0.87);
  drawCharacterHead(F.id, {
    expr, blink, t, secVelY: F.vy || 0, rimCol,
    capMissing: !!F.capMissing, capBounce: pose.capBounce,
  });
  pop();

  // KO Spinning Dizzy Stars above head!
  if (F.state === 'ko') {
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i / 3) * TAU;
      const sx2 = 12 + Math.cos(a) * 58;
      const sy2 = -575 + Math.sin(a) * 18;
      shape(ell(sx2, sy2, 10, 10, 8), { fill: '#FFE066', lw: 3, boil: 0 });
    }
  }

  // Front Arm
  drawFighterArm(shF, pose.handR, 1, pose.fistR, pose.smearR, true);

  pop(); // end upper body
  pop(); // end fighter transform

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

  // —— P1 / P2 Floating Tag ——
  if (F.tagLabel) {
    const py = F.y - (isAtam ? 310 : 332) + Math.sin(t * 6) * 4;
    shape(rr(F.x - 32, py - 14, 64, 23, 8), { fill: F.tagCol || P.aura, lw: 3, boil: 0.2 });
    text(F.tagLabel, F.x, py - 2, { font: '900 13px "Baloo 2", sans-serif', fill: INK });
  }
}

// Synchronous live HUD portrait renderer
export function renderPortraitSync(T, ctx, w, h, id, fighterState, t) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = id === 'atam' ? '#431407' : '#0B2239';
  ctx.fillRect(0, 0, w, h);

  T.setContext(ctx, w, h);
  T.frame(t, { amp: 0.4, lw: 3.2, lwScale: 1 });
  T.push();
  T.translate(w * 0.50, h * 0.63);
  T.scale(w / 245, w / 245);
  const expr = getExpression(fighterState || 'idle', id);
  drawCharacterHead(id, { expr, blink: 0, t, secVelY: 0, rimCol: CHAR_META[id].color });
  T.pop();
  T.restoreMainContext();
}
