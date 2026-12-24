import { emojiPrefix, CHARACTER_ID, STORE_PROMPT_ALIASES, OFFICIAL_NAME_VARIANTS, OFFICIAL_BODY_IDS, ALL_KNOWN_IDS, PROMPT_NAMES } from './preset-control-defs.js?b=v1.4.59';
const KNOWN_ID_SET = new Set(ALL_KNOWN_IDS);
const reservedAliasIds = new Map(STORE_PROMPT_ALIASES.map(alias => [alias.actual, alias.canonical]));
function comparablePromptName(name) {
  const trimmed = name.trim();
  return trimmed.slice(emojiPrefix(trimmed).length).replace(/\s+/gu, '');
}
const canonicalByExactName = new Map();
const canonicalByPlainName = new Map();
function indexPromptName(index, key, id) {
  if (key && (!index.has(key) || index.get(key) !== id)) index.set(key, index.has(key) ? null : id);
}
for (const id of ALL_KNOWN_IDS) {
  const names = [PROMPT_NAMES[id], OFFICIAL_NAME_VARIANTS[id]].map(name => name?.trim());
  for (const name of new Set(names)) {
    if (!name) continue;
    indexPromptName(canonicalByExactName, name, id);
    indexPromptName(canonicalByPlainName, comparablePromptName(name), id);
  }
}
const NON_TOGGLE_ID_SET = new Set(['main','nsfw','jailbreak','chatHistory','worldInfoBefore','worldInfoAfter','personaDescription','charDescription','charPersonality','scenario','dialogueExamples','enhanceDefinitions']);
function safeCall(fn, fallback) {
  try {
    if (typeof fn !== 'function') return fallback;
    const value = fn();
    return value === undefined ? fallback : value;
  } catch (e) {
    return fallback;
  }
}

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function hasOwn(obj, key) {
  return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
}
function text(value) {
  return String(value == null ? '' : value);
}
function findScenario(oai) {
  try {
    const po = oai && Array.isArray(oai.prompt_order) ? oai.prompt_order : null;
    if (!po) return null;
    return po.find(group => group && String(group.character_id) === String(CHARACTER_ID)) || null;
  } catch (e) {
    return null;
  }
}

function scenarioOrderMap(scenario) {
  const map = Object.create(null);
  try {
    if (!scenario || !Array.isArray(scenario.order)) return map;
    for (const row of scenario.order) {
      if (!row || typeof row.identifier !== 'string') continue;
      if (typeof row.enabled === 'boolean') map[row.identifier] = row.enabled;
    }
  } catch (e) { /* 坏顺序表只当作空 */ }
  return map;
}
  function isOrdinaryPrompt(prompt) {
    if (!prompt || prompt.marker === true) return false;
    const id = String(prompt.identifier || '');
    if (!id || NON_TOGGLE_ID_SET.has(id)) return false;
    const content = String(prompt.content == null ? '' : prompt.content).trim();
    if (!content) return false;
    const name = String(prompt.name == null ? '' : prompt.name).trim();
    if (name && /^[\s\-—_=~·.…─━┄┈┉┊┋]+$/u.test(name)) return false;
    return true;
  }
// 页面和后台使用同一套别名、正文哈希和重名冲突判定。
export function createOrderReader(deps) {
  function readSettings() {
    const settings = safeCall(deps.getSettings, null);
    return isPlainObject(settings) ? settings : null;
  }
  const bodyIdCache = new WeakMap();
  function officialBodyId(prompt) {
    const content = prompt.content;
    if (typeof content !== 'string' || !content || typeof deps.sha256 !== 'function') return null;
    const cached = bodyIdCache.get(prompt);
    if (cached && cached.content === content) return cached.id;
    const digest = deps.sha256(content.replace(/\r\n?/g, '\n').trim());
    const id = OFFICIAL_BODY_IDS[digest] || null;
    bodyIdCache.set(prompt, { content, id });
    return id;
  }
  return function readOrder() {
    const oai = safeCall(deps.getOaiSettings, null);
    const scenario = findScenario(oai);
    const orderMap = scenarioOrderMap(scenario);
    const rawToggles = safeCall(deps.readToggles, null);
    const settings = readSettings();
    const name = text(safeCall(deps.getCurrentPresetName, '') || '').trim();
    const toggles = Object.create(null);

    if (isPlainObject(rawToggles)) {
      for (const id of Object.keys(rawToggles)) {
        if (!hasOwn(orderMap, id)) continue;          // 只认 100001 这一组里的条目
        if (typeof rawToggles[id] === 'boolean') toggles[id] = rawToggles[id];
      }
    }
    for (const id of Object.keys(orderMap)) {
      if (!hasOwn(toggles, id)) toggles[id] = orderMap[id];
    }

    let prompts = null;
    try {
      prompts = oai && Array.isArray(oai.prompts) ? oai.prompts : null;
    } catch (e) { prompts = null; }
    const promptById = new Map();
    if (prompts) {
      for (const prompt of prompts) {
        if (prompt && typeof prompt.identifier === 'string') promptById.set(prompt.identifier, prompt);
      }
    }

    const actualIds = Object.create(null);
    const promptIdCounts = new Map(), orderIdCounts = new Map(), namedMatches = new Map();
    for (const prompt of prompts || []) {
      if (!prompt || typeof prompt.identifier !== 'string') continue;
      promptIdCounts.set(prompt.identifier, (promptIdCounts.get(prompt.identifier) || 0) + 1);
      const exactName = typeof prompt.name === 'string' ? prompt.name.trim() : '';
      const plainName = comparablePromptName(exactName);
      const nameIndex = canonicalByExactName.has(exactName) ? canonicalByExactName : canonicalByPlainName;
      const key = nameIndex === canonicalByExactName ? exactName : plainName;
      const nameId = nameIndex.get(key);
      const bodyId = KNOWN_ID_SET.has(prompt.identifier) ? null : officialBodyId(prompt);
      // 名称与正文指向不同条目，或名称自身有歧义：两边都不按弱线索绑定。
      if (bodyId && nameIndex.has(key) && bodyId !== nameId) {
        if (nameId) namedMatches.set(nameId, null);
        namedMatches.set(bodyId, null);
        continue;
      }
      const canonical = nameId || bodyId;
      if (canonical) namedMatches.set(canonical, namedMatches.has(canonical) ? null : prompt);
    }
    for (const row of Array.isArray(scenario?.order) ? scenario.order : []) {
      if (row && typeof row.identifier === 'string') orderIdCounts.set(row.identifier, (orderIdCounts.get(row.identifier) || 0) + 1);
    }
    const claimed = new Set();
    function bindFallback(canonical, prompt) {
      if (promptById.has(canonical) || orderIdCounts.has(canonical)) return false;
      if (!prompt || !isOrdinaryPrompt(prompt)) return false;
      const actual = prompt.identifier;
      const aliasOwner = reservedAliasIds.get(actual);
      if (aliasOwner && aliasOwner !== canonical) return false;
      if (KNOWN_ID_SET.has(actual) || claimed.has(actual) || promptIdCounts.get(actual) !== 1
        || orderIdCounts.get(actual) !== 1 || !hasOwn(orderMap, actual)) return false;
      actualIds[canonical] = actual;
      claimed.add(actual);
      promptById.set(canonical, prompt);
      orderMap[canonical] = orderMap[actual];
      toggles[canonical] = toggles[actual];
      return true;
    }
    // 已核别名仍按编号优先；同名副本不遮住这条已经确认的身份。
    for (const alias of STORE_PROMPT_ALIASES) {
      const prompt = promptById.get(alias.actual);
      if (prompt && String(prompt.name || '').trim() === alias.name.trim()) bindFallback(alias.canonical, prompt);
    }
    // 对唯一且有效的候选绑定当前编号；重复、冲突或缺少顺序时不猜。
    for (const [canonical, prompt] of namedMatches) {
      if (prompt) bindFallback(canonical, prompt);
    }
    return {oai,scenario,orderMap,rawToggles,settings,name,toggles,promptById,actualIds};
  };
}
// 按功能合并请求。失败后复用已成功的部分，只有出错的资源换 URL。
const features = new Map(), attempts = new Map();
export function once(key, factory) {
    if (!features.has(key)) {
        const n = attempts.get(key) || 0;
        const next = Promise.resolve().then(() => factory(n ? '&retry=' + n : '')).catch(err => {
            features.delete(key);
            attempts.set(key,n+1);
            throw err;
        });
        features.set(key,next);
    }
    return features.get(key);
}
function importPanel(name) {
    return once(name, suffix => import('./' + name + '.js?b=' + ((name==='preset-controls'||name==='preset-store')?'1.46.693':'1.46.660') + suffix));
}
function loadSheet(name) {
    return once(name+'.css', suffix => new Promise((resolve,reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = new URL('./' + name + '.css?b=1.46.606'+suffix, import.meta.url).href;
        link.onload = () => resolve(true);
        link.onerror = () => { link.remove(); reject(new Error(name+'.css')); };
        document.head.appendChild(link);
    }));
}
function showRetry(host, retry, err) {
    console.warn('[余温工具箱] 面板加载失败', err);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '加载失败，点此重试';
    btn.addEventListener('click',retry,{once:true});
    host.replaceChildren(btn);
}
export function deferCard(scope, card, name, mount) {
    const host = card.querySelector('.kimi-card-body');
    let task, done = false, failed = false;
    function start() {
        if (!scope.alive()) return Promise.resolve(false);
        if (task) return task;
        failed = false;
        host.textContent = '正在加载…';
        task = Promise.all([importPanel(name),loadSheet(name)]).then(([mod]) => {
            if (!scope.alive() || !host.isConnected) { task = null; return false; }
            host.replaceChildren();
            mount(mod,host);
            done = true;
            return true;
        }).catch(error => {
            task = null;
            failed = true;
            if (scope.alive()) {
                delete host.dataset.ywpuMounted;
                delete host.dataset.ywsMounted;
                showRetry(host,start,error);
            }
            return false;
        });
        return task;
    }
    const visible = () => {
        if (!done && !failed && card.open && host.getClientRects().length) start();
    };
    const view = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) visible();
        if (done) view.disconnect();
    }) : null;
    view?.observe(host);
    card.addEventListener('toggle',visible);
    card.ywLoad = start;
    scope.own(() => {
        card.removeEventListener('toggle',visible);
        view?.disconnect();
        delete card.ywLoad;
    });
    return start;
}

export function createPresetControls(deps) {
    const resolveOrders = createOrderReader(deps);
    let controls, active, pending;
    const ensure = () => pending ||= importPanel('preset-controls').then(m =>
        controls = m.createPresetControls(deps)
    ).catch(err => { pending = null; throw err; });
    function mount(host, opts) {
        const entry = active = { host };
        function show() {
            if (active !== entry) return;
            host.replaceChildren();
            entry.cleanup = controls.mount(host,opts);
        }
        function start() {
            if (controls) return show();
            host.textContent = '正在加载常用项…';
            ensure().then(show).catch(err => {
                if (active === entry) showRetry(host,start,err);
            });
        }
        start();
        return () => {
            if (active === entry) active = null;
            entry.cleanup?.();
        };
    }
    function run(key,...args) {
        if (controls) return controls[key](...args);
        const entry = active;
        ensure().then(c => {
            if (entry && active === entry) c[key](...args);
        }).catch(() => {});
        return true;
    }
    return {
        mount,
        beginLayoutEdit: (...args) => run('beginLayoutEdit',...args),
        beginContentEdit: (...args) => run('beginContentEdit',...args),
        editPromptTargets: (...args) => run('editPromptTargets',...args),
        refresh: () => controls?.refresh(),
        getSnapshot: () => controls?.getSnapshot() || { mounted:false, disposed:false },
        resolvePromptId(id) {
            const {orderMap,actualIds} = resolveOrders();
            return hasOwn(orderMap,id) ? actualIds[id] || id : null;
        },
        requestPresetSave(reason) {
            if (controls) return controls.requestPresetSave(reason);
            if (deps.getSettings()?.inlineInsertSavePreset !== true) return false;
            const oai = deps.getOaiSettings(), name = deps.getCurrentPresetName(), scenario = findScenario(oai);
            if (!name || !scenario) return false;
            ensure().then(c => {
                if (name === deps.getCurrentPresetName() && oai === deps.getOaiSettings() &&
                    scenario === findScenario(oai)) c.requestPresetSave(reason);
            }).catch(() => window.toastr?.warning('未能加载保存模块，请手动保存本次预设更改。'));
            return true;
        }
    };
}
