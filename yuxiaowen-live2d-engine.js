/**
 * Yu Xiaowen 2.5D Pseudo-Live2D Engine v2 (Style B Cel-Shaded Articulated Rig)
 * - 20 articulated transparent WebP parts (134.6 KB total), zero external dependencies
 * - Strict hierarchical skeleton: Root -> Pelvis -> Legs/Skirt/Torso -> Arms & Neck/Head
 *   * Head is strictly parented to Torso neck socket (zero detached-neck artifact!)
 * - Autonomous idle choreography + independent leg dangling + 18-slice cloth ribbon skirt
 * - Left/Right screen-edge clinging peek mode so she never blocks tavern chat reading
 */
export function createYuXiaowenLive2DClass() {
  'use strict';

  class Spring {
    constructor(value, stiffness, damping) {
      this.x = value;
      this.v = 0;
      this.target = value;
      this.k = stiffness;
      this.d = damping;
    }
    step(dt) {
      const a = (this.target - this.x) * this.k - this.v * this.d;
      this.v += a * dt;
      this.x += this.v * dt;
      return this.x;
    }
    impulse(dv) {
      this.v += dv;
    }
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  }

  const SPEECH = {
    pet: [
      '呼呼～摸头最舒服啦 ♪',
      '再多摸一会儿嘛，呆毛都要翘起来啦！',
      '余小温充能 100% ✨',
      '嘿嘿，今天也一起写好故事吧～'
    ],
    poke: [
      '唔…不许乱戳人家脸蛋啦！',
      '脸颊会变软的啦 (｡•́︿•̀｡)',
      '再戳…再戳我就把你的草稿藏起来哦！',
      '哼，轻轻的才可以嘛～'
    ],
    amber: [
      '琥珀吊坠亮晶晶的，里面装着温暖的余温哦 ✨',
      '叮铃～小心别把白百合晃掉啦',
      '这是余小温最喜欢的红玫瑰和琥珀坠！'
    ],
    dress: [
      '转个圈圈～裙摆是不是很轻盈呀 ♪',
      '银白小礼服今天也打理得整整齐齐！',
      '呀！差点被你拽飞啦～'
    ],
    drag: [
      '哇哇哇！飞起来啦——',
      '轻点拎着人家嘛，小腿都在晃呢！',
      '要搬去酒馆哪边角落呀？拖到边缘我可以扒墙哦～'
    ],
    peek: [
      '我就扒在边边偷看，绝不挡你读故事哦 ♪',
      '探个小脑袋陪着你～有事点我就出来！',
      '贴边隐身术发动！只露一点点 ✨'
    ],
    starry: [
      '正在认真思考接下来的剧情 ✨',
      '灵感星光捕捉中…马上就好！'
    ],
    pout: [
      '呜…好像遇到一点小状况了，我帮你盯着！',
      '别着急呀，深呼吸一下再试一次～'
    ],
    sleepy: [
      '呼…酒馆好安静呀，稍微打个小盹… zZ',
      '有需要随时叫醒余小温哦…'
    ],
    sulky: [
      '哼！不许一直戳人家脸蛋啦，生气了！',
      '再戳就不理你啦…（除非摸摸头哄我）'
    ],
    forgive: [
      '好、好吧，看在摸头这么舒服的份上原谅你啦 ♪',
      '嘿嘿～我就知道你最好了 ✨'
    ],
    reroll: [
      '检测到截断啦，余小温帮你自动重 Roll 哦～',
      '刚才有点断尾，已经悄悄重新生成啦 ✨'
    ]
  };

  class YuXiaowenLive2D {
    constructor(canvas, manifest, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.manifest = manifest;
      this.opts = Object.assign({
        viewW: 1240,
        viewH: 1340,
        offsetX: 188,
        offsetY: 92,
        allowSpeech: true,
        onSpeech: null,
        onStateChange: null,
        onDockChange: null,
        onZoneInteract: null,
        onFps: null
      }, options || {});

      this.W = manifest.W || 864;
      this.H = manifest.H || 1152;
      this.images = {};
      this.ready = false;

      // Offscreen sclera-masked eye buffers
      this.eyeBufL = document.createElement('canvas');
      this.eyeBufL.width = manifest.parts.maskL.w;
      this.eyeBufL.height = manifest.parts.maskL.h;
      this.eyeCtxL = this.eyeBufL.getContext('2d');

      this.eyeBufR = document.createElement('canvas');
      this.eyeBufR.width = manifest.parts.maskR.w;
      this.eyeBufR.height = manifest.parts.maskR.h;
      this.eyeCtxR = this.eyeBufR.getContext('2d');

      this.blinkEyesCanvas = null;

      // State & expression blends
      this.state = 'idle'; // idle | happy | starry | pout | sleepy
      this.tempExpression = null;
      this.tempTimer = 0;

      this.happyBlend = 0;
      this.poutBlend = 0;
      this.starBlend = 0;
      this.sleepBlend = 0;

      // Edge-clinging peek state: 'none' | 'left' | 'right'
      this.dockMode = 'none';
      this.peekHover = false;
      this.wallEdgeClientX = null; // Exact viewport X of screen edge for pixel-locked clinging paws!

      // Lip-sync, micro-expressions, dark-theme aura, speed & adaptive FPS
      this.speaking = false;
      this.speakTimer = 0;
      this.blush = 0;
      this.blushTarget = 0;
      this.blushDecayTimer = 0;
      this.pokeStreak = 0;
      this.lastPokeTime = 0;
      this.sulkyTimer = 0;
      this.sleepNodTimer = 5.5;
      this.darkTheme = true;
      this.speedScale = 1.0;
      this.animationEnabled = true;
      this.lastActiveTime = 0;
      this._renderAccum = 0;
      this._hitCanvas = document.createElement('canvas');
      this._hitCanvas.width = 1;
      this._hitCanvas.height = 1;
      this._hitCtx = this._hitCanvas.getContext('2d', { willReadFrequently: true });

      // Autonomous idle choreography so body always feels alive
      this.idleBeat = 'sway'; // sway | tiltL | tiltR | bounce | breathe | wave
      this.idleBeatTimer = 2.6;

      // Gaze target (normalized -1..+1)
      this.pointerNormX = 0;
      this.pointerNormY = 0;
      this.pointerActive = false;
      this.pointerIdleTime = 0;

      // Micro-saccade
      this.saccadeX = 0;
      this.saccadeY = 0;
      this.saccadeTimer = 1.3;

      // Natural blinking (crisp anime blink 0.135s)
      this.blinkTimer = 2.0;
      this.blinkPhase = -1;
      this.blinkDuration = 0.135;
      this.blinkDouble = false;
      this.forcedBlink = null;

      // Drag physics
      this.dragging = false;
      this.dragVelX = 0;
      this.dragVelY = 0;

      // Hover rub petting detector
      this.rubAccum = 0;
      this.lastRubX = null;
      this.lastRubY = null;
      this.rubCooldown = 0;

      // Hierarchical 2nd-order spring-damper physics bank
      this.sp = {
        pelvisX: new Spring(0, 58, 9.2),       // hip weight shift (px)
        pelvisY: new Spring(0, 92, 11.2),      // knee dip & bounce (px)
        pelvisRot: new Spring(0, 56, 8.8),     // lower-body lean (rad)
        torsoRot: new Spring(0, 66, 9.4),      // waist S-curve bend (rad)
        torsoScaleX: new Spring(0, 82, 11.0),  // subtle shoulder 2.5D turn
        headRot: new Spring(0, 76, 10.2),      // neck hinge rotation (rad)
        headYaw: new Spring(0, 88, 12.0),      // -1..1 parallax & perspective driver (NO neck-detaching slide!)
        headPitch: new Spring(0, 88, 12.0),    // -1..1 vertical tilt
        eyeX: new Spring(0, 220, 22),
        eyeY: new Spring(0, 220, 22),
        skirtSway: new Spring(0, 40, 5.8),     // silky dress fabric wave
        skirtBackSway: new Spring(0, 32, 5.0), // deeper trailing back train
        legLRot: new Spring(0, 62, 6.2),       // independent left leg
        legRRot: new Spring(0, 62, 6.2),       // independent right leg
        armL: new Spring(0, 74, 8.0),          // + lifts armL out/up
        armR: new Spring(0, 74, 8.0),          // - lifts armR out/up
        ahogeRot: new Spring(0, 96, 5.0),
        ahogeBounce: new Spring(0, 112, 6.2),
        curlL: new Spring(0, 68, 4.4),         // silky left chestnut side-hair curl
        curlR: new Spring(0, 68, 4.4),         // silky right chestnut side-hair curl
        mouthOpen: new Spring(0, 260, 20),     // crisp lip-sync aperture (0..1)
        flowerLag: new Spring(0, 78, 9.0),
        amberRot: new Spring(0, 56, 3.4),      // low-damping gravity pendulum
        jellyX: new Spring(0, 170, 10.2),
        jellyY: new Spring(0, 170, 10.2),
        hopY: new Spring(0, 138, 11.0),
        peekLean: new Spring(0, 74, 10.8),     // whole-body wall-clinging lean (rad)
        peekSlide: new Spring(0, 82, 11.8)     // 0=full, 1=tucked peek, ~0.72=hover peek-out
      };

      this.particles = [];
      this.particleSpawnTimer = 0;

      this.time = 0;
      this.running = false;
      this.pausedByVisibility = false;
      this.rafId = 0;
      this.lastTs = 0;
      this.fpsFrames = 0;
      this.fpsAccum = 0;
      this.currentFps = 60;
      this.reducedMotion = typeof window !== 'undefined' &&
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      this._renderScale = 1;
      this._renderPadX = 0;
      this._renderPadY = 0;
      this._dpr = 1;

      this._onVisibility = () => {
        if (document.hidden) {
          this.pausedByVisibility = true;
          this._stopLoop();
        } else {
          this.pausedByVisibility = false;
          if (this.running) this._startLoop();
        }
      };
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this._onVisibility);
      }
    }

    async load() {
      const entries = Object.entries(this.manifest.parts);
      await Promise.all(entries.map(([key, info]) => new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => { this.images[key] = img; resolve(); };
        img.onerror = (e) => reject(new Error('Failed to load part ' + key + ': ' + e));
        img.src = info.dataUrl;
      })));
      this.ready = true;
      this._buildBlinkEyesPatch();
      this.resize();
      this.render();
      return this;
    }

    _buildBlinkEyesPatch() {
      const info = this.manifest.parts.faceHappy;
      const img = this.images.faceHappy;
      if (!info || !img) return;
      const cv = document.createElement('canvas');
      cv.width = info.w;
      cv.height = info.h;
      const c = cv.getContext('2d');
      c.drawImage(img, 0, 0, info.w, info.h);
      // Punch out ONLY the happy open mouth ellipse (orig x=436, y=578 => local x=200, y=182)
      // while keeping 100% of BOTH eyes AND left under-eye cheek skin (y up to 580) completely opaque!
      c.save();
      c.globalCompositeOperation = 'destination-out';
      const mx = 436 - info.x;
      const my = 578 - info.y;
      const mg = c.createRadialGradient(mx, my, 24, mx, my, 52);
      mg.addColorStop(0, 'rgba(0,0,0,1)');
      mg.addColorStop(0.65, 'rgba(0,0,0,1)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = mg;
      c.beginPath();
      c.ellipse(mx, my, 52, 42, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      this.blinkEyesCanvas = cv;
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const cssW = Math.max(60, rect.width || 300);
      const cssH = Math.max(80, rect.height || 390);
      const dpr = Math.min(window.devicePixelRatio || 1, 3.0);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      let resized = false;
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
        resized = true;
      }
      this._dpr = dpr;
      const sx = cssW / this.opts.viewW;
      const sy = cssH / this.opts.viewH;
      this._renderScale = Math.min(sx, sy);
      this._renderPadX = (cssW - this.opts.viewW * this._renderScale) * 0.5;
      this._renderPadY = (cssH - this.opts.viewH * this._renderScale) * 0.5;
      if (resized && this.ready) this.render();
    }

    start() {
      this.running = true;
      if (!this.pausedByVisibility) this._startLoop();
    }

    stop() {
      this.running = false;
      this._stopLoop();
    }

    destroy() {
      this.stop();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', this._onVisibility);
      }
    }

    _startLoop() {
      if (this.rafId) return;
      this.lastTs = performance.now();
      const tick = (ts) => {
        this.rafId = 0;
        if (!this.running || this.pausedByVisibility) return;
        const rawDt = (ts - this.lastTs) / 1000;
        this.lastTs = ts;
        const dt = clamp(rawDt, 0.001, 0.05);

        // Adaptive power-saving frame rate: 30fps when quietly docked & idle, instant 60fps on hover/interaction/generation!
        const quietDocked = this.dockMode !== 'none' && !this.peekHover && !this.dragging
          && !this.speaking && this.speakTimer <= 0 && this.particles.length === 0
          && this.state === 'idle' && !this.tempExpression && (this.time - this.lastActiveTime > 2.2);
        const minFrameInterval = quietDocked ? (1 / 30) : 0;
        this._renderAccum += dt;
        if (minFrameInterval > 0 && this._renderAccum < minFrameInterval) {
          this.rafId = requestAnimationFrame(tick);
          return;
        }
        const stepDt = this._renderAccum;
        this._renderAccum = 0;

        this.fpsFrames++;
        this.fpsAccum += rawDt;
        if (this.fpsAccum >= 0.5) {
          this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
          this.fpsFrames = 0;
          this.fpsAccum = 0;
          if (this.opts.onFps) this.opts.onFps(this.currentFps);
        }

        if (this.animationEnabled) {
          this.step(stepDt * this.speedScale);
        }
        this.render();
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _stopLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
    }

    setSpeaking(active) {
      this.speaking = this.opts.allowSpeech === false ? false : !!active;
      if (this.speaking) this.lastActiveTime = this.time;
    }

    speakFor(seconds) {
      if (this.opts.allowSpeech === false) return;
      this.speakTimer = Math.max(this.speakTimer, seconds || 1.6);
      this.lastActiveTime = this.time;
    }

    setDarkTheme(isDark) {
      this.darkTheme = !!isDark;
    }

    setSpeed(val) {
      this.speedScale = clamp(Number(val) || 1, 0.4, 2.2);
    }

    _applyStaticPose() {
      const isPeeking = this.dockMode === 'left' || this.dockMode === 'right';
      const lean = isPeeking ? -0.275 : 0;
      const slide = isPeeking ? 1.0 : 0;
      const torso = isPeeking ? -0.075 : 0;
      const head = isPeeking ? 0.14 : 0;
      this.sp.peekLean.x = this.sp.peekLean.target = lean;
      this.sp.peekLean.v = 0;
      this.sp.peekSlide.x = this.sp.peekSlide.target = slide;
      this.sp.peekSlide.v = 0;
      this.sp.torsoRot.x = this.sp.torsoRot.target = torso;
      this.sp.torsoRot.v = 0;
      this.sp.headRot.x = this.sp.headRot.target = head;
      this.sp.headRot.v = 0;
    }

    setAnimationEnabled(enabled) {
      this.animationEnabled = !!enabled;
      if (!this.animationEnabled) {
        this._applyStaticPose();
        if (this.ready) this.render();
      }
    }

    setWallEdgeClientX(clientX) {
      this.wallEdgeClientX = Number.isFinite(clientX) ? clientX : null;
    }

    isOpaqueAt(clientX, clientY) {
      if (!this.ready || !this.canvas || !this.canvas.width || !this.canvas.height) return false;
      const rect = this.canvas.getBoundingClientRect();
      if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return false;
      const px = Math.floor((clientX - rect.left) * (this.canvas.width / Math.max(1, rect.width)));
      const py = Math.floor((clientY - rect.top) * (this.canvas.height / Math.max(1, rect.height)));
      if (px < 0 || py < 0 || px >= this.canvas.width || py >= this.canvas.height) return false;
      try {
        this._hitCtx.clearRect(0, 0, 1, 1);
        this._hitCtx.drawImage(this.canvas, px, py, 1, 1, 0, 0, 1, 1);
        return this._hitCtx.getImageData(0, 0, 1, 1).data[3] >= 24;
      } catch (_) {
        return !!this.hitTest(clientX, clientY);
      }
    }

    setDockMode(mode, silent) {
      if (!['none', 'left', 'right'].includes(mode)) return;
      const changed = this.dockMode !== mode;
      this.dockMode = mode;
      if (mode === 'none') {
        this.peekHover = false;
        if (changed) {
          this.sp.hopY.impulse(-80);
          this.sp.jellyY.impulse(1.4);
          this.sp.jellyX.impulse(-1.0);
          this.sp.ahogeRot.impulse(4.8);
          this.sp.skirtSway.impulse(2.6);
        }
      } else if (changed) {
        const dir = mode === 'right' ? -1 : 1;
        this.sp.torsoRot.impulse(dir * 0.45);
        this.sp.headRot.impulse(dir * 0.6);
        this.sp.ahogeRot.impulse(dir * 5.2);
        this.sp.amberRot.impulse(dir * 4.5);
        this.spawnParticles('star', 4);
        if (!silent && this.opts.allowSpeech !== false && this.opts.onSpeech) {
          const list = SPEECH.peek;
          this.opts.onSpeech(list[Math.floor(Math.random() * list.length)]);
        }
      }
      if (!this.animationEnabled) {
        this._applyStaticPose();
        if (this.ready) this.render();
      }
      if (changed && this.opts.onDockChange) this.opts.onDockChange(mode);
    }

    setPeekHover(active) {
      const next = !!active && this.dockMode !== 'none';
      if (next !== this.peekHover) {
        this.peekHover = next;
        if (next) {
          const dir = this.dockMode === 'right' ? -1 : 1;
          this.sp.ahogeRot.impulse(dir * 3.8);
          this.sp.headRot.impulse(dir * 0.35);
          if (this.blinkPhase < 0 && this.blinkTimer > 0.35) {
            this.blinkPhase = 0; // cute greeting blink when you notice her!
          }
        }
      }
    }

    setState(newState, silent) {
      if (!['idle', 'happy', 'starry', 'pout', 'sleepy'].includes(newState)) return;
      this.state = newState;
      this.tempExpression = null;
      this.tempTimer = 0;
      if (newState === 'happy') {
        this.sp.ahogeRot.impulse(4.8);
        this.sp.pelvisY.impulse(-42);
        this.sp.torsoRot.impulse(0.35);
        this.sp.jellyY.impulse(0.8);
        this.spawnParticles('heart', 5);
      } else if (newState === 'starry') {
        this.sp.torsoRot.impulse(-0.28);
        this.sp.headRot.impulse(-0.45);
        this.spawnParticles('star', 6);
      } else if (newState === 'pout') {
        this.sp.torsoRot.impulse(0.35);
        this.sp.headRot.impulse(0.75);
        this.sp.jellyX.impulse(0.7);
        this.spawnParticles('pout', 3);
      } else if (newState === 'sleepy') {
        this.spawnParticles('zzz', 2);
      }
      if (!silent && this.opts.allowSpeech !== false && SPEECH[newState] && this.opts.onSpeech) {
        const list = SPEECH[newState];
        this.opts.onSpeech(list[Math.floor(Math.random() * list.length)]);
      }
      if (this.opts.onStateChange) this.opts.onStateChange(newState);
    }

    setGazeFromClient(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const eyeClientX = rect.left + this._renderPadX + (432 + this.opts.offsetX) * this._renderScale;
      const eyeClientY = rect.top + this._renderPadY + (505 + this.opts.offsetY) * this._renderScale;
      const range = Math.max(240, Math.min(window.innerWidth, window.innerHeight) * 0.42);
      const dx = (clientX - eyeClientX) / range;
      const dy = (clientY - eyeClientY) / range;
      this.pointerNormX = Math.tanh(dx * 1.15);
      this.pointerNormY = Math.tanh(dy * 1.15);
      this.pointerActive = true;
      this.pointerIdleTime = 0;
    }

    setNormalizedGaze(nx, ny) {
      this.pointerNormX = clamp(nx, -1, 1);
      this.pointerNormY = clamp(ny, -1, 1);
      this.pointerActive = true;
      this.pointerIdleTime = 0;
    }

    clearGaze() {
      this.pointerActive = false;
    }

    clientToRig(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      let lx = (clientX - rect.left - this._renderPadX) / this._renderScale - this.opts.offsetX;
      const ly = (clientY - rect.top - this._renderPadY) / this._renderScale - this.opts.offsetY;
      // Undo horizontal mirror when clinging to left wall
      if (this.dockMode === 'left') {
        lx = 890 - lx;
      }
      return { x: lx, y: ly };
    }

    hitTest(clientX, clientY) {
      const p = this.clientToRig(clientX, clientY);
      if (p.x < 90 || p.x > 780 || p.y < 30 || p.y > 1140) return null;
      if (p.x >= 520 && p.x <= 745 && p.y >= 150 && p.y <= 455) return 'amber';
      if (p.x >= 155 && p.x <= 665 && p.y >= 40 && p.y <= 415) return 'pet';
      if (p.x >= 200 && p.x <= 625 && p.y > 415 && p.y <= 630) return 'poke';
      if (p.x >= 180 && p.x <= 705 && p.y > 630 && p.y <= 1130) return 'dress';
      return null;
    }

    handleHoverMove(clientX, clientY) {
      const zone = this.hitTest(clientX, clientY);
      if (zone === 'pet' && !this.dragging && this.rubCooldown <= 0) {
        if (this.lastRubX !== null) {
          const dist = Math.hypot(clientX - this.lastRubX, clientY - this.lastRubY);
          if (dist > 1 && dist < 45) {
            this.rubAccum += dist;
            this.sp.ahogeRot.impulse((clientX - this.lastRubX) * 0.045);
            this.sp.headRot.impulse((clientX - this.lastRubX) * 0.003);
            this.sp.torsoRot.impulse((clientX - this.lastRubX) * 0.0015);
          }
        }
        this.lastRubX = clientX;
        this.lastRubY = clientY;
        if (this.rubAccum > 78) {
          this.rubAccum = 0;
          this.rubCooldown = 1.6;
          this.triggerInteraction('pet');
        }
      } else {
        this.lastRubX = null;
        this.lastRubY = null;
        this.rubAccum = Math.max(0, this.rubAccum - 6);
      }
      return zone;
    }

    _say(text, duration) {
      if (!text || this.opts.allowSpeech === false) return;
      this.speakFor(duration || clamp(0.85 + text.length * 0.065, 1.1, 2.5));
      if (this.opts.onSpeech) this.opts.onSpeech(text);
    }

    setTavernEvent(kind, customText) {
      this.lastActiveTime = this.time;
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      if (kind === 'generating') {
        this.setState('starry', true);
        if (this.opts.allowSpeech !== false) {
          this.setSpeaking(true);
          if (customText) this._say(customText, 2.0);
        }
      } else if (kind === 'done') {
        this.setSpeaking(false);
        this.setState('idle', true);
        this.tempExpression = 'happy';
        this.tempTimer = 2.2;
        this.sp.ahogeRot.impulse(5.0);
        this.sp.pelvisY.impulse(-40);
        this.spawnParticles('heart', 4);
        if (customText) this._say(customText, 1.8);
      } else if (kind === 'reroll') {
        this.setSpeaking(false);
        this.tempExpression = 'pout';
        this.tempTimer = 2.6;
        this.sp.headRot.impulse(0.85);
        this.sp.torsoRot.impulse(-0.35);
        this.sp.ahogeRot.impulse(-4.8);
        this.spawnParticles('star', 4);
        this._say(customText || pick(SPEECH.reroll), 2.2);
      } else if (kind === 'error') {
        this.setSpeaking(false);
        this.tempExpression = 'pout';
        this.tempTimer = 3.0;
        this.sp.headRot.impulse(0.95);
        this.spawnParticles('pout', 4);
        this._say(customText || pick(SPEECH.pout), 2.4);
      } else if (kind === 'idle') {
        this.setSpeaking(false);
        this.setState('idle', true);
      }
    }

    triggerInteraction(zone) {
      this.lastActiveTime = this.time;
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      if (zone === 'pet') {
        const wasSulky = this.sulkyTimer > 0;
        this.sulkyTimer = 0;
        this.pokeStreak = 0;
        this.tempExpression = 'happy';
        this.tempTimer = 2.6;
        this.blushTarget = clamp(this.blushTarget + 0.42, 0, 1);
        this.blushDecayTimer = 4.2;
        this.sp.ahogeRot.impulse((Math.random() > 0.5 ? 1 : -1) * 7.5);
        this.sp.ahogeBounce.impulse(1.9);
        this.sp.curlL.impulse(2.8);
        this.sp.curlR.impulse(-2.8);
        this.sp.pelvisY.impulse(48);
        this.sp.torsoRot.impulse((Math.random() > 0.5 ? 1 : -1) * 0.38);
        this.sp.jellyY.impulse(-1.4);
        this.sp.jellyX.impulse(1.1);
        this.sp.armL.impulse(1.4);
        this.sp.armR.impulse(-1.4);
        this.sp.amberRot.impulse(2.6);
        this.spawnParticles('heart', wasSulky ? 9 : 7);
        this._say(pick(wasSulky ? SPEECH.forgive : SPEECH.pet));
      } else if (zone === 'poke') {
        if (this.time - this.lastPokeTime < 5.5) this.pokeStreak++;
        else this.pokeStreak = 1;
        this.lastPokeTime = this.time;
        this.tempExpression = 'pout';
        this.tempTimer = this.pokeStreak >= 3 ? 3.8 : 2.5;
        if (this.pokeStreak >= 3) {
          this.sulkyTimer = 4.2;
          this.blushTarget = Math.max(this.blushTarget, 0.55);
          this.blushDecayTimer = 4.0;
        }
        const dir = Math.random() > 0.5 ? 1 : -1;
        this.sp.torsoRot.impulse(dir * 0.55);
        this.sp.headRot.impulse(dir * 1.15);
        this.sp.curlL.impulse(-dir * 3.2);
        this.sp.curlR.impulse(-dir * 3.2);
        this.sp.pelvisX.impulse(-dir * 70);
        this.sp.jellyX.impulse(-1.5);
        this.sp.jellyY.impulse(1.2);
        this.sp.armL.impulse(-0.8);
        this.sp.armR.impulse(0.8);
        this.sp.ahogeRot.impulse(-5.0);
        this.sp.amberRot.impulse(-3.4);
        this.spawnParticles('pout', this.pokeStreak >= 3 ? 6 : 4);
        this._say(pick(this.pokeStreak >= 3 ? SPEECH.sulky : SPEECH.poke));
      } else if (zone === 'amber') {
        this.tempExpression = 'starry';
        this.tempTimer = 2.1;
        this.sp.amberRot.impulse(11.0);
        this.sp.flowerLag.impulse(2.8);
        this.sp.curlR.impulse(3.5);
        this.sp.torsoRot.impulse(-0.32);
        this.sp.headRot.impulse(-0.55);
        this.sp.ahogeRot.impulse(4.0);
        this.spawnParticles('amber', 10);
        this._say(pick(SPEECH.amber));
      } else if (zone === 'dress') {
        this.tempExpression = 'happy';
        this.tempTimer = 2.0;
        const dir = Math.random() > 0.5 ? 1 : -1;
        this.sp.hopY.impulse(-135);
        this.sp.pelvisX.impulse(dir * 95);
        this.sp.torsoRot.impulse(dir * 0.65);
        this.sp.curlL.impulse(dir * 4.2);
        this.sp.curlR.impulse(-dir * 4.2);
        this.sp.jellyY.impulse(1.9);
        this.sp.jellyX.impulse(-1.3);
        this.sp.skirtSway.impulse(dir * 5.2);
        this.sp.skirtBackSway.impulse(dir * 6.0);
        this.sp.legLRot.impulse(dir * 1.6);
        this.sp.legRRot.impulse(-dir * 1.6);
        this.sp.armL.impulse(1.8);
        this.sp.armR.impulse(-1.8);
        this.sp.amberRot.impulse(4.4);
        this.spawnParticles('star', 6);
        this._say(pick(SPEECH.dress));
      }
      if (this.opts.onZoneInteract) this.opts.onZoneInteract(zone);
    }

    setDragging(active, vx, vy) {
      const wasDragging = this.dragging;
      this.dragging = !!active;
      if (active) {
        if (this.dockMode !== 'none') {
          this.setDockMode('none', true);
        }
        this.dragVelX = clamp(vx || 0, -2400, 2400);
        this.dragVelY = clamp(vy || 0, -2400, 2400);
        if (!wasDragging) {
          this.sp.jellyY.impulse(1.6);
          this.sp.jellyX.impulse(-1.2);
          this.sp.legLRot.impulse(1.8);
          this.sp.legRRot.impulse(-1.8);
          this.sp.ahogeRot.impulse(4.5);
          if (this.opts.allowSpeech !== false && this.opts.onSpeech) {
            const list = SPEECH.drag;
            this.opts.onSpeech(list[Math.floor(Math.random() * list.length)]);
          }
        }
      } else if (wasDragging) {
        this.dragVelX = 0;
        this.dragVelY = 0;
        this.sp.pelvisY.impulse(75);
        this.sp.jellyY.impulse(-2.5);
        this.sp.jellyX.impulse(2.1);
        this.sp.skirtSway.impulse(3.8);
        this.sp.skirtBackSway.impulse(4.4);
        this.sp.amberRot.impulse(5.8);
        this.sp.ahogeRot.impulse(-5.6);
      }
    }

    spawnParticles(kind, count) {
      for (let i = 0; i < count; i++) {
        let x = 432 + (Math.random() - 0.5) * 320;
        let y = 320 + (Math.random() - 0.5) * 180;
        let vx = (Math.random() - 0.5) * 55;
        let vy = -48 - Math.random() * 65;
        let life = 0.9 + Math.random() * 0.7;
        let size = 14 + Math.random() * 14;
        if (kind === 'amber') {
          x = 663 + (Math.random() - 0.5) * 42;
          y = 408 + (Math.random() - 0.5) * 42;
          const ang = Math.random() * Math.PI * 2;
          const spd = 45 + Math.random() * 95;
          vx = Math.cos(ang) * spd;
          vy = Math.sin(ang) * spd - 20;
          size = 7 + Math.random() * 9;
          life = 0.65 + Math.random() * 0.55;
        } else if (kind === 'zzz') {
          x = 570 + Math.random() * 55;
          y = 260 + Math.random() * 45;
          vx = 24 + Math.random() * 18;
          vy = -38 - Math.random() * 22;
          size = 24 + Math.random() * 14;
          life = 1.6 + Math.random() * 0.6;
        } else if (kind === 'pout') {
          x = 245 + Math.random() * 60;
          y = 330 + Math.random() * 70;
          vx = -25 - Math.random() * 25;
          vy = -35 - Math.random() * 35;
          size = 16 + Math.random() * 10;
        }
        this.particles.push({
          kind, x, y, vx, vy, age: 0, life, size,
          rot: (Math.random() - 0.5) * 0.8,
          vrot: (Math.random() - 0.5) * 2.2
        });
      }
      if (this.particles.length > 48) {
        this.particles.splice(0, this.particles.length - 48);
      }
    }

    step(dt) {
      const motionScale = this.reducedMotion ? 0.15 : 1.0;
      this.time += dt;
      if (this.rubCooldown > 0) this.rubCooldown = Math.max(0, this.rubCooldown - dt);

      if (this.tempTimer > 0) {
        this.tempTimer -= dt;
        if (this.tempTimer <= 0) this.tempExpression = null;
      }
      if (this.speakTimer > 0) this.speakTimer = Math.max(0, this.speakTimer - dt);
      if (this.sulkyTimer > 0) this.sulkyTimer = Math.max(0, this.sulkyTimer - dt);
      if (this.blushDecayTimer > 0) {
        this.blushDecayTimer -= dt;
      } else {
        this.blushTarget = Math.max(0, this.blushTarget - dt * 0.25);
      }
      this.blush = lerp(this.blush, this.blushTarget, Math.min(1, dt * 4.5));

      // Sleepy cute head-nod startle every 6..9s
      if (this.state === 'sleepy' && !this.dragging && !this.tempExpression) {
        this.sleepNodTimer -= dt;
        if (this.sleepNodTimer <= 0) {
          this.sleepNodTimer = 6.2 + Math.random() * 3.0;
          this.sp.headRot.impulse(-1.45);
          this.sp.ahogeRot.impulse(4.0);
          this.sp.curlL.impulse(-2.2);
          this.sp.curlR.impulse(2.2);
        }
      }

      const activeExpr = this.tempExpression || (this.dragging ? 'starry' : this.state);
      const isPeeking = this.dockMode !== 'none' && !this.dragging;
      // Since left-wall peek mirrors the rig horizontally in render(), invert gaze X so eyes & lean still follow the true cursor!
      const mirrorSign = this.dockMode === 'left' ? -1 : 1;

      const blendRate = Math.min(1, dt * 11);
      this.happyBlend = lerp(this.happyBlend, activeExpr === 'happy' ? 1 : 0, blendRate);
      this.poutBlend = lerp(this.poutBlend, activeExpr === 'pout' ? 1 : 0, blendRate);
      this.starBlend = lerp(this.starBlend, activeExpr === 'starry' ? 1 : 0, blendRate);
      this.sleepBlend = lerp(this.sleepBlend, activeExpr === 'sleepy' ? 1 : 0, Math.min(1, dt * 6));

      // Ambient particles
      this.particleSpawnTimer -= dt;
      if (this.particleSpawnTimer <= 0) {
        if (activeExpr === 'starry') {
          this.spawnParticles('star', 1);
          this.particleSpawnTimer = 0.44;
        } else if (activeExpr === 'sleepy') {
          this.spawnParticles('zzz', 1);
          this.particleSpawnTimer = 1.15;
        } else {
          this.particleSpawnTimer = 0.5;
        }
      }

      // Autonomous idle beat scheduler (lively VTuber micro-choreography)
      this.idleBeatTimer -= dt;
      if (this.idleBeatTimer <= 0) {
        const beats = ['sway', 'tiltL', 'tiltR', 'bounce', 'breathe', 'wave'];
        const next = beats[Math.floor(Math.random() * beats.length)];
        this.idleBeat = next;
        this.idleBeatTimer = 3.2 + Math.random() * 2.8;
      }

      // Micro-saccades
      this.pointerIdleTime += dt;
      this.saccadeTimer -= dt;
      if (this.saccadeTimer <= 0) {
        this.saccadeTimer = 1.3 + Math.random() * 2.0;
        if (this.pointerIdleTime > 1.8 && !this.dragging) {
          this.saccadeX = (Math.random() - 0.5) * 0.46;
          this.saccadeY = (Math.random() - 0.5) * 0.28;
        } else {
          this.saccadeX = (Math.random() - 0.5) * 0.08;
          this.saccadeY = (Math.random() - 0.5) * 0.06;
        }
      }

      // Natural blink scheduler
      if (this.blinkPhase >= 0) {
        this.blinkPhase += dt / this.blinkDuration;
        if (this.blinkPhase >= 1) {
          this.blinkPhase = -1;
          if (this.blinkDouble) {
            this.blinkDouble = false;
            this.blinkTimer = 0.09;
          } else {
            this.blinkTimer = 2.3 + Math.random() * 3.2;
          }
        }
      } else {
        this.blinkTimer -= dt;
        if (this.blinkTimer <= 0) {
          this.blinkPhase = 0;
          this.blinkDouble = Math.random() < 0.24;
        }
      }

      const breatheFreq = activeExpr === 'sleepy' ? 1.15 : 1.95;
      const breathWave = Math.sin(this.time * breatheFreq);
      const figure8X = Math.sin(this.time * 1.12);
      const figure8Y = Math.sin(this.time * 2.24);

      const idleGazeX = Math.sin(this.time * 0.85) * 0.28 * motionScale;
      const idleGazeY = Math.sin(this.time * 1.35 + 0.6) * 0.10 * motionScale;

      let gx = (this.pointerActive ? this.pointerNormX : idleGazeX) * mirrorSign;
      let gy = this.pointerActive ? this.pointerNormY : idleGazeY;
      if (this.pointerIdleTime > 4.5 && this.pointerActive) {
        const decay = clamp((this.pointerIdleTime - 4.5) / 2.5, 0, 1);
        gx = lerp(gx, idleGazeX, decay);
        gy = lerp(gy, idleGazeY, decay);
      }
      if (activeExpr === 'sleepy') {
        gx *= 0.2;
        gy = 0.35 + Math.sin(this.time * 0.8) * 0.08;
      }

      const dragNormX = clamp(this.dragVelX / 880, -1.4, 1.4);
      const dragNormY = clamp(this.dragVelY / 880, -1.2, 1.2);

      // Idle choreography offsets (gentle, organic, never robotic!)
      let beatTorso = 0, beatPelvisX = 0, beatPelvisY = 0, beatHead = 0, beatArmL = 0, beatArmR = 0;
      if (!this.dragging && !isPeeking && activeExpr === 'idle') {
        if (this.idleBeat === 'sway') {
          beatPelvisX = figure8X * 14;
          beatTorso = figure8X * 0.055;
          beatHead = -figure8X * 0.045;
          beatPelvisY = figure8Y * 5.5;
        } else if (this.idleBeat === 'tiltL') {
          beatPelvisX = -10;
          beatTorso = -0.055;
          beatHead = -0.065;
          beatArmL = 0.09;
        } else if (this.idleBeat === 'tiltR') {
          beatPelvisX = 10;
          beatTorso = 0.055;
          beatHead = 0.065;
          beatArmR = -0.09;
        } else if (this.idleBeat === 'bounce') {
          const hop = Math.abs(Math.sin(this.time * 3.1));
          beatPelvisY = -hop * 11;
          beatTorso = Math.sin(this.time * 3.1) * 0.048;
          beatArmL = 0.07 + hop * 0.05;
          beatArmR = -0.07 - hop * 0.05;
        } else if (this.idleBeat === 'wave') {
          beatTorso = -0.045;
          beatHead = 0.055;
          beatArmL = 0.14 + Math.sin(this.time * 6.2) * 0.06;
        } else {
          beatPelvisY = breathWave * -5.5;
        }
      }

      // 1. Eyes (snappy tracking + micro-saccades)
      this.sp.eyeX.target = clamp(gx + this.saccadeX, -1, 1);
      this.sp.eyeY.target = clamp(gy + this.saccadeY, -1, 1);

      // 2. Peek lean & slide (gentle upper-body wall-clinging lean so ONLY her little head peeks out!)
      if (isPeeking) {
        const hoverBonus = this.peekHover ? -0.055 : 0;
        this.sp.peekLean.target = (-0.275 + hoverBonus + Math.sin(this.time * 1.45) * 0.022) * motionScale;
        this.sp.peekSlide.target = this.peekHover ? 0.65 : 1.0;
      } else {
        this.sp.peekLean.target = 0;
        this.sp.peekSlide.target = 0;
      }

      // 3. Root Pelvis (weight shift + breathing knee-dip + happy bounce)
      let pelvisXT = (figure8X * 9 + gx * 12 + beatPelvisX - dragNormX * 26) * motionScale;
      let pelvisYT = (breathWave * 3.8 + beatPelvisY) * motionScale;
      let pelvisRotT = (figure8X * 0.024 + gx * 0.022 - dragNormX * 0.14) * motionScale;
      if (activeExpr === 'happy') {
        pelvisXT += Math.sin(this.time * 4.8) * 16 * motionScale;
        pelvisYT += -Math.abs(Math.sin(this.time * 4.8)) * 12 * motionScale;
        pelvisRotT += Math.sin(this.time * 4.8) * 0.036 * motionScale;
      } else if (activeExpr === 'pout') {
        pelvisXT -= 11 * motionScale;
        pelvisYT += 6 * motionScale;
      } else if (activeExpr === 'sleepy') {
        pelvisYT += 8 * motionScale;
      }
      if (isPeeking) {
        pelvisXT *= 0.25;
        pelvisRotT *= 0.25;
      }
      this.sp.pelvisX.target = pelvisXT;
      this.sp.pelvisY.target = pelvisYT;
      this.sp.pelvisRot.target = pelvisRotT;

      // 4. Articulated Torso (waist S-curve follows gaze & mood so body NEVER looks stiff!)
      let torsoRotT = (gx * 0.058 + figure8X * 0.034 + beatTorso - dragNormX * 0.16) * motionScale;
      if (activeExpr === 'happy') torsoRotT += Math.sin(this.time * 4.8 - 0.35) * 0.068 * motionScale;
      if (activeExpr === 'starry') torsoRotT += -0.055 * motionScale + Math.sin(this.time * 2.4) * 0.025 * motionScale;
      if (activeExpr === 'pout') torsoRotT += 0.062 * motionScale;
      if (activeExpr === 'sleepy') torsoRotT += 0.05 * motionScale + Math.sin(this.time * 1.1) * 0.028 * motionScale;
      if (isPeeking) {
        // Extra curious lean out from the edge
        torsoRotT = (-0.075 + gx * 0.045 + Math.sin(this.time * 1.7) * 0.028) * motionScale;
      }
      this.sp.torsoRot.target = clamp(torsoRotT, -0.18, 0.18);
      this.sp.torsoScaleX.target = gx * motionScale;

      // 5. Head (STRICTLY hinged at Torso's neck socket -> S-curve counter-balance, ZERO detached neck!)
      let headRotT = (gx * 0.072 - this.sp.torsoRot.x * 0.32 + Math.sin(this.time * 1.32 - 0.5) * 0.030 + beatHead) * motionScale;
      if (activeExpr === 'happy') headRotT += Math.sin(this.time * 4.8 - 0.7) * 0.072 * motionScale;
      if (activeExpr === 'starry') headRotT -= 0.075 * motionScale;
      if (activeExpr === 'pout') headRotT += (this.sulkyTimer > 0 ? 0.145 : 0.088) * motionScale;
      if (activeExpr === 'sleepy') headRotT += (0.095 + Math.sin(this.time * 0.95) * 0.04) * motionScale;
      if (this.dragging) headRotT += -dragNormX * 0.12 * motionScale;
      if (isPeeking) {
        // Counter-tilt slightly upright so her peeking face looks super cute and readable!
        headRotT = (0.14 + gx * 0.06 + (this.peekHover ? -0.05 : 0) + Math.sin(this.time * 1.8) * 0.032) * motionScale;
      }
      this.sp.headRot.target = clamp(headRotT, -0.24, 0.24);
      this.sp.headYaw.target = clamp((this.sulkyTimer > 0 ? -0.75 : gx) * motionScale, -1, 1);
      this.sp.headPitch.target = clamp((gy + (activeExpr === 'sleepy' ? 0.35 : 0)) * motionScale, -1, 1);

      // 6. Independent Legs (subtle grounded poise when standing; lively out-of-phase dangling kicks when dragged!)
      let legLT = 0, legRT = 0;
      if (this.dragging) {
        const kick = Math.sin(this.time * 9.5) * 0.14;
        legLT = clamp(-dragNormX * 0.24 + kick + 0.05, -0.30, 0.30) * motionScale;
        legRT = clamp(-dragNormX * 0.24 - kick - 0.05, -0.30, 0.30) * motionScale;
      } else if (activeExpr === 'happy') {
        const step = Math.sin(this.time * 4.8);
        legLT = Math.max(0, step) * 0.055 * motionScale;
        legRT = -Math.max(0, -step) * 0.055 * motionScale;
      } else {
        // Counter-rotate slightly against pelvis lean so feet stay naturally planted!
        legLT = -this.sp.pelvisRot.x * 0.55;
        legRT = -this.sp.pelvisRot.x * 0.55;
      }
      this.sp.legLRot.target = legLT;
      this.sp.legRRot.target = legRT;

      // 7. Flowing Layered Skirt (front + deeper trailing back train)
      const skirtT = (-dragNormX * 1.45 - this.sp.pelvisX.v * 0.012 + Math.sin(this.time * 1.55 - 0.6) * 0.30 - gx * 0.22) * motionScale;
      this.sp.skirtSway.target = clamp(skirtT, -1.8, 1.8);
      this.sp.skirtBackSway.target = clamp(skirtT * 1.25 + Math.sin(this.time * 1.35 - 1.1) * 0.24 * motionScale, -2.1, 2.1);

      // 8. Independent Articulated Arms (+rot lifts armL up/out, -rot lifts armR up/out; keep clean within seam-safe range)
      let armLT = (breathWave * 0.048 + Math.sin(this.time * 1.12 - 0.5) * 0.036 + beatArmL) * motionScale;
      let armRT = (-breathWave * 0.048 + Math.sin(this.time * 1.12 - 0.5) * 0.036 + beatArmR) * motionScale;
      if (isPeeking) {
        // Inner hand (armL in right-edge space) reaches out to cling/wave gently at the screen edge!
        armLT = (0.14 + (this.peekHover ? 0.06 + Math.sin(this.time * 7.2) * 0.055 : Math.sin(this.time * 2.1) * 0.025)) * motionScale;
        armRT = -0.04 * motionScale;
      } else if (this.dragging) {
        armLT = clamp(0.18 + dragNormX * 0.10 + Math.max(0, dragNormY) * 0.08, -0.10, 0.24) * motionScale;
        armRT = clamp(-0.18 + dragNormX * 0.10 - Math.max(0, dragNormY) * 0.08, -0.24, 0.10) * motionScale;
      } else if (activeExpr === 'happy') {
        armLT = (0.13 + Math.sin(this.time * 6.4) * 0.075) * motionScale;
        armRT = (-0.13 - Math.sin(this.time * 6.4 + 0.5) * 0.075) * motionScale;
      } else if (activeExpr === 'pout') {
        armLT = -0.055 * motionScale;
        armRT = 0.055 * motionScale;
      } else if (activeExpr === 'starry') {
        armLT = (0.10 + Math.sin(this.time * 3.0) * 0.04) * motionScale;
        armRT = (-0.10 - Math.sin(this.time * 3.0) * 0.04) * motionScale;
      }
      this.sp.armL.target = clamp(armLT, -0.12, 0.24);
      this.sp.armR.target = clamp(armRT, -0.24, 0.12);

      // 9. Secondary hair/accessory physics (ahoge, silky side curls, rose/lily, amber gravity pendulum, lip-sync)
      const totalHeadTilt = this.sp.peekLean.x + this.sp.pelvisRot.x + this.sp.torsoRot.x + this.sp.headRot.x;
      let ahogeT = -this.sp.headRot.x * 1.5 - this.sp.torsoRot.v * 0.18 + Math.sin(this.time * 2.7) * 0.065;
      if (activeExpr === 'happy') ahogeT += Math.sin(this.time * 9.5) * 0.19;
      if (activeExpr === 'pout' || activeExpr === 'sleepy') ahogeT -= 0.14;
      if (this.dragging) ahogeT += -dragNormX * 0.28;
      this.sp.ahogeRot.target = clamp(ahogeT, -0.52, 0.52) * motionScale;
      this.sp.ahogeBounce.target = 0;

      // Silky chestnut side-hair curls respond to gravity, head inertia, breeze & drag wind!
      const breezeL = Math.sin(this.time * 2.25) * 0.055 + Math.sin(this.time * 3.9 + 0.7) * 0.025;
      const breezeR = Math.sin(this.time * 2.15 + 1.1) * 0.055 + Math.sin(this.time * 3.7) * 0.025;
      const curlGravity = -totalHeadTilt * 0.52 - dragNormX * 0.24 - this.sp.headRot.v * 0.09;
      this.sp.curlL.target = clamp((curlGravity + breezeL) * motionScale, -0.32, 0.32);
      this.sp.curlR.target = clamp((curlGravity + breezeR) * motionScale, -0.32, 0.32);

      // Lip-sync aperture (gentle natural syllable rhythm using authentic cel-art mouthStar!)
      const isTalking = (this.speaking || this.speakTimer > 0) && this.happyBlend < 0.45 && this.poutBlend < 0.45 && this.sleepBlend < 0.5;
      if (isTalking) {
        const syl = Math.max(0, Math.sin(this.time * 9.8) * 0.48 + Math.sin(this.time * 15.2 + 1.1) * 0.28 + 0.26);
        this.sp.mouthOpen.target = clamp(syl, 0.08, 0.95);
      } else {
        this.sp.mouthOpen.target = 0;
      }

      this.sp.flowerLag.target = (-this.sp.headRot.v * 0.07 - this.sp.torsoRot.v * 0.06 - dragNormX * 0.07) * motionScale;

      // Amber pendant hangs vertically by compensating full composite tilt!
      const amberT = (-totalHeadTilt * 0.94 - this.sp.torsoRot.v * 0.12 - dragNormX * 0.40 + Math.sin(this.time * 1.95) * 0.032) * motionScale;
      this.sp.amberRot.target = clamp(amberT, -0.72, 0.72);

      this.sp.jellyX.target = 0;
      this.sp.jellyY.target = 0;
      this.sp.hopY.target = this.dragging ? -18 : 0;

      // Substepped spring integration for crisp 60fps+ stability
      const subDt = dt * 0.5;
      for (let s = 0; s < 2; s++) {
        for (const key in this.sp) {
          this.sp[key].step(subDt);
        }
      }

      this.dragVelX *= Math.pow(0.05, dt);
      this.dragVelY *= Math.pow(0.05, dt);

      // Step particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.age += dt;
        if (pt.age >= pt.life) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.rot += pt.vrot * dt;
        if (pt.kind === 'amber') {
          pt.vy += 45 * dt;
          pt.vx *= Math.pow(0.4, dt);
        }
      }
    }

    getBlinkAmount() {
      if (this.forcedBlink !== null) return clamp(this.forcedBlink, 0, 1);
      let b = 0;
      if (this.blinkPhase >= 0) {
        if (this.blinkPhase < 0.42) {
          b = smoothstep(this.blinkPhase / 0.42);
        } else {
          b = 1 - smoothstep((this.blinkPhase - 0.42) / 0.58);
        }
      }
      if (this.sleepBlend > 0.01) {
        // Close eyes completely to 1.0 when sleepy so ZERO lower eyelid slit or stray line shows!
        b = Math.max(b, this.sleepBlend);
      }
      return clamp(b, 0, 1);
    }

    _drawPart(ctx, key) {
      const img = this.images[key];
      const info = this.manifest.parts[key];
      if (!img || !info) return;
      ctx.drawImage(img, info.x, info.y, info.w, info.h);
    }

    _drawClothRibbon(ctx, key, slices, sway, jellyX, phaseOffset, waveAmp) {
      const img = this.images[key];
      const info = this.manifest.parts[key];
      if (!img || !info) return;

      const srcSliceH = img.naturalHeight / slices;
      const dstSliceH = info.h / slices;
      const pivotX = 445;

      for (let i = 0; i < slices; i++) {
        const sy = i * srcSliceH;
        const sh = Math.min(img.naturalHeight - sy, srcSliceH + 1.2);
        const y0 = info.y + i * dstSliceH;
        const dh = dstSliceH + (i < slices - 1 ? 1.5 : 0);
        const t = (i + 0.5) / slices; // 0 at waist -> 1 at flowing hem
        const curve = t * t;
        const breeze = Math.sin(this.time * 2.35 - t * 3.8 + phaseOffset) * (waveAmp * curve);
        const dx = sway * 19 * curve + breeze;
        const flareX = 1 + (jellyX * 0.055 + Math.abs(sway) * 0.018) * curve;

        ctx.save();
        ctx.translate(pivotX + dx, y0);
        ctx.scale(flareX, 1);
        ctx.drawImage(
          img,
          0, sy, img.naturalWidth, sh,
          info.x - pivotX, 0, info.w, dh
        );
        ctx.restore();
      }
    }

    _drawMaskedEye(ctx, isLeft, gazeX, gazeY, blinkAmt) {
      const buf = isLeft ? this.eyeBufL : this.eyeBufR;
      const ectx = isLeft ? this.eyeCtxL : this.eyeCtxR;
      const maskKey = isLeft ? 'maskL' : 'maskR';
      const irisKey = isLeft ? 'irisL' : 'irisR';
      const starKey = isLeft ? 'starL' : 'starR';
      const info = this.manifest.parts[maskKey];
      const w = buf.width;
      const h = buf.height;

      ectx.clearRect(0, 0, w, h);
      ectx.globalCompositeOperation = 'source-over';
      ectx.globalAlpha = 1;

      const cx = w * 0.5;
      const cy = h * 0.5;
      const offX = gazeX * (isLeft ? 13.5 : 14.0);
      const offY = gazeY * (isLeft ? 9.5 : 10.0);
      const squashY = 1 - blinkAmt * 0.55;

      ectx.save();
      ectx.translate(cx + offX, cy + offY + blinkAmt * 8);
      ectx.scale(1, squashY);
      ectx.translate(-cx, -cy);
      if (this.starBlend < 0.99) {
        ectx.globalAlpha = 1 - this.starBlend;
        ectx.drawImage(this.images[irisKey], 0, 0, w, h);
      }
      if (this.starBlend > 0.01) {
        ectx.globalAlpha = this.starBlend;
        ectx.drawImage(this.images[starKey], 0, 0, w, h);
      }
      ectx.restore();
      ectx.globalAlpha = 1;

      if (blinkAmt < 0.75) {
        const pulse = 0.55 + Math.sin(this.time * 3.8 + (isLeft ? 0 : 1.2)) * 0.35;
        ectx.save();
        ectx.fillStyle = 'rgba(255, 255, 255, ' + (0.35 * pulse * (1 - blinkAmt)).toFixed(3) + ')';
        ectx.beginPath();
        ectx.arc(cx + offX - (isLeft ? 14 : 16), cy + offY - 12, 5.2, 0, Math.PI * 2);
        ectx.fill();
        ectx.restore();
      }

      // Soft skin-toned eyelid curtain ONLY (NO synthetic brown line that causes under-eye line artifacts!)
      if (blinkAmt > 0.02) {
        const lidStart = isLeft ? 8 : 6;
        const lidEnd = isLeft ? 106 : 112;
        const lidY = lerp(lidStart, lidEnd, blinkAmt);
        const curveDip = lerp(-10, 12, blinkAmt);

        const grad = ectx.createLinearGradient(0, lidStart, 0, lidY + 8);
        grad.addColorStop(0, '#fae0d6');
        grad.addColorStop(0.85, '#fde8df');
        grad.addColorStop(1, '#fce2d8');
        ectx.fillStyle = grad;
        ectx.beginPath();
        ectx.moveTo(0, 0);
        ectx.lineTo(w, 0);
        ectx.lineTo(w, lidY);
        ectx.quadraticCurveTo(w * 0.5, lidY + curveDip, 0, lidY);
        ectx.closePath();
        ectx.fill();
      }

      ectx.globalCompositeOperation = 'destination-in';
      ectx.drawImage(this.images[maskKey], 0, 0, w, h);
      ectx.globalCompositeOperation = 'source-over';

      ctx.drawImage(buf, info.x, info.y, info.w, info.h);
    }

    _drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        const t = pt.age / pt.life;
        const alpha = t < 0.2 ? t / 0.2 : Math.pow(1 - (t - 0.2) / 0.8, 1.4);
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = clamp(alpha, 0, 1);

        if (pt.kind === 'heart') {
          const s = pt.size * (0.7 + 0.4 * Math.sin(t * Math.PI));
          ctx.fillStyle = '#ff86a8';
          ctx.beginPath();
          ctx.moveTo(0, s * 0.35);
          ctx.bezierCurveTo(-s * 0.7, -s * 0.2, -s * 0.55, -s * 0.9, 0, -s * 0.35);
          ctx.bezierCurveTo(s * 0.55, -s * 0.9, s * 0.7, -s * 0.2, 0, s * 0.35);
          ctx.fill();
        } else if (pt.kind === 'star') {
          const s = pt.size * (0.65 + 0.45 * Math.sin(t * Math.PI));
          ctx.fillStyle = '#ffd978';
          ctx.shadowColor = 'rgba(255, 206, 84, 0.7)';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const a1 = (k * Math.PI) / 2;
            const a2 = a1 + Math.PI / 4;
            const r1 = s * 0.75, r2 = s * 0.22;
            if (k === 0) ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
            else ctx.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
            ctx.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2);
          }
          ctx.closePath();
          ctx.fill();
        } else if (pt.kind === 'amber') {
          const r = pt.size * (1 - t * 0.45);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
          g.addColorStop(0, 'rgba(255, 244, 196, 1)');
          g.addColorStop(0.5, 'rgba(255, 186, 66, 0.85)');
          g.addColorStop(1, 'rgba(255, 148, 32, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.kind === 'zzz') {
          ctx.font = '700 ' + Math.round(pt.size) + 'px "Segoe UI", system-ui, sans-serif';
          ctx.fillStyle = '#a9bcff';
          ctx.strokeStyle = 'rgba(42, 46, 72, 0.7)';
          ctx.lineWidth = 4;
          ctx.strokeText('Z', 0, 0);
          ctx.fillText('Z', 0, 0);
        } else if (pt.kind === 'pout') {
          const s = pt.size;
          ctx.strokeStyle = '#ff8b94';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-s * 0.4, -s * 0.4); ctx.lineTo(s * 0.1, -s * 0.1);
          ctx.moveTo(s * 0.4, -s * 0.4); ctx.lineTo(-s * 0.1, -s * 0.1);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _coverNeutralMouth(ctx, alpha) {
      if (alpha <= 0.01) return;
      // Full opaque skin patch covering 100% of original smile (x=405..467, y=550..584) so ZERO smile corners leak!
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = '#fdeae3';
      ctx.beginPath();
      ctx.ellipse(435, 567, 36, 17, -0.06, 0, Math.PI * 2);
      ctx.fill();
      // Soft feather halo around patch edges for seamless cheek blend
      const sg = ctx.createRadialGradient(435, 567, 26, 435, 567, 46);
      sg.addColorStop(0, 'rgba(253, 234, 227, 0.95)');
      sg.addColorStop(0.6, 'rgba(253, 234, 227, 0.45)');
      sg.addColorStop(1, 'rgba(253, 234, 227, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(435, 567, 46, 25, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawArtLipSyncMouth(ctx, openAmt, alpha) {
      // 100% authentic cel-shaded artwork (mouthStar.webp) with gentle vertical squash/stretch — ZERO synthetic vector strokes!
      const info = this.manifest.parts.mouthStar;
      const img = this.images.mouthStar;
      if (!info || !img || openAmt <= 0.05 || alpha <= 0.01) return;
      const vis = smoothstep((openAmt - 0.05) / 0.28) * alpha;
      // Erase neutral smile corners completely before placing cel mouth
      this._coverNeutralMouth(ctx, vis);
      const mx = 434;
      const my = 576;
      const sx = lerp(0.90, 1.04, openAmt);
      const sy = lerp(0.42, 1.04, openAmt);
      ctx.save();
      ctx.globalAlpha = vis;
      ctx.translate(mx, my);
      ctx.scale(sx, sy);
      ctx.translate(-mx, -my);
      ctx.drawImage(img, info.x, info.y, info.w, info.h);
      ctx.restore();
    }

    render() {
      if (!this.ready) return;
      const ctx = this.ctx;
      const dpr = this._dpr;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      ctx.translate(this._renderPadX, this._renderPadY);
      ctx.scale(this._renderScale, this._renderScale);
      ctx.translate(this.opts.offsetX, this.opts.offsetY);

      // Mirror cleanly around vertical center when clinging to the LEFT screen edge
      const isLeftDock = this.dockMode === 'left';
      if (isLeftDock) {
        ctx.translate(890, 0);
        ctx.scale(-1, 1);
      }

      const breatheFreq = this.sleepBlend > 0.5 ? 1.15 : 1.95;
      const breath = Math.sin(this.time * breatheFreq) * (this.reducedMotion ? 0.15 : 1.0);

      const pelvisX = this.sp.pelvisX.x;
      const pelvisY = this.sp.pelvisY.x;
      const pelvisRot = this.sp.pelvisRot.x;
      const torsoRot = this.sp.torsoRot.x;
      const torsoTurn = this.sp.torsoScaleX.x;
      const headRot = this.sp.headRot.x;
      const headYaw = this.sp.headYaw.x;
      const headPitch = this.sp.headPitch.x;
      const eyeX = this.sp.eyeX.x;
      const eyeY = this.sp.eyeY.x;
      const skirtSway = this.sp.skirtSway.x;
      const skirtBackSway = this.sp.skirtBackSway.x;
      const legLRot = this.sp.legLRot.x;
      const legRRot = this.sp.legRRot.x;
      const armLRot = this.sp.armL.x;
      const armRRot = this.sp.armR.x;
      const ahogeRot = this.sp.ahogeRot.x;
      const ahogeBounce = this.sp.ahogeBounce.x;
      const curlLRot = this.sp.curlL.x;
      const curlRRot = this.sp.curlR.x;
      const mouthOpen = clamp(this.sp.mouthOpen.x, 0, 1);
      const flowerLag = this.sp.flowerLag.x;
      const amberRot = this.sp.amberRot.x;
      const jellyX = clamp(this.sp.jellyX.x, -0.35, 0.35);
      const jellyY = clamp(this.sp.jellyY.x, -0.35, 0.35);
      const hopY = this.sp.hopY.x;
      const peekLean = this.sp.peekLean.x;
      const peekSlide = clamp(this.sp.peekSlide.x, 0, 1.2);

      // Soft ground shadow (fades cleanly away when peeking on wall or lifted)
      const shadowFade = (1 - clamp(peekSlide * 1.4, 0, 1)) * (1 - clamp(-hopY / 65, 0, 1));
      if (shadowFade > 0.02) {
        ctx.save();
        const shadowRx = lerp(128, 174, shadowFade);
        const sg = ctx.createRadialGradient(445 + pelvisX * 0.4, 1118, 12, 445 + pelvisX * 0.4, 1118, shadowRx);
        sg.addColorStop(0, 'rgba(20, 24, 38, ' + (0.18 * shadowFade).toFixed(3) + ')');
        sg.addColorStop(1, 'rgba(20, 24, 38, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(445 + pelvisX * 0.4, 1118, shadowRx, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // === ROOT TRANSFORM (feet anchor + wall-clinging lean around upper-waist anchor so hair/head NEVER clip!) ===
      ctx.save();
      if (Math.abs(peekLean) > 0.001) {
        ctx.translate(580, 740);
        ctx.rotate(peekLean);
        ctx.translate(-580, -740);
      }

      // === PELVIS BONE (weight shift, knee-dip breathing, jelly squash & stretch) ===
      ctx.translate(445 + pelvisX, 860 + pelvisY + hopY);
      ctx.rotate(pelvisRot);
      ctx.scale(1 + jellyX * 0.055, 1 + jellyY * 0.055);
      ctx.translate(-445, -860);

      // 1. BACK SKIRT TRAIN (deepest layer, 12-slice trailing cloth wave)
      ctx.save();
      ctx.translate(445, 748);
      ctx.rotate(torsoRot * 0.35);
      ctx.translate(-445, -748);
      this._drawClothRibbon(ctx, 'skirtBack', 12, skirtBackSway, jellyX, 0.8, 3.8);
      ctx.restore();

      // 2. INDEPENDENT ARTICULATED LEGS (hip pivots matched to V3 leg cuts)
      ctx.save();
      ctx.translate(396, 865);
      ctx.rotate(legLRot);
      ctx.translate(-396, -865);
      this._drawPart(ctx, 'legL');
      ctx.restore();

      ctx.save();
      ctx.translate(494, 865);
      ctx.rotate(legRRot);
      ctx.translate(-494, -865);
      this._drawPart(ctx, 'legR');
      ctx.restore();

      // === 3. ARTICULATED TORSO BONE (waist pivot 445, 748 -> S-curve spine + chest breathing) ===
      const chestLiftY = breath * -4.2;
      const chestExpandX = 1 + breath * 0.012 - Math.abs(torsoTurn) * 0.014;

      ctx.save();
      ctx.translate(445, 748 + chestLiftY * 0.45);
      ctx.rotate(torsoRot);
      ctx.scale(chestExpandX, 1 + breath * 0.008);
      ctx.translate(-445, -748);

      // 3a. Bodice & seamless neck core
      this._drawPart(ctx, 'torso');

      // 3b. FRONT SKIRT (18-slice silky cloth mesh overlapping waist bow & thighs)
      ctx.save();
      ctx.translate(445, 748);
      ctx.rotate(-torsoRot * 0.48); // skirt lags torso slightly for natural cloth flow!
      ctx.translate(-445, -748);
      this._drawClothRibbon(ctx, 'skirtFront', 18, skirtSway, jellyX, 0, 3.0);
      ctx.restore();

      // 3c. INDEPENDENT ARMS (parented to V3 Torso shoulders, drawn cleanly in front of skirt!)
      ctx.save();
      ctx.translate(376, 662 + chestLiftY * 0.55);
      ctx.rotate(armLRot);
      ctx.translate(-376, -662);
      this._drawPart(ctx, 'armL');
      ctx.restore();

      ctx.save();
      ctx.translate(516, 662 + chestLiftY * 0.55);
      ctx.rotate(armRRot);
      ctx.translate(-516, -662);
      this._drawPart(ctx, 'armR');
      ctx.restore();

      // === 4. HEAD & NECK GROUP (STRICT child of Torso at neck socket 445, 628 -> ZERO neck detachment!) ===
      ctx.save();
      // Tiny <= 2.2px organic cushion ONLY; turning volume comes from torso lean + neck hinge + 2.5D eye/flower parallax!
      ctx.translate(445 + headYaw * 2.2, 628 + chestLiftY * 0.55 + headPitch * 2.0);
      ctx.rotate(headRot);
      ctx.scale(1 - Math.abs(headYaw) * 0.020, 1);
      ctx.translate(-445, -628);

      // 4a-0. Independent silky side hair curls (parented to head, swaying behind/beside cheeks!)
      if (this.images.hairCurlL) {
        ctx.save();
        ctx.translate(266 - headYaw * 2.5, 586 + headPitch * 1.5);
        ctx.rotate(curlLRot);
        ctx.translate(-266, -586);
        this._drawPart(ctx, 'hairCurlL');
        ctx.restore();
      }
      if (this.images.hairCurlR) {
        ctx.save();
        ctx.translate(568 - headYaw * 2.5, 582 + headPitch * 1.5);
        ctx.rotate(curlRRot);
        ctx.translate(-568, -582);
        this._drawPart(ctx, 'hairCurlR');
        ctx.restore();
      }

      // 4a. Head base
      this._drawPart(ctx, 'head');

      // 4a-1. Soft blushing cheeks when petted or shy/sulky!
      if (this.blush > 0.02) {
        ctx.save();
        ctx.globalAlpha = clamp(this.blush * 0.62, 0, 0.68);
        for (const [bx, by] of [[318, 566], [526, 548]]) {
          const bg = ctx.createRadialGradient(bx, by, 4, bx, by, 44);
          bg.addColorStop(0, 'rgba(255, 118, 146, 0.85)');
          bg.addColorStop(0.55, 'rgba(255, 142, 166, 0.42)');
          bg.addColorStop(1, 'rgba(255, 142, 166, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.ellipse(bx, by, 44, 24, -0.06, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4b. Sclera-masked tracking eyes + seamless cel-shaded blinking
      const fullFaceOverride = Math.max(this.happyBlend, this.poutBlend);
      if (fullFaceOverride < 0.99) {
        const blinkAmt = this.getBlinkAmount();
        const curtainAmt = clamp(blinkAmt * 1.65, 0, 1);
        const closedPatchAlpha = smoothstep((blinkAmt - 0.36) / 0.24) * (1 - fullFaceOverride);
        if (closedPatchAlpha < 0.99) {
          this._drawMaskedEye(ctx, true, eyeX, eyeY, curtainAmt);
          this._drawMaskedEye(ctx, false, eyeX, eyeY, curtainAmt);
        }
        if (closedPatchAlpha > 0.01 && this.blinkEyesCanvas) {
          const info = this.manifest.parts.faceHappy;
          ctx.save();
          ctx.globalAlpha = closedPatchAlpha;
          ctx.drawImage(this.blinkEyesCanvas, info.x, info.y, info.w, info.h);
          ctx.restore();
        }
      }

      // 4c. Authentic cel-art lip-sync talking mouth OR starry curious 'o' mouth (100% original artwork, ZERO vector mouth!)
      if (fullFaceOverride < 0.99) {
        const baseAlpha = 1 - fullFaceOverride;
        if (mouthOpen > 0.05) {
          this._drawArtLipSyncMouth(ctx, mouthOpen, baseAlpha);
        } else if (this.starBlend > 0.01) {
          const a = this.starBlend * baseAlpha;
          this._coverNeutralMouth(ctx, a);
          ctx.save();
          ctx.globalAlpha = a;
          this._drawPart(ctx, 'mouthStar');
          ctx.restore();
        }
      }

      // 4d. Happy smiling expression patch
      if (this.happyBlend > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.happyBlend;
        this._drawPart(ctx, 'faceHappy');
        ctx.restore();
      }

      // 4e. Pout / shy misty-eyed expression patch
      if (this.poutBlend > 0.01) {
        ctx.save();
        ctx.globalAlpha = this.poutBlend;
        this._drawPart(ctx, 'facePout');
        ctx.restore();
      }

      // 4f. Ahoge (crown cowlick with bouncy spring physics & rear Z parallax)
      ctx.save();
      ctx.translate(358 - headYaw * 3.0, 144 + headPitch * 1.8);
      ctx.rotate(ahogeRot);
      ctx.scale(1 - ahogeBounce * 0.03, 1 + ahogeBounce * 0.08);
      ctx.translate(-358, -144);
      this._drawPart(ctx, 'ahoge');
      ctx.restore();

      // 4g. Amber teardrop pendant (positive Z parallax + true gravity pendulum + warm glow)
      const zShiftX = headYaw * 6.0;
      const zShiftY = headPitch * 3.2;
      ctx.save();
      ctx.translate(663 + zShiftX, 376 + zShiftY);
      ctx.rotate(amberRot);
      ctx.translate(-663, -376);
      const glowBoost = this.darkTheme ? 1.45 : 0.82;
      const glowPulse = (0.28 + Math.sin(this.time * 2.8) * 0.14 + (this.starBlend * 0.22)) * glowBoost;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const ag = ctx.createRadialGradient(664, 412, 3, 664, 412, this.darkTheme ? 38 : 30);
      ag.addColorStop(0, 'rgba(255, 214, 110, ' + clamp(glowPulse, 0, 0.92).toFixed(3) + ')');
      ag.addColorStop(1, 'rgba(255, 170, 50, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(664, 412, this.darkTheme ? 38 : 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this._drawPart(ctx, 'amber');
      ctx.restore();

      // 4h. Crimson Rose & White Lily ornament (positive Z-depth ahead of hair curve)
      ctx.save();
      ctx.translate(610 + zShiftX, 275 + zShiftY);
      ctx.rotate(flowerLag);
      ctx.translate(-610, -275);
      this._drawPart(ctx, 'flower');
      ctx.restore();

      ctx.restore(); // end head group
      ctx.restore(); // end torso group
      ctx.restore(); // end pelvis & root group

      // 5. Particles
      this._drawParticles(ctx);

      ctx.restore();
    }

    getDiagnostics() {
      return {
        ready: this.ready,
        version: 'v4-live2d-complete',
        state: this.state,
        dockMode: this.dockMode,
        peekHover: this.peekHover,
        idleBeat: this.idleBeat,
        tempExpression: this.tempExpression,
        speaking: this.speaking || this.speakTimer > 0,
        blush: Number(this.blush.toFixed(2)),
        sulky: this.sulkyTimer > 0,
        fps: this.currentFps,
        blends: {
          happy: Number(this.happyBlend.toFixed(2)),
          pout: Number(this.poutBlend.toFixed(2)),
          star: Number(this.starBlend.toFixed(2)),
          sleep: Number(this.sleepBlend.toFixed(2))
        },
        blink: Number(this.getBlinkAmount().toFixed(2)),
        gaze: {
          x: Number(this.sp.eyeX.x.toFixed(2)),
          y: Number(this.sp.eyeY.x.toFixed(2))
        },
        bones: {
          pelvisX: Number(this.sp.pelvisX.x.toFixed(1)),
          torsoRot: Number(this.sp.torsoRot.x.toFixed(3)),
          headRot: Number(this.sp.headRot.x.toFixed(3)),
          peekLean: Number(this.sp.peekLean.x.toFixed(3)),
          legLRot: Number(this.sp.legLRot.x.toFixed(3)),
          armLRot: Number(this.sp.armL.x.toFixed(3))
        },
        amberRot: Number(this.sp.amberRot.x.toFixed(3)),
        ahogeRot: Number(this.sp.ahogeRot.x.toFixed(3)),
        particles: this.particles.length
      };
    }
  }

  return YuXiaowenLive2D;
}
export const YuXiaowenLive2D = createYuXiaowenLive2DClass();
if (typeof globalThis !== "undefined") globalThis.YuXiaowenLive2D = YuXiaowenLive2D;
export default YuXiaowenLive2D;
