// One transaction per user action. The host may reuse its chat array after a chat change.
let host = {}, epoch = 0;
const FETCH_MARK = Symbol.for('yw.messageWrites.fetchReceipt');
const activeReceipts = new Set();
let receiptSeq = 0;

function normChatId(id) {
    return typeof id === 'string' ? id.replace(/\.jsonl$/i, '') : '';
}
function isGroupRef(ref) {
    return ref?.group != null && ref.group !== '';
}
function extractBodyChatId(body, group) {
    if (typeof body !== 'string') return '';
    // Inspect only the leading JSON header fields (O(1), avoids parsing multi-MB chat bodies).
    const head = body.slice(0, 1024);
    const key = group ? '"id"' : '"file_name"';
    const m = new RegExp(key + '\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"').exec(head);
    if (!m) return '';
    try { return normChatId(JSON.parse('"' + m[1] + '"')); }
    catch { return normChatId(m[1]); }
}
function ensureFetchReceiptObserver() {
    const cur = globalThis.fetch;
    if (typeof cur !== 'function' || cur[FETCH_MARK]) return;
    const wrapped = function ywSaveReceiptFetch(input, init) {
        if (!activeReceipts.size) return cur.apply(this, arguments);
        const url = typeof input === 'string' ? input : (typeof input?.url === 'string' ? input.url : '');
        const method = String(init?.method || input?.method || 'GET').toUpperCase();
        const isSingle = method === 'POST' && /(?:^|\/)api\/chats\/save(?:[?#]|$)/.test(url);
        const isGroup = !isSingle && method === 'POST' && /(?:^|\/)api\/chats\/group\/save(?:[?#]|$)/.test(url);
        if (!isSingle && !isGroup) return cur.apply(this, arguments);
        const bodyChatId = extractBodyChatId(init?.body, isGroup);
        const liveCtx = context();
        const matched = [];
        for (const tx of activeReceipts) {
            if (tx.group !== isGroup) continue;
            if (!sameChat(tx.ref, liveCtx)) continue;
            if (tx.chatId && host.getCurrentChatId && normChatId(host.getCurrentChatId()) !== tx.chatId) continue;
            if (bodyChatId && tx.chatId && bodyChatId !== tx.chatId) continue;
            matched.push(tx);
        }
        if (!matched.length) return cur.apply(this, arguments);
        let promise;
        try { promise = cur.apply(this, arguments); }
        catch (err) {
            for (const tx of matched) { tx.sawHttp = true; tx.attempts++; tx.lastOk = false; }
            throw err;
        }
        return Promise.resolve(promise).then(res => {
            const ok = Boolean(res?.ok);
            for (const tx of matched) { tx.sawHttp = true; tx.attempts++; tx.lastOk = ok; }
            return res;
        }, err => {
            for (const tx of matched) { tx.sawHttp = true; tx.attempts++; tx.lastOk = false; }
            throw err;
        });
    };
    wrapped[FETCH_MARK] = true;
    try { globalThis.fetch = wrapped; } catch { /* read-only fetch environment: fall back to readback */ }
}
function beginSaveReceipt(ref) {
    ensureFetchReceiptObserver();
    const hadOverlap = activeReceipts.size > 0;
    if (hadOverlap) {
        for (const other of activeReceipts) other.overlap = true;
    }
    const tx = {
        id: ++receiptSeq,
        ref,
        group: isGroupRef(ref),
        chatId: normChatId(ref?.chatId),
        overlap: hadOverlap,
        sawHttp: false,
        attempts: 0,
        lastOk: null,
    };
    activeReceipts.add(tx);
    return {
        finish() {
            activeReceipts.delete(tx);
            if (!tx.sawHttp) return 'unknown';
            if (tx.lastOk === false) return 'failed';
            if (tx.lastOk === true && !tx.overlap) return 'confirmed';
            return 'unknown';
        },
    };
}

export function connectMessageHost(script) {
    if (host === script) return;
    host = script;
    ensureFetchReceiptObserver();
    if (host.event_types?.CHAT_CHANGED) host.eventSource.on(host.event_types.CHAT_CHANGED, () => { epoch++; });
}
const locked = new WeakSet();
const context = () => globalThis.SillyTavern?.getContext?.();
export function captureMessage(ctx, id) {
    const message = ctx?.chat?.[id];
    if (!Number.isInteger(id) || id < 0 || typeof message?.mes !== 'string') return null;
    return { epoch, chat:ctx.chat, chatId:ctx.chatId, character:ctx.characterId, group:ctx.groupId,
        id, message, swipe:message.swipe_id, before:message.mes, user:message.is_user, system:message.is_system };
}
function sameChat(ref, ctx) {
    return !!ref && !!ctx && ref.epoch === epoch && ref.chat === ctx.chat && ref.chatId === ctx.chatId
        && ref.character === ctx.characterId && ref.group === ctx.groupId;
}
export function isSameChat(ref, ctx = context()) {
    return sameChat(ref, ctx);
}
export function currentMessage(ref, expected = ref?.before, ctx = context()) {
    if (!sameChat(ref,ctx)) return false;
    const m = ctx.chat[ref.id];
    return m === ref.message && m.swipe_id === ref.swipe && m.is_user === ref.user
        && m.is_system === ref.system && m.mes === expected;
}
export function lockMessages(messages) {
    if (messages.some(m => locked.has(m))) return null;
    for (const m of messages) locked.add(m);
    return () => { for (const m of messages) locked.delete(m); };
}
export function rollbackFields(changes) {
    for (let i=changes.length-1; i>=0; --i) {
        const [obj,key,before,after,owned,exists=true] = changes[i];
        if (obj[key] !== after || (owned && !owned())) continue;
        if (exists) obj[key] = before;
        else delete obj[key];
    }
}
function stage(ref, text, journal, options) {
    const m = ref.message, sid = ref.swipe ?? 0;
    const active = () => m.swipe_id === ref.swipe;
    const owned = () => !active() || m.mes === ref.before;
    const swipes = m.swipes, info = m.swipe_info?.[sid];
    const update = (obj,key,value,own) => {
        if (obj[key] === value) return;
        journal.push([obj,key,obj[key],value,own,Object.prototype.hasOwnProperty.call(obj,key)]);
        obj[key] = value;
    };
    if (Array.isArray(swipes) && Number.isInteger(sid) && sid >= 0 && sid < swipes.length) {
        update(swipes,sid,text,()=>m.swipes===swipes && owned());
    }
    const metadata = (obj, own) => {
        if (!obj) return;
        const next = {...obj.extra};
        for (const k of ['native','reasoning_signature','token_count']) delete next[k];
        if (next.display_text === ref.before) next.display_text = text;
        else if ('bias' in options) delete next.display_text;
        if ('bias' in options) next.bias = options.bias;
        update(obj,'extra',next,()=>own() && owned());
    };
    metadata(m,active);
    if (info && info !== m && typeof info === 'object') metadata(info,()=>m.swipe_info?.[sid]===info);
    // Last field staged is the first restored on failure.
    update(m,'mes',text,active);
}
async function refresh(rows) {
    const byId = new Map(rows.map(r=>[r.ref.id,r]));
    const helper = globalThis.TavernHelper;
    let missed = 0;
    for (const node of document.querySelectorAll('#chat .mes[mesid]')) {
        const row = byId.get(Number(node.getAttribute('mesid')));
        if (!row || !node.isConnected || !currentMessage(row.ref,row.text)) continue;
        if (node.querySelector('.edit_textarea,#curEditTextarea,.yw-dbl-edit-input')) continue;
        try {
            if (typeof helper?.refreshOneMessage === 'function') {
                await helper.refreshOneMessage(row.ref.id);
                // The managed TT surface redraws the whole chat on this call.
                if (globalThis.__TAURITAVERN__?.api?.chatSurface?.isManagedOwnershipRequired?.()) break;
            } else if (typeof host.updateMessageBlock === 'function') {
                await host.updateMessageBlock(row.ref.id,row.ref.message);
            } else missed++;
        } catch { missed++; }
    }
    if (missed) globalThis.toastr?.warning?.('部分楼层未刷新，请重新打开聊天核对。');
}
function withTimeout(promise, ms) {
    if (!Number.isFinite(ms) || ms <= 0) return promise;
    let timer = 0;
    return Promise.race([
        Promise.resolve(promise).finally(() => { if (timer) clearTimeout(timer); }),
        new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('readback timeout')), ms);
        }),
    ]);
}
// ST can resolve with undefined on either success or failure.
// Returns 'confirmed' | 'mismatch' | 'unconfirmed' | 'switched' so readback network
// failures never wrongfully roll back a write that actually succeeded on disk.
export async function verifySavedRows(valid, options = {}) {
    if (!valid?.length) return 'confirmed';
    const first = valid[0].ref;
    if (!sameChat(first, context())) return 'switched';
    if (first.chatId && normChatId(host.getCurrentChatId?.()) === normChatId(first.chatId)
        && typeof host.getChatsFromFiles === 'function') {
        const file = String(first.chatId), group = isGroupRef(first);
        const timeoutMs = options.verifyTimeoutMs ?? 8000;
        let files;
        try {
            files = await withTimeout(host.getChatsFromFiles([{ file_name: file }], group), timeoutMs);
        } catch {
            return sameChat(first, context()) ? 'unconfirmed' : 'switched';
        }
        const live = context();
        if (!sameChat(first, live)) return 'switched';
        let disk = files?.[file] ?? files?.[normChatId(file)];
        if (group && disk?.[0]?.chat_metadata) disk = disk.slice(1);
        // Real ST getChatsFromFiles swallows !response.ok and returns {}. Treat missing
        // file payload as unconfirmed readback, NOT proven disk mismatch.
        if (!Array.isArray(disk)) return 'unconfirmed';
        const mismatched = valid.some(({ ref, text }) => {
            const saved = disk[ref.id];
            const sid = ref.swipe ?? 0;
            if (currentMessage(ref, text, live)) {
                return saved?.mes !== text ||
                    (ref.message.swipes?.[sid] === text && saved?.swipes?.[sid] !== text);
            }
            // User switched swipe mid-save: still verify the edited branch on disk!
            if (sameChat(ref, live) && live.chat[ref.id] === ref.message &&
                ref.message.swipe_id !== ref.swipe && ref.message.swipes?.[sid] === text) {
                return saved?.swipes?.[sid] !== text;
            }
            return false;
        });
        if (mismatched) return 'mismatch';
    }
    return 'confirmed';
}
// Unified save + verification pipeline for both writeMessages and native-panels.
// Prefers zero-overhead HTTP 200 save receipt on ST, falls back to bounded readback.
export async function runVerifiedSave(saveFn, valid, options = {}) {
    const first = valid?.[0]?.ref || null;
    const receipt = first ? beginSaveReceipt(first) : null;
    let result;
    try {
        result = saveFn ? await saveFn() : false;
    } catch {
        receipt?.finish();
        if (first && !sameChat(first, context())) return { status: 'switched' };
        return { status: 'failed' };
    }
    const receiptStatus = receipt ? receipt.finish() : 'unknown';
    if (result === false) {
        if (first && !sameChat(first, context())) return { status: 'switched' };
        return { status: 'failed' };
    }
    if (first && !sameChat(first, context())) return { status: 'switched' };
    if (result === true && options.verify !== true) return { status: 'confirmed' };
    if (receiptStatus === 'confirmed') return { status: 'confirmed' };
    if (receiptStatus === 'failed') return { status: 'failed' };
    if (!first) return { status: 'confirmed' };
    if (options.verify !== false || result === undefined) {
        const vr = await verifySavedRows(valid, options);
        return { status: vr === 'mismatch' ? 'failed' : vr };
    }
    return { status: 'confirmed' };
}
// Returns only rows which still have the committed value. No retry against another chat.
export async function writeMessages(rows, options={}) {
    const ctx = context();
    const warn = text => globalThis.toastr?.warning?.(text);
    const editing = new Set();
    if (options.refresh !== false) {
        for (const el of document.querySelectorAll('#chat .edit_textarea,#chat #curEditTextarea,#chat .yw-dbl-edit-input')) {
            const id = el.closest('.mes[mesid]')?.getAttribute('mesid');
            if (id!=null) editing.add(Number(id));
        }
    }
    const valid = rows.filter(r => currentMessage(r.ref,r.ref?.before,ctx) && !editing.has(r.ref.id) && typeof r.text==='string');
    if (valid.length!==rows.length) warn('已跳过 '+(rows.length-valid.length)+' 个正在编辑或已变化的楼层。');
    if (!valid.length) return [];
    const release = lockMessages(valid.map(r=>r.ref.message));
    if (!release) { warn('上一项修改仍在保存，请稍后重试。'); return []; }
    const journal = [];
    let outcome;
    try {
        for (const row of valid) stage(row.ref,row.text,journal,options);
        const save = ctx.saveChat?.bind(ctx) ?? host.saveChatConditional;
        outcome = await runVerifiedSave(save, valid, options);
        if (outcome.status === 'switched') return [];
        if (outcome.status === 'unconfirmed') {
            warn('保存结果暂未回读确认，已保留当前修改，请刷新核对聊天记录。');
            return [];
        }
        if (outcome.status !== 'confirmed') {
            if (sameChat(valid[0].ref,context())) rollbackFields(journal);
            warn('保存未确认，请核对聊天后重试。');
            return [];
        }
    } finally { release(); }
    if (options.refresh !== false) await refresh(valid);
    const live = context();
    return valid.filter(({ref,text})=>currentMessage(ref,text,live));
}
