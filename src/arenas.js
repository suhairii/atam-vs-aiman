// arenas.js — Sci-Fi Toon Arenas inspired directly by @toplessemesta YT Shorts!
import {
  INK, g, push, pop, translate, rotate,
  shape, fillOnly, stroke, ell, rr, rect, spline, dot, bands, text, lerp, TAU
} from './toon.js';

export const GROUND_Y = 585;

export const ARENAS = [
  {
    id: 'besi-cair',
    name: 'Planet Besi Cair 2.400°C',
    badge: 'PLANET BESI CAIR',
    rimCol: '#FF9E44',
    accent: '#F97316',
    floorCol: '#241830',
    floorTop: '#3B234A',
    gridCol: 'rgba(255, 130, 50, 0.28)',
  },
  {
    id: 'gurun-lut',
    name: 'Gurun Lut 70°C',
    badge: 'GURUN LUT 70°C',
    rimCol: '#FDE047',
    accent: '#F59E0B',
    floorCol: '#8A3012',
    floorTop: '#C24A19',
    gridCol: 'rgba(255, 224, 102, 0.28)',
  },
  {
    id: 'lab-toples',
    name: 'Lab Toples Semesta',
    badge: 'LAB TOPLES SEMESTA',
    rimCol: '#38BDF8',
    accent: '#2DD4BF',
    floorCol: '#132238',
    floorTop: '#1E3A5F',
    gridCol: 'rgba(56, 189, 248, 0.28)',
  },
];

export function drawArena(arenaId, t, camX = 0) {
  const px = -camX * 0.25;
  if (arenaId === 'gurun-lut') {
    drawGurunLut(t, px);
  } else if (arenaId === 'lab-toples') {
    drawLabToples(t, px);
  } else {
    drawBesiCair(t, px);
  }
}

function drawBesiCair(t, px) {
  // Banded dark-violet to blazing molten-orange sky (exact YT Shorts thumb vibe!)
  bands(['#140D22', '#211333', '#36183D', '#5B213A', '#8C302E', '#BD4D28'], -120, GROUND_Y + 20);

  // Giant glowing atmospheric horizon dome
  push();
  translate(640 + px * 0.5, 470);
  fillOnly(ell(0, 0, 440, 210, 26), 'rgba(255, 120, 42, 0.16)', { boil: 0 });
  fillOnly(ell(0, 0, 270, 125, 24), 'rgba(255, 175, 65, 0.22)', { boil: 0 });
  // Distant ringed sci-fi planet
  push();
  translate(-360, -250);
  rotate(-0.18);
  shape(ell(0, 0, 62, 62, 22), {
    fill: '#5B2B6F', lw: 4, boil: 0.4,
    shade: () => fillOnly(ell(-22, -16, 46, 46, 18), '#7E3E98', { boil: 0 }),
  });
  stroke(ell(0, 6, 118, 22, 24), 5, { line: '#FFB347', boil: 0.4 });
  pop();

  // Falling liquid-iron meteors in background!
  for (let i = 0; i < 10; i++) {
    const phase = ((t * (0.45 + (i % 3) * 0.15) + i * 0.27) % 1);
    const rx = -620 + ((i * 157) % 1240) - phase * 110;
    const ry = -500 + phase * 620;
    stroke([[rx, ry], [rx + 18, ry - 52]], 3.2, { line: '#FDBA74', alpha: 0.65, boil: 0 });
    dot(rx, ry, 4.2, '#FEF08A');
  }

  // Far dark volcanic ridge silhouettes
  fillOnly(spline([
    [-900, 150], [-740, 35], [-540, 75], [-360, 20], [-140, 65],
    [110, 15], [320, 68], [520, 24], [740, 72], [920, 150],
  ]), '#1E1128', { boil: 0 });

  // Glowing lava pools on midground hills
  const pulse = 1 + 0.06 * Math.sin(t * 4);
  for (const [lx, ly, lw] of [[-380, 92, 120], [18, 98, 95], [375, 88, 130]]) {
    fillOnly(ell(lx, ly, lw * pulse, 16, 18), 'rgba(249, 115, 22, 0.35)', { boil: 0 });
    shape(ell(lx, ly, lw * 0.72, 10, 16), { fill: '#FF7A1A', lw: 3, boil: 0.4 });
    fillOnly(ell(lx, ly, lw * 0.38, 5, 12), '#FEF08A', { boil: 0 });
  }
  pop();

  drawSciFiFloor('#251633', '#3D224E', '#FF8C3B', t, px);
}

function drawGurunLut(t, px) {
  // Exact warm banded sunset sky from Pasir Gurun Lut 70 Derajat!
  bands(['#8B2613', '#B83C16', '#DD5E1C', '#F28A24', '#FBB73B', '#FDE172'], -120, GROUND_Y + 20);

  push();
  translate(640 + px * 0.35, 290);
  const pulse = 1 + 0.03 * Math.sin(t * 2.4);
  // Concentric cartoon sun halo
  fillOnly(ell(0, 0, 290 * pulse, 290 * pulse, 28), 'rgba(255, 243, 176, 0.20)', { boil: 0 });
  fillOnly(ell(0, 0, 200 * pulse, 200 * pulse, 26), 'rgba(255, 243, 176, 0.32)', { boil: 0 });
  fillOnly(ell(0, 0, 128, 128, 24), '#FFF7C2', { boil: 0 });

  // Mesas & canyon spires
  fillOnly([
    [-900, 320], [-760, 180], [-610, 180], [-560, 235], [-430, 145], [-310, 145],
    [-250, 245], [-80, 210], [80, 220], [240, 155], [380, 155], [440, 230],
    [590, 170], [740, 170], [900, 320],
  ], '#B9471A', { boil: 0 });

  // Midground dunes with hard-edged comic shading
  shape(spline([
    [-900, 320], [-640, 235], [-320, 265], [0, 232], [350, 268], [670, 230], [920, 320],
  ]), { fill: '#D95D24', lw: 4, boil: 0.3 });

  // Floating sci-fi temperature holographic sign in bg!
  const hover = Math.sin(t * 2.5) * 6;
  push();
  translate(380, -90 + hover);
  shape(rr(-72, -26, 144, 52, 12), { fill: '#1E1B2E', lw: 4, boil: 0.4 });
  text('70°C HOT!', 0, 2, { font: '900 22px "Baloo 2", sans-serif', fill: '#FDE047' });
  pop();
  pop();

  drawSciFiFloor('#7C2D12', '#C24A19', '#FDE047', t, px);
}

function drawLabToples(t, px) {
  // Deep cosmic lab banded sky
  bands(['#090F24', '#0F1C3A', '#162C54', '#1D3E6E', '#184E77'], -120, GROUND_Y + 20);

  push();
  translate(640 + px * 0.4, 290);
  // Subtle starfield
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 193) % 1320) - 660;
    const sy = ((i * 89) % 340) - 270;
    const tw = 2 + 1.5 * Math.sin(t * 3 + i * 1.3);
    dot(sx, sy, tw, i % 3 === 0 ? '#7DD3FC' : '#FEF9C3');
  }

  // Giant glowing Toples Portal Ring in the center!
  const spin = t * 0.8;
  fillOnly(ell(0, 30, 178, 178, 28), 'rgba(45, 212, 191, 0.14)', { boil: 0 });
  shape(ell(0, 30, 136, 136, 26), {
    fill: '#0F3D3E', lw: 6, boil: 0.5,
    shade: () => {
      fillOnly(ell(0, 30, 96 + Math.sin(t * 4) * 6, 96 + Math.sin(t * 4) * 6, 22), '#14B8A6', { boil: 0.3 });
      fillOnly(ell(0, 30, 54, 54, 18), '#99F6E4', { boil: 0.2 });
    },
  });
  // Orbiting glowing nodes on portal rim
  for (let i = 0; i < 6; i++) {
    const a = spin + (i / 6) * TAU;
    const nx = Math.cos(a) * 144;
    const ny = 30 + Math.sin(a) * 144;
    shape(ell(nx, ny, 9, 9, 10), { fill: '#FFE066', lw: 3, boil: 0 });
  }

  // Lab pillars left & right
  for (const lx of [-480, 480]) {
    shape(rr(lx - 42, -240, 84, 560, 10), {
      fill: '#1E293B', lw: 5, boil: 0.3,
      shade: () => {
        fillOnly(rect(lx + 10, -240, 34, 560), '#0F172A', { boil: 0 });
        fillOnly(rr(lx - 24, -120, 48, 20, 6), '#38BDF8', { boil: 0 });
        fillOnly(rr(lx - 24, -82, 48, 20, 6), '#2DD4BF', { boil: 0 });
      },
    });
  }
  pop();

  drawSciFiFloor('#0F172A', '#1E3A5F', '#38BDF8', t, px);
}

function drawSciFiFloor(baseCol, topCol, glowCol, t, px) {
  // Main platform deck with bold ink outline
  shape(rect(-160, GROUND_Y, 1600, 260), {
    fill: baseCol, lw: 6, boil: 0.25,
    shade: () => {
      fillOnly(rect(-160, GROUND_Y, 1600, 36), topCol, { boil: 0 });
      // Neon perspective deck lines
      const off = ((px * 2) % 90 + 90) % 90;
      for (let x = -180 + off; x <= 1460; x += 90) {
        stroke([[x, GROUND_Y + 4], [x + (x - 640) * 0.45, GROUND_Y + 190]], 2.5, {
          line: glowCol, alpha: 0.30, boil: 0,
        });
      }
      stroke([[-160, GROUND_Y + 36], [1440, GROUND_Y + 36]], 3, { line: glowCol, alpha: 0.55, boil: 0 });
      stroke([[-160, GROUND_Y + 86], [1440, GROUND_Y + 86]], 2, { line: glowCol, alpha: 0.22, boil: 0 });
    },
  });

  // Glowing arena edge markers
  for (const edgeX of [90, 1190]) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 5);
    shape(rr(edgeX - 10, GROUND_Y - 12, 20, 22, 5), { fill: glowCol, lw: 3.5, alpha: pulse, boil: 0.2 });
  }
}
