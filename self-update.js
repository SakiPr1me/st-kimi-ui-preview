/* 自更新只走宿主已安装仓库；远端网页查询不再是启动更新的前提。 */
export const SELF_UPDATE_VERSION = '1.0.5-preview';
const REQUEST_WAIT_MS = 60000;
const START_GAP_MS = 60000;
const REMOTE_PROBE_TIMEOUT_MS = 5000;
const REMOTE_PROBE_TTL_MS = 5 * 60 * 1000;
const DEFAULT_REMOTE_MANIFESTS = [
    { kind: 'raw', url: 'https://raw.githubusercontent.com/SakiPr1me/st-kimi-ui-preview/main/manifest.json' },
    { kind: 'raw', fallback: true, url: 'https://testingcf.jsdelivr.net/gh/SakiPr1me/st-kimi-ui-preview@main/manifest.json' },
];

export function compareVersions(a, b) {
    const pa = String(a ?? '').trim().split('.').map(Number);
    const pb = String(b ?? '').trim().split('.').map(Number);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
        const na = Number.isFinite(pa[i]) ? pa[i] : 0;
        const nb = Number.isFinite(pb[i]) ? pb[i] : 0;
        if (na !== nb) return na > nb ? 1 : -1;
    }
    return 0;
}

function decodeBase64Utf8(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
}

export function createSelfUpdater(deps) {
    const request = deps.fetch;
    const now = deps.now || Date.now;
    const delay = deps.setTimeout || setTimeout;
    const cancel = deps.clearTimeout || clearTimeout;
    const controller = deps.AbortController || AbortController;
    const selfUrl = new URL(deps.entryUrl);
    const folder = decodeURIComponent(selfUrl.pathname.split('/').filter(Boolean).slice(-2, -1)[0] || '');
    if (!folder || /[\\/\0]/.test(folder)) throw new Error('插件目录名称不正确');
    const manifestUrl = new URL('./manifest.json', selfUrl);
    const namespace = 'yw-self-update:' + selfUrl.pathname.slice(0, selfUrl.pathname.lastIndexOf('/'));
    const storage = deps.storage;
    const buttons = new Set();
    const listeners = new Set();
    let flight = null, remoteFlight = null, remoteSeq = 0, started = false, sequence = 0, reloadTimer = null;
    const remoteSources = Array.isArray(deps.remoteManifests) ? deps.remoteManifests : DEFAULT_REMOTE_MANIFESTS;
    let state = { stage: 'idle', label: '尚未检查', installed: deps.loadedVersion, remoteVersion: '', hasUpdate: false, elapsedMs: 0, startedAt: 0, updated: false };
    let hostCheckResult = { checked: false, changed: false, version: deps.loadedVersion, automatic: true, staleNotified: false };

    function read(key, fallback = null) {
        try { return JSON.parse(storage.getItem(namespace + ':' + key) || 'null') ?? fallback; } catch (e) { return fallback; }
    }
    function write(key, value) {
        try { storage.setItem(namespace + ':' + key, JSON.stringify(value)); } catch (e) { }
    }
    function remove(key) {
        try { storage.removeItem(namespace + ':' + key); } catch (e) { }
    }
    function validVersion(version) {
        return typeof version === 'string' && /^\d+(?:\.\d+){1,3}$/.test(version.trim())
            && version.trim().split('.').every(part => Number.isSafeInteger(Number(part)));
    }
    function snapshot() { return { ...state, pending: !!flight }; }
    function publish(stage, label, extra = {}) {
        state = { ...state, stage, label, ...extra };
        state.elapsedMs = state.startedAt ? Math.max(0, now() - state.startedAt) : 0;
        for (const button of buttons) {
            button.textContent = label;
            button.disabled = stage === 'locating' || stage === 'updating' || stage === 'verifying';
            delete button.dataset.busy;
        }
        write('last', { ...state });
        for (const listener of listeners) {
            try { listener(snapshot()); } catch (e) { }
        }
        return snapshot();
    }
    function notify(kind, text, automatic) {
        if (automatic && kind === 'success') return;
        try { deps.notify?.(kind, text); } catch (e) { }
    }
    async function timedJson(url, options = {}, timeout = 6000) {
        const aborter = new controller();
        const timer = delay(() => aborter.abort(), timeout);
        try {
            const response = await request(url, { ...options, signal: aborter.signal });
            if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status), { status: response.status });
            return await response.json();
        } finally { cancel(timer); }
    }
    async function installedVersion() {
        const url = new URL(manifestUrl);
        url.searchParams.set('_yw_verify', now() + '-' + (++sequence));
        const manifest = await timedJson(url.href, { cache: 'no-store', credentials: 'same-origin' });
        if (!manifest || !validVersion(manifest.version)) throw new Error('版本文件无法读取');
        const version = manifest.version.trim();
        try { storage.setItem('kimi_updated_to', version); } catch (e) { }
        return version;
    }
    async function locate() {
        let found;
        try {
            const list = await timedJson('/api/extensions/discover', { cache: 'no-store', credentials: 'same-origin' });
            if (Array.isArray(list)) {
                found = list.filter(item => item && (item.name === 'third-party/' + folder || item.name === folder)
                    && (item.type === 'global' || item.type === 'local'));
            }
        } catch (e) { }
        if (found?.length) {
            // 宿主发现接口会优先本地同名安装；两种安装共享URL，不能靠URL猜global。
            found.sort((a, b) => Number(a.type !== 'local') - Number(b.type !== 'local'));
            return [...new Set(found.map(item => item.type === 'global'))];
        }
        // 发现失败时不使用可能属于另一用户/旧安装的记忆去更新同名目录。
        throw new Error('无法确认当前插件的安装位置，请稍后重试');
    }
    function scheduleReload() {
        if (reloadTimer !== null) cancel(reloadTimer);
        const tryReload = () => {
            if (flight || deps.isBusy?.()) {
                publish('ready', '已更新，等待聊天结束后刷新');
                reloadTimer = delay(tryReload, 1000);
                return;
            }
            // 仅自己的刷新回跳跳过一次启动拉取，不抑制之后正常重新打开。
            write('reload', { installed: state.installed, at: now() });
            try { deps.reload(); } catch (e) {
                remove('reload');
                publish('ready', '已更新，请手动刷新');
            }
            reloadTimer = null;
        };
        reloadTimer = delay(tryReload, 3000);
    }
    function computeDerivedStatus(next) {
        const installed = validVersion(next.installed) ? next.installed.trim() : deps.loadedVersion;
        const remoteKnown = validVersion(next.remoteVersion) ? next.remoteVersion.trim() : '';
        const hasNewerRemote = Boolean(remoteKnown && compareVersions(remoteKnown, deps.loadedVersion) > 0);
        const hasUpdate = hasNewerRemote || (next.stage === 'ready' && next.updated === true);
        let stage = next.stage;
        let label = next.label;
        let staleSource = false;

        // Reconcile host "up-to-date" result against the official remote version whenever either arrives.
        if (hostCheckResult.checked && !hostCheckResult.changed && (stage === 'current' || stage === 'failed')) {
            const ver = validVersion(hostCheckResult.version) ? hostCheckResult.version.trim() : installed;
            if (remoteKnown && compareVersions(remoteKnown, ver) > 0) {
                stage = 'failed';
                label = '官方已有 v' + remoteKnown + '，当前源未同步，建议用官方链接重装';
                staleSource = true;
            } else if (!remoteKnown) {
                // Never claim "已是最新" before official remote version is confirmed.
                stage = 'current';
                label = '当前安装源未发现更新 v' + ver;
            } else {
                stage = 'current';
                label = '已是最新 v' + ver;
            }
        }
        return { stage, label, remoteVersion: remoteKnown, hasUpdate, staleSource };
    }
    function applyRemoteVersion(version) {
        if (!validVersion(version)) return false;
        const clean = version.trim();
        // Keep the highest valid remote version observed across mirrors.
        const best = (validVersion(state.remoteVersion) && compareVersions(state.remoteVersion, clean) > 0)
            ? state.remoteVersion
            : clean;
        const derived = computeDerivedStatus({ ...state, remoteVersion: best });
        if (state.stage === derived.stage && state.label === derived.label
            && state.remoteVersion === derived.remoteVersion && state.hasUpdate === derived.hasUpdate) {
            return true;
        }
        publish(derived.stage, derived.label, { remoteVersion: derived.remoteVersion, hasUpdate: derived.hasUpdate });
        if (derived.staleSource && !hostCheckResult.staleNotified) {
            hostCheckResult.staleNotified = true;
            notify('warning', derived.label, hostCheckResult.automatic);
        }
        return true;
    }
    async function fetchRemoteManifestVersion(source) {
        const aborter = new controller();
        const timer = delay(() => aborter.abort(), REMOTE_PROBE_TIMEOUT_MS);
        try {
            const response = await request(source.url, { cache: 'no-store', signal: aborter.signal });
            if (!response.ok) throw new Error('HTTP ' + response.status);
            let manifest;
            if (source.kind === 'gitee_api') {
                const payload = await response.json();
                if (!payload || typeof payload.content !== 'string') throw new Error('missing content');
                manifest = JSON.parse(decodeBase64Utf8(payload.content));
            } else {
                manifest = JSON.parse(await response.text());
            }
            if (!manifest || !validVersion(manifest.version)) throw new Error('invalid version');
            return manifest.version.trim();
        } finally { cancel(timer); }
    }
    async function probeRemoteHighest(list, onEachValid) {
        if (!list.length) return '';
        const results = await Promise.allSettled(list.map(src =>
            fetchRemoteManifestVersion(src).then(version => {
                if (validVersion(version)) onEachValid?.(version);
                return version;
            })
        ));
        let highest = '';
        for (const r of results) {
            if (r.status === 'fulfilled' && validVersion(r.value)) {
                if (!highest || compareVersions(r.value, highest) > 0) highest = r.value;
            }
        }
        return highest;
    }
    function checkRemote(force = false) {
        if (remoteFlight && !force) return remoteFlight;
        if (!force) {
            const cached = read('remote');
            if (cached && validVersion(cached.version) && typeof cached.at === 'number' && now() - cached.at < REMOTE_PROBE_TTL_MS) {
                applyRemoteVersion(cached.version);
                return Promise.resolve(cached.version);
            }
        }
        const primary = remoteSources.filter(s => s && !s.fallback);
        const fallback = remoteSources.filter(s => s && s.fallback);
        const seq = ++remoteSeq;
        const onValid = version => {
            if (seq === remoteSeq) applyRemoteVersion(version);
        };
        const job = (async () => {
            let latest = await probeRemoteHighest(primary, onValid);
            if (!latest && fallback.length) latest = await probeRemoteHighest(fallback, onValid);
            if (latest && seq === remoteSeq) {
                write('remote', { version: latest, at: now() });
                applyRemoteVersion(latest);
            }
            return latest;
        })().catch(() => '').finally(() => { if (remoteFlight === job) remoteFlight = null; });
        remoteFlight = job;
        return job;
    }
    async function verifyResult(result, automatic, beforeVersion, scopeGlobal = false) {
        publish('verifying', '正在核实安装版本…');
        const version = await installedVersion();
        const before = beforeVersion || deps.loadedVersion;
        const changed = result ? result.isUpToDate === false : version !== before;
        remove('pending');
        write('installation', { name: folder, global: !!scopeGlobal });
        hostCheckResult = { checked: true, changed, version, automatic: !!automatic, staleNotified: false };
        const remoteKnown = validVersion(state.remoteVersion) ? state.remoteVersion : '';
        const nextRemote = remoteKnown && compareVersions(remoteKnown, version) > 0 ? remoteKnown : remoteKnown;
        if (changed) {
            const updatedRemote = (!remoteKnown || compareVersions(version, remoteKnown) > 0) ? version : remoteKnown;
            const stillNewer = compareVersions(updatedRemote, deps.loadedVersion) > 0;
            publish('ready', '已更新 v' + version,
                { installed: version, updated: true, remoteVersion: updatedRemote, hasUpdate: true || stillNewer });
            notify('success', '余温工具箱文件已核实为 v' + version + '，将等待聊天结束后刷新。', false);
            scheduleReload();
            return snapshot();
        }
        const derived = computeDerivedStatus({
            ...state,
            stage: 'current',
            label: '',
            installed: version,
            updated: false,
            remoteVersion: nextRemote,
        });
        publish(derived.stage, derived.label,
            { installed: version, updated: false, remoteVersion: derived.remoteVersion, hasUpdate: derived.hasUpdate });
        if (derived.staleSource) {
            hostCheckResult.staleNotified = true;
            notify('warning', derived.label, automatic);
        } else {
            notify('success', '当前插件文件为 v' + version, automatic);
        }
        return snapshot();
    }
    async function run(automatic) {
        state.startedAt = now();
        // 清理历史版本遗留的 20 分钟 pending 死锁，避免阻断后续手动/自动更新。
        remove('pending');
        publish('locating', '正在定位插件…', { updated: false });
        let before = deps.loadedVersion;
        try { before = await installedVersion(); } catch (e) {
            try { storage.removeItem('kimi_updated_to'); } catch (err) { }
        }
        let scopes;
        try { scopes = await locate(); } catch (error) {
            publish('failed', error.message);
            notify('warning', state.label, automatic);
            return snapshot();
        }
        for (const global of scopes) {
            publish('updating', '正在获取 Git 更新…');
            const aborter = new controller();
            const timer = delay(() => aborter.abort(), REQUEST_WAIT_MS);
            let answer;
            try {
                const response = await request('/api/extensions/update', {
                    method: 'POST', headers: deps.getRequestHeaders(), credentials: 'same-origin',
                    body: JSON.stringify({ extensionName: folder, global }),
                    signal: aborter.signal,
                });
                if (response.status === 404) { answer = { missing: true }; }
                else if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status), { status: response.status });
                else {
                    const result = await response.json();
                    if (!result || typeof result !== 'object' || typeof result.isUpToDate !== 'boolean'
                        || typeof result.shortCommitHash !== 'string' || !/^[a-f0-9]{7,40}$/i.test(result.shortCommitHash)) {
                        throw new Error('更新接口返回不完整');
                    }
                    answer = { result };
                }
            } catch (error) {
                const status = error.status;
                const aborted = error?.name === 'AbortError';
                const label = status === 403 ? '没有更新此安装的权限'
                    : status === 500 ? 'Git 更新失败，请检查网络或仓库后重试'
                    : status === 400 ? '插件安装信息不正确'
                    : aborted ? '更新请求超时，请稍后手动重试'
                    : (error?.message || '更新请求失败，请稍后重试');
                publish('failed', label);
                notify(status === 403 || status === 500 ? 'error' : 'warning', label, automatic);
                return snapshot();
            } finally { cancel(timer); }
            if (answer.missing) continue;
            try { return await verifyResult(answer.result, automatic, before, global); } catch (error) {
                publish('failed', '已收到更新结果，但版本未能核实，可刷新确认');
                notify('warning', state.label, automatic);
                return snapshot();
            }
        }
        publish('failed', '找不到当前插件的 Git 安装');
        notify('error', state.label, automatic);
        return snapshot();
    }
    function update(button, automatic = false) {
        if (button) { buttons.add(button); button.textContent = '更新处理中…'; button.disabled = true; }
        if (flight) {
            if (state.stage === 'uncertain') publish('uncertain', state.label);
            return flight;
        }
        const execute = () => run(automatic);
        const locks = deps.locks;
        flight = Promise.resolve().then(() => locks?.request
            ? locks.request(namespace, { ifAvailable: true }, lock => lock ? execute() : publish('busy', '另一页面正在更新'))
            : execute()).catch(error => {
                publish('failed', '更新检查未完成，可稍后重试');
                notify('warning', state.label, automatic);
                return snapshot();
            }).finally(() => {
                flight = null;
                for (const btn of buttons) { btn.disabled = false; btn.textContent = state.label; delete btn.dataset.busy; }
                buttons.clear();
                for (const listener of listeners) { try { listener(snapshot()); } catch (e) { } }
            });
        return flight;
    }
    function start() {
        if (started) return flight || Promise.resolve(snapshot());
        started = true;
        const remoteCheck = checkRemote(false);
        if (!deps.getAutoUpdate()) return Promise.resolve(publish('disabled', '自动更新已关闭'));
        const reload = read('reload');
        remove('reload');
        if (reload && now() - reload.at < 2 * 60 * 1000 && reload.installed === deps.loadedVersion) {
            return Promise.resolve(publish('current', '已载入更新 v' + deps.loadedVersion));
        }
        const last = read('lastStart', 0);
        if (typeof last === 'number' && last > 0 && now() - last < START_GAP_MS) {
            return Promise.resolve(publish('cooldown', '刚检查过更新，可手动重试'));
        }
        write('lastStart', now());
        return update(null, true);
    }
    function subscribe(listener) {
        listeners.add(listener);
        listener(snapshot());
        return () => listeners.delete(listener);
    }
    return { start, update, checkRemote, snapshot, subscribe, installedVersion, folder };
}
