// game.js — ATAM vs AIMAN: SCI-FI TOON BRAWL v3 PRO BATTLE EDITION
// Features:
//  - Ultimate Awakening Transformations (OVERDRIVE TURBO ATAM & VOID EMPEROR AIMAN) with Cinematic Cut-In!
//  - Google AI Studio Expressive Voiceovers (Atam, Aiman & Arcade Announcer) + Battle Synth BGM!
//  - Pro Battle Mechanics: Delayed Red Damage Trail, Counter-Hits, First Attack Bonus, Combo Ranks!
//  - Ergonomic Mobile Portrait & Landscape Full-Bleed Controls!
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
const AWAKEN_DUR = 9.0;

const HIT_WORDS_LIGHT = ['PLAK!', 'BUK!', 'TAK!', 'ZAP!', 'BAP!'];
const HIT_WORDS_HEAVY = ['BUAGH!', 'DUAR!!', 'BAM!!', 'CRIT!!', 'JEDER!!'];

function vibrate(ms) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(ms); } catch (_) {}
  }
}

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
    hpLag: 100,
    maxHp: 100,
    energy: 50,
    maxEnergy: 100,
    awakened: 0,
    maxAwakened: AWAKEN_DUR,
    state: 'idle',
    stateTime: 0,
    stateDur: 0,
    comboStep: 0,
    comboWindow: 0,
    comboCount: 0,
    comboTimer: 0,
    jumpsLeft: 2,
    dashCooldown: 0,
    skillCooldown: 0,
    skillMaxCd: 3.2,
    invulnTimer: 0,
    blockStartTime: 0,
    attackDidHit: false,
    skillTriggered: false,
    specialFired: false,
    rushHitTimer: 0,
    rushHitsLeft: 0,
    capMissing: false,
    hitFlash: 0,
    roundsWon: 0,
    tagLabel,
    tagCol,
    input: {
      left: false, right: false, block: false,
      jumpPressed: false, dashPressed: false,
      punchPressed: false, kickPressed: false,
      skillPressed: false, specialPressed: false, tauntPressed: false,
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
    this.cutInCanvas = document.getElementById('cutInPortrait');
    this.menuAtamCanvas = document.getElementById('menuAtamPreview');
    this.menuAimanCanvas = document.getElementById('menuAimanPreview');
    T.init(this.canvas, CANVAS_W, CANVAS_H);

    this.vfx = new VFXManager();
    this.t = 0;
    this.lastTime = performance.now();

    this.mode = '1p';
    this.playerChar = 'atam';
    this.difficulty = 'serius';
    this.arenaIdx = 0;

    this.phase = 'menu';
    this.phaseTimer = 0;
    this.roundNum = 1;
    this.roundTimer = 99;
    this.firstHitDone = false;
    this.hitstop = 0;
    this.shakeAmp = 0;
    this.camX = 0;
    this.camZoom = 1;
    this.bannerTimer = 0;
    this.cutInTimer = 0;
    this.cutInChar = null;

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
    this.firstHitDone = false;
    this.vfx.clear();
  }

  startMatch() {
    SFX.unlock();
    SFX.startBGM();
    this.roundNum = 1;
    this._setupFighters(true);
    document.getElementById('menuOverlay').classList.add('hidden');
    document.getElementById('matchOverOverlay').classList.add('hidden');
    this._startRound();
  }

  _startRound() {
    this._setupFighters(false);
    this.phase = 'intro';
    this.phaseTimer = 1.65;
    this.p1.state = 'intro'; this.p1.stateTime = 0; this.p1.stateDur = 1.15;
    this.p2.state = 'intro'; this.p2.stateTime = 0; this.p2.stateDur = 1.15;
    if (this.p1.id === 'aiman') this.vfx.spawnVoidBlink(this.p1.x, GROUND_Y);
    else this.vfx.spawnDust(this.p1.x, GROUND_Y, 0, 8);
    if (this.p2.id === 'aiman') this.vfx.spawnVoidBlink(this.p2.x, GROUND_Y);
    else this.vfx.spawnDust(this.p2.x, GROUND_Y, 0, 8);

    this.showBanner(
      this.mode === 'sandbox' ? 'FREE BRAWL!' : `RONDE ${this.roundNum}`,
      `${CHAR_META[this.p1.id].name} vs ${CHAR_META[this.p2.id].name}`,
      1.6
    );
    SFX.playRoundStart();
    // Play character intro voiceover + announcer "Ready... Fight!"
    SFX.playVoice(`${this.p1.id}_intro`);
    SFX.playVoice('ann_fight', { delayMs: 950, isAnnouncer: true });
    this._syncHUD();
  }

  showBanner(main, sub = '', dur = 1.35) {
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

  // —— CINEMATIC ULTIMATE AWAKENING CUT-IN ——
  _triggerAwakeningCutIn(F) {
    const meta = CHAR_META[F.id];
    this.cutInTimer = 0.88;
    this.cutInChar = F.id;
    this.hitstop = 0.24;
    const el = document.getElementById('cutInOverlay');
    el.className = `cutin-overlay ${F.id}`;
    document.getElementById('cutInName').textContent = meta.formName;
    document.getElementById('cutInSub').textContent = `${meta.name} AWAKENED — ${meta.specialName}`;
    el.classList.remove('hidden');
    if (this.cutInCanvas) {
      renderPortraitSync(T, this.cutInCanvas.getContext('2d'), this.cutInCanvas.width, this.cutInCanvas.height, F.id, 'transform', this.t, true);
    }
    SFX.playTransform();
    SFX.playVoice('ann_ulti', { isAnnouncer: true });
    SFX.playVoice(`${F.id}_ulti`, { delayMs: 320 });
  }

  _bindUI() {
    document.querySelectorAll('[data-char]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.playerChar = btn.dataset.char;
        document.querySelectorAll('[data-char]').forEach(b => b.classList.toggle('active', b.dataset.char === this.playerChar));
        this._setupFighters(true);
        this._syncHUD();
      });
    });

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

    document.querySelectorAll('[data-diff]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.difficulty = btn.dataset.diff;
        document.querySelectorAll('[data-diff]').forEach(b => b.classList.toggle('active', b.dataset.diff === this.difficulty));
      });
    });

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
      if (this.phase === 'fight' || this.phase === 'intro') this.startMatch();
      else { this._setupFighters(true); this._syncHUD(); }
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
    const btnFs = document.getElementById('btnFullscreen');
    if (btnFs) {
      btnFs.addEventListener('click', () => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      });
    }
  }

  openMenu() {
    this.phase = 'menu';
    this.hideBanner();
    SFX.stopBGM();
    document.getElementById('cutInOverlay')?.classList.add('hidden');
    document.getElementById('matchOverOverlay').classList.add('hidden');
    document.getElementById('menuOverlay').classList.remove('hidden');
    this._setupFighters(true);
    this._syncHUD();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      SFX.unlock();
      this.keys.add(e.code);

      if (this.phase === 'menu' && (e.code === 'Enter' || e.code === 'Space')) {
        this.startMatch();
        return;
      }

      if (e.code === 'KeyW' || e.code === 'Space' || (this.mode !== '2p' && e.code === 'ArrowUp')) this.p1.input.jumpPressed = true;
      if (e.code === 'ShiftLeft' || e.code === 'KeyE') this.p1.input.dashPressed = true;
      if (e.code === 'KeyF' || (this.mode !== '2p' && e.code === 'KeyJ')) this.p1.input.punchPressed = true;
      if (e.code === 'KeyG' || (this.mode !== '2p' && e.code === 'KeyK')) this.p1.input.kickPressed = true;
      if (e.code === 'KeyQ' || (this.mode !== '2p' && e.code === 'KeyI')) this.p1.input.skillPressed = true;
      if (e.code === 'KeyR' || (this.mode !== '2p' && e.code === 'KeyU')) this.p1.input.specialPressed = true;
      if (e.code === 'KeyT' || (this.mode !== '2p' && e.code === 'KeyO')) this.p1.input.tauntPressed = true;

      if (this.mode === '2p') {
        if (e.code === 'ArrowUp') this.p2.input.jumpPressed = true;
        if (e.code === 'ShiftRight' || e.code === 'KeyM') this.p2.input.dashPressed = true;
        if (e.code === 'KeyJ' || e.code === 'Numpad1') this.p2.input.punchPressed = true;
        if (e.code === 'KeyK' || e.code === 'Numpad2') this.p2.input.kickPressed = true;
        if (e.code === 'KeyI' || e.code === 'Numpad0') this.p2.input.skillPressed = true;
        if (e.code === 'KeyU' || e.code === 'Numpad4') this.p2.input.specialPressed = true;
        if (e.code === 'KeyO' || e.code === 'Numpad5') this.p2.input.tauntPressed = true;
      }
    });

    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.virtualState.left = false;
      this.virtualState.right = false;
      this.virtualState.block = false;
    });
  }

  _bindVirtualControls() {
    const movePad = document.getElementById('movePad');
    const btnLeft = document.getElementById('btnLeft');
    const btnRight = document.getElementById('btnRight');
    let movePointerId = null;

    const updateMoveFromClientX = (clientX) => {
      const rect = movePad.getBoundingClientRect();
      const rel = (clientX - rect.left) / Math.max(1, rect.width);
      const isLeft = rel < 0.48;
      const isRight = rel > 0.52;
      this.virtualState.left = isLeft;
      this.virtualState.right = isRight;
      btnLeft.classList.toggle('pressed', isLeft);
      btnRight.classList.toggle('pressed', isRight);
    };

    const clearMove = () => {
      movePointerId = null;
      this.virtualState.left = false;
      this.virtualState.right = false;
      btnLeft.classList.remove('pressed');
      btnRight.classList.remove('pressed');
    };

    if (movePad) {
      movePad.addEventListener('pointerdown', e => {
        e.preventDefault();
        SFX.unlock();
        movePointerId = e.pointerId;
        movePad.setPointerCapture?.(e.pointerId);
        updateMoveFromClientX(e.clientX);
      });
      movePad.addEventListener('pointermove', e => {
        if (e.pointerId !== movePointerId) return;
        e.preventDefault();
        updateMoveFromClientX(e.clientX);
      });
      movePad.addEventListener('pointerup', e => { if (e.pointerId === movePointerId) clearMove(); });
      movePad.addEventListener('pointercancel', e => { if (e.pointerId === movePointerId) clearMove(); });
    }

    const bindHold = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); SFX.unlock();
        this.virtualState[key] = true; el.classList.add('pressed');
      });
      const up = e => {
        e.preventDefault(); this.virtualState[key] = false; el.classList.remove('pressed');
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    };

    const bindTap = (id, actionKey) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); SFX.unlock();
        el.classList.add('pressed');
        if (this.phase === 'menu') { this.startMatch(); return; }
        this.p1.input[actionKey] = true;
      });
      const release = () => el.classList.remove('pressed');
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', release);
    };

    bindHold('btnBlock', 'block');
    bindTap('btnJump', 'jumpPressed');
    bindTap('btnDash', 'dashPressed');
    bindTap('btnPunch', 'punchPressed');
    bindTap('btnKick', 'kickPressed');
    bindTap('btnSkill', 'skillPressed');
    bindTap('btnSpecial', 'specialPressed');
    bindTap('btnTaunt', 'tauntPressed');
  }

  _pollContinuousInputs() {
    this.p1.input.left = this.keys.has('KeyA') || (this.mode !== '2p' && this.keys.has('ArrowLeft')) || this.virtualState.left;
    this.p1.input.right = this.keys.has('KeyD') || (this.mode !== '2p' && this.keys.has('ArrowRight')) || this.virtualState.right;
    this.p1.input.block = this.keys.has('KeyH') || this.keys.has('KeyS') || (this.mode !== '2p' && (this.keys.has('KeyL') || this.keys.has('ArrowDown'))) || this.virtualState.block;

    if (this.mode === '2p') {
      this.p2.input.left = this.keys.has('ArrowLeft');
      this.p2.input.right = this.keys.has('ArrowRight');
      this.p2.input.block = this.keys.has('KeyL') || this.keys.has('ArrowDown') || this.keys.has('Numpad3');
    }
  }

  _updateAI(ai, foe, dt) {
    ai.input.left = false; ai.input.right = false; ai.input.block = false;
    ai.input.jumpPressed = false; ai.input.dashPressed = false;
    ai.input.punchPressed = false; ai.input.kickPressed = false;
    ai.input.skillPressed = false; ai.input.specialPressed = false; ai.input.tauntPressed = false;

    if (this.mode === 'sandbox') {
      ai.aiTimer -= dt;
      if (ai.aiTimer <= 0) {
        ai.aiTimer = 2.0 + Math.random() * 1.4;
        if (Math.abs(foe.x - ai.x) < 170 && Math.random() < 0.28) ai.input.punchPressed = true;
        else if (Math.random() < 0.18) ai.input.tauntPressed = true;
      }
      return;
    }

    const cfg = this.difficulty === 'santai'
      ? { react: 0.42, aggro: 0.46, blockChance: 0.20, skillChance: 0.22, ultiChance: 0.25 }
      : this.difficulty === 'brutal'
        ? { react: 0.15, aggro: 0.86, blockChance: 0.54, skillChance: 0.58, ultiChance: 0.72 }
        : { react: 0.25, aggro: 0.66, blockChance: 0.36, skillChance: 0.38, ultiChance: 0.48 };

    const dx = foe.x - ai.x;
    const dist = Math.abs(dx);
    const foeAttacking = ['punch1', 'punch2', 'punch3', 'kick', 'airkick', 'skill', 'special'].includes(foe.state);

    ai.aiTimer -= dt;
    if (ai.aiTimer <= 0) {
      ai.aiTimer = cfg.react * (0.75 + Math.random() * 0.6);

      const threatProj = this.vfx.projectiles.find(p => p.owner !== ai && Math.abs(p.x - ai.x) < 280);
      if (threatProj && Math.random() < cfg.blockChance + 0.25) {
        if (ai.y >= GROUND_Y - 2 && Math.random() < 0.55) { ai.input.jumpPressed = true; ai.aiAction = 'jump'; }
        else ai.aiAction = 'block';
        return;
      }

      if (foeAttacking && dist < 185 && Math.random() < cfg.blockChance) {
        ai.aiAction = 'block';
      } else if (ai.energy >= 50 && dist > 160 && dist < 720 && Math.random() < cfg.ultiChance) {
        ai.input.specialPressed = true;
        ai.aiAction = 'idle';
      } else if (ai.skillCooldown <= 0 && dist > 170 && dist < 560 && Math.random() < cfg.skillChance) {
        ai.input.skillPressed = true;
        ai.aiAction = 'idle';
      } else if (dist > 155) {
        if (dist > 340 && ai.dashCooldown <= 0 && Math.random() < cfg.aggro * 0.45) {
          ai.aiAction = 'approach';
          ai.input.dashPressed = true;
        } else if (Math.random() < 0.14) {
          ai.input.jumpPressed = true;
          ai.aiAction = 'approach';
        } else ai.aiAction = 'approach';
      } else {
        const r = Math.random();
        if (r < cfg.aggro * 0.56) { ai.input.punchPressed = true; ai.aiAction = 'idle'; }
        else if (r < cfg.aggro * 0.90) { ai.input.kickPressed = true; ai.aiAction = 'idle'; }
        else if (r < 0.95) ai.aiAction = 'retreat';
        else { ai.input.tauntPressed = true; ai.aiAction = 'idle'; }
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

  _updateFighter(F, foe, dt, canAct) {
    const isAtam = F.id === 'atam';
    const meta = CHAR_META[F.id];
    const isAwakened = F.awakened > 0;

    F.stateTime += dt;
    if (F.hpLag > F.hp) F.hpLag = Math.max(F.hp, F.hpLag - dt * 28);
    else F.hpLag = F.hp;

    if (F.awakened > 0) {
      F.awakened = Math.max(0, F.awakened - dt);
      if (Math.random() < 0.35) this.vfx.spawnAfterimage(F.x, F.y, F.facing, meta.pal.aura);
    }

    if (F.comboWindow > 0) F.comboWindow -= dt;
    if (F.comboTimer > 0) {
      F.comboTimer -= dt;
      if (F.comboTimer <= 0) F.comboCount = 0;
    }
    if (F.dashCooldown > 0) F.dashCooldown -= dt;
    if (F.skillCooldown > 0) F.skillCooldown = Math.max(0, F.skillCooldown - dt * (isAwakened ? 1.85 : 1.0));
    if (F.invulnTimer > 0) F.invulnTimer -= dt;
    if (F.hitFlash > 0) F.hitFlash -= dt;

    if (this.mode === 'sandbox') {
      F.hp = Math.min(F.maxHp, F.hp + dt * 12);
      F.energy = Math.min(F.maxEnergy, F.energy + dt * 22);
      F.skillCooldown = Math.max(0, F.skillCooldown - dt * 0.8);
    } else if (this.phase === 'fight') {
      F.energy = Math.min(F.maxEnergy, F.energy + dt * 4.2);
    }

    const onGround = F.y >= GROUND_Y - 1;
    const lockedStates = ['intro', 'transform', 'punch1', 'punch2', 'punch3', 'kick', 'airkick', 'dash', 'skill', 'special', 'hit', 'knockdown', 'ko', 'win', 'taunt'];
    const isLocked = lockedStates.includes(F.state);

    if (!isLocked && foe) F.facing = foe.x >= F.x ? 1 : -1;

    // Transition from 'transform' directly into Awakened 'special' finisher!
    if (F.state === 'transform' && F.stateTime >= F.stateDur) {
      F.state = 'special';
      F.stateTime = 0;
      F.stateDur = isAtam ? 0.68 : 0.78;
      F.specialFired = false;
      F.vx = isAtam ? 0 : -F.facing * 50;
    } else if (isLocked && F.state !== 'ko' && F.state !== 'win') {
      if (F.stateTime >= F.stateDur) {
        F.state = onGround ? 'idle' : 'fall';
        F.stateTime = 0;
        F.stateDur = 0;
      }
    }

    // —— UNIQUE SKILL EXECUTION ——
    if (F.state === 'skill' && !F.skillTriggered) {
      if (isAtam && F.stateTime >= 0.14) {
        F.skillTriggered = true;
        this.vfx.spawnCapBoomerang(F, F.x + F.facing * 56, F.y - 165, F.facing);
        this.vfx.spawnSpeechBubble(F, 'CAP BOOMERANG!', 1.2);
        SFX.playBoomerang();
        SFX.playVoice('atam_skill');
      } else if (!isAtam && F.stateTime >= 0.18) {
        F.skillTriggered = true;
        this.vfx.spawnVoidBlink(F.x, F.y);
        const behindX = T.clamp(foe.x - foe.facing * 105, MIN_X + 20, MAX_X - 20);
        F.x = behindX;
        F.y = Math.min(GROUND_Y, foe.y);
        F.facing = foe.x >= F.x ? 1 : -1;
        F.invulnTimer = 0.20;
        this.vfx.spawnVoidBlink(F.x, F.y);
        this.vfx.spawnSlashArc(F.x + F.facing * 64, F.y - 125, F.facing, '#38BDF8', '#C084FC');
        this.vfx.spawnSpeechBubble(F, 'VOID BLINK!', 1.15);
        SFX.playBlink();
        SFX.playVoice('aiman_skill');
        if (Math.abs(foe.x - F.x) < 165 && Math.abs(foe.y - F.y) < 135) {
          this._applyHit(F, foe, isAwakened ? 17 : 13, true, foe.x, foe.y - 125);
        }
      }
    }

    // —— UNIQUE AWAKENED ULTI EXECUTION! ——
    if (F.state === 'special') {
      if (isAtam) {
        if (!F.specialFired && F.stateTime >= 0.10) {
          F.specialFired = true;
          F.invulnTimer = 0.50;
          F.vx = F.facing * 940;
          F.rushHitsLeft = 4;
          F.rushHitTimer = 0;
          this.vfx.screenFlash('#F97316', 0.30);
          this.vfx.spawnSpeechBubble(F, meta.specialName, 1.5);
          this.shakeAmp = Math.max(this.shakeAmp, 15);
          SFX.playSpecial();
        }
        if (F.specialFired && F.stateTime < 0.56) {
          if (Math.random() < 0.85) this.vfx.spawnAfterimage(F.x, F.y, F.facing, '#2DD4BF');
          F.rushHitTimer -= dt;
          if (F.rushHitsLeft > 0 && F.rushHitTimer <= 0 && Math.abs(foe.x - F.x) < 155 && Math.abs(foe.y - F.y) < 140) {
            F.rushHitTimer = 0.095;
            F.rushHitsLeft--;
            const finalHit = F.rushHitsLeft === 0;
            this._applyHit(F, foe, finalHit ? 12 : 6, finalHit, (F.x + foe.x) * 0.5, F.y - 125);
            if (finalHit) {
              F.vx = F.facing * 120;
              this.vfx.spawnHitBurst(foe.x, foe.y - 125, '#2DD4BF', true, 'OVERDRIVE!!');
            }
          }
        }
        if (F.specialFired && F.rushHitsLeft > 0 && F.stateTime >= 0.54) {
          F.rushHitsLeft = 0;
          this.vfx.spawnProjectile(F, F.x + F.facing * 70, F.y - 125, F.facing, '#F97316', '#2DD4BF', 18);
        }
      } else {
        F.vy = 0;
        if (!F.specialFired && F.stateTime >= 0.22) {
          F.specialFired = true;
          this.vfx.spawnBeam(F, F.x + F.facing * 74, F.y - 144, F.facing, 28);
          this.vfx.screenFlash('#38BDF8', 0.38);
          this.vfx.spawnSpeechBubble(F, meta.specialName, 1.5);
          this.shakeAmp = Math.max(this.shakeAmp, 20);
          SFX.playBeam();
        }
      }
    }

    // —— READ PLAYER / AI INPUTS ——
    if (canAct && F.state !== 'ko' && F.state !== 'win') {
      const inp = F.input;
      const canChainPunch = (F.state === 'punch1' || F.state === 'punch2') && F.stateTime > F.stateDur * 0.50;
      const canActNow = !isLocked || canChainPunch;

      // ULTIMATE AWAKENING + TRANSFORMATION!
      if (inp.specialPressed && (!isLocked || canChainPunch)) {
        if (F.energy >= 50) {
          const isMega = F.energy >= 95;
          F.energy = Math.max(0, F.energy - (isMega ? 100 : 50));
          F.facing = foe.x >= F.x ? 1 : -1;
          F.awakened = isMega ? AWAKEN_DUR + 3.0 : AWAKEN_DUR;
          F.invulnTimer = 0.65;
          F.state = 'transform';
          F.stateTime = 0;
          F.stateDur = 0.42;
          F.vx = 0;
          this.vfx.spawnHitBurst(F.x, F.y - 135, meta.pal.aura, true, meta.formName.split(' ')[0] + '!!');
          this.vfx.screenFlash(meta.pal.aura, 0.45);
          this._triggerAwakeningCutIn(F);
          vibrate([20, 20, 40]);
        } else {
          this.vfx.spawnPopup(F.x, F.y - 250, 'ENERGI < 50%!', '#F87171', 22);
        }
      }
      // SIGNATURE SKILL
      else if (inp.skillPressed && !isLocked) {
        if (F.skillCooldown <= 0 && !(isAtam && F.capMissing)) {
          F.facing = foe.x >= F.x ? 1 : -1;
          F.state = 'skill';
          F.stateTime = 0;
          F.stateDur = isAtam ? 0.44 : 0.50;
          F.skillTriggered = false;
          F.skillCooldown = F.skillMaxCd;
          F.vx = isAtam ? -F.facing * 80 : 0;
          vibrate(15);
        } else {
          this.vfx.spawnPopup(F.x, F.y - 245, 'COOLDOWN!', '#CBD5E1', 20);
        }
      }
      // PUNCH 3-HIT COMBO
      else if (inp.punchPressed && canActNow) {
        F.facing = foe.x >= F.x ? 1 : -1;
        if (F.comboWindow > 0 && F.comboStep === 1) {
          F.state = 'punch2'; F.stateDur = isAtam ? 0.24 : 0.29; F.comboStep = 2;
        } else if (F.comboWindow > 0 && F.comboStep === 2) {
          F.state = 'punch3'; F.stateDur = isAtam ? 0.37 : 0.41; F.comboStep = 0;
          if (!isAtam) F.vy = -310;
        } else {
          F.state = 'punch1'; F.stateDur = isAtam ? 0.20 : 0.25; F.comboStep = 1;
        }
        F.stateTime = 0;
        F.comboWindow = 0.56;
        F.attackDidHit = false;
        F.vx = F.facing * (F.state === 'punch3' ? (isAtam ? 430 : 220) : (isAtam ? 220 : 170));
        if (!isAtam && F.state === 'punch2') {
          this.vfx.spawnSlashArc(F.x + F.facing * 72, F.y - 140, F.facing, '#38BDF8', '#C084FC');
        }
        SFX.playWhoosh(F.state === 'punch3' ? 0.8 : (isAtam ? 1.25 : 0.98));
      }
      // KICK
      else if (inp.kickPressed && !isLocked) {
        F.facing = foe.x >= F.x ? 1 : -1;
        F.state = onGround ? 'kick' : 'airkick';
        F.stateTime = 0;
        F.stateDur = isAtam ? 0.36 : 0.38;
        F.attackDidHit = false;
        if (onGround) {
          F.vx = F.facing * (isAtam ? 540 : 220);
          if (isAtam) this.vfx.spawnDust(F.x, GROUND_Y, F.facing, 7);
        } else {
          F.vx = F.facing * (isAtam ? 260 : 490);
          F.vy = isAtam ? 520 : 440;
        }
        SFX.playWhoosh(0.84);
      }
      // DASH
      else if (inp.dashPressed && !isLocked && F.dashCooldown <= 0) {
        const dir = inp.left ? -1 : (inp.right ? 1 : F.facing);
        F.facing = dir;
        F.state = 'dash';
        F.stateTime = 0;
        F.stateDur = 0.19;
        F.dashCooldown = isAwakened ? 0.30 : 0.52;
        F.invulnTimer = 0.19;
        F.vx = dir * (isAtam ? 1020 : 900);
        if (!onGround) F.vy = -70;
        if (isAtam) this.vfx.spawnDust(F.x, GROUND_Y, dir, 7);
        else this.vfx.spawnVoidBlink(F.x, F.y);
        SFX.playDash();
      }
      // TAUNT / EMOTE (+ AI Studio Voice!)
      else if (inp.tauntPressed && !isLocked && onGround) {
        F.state = 'taunt';
        F.stateTime = 0;
        F.stateDur = 0.78;
        F.vx = 0;
        F.energy = Math.min(F.maxEnergy, F.energy + 20);
        const lines = meta.tauntLines;
        this.vfx.spawnSpeechBubble(F, lines[Math.floor(Math.random() * lines.length)], 1.6);
        this.vfx.spawnPopup(F.x, F.y - 255, '+20 ENERGI!', '#FFE066', 24);
        SFX.playTaunt();
        SFX.playVoice(`${F.id}_taunt`);
      }
      // JUMP / DOUBLE-JUMP SOMERSAULT
      else if (inp.jumpPressed && !isLocked && F.jumpsLeft > 0) {
        const isSecond = F.jumpsLeft === 1;
        F.vy = isSecond ? meta.stats.jump * 0.88 : meta.stats.jump;
        F.jumpsLeft--;
        F.state = isSecond ? 'doublejump' : 'jump';
        F.stateTime = 0;
        F.stateDur = isSecond ? 0.34 : 0;
        if (isSecond) this.vfx.spawnJumpRing(F.x, F.y - 30, meta.pal.aura);
        else this.vfx.spawnDust(F.x, F.y, 0, 5);
        SFX.playJump();
      }
      // MOVEMENT & BLOCK
      else if (!isLocked) {
        if (inp.block && onGround) {
          if (F.state !== 'block') F.blockStartTime = this.t;
          F.state = 'block';
          F.vx *= 0.72;
        } else {
          const moveSpd = meta.stats.speed * (isAwakened ? 1.26 : 1.0);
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

    F.input.jumpPressed = false;
    F.input.dashPressed = false;
    F.input.punchPressed = false;
    F.input.kickPressed = false;
    F.input.skillPressed = false;
    F.input.specialPressed = false;
    F.input.tauntPressed = false;

    if (F.state === 'dash' && Math.random() < 0.75) {
      this.vfx.spawnAfterimage(F.x, F.y, F.facing, meta.pal.aura);
    }

    if (F.state !== 'dash' && F.state !== 'transform' && !(F.state === 'special' && !isAtam)) {
      F.vy += GRAVITY * dt;
    }
    F.x += F.vx * dt;
    F.y += F.vy * dt;

    if (['punch1', 'punch2', 'punch3', 'kick', 'hit', 'knockdown', 'ko'].includes(F.state) && onGround) {
      const friction = (F.state === 'kick' && isAtam) ? 0.16 : 0.06;
      F.vx *= Math.pow(friction, dt);
    }

    if (F.y >= GROUND_Y) {
      if (F.vy > 420) {
        this.vfx.spawnDust(F.x, GROUND_Y, 0, 6);
        if (F.state === 'knockdown' && F.vy > 480) {
          F.y = GROUND_Y - 1; F.vy = -240;
          this.shakeAmp = Math.max(this.shakeAmp, 6);
        } else { F.y = GROUND_Y; F.vy = 0; }
      } else { F.y = GROUND_Y; F.vy = 0; }
      if (F.y >= GROUND_Y) {
        F.jumpsLeft = 2;
        if (F.state === 'jump' || F.state === 'fall' || F.state === 'doublejump') F.state = 'idle';
      }
    } else if (!isLocked && F.vy > 60 && F.state !== 'doublejump') {
      F.state = 'fall';
    }
    if (F.state === 'doublejump' && F.stateTime >= F.stateDur) F.state = 'fall';

    F.groundDist = Math.max(0, GROUND_Y - F.y);

    if (F.x < MIN_X) {
      F.x = MIN_X;
      if ((F.state === 'hit' || F.state === 'knockdown') && F.vx < -360) {
        F.vx = 280;
        this.vfx.spawnHitBurst(MIN_X, F.y - 125, '#FFFFFF', false, 'DUG!');
        this.shakeAmp = Math.max(this.shakeAmp, 9);
      }
    } else if (F.x > MAX_X) {
      F.x = MAX_X;
      if ((F.state === 'hit' || F.state === 'knockdown') && F.vx > 360) {
        F.vx = -280;
        this.vfx.spawnHitBurst(MAX_X, F.y - 125, '#FFFFFF', false, 'DUG!');
        this.shakeAmp = Math.max(this.shakeAmp, 9);
      }
    }

    // Melee Hitbox Evaluation
    if (!F.attackDidHit && ['punch1', 'punch2', 'punch3', 'kick', 'airkick'].includes(F.state)) {
      const u = F.stateTime / Math.max(0.05, F.stateDur);
      if (u >= 0.20 && u <= 0.66) {
        const reach = (F.state === 'kick' || F.state === 'airkick')
          ? (isAtam ? 158 : 172)
          : (F.state === 'punch3' ? 148 : (isAtam ? 134 : 150));
        const hitX = F.x + F.facing * (reach * 0.65);
        const hitY = F.y - (F.state === 'punch3' ? 160 : (F.state === 'kick' && isAtam ? 55 : 128));
        const dx = foe.x - hitX;
        const dy = (foe.y - 120) - hitY;
        if (Math.abs(dx) < reach * 0.72 && Math.abs(dy) < 130) {
          F.attackDidHit = true;
          const heavy = F.state === 'punch3' || F.state === 'kick' || F.state === 'airkick' || isAwakened;
          let dmg = F.state === 'punch3' ? 15 : (F.state === 'kick' || F.state === 'airkick' ? 11 : (F.state === 'punch2' ? 9 : 7));
          if (isAwakened) dmg = Math.round(dmg * 1.35);
          this._applyHit(F, foe, dmg, heavy, (F.x + foe.x) * 0.5, hitY);
        }
      }
    }
  }

  _applyHit(attacker, victim, dmg, heavy, hx, hy) {
    if (victim.invulnTimer > 0 || victim.state === 'ko') return;

    if (victim.state === 'block' && victim.facing !== attacker.facing) {
      const parryWindow = (this.t - victim.blockStartTime) < 0.22;
      if (parryWindow) {
        victim.energy = Math.min(victim.maxEnergy, victim.energy + 25);
        attacker.state = 'hit'; attacker.stateTime = 0; attacker.stateDur = 0.44;
        attacker.vx = -attacker.facing * 340;
        this.hitstop = 0.08;
        this.shakeAmp = Math.max(this.shakeAmp, 12);
        this.vfx.spawnBlockSpark(hx, hy, CHAR_META[victim.id].pal.aura, true);
        SFX.playBlock(true);
        vibrate(25);
        return;
      } else {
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

    // Pro Battle Bonuses: FIRST ATTACK & COUNTER HIT!
    let extraLabel = null;
    if (!this.firstHitDone && this.mode !== 'sandbox') {
      this.firstHitDone = true;
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + 15);
      this.vfx.spawnPopup(attacker.x, attacker.y - 290, 'FIRST ATTACK! +15', '#FFE066', 24);
    }
    const isCounter = ['punch1', 'punch2', 'punch3', 'kick', 'airkick', 'skill'].includes(victim.state);
    if (isCounter) {
      dmg = Math.round(dmg * 1.3);
      extraLabel = 'COUNTER!!';
    }

    victim.hp = Math.max(0, victim.hp - dmg);
    victim.hitFlash = 0.12;
    victim.state = heavy ? 'knockdown' : 'hit';
    victim.stateTime = 0;
    victim.stateDur = heavy ? 0.44 : 0.24;
    victim.vx = attacker.facing * (heavy ? 540 : 265);
    if (heavy) victim.vy = attacker.id === 'aiman' && attacker.state === 'punch3' ? -520 : -340;

    attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + (heavy ? 15 : 10));
    victim.energy = Math.min(victim.maxEnergy, victim.energy + 9);
    attacker.comboCount++;
    attacker.comboTimer = 1.7;

    this.hitstop = heavy ? 0.075 : 0.038;
    this.shakeAmp = Math.max(this.shakeAmp, heavy ? 17 : 8);

    const words = heavy ? HIT_WORDS_HEAVY : HIT_WORDS_LIGHT;
    const word = extraLabel || words[Math.floor(Math.random() * words.length)];
    const burstCol = isCounter ? '#FFE066' : (heavy ? CHAR_META[attacker.id].pal.aura : '#FFE066');
    this.vfx.spawnHitBurst(hx, hy, burstCol, heavy || isCounter, word);
    if (heavy || isCounter) this.vfx.screenFlash(burstCol, 0.24);
    SFX.playHit(heavy);
    vibrate(heavy ? 30 : 12);

    if (victim.hp <= 0 && this.mode !== 'sandbox') {
      this._triggerKO(attacker, victim);
    }
  }

  _triggerKO(winner, loser) {
    loser.state = 'ko'; loser.stateTime = 0; loser.awakened = 0;
    loser.vx = winner.facing * 520; loser.vy = -440;
    winner.state = 'win'; winner.stateTime = 0;
    winner.roundsWon++;

    this.hitstop = 0.18;
    this.shakeAmp = 26;
    this.vfx.screenFlash('#FFFFFF', 0.68);
    this.vfx.spawnHitBurst(loser.x, loser.y - 110, '#FFE066', true, 'K.O.!!');
    const winLines = CHAR_META[winner.id].winLines;
    this.vfx.spawnSpeechBubble(winner, winLines[Math.floor(Math.random() * winLines.length)], 2.5);
    SFX.playKO();
    SFX.playVoice('ann_ko', { isAnnouncer: true });
    SFX.playVoice(`ann_${winner.id}_win`, { delayMs: 850, isAnnouncer: true });
    SFX.playVoice(`${winner.id}_win`, { delayMs: 1400 });
    vibrate([40, 30, 60]);

    this.phase = 'round_over';
    this.phaseTimer = 3.1;
    this.showBanner('K.O.!!', `${CHAR_META[winner.id].name} MENANG RONDE ${this.roundNum}!`, 2.9);
  }

  _checkProjectilesAndBeams(dt) {
    for (const pr of this.vfx.projectiles) {
      const target = pr.owner === this.p1 ? this.p2 : this.p1;
      if (pr.kind === 'cap') {
        const hitFlag = pr.returning ? 'hitBack' : 'hitOut';
        if (!pr[hitFlag] && Math.abs(pr.x - target.x) < 62 && Math.abs(pr.y - (target.y - 135)) < 105) {
          pr[hitFlag] = true;
          const mult = pr.owner.awakened > 0 ? 1.35 : 1;
          this._applyHit(pr.owner, target, Math.round(pr.dmg * mult), pr.returning, pr.x, pr.y);
        }
      } else if (!pr.hit) {
        if (Math.abs(pr.x - target.x) < 62 && Math.abs(pr.y - (target.y - 125)) < 100) {
          pr.hit = true;
          this._applyHit(pr.owner, target, pr.dmg, true, pr.x, pr.y);
        }
      }
    }

    for (const b of this.vfx.beams) {
      b.tickTimer -= dt;
      if (b.ticksLeft > 0 && b.tickTimer <= 0) {
        const target = b.owner === this.p1 ? this.p2 : this.p1;
        const inFront = (target.x - b.x) * b.facing > -20;
        const yMatch = Math.abs((target.y - 130) - b.y) < 118;
        if (inFront && yMatch) {
          b.tickTimer = 0.095;
          b.ticksLeft--;
          const isLast = b.ticksLeft === 0;
          this._applyHit(b.owner, target, Math.round(b.dmg / 4), isLast, target.x, b.y);
        }
      }
    }
  }

  _separateBodies() {
    const minSep = 78;
    const dx = this.p2.x - this.p1.x;
    if (Math.abs(dx) < minSep && Math.abs(this.p1.y - this.p2.y) < 135) {
      const push = (minSep - Math.abs(dx)) * 0.5;
      const dir = dx >= 0 ? 1 : -1;
      this.p1.x = T.clamp(this.p1.x - dir * push, MIN_X, MAX_X);
      this.p2.x = T.clamp(this.p2.x + dir * push, MIN_X, MAX_X);
    }
  }

  _loop(now) {
    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.t += rawDt;

    if (this.cutInTimer > 0) {
      this.cutInTimer -= rawDt;
      if (this.cutInTimer <= 0) document.getElementById('cutInOverlay')?.classList.add('hidden');
    }

    if (this.hitstop > 0) this.hitstop -= rawDt;
    else this._update(rawDt);

    this._render();
    requestAnimationFrame(n => this._loop(n));
  }

  _update(dt) {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.hideBanner();
    }

    if (this.phase === 'menu') {
      this.p1.state = 'idle'; this.p2.state = 'idle';
      this.p1.x = 415; this.p2.x = 865;
      this.p1.facing = 1; this.p2.facing = -1;
      this.vfx.update(dt);
      this._syncHUD();
      return;
    }

    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'fight';
        this.showBanner('FIGHT!!', '', 0.8);
      }
      this._updateFighter(this.p1, this.p2, dt, false);
      this._updateFighter(this.p2, this.p1, dt, false);
      this.vfx.update(dt);
      this._syncHUD();
      return;
    }

    if (this.phase === 'fight') {
      this._pollContinuousInputs();
      if (this.mode !== '2p') this._updateAI(this.p2, this.p1, dt);
      this._updateFighter(this.p1, this.p2, dt, true);
      this._updateFighter(this.p2, this.p1, dt, true);
      this._separateBodies();
      this._checkProjectilesAndBeams(dt);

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

    const midX = (this.p1.x + this.p2.x) * 0.5;
    const dist = Math.abs(this.p1.x - this.p2.x);
    const targetCamX = T.clamp((midX - CANVAS_W * 0.5) * 0.35, -120, 120);
    const targetZoom = (this.phase === 'round_over' || this.cutInTimer > 0)
      ? 1.15
      : T.clamp(1.08 - (dist - 360) * 0.00022, 0.96, 1.07);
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

    const sx = (Math.random() - 0.5) * 2 * this.shakeAmp;
    const sy = (Math.random() - 0.5) * 2 * this.shakeAmp;
    T.push();
    T.translate(CANVAS_W * 0.5 + sx, CANVAS_H * 0.5 + sy);
    T.scale(this.camZoom, this.camZoom);
    T.translate(-CANVAS_W * 0.5 - this.camX, -CANVAS_H * 0.5);

    drawArena(arena.id, this.t, this.camX);
    this.vfx.drawBack();

    const p1Attacking = ['punch1', 'punch2', 'punch3', 'kick', 'airkick', 'skill', 'special', 'transform'].includes(this.p1.state);
    if (p1Attacking) {
      drawFighter(this.p2, this.t, { rimCol: arena.rimCol });
      drawFighter(this.p1, this.t, { rimCol: arena.rimCol });
    } else {
      drawFighter(this.p1, this.t, { rimCol: arena.rimCol });
      drawFighter(this.p2, this.t, { rimCol: arena.rimCol });
    }

    this.vfx.drawFront(this.t);
    T.pop();

    // Update live HUD portraits & Start Menu character cards at 12fps!
    if (Math.floor(this.t * 12) !== this._lastPortraitTick) {
      this._lastPortraitTick = Math.floor(this.t * 12);
      if (this.p1PortCanvas && this.p1) {
        renderPortraitSync(T, this.p1PortCanvas.getContext('2d'), this.p1PortCanvas.width, this.p1PortCanvas.height, this.p1.id, this.p1.state, this.t, this.p1.awakened > 0);
      }
      if (this.p2PortCanvas && this.p2) {
        renderPortraitSync(T, this.p2PortCanvas.getContext('2d'), this.p2PortCanvas.width, this.p2PortCanvas.height, this.p2.id, this.p2.state, this.t, this.p2.awakened > 0);
      }
      if (this.phase === 'menu') {
        if (this.menuAtamCanvas) renderPortraitSync(T, this.menuAtamCanvas.getContext('2d'), this.menuAtamCanvas.width, this.menuAtamCanvas.height, 'atam', 'taunt', this.t, false);
        if (this.menuAimanCanvas) renderPortraitSync(T, this.menuAimanCanvas.getContext('2d'), this.menuAimanCanvas.width, this.menuAimanCanvas.height, 'aiman', 'idle', this.t, false);
      }
    }
  }

  _comboLabel(n) {
    if (n >= 8) return `${n}x GODLIKE!!`;
    if (n >= 5) return `${n}x BRUTAL!`;
    if (n >= 3) return `${n}x NICE!`;
    return `${n}x COMBO!`;
  }

  _syncHUD() {
    if (!this.p1 || !this.p2) return;
    const m1 = CHAR_META[this.p1.id];
    const m2 = CHAR_META[this.p2.id];

    document.getElementById('p1Name').textContent = this.p1.awakened > 0 ? (this.p1.id === 'atam' ? 'ATAM OVERDRIVE' : 'AIMAN EMPEROR') : `${m1.name} (P1)`;
    document.getElementById('p2Name').textContent = this.p2.awakened > 0 ? (this.p2.id === 'atam' ? 'ATAM OVERDRIVE' : 'AIMAN EMPEROR') : `${m2.name} (${this.p2.tagLabel})`;

    document.getElementById('p1HpFill').style.width = `${(this.p1.hp / this.p1.maxHp) * 100}%`;
    document.getElementById('p2HpFill').style.width = `${(this.p2.hp / this.p2.maxHp) * 100}%`;
    const l1 = document.getElementById('p1HpLag');
    const l2 = document.getElementById('p2HpLag');
    if (l1) l1.style.width = `${(this.p1.hpLag / this.p1.maxHp) * 100}%`;
    if (l2) l2.style.width = `${(this.p2.hpLag / this.p2.maxHp) * 100}%`;

    document.getElementById('p1HpFill').style.background = m1.id === 'atam'
      ? 'linear-gradient(90deg, #EA580C, #FB923C, #FDE047)'
      : 'linear-gradient(90deg, #0284C7, #38BDF8, #A855F7)';
    document.getElementById('p2HpFill').style.background = m2.id === 'atam'
      ? 'linear-gradient(90deg, #EA580C, #FB923C, #FDE047)'
      : 'linear-gradient(90deg, #0284C7, #38BDF8, #A855F7)';

    // Show Awakening Timer on Energy Bar while Transformed!
    const p1E = document.getElementById('p1EnergyFill');
    const p2E = document.getElementById('p2EnergyFill');
    if (this.p1.awakened > 0) {
      p1E.style.width = `${(this.p1.awakened / this.p1.maxAwakened) * 100}%`;
      p1E.classList.add('awakened-bar');
    } else {
      p1E.style.width = `${this.p1.energy}%`;
      p1E.classList.remove('awakened-bar');
    }
    if (this.p2.awakened > 0) {
      p2E.style.width = `${(this.p2.awakened / this.p2.maxAwakened) * 100}%`;
      p2E.classList.add('awakened-bar');
    } else {
      p2E.style.width = `${this.p2.energy}%`;
      p2E.classList.remove('awakened-bar');
    }

    document.getElementById('p1Portrait')?.parentElement?.classList.toggle('awakened-ring', this.p1.awakened > 0);
    document.getElementById('p2Portrait')?.parentElement?.classList.toggle('awakened-ring', this.p2.awakened > 0);

    document.getElementById('timerText').textContent = this.mode === 'sandbox' ? '∞' : String(Math.ceil(this.roundTimer)).padStart(2, '0');
    document.getElementById('arenaBadge').textContent = ARENAS[this.arenaIdx].badge;

    document.getElementById('p1R1').classList.toggle('won', this.p1.roundsWon >= 1);
    document.getElementById('p1R2').classList.toggle('won', this.p1.roundsWon >= 2);
    document.getElementById('p2R1').classList.toggle('won', this.p2.roundsWon >= 1);
    document.getElementById('p2R2').classList.toggle('won', this.p2.roundsWon >= 2);

    const c1 = document.getElementById('p1Combo');
    const c2 = document.getElementById('p2Combo');
    if (this.p1.comboCount >= 2) { c1.textContent = this._comboLabel(this.p1.comboCount); c1.classList.remove('hidden'); }
    else c1.classList.add('hidden');
    if (this.p2.comboCount >= 2) { c2.textContent = this._comboLabel(this.p2.comboCount); c2.classList.remove('hidden'); }
    else c2.classList.add('hidden');

    const btnSkill = document.getElementById('btnSkill');
    if (btnSkill) {
      const ready = this.p1.skillCooldown <= 0 && !(this.p1.id === 'atam' && this.p1.capMissing);
      btnSkill.classList.toggle('skill-ready', ready);
      btnSkill.classList.toggle('skill-atam', this.p1.id === 'atam');
      btnSkill.classList.toggle('skill-aiman', this.p1.id === 'aiman');
      const lbl = btnSkill.querySelector('.btn-lbl');
      const sub = btnSkill.querySelector('.btn-sub');
      if (lbl) lbl.textContent = m1.skillShort;
      if (sub) sub.textContent = ready ? 'SIAP' : `${this.p1.skillCooldown.toFixed(1)}s`;
    }

    const hintEl = document.getElementById('mobileSkillHint');
    if (hintEl) {
      hintEl.textContent = this.p1.id === 'atam'
        ? 'ATAM: TOPI = Lempar Topi • ULTI = Berubah OVERDRIVE TURBO!'
        : 'AIMAN: BLINK = Teleport Belakang • ULTI = Berubah VOID EMPEROR!';
    }

    const btnUlti = document.getElementById('btnSpecial');
    if (btnUlti) {
      const ready = this.p1.energy >= 50;
      const mega = this.p1.energy >= 95;
      btnUlti.classList.toggle('ulti-ready', ready);
      btnUlti.classList.toggle('ulti-mega', mega);
      const sub = btnUlti.querySelector('.btn-sub');
      if (sub) sub.textContent = this.p1.awakened > 0 ? `${Math.ceil(this.p1.awakened)}s` : (mega ? 'AWAKEN!' : (ready ? 'BERUBAH!' : `${Math.floor(this.p1.energy)}%`));
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__GAME__ = new SciFiToonGame();
});
