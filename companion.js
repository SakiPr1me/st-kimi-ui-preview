/* 余小温 · 主控伴侣（V2.0.0 · 2.5D 伪 Live2D 活骨运行时）
 *
 * 设计与契约：
 *  - 只读/写根 settings.companion（由外壳传入 getSettings/saveSettings）；不碰预设、不碰聊天、不写文件。
 *  - 22 件赛璐璐透明 WebP 活骨仅 ~133 KB（较旧 3.14MB 帧图集缩小 ~24 倍），按需懒加载（关闭时 0 字节）。
 *  - 轻点（≤7px）调用 onActivate 开关余温总控台；拖动换位，拖近边缘或轻甩自动左右贴边扒墙并记忆位置。
 *  - root/stage/canvas 永远 pointer-events:none；唯一可点的是紧贴实体的 .ywc-hit，外围透明区 100% 原生穿透。
 *  - 支持酒馆事件演戏（setTavernState: generating/done/reroll/error/idle）、口型联动、垂发物理、贴边扒墙小手、30/60fps 自适应节能。
 */

export const COMPANION_VERSION = '2.0.5';

export const COMPANION_DEFAULTS = Object.freeze({
    enabled: true,
    animation: true,
    reduced: false,
    size: 64,
    frequency: 'low',
    speed: 1,
    snap: true,
    defaultDock: 'right',
    hover: true,
    position: null,
});

export const COMPANION_ASSETS = Object.freeze({
    rigModule: 'live2d-b/rig-manifest.js',
    rigManifest: 'live2d-b/rig-manifest.json',
    manifest: 'live2d-b/rig-manifest.json',
    atlas: 'live2d-b/rig-manifest.json',
});

const DEFAULT_ASSET_BASE = (() => {
    try {
        return new URL('./assets/', import.meta.url).href;
    } catch (e) {
        return './assets/';
    }
})();

const MODULE_BASE = (() => {
    try {
        return new URL('./', import.meta.url).href;
    } catch (e) {
        return './';
    }
})();

const FREQUENCY = Object.freeze({
    low: [24000, 36000],
    medium: [12000, 18000],
    high: [6000, 9000],
});

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);

export function normalizeCompanionSettings(input) {
    const src = input && typeof input === 'object' ? input : {};
    const out = { ...COMPANION_DEFAULTS };
    for (const key of Object.keys(COMPANION_DEFAULTS)) {
        if (src[key] !== undefined) out[key] = src[key];
    }
    out.enabled = !!out.enabled;
    out.animation = !!out.animation;
    out.reduced = !!out.reduced;
    out.snap = !!out.snap;
    out.hover = !!out.hover;
    out.size = clamp(Math.round(num(out.size, COMPANION_DEFAULTS.size)), 48, 220);
    out.speed = clamp(num(out.speed, COMPANION_DEFAULTS.speed), 0.5, 2);
    out.frequency = Object.prototype.hasOwnProperty.call(FREQUENCY, out.frequency) ? out.frequency : 'low';
    out.defaultDock = out.defaultDock === 'left' || out.defaultDock === 'right' || out.defaultDock === 'float'
        ? out.defaultDock : 'right';
    const p = out.position;
    if (p && typeof p === 'object' && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
        const posOut = {
            x: Math.round(Number(p.x)),
            y: Math.round(Number(p.y)),
            dock: p.dock === 'left' || p.dock === 'right' || p.dock === 'float' ? p.dock : null,
        };
        if (p.v === 2) posOut.v = 2;
        out.position = posOut;
    } else {
        out.position = null;
    }
    return out;
}

export function readCompanionSettings(settings) {
    return normalizeCompanionSettings(settings && typeof settings === 'object' ? settings.companion : undefined);
}

export function writeCompanionSettings(settings, companion) {
    if (!settings || typeof settings === 'object') {
        if (settings) settings.companion = normalizeCompanionSettings(companion);
    }
    return normalizeCompanionSettings(companion);
}

export function companionViewport(win) {
    const w = win || globalThis;
    const vv = w.visualViewport;
    return {
        left: num(vv && vv.offsetLeft, 0),
        top: num(vv && vv.offsetTop, 0),
        width: Math.max(0, num(vv && vv.width, num(w.innerWidth, 0))),
        height: Math.max(0, num(vv && vv.height, num(w.innerHeight, 0))),
    };
}

export function companionHeight(size) {
    // 1:1 matched to original companion (64 => 95px tall, 72 => 107px, 96 => 142px, 128 => 189px)
    return Math.round(num(size, COMPANION_DEFAULTS.size) * 1.48);
}

function boxDims(size) {
    const h = companionHeight(size);
    const w = Math.round(h * 1240 / 1340);
    return { w, h };
}

export function clampCompanionPosition(position, size, viewport) {
    const vp = viewport || companionViewport(globalThis);
    const { w, h } = boxDims(size);
    const x = clamp(num(position && position.x, vp.left + vp.width * 0.5), vp.left + w * 0.25, vp.left + Math.max(w * 0.25, vp.width - w * 0.25));
    const y = clamp(num(position && position.y, vp.top + vp.height * 0.5), vp.top + h * 0.32, vp.top + Math.max(h * 0.32, vp.height - h * 0.34));
    return { x: Math.round(x), y: Math.round(y) };
}

export function deriveCompanionDock(position, size, viewport, edgeThreshold) {
    if (!position) return null;
    if (position.dock === 'left' || position.dock === 'right' || position.dock === 'float') return position.dock;
    const vp = viewport || companionViewport(globalThis);
    const t = Math.max(20, num(edgeThreshold, 64));
    const x = num(position.x, vp.left + vp.width * 0.5);
    if (x <= vp.left + t) return 'left';
    if (x >= vp.left + vp.width - t) return 'right';
    return 'float';
}

export function snapCompanionDock(position, size, viewport, edgeThreshold) {
    const vp = viewport || companionViewport(globalThis);
    const p = clampCompanionPosition(position, size, vp);
    const t = Math.max(24, num(edgeThreshold, 72));
    let dock = 'float';
    if (p.x <= vp.left + t) dock = 'left';
    else if (p.x >= vp.left + vp.width - t) dock = 'right';
    return { x: p.x, y: p.y, dock };
}

export function computeCompanionStage(panelRect, size, viewport, preferredDock) {
    return clampCompanionPosition(null, size, viewport || companionViewport(globalThis));
}

function resolveAsset(base, file) {
    const b = String(base || DEFAULT_ASSET_BASE);
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(b) || b.startsWith('//')) {
        try { return new URL(file, b.endsWith('/') ? b : b + '/').href; } catch (e) { return b + file; }
    }
    return (b.endsWith('/') ? b : b + '/') + file;
}

function isElement(value) {
    return !!value && typeof value === 'object' && typeof value.appendChild === 'function';
}

function detectDarkTheme(doc, win) {
    try {
        const bg = win.getComputedStyle(doc.body).backgroundColor || '';
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (!m) return true;
        const lum = 0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3]);
        return lum < 135;
    } catch (_) {
        return true;
    }
}

let sharedEnginePromise = null;
let sharedManifestPromise = null;

function loadEngineOnce() {
    if (!sharedEnginePromise) {
        sharedEnginePromise = import('./yuxiaowen-live2d-engine.js?b=v' + encodeURIComponent(COMPANION_VERSION))
            .then((mod) => mod.YuXiaowenLive2D || mod.default || globalThis.YuXiaowenLive2D)
            .catch((err) => { sharedEnginePromise = null; throw err; });
    }
    return sharedEnginePromise;
}

function loadManifestOnce(moduleUrl, jsonUrl) {
    if (!sharedManifestPromise) {
        // Primary: ES module import (100% reliable on both ST HTTP and TT asset/tauri protocols); Fallback: JSON fetch
        sharedManifestPromise = import(moduleUrl)
            .then((mod) => mod.RIG_MANIFEST || mod.default)
            .catch(() => fetch(jsonUrl, { cache: 'force-cache' }).then((r) => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
            }))
            .catch((err) => { sharedManifestPromise = null; throw err; });
    }
    return sharedManifestPromise;
}

export function createCompanion(options = {}) {
    const doc = options.document || (typeof document !== 'undefined' ? document : null);
    const win = options.window || (typeof window !== 'undefined' ? window : globalThis);
    const getSettings = typeof options.getSettings === 'function' ? options.getSettings : () => ({});
    const saveSettings = typeof options.saveSettings === 'function' ? options.saveSettings : () => {};
    const onActivate = typeof options.onActivate === 'function' ? options.onActivate : () => {};
    const onStateChange = typeof options.onStateChange === 'function' ? options.onStateChange : () => {};
    const assetBase = options.assetBase || DEFAULT_ASSET_BASE;
    // Speech / bubble / talking mouth are silently gated off by default; keep full API ready for future activation!
    const speechEnabled = options.enableSpeech === true;

    const state = {
        started: false,
        disposed: false,
        settings: readCompanionSettings(safeGetSettings()),
        enabled: true,
        dock: 'right', // 'left' | 'right' | 'float'
        pos: null,     // { x, y } center in viewport coords
        home: null,
        hovering: false,
        dragging: false,
        panelOpen: false,
        panelRect: null,
        renderer: 'placeholder', // 'placeholder' | 'live2d'
        phase: 'static',
        osReduced: false,
        root: null,
        stage: null,
        canvas: null,
        hit: null,
        bubble: null,
        placeholder: null,
        guideLeft: null,
        guideRight: null,
        pet: null,
        loadingRig: false,
        settingsPanel: null,
        listeners: [],
        bubbleTimer: 0,
        idleSleepTimer: 0, resizeFrame: 0,
        lastUserInteraction: Date.now(),
        api: null,
    };

    function safeGetSettings() {
        try { return getSettings(); } catch (_) { return {}; }
    }

    function vp() {
        return companionViewport(win);
    }

    function make(tag, className, text) {
        const el = doc.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    function listen(target, type, fn, opts) {
        if (!target || typeof target.addEventListener !== 'function') return;
        target.addEventListener(type, fn, opts);
        state.listeners.push(() => {
            try { target.removeEventListener(type, fn, opts); } catch (_) {}
        });
    }

    function ensureStyle() {
        if (!doc || !doc.head) return;
        const href = resolveAsset(MODULE_BASE, 'companion.css?b=v' + encodeURIComponent(COMPANION_VERSION));
        // Reuse legacy #ywc-style / [data-ywc-style] tag to guarantee zero duplicate CSS injection
        const existing = (doc.getElementById && doc.getElementById('ywc-style'))
            || (doc.querySelector && doc.querySelector('link[data-ywc-style]'));
        if (existing) {
            if (existing.getAttribute('href') !== href) existing.setAttribute('href', href);
            return;
        }
        const link = doc.createElement('link');
        link.id = 'ywc-style';
        link.setAttribute('data-ywc-style', '1');
        link.rel = 'stylesheet';
        link.href = href;
        doc.head.appendChild(link);
    }

    function notify(reason) {
        try { onStateChange(snapshot(), reason); } catch (_) {}
    }

    function hideBubble() {
        clearTimeout(state.bubbleTimer);
        state.bubbleTimer = 0;
        if (!state.bubble) return;
        state.bubble.classList.remove('is-show', 'is-interactive');
        state.bubble.textContent = '';
    }

    function showBubble(text, ms) {
        // Speech/bubble intentionally silent by default (interface retained for future activation)
        if (!speechEnabled || !state.bubble || !text || !state.enabled) return;
        state.bubble.classList.remove('is-interactive');
        state.bubble.textContent = String(text);
        state.bubble.classList.add('is-show');
        clearTimeout(state.bubbleTimer);
        state.bubbleTimer = setTimeout(() => {
            if (state.bubble) state.bubble.classList.remove('is-show');
        }, ms || 2600);
    }

    function isVisible() {
        return !!(state.started && !state.disposed && state.enabled && state.root && !state.root.hidden && state.root.isConnected);
    }

    function showActionBubble(opts = {}) {
        if (!isVisible() || !state.bubble) return false;
        const text = String(opts.text || '').trim();
        if (!text) return false;
        const actions = Array.isArray(opts.actions) ? opts.actions : [];
        const duration = Number.isFinite(opts.duration) ? opts.duration : 18000;
        clearTimeout(state.bubbleTimer);
        state.bubble.textContent = '';
        state.bubble.classList.add('is-interactive');
        const msgEl = make('span', 'ywc-bubble-text', text);
        state.bubble.appendChild(msgEl);
        if (actions.length) {
            const row = make('div', 'ywc-bubble-actions');
            for (const act of actions) {
                if (!act || !act.label) continue;
                const btn = make('button', 'ywc-bubble-btn' + (act.primary ? ' is-primary' : ''), String(act.label));
                btn.type = 'button';
                btn.addEventListener('pointerdown', (e) => e.stopPropagation());
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    if (act.keepOpen !== true) hideBubble();
                    try { act.onClick?.(); } catch (_) {}
                });
                row.appendChild(btn);
            }
            state.bubble.appendChild(row);
        }
        state.bubble.classList.add('is-show');
        if (duration > 0) {
            state.bubbleTimer = setTimeout(() => { hideBubble(); }, duration);
        }
        return true;
    }

    function dockFromSaved() {
        const s = state.settings;
        if (s.position && (s.position.dock === 'left' || s.position.dock === 'right' || s.position.dock === 'float')) {
            return s.position.dock;
        }
        return s.defaultDock || 'right';
    }

    function defaultHome() {
        const v = vp();
        const s = state.settings;
        let savedX = Math.round(v.left + v.width * 0.5);
        let savedY = Math.round(v.top + v.height * 0.56);
        if (s.position && Number.isFinite(s.position.x) && Number.isFinite(s.position.y)) {
            if (s.position.v === 2) {
                savedX = s.position.x;
                savedY = s.position.y;
            } else {
                // Smoothly migrate legacy v1 top-left coordinates -> v2 center coordinates
                const legacyW = s.size;
                const legacyH = Math.round(s.size * 336 / 228);
                savedX = Math.round(s.position.x + legacyW * 0.5);
                savedY = Math.round(s.position.y + legacyH * 0.5);
            }
        }
        return clampCompanionPosition({ x: savedX, y: savedY }, s.size, v);
    }

    function computeVisualXY(pos, dock, hovering) {
        const v = vp();
        const { w, h } = boxDims(state.settings.size);
        const minY = v.top + Math.round(h * 0.34);
        const maxY = v.top + Math.max(minY, v.height - Math.round(h * 0.34));
        const y = clamp(pos ? pos.y : Math.round(v.top + v.height * 0.56), minY, maxY);
        let x;
        if (dock === 'right') {
            x = v.left + v.width + w * (hovering && state.settings.hover !== false ? -0.03 : 0.05);
        } else if (dock === 'left') {
            x = v.left - w * (hovering && state.settings.hover !== false ? -0.03 : 0.05);
        } else {
            x = clamp(pos ? pos.x : Math.round(v.left + v.width * 0.5), v.left + w * 0.28, v.left + Math.max(w * 0.28, v.width - w * 0.28));
        }
        return { x: Math.round(x), y: Math.round(y), w, h };
    }

    function syncHitZone() {
        if (!state.hit) return;
        const { w, h } = boxDims(state.settings.size);
        const dock = state.dock;
        // Keep docked tap zone safely inside mobile screen edge (away from OS back-swipe gesture zone)
        // while still tight around her peeking head/upper body so surrounding pixels pass natively to tavern!
        const hitW = (ratio) => Math.max(44, Math.round(w * ratio));
        const hitH = (ratio) => Math.max(52, Math.round(h * ratio));
        if (dock === 'right') {
            const hw = hitW(0.52);
            const hh = hitH(0.58);
            const left = -Math.round(w * 0.06);
            const top = Math.round(h * 0.16);
            state.hit.style.left = left + 'px';
            state.hit.style.top = top + 'px';
            state.hit.style.width = hw + 'px';
            state.hit.style.height = hh + 'px';
        } else if (dock === 'left') {
            const hw = hitW(0.52);
            const hh = hitH(0.58);
            const left = Math.round(w - hw + w * 0.06);
            const top = Math.round(h * 0.16);
            state.hit.style.left = left + 'px';
            state.hit.style.top = top + 'px';
            state.hit.style.width = hw + 'px';
            state.hit.style.height = hh + 'px';
        } else {
            const hw = hitW(0.50);
            const hh = hitH(0.78);
            state.hit.style.left = Math.round((w - hw) * 0.5) + 'px';
            state.hit.style.top = Math.round(h * 0.11) + 'px';
            state.hit.style.width = hw + 'px';
            state.hit.style.height = hh + 'px';
        }
    }

    function applySizeAndPosition(animate) {
        if (!state.root) return;
        const { x, y, w, h } = computeVisualXY(state.pos || defaultHome(), state.dock, state.hovering);
        state.root.style.setProperty('--ywc-w', w + 'px');
        state.root.style.setProperty('--ywc-h', h + 'px');
        state.root.setAttribute('data-moving', animate ? 'true' : 'false');
        state.root.style.left = x + 'px';
        state.root.style.top = y + 'px';
        syncHitZone();
        if (state.pet) {
            const v = vp();
            state.pet.setWallEdgeClientX(state.dock === 'right' ? v.left + v.width : state.dock === 'left' ? v.left : null);
            state.pet.resize();
        }
    }

    function setRootAttrs() {
        if (!state.root) return;
        state.root.hidden = !state.enabled;
        state.root.setAttribute('data-dock', state.dock);
        state.root.setAttribute('data-renderer', state.renderer);
        state.root.setAttribute('data-dragging', state.dragging ? 'true' : 'false');
        state.root.setAttribute('data-panel-open', state.panelOpen ? 'true' : 'false');
        state.root.setAttribute('data-hover', state.hovering ? 'true' : 'false');
        state.root.setAttribute('data-phase', state.phase);
    }

    function syncPetConfig() {
        if (!state.pet) return;
        const s = state.settings;
        state.pet.reducedMotion = !!s.reduced || state.osReduced;
        state.pet.setSpeed(s.speed);
        state.pet.setAnimationEnabled(s.animation !== false);
        state.pet.setDarkTheme(detectDarkTheme(doc, win));
        const engineDock = state.dock === 'left' || state.dock === 'right' ? state.dock : 'none';
        state.pet.setDockMode(engineDock, true);
        state.pet.setPeekHover(state.hovering && s.hover !== false && engineDock !== 'none');
        if (state.enabled && !doc.hidden) {
            state.pet.start();
            state.phase = 'rest';
        } else {
            state.pet.stop();
            state.phase = state.enabled ? 'paused' : 'disabled';
        }
    }

    async function ensureLive2DRig() {
        if (state.pet || state.loadingRig || !state.enabled || !state.canvas || state.disposed) return;
        state.loadingRig = true;
        try {
            const moduleUrl = resolveAsset(assetBase, COMPANION_ASSETS.rigModule) + '?b=v' + encodeURIComponent(COMPANION_VERSION);
            const jsonUrl = resolveAsset(assetBase, COMPANION_ASSETS.rigManifest);
            const [EngineClass, manifest] = await Promise.all([
                loadEngineOnce(),
                loadManifestOnce(moduleUrl, jsonUrl),
            ]);
            if (state.disposed || !state.canvas || !EngineClass || !manifest) return;
            const pet = new EngineClass(state.canvas, manifest, {
                allowSpeech: speechEnabled,
                onSpeech: speechEnabled ? (txt) => showBubble(txt, 2600) : null,
            });
            await pet.load();
            if (state.disposed) { pet.destroy(); return; }
            state.pet = pet;
            state.renderer = 'live2d';
            setRootAttrs();
            syncPetConfig();
            applySizeAndPosition(false);
            notify('rig-ready');
        } catch (err) {
            state.renderer = 'placeholder';
            setRootAttrs();
            try { console.warn('[余温工具箱] 伴侣 Live2D 加载降级:', err); } catch (_) {}
        } finally {
            state.loadingRig = false;
        }
    }

    function writeSettings(next) {
        const normalized = normalizeCompanionSettings(next);
        const root = safeGetSettings();
        if (root && typeof root === 'object') {
            root.companion = normalized;
        }
        try { saveSettings(); } catch (_) {}
        return normalized;
    }

    function persistPosition() {
        const next = {
            ...state.settings,
            position: state.pos ? { x: Math.round(state.pos.x), y: Math.round(state.pos.y), dock: state.dock, v: 2 } : null,
        };
        state.settings = writeSettings(next);
        state.home = state.pos ? { ...state.pos } : null;
    }

    function wakeFromSleep() {
        state.lastUserInteraction = Date.now();
        if (state.pet && state.pet.state === 'sleepy') {
            state.pet.setState('idle', true);
            state.pet.sp.ahogeRot.impulse(4.2);
            state.pet.sp.headRot.impulse(-0.45);
        }
    }

    function syncInteractionBindings() {
        if (!state.started || state.disposed) return;
        if (state.enabled) {
            if (!state.listeners.length) bindInteractions();
            return;
        }
        if (state.resizeFrame) win.cancelAnimationFrame(state.resizeFrame);
        state.resizeFrame = 0;
        clearInterval(state.idleSleepTimer);
        state.idleSleepTimer=0;
        for(const off of state.listeners.splice(0))off();
        state.dragging=false;
    }
    function bindInteractions() {
        const SNAP_EDGE_PX = 72;
        const FLING_VX = 460;
        let ptrDown = false;
        let ptrId = null;
        let downX = 0, downY = 0;
        let startX = 0, startY = 0;
        let lastMoveX = 0, lastMoveY = 0, lastMoveT = 0;
        let dragVx = 0;
        let moved = false;

        // Global subtle gaze tracking (passive, zero layout thrash)
        listen(win, 'pointermove', (e) => {
            if (!state.enabled || !state.pet) return;
            state.lastUserInteraction = Date.now();
            if (state.pet.state === 'sleepy') wakeFromSleep();
            state.pet.setGazeFromClient(e.clientX, e.clientY);
        }, { passive: true });

        listen(win, 'pointerleave', () => {
            if (state.pet) state.pet.clearGaze();
        });

        listen(state.hit, 'pointerenter', (e) => {
            if (e && e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
            if (state.dragging) return;
            state.hovering = true;
            wakeFromSleep();
            if (state.pet && state.settings.hover !== false && state.dock !== 'float') {
                state.pet.setPeekHover(true);
            }
            setRootAttrs();
            applySizeAndPosition(true);
        });

        listen(state.hit, 'pointerleave', (e) => {
            if (e && e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
            state.hovering = false;
            if (state.pet) state.pet.setPeekHover(false);
            setRootAttrs();
            applySizeAndPosition(true);
        });

        listen(state.hit, 'pointerdown', (e) => {
            if (e.button !== 0 && e.pointerType === 'mouse') return;
            ptrDown = true;
            ptrId = e.pointerId;
            moved = false;
            dragVx = 0;
            downX = lastMoveX = e.clientX;
            downY = lastMoveY = e.clientY;
            lastMoveT = performance.now();
            const cur = computeVisualXY(state.pos || defaultHome(), state.dock, state.hovering);
            startX = cur.x;
            startY = cur.y;
            wakeFromSleep();
            try { state.hit.setPointerCapture(e.pointerId); } catch (_) {}
        });

        listen(win, 'pointermove', (e) => {
            if (!ptrDown || e.pointerId !== ptrId) return;
            const dx = e.clientX - downX;
            const dy = e.clientY - downY;
            if (!moved && Math.hypot(dx, dy) > 7) {
                moved = true;
                state.dragging = true;
                state.hovering = false;
                state.dock = 'float';
                setRootAttrs();
                if (state.pet) state.pet.setDragging(true, 0, 0);
            }
            if (moved) {
                const now = performance.now();
                const dt = Math.max(0.008, (now - lastMoveT) / 1000);
                const vx = (e.clientX - lastMoveX) / dt;
                const vy = (e.clientY - lastMoveY) / dt;
                dragVx = dragVx * 0.45 + vx * 0.55;
                const v = vp();
                const nx = clamp(startX + dx, v.left - 12, v.left + v.width + 12);
                const ny = clamp(startY + dy, v.top + 36, v.top + v.height - 36);
                state.pos = { x: Math.round(nx), y: Math.round(ny) };
                state.root.style.left = state.pos.x + 'px';
                state.root.style.top = state.pos.y + 'px';
                if (state.pet) state.pet.setDragging(true, vx, vy);
                if (state.settings.snap !== false) {
                    if (state.guideLeft) state.guideLeft.classList.toggle('is-active', e.clientX <= v.left + SNAP_EDGE_PX || dragVx < -FLING_VX);
                    if (state.guideRight) state.guideRight.classList.toggle('is-active', e.clientX >= v.left + v.width - SNAP_EDGE_PX || dragVx > FLING_VX);
                }
                lastMoveX = e.clientX;
                lastMoveY = e.clientY;
                lastMoveT = now;
            }
        });

        const finishPointer = (e) => {
            if (!ptrDown || e.pointerId !== ptrId) return;
            ptrDown = false;
            try { state.hit.releasePointerCapture(e.pointerId); } catch (_) {}
            if (state.guideLeft) state.guideLeft.classList.remove('is-active');
            if (state.guideRight) state.guideRight.classList.remove('is-active');

            if (moved) {
                moved = false;
                state.dragging = false;
                const v = vp();
                let nextDock = 'float';
                if (state.settings.snap !== false) {
                    if (e.clientX <= v.left + SNAP_EDGE_PX || dragVx < -FLING_VX) nextDock = 'left';
                    else if (e.clientX >= v.left + v.width - SNAP_EDGE_PX || dragVx > FLING_VX) nextDock = 'right';
                }
                state.dock = nextDock;
                if (state.pet) {
                    state.pet.setDragging(false, 0, 0);
                    state.pet.setDockMode(nextDock === 'float' ? 'none' : nextDock, true);
                }
                setRootAttrs();
                applySizeAndPosition(true);
                persistPosition();
                notify('drag-end');
            } else {
                // Click (<= 7px): toggle Yuwen Control Center immediately + cute happy blink!
                if (state.pet) {
                    state.pet.tempExpression = 'happy';
                    state.pet.tempTimer = 1.1;
                    state.pet.sp.ahogeRot.impulse(4.8);
                    state.pet.spawnParticles('heart', 3);
                }
                try { onActivate(); } catch (_) {}
                notify('activate');
            }
            dragVx = 0;
        };

        listen(win, 'pointerup', finishPointer);
        listen(win, 'pointercancel', finishPointer);

        listen(state.hit, 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                try { onActivate(); } catch (_) {}
            }
        });

        const fitViewport = () => {
            if (!state.enabled || state.disposed || state.resizeFrame) return;
            if (!win.requestAnimationFrame) return applySizeAndPosition(false);
            state.resizeFrame = win.requestAnimationFrame(() => {
                state.resizeFrame = 0;
                if (state.enabled && !state.disposed) applySizeAndPosition(false);
            });
        };
        listen(win, 'resize', fitViewport);
        if (win.visualViewport) listen(win.visualViewport, 'resize', fitViewport);

        // Gentle idle auto-sleep after 3 minutes of inactivity
        state.idleSleepTimer = setInterval(() => {
            if (!state.enabled || !state.pet || doc.hidden || state.dragging) return;
            if (state.pet.state === 'idle' && !state.pet.speaking && (Date.now() - state.lastUserInteraction > 180000)) {
                state.pet.setState('sleepy', true);
            }
        }, 15000);
    }

    function start() {
        if (state.started || state.disposed || !doc || !doc.body) return state.api;
        ensureStyle();
        state.settings = readCompanionSettings(safeGetSettings());
        state.enabled = safeGetSettings()?.enabled !== false && !!state.settings.enabled;
        state.dock = dockFromSaved();
        state.pos = defaultHome();
        state.home = { ...state.pos };
        state.osReduced = !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);

        const root = make('div', 'ywc');
        root.id = 'ywc-companion-root';
        const stage = make('div', 'ywc-stage');
        const canvas = make('canvas', 'ywc-canvas');
        const bubble = make('div', 'ywc-bubble');
        bubble.setAttribute('role', 'status');
        bubble.setAttribute('aria-live', 'polite');
        const placeholder = make('div', 'ywc-placeholder');
        placeholder.appendChild(make('span', 'ywc-ember'));
        const hit = make('div', 'ywc-hit');
        hit.setAttribute('role', 'button');
        hit.setAttribute('tabindex', '0');
        hit.setAttribute('aria-label', '余小温：点一下开关余温总控台，拖动可换位置或贴边扒墙');

        const guideLeft = make('div', 'ywc-edge-guide');
        guideLeft.setAttribute('data-side', 'left');
        const guideRight = make('div', 'ywc-edge-guide');
        guideRight.setAttribute('data-side', 'right');

        stage.appendChild(canvas);
        stage.appendChild(placeholder);
        root.appendChild(stage);
        root.appendChild(bubble);
        root.appendChild(hit);
        doc.body.appendChild(guideLeft);
        doc.body.appendChild(guideRight);
        doc.body.appendChild(root);

        state.root = root;
        state.stage = stage;
        state.canvas = canvas;
        state.hit = hit;
        state.bubble = bubble;
        state.placeholder = placeholder;
        state.guideLeft = guideLeft;
        state.guideRight = guideRight;
        state.started = true;

        syncInteractionBindings();
        setRootAttrs();
        applySizeAndPosition(false);

        if (state.enabled) {
            void ensureLive2DRig();
        } else {
            state.phase = 'disabled';
            setRootAttrs();
        }
        notify('start');
        return state.api;
    }

    function setPanelOpen(open, panelRect) {
        state.panelOpen = !!open;
        state.panelRect = panelRect && typeof panelRect === 'object' ? panelRect : null;
        setRootAttrs();
        notify('panel');
        return state.api;
    }

    function setTavernState(kind, customText) {
        if (!state.enabled || !state.pet) return state.api;
        wakeFromSleep();
        state.pet.setTavernEvent(kind, customText);
        return state.api;
    }

    function applySettingsChange(prev, next) {
        const before = normalizeCompanionSettings(prev);
        const after = normalizeCompanionSettings(next);
        state.settings = after;
        state.enabled = safeGetSettings()?.enabled !== false && after.enabled;
        syncInteractionBindings();
        if (before.defaultDock !== after.defaultDock && !after.position) {
            state.dock = after.defaultDock;
        }
        if (!state.enabled) {
            if (state.pet) state.pet.stop();
            state.phase = 'disabled';
            setRootAttrs();
            notify('settings');
            return;
        }
        setRootAttrs();
        applySizeAndPosition(false);
        if (!state.pet) {
            void ensureLive2DRig();
        } else {
            syncPetConfig();
        }
        notify('settings');
    }

    function refresh() {
        if (state.disposed) return state.api;
        const next = readCompanionSettings(safeGetSettings());
        if (state.enabled !== (safeGetSettings()?.enabled !== false && !!next.enabled) || JSON.stringify(state.settings) !== JSON.stringify(next)) {
            applySettingsChange(state.settings, next);
        } else if (state.pet) {
            state.pet.setDarkTheme(detectDarkTheme(doc, win));
        }
        if (state.settingsPanel) state.settingsPanel.sync();
        return state.api;
    }

    function resetPosition() {
        const next = normalizeCompanionSettings({ ...state.settings, position: null });
        state.settings = writeSettings(next);
        state.dock = next.defaultDock;
        state.pos = defaultHome();
        state.home = { ...state.pos };
        setRootAttrs();
        syncPetConfig();
        applySizeAndPosition(true);
        if (state.settingsPanel) state.settingsPanel.sync();
        notify('reset');
    }

    function makeSettingsPanel(container) {
        if (!doc || !isElement(container)) return null;
        container.replaceChildren();
        const local = [];
        const localListen = (target, type, fn, opts) => {
            if (!target || typeof target.addEventListener !== 'function') return;
            target.addEventListener(type, fn, opts);
            local.push(() => { try { target.removeEventListener(type, fn, opts); } catch (_) {} });
        };

        const section = make('section', 'ywc-settings');
        section.setAttribute('data-ywc-settings', '1');
        const head = make('div', 'ywc-settings-head');
        head.appendChild(make('strong', 'ywc-settings-title', '余小温'));
        head.appendChild(make('span', 'ywc-settings-sub', '2.5D 活骨伴侣 v2'));
        section.appendChild(head);

        const grid = make('div', 'ywc-settings-grid');
        const controls = {};
        const addRow = (labelText, control, key) => {
            const row = make('label', 'ywc-settings-row');
            row.appendChild(make('span', 'ywc-settings-label', labelText));
            control.dataset.ywcKey = key;
            row.appendChild(control);
            grid.appendChild(row);
            controls[key] = control;
            return row;
        };
        const checkbox = (key, label) => {
            const input = make('input', 'ywc-settings-check');
            input.type = 'checkbox';
            addRow(label, input, key);
            return input;
        };
        const select = (key, label, values) => {
            const el = doc.createElement('select');
            el.className = 'ywc-settings-select';
            for (const [value, text] of values) {
                const option = doc.createElement('option');
                option.value = value;
                option.textContent = text;
                el.appendChild(option);
            }
            addRow(label, el, key);
            return el;
        };

        checkbox('enabled', '开启悬浮小人');
        checkbox('animation', '活骨动画');
        checkbox('reduced', '减少动态');
        checkbox('hover', '悬停探头打招呼');
        select('size', '尺寸', [['64', '微小 64'], ['72', '小 72'], ['96', '中 96'], ['128', '大 128'], ['160', '超大 160']]);
        const speed = make('input', 'ywc-settings-range');
        speed.type = 'range';
        speed.min = '0.5';
        speed.max = '2';
        speed.step = '0.1';
        addRow('动作速度', speed, 'speed');
        checkbox('snap', '拖边/轻甩吸附扒墙');
        select('defaultDock', '默认位置', [['right', '右侧扒墙'], ['left', '左侧扒墙'], ['float', '内屏站立']]);
        section.appendChild(grid);

        const foot = make('div', 'ywc-settings-foot');
        const reset = make('button', 'ywc-settings-reset', '恢复默认位置');
        reset.type = 'button';
        reset.dataset.ywcAction = 'reset';
        foot.appendChild(reset);
        foot.appendChild(make('span', 'ywc-settings-hint', '点一下开关总控台；拖动可换位，甩到边缘自动扒墙'));
        section.appendChild(foot);
        container.appendChild(section);

        const sync = () => {
            const s = state.settings;
            controls.enabled.checked = !!s.enabled;
            controls.animation.checked = !!s.animation;
            controls.reduced.checked = !!s.reduced;
            controls.hover.checked = !!s.hover;
            controls.size.value = String(s.size);
            if (![...controls.size.options].some((o) => o.value === controls.size.value)) {
                const opt = doc.createElement('option');
                opt.value = String(s.size);
                opt.textContent = String(s.size);
                controls.size.appendChild(opt);
                controls.size.value = String(s.size);
            }
            controls.speed.value = String(s.speed);
            controls.snap.checked = !!s.snap;
            controls.defaultDock.value = s.defaultDock;
        };

        const commit = () => {
            const prev = state.settings;
            const next = writeSettings({
                ...state.settings,
                enabled: !!controls.enabled.checked,
                animation: !!controls.animation.checked,
                reduced: !!controls.reduced.checked,
                hover: !!controls.hover.checked,
                size: Number(controls.size.value),
                speed: Number(controls.speed.value),
                snap: !!controls.snap.checked,
                defaultDock: controls.defaultDock.value,
            });
            applySettingsChange(prev, next);
            sync();
        };

        localListen(section, 'change', (e) => {
            if (e && e.target && e.target.dataset && e.target.dataset.ywcAction === 'reset') return;
            commit();
        });
        localListen(section, 'click', (e) => {
            if (e && e.target && e.target.dataset && e.target.dataset.ywcAction === 'reset') {
                e.preventDefault();
                resetPosition();
                sync();
            }
        });

        state.settingsPanel = {
            section,
            controls,
            sync,
            destroy: () => {
                for (const off of local.splice(0)) { try { off(); } catch (_) {} }
                try { section.remove(); } catch (_) {}
            },
        };
        sync();
        return state.settingsPanel;
    }

    function mountSettings(container) {
        if (state.disposed) return null;
        let target = container;
        if (typeof target === 'string') target = doc ? doc.querySelector(target) : null;
        if (!isElement(target)) return null;
        if (state.settingsPanel) {
            try { state.settingsPanel.destroy(); } catch (_) {}
            state.settingsPanel = null;
        }
        const panel = makeSettingsPanel(target);
        if (!panel) return null;
        const cleanup = () => {
            if (state.settingsPanel === panel) {
                try { panel.destroy(); } catch (_) {}
                state.settingsPanel = null;
            }
        };
        cleanup.cleanup = cleanup;
        cleanup.destroy = cleanup;
        return cleanup;
    }

    function snapshot() {
        const hitRect = state.hit ? state.hit.getBoundingClientRect() : null;
        return {
            version: COMPANION_VERSION,
            started: state.started,
            disposed: state.disposed,
            enabled: state.enabled,
            phase: state.phase,
            dock: state.dock,
            edge: state.dock === 'left' || state.dock === 'right' ? state.dock : null,
            mode: state.dock,
            panelOpen: state.panelOpen,
            hovering: state.hovering,
            dragging: state.dragging,
            position: state.pos ? { x: state.pos.x, y: state.pos.y } : null,
            home: state.home ? { x: state.home.x, y: state.home.y } : null,
            size: state.settings.size,
            height: companionHeight(state.settings.size),
            renderer: state.renderer,
            hit: hitRect ? { x: Math.round(hitRect.left), y: Math.round(hitRect.top), width: Math.round(hitRect.width), height: Math.round(hitRect.height) } : null,
            live2d: state.pet ? state.pet.getDiagnostics() : null,
        };
    }

    function dispose() {
        if (state.disposed) return;
        state.disposed = true;
        clearTimeout(state.bubbleTimer);
        if (state.resizeFrame) win.cancelAnimationFrame(state.resizeFrame);
        state.resizeFrame = 0;
        clearInterval(state.idleSleepTimer);
        if (state.pet) { try { state.pet.destroy(); } catch (_) {} state.pet = null; }
        for (const off of state.listeners.splice(0)) { try { off(); } catch (_) {} }
        if (state.settingsPanel) { try { state.settingsPanel.destroy(); } catch (_) {} state.settingsPanel = null; }
        for (const el of [state.root, state.guideLeft, state.guideRight]) {
            if (el) { try { el.remove(); } catch (_) {} }
        }
        state.root = state.stage = state.canvas = state.hit = state.bubble = state.placeholder = state.guideLeft = state.guideRight = null;
        state.started = false;
        state.phase = 'disposed';
        notify('dispose');
    }

    state.api = {
        start,
        setPanelOpen,
        setTavernState,
        refresh,
        mountSettings,
        resetPosition,
        dispose,
        isVisible,
        showActionBubble,
        hideBubble,
        status: snapshot,
        defaults: COMPANION_DEFAULTS,
    };
    return state.api;
}

export default createCompanion;
