// game.js — ATAM vs AIMAN: SCI-FI TOON BRAWL (Core 60fps Engine, Physics, Combat, AI & Controls)
import * as T from './toon.js';
import { ARENAS, GROUND_Y, drawArena } from './arenas.js';
import { CHAR_META, drawFighter, renderPortraitSync } from './characters.js';
import { VFXManager } from './vfx.js';
import { SFX } from './audio.js';

const CANVAS_W = 1280;
const CANVAS_H = 720;
const GRAVITY = 2150;
const MIN_X = 95;
const MAX_X = 1185;

const HIT_WORDS_LIGHT = ['PLAK!', 'BUK!', 'TAK!', 'ZAP!', 'BAP!'];
const HIT_WORDS_HEAVY = ['BUAGH!', 'DUAR!!', 'BAM!!', 'CRIT!!', 'JEDER!!'];

function createFighter(id, x, facing, tagLabel, tagCol) {
  return {
    id,
    x,
    y: GROUND_Y,
    groundY: GROUND_Y,
    groundDist: 0,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    maxHp: 100,
    energy: 35,
    maxEnergy: 100,
    state: 'idle',
    stateTime: 0,
    stateDur: 0,
    comboStep: 0,
    comboWindow: 0,
    comboCount: 0,
    comboTimer: 0,
    jumpsLeft: 2,
    dashCooldown: 0,
    invulnTimer: 0,
    blockStartTime: 0,
    attackDidHit: false,
    specialFired: false,
    hitFlash: 0,
    roundsWon: 0,
    tagLabel,
    tagCol,
    // Input state per frame
    input: {
      left: false,
      right: false,
      block: false,
      jumpPressed: false,
      dashPressed: false,
      punchPressed: false,
      kickPressed: false,
      specialPressed: false,
      tauntPressed: false,
    },
    aiTimer: 0,
    aiAction: 'idle',
  };
}

class SciFiToonGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.p1PortCanvas = document.getElementById('p1Portrait');
    this.p2PortCanvas = document.getElementById('p2Portrait');
    T.init(this.canvas, CANVAS_W, CANVAS_H);

    this.vfx = new VFXManager();
    this.t = 0;
    this.lastTime = performance.now();

    // Config
    this.mode = '1p'; // '1p' | '2p' | 'sandbox'
    this.playerChar = 'atam'; // 'atam' | 'aiman'
    this.difficulty = 'serius'; // 'santai' | 'serius' | 'brutal'
    this.arenaIdx = 0;

    // Match state
    this.phase = 'menu'; // 'menu' | 'intro' | 'fight' | 'round_over' | 'match_over'
    this.phaseTimer = 0;
    this.roundNum = 1;
    this.roundTimer = 99;
    this.hitstop = 0;
    this.shakeAmp = 0;
    this.camX = 0;
    this.camZoom = 1;
    this.bannerText = '';
    this.bannerSub = '';
    this.bannerTimer = 0;

    this.p1 = null;
    this.p2 = null;
    this.keys = new Set();
    this.virtualState = { left: false, right: false, block: false };

    this._setupFighters(true);
    this._bindUI();
    this._bindKeyboard();
    this._bindVirtualControls();
    this._syncHUD();

    requestAnimationFrame(now => this._loop(now));
  }

  _setupFighters(resetRounds = false) {
    const p1Id = this.playerChar;
    const p2Id = p1Id === 'atam' ? 'aiman' : 'atam';
    const prevP1Wins = (!resetRounds && this.p1) ? this.p1.roundsWon : 0;
    const prevP2Wins = (!resetRounds && this.p2) ? this.p2.roundsWon : 0;

    const p2Tag = this.mode === '2p' ? 'P2' : (this.mode === 'sandbox' ? 'DUMMY' : 'AI');
    this.p1 = createFighter(p1Id, 340, 1, 'P1', CHAR_META[p1Id].color);
    this.p2 = createFighter(p2Id, 940, -1, p2Tag, CHAR_META[p2Id].color);
    this.p1.roundsWon = prevP1Wins;
    this.p2.roundsWon = prevP2Wins;
    if (this.mode === 'sandbox') {
      this.p1.energy = 100;
      this.p2.energy = 100;
    }
    this.roundTimer = 99;
    this.vfx.clear();
  }

  startMatch() {
    SFX.unlock();
    this.roundNum = 1;
    this._setupFighters(true);
    document.getElementById('menuOverlay').classList.add('hidden');
    document.getElementById('matchOverOverlay').classList.add('hidden');
    this._startRound();
  }

  _startRound() {
    this._setupFighters(false);
    this.phase = 'intro';
    this.phaseTimer = 1.35;
    this.showBanner(
      this.mode === 'sandbox' ? 'FREE BRAWL!' : `RONDE ${this.roundNum}`,
      `${CHAR_META[this.p1.id].name} vs ${CHAR_META[this.p2.id].name}`,
      1.35
    );
    SFX.playRoundStart();
    this._syncHUD();
  }

  showBanner(main, sub = '', dur = 1.4) {
    this.bannerText = main;
    this.bannerSub = sub;
    this.bannerTimer = dur;
    const el = document.getElementById('centerBanner');
    document.getElementById('bannerTitle').textContent = main;
    const subEl = document.getElementById('bannerSub');
    subEl.textContent = sub;
    subEl.style.display = sub ? 'inline-block' : 'none';
    el.classList.remove('hidden');
  }

  hideBanner() {
    document.getElementById('centerBanner').classList.add('hidden');
  }

  // —— UI & Menu Wiring ——
  _bindUI() {
    // Character picker cards
    document.querySelectorAll('[data-char]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.playerChar = btn.dataset.char;
        document.querySelectorAll('[data-char]').forEach(b => b.classList.toggle('active', b.dataset.char === this.playerChar));
        this._setupFighters(true);
        this._syncHUD();
      });
    });

    // Mode picker
    document.querySelectorAll('[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.mode = btn.dataset.mode;
        document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === this.mode));
        document.getElementById('diffRow').style.display = this.mode === '1p' ? 'flex' : 'none';
        document.getElementById('p2KeyHint').style.display = this.mode === '2p' ? 'inline-flex' : 'none';
        this._setupFighters(true);
        this._syncHUD();
      });
    });

    // Difficulty picker
    document.querySelectorAll('[data-diff]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.difficulty = btn.dataset.diff;
        document.querySelectorAll('[data-diff]').forEach(b => b.classList.toggle('active', b.dataset.diff === this.difficulty));
      });
    });

    // Arena picker
    document.querySelectorAll('[data-arena]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.arenaIdx = Number(btn.dataset.arena) || 0;
        document.querySelectorAll('[data-arena]').forEach(b => b.classList.toggle('active', Number(b.dataset.arena) === this.arenaIdx));
        this._syncHUD();
      });
    });

    document.getElementById('btnStartGame').addEventListener('click', () => this.startMatch());
    document.getElementById('btnRematch').addEventListener('click', () => this.startMatch());
    document.getElementById('btnBackMenu').addEventListener('click', () => this.openMenu());
    document.getElementById('btnTopMenu').addEventListener('click', () => this.openMenu());
    document.getElementById('btnSwitchChar').addEventListener('click', () => {
      this.playerChar = this.playerChar === 'atam' ? 'aiman' : 'atam';
      document.querySelectorAll('[data-char]').forEach(b => b.classList.toggle('active', b.dataset.char === this.playerChar));
      if (this.phase === 'fight' || this.phase === 'intro') {
        this.startMatch();
      } else {
        this._setupFighters(true);
        this._syncHUD();
      }
    });
    document.getElementById('btnNextArena').addEventListener('click', () => {
      this.arenaIdx = (this.arenaIdx + 1) % ARENAS.length;
      document.querySelectorAll('[data-arena]').forEach(b => b.classList.toggle('active', Number(b.dataset.arena) === this.arenaIdx));
      this.vfx.spawnPopup(640, 220, ARENAS[this.arenaIdx].badge, ARENAS[this.arenaIdx].accent, 34);
      this._syncHUD();
    });
    document.getElementById('btnSound').addEventListener('click', e => {
      const muted = SFX.toggleMute();
      e.currentTarget.innerHTML = muted
        ? '<svg class="ico-sm" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>'
        : '<svg class="ico-sm" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14"/></svg>';
    });
  }

  openMenu() {
    this.phase = 'menu';
    this.hideBanner();
    document.getElementById('matchOverOverlay').classList.add('hidden');
    document.getElementById('menuOverlay').classList.remove('hidden');
    this._setupFighters(true);
    this._syncHUD();
  }

  // —— Keyboard Controls (1P: WASD/Arrows + F/G/H/R/T or J/K/L/U/O; 2P split) ——
  _bindKeyboard() {
    window.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      SFX.unlock();
      this.keys.add(e.code);

      if (this.phase === 'menu' && (e.code === 'Enter' || e.code === 'Space')) {
        this.startMatch();
        return;
      }

      // P1 one-shot actions
      if (e.code === 'KeyW' || e.code === 'Space' || (this.mode !== '2p' && e.code === 'ArrowUp')) {
        this.p1.input.jumpPressed = true;
      }
      if (e.code === 'ShiftLeft' || e.code === 'KeyE') {
        this.p1.input.dashPressed = true;
      }
      if (e.code === 'KeyF' || (this.mode !== '2p' && e.code === 'KeyJ')) {
        this.p1.input.punchPressed = true;
      }
      if (e.code === 'KeyG' || (this.mode !== '2p' && e.code === 'KeyK')) {
        this.p1.input.kickPressed = true;
      }
      if (e.code === 'KeyR' || (this.mode !== '2p' && e.code === 'KeyU')) {
        this.p1.input.specialPressed = true;
      }
      if (e.code === 'KeyT' || (this.mode !== '2p' && e.code === 'KeyO')) {
        this.p1.input.tauntPressed = true;
      }

      // P2 one-shot actions (2P local VS mode)
      if (this.mode === '2p') {
        if (e.code === 'ArrowUp') this.p2.input.jumpPressed = true;
        if (e.code === 'ShiftRight' || e.code === 'KeyM') this.p2.input.dashPressed = true;
        if (e.code === 'KeyJ' || e.code === 'Numpad1') this.p2.input.punchPressed = true;
        if (e.code === 'KeyK' || e.code === 'Numpad2') this.p2.input.kickPressed = true;
        if (e.code === 'KeyU' || e.code === 'Numpad4') this.p2.input.specialPressed = true;
        if (e.code === 'KeyO' || e.code === 'Numpad5') this.p2.input.tauntPressed = true;
      }
    });

    window.addEventListener('keyup', e => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.virtualState.left = false;
      this.virtualState.right = false;
      this.virtualState.block = false;
    });
  }

  // —— On-Screen Virtual Arcade Buttons (Multi-touch & Mouse friendly!) ——
  _bindVirtualControls() {
    const bindHold = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      const down = e => {
        e.preventDefault();
        SFX.unlock();
        this.virtualState[key] = true;
        el.classList.add('pressed');
      };
      const up = e => {
        e.preventDefault();
        this.virtualState[key] = false;
        el.classList.remove('pressed');
      };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    };

    const bindTap = (id, actionKey) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', e => {
        e.preventDefault();
        SFX.unlock();
        el.classList.add('pressed');
        if (this.phase === 'menu') {
          this.startMatch();
          return;
        }
        this.p1.input[actionKey] = true;
      });
      const release = () => el.classList.remove('pressed');
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', release);
    };

    bindHold('btnLeft', 'left');
    bindHold('btnRight', 'right');
    bindHold('btnBlock', 'block');

    bindTap('btnJump', 'jumpPressed');
    bindTap('btnDash', 'dashPressed');
    bindTap('btnPunch', 'punchPressed');
    bindTap('btnKick', 'kickPressed');
    bindTap('btnSpecial', 'specialPressed');
    bindTap('btnTaunt', 'tauntPressed');
  }

  _pollContinuousInputs() {
    // P1
    this.p1.input.left = this.keys.has('KeyA') || (this.mode !== '2p' && this.keys.has('ArrowLeft')) || this.virtualState.left;
    this.p1.input.right = this.keys.has('KeyD') || (this.mode !== '2p' && this.keys.has('ArrowRight')) || this.virtualState.right;
    this.p1.input.block = this.keys.has('KeyH') || this.keys.has('KeyS') || (this.mode !== '2p' && (this.keys.has('KeyL') || this.keys.has('ArrowDown'))) || this.virtualState.block;

    // P2
    if (this.mode === '2p') {
      this.p2.input.left = this.keys.has('ArrowLeft');
      this.p2.input.right = this.keys.has('ArrowRight');
      this.p2.input.block = this.keys.has('KeyL') || this.keys.has('ArrowDown') || this.keys.has('Numpad3');
    }
  }

  // —— Smart Fun AI Controller ——
  _updateAI(ai, foe, dt) {
    // Reset AI inputs
    ai.input.left = false;
    ai.input.right = false;
    ai.input.block = false;
    ai.input.jumpPressed = false;
    ai.input.dashPressed = false;
    ai.input.punchPressed = false;
    ai.input.kickPressed = false;
    ai.input.specialPressed = false;
    ai.input.tauntPressed = false;

    if (this.mode === 'sandbox') {
      // Sandbox sparring buddy: occasionally blocks or throws a light punch back so you can practice parrying too!
      ai.aiTimer -= dt;
      if (ai.aiTimer <= 0) {
        ai.aiTimer = 1.6 + Math.random() * 1.4;
        const dist = Math.abs(foe.x - ai.x);
        if (dist < 165 && Math.random() < 0.35) ai.input.punchPressed = true;
        else if (Math.random() < 0.2) ai.input.tauntPressed = true;
      }
      return;
    }

    const cfg = this.difficulty === 'santai'
      ? { react: 0.42, aggro: 0.45, blockChance: 0.18, ultiChance: 0.25 }
      : this.difficulty === 'brutal'
        ? { react: 0.16, aggro: 0.85, blockChance: 0.52, ultiChance: 0.72 }
        : { react: 0.26, aggro: 0.65, blockChance: 0.34, ultiChance: 0.48 };

    const dx = foe.x - ai.x;
    const dist = Math.abs(dx);
    const foeAttacking = ['punch1', 'punch2', 'punch3', 'kick', 'airkick', 'special'].includes(foe.state);

    ai.aiTimer -= dt;
    if (ai.aiTimer <= 0) {
      ai.aiTimer = cfg.react * (0.75 + Math.random() * 0.6);

      // React to incoming projectile!
      const threatProj = this.vfx.projectiles.find(p => p.owner !== ai && Math.abs(p.x - ai.x) < 280);
      if (threatProj && Math.random() < cfg.blockChance + 0.25) {
        if (ai.y >= GROUND_Y - 2 && Math.random() < 0.55) {
          ai.input.jumpPressed = true;
          ai.aiAction = 'jump';
        } else {
          ai.aiAction = 'block';
        }
        return;
      }

      if (foeAttacking && dist < 175 && Math.random() < cfg.blockChance) {
        ai.aiAction = 'block';
      } else if (ai.energy >= 50 && dist > 180 && dist < 620 && Math.random() < cfg.ultiChance) {
        ai.input.specialPressed = true;
        ai.aiAction = 'idle';
      } else if (dist > 150) {
        if (dist > 340 && ai.dashCooldown <= 0 && Math.random() < cfg.aggro * 0.45) {
          ai.aiAction = 'approach';
          ai.input.dashPressed = true;
        } else if (Math.random() < 0.14) {
          ai.input.jumpPressed = true;
          ai.aiAction = 'approach';
        } else {
          ai.aiAction = 'approach';
        }
      } else {
        const r = Math.random();
        if (r < cfg.aggro * 0.58) {
          ai.input.punchPressed = true;
          ai.aiAction = 'idle';
        } else if (r < cfg.aggro * 0.92) {
          ai.input.kickPressed = true;
          ai.aiAction = 'idle';
        } else if (r < 0.95) {
          ai.aiAction = 'retreat';
        } else {
          ai.input.tauntPressed = true;
          ai.aiAction = 'idle';
        }
      }
    }

    if (ai.aiAction === 'approach') {
      if (dx > 20) ai.input.right = true;
      else if (dx < -20) ai.input.left = true;
    } else if (ai.aiAction === 'retreat') {
      if (dx > 0) ai.input.left = true;
      else ai.input.right = true;
    } else if (ai.aiAction === 'block') {
      ai.input.block = true;
    }
  }

  // —— Fighter Physics & Combat State Machine ——
  _updateFighter(F, foe, dt, canAct) {
    F.stateTime += dt;
    if (F.comboWindow > 0) F.comboWindow -= dt;
    if (F.comboTimer > 0) {
      F.comboTimer -= dt;
      if (F.comboTimer <= 0) F.comboCount = 0;
    }
    if (F.dashCooldown > 0) F.dashCooldown -= dt;
    if (F.invulnTimer > 0) F.invulnTimer -= dt;
    if (F.hitFlash > 0) F.hitFlash -= dt;

    // Sandbox auto-heal & energy refill
    if (this.mode === 'sandbox') {
      F.hp = Math.min(F.maxHp, F.hp + dt * 12);
      F.energy = Math.min(F.maxEnergy, F.energy + dt * 18);
    } else if (this.phase === 'fight') {
      F.energy = Math.min(F.maxEnergy, F.energy + dt * 3.5);
    }

    const onGround = F.y >= GROUND_Y - 1;
    const lockedStates = ['punch1', 'punch2', 'punch3', 'kick', 'airkick', 'dash', 'special', 'hit', 'ko', 'win', 'taunt'];
    const isLocked = lockedStates.includes(F.state);

    // Auto face opponent when idle/walk/block
    if (!isLocked && foe) {
      F.facing = foe.x >= F.x ? 1 : -1;
    }

    // Handle timed state completion
    if (isLocked && F.state !== 'ko' && F.state !== 'win') {
      if (F.stateTime >= F.stateDur) {
        F.state = onGround ? 'idle' : 'fall';
        F.stateTime = 0;
        F.stateDur = 0;
      }
    }

    // Trigger special projectile at climax of 'special' pose
    if (F.state === 'special' && !F.specialFired && F.stateTime >= 0.22) {
      F.specialFired = true;
      const meta = CHAR_META[F.id];
      const isMega = F.energy >= 95;
      F.energy = Math.max(0, F.energy - (isMega ? 100 : 50));
      this.vfx.spawnProjectile(
        F, F.x + F.facing * 75, F.y - 125, F.facing,
        meta.pal.aura, meta.pal.auraHi, isMega ? 26 : 16
      );
      this.vfx.screenFlash(meta.pal.aura, 0.30);
      this.vfx.spawnSpeechBubble(F, meta.specialName, 1.4);
      this.shakeAmp = Math.max(this.shakeAmp, 14);
      SFX.playSpecial();
    }

    // Read Player / AI Actions when allowed
    if (canAct && F.state !== 'ko' && F.state !== 'win') {
      const inp = F.input;

      // Allow combo chaining during late recovery of punch1 / punch2
      const canChainPunch = (F.state === 'punch1' || F.state === 'punch2') && F.stateTime > F.stateDur * 0.56;
      const canActNow = !isLocked || canChainPunch;

      // SPECIAL / ULTI
      if (inp.specialPressed && (!isLocked || canChainPunch)) {
        if (F.energy >= 50) {
          F.facing = foe.x >= F.x ? 1 : -1;
          F.state = 'special';
          F.stateTime = 0;
          F.stateDur = 0.62;
          F.specialFired = false;
          F.vx = -F.facing * 90;
          this.vfx.spawnHitBurst(F.x, F.y - 125, CHAR_META[F.id].pal.aura, true, 'ULTI!!');
        } else {
          this.vfx.spawnPopup(F.x, F.y - 230, 'ENERGI < 50%!', '#F87171', 22);
        }
      }
      // PUNCH (3-hit combo!)
      else if (inp.punchPressed && canActNow) {
        F.facing = foe.x >= F.x ? 1 : -1;
        if (F.comboWindow > 0 && F.comboStep === 1) {
          F.state = 'punch2'; F.stateDur = 0.28; F.comboStep = 2;
        } else if (F.comboWindow > 0 && F.comboStep === 2) {
          F.state = 'punch3'; F.stateDur = 0.40; F.comboStep = 0;
          F.vy = -260;
        } else {
          F.state = 'punch1'; F.stateDur = 0.24; F.comboStep = 1;
        }
        F.stateTime = 0;
        F.comboWindow = 0.52;
        F.attackDidHit = false;
        F.vx = F.facing * (F.state === 'punch3' ? 280 : 185);
        SFX.playWhoosh(F.state === 'punch3' ? 0.8 : 1.15);
      }
      // KICK
      else if (inp.kickPressed && !isLocked) {
        F.facing = foe.x >= F.x ? 1 : -1;
        F.state = onGround ? 'kick' : 'airkick';
        F.stateTime = 0;
        F.stateDur = 0.34;
        F.attackDidHit = false;
        F.vx = F.facing * (onGround ? 240 : 340);
        SFX.playWhoosh(0.88);
      }
      // DASH
      else if (inp.dashPressed && !isLocked && F.dashCooldown <= 0) {
        const dir = inp.left ? -1 : (inp.right ? 1 : F.facing);
        F.facing = dir;
        F.state = 'dash';
        F.stateTime = 0;
        F.stateDur = 0.19;
        F.dashCooldown = 0.55;
        F.invulnTimer = 0.17;
        F.vx = dir * 920;
        if (!onGround) F.vy = -80;
        this.vfx.spawnDust(F.x, GROUND_Y, dir, 7);
        SFX.playDash();
      }
      // TAUNT / EMOTE
      else if (inp.tauntPressed && !isLocked && onGround) {
        F.state = 'taunt';
        F.stateTime = 0;
        F.stateDur = 0.72;
        F.vx = 0;
        F.energy = Math.min(F.maxEnergy, F.energy + 18);
        const lines = CHAR_META[F.id].tauntLines;
        const line = lines[Math.floor(Math.random() * lines.length)];
        this.vfx.spawnSpeechBubble(F, line, 1.5);
        this.vfx.spawnPopup(F.x, F.y - 245, '+18 ENERGI!', '#FFE066', 24);
        SFX.playTaunt();
      }
      // JUMP / DOUBLE JUMP
      else if (inp.jumpPressed && !isLocked && F.jumpsLeft > 0) {
        F.vy = F.jumpsLeft === 2 ? -860 : -760;
        F.jumpsLeft--;
        F.state = 'jump';
        F.stateTime = 0;
        this.vfx.spawnDust(F.x, F.y, 0, 5);
        SFX.playJump();
      }
      // MOVEMENT & BLOCK
      else if (!isLocked) {
        if (inp.block && onGround) {
          if (F.state !== 'block') F.blockStartTime = this.t;
          F.state = 'block';
          F.vx *= 0.72;
        } else {
          const moveSpd = 430;
          if (inp.left && !inp.right) {
            F.vx = -moveSpd;
            if (onGround) F.state = 'walk';
          } else if (inp.right && !inp.left) {
            F.vx = moveSpd;
            if (onGround) F.state = 'walk';
          } else {
            F.vx *= onGround ? 0.72 : 0.94;
            if (Math.abs(F.vx) < 12) F.vx = 0;
            if (onGround) F.state = 'idle';
          }
        }
      }
    }

    // Consume one-shot presses
    F.input.jumpPressed = false;
    F.input.dashPressed = false;
    F.input.punchPressed = false;
    F.input.kickPressed = false;
    F.input.specialPressed = false;
    F.input.tauntPressed = false;

    // Spawn dash ghost trail
    if (F.state === 'dash' && Math.random() < 0.7) {
      this.vfx.spawnAfterimage(F.x, F.y, F.facing, CHAR_META[F.id].pal.aura);
    }

    // Apply physics
    if (F.state !== 'dash') {
      F.vy += GRAVITY * dt;
    }
    F.x += F.vx * dt;
    F.y += F.vy * dt;

    // Friction during attacks / hitstun
    if (['punch1', 'punch2', 'punch3', 'kick', 'hit', 'ko'].includes(F.state) && onGround) {
      F.vx *= Math.pow(0.06, dt);
    }

    // Ground landing
    if (F.y >= GROUND_Y) {
      if (F.vy > 360) this.vfx.spawnDust(F.x, GROUND_Y, 0, 5);
      F.y = GROUND_Y;
      F.vy = 0;
      F.jumpsLeft = 2;
      if (F.state === 'jump' || F.state === 'fall') F.state = 'idle';
    } else if (!isLocked && F.vy > 60) {
      F.state = 'fall';
    }

    F.groundDist = Math.max(0, GROUND_Y - F.y);

    // Arena boundary clamp + wall bounce on heavy knockback
    if (F.x < MIN_X) {
      F.x = MIN_X;
      if (F.state === 'hit' && F.vx < -360) {
        F.vx = 260;
        this.vfx.spawnHitBurst(MIN_X, F.y - 120, '#FFFFFF', false, 'DUG!');
        this.shakeAmp = Math.max(this.shakeAmp, 8);
      }
    } else if (F.x > MAX_X) {
      F.x = MAX_X;
      if (F.state === 'hit' && F.vx > 360) {
        F.vx = -260;
        this.vfx.spawnHitBurst(MAX_X, F.y - 120, '#FFFFFF', false, 'DUG!');
        this.shakeAmp = Math.max(this.shakeAmp, 8);
      }
    }

    // Melee Hitbox Evaluation
    if (!F.attackDidHit && ['punch1', 'punch2', 'punch3', 'kick', 'airkick'].includes(F.state)) {
      const u = F.stateTime / Math.max(0.05, F.stateDur);
      if (u >= 0.22 && u <= 0.62) {
        const reach = F.state === 'kick' || F.state === 'airkick' ? 148 : (F.state === 'punch3' ? 132 : 126);
        const hitX = F.x + F.facing * (reach * 0.65);
        const hitY = F.y - (F.state === 'punch3' ? 150 : 120);
        const dx = foe.x - hitX;
        const dy = (foe.y - 115) - hitY;
        if (Math.abs(dx) < reach * 0.68 && Math.abs(dy) < 115) {
          F.attackDidHit = true;
          const heavy = F.state === 'punch3' || F.state === 'kick' || F.state === 'airkick';
          const dmg = F.state === 'punch3' ? 14 : (F.state === 'kick' || F.state === 'airkick' ? 11 : (F.state === 'punch2' ? 9 : 7));
          this._applyHit(F, foe, dmg, heavy, (F.x + foe.x) * 0.5, hitY);
        }
      }
    }
  }

  _applyHit(attacker, victim, dmg, heavy, hx, hy) {
    if (victim.invulnTimer > 0 || victim.state === 'ko') return;

    // Check Guard / Perfect Parry!
    if (victim.state === 'block' && victim.facing !== attacker.facing) {
      const parryWindow = (this.t - victim.blockStartTime) < 0.20;
      if (parryWindow) {
        // PERFECT PARRY!
        victim.energy = Math.min(victim.maxEnergy, victim.energy + 25);
        attacker.state = 'hit';
        attacker.stateTime = 0;
        attacker.stateDur = 0.42;
        attacker.vx = -attacker.facing * 320;
        this.hitstop = 0.08;
        this.shakeAmp = Math.max(this.shakeAmp, 12);
        this.vfx.spawnBlockSpark(hx, hy, CHAR_META[victim.id].pal.aura, true);
        SFX.playBlock(true);
        return;
      } else {
        // Normal Guard
        const chip = Math.max(1, Math.round(dmg * 0.2));
        victim.hp = Math.max(1, victim.hp - chip);
        victim.vx = attacker.facing * (heavy ? 240 : 140);
        victim.energy = Math.min(victim.maxEnergy, victim.energy + 8);
        attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + 5);
        this.hitstop = 0.03;
        this.vfx.spawnBlockSpark(hx, hy, CHAR_META[victim.id].pal.aura, false);
        SFX.playBlock(false);
        return;
      }
    }

    // Direct Hit!
    victim.hp = Math.max(0, victim.hp - dmg);
    victim.hitFlash = 0.12;
    victim.state = 'hit';
    victim.stateTime = 0;
    victim.stateDur = heavy ? 0.36 : 0.24;
    victim.vx = attacker.facing * (heavy ? 540 : 270);
    if (heavy) victim.vy = -340;

    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + (heavy ? 15 : 10));
    victim.energy = Math.min(victim.maxEnergy, victim.energy + 9);
    attacker.comboCount++;
    attacker.comboTimer = 1.65;

    this.hitstop = heavy ? 0.075 : 0.038;
    this.shakeAmp = Math.max(this.shakeAmp, heavy ? 16 : 8);

    const words = heavy ? HIT_WORDS_HEAVY : HIT_WORDS_LIGHT;
    const word = words[Math.floor(Math.random() * words.length)];
    const burstCol = heavy ? CHAR_META[attacker.id].pal.aura : '#FFE066';
    this.vfx.spawnHitBurst(hx, hy, burstCol, heavy, word);
    if (heavy) this.vfx.screenFlash(burstCol, 0.22);
    SFX.playHit(heavy);

    // Check KO!
    if (victim.hp <= 0 && this.mode !== 'sandbox') {
      this._triggerKO(attacker, victim);
    }
  }

  _triggerKO(winner, loser) {
    loser.state = 'ko';
    loser.stateTime = 0;
    loser.vx = winner.facing * 520;
    loser.vy = -440;
    winner.state = 'win';
    winner.stateTime = 0;
    winner.roundsWon++;

    this.hitstop = 0.16;
    this.shakeAmp = 24;
    this.vfx.screenFlash('#FFFFFF', 0.65);
    this.vfx.spawnHitBurst(loser.x, loser.y - 110, '#FFE066', true, 'K.O.!!');
    const winLines = CHAR_META[winner.id].winLines;
    this.vfx.spawnSpeechBubble(winner, winLines[Math.floor(Math.random() * winLines.length)], 2.4);
    SFX.playKO();

    this.phase = 'round_over';
    this.phaseTimer = 2.6;
    this.showBanner('K.O.!!', `${CHAR_META[winner.id].name} MENANG RONDE ${this.roundNum}!`, 2.5);
  }

  _checkProjectiles() {
    for (const pr of this.vfx.projectiles) {
      if (pr.hit) continue;
      const target = pr.owner === this.p1 ? this.p2 : this.p1;
      if (Math.abs(pr.x - target.x) < 62 && Math.abs(pr.y - (target.y - 120)) < 98) {
        pr.hit = true;
        this._applyHit(pr.owner, target, pr.dmg, true, pr.x, pr.y);
      }
    }
  }

  _separateBodies() {
    const minSep = 74;
    const dx = this.p2.x - this.p1.x;
    if (Math.abs(dx) < minSep && Math.abs(this.p1.y - this.p2.y) < 130) {
      const push = (minSep - Math.abs(dx)) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      this.p1.x = T.clamp(this.p1.x - dir * push, MIN_X, MAX_X);
      this.p2.x = T.clamp(this.p2.x + dir * push, MIN_X, MAX_X);
    }
  }

  // —— Main Fixed-Smooth 60fps Loop ——
  _loop(now) {
    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.t += rawDt;

    if (this.hitstop > 0) {
      this.hitstop -= rawDt;
    } else {
      this._update(rawDt);
    }

    this._render();
    requestAnimationFrame(n => this._loop(n));
  }

  _update(dt) {
    // Banner fade
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.hideBanner();
    }

    // Menu idle showcase animation!
    if (this.phase === 'menu') {
      this.p1.state = 'idle';
      this.p2.state = 'idle';
      this.p1.x = 420;
      this.p2.x = 860;
      this.p1.facing = 1;
      this.p2.facing = -1;
      this.vfx.update(dt);
      this._syncHUD();
      return;
    }

    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'fight';
        this.showBanner('BERANTEM!!', '', 0.85);
      }
      this._updateFighter(this.p1, this.p2, dt, false);
      this._updateFighter(this.p2, this.p1, dt, false);
      this.vfx.update(dt);
      this._syncHUD();
      return;
    }

    if (this.phase === 'fight') {
      this._pollContinuousInputs();
      if (this.mode !== '2p') {
        this._updateAI(this.p2, this.p1, dt);
      }
      this._updateFighter(this.p1, this.p2, dt, true);
      this._updateFighter(this.p2, this.p1, dt, true);
      this._separateBodies();
      this._checkProjectiles();

      // Round timer (non-sandbox)
      if (this.mode !== 'sandbox') {
        this.roundTimer = Math.max(0, this.roundTimer - dt);
        if (this.roundTimer <= 0) {
          const winner = this.p1.hp >= this.p2.hp ? this.p1 : this.p2;
          const loser = winner === this.p1 ? this.p2 : this.p1;
          this._triggerKO(winner, loser);
        }
      }
    } else if (this.phase === 'round_over') {
      this.phaseTimer -= dt;
      this._updateFighter(this.p1, this.p2, dt, false);
      this._updateFighter(this.p2, this.p1, dt, false);
      if (this.phaseTimer <= 0) {
        if (this.p1.roundsWon >= 2 || this.p2.roundsWon >= 2) {
          this.phase = 'match_over';
          const champ = this.p1.roundsWon >= 2 ? this.p1 : this.p2;
          document.getElementById('winnerTitle').textContent = `${CHAR_META[champ.id].name} JUARA!!`;
          document.getElementById('winnerSub').textContent = `${CHAR_META[champ.id].title} — Skor ${this.p1.roundsWon} : ${this.p2.roundsWon}`;
          document.getElementById('matchOverOverlay').classList.remove('hidden');
        } else {
          this.roundNum++;
          this._startRound();
        }
      }
    }

    // Dynamic camera follow & subtle zoom + screen shake decay
    const midX = (this.p1.x + this.p2.x) * 0.5;
    const dist = Math.abs(this.p1.x - this.p2.x);
    const targetCamX = T.clamp((midX - CANVAS_W * 0.5) * 0.35, -120, 120);
    const targetZoom = this.phase === 'round_over' ? 1.14 : T.clamp(1.08 - (dist - 360) * 0.00022, 0.96, 1.07);
    this.camX = T.lerp(this.camX, targetCamX, Math.min(1, dt * 6));
    this.camZoom = T.lerp(this.camZoom, targetZoom, Math.min(1, dt * 5));
    if (this.shakeAmp > 0.1) this.shakeAmp *= Math.pow(0.001, dt);
    else this.shakeAmp = 0;

    this.vfx.update(dt);
    this._syncHUD();
  }

  _render() {
    const arena = ARENAS[this.arenaIdx];
    T.restoreMainContext(CANVAS_W, CANVAS_H);
    T.frame(this.t, { amp: 0.95, lw: 4.5, lwScale: 1 });

    // Camera transform with screen shake
    const sx = (Math.random() - 0.5) * 2 * this.shakeAmp;
    const sy = (Math.random() - 0.5) * 2 * this.shakeAmp;
    T.push();
    T.translate(CANVAS_W * 0.5 + sx, CANVAS_H * 0.5 + sy);
    T.scale(this.camZoom, this.camZoom);
    T.translate(-CANVAS_W * 0.5 - this.camX, -CANVAS_H * 0.5);

    drawArena(arena.id, this.t, this.camX);
    this.vfx.drawBack();

    // Draw idle fighter behind attacking fighter for clean hit overlap
    const p1Attacking = ['punch1', 'punch2', 'punch3', 'kick', 'airkick', 'special'].includes(this.p1.state);
    if (p1Attacking) {
      drawFighter(this.p2, this.t, { rimCol: arena.rimCol });
      drawFighter(this.p1, this.t, { rimCol: arena.rimCol });
    } else {
      drawFighter(this.p1, this.t, { rimCol: arena.rimCol });
      drawFighter(this.p2, this.t, { rimCol: arena.rimCol });
    }

    this.vfx.drawFront(this.t);
    T.pop();

    // Live animated toon portraits in HUD (update at 12fps matching toon boil!)
    if (Math.floor(this.t * 12) !== this._lastPortraitTick) {
      this._lastPortraitTick = Math.floor(this.t * 12);
      if (this.p1PortCanvas && this.p1) {
        renderPortraitSync(T, this.p1PortCanvas.getContext('2d'), this.p1PortCanvas.width, this.p1PortCanvas.height, this.p1.id, this.p1.state, this.t);
      }
      if (this.p2PortCanvas && this.p2) {
        renderPortraitSync(T, this.p2PortCanvas.getContext('2d'), this.p2PortCanvas.width, this.p2PortCanvas.height, this.p2.id, this.p2.state, this.t);
      }
    }
  }

  _syncHUD() {
    if (!this.p1 || !this.p2) return;
    const m1 = CHAR_META[this.p1.id];
    const m2 = CHAR_META[this.p2.id];

    document.getElementById('p1Name').textContent = `${m1.name} (P1)`;
    document.getElementById('p2Name').textContent = `${m2.name} (${this.p2.tagLabel})`;
    document.getElementById('p1HpFill').style.width = `${(this.p1.hp / this.p1.maxHp) * 100}%`;
    document.getElementById('p2HpFill').style.width = `${(this.p2.hp / this.p2.maxHp) * 100}%`;
    document.getElementById('p1HpFill').style.background = m1.id === 'atam'
      ? 'linear-gradient(90deg, #EA580C, #FB923C, #FDE047)'
      : 'linear-gradient(90deg, #0284C7, #38BDF8, #A855F7)';
    document.getElementById('p2HpFill').style.background = m2.id === 'atam'
      ? 'linear-gradient(90deg, #EA580C, #FB923C, #FDE047)'
      : 'linear-gradient(90deg, #0284C7, #38BDF8, #A855F7)';

    document.getElementById('p1EnergyFill').style.width = `${this.p1.energy}%`;
    document.getElementById('p2EnergyFill').style.width = `${this.p2.energy}%`;

    document.getElementById('timerText').textContent = this.mode === 'sandbox' ? '∞' : String(Math.ceil(this.roundTimer)).padStart(2, '0');
    document.getElementById('arenaBadge').textContent = ARENAS[this.arenaIdx].badge;

    // Round pips
    document.getElementById('p1R1').classList.toggle('won', this.p1.roundsWon >= 1);
    document.getElementById('p1R2').classList.toggle('won', this.p1.roundsWon >= 2);
    document.getElementById('p2R1').classList.toggle('won', this.p2.roundsWon >= 1);
    document.getElementById('p2R2').classList.toggle('won', this.p2.roundsWon >= 2);

    // Combo badges
    const c1 = document.getElementById('p1Combo');
    const c2 = document.getElementById('p2Combo');
    if (this.p1.comboCount >= 2) {
      c1.textContent = `${this.p1.comboCount}x COMBO!`;
      c1.classList.remove('hidden');
    } else c1.classList.add('hidden');
    if (this.p2.comboCount >= 2) {
      c2.textContent = `${this.p2.comboCount}x COMBO!`;
      c2.classList.remove('hidden');
    } else c2.classList.add('hidden');

    // Ulti button glow when ready (>= 50% energy!)
    const btnUlti = document.getElementById('btnSpecial');
    if (btnUlti) {
      const ready = this.p1.energy >= 50;
      const mega = this.p1.energy >= 95;
      btnUlti.classList.toggle('ulti-ready', ready);
      btnUlti.classList.toggle('ulti-mega', mega);
      const sub = btnUlti.querySelector('.btn-sub');
      if (sub) sub.textContent = mega ? 'MEGA!' : (ready ? 'READY!' : `${Math.floor(this.p1.energy)}%`);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__GAME__ = new SciFiToonGame();
});
