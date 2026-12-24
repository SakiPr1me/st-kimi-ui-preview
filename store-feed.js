// 商店数据和通知与页面共用一份状态，页面尚未打开时仅刷新通知。
let hooks = {}, openPanel, started = false;
export function attachStore(api) { hooks = api; }
export function changeOwner(value) { _owner = value; }
export function changeClient(value) { _client = value; }
function renderAll(...args) { return hooks.renderAll?.(...args); }
function paintStatusLine(...args) { return hooks.paintStatusLine?.(...args); }
function repaintComments(...args) { return hooks.repaintComments?.(...args); }
function repaintRepList(...args) { return hooks.repaintRepList?.(...args); }
function syncMyColorRow(...args) { return hooks.syncMyColorRow?.(...args); }
async function repJump(...args) {
    if (!hooks.repJump) await openPanel?.();
    return hooks.repJump?.(...args);
}
export function startFeed(load) {
    openPanel = load;
    if (started) { updateCardTitle(); bannerTick(); noticeTick(); return; }
    started = true;
    registerStoreApiPortal();
    getSettings();
    void refresh(true);
    setInterval(() => { if (!document.hidden) checkStats(); }, 15 * 60 * 1000);
    setTimeout(() => checkStats(), 60000);
}


import { extension_settings } from "../../../extensions.js";

import { saveSettingsDebounced } from "../../../../script.js";

const EXT = "preset_store";

const STORE_API = (() => {
    const FALLBACK = "https://ywp-store-b.pages.dev";
    try {
        const o = typeof window !== "undefined" ? window.__YW_STORE_API__ : "";
        if (typeof o === "string" && o.trim()) return o.trim().replace(/\/+$/, "");
        return FALLBACK;
    } catch (e) {
        return FALLBACK;
    }
})();

function backupApiOf() {
    try {
        return String((getSettings() || {}).backupApi || "").trim().replace(/\/+$/, "");
    } catch (e) {
        return "";
    }
}

function apiBaseOf() {
    return backupApiOf() || STORE_API;
}

function apiScope() {
    return {
        base: apiBaseOf().replace(/\/+$/, ""),
        epoch: Number(S.apiEpoch) || 0
    };
}

function apiScopeCurrent(scope) {
    const now = apiScope();
    return scope.base === now.base && scope.epoch === now.epoch;
}

const TIMEOUT = 8e3;

const TITLE = "🛒 条目商店";

const CM_PAGE = 10;

const REP_LIMIT = 20;

const REP_FLOORS = 12;

const REP_SCAN_MS = 60 * 1e3;

const defaultSettings = {
    author: "",
    reviewKey: "",
    backupApi: "",
    creds: [],
    readVersion: 0,
    bannerVersion: -1,
    target: "",
    stitched: {},
    stitchSeen: {},
    offiRead: {},
    userRead: {},
    playRead: {},
    wishRead: {},
    cardSeen: {},
    offiFold: null,
    userFold: null,
    wishBannerOff: false,
    cache: null,
    authorFilter: "",
    q: "",
    sort: "hot",
    only: "all",
    perPage: 5,
    perPageMigrated: 0,
    hideDisabledInPicker: false,
    fav: {},
    favSeg: "card",
    myNameColor: "",
    avColor: "",
    cmMine: {},
    cmRead: {},
    mineSeen: {},
    noticeSeen: {}
};

function isObjShape(v) {
    return !!v && typeof v === "object" && !Array.isArray(v);
}

const SET_SHAPE_KEYS = [ [ "creds", "arr", "上传凭证" ], [ "stitched", "obj", "缝入记账" ], [ "stitchSeen", "obj", "「你缝过的更新了」的已读标记" ], [ "updSeen", "obj", "更新红点水位线" ], [ "offiRead", "obj", "官方区已阅水位线" ], [ "userRead", "obj", "用户条目区已阅水位线" ], [ "playRead", "obj", "小剧场区已阅水位线" ], [ "wishRead", "obj", "许愿 / 交流区已阅水位线" ], [ "cardSeen", "obj", "我点开看过的卡片" ], [ "fav", "obj", "收藏" ], [ "cmMine", "obj", "我发过的评论" ], [ "cmRead", "obj", "已读的回复" ], [ "mineSeen", "obj", "我的上传那条小记账" ], [ "noticeSeen", "obj", '公告"已阅"那本账' ] ];

let _shapeTold = false;

function getSettings() {
    if (!extension_settings[EXT]) extension_settings[EXT] = {};
    const s = extension_settings[EXT];
    for (const [k, v] of Object.entries(defaultSettings)) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(v));
    {
        const broke = [];
        for (const [k, kind, human] of SET_SHAPE_KEYS) {
            const v = s[k];
            if (v === undefined) continue;
            if (kind === "arr" ? Array.isArray(v) : isObjShape(v)) continue;
            broke.push(human);
            console.warn("[条目商店] 本机设置里的「" + human + "」形状不对（" + EXT + "." + k + "）—— 已按默认值处理（原值见下面这一行）", v);
            s[k] = JSON.parse(JSON.stringify(defaultSettings[k]));
        }
        if (broke.length && !_shapeTold) {
            _shapeTold = true;
            try {
                toast("warning", "你本机存的商店数据有一条读出来是坏的（" + broke.join("、") + '）—— 已经按"没有它"处理，看商店不受影响。' + "坏的原文留在控制台里（按 F12 → Console 能看）。");
            } catch (e) {}
        }
    }
    if (!s.perPageMigrated) {
        s.perPageMigrated = 1;
        if (Number(s.perPage) === 20) s.perPage = 5;
        saveSettings();
    }
    return s;
}

const saveSettings = () => saveSettingsDebounced();

const S = {
    mounts: new Set,
    online: null,
    version: 0,
    listVersion: 0,
    officialNotice: null,
    officialNoticeSig: "",
    cards: [],
    stats: {
        total: 0,
        official: 0,
        unread: 0,
        mine: 0
    },
    busy: false,
    lastErr: "",
    lastErrStatus: 0,
    cardsStale: false,
    shelfRows: [],
    profTried: false,
    view: "main",
    target: "",
    wiz: null,
    pending: [],
    pendingOpen: {},
    pendingOffset: 0,
    pendingTotal: 0,
    pendingNext: null,
    pendingTruncated: false,
    awin: null,
    notice: null,
    nadm: null,
    nadmDraft: "",
    nadmBusy: false,
    myList: [],
    mineEmptyHint: null,
    myDrop: null,
    localPlays: null,
    lpDlg: null,
    lpDel: null,
    lpView: {},
    fpView: {},
    showKey: false,
    w: {},
    officialFull: null,
    officialBusy: false,
    bases: null,
    basesAt: 0,
    basesTried: false,
    basesErr: "",
    basesBusy: false,
    bseed: null,
    sewBusy: false,
    lastSaved: null,
    notes: [],
    stitchNotes: [],
    openId: "",
    cardView: null,
    openRows: {},
    offiOpen: null,
    newFirst: false,
    userOpen: null,
    offiRendered: null,
    userRendered: null,
    offiSeenAt: 0,
    offiDwellTimer: 0,
    q: "",
    sort: "hot",
    only: "all",
    who: "",
    prev: null,
    rvOpen: {},
    cadm: false,
    cadmQ: "",
    cadmPage: 1,
    cadmOpen: "",
    cached: false,
    updAllBusy: false,
    editId: null,
    loaded: false,
    resubFrom: null,
    resubBusy: false,
    unoffiBusy: false,
    upToDate: {},
    histId: "",
    page: 1,
    pageO: 1,
    pageP: 1,
    pageW: 1,
    page: 1,
    cm: {
        openId: "",
        sort: "hot",
        page: 1,
        items: [],
        total: 0,
        pages: 1,
        busy: false,
        likeBusy: "",
        draft: {},
        err: "",
        threads: {},
        replyTo: "",
        replyDraft: {},
        rbusy: false,
        listId: "",
        at: {},
        autoId: "",
        repSeen: {},
        defInk: ""
    },
    rep: {
        items: [],
        at: 0,
        busy: false,
        err: ""
    },
    repLater: false,
    mySeg: "up",
    pasteOpen: false,
    rotBusy: false,
    connD: {},
    connAt: 0,
    apiD: undefined,
    tgtCur: "",
    tgtManual: false,
    myPage: 1,
    repPage: 1
};

const $ = (sel, root) => (root || document).querySelector(sel);

const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const mdPlain = s => String(s ?? "").replace(/`([^`\n]+)`/g, "$1").replace(/\*\*([^*\n]+)\*\*/g, "$1").replace(/\*([^*\n]+)\*/g, "$1").replace(/~~([^~\n]+)~~/g, "$1").replace(/!?\[([^\]\n]*)\]\((https?:\/\/[^\s)]+)\)/g, "$1").replace(/^\s*#{1,6}\s+/gm, "").replace(/^\s*>\s?/gm, "").replace(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/gm, "").replace(/^\s*[-*+]\s+/gm, "· ");

const numOf = x => String(Number(x) || 0);

const stripMd = s => String(s == null ? "" : s).replace(/\*\*([^*]+)\*\*/g, "$1");

const toast = (kind, msg) => {
    const clean = stripMd(msg);
    try {
        toastr[kind](clean, "条目商店", {
            timeOut: kind === "error" ? 8e3 : 4e3,
            escapeHtml: true
        });
    } catch (e) {
        console.log("[条目商店]", kind, clean);
    }
};

const warn = (msg, e) => console.warn("[条目商店] " + msg, e || "");

const CLIENT_KEY = "yw_store_client";

function newClientId() {
    let s = "";
    try {
        s = String(Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
    } catch (e) {
        s = "";
    }
    s = s.replace(/[^a-z0-9]/g, "");
    return ("c" + s + Date.now().toString(36)).slice(0, 40);
}

let _client = "";

function clientId() {
    if (_client) return _client;
    try {
        const v = String(localStorage.getItem(CLIENT_KEY) || "");
        if (/^[a-z0-9]{6,64}$/i.test(v)) {
            _client = v;
            return _client;
        }
        const n = newClientId();
        localStorage.setItem(CLIENT_KEY, n);
        _client = n;
    } catch (e) {
        _client = newClientId();
        warn("localStorage 用不了（这次点赞换个临时身份）", e);
    }
    return _client;
}

const OWNER_KEY = "yw_store_owner";

const cleanOwner = v => String(v == null ? "" : v).replace(/\s+/g, "");

const ownerOk = v => /^[\x21-\x7e]{16,128}$/.test(cleanOwner(v));

const OWNER_SAFE = /^[A-Za-z0-9_-]{16,128}$/;

function newOwnerId() {
    const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    let s = "";
    try {
        const a = new Uint8Array(32);
        (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(a) : a.forEach((_, i) => {
            a[i] = Math.floor(Math.random() * 256);
        });
        for (const b of a) s += AB[b % AB.length];
    } catch (e) {
        for (let i = 0; i < 32; i++) s += AB[Math.floor(Math.random() * AB.length)];
    }
    return s.slice(0, 40);
}

let _owner = "";

function ownerId() {
    if (_owner) return _owner;
    const s = getSettings();
    let v = "";
    try {
        v = cleanOwner(localStorage.getItem(OWNER_KEY) || "");
    } catch (e) {}
    if (!ownerOk(v) || !OWNER_SAFE.test(v)) v = cleanOwner(s.owner || "");
    if (!ownerOk(v) || !OWNER_SAFE.test(v)) {
        v = newOwnerId();
        warn("本机还没有 owner 凭据（或那把含不能进 URL 的字符）—— 现造一把（" + v.slice(0, 6) + "…）");
    }
    _owner = v;
    try {
        localStorage.setItem(OWNER_KEY, v);
    } catch (e) {}
    s.owner = v;
    return _owner;
}

const ownerHeaders = () => ({
    "x-owner": ownerId()
});

function hasOwnerId() {
    const s = getSettings();
    let v = "";
    try {
        v = cleanOwner(localStorage.getItem(OWNER_KEY) || "");
    } catch (e) {}
    if (!(ownerOk(v) && OWNER_SAFE.test(v))) v = cleanOwner(s.owner || "");
    return ownerOk(v) && OWNER_SAFE.test(v);
}

const revOf = c => Math.max(1, Number(c && c.rev) || 1);

const stitchedRec = id => (getSettings().stitched || {})[String(id)] || null;

function cardHasUpdate(c) {
    const rec = stitchedRec(c && c.id);
    if (!rec) return false;
    const r = revOf(c);
    if (Number(rec.rev) > 0) return r > Number(rec.rev);
    return !!rec.fp && !!c.fp && String(c.fp) !== String(rec.fp);
}

function updSeenBag() {
    const s = getSettings();
    if (!s.updSeen || typeof s.updSeen !== "object" || Array.isArray(s.updSeen)) s.updSeen = {};
    return s.updSeen;
}

function updSeenSeed() {
    if (!S.cards || !S.cards.length) return false;
    const bag = updSeenBag();
    let ch = false;
    for (const c of S.cards) {
        const id = String(c && c.id || "");
        if (!id || Object.prototype.hasOwnProperty.call(bag, id)) continue;
        if (cardHasUpdate(c)) continue;
        bag[id] = revOf(c);
        ch = true;
    }
    if (ch) saveSettings();
    return ch;
}

function offiNewCards(list) {
    const seen = getSettings().offiRead || {};
    return (list || []).filter(c => revOf(c) > (Number(seen[String(c.id)]) || 0));
}

const isPlayCard = c => String(c && c.kind || "") === "ywp-play";

const isWishCard = c => String(c && c.kind || "") === "ywp-wish";

function offiLit(list) {
    return (Array.isArray(list) ? list : S.cards || []).filter(c => c && c.official && !isPlayCard(c) && !isWishCard(c));
}

function offiUnseenN() {
    if (!S.loaded || S.cached || S.cardsStale) return null;
    return offiNewCards(offiLit()).length;
}

function nextStepOf(status) {
    const n = Number(status) || 0;
    if (n === 0) return "看看网络（或商店服务在维护？），过一会儿回「🛒 商店」点那颗刷新按钮再试。";
    if (n === 400) return "这份内容服务端不认（可能太长/字段不对）—— 回去改一下再传。";
    if (n === 403) return '这是"不属于你/密钥不对"。到「📤 我的」底部重新粘一次凭证或密钥。';
    if (n === 404) return "它可能已经下架了 —— 回「🛒 商店」点那颗刷新按钮看最新列表。";
    if (n === 409) return "同一份内容已经在审核里了 —— 到「📤 我的」把它撤掉，或换个标题再传。";
    if (n === 413) return "包太大了 —— 少挑几条、或换个更小的预设再传。";
    if (n === 429) return "你点得太快了 —— 等一分钟再回「🛒 商店」点那颗刷新按钮。";
    if (n >= 500) return "商店服务端出了点问题（最常见的一种：当天的免费额度用完了 —— 它按北京时间每天早上 8 点恢复）。这期间商店里能看、不能缝（先用更新器里那条离线路）；别反复点刷新（每刷一次都在花额度），过了早 8 点回「🛒 商店」点那颗刷新按钮再试。";
    return "回「🛒 商店」点那颗刷新按钮再试一次；一直不行就先别管它（不影响你现有的任何功能）。";
}

async function request(path, {method: method = "GET", body: body = null, headers: headers = {}, timeout: timeout = TIMEOUT, upload: upload = false} = {}) {
    const scope = apiScope();
    const url = scope.base + path;
    const ctl = new AbortController;
    const t = setTimeout(() => ctl.abort(), timeout);
    try {
        const r = await fetch(url, {
            method: method,
            headers: Object.assign(body ? {
                "content-type": "application/json"
            } : {}, headers),
            body: body ? JSON.stringify(body) : undefined,
            signal: ctl.signal
        });
        const text = await r.text();
        let json = null;
        try {
            json = JSON.parse(text);
        } catch (e) {
            json = null;
        }
        if (!apiScopeCurrent(scope)) throw Object.assign(new Error("后端已切换，忽略旧响应"), {
            staleBackend: true
        });
        if (!r.ok) {
            const msg = json && (json.error || json.message) || "服务端返回 " + r.status;
            const err = new Error(msg);
            err.status = r.status;
            err.data = json;
            if (r.status === 403) warn("被拒绝（多半是密钥不对）：" + path, msg);
            throw err;
        }
        if (r.status!==204 && (json===null || typeof json!=='object')) {
            markOnline(false);
            throw new Error('商店响应格式异常，请稍后重试');
        }
        markOnline(true);
        return json;
    } catch (e) {
        if (!apiScopeCurrent(scope) || e.staleBackend) throw Object.assign(e, {
            staleBackend: true
        });
        const aborted = e.name === "AbortError";
        e.timedOut = aborted;
        const off = aborted || /Failed to fetch|NetworkError|Load failed/i.test(String(e.message));
        if (off) {
            if (upload && aborted) {
                warn("上传等超时了（" + Math.round(timeout / 1e3) + " 秒没等到回话）—— 可能已经传上去了，先看「我的」", e.message);
            } else {
                markOnline(false);
                warn("连不上商店服务（" + url + "）：" + e.message);
            }
        } else if (e.status === undefined) warn("请求出错：" + path, e.message);
        throw e;
    } finally {
        clearTimeout(t);
    }
}

function markOnline(v) {
    const changed = S.online !== v;
    S.online = v;
    if (changed) renderAll();
}

const api = {
    ping: () => request("/ping"),
    list: (since = 0) => request("/list?since=" + encodeURIComponent(since) + "&client=" + encodeURIComponent(clientId())),
    stats: (since = 0) => {
        const a = getSettings().author || "";
        const opt = hasOwnerId() ? {
            headers: ownerHeaders()
        } : undefined;
        return request("/stats?author=" + encodeURIComponent(a) + "&since=" + encodeURIComponent(since), opt);
    },
    submit: (pack, timeout) => request("/submit", {
        method: "POST",
        body: Object.assign({
            owner: ownerId()
        }, pack, String(getSettings().reviewKey || "").trim() ? {
            mine: true
        } : {}),
        timeout: timeout,
        upload: true
    }),
    update: (id, patch, editKey) => request("/update", {
        method: "POST",
        body: Object.assign({
            id: id
        }, patch),
        headers: Object.assign({}, ownerHeaders(), editKey ? {
            "x-edit-key": editKey
        } : {})
    }),
    withdraw: (id, editKey) => request("/withdraw", {
        method: "POST",
        body: {
            id: id
        },
        headers: Object.assign({}, ownerHeaders(), editKey ? {
            "x-edit-key": editKey
        } : {})
    }),
    pack: id => request("/pack?id=" + encodeURIComponent(id) + "&client=" + encodeURIComponent(clientId())),
    bases: () => request("/base/list"),
    basePack: ver => request("/base/pack?ver=" + encodeURIComponent(String(ver == null ? "" : ver))),
    baseUnseed: ver => request("/base/unseed", {
        method: "POST",
        body: {
            ver: String(ver == null ? "" : ver)
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    baseSeed: b => request("/base/seed", {
        method: "POST",
        body: Object.assign({
            cleaned: true
        }, b || {}),
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    baseOrder: vers => request("/base/order", {
        method: "POST",
        body: {
            vers: (Array.isArray(vers) ? vers : []).map(v => String(v == null ? "" : v))
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    cardDel: id => request("/card/del", {
        method: "POST",
        body: {
            id: String(id == null ? "" : id),
            confirm: String(id == null ? "" : id)
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    cardRescue: id => request("/card/rescue", {
        method: "POST",
        body: {
            id: String(id == null ? "" : id),
            confirm: String(id == null ? "" : id)
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    noticePush: text => request("/notice", {
        method: "POST",
        body: {
            text: String(text == null ? "" : text)
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    noticeClear: () => request("/notice", {
        method: "POST",
        body: {
            clear: true
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    cardRelist: id => request("/card/relist", {
        method: "POST",
        body: {
            id: String(id == null ? "" : id)
        },
        headers: ownerHeaders()
    }),
    cardPurge: id => request("/card/purge", {
        method: "POST",
        body: {
            id: String(id == null ? "" : id),
            confirm: String(id == null ? "" : id)
        },
        headers: ownerHeaders()
    }),
    like: (id, action) => request("/like", {
        method: "POST",
        body: {
            id: id,
            action: action,
            client: clientId()
        }
    }),
    mine: () => request("/mine?author=" + encodeURIComponent(getSettings().author || ""), {
        headers: ownerHeaders()
    }),
    mineByKeys: ids => {
        const s = getSettings();
        const keys = (s.creds || []).filter(c => (ids || []).includes(c.id) && c.editKey).map(c => c.editKey);
        if (!keys.length) return Promise.resolve({
            items: []
        });
        return request("/mine?ids=" + encodeURIComponent((ids || []).join(",")) + "&author=" + encodeURIComponent(s.author || ""), {
            headers: {
                "x-edit-keys": keys.join(",")
            }
        });
    },
    pending: (offset = 0, limit = PENDING_PAGE) => request("/pending?limit=" + encodeURIComponent(limit) + "&offset=" + encodeURIComponent(offset), {
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    approve: (id, official) => request("/approve", {
        method: "POST",
        body: {
            id: id,
            official: !!official
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    reject: (id, reason) => request("/reject", {
        method: "POST",
        body: {
            id: id,
            reason: reason
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    reviewAutoGet: () => request("/review/autoapprove", {
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    reviewAutoSet: on => request("/review/autoapprove", {
        method: "POST",
        body: {
            on: on === true
        },
        headers: {
            "x-review-key": getSettings().reviewKey || ""
        }
    }),
    sew: id => request("/sew", {
        method: "POST",
        body: {
            id: id
        }
    }),
    commentList: (card, sort, page) => request("/comment?card=" + encodeURIComponent(String(card || "")) + "&sort=" + encodeURIComponent(String(sort || "hot")) + "&page=" + encodeURIComponent(String(page || 1)) + "&limit=" + CM_PAGE + "&client=" + encodeURIComponent(clientId()), {
        headers: ownerHeaders()
    }),
    commentThread: (parent, page) => request("/comment?parent=" + encodeURIComponent(String(parent || "")) + "&page=" + encodeURIComponent(String(page || 1)) + "&limit=" + CM_PAGE + "&client=" + encodeURIComponent(clientId()), {
        headers: ownerHeaders()
    }),
    commentPost: (card, text, name, parent, colors) => request("/comment", {
        method: "POST",
        body: {
            card: card,
            text: text,
            name: name,
            nameColor: String(colors && colors.nameColor || ""),
            avColor: String(colors && colors.avColor || ""),
            parent: String(parent || ""),
            client: clientId(),
            owner: ownerId()
        },
        headers: ownerHeaders()
    }),
    commentDel: id => request("/comment?id=" + encodeURIComponent(String(id || "")), {
        method: "DELETE",
        body: {
            id: id,
            owner: ownerId()
        },
        headers: ownerHeaders()
    }),
    commentLike: (id, action) => request("/comment/like", {
        method: "POST",
        body: {
            id: id,
            action: action,
            client: clientId()
        }
    }),
    profileSet: colors => request("/profile", {
        method: "POST",
        body: {
            nameColor: String(colors && colors.nameColor || ""),
            avColor: String(colors && colors.avColor || "")
        },
        headers: ownerHeaders()
    }),
    profileGet: () => request("/profile", {
        headers: ownerHeaders()
    }),
    ownerRotate: async old => {
        const nextCred = newOwnerId();
        const r = await request("/owner/rotate", {
            method: "POST",
            body: {
                old: String(old || ""),
                confirm: String(old || ""),
                newOwner: nextCred
            },
            headers: ownerHeaders()
        });
        return Object.assign({}, r && typeof r === "object" ? r : {}, {
            nextCred: nextCred
        });
    }
};

const PLAY_CACHE_MAX = 2e3;

function saveCache(items) {
    try {
        const brief = (items || []).slice(0, 400).map(c => ({
            id: c.id,
            title: c.title,
            why: c.why,
            author: c.author,
            kind: c.kind,
            scope: c.scope,
            count: c.count,
            entryNames: c.entryNames,
            official: !!c.official,
            sews: Number(c.sews) || 0,
            rxCount: Number(c.rxCount) || 0,
            likes: Number(c.likes) || 0,
            liked: !!c.liked,
            updatedAt: c.updatedAt,
            createdAt: c.createdAt,
            fp: c.fp,
            rev: c.rev,
            srcPresetName: c.srcPresetName,
            baseName: c.baseName,
            baseVersion: c.baseVersion,
            announce: c.announce,
            playText: String(c.playText || "").slice(0, PLAY_CACHE_MAX),
            playCut: String(c.playText || "").length > PLAY_CACHE_MAX ? 1 : undefined
        }));
        const base = apiScope().base;
        const pack = {
            at: Date.now(),
            backend: base,
            version: S.version,
            items: brief
        };
        try {
            localStorage.setItem(CACHE_KEY + ":" + encodeURIComponent(base), JSON.stringify(pack));
        } catch (e) {
            warn("列表本机缓存写不进去（尝试设置缓存）", e);
        }
        const s = getSettings();
        s.cache = pack;
        saveSettings();
    } catch (e) {
        warn("列表缓存写不进去（不影响在线使用）", e);
    }
}

function loadCache() {
    const base = apiScope().base;
    let disk = null;
    try {
        disk = JSON.parse(localStorage.getItem(CACHE_KEY + ":" + encodeURIComponent(base)) || "null");
    } catch (e) {}
    const fallback = getSettings().cache;
    const valid = [ fallback, disk ].filter(o => o && o.backend === base && Array.isArray(o.items));
    valid.sort((a, b) => Number(b.at) - Number(a.at));
    return valid[0] || null;
}

const CACHE_KEY = "yw_store_cache";

async function refresh(silent) {
    const backendScope = apiScope();
    if (S.busy) return;
    S.busy = true;
    try {
        const r = await api.list(0);
        if (!apiScopeCurrent(backendScope)) return;
        S.version = Number(r.version || 0);
        S.listVersion = S.version;
        S.cards = Array.isArray(r.items) ? r.items : [];
        S.lastErr = "";
        S.lastErrStatus = 0;
        S.loaded = true;
        S.cardsStale = false;
        S.cached = false;
        saveCache(S.cards);
        setStoreBroadcast(noticeOfList(r));
        void pullMyProfile();
        recomputeStitched();
        try {
            const st = await api.stats(getSettings().readVersion);
            if (!apiScopeCurrent(backendScope)) return;
            S.stats = Object.assign({
                total: st.total || 0,
                official: st.official || 0,
                mine: st.mine || 0,
                unread: st.unread || 0,
                version: st.version || S.version
            }, statsNewFields(st));
            S.version = st.version || S.version;
            try {
                secSeenInit();
                offiSyncSeen();
            } catch (e) {
                warn('建"看过了"的本机账没成（角标先不显示，下次刷新再来）', e);
            }
            try {
                myReadInit();
            } catch (e) {
                warn('建"我自己的卡看到哪一版"的账没成（先不报自己那条提醒，下次刷新再来）', e);
            }
            bannerTick();
        } catch (e) {
            if (!apiScopeCurrent(backendScope)) return;
        }
        emitOfficialUpdate(true);
        if (!silent) toast("success", "刷新好了：共 " + S.cards.length + " 条");
        void repScan({});
        void loadAwin(true);
    } catch (e) {
        if (!apiScopeCurrent(backendScope)) return;
        S.lastErr = e && e.message || String(e);
        S.lastErrStatus = Number(e && e.status || 0);
        if (S.cards.length) S.cardsStale = true;
        if (!S.cards.length && (e && (e.timedOut || S.online === false))) {
            const c = loadCache();
            if (c && c.items.length) {
                S.cards = c.items;
                S.cached = true;
                warn("离线：列表用本地缓存（" + c.items.length + " 条，" + new Date(c.at).toLocaleString() + "）顶上");
            }
        }
        warn('拉列表失败（保留上一份数据，不判定"已下架"）：' + S.lastErr, e);
    } finally {
        if (!apiScopeCurrent(backendScope)) return;
        S.busy = false;
        checkStitched();
        renderAll();
        updateCardTitle();
    }
}

function recomputeStitched() {
    S.upToDate = {};
    if (S.lastErr || S.cached) return;
    for (const c of S.cards || []) if (cardHasUpdate(c)) S.upToDate[String(c.id)] = true;
    try {
        updSeenSeed();
    } catch (e) {
        warn('建"更新红点"那本账没成（红点下次刷新再来）', e);
    }
}

function stitchNoteNames(c, rec, id) {
    const title = String(c && c.title || "").trim();
    const preset = String(rec && rec.name || "").trim();
    const key = String(id || "").trim();
    return {
        title: title || preset || key,
        preset: preset || title || key
    };
}

function checkStitched() {
    if (S.online !== true) return;
    if (S.lastErr) return;
    if (S.cached) return;
    if (!S.cards.length) return;
    recomputeStitched();
    const st = getSettings().stitched || {};
    const seen = getSettings().stitchSeen || (getSettings().stitchSeen = {});
    const notes = [];
    for (const [id, rec] of Object.entries(st)) {
        if (!rec) continue;
        const c = S.cards.find(x => String(x.id) === String(id));
        const key = c ? "r:" + revOf(c) + "|" + String(c.fp || "") : "gone";
        if (key === "r:1|" && !c) continue;
        if ((seen[id] || "") === key) continue;
        const nm = stitchNoteNames(c, rec, id);
        if (!c) notes.push({
            id: id,
            key: key,
            txt: "你缝过的条目「" + nm.title + "」已经下架了（商店里没有了）"
        }); else if (cardHasUpdate(c)) notes.push({
            id: id,
            key: key,
            txt: "你缝过的条目「" + nm.title + "」更新了 —— 上次你把它缝进了「" + nm.preset + "」，要不要重新缝一次？"
        });
    }
    S.stitchNotes = notes;
}

function unreadInfo() {
    const s = getSettings();
    const st = S.stats || {};
    const nums = bannerNums(st, S.cards, s);
    if (!nums.legacy) {
        const unread = Math.max(0, Number(nums.official) || 0) + Math.max(0, Number(nums.user) || 0);
        return {
            unread: unread,
            version: S.version,
            legacy: false
        };
    }
    const unread = Number(st.unread) || Math.max(0, S.version - (s.readVersion || 0));
    return {
        unread: unread,
        version: S.version,
        legacy: true
    };
}

function statsNewFields(st) {
    const out = {};
    if (st && typeof st.unreadOfficial === "number") out.unreadOfficial = Math.max(0, Number(st.unreadOfficial) || 0);
    if (st && typeof st.unreadUser === "number") out.unreadUser = Math.max(0, Number(st.unreadUser) || 0);
    if (st && st.announceOk === true) out.announceOk = true;
    return out;
}

function markRead() {
    const s = getSettings();
    if (S.version > (s.readVersion || 0)) {
        s.readVersion = S.version;
    }
    s.myRead = s.myRead && typeof s.myRead === "object" && !Array.isArray(s.myRead) ? s.myRead : {};
    {
        const mine = myCardIds();
        for (const c of S.cards || []) if (c && mine.has(String(c.id))) s.myRead[String(c.id)] = revOf(c);
    }
    if (!S.stats) S.stats = {
        total: 0,
        official: 0,
        mine: 0,
        unread: 0
    };
    S.stats.unread = 0;
    if (typeof S.stats.unreadOfficial === "number") S.stats.unreadOfficial = 0;
    if (typeof S.stats.unreadUser === "number") S.stats.unreadUser = 0;
    saveSettings();
    updateCardTitle();
    paintStatusLine();
}

function cardHost() {
    for (const m of S.mounts) if (m.el && m.el.isConnected && m.kind === "card") return m.el;
    return document.getElementById("kimi_presetstore_body");
}

function updateCardTitle() {
    const host = cardHost();
    if (!host) return;
    const card = host.closest("details.kimi-card");
    if (!card) return;
    const el = card.querySelector("#kimi_presetstore_title");
    if (!el) return;
    const {unread: unread} = unreadInfo();
    el.textContent = TITLE + (unread > 0 ? "（新 " + unread + "）" : "") + (pendNavN() > 0 ? awinT().pend(pendNavN()) : "");
    card.dataset.ywsUnread = String(unread);
    card.dataset.ywsPend = String(pendNavN());
}

function bannerHost() {
    const host = cardHost();
    if (!host) return null;
    return host.closest("details.kimi-card");
}

function myNewEntries() {
    const s = getSettings();
    const bag = s.myRead;
    if (!bag || typeof bag !== "object" || Array.isArray(bag)) return 0;
    const mine = myCardIds();
    if (!mine.size) return 0;
    return (S.cards || []).filter(c => {
        if (!c || !mine.has(String(c.id))) return false;
        if (c.official) return false;
        if (c.announce === false) return false;
        if (isWishCard(c)) return false;
        return revOf(c) > (Number(bag[String(c.id)]) || 0);
    }).length;
}

function myReadInit() {
    const s = getSettings();
    const b = s.myRead;
    if (b && typeof b === "object" && !Array.isArray(b)) return false;
    if (!S.loaded || S.cached || S.cardsStale) return false;
    const mine = myCardIds();
    s.myRead = {};
    for (const c of S.cards || []) if (c && mine.has(String(c.id))) s.myRead[String(c.id)] = revOf(c);
    saveSettings();
    return true;
}

function offiBookDone(cards, settings) {
    if (!S.loaded || S.cached || S.cardsStale) return false;
    const s = settings || getSettings();
    const b = s.offiRead;
    const bag = b && typeof b === "object" && !Array.isArray(b) ? b : {};
    const list = offiLit(cards);
    return list.every(c => revOf(c) <= (Number(bag[String(c.id)]) || 0));
}

function bannerNums(st, cards, settings) {
    const stt = st || {};
    const hasSrvField = typeof stt.unreadOfficial === "number" || typeof stt.unreadUser === "number";
    if (hasSrvField) {
        return {
            official: offiBookDone(cards, settings) ? 0 : function() {
                const srv = Math.max(0, Number(stt.unreadOfficial) || 0);
                const loc = offiUnseenN();
                return loc === null ? srv : Math.min(srv, loc);
            }(),
            user: (Math.max(0, Number(stt.unreadUser) || 0) || 0) + myNewEntries(),
            fromServer: true,
            legacy: false
        };
    }
    return {
        official: 0,
        user: 0,
        fromServer: false,
        legacy: true
    };
}

function bannerText(nums, unread) {
    const o = Number(nums && nums.official) || 0;
    const u = Number(nums && nums.user) || 0;
    if (!nums || nums.legacy) return "🛒 商店里有 " + numOf(unread) + " 个新包，确定不来看一下吗";
    if (o > 0 && u > 0) return "🛒 商店里有官方更新，另有 " + numOf(u) + " 个用户新条目，确定不来看一下吗";
    if (o > 0) return "🛒 商店里有官方更新，确定不来看一下吗";
    return "🛒 商店里有 " + numOf(u) + " 个用户上传/更新的新条目，确定不来看一下吗";
}

function bannerClass(nums) {
    return "yws-banner" + (Number(nums && nums.official) > 0 ? " yws-banner-offi" : "");
}

function bannerTick() {
    const card = bannerHost();
    if (!card || !card.parentNode) return;
    const s = getSettings();
    const {unread: unread, version: version} = unreadInfo();
    let el = $("#yws-banner");
    const nums = bannerNums(S.stats, S.cards, s);
    const need = version > 0 && s.bannerVersion !== version && (nums.legacy ? unread > 0 : nums.official + nums.user > 0);
    if (!need) {
        if (el) el.remove();
        return;
    }
    const _cls = bannerClass(nums);
    const _txt = bannerText(nums, unread);
    if (el) {
        const _t = el.querySelector(".yws-banner-txt");
        if (_t && _t.textContent === _txt && el.className === _cls && el.dataset.version === String(version) && el.dataset.ywsOffi === String(nums.official) && el.dataset.ywsUser === String(nums.user) && el.dataset.ywsLegacy === (nums.legacy ? "1" : "0")) return;
    }
    if (!el) {
        el = document.createElement("div");
        el.id = "yws-banner";
        el.className = "yws-banner";
        el.setAttribute("role", "status");
        card.parentNode.insertBefore(el, card);
    }
    el.className = _cls;
    el.innerHTML = '<span class="yws-banner-txt">' + _txt + "</span>" + '<button class="yws-btn yws-primary yws-mini" data-act="banner-go" data-mount="banner">去看看</button>' + '<button class="yws-btn yws-mini" data-act="banner-close" data-mount="banner" title="不再提示（本地记住）">✕</button>';
    el.onclick = ev => {
        const t = ev.target.closest("[data-act]");
        if (!t) return;
        const a = t.getAttribute("data-act");
        if (a === "banner-go") bannerDone(true); else if (a === "banner-close") bannerDone(false);
    };
    el.dataset.version = String(version);
    el.dataset.ywsOffi = String(nums.official);
    el.dataset.ywsUser = String(nums.user);
    el.dataset.ywsLegacy = nums.legacy ? "1" : "0";
}

function bannerDone(open) {
    const s = getSettings();
    s.bannerVersion = S.version;
    markRead();
    saveSettings();
    const el = $("#yws-banner");
    if (el) el.remove();
    updateCardTitle();
    if (open) {
        const host = cardHost();
        const card = host && host.closest("details.kimi-card");
        if (card) {
            card.open = true;
            card.scrollIntoView({
                block: "nearest"
            });
        }
        const nums2 = bannerNums(S.stats, S.cards, s);
        const target = Number(nums2.official) > 0 ? "official" : Number(nums2.user) > 0 ? "user" : "play";
        if (target === "official") setOffiOpen(true, true); else if (target === "user") setUserOpen(true, true);
        S.view = "main";
        S.newFirst = true;
        renderAll();
        try {
            const me = cardHost();
            const sec = me ? $('.yws-sec[data-sec="' + target + '"]', me) : null;
            if (sec && sec.scrollIntoView) sec.scrollIntoView({
                block: "nearest"
            });
        } catch (e) {
            warn("（横幅点进来想滚到那一区没成，不影响别的）", e);
        }
    }
}

function noticeShape(v) {
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const id = String(v.id || "");
    const text = String(v.text == null ? "" : v.text);
    if (!id || !text.trim()) return null;
    return {
        id: id,
        at: String(v.at || ""),
        text: text
    };
}

const noticeOfList = r => noticeShape(r && r.notice);

function noticeSeenOk(id) {
    const b = getSettings().noticeSeen;
    return !!(isObjShape(b) && b[String(id || "")]);
}

function noticeVisible() {
    const n = S.notice;
    if (!n || !n.id) return null;
    return noticeSeenOk(n.id) ? null : n;
}

function noticeAck() {
    const n = S.notice;
    if (!n || !n.id) {
        noticeTick();
        return false;
    }
    const s = getSettings();
    if (!isObjShape(s.noticeSeen)) s.noticeSeen = {};
    s.noticeSeen[String(n.id)] = Date.now();
    saveSettings();
    noticeTick();
    return true;
}

let broadcastCheckedAt = 0;

let broadcastRevision = 0;

let broadcastRequest = null;

let visibleBroadcastKey = "";

function getStoreBroadcast() {
    const notice = noticeVisible();
    return notice ? {
        id: notice.id,
        text: notice.text
    } : null;
}

function ackStoreBroadcast(id) {
    return !!id && noticeVisible()?.id === id && noticeAck();
}

function setStoreBroadcast(notice, checkedAt = Date.now()) {
    S.notice = notice;
    broadcastCheckedAt = checkedAt;
    broadcastRevision++;
    noticeTick();
}

async function syncStoreBroadcast() {
    if (S.busy || Date.now() - broadcastCheckedAt < 6e4) return;
    const scope = apiScope();
    if (broadcastRequest?.epoch === scope.epoch) return;
    broadcastRequest = scope;
    const revision = broadcastRevision;
    broadcastCheckedAt = Date.now();
    try {
        const result = await request("/list");
        if (!S.busy && apiScopeCurrent(scope) && revision === broadcastRevision && result && Object.hasOwn(result, "notice")) {
            setStoreBroadcast(noticeOfList(result), broadcastCheckedAt);
        }
    } catch {} finally {
        if (broadcastRequest === scope) broadcastRequest = null;
    }
}

function noticeTick() {
    try {
        const n = noticeVisible();
        const key = n ? JSON.stringify([ n.id, n.text ]) : "";
        if (key !== visibleBroadcastKey) {
            visibleBroadcastKey = key;
            window.dispatchEvent(new Event("yw-store-broadcast"));
        }
        const card = bannerHost();
        if (!card || !card.parentNode) return;
        let el = $("#yws-noticebanner");
        if (!n) {
            if (el) el.remove();
            return;
        }
        if (!el) {
            el = document.createElement("div");
            el.id = "yws-noticebanner";
            el.className = "yws-banner yws-banner-notice";
            el.setAttribute("role", "status");
            const next = $("#yws-banner");
            if (next && next.parentNode === card.parentNode) card.parentNode.insertBefore(el, next); else card.parentNode.insertBefore(el, card);
            el.onclick = ev => {
                const t = ev.target.closest("[data-act]");
                if (!t) return;
                if (t.getAttribute("data-act") === "notice-ack") noticeAck();
            };
        }
        const txt = n.text;
        const tEl = el.querySelector(".yws-banner-txt");
        if (tEl && tEl.textContent === txt && el.dataset.ywsNoticeId === String(n.id)) return;
        el.innerHTML = '<span class="yws-banner-txt">' + esc(txt) + "</span>" + '<button class="yws-btn yws-mini yws-notice-ack" data-act="notice-ack" title="不再显示这一条（本机记住；作者下次推新公告还会提醒）">已阅</button>';
        el.dataset.ywsNoticeId = String(n.id);
        applyAutoInk(el);
    } catch (e) {
        warn("公告横幅画不出来（不影响别的）", e);
    }
}

function checkStats() {
    const backendScope = apiScope();
    const listVersion = Number(S.listVersion) || 0;
    api.stats(getSettings().readVersion).then(st => {
        if (!apiScopeCurrent(backendScope)) return;
        S.stats = Object.assign({
            total: st.total || 0,
            official: st.official || 0,
            mine: st.mine || 0,
            unread: st.unread || 0
        }, statsNewFields(st));
        const serverVersion = Number(st.version) || 0;
        S.version = serverVersion || S.version;
        if (listVersion > 0 && serverVersion > listVersion && !S.busy) {
            void refresh(true);
            return;
        }
        try {
            secSeenInit();
            offiSyncSeen();
        } catch (e) {
            warn('建"看过了"的本机账没成（角标先不显示，下次刷新再来）', e);
        }
        try {
            myReadInit();
        } catch (e) {}
        void loadAwin(true);
        bannerTick();
        updateCardTitle();
        renderAll();
        noticeTick();
    }).catch(() => {});
}

function parseColor(s) {
    const t = String(s == null ? "" : s).trim();
    if (!t) return null;
    let m = t.match(/^rgba?\(([^)]+)\)$/i);
    if (m) {
        const p = m[1].split(/[,\/\s]+/).filter(x => x !== "").map(x => parseFloat(x));
        return p.length >= 3 && p.slice(0, 3).every(Number.isFinite) ? {
            r: p[0],
            g: p[1],
            b: p[2],
            a: p.length > 3 && Number.isFinite(p[3]) ? p[3] : 1
        } : null;
    }
    m = t.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/i);
    if (m) return {
        r: +m[1] * 255,
        g: +m[2] * 255,
        b: +m[3] * 255,
        a: m[4] === undefined ? 1 : +m[4]
    };
    m = t.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m) {
        const h = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1];
        return {
            r: parseInt(h.slice(0, 2), 16),
            g: parseInt(h.slice(2, 4), 16),
            b: parseInt(h.slice(4, 6), 16),
            a: 1
        };
    }
    return null;
}

const _over = (fg, bg) => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
    a: 1
});

const _lum = c => {
    const f = v => {
        v /= 255;
        return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
    };
    return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b);
};

const _ratio = (a, b) => {
    const L1 = _lum(a), L2 = _lum(b);
    return (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
};

const _mix = (a, b, t) => ({
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
    a: 1
});

const _css = c => "rgb(" + Math.round(c.r) + "," + Math.round(c.g) + "," + Math.round(c.b) + ")";

const _surfaceThemes = new WeakMap;

let _themeColorContext = null;

function readThemeColor(value) {
    const usual = value.includes("%") ? null : parseColor(value);
    if (usual || !value || !window.CSS?.supports("color", value)) return usual;
    if (!_themeColorContext) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        _themeColorContext = canvas.getContext("2d", {
            willReadFrequently: true
        });
    }
    const ctx = _themeColorContext;
    if (!ctx) return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = value;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return {
        r: r,
        g: g,
        b: b,
        a: a / 255
    };
}

function applyReadableSurface(root) {
    const style = getComputedStyle(root);
    const cc = root.closest?.("#ywcc-root") || (root.dataset?.ywccSkin ? root : null);
    if (cc) {
        const ccSkin = cc.dataset?.ywccSkin || "B";
        const ccTheme = cc.dataset?.ywccTheme || "light";
        const surfTok = style.getPropertyValue("--ywcc-surface").trim();
        const key = "ywcc|" + ccSkin + "|" + ccTheme + "|" + surfTok;
        if (_surfaceThemes.get(root) === key) return;
        const parsed = readThemeColor(surfTok);
        const fb = ccTheme === "dark" ? { r: 15, g: 20, b: 36, a: 1 } : { r: 239, g: 243, b: 251, a: 1 };
        root.style.setProperty("--yws-readable-surface", _css(parsed || fb));
        _surfaceThemes.set(root, key);
        return;
    }
    const tintToken = style.getPropertyValue("--SmartThemeBlurTintColor").trim();
    const inkToken = style.getPropertyValue("--SmartThemeBodyColor").trim();
    const key = inkToken + "|" + tintToken;
    if (_surfaceThemes.get(root) === key) return;
    const tint = readThemeColor(tintToken);
    const ink = readThemeColor(inkToken) || {
        r: 220,
        g: 220,
        b: 215,
        a: 1
    };
    const night = {
        r: 23,
        g: 24,
        b: 28,
        a: 1
    };
    const day = {
        r: 246,
        g: 245,
        b: 247,
        a: 1
    };
    const neutral = _ratio(ink, night) >= _ratio(ink, day) ? night : day;
    const tinted = tint ? _over(tint, neutral) : neutral;
    let surface = tinted;
    for (let step = 1; step <= 8 && _ratio(_over(ink, surface), surface) < 6; step++) {
        surface = _mix(tinted, neutral, step / 8);
    }
    root.style.setProperty("--yws-readable-surface", _css(surface));
    _surfaceThemes.set(root, key);
}

const _INK_TOKENS = [ "--yws-txt", "--yws-txt-2", "--yws-txt-3", "--yws-txt-seen", "--yws-title-seen", "--yws-seal-ink", "--yws-accent-ink", "--yws-gold-ink", "--yws-ok-ink", "--yws-warn-ink", "--yws-bad-ink", "--yws-old-ink", "--yws-new-ink", "--yws-dl-old", "--yws-dl-add" ];

const _INK_DECOR = ".ywpu-grp:not(.ywpu-on):not(.ywpu-grp-act)";

const _inkStates = new WeakMap;

let _inkLog = "";

const _cssa = (c, a) => "rgba(" + Math.round(c.r) + "," + Math.round(c.g) + "," + Math.round(c.b) + "," + (a >= .999 ? 1 : Math.round(a * 1e3) / 1e3) + ")";

function _inkSolve(base, alpha, op, pairs, need, safe) {
    const o = op > 0 && op < 1.0001 ? op : 1;
    const hit = (c, a) => pairs.every(p => _ratio(_over({
        r: c.r,
        g: c.g,
        b: c.b,
        a: Math.min(1, a) * o
    }, p.bg), p.bg) >= (p.need || need) + (safe == null ? .35 : safe));
    if (hit(base, alpha)) return {
        c: base,
        a: alpha,
        pushed: 0
    };
    for (let a = Math.min(1, alpha + .02); a <= 1.0001; a += .02) if (hit(base, a)) return {
        c: base,
        a: Math.min(1, a),
        pushed: 0
    };
    for (const target of [ {
        r: 255,
        g: 255,
        b: 255,
        a: 1
    }, {
        r: 0,
        g: 0,
        b: 0,
        a: 1
    } ]) {
        for (let t = .04; t <= 1.0001; t += .04) {
            const c = _mix(base, target, Math.min(1, t));
            if (hit(c, 1)) return {
                c: c,
                a: 1,
                pushed: Math.min(1, t)
            };
        }
    }
    const dark = pairs.reduce((s, p) => s + _lum(p.bg), 0) / (pairs.length || 1) < .42;
    return {
        c: dark ? {
            r: 255,
            g: 255,
            b: 255,
            a: 1
        } : {
            r: 0,
            g: 0,
            b: 0,
            a: 1
        },
        a: 1,
        pushed: 1,
        failed: true
    };
}

function applyAutoInk(root, skip, force) {
    try {
        if (!root || !root.isConnected) return;
        applyReadableSurface(root);
        const st = _inkStates.get(root) || {
            key: "",
            vars: [],
            els: []
        };
        _inkStates.set(root, st);
        const cs0 = getComputedStyle(root);
        const seenEls = root.querySelectorAll(".yws-seen");
        const seenSig = function() {
            const ids = [];
            for (const e of seenEls) ids.push(String(e.getAttribute("data-id") || "?"));
            return seenEls.length + ":" + ids.join(",");
        }();
        const foldSig = function() {
            const bits = [];
            for (const d of root.querySelectorAll("details.yws-secdet")) bits.push(d.open ? "1" : "0");
            return bits.join("");
        }();
        const ccHost = root.closest?.("#ywcc-root") || (root.dataset?.ywccSkin ? root : null);
        const key = [ String(S.view), root.clientWidth, root.querySelectorAll("*").length, ccHost?.dataset?.ywccSkin || "", ccHost?.dataset?.ywccTheme || "", cs0.getPropertyValue("--SmartThemeBodyColor").trim(), cs0.getPropertyValue("--SmartThemeBlurTintColor").trim(), cs0.getPropertyValue("--SmartThemeQuoteColor").trim(), cs0.getPropertyValue("--yws-txt").trim(), cs0.getPropertyValue("--yws-accent").trim(), cs0.getPropertyValue("--yws-readable-surface").trim(), seenSig, foldSig ].join("|");
        if (!force && key === st.key && st.els.every(e => e.isConnected) && st.vars.every(v => root.style.getPropertyValue(v))) return;
        st.key = key;
        for (const v of st.vars) root.style.removeProperty(v);
        st.vars = [];
        for (const e of st.els) if (e.isConnected) e.style.removeProperty("color");
        st.els = [];
        const probe = document.createElement("span");
        probe.style.cssText = "position:absolute;left:-9999px;top:0;width:0;height:0;pointer-events:none";
        root.appendChild(probe);
        const log = [];
        for (let round = 0; round < 3; round++) {
            const byColor = new Map;
            for (const t of _INK_TOKENS) {
                probe.style.color = "";
                probe.style.color = "var(" + t + ")";
                const s = getComputedStyle(probe).color;
                const c = parseColor(s);
                if (!c) continue;
                const row = byColor.get(s) || {
                    list: [],
                    base: c
                };
                row.list.push(t);
                byColor.set(s, row);
            }
            const stackCache = new WeakMap;
            const stackOf = n => {
                if (!n || n.nodeType !== 1) return {
                    base: null,
                    list: []
                };
                const hit = stackCache.get(n);
                if (hit) return hit;
                const own = parseColor(getComputedStyle(n).backgroundColor);
                const up = n.parentElement ? stackOf(n.parentElement) : {
                    base: null,
                    list: []
                };
                let out;
                if (up.base) out = {
                    base: up.base,
                    list: own && own.a > 0 ? up.list.concat([ own ]) : up.list
                }; else if (own && own.a >= .999) out = {
                    base: own,
                    list: []
                }; else out = {
                    base: null,
                    list: own && own.a > 0 ? up.list.concat([ own ]) : up.list
                };
                stackCache.set(n, out);
                return out;
            };
            const bgOf = el => {
                const s = stackOf(el);
                let out = s.base || {
                    r: 255,
                    g: 255,
                    b: 255,
                    a: 1
                };
                for (const l of s.list) out = _over(l, out);
                return out;
            };
            const groups = new Map;
            for (const el of root.querySelectorAll("*")) {
                if (el === probe || el.tagName === "STYLE" || el.tagName === "SCRIPT") continue;
                if (skip && el.closest(skip)) continue;
                let hasText = false;
                for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim()) {
                    hasText = true;
                    break;
                }
                if (!hasText) continue;
                const rc = el.getBoundingClientRect();
                if (rc.height <= 0 || rc.width <= 0) continue;
                const cs = getComputedStyle(el);
                if (cs.visibility === "hidden" || cs.display === "none") continue;
                const c = parseColor(cs.color);
                if (!c) continue;
                const op = +(parseFloat(cs.opacity) || 1);
                if (c.a * op < .02) continue;
                const a = Math.max(.001, c.a * op);
                const bg = bgOf(el);
                const need = el.closest(_INK_DECOR) || el.disabled || el.getAttribute && el.getAttribute("disabled") != null ? 3 : 4.5;
                const ct = _ratio(_over({
                    r: c.r,
                    g: c.g,
                    b: c.b,
                    a: a
                }, bg), bg);
                const margin = ct - need;
                const gk = cs.color + "@" + a.toFixed(3) + "#" + op.toFixed(3);
                const g = groups.get(gk) || {
                    color: cs.color,
                    base: {
                        r: c.r,
                        g: c.g,
                        b: c.b,
                        a: 1
                    },
                    alpha: c.a,
                    op: op,
                    n: 0,
                    pairs: [],
                    els: [],
                    margin: 99,
                    worst: null
                };
                g.n++;
                g.els.push(el);
                if (g.pairs.length < 24 && !g.pairs.some(p => Math.round(_lum(p.bg) * 200) === Math.round(_lum(bg) * 200) && p.need === need)) g.pairs.push({
                    bg: bg,
                    need: need
                });
                if (margin < g.margin) {
                    g.margin = margin;
                    g.worst = {
                        bg: bg,
                        ct: ct,
                        el: el,
                        need: need,
                        txt: (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 18)
                    };
                }
                groups.set(gk, g);
            }
            let touched = 0;
            for (const g of groups.values()) {
                const need = g.worst ? g.worst.need : 4.5;
                const tok = byColor.get(g.color) || null;
                if (g.margin >= 0) continue;
                const useTok = tok && g.op >= .999;
                const base = useTok ? tok.base : g.base;
                const alpha = useTok ? tok.base.a || 1 : g.alpha;
                const sv = _inkSolve(base, alpha, g.op, g.pairs, need);
                const css = _cssa(sv.c, sv.a);
                if (useTok) {
                    for (const v of tok.list) {
                        root.style.setProperty(v, css);
                        st.vars.push(v);
                    }
                    log.push(tok.list[0] + " " + g.worst.ct.toFixed(2) + "→" + _ratio(_over({
                        r: sv.c.r,
                        g: sv.c.g,
                        b: sv.c.b,
                        a: Math.min(1, sv.a) * (g.op < 1 ? g.op : 1)
                    }, g.worst.bg), g.worst.bg).toFixed(2) + "（" + g.n + " 处）");
                } else {
                    for (const el of g.els) {
                        el.style.setProperty("color", css);
                        if (!st.els.includes(el)) st.els.push(el);
                    }
                    log.push("元素级[" + (g.worst && g.worst.el ? String(g.worst.el.className || g.worst.el.tagName).split(" ")[0] : "?") + "]「" + (g.worst ? g.worst.txt : "") + "」" + g.worst.ct.toFixed(2) + "→" + need + (sv.failed ? "（★这一档主题做不到，已推到极限）" : ""));
                }
                touched++;
            }
            if (!touched) break;
        }
        probe.remove();
        const line = log.length ? "[条目商店] 自动取色（R7）：" + log.join("；") : "";
        if (line && line !== _inkLog) {
            _inkLog = line;
            console.log(line);
        }
        if (!line) _inkLog = "";
    } catch (e) {
        warn("自动取色算不出来（照主题原色显示，不影响功能）", e);
    }
}

const STORE_NAV_UI = {
    zh: {
        mine: "我的",
        mineUp: "我的上传",
        rep: "回复我的"
    },
    en: {
        mine: "Mine",
        mineUp: "My Uploads",
        rep: "Replies to Me"
    },
    ko: {
        mine: "내 것",
        mineUp: "내 업로드",
        rep: "내게 온 답글"
    }
};

function storeLang() {
    try {
        const bag = extension_settings && extension_settings["kimi_reasoning_injector"];
        const l = String(bag && bag.language || "");
        return STORE_NAV_UI[l] ? l : "zh";
    } catch (e) {
        return "zh";
    }
}

const STORE_AWIN_UI = {
    zh: {
        t: "免审",
        pend: n => "（" + n + "待审）",
        off: "当前：关着",
        on: "当前：开着",
        onBtn: "开启免审",
        offBtn: "关闭免审",
        old: "这台后端还没有「免审」这个功能（先把后台升级到新版）",
        nokey: "这台后端不认你的审核密钥 ⇒ 免审开不了（密钥在「📤 我的 → 🔌 连接」里）",
        okOn: "免审开了。",
        okOff: "免审关了。"
    },
    en: {
        t: "Auto-approve",
        pend: n => " (" + n + " pending)",
        off: "Now: off",
        on: "Now: on",
        onBtn: "Turn on",
        offBtn: "Turn off",
        old: "This backend does not have auto-approve yet (update the backend first)",
        nokey: "This backend does not accept your review key, so auto-approve cannot be used (key lives in “Mine → Connect”)",
        okOn: "Auto-approve is on.",
        okOff: "Auto-approve is off."
    },
    ko: {
        t: "자동 승인",
        pend: n => " (" + n + "건 대기)",
        off: "현재: 꺼짐",
        on: "현재: 켜짐",
        onBtn: "켜기",
        offBtn: "끄기",
        old: "이 백엔드에는 아직 자동 승인 기능이 없습니다 (백엔드를 먼저 업데이트하세요)",
        nokey: "이 백엔드가 검토 키를 인정하지 않아 자동 승인을 쓸 수 없습니다 (키는 “내 것 → 연결”에)",
        okOn: "자동 승인을 켰습니다.",
        okOff: "자동 승인을 껐습니다."
    }
};

const awinT = () => STORE_AWIN_UI[storeLang()] || STORE_AWIN_UI.zh;

function pendNavN() {
    if (!String(getSettings().reviewKey || "").trim()) return 0;
    const a = S.awin;
    if (!a || a.miss) return 0;
    return Math.max(0, Number(a.pendN) || 0);
}

function setOffiOpen(v, persist) {
    S.offiOpen = v === null || v === undefined ? null : !!v;
    if (persist) {
        const s = getSettings();
        s.offiFold = S.offiOpen;
        saveSettings();
    }
}

function setUserOpen(v, persist) {
    S.userOpen = v === null || v === undefined ? null : !!v;
    if (persist) {
        const s = getSettings();
        s.userFold = S.userOpen;
        saveSettings();
    }
}

function myCardIds() {
    const out = new Set;
    for (const c of getSettings().creds || []) if (c && c.id) out.add(String(c.id));
    return out;
}

function secReadBag(which) {
    const s = getSettings();
    const k = which === "play" ? "playRead" : which === "wish" ? "wishRead" : "userRead";
    if (!s[k] || typeof s[k] !== "object" || Array.isArray(s[k])) s[k] = {};
    return s[k];
}

function offiSyncSeen() {
    const nums = bannerNums(S.stats, S.cards, getSettings());
    if (!nums.fromServer || (Number(nums.official) || 0) > 0) return false;
    const s = getSettings();
    s.offiRead = s.offiRead || {};
    let ch = false;
    for (const c of offiLit()) {
        const id = String(c.id);
        if (revOf(c) > (Number(s.offiRead[id]) || 0)) {
            s.offiRead[id] = revOf(c);
            ch = true;
        }
    }
    for (const c of (S.cards || []).filter(x => x && x.official && isPlayCard(x))) {
        const bag = secReadBag("play");
        const id = String(c.id);
        if (revOf(c) > (Number(bag[id]) || 0)) {
            bag[id] = revOf(c);
            ch = true;
        }
    }
    for (const c of (S.cards || []).filter(x => x && x.official && isWishCard(x))) {
        const bag = secReadBag("wish");
        const id = String(c.id);
        if (revOf(c) > (Number(bag[id]) || 0)) {
            bag[id] = revOf(c);
            ch = true;
        }
    }
    if (ch) saveSettings();
    return ch;
}

function secSeenInit() {
    const s = getSettings();
    if (Number(s.secSeenInit) >= 2) return false;
    if (!S.loaded || S.cached || S.cardsStale) return false;
    s.secSeenInit = 2;
    const st = S.stats || {};
    const nU = Math.max(0, Number(st.unreadUser) || 0);
    const mine = myCardIds();
    const others = (S.cards || []).filter(c => !c.official && !mine.has(String(c.id)) && c.announce !== false && !isWishCard(c)).slice().sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    for (const c of nU > 0 ? others.slice(nU) : others) {
        const kk = String(c.kind);
        const bag = secReadBag(kk === "ywp-wish" ? "wish" : kk === "ywp-play" ? "play" : "user");
        bag[String(c.id)] = revOf(c);
    }
    saveSettings();
    return true;
}

function repFloors() {
    const bag = getSettings().cmMine || {};
    const map = new Map;
    for (const card of Object.keys(bag)) {
        const row = bag[card] || {};
        for (const id of Object.keys(row)) {
            const it = row[id] || {};
            const floor = String(it.floor || id);
            const key = String(card) + "|" + floor;
            const hit = map.get(key) || {
                card: String(card),
                floor: floor,
                ids: new Set,
                at: 0
            };
            hit.ids.add(String(id));
            hit.at = Math.max(hit.at, Number(it.at) || 0);
            map.set(key, hit);
        }
    }
    return [ ...map.values() ].sort((a, b) => b.at - a.at).slice(0, REP_FLOORS);
}

async function repScan(opt) {
    const backendScope = apiScope();
    const o = opt || {};
    if (S.rep.busy) return false;
    const floors = repFloors();
    if (!floors.length) {
        S.rep.items = [];
        S.rep.err = "";
        S.rep.at = Date.now();
        repBannerTick();
        if (S.view === "mine" && S.mySeg === "rep") repaintRepList();
        return true;
    }
    if (!o.force && Date.now() - (Number(S.rep.at) || 0) < REP_SCAN_MS) return false;
    if (S.online === false && !(o && o.retry)) {
        S.rep.err = "离线：连不上商店 —— 「回复我的」这一页暂时拉不到。尝试切换节点。";
        repBannerTick();
        return false;
    }
    S.rep.busy = true;
    try {
        const found = [];
        const seen = new Set;
        for (const f of floors) {
            const r = await api.commentThread(f.floor, 1, REP_LIMIT);
            if (!apiScopeCurrent(backendScope)) return;
            for (const it of r && r.items || []) {
                if (!it || !it.id || it.deleted) continue;
                const tgt = String(it.replyTo || it.parent || "");
                if (!tgt || !f.ids.has(tgt)) continue;
                if (seen.has(String(it.id))) continue;
                seen.add(String(it.id));
                found.push(Object.assign({}, it, {
                    card: String(it.card || f.card),
                    myId: tgt,
                    floor: f.floor
                }));
            }
        }
        found.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
        S.rep.items = found;
        S.rep.err = "";
        S.rep.at = Date.now();
    } catch (e) {
        if (!apiScopeCurrent(backendScope)) return;
        const st = Number(e && e.status) || 0;
        S.rep.err = st ? "「回复我的」拉不到：" + String(e && e.message || e) + " → " + nextStepOf(st) : "连不上商店 —— 「回复我的」这一页暂时拉不到，过一会儿点上面的刷新再试。";
        warn("扫「回复我的」失败", e);
    } finally {
        if (!apiScopeCurrent(backendScope)) return;
        S.rep.busy = false;
    }
    repBannerTick();
    if (S.view === "mine" && S.mySeg === "rep") repaintRepList();
    return true;
}

const repReadBag = () => {
    const s = getSettings();
    return s.cmRead && typeof s.cmRead === "object" && !Array.isArray(s.cmRead) ? s.cmRead : s.cmRead = {};
};

function repIsRead(card, id) {
    const b = repReadBag()[String(card || "")];
    return !!(b && b[String(id || "")]);
}

function repMarkRead(card, id) {
    const k = String(card || ""), c = String(id || "");
    if (!k || !c) return false;
    const bag = repReadBag();
    const row = bag[k] || (bag[k] = {});
    row[c] = Date.now();
    const keys = Object.keys(row);
    if (keys.length > 200) {
        keys.sort((a, b) => (Number(row[a]) || 0) - (Number(row[b]) || 0));
        for (const k2 of keys.slice(200)) delete row[k2];
    }
    saveSettings();
    return true;
}

const repUnreadItems = () => (S.rep.items || []).filter(it => it && !repIsRead(it.card, it.id));

const repUnreadCount = () => repUnreadItems().length;

const repBannerText = n => "💬 你收到 " + numOf(n) + " 条回复，要去看看吗";

function repBannerTick() {
    try {
        const card = bannerHost();
        if (!card || !card.parentNode) return;
        let el = $("#yws-repbanner");
        const n = repUnreadCount();
        if (!n || S.repLater) {
            if (el) el.remove();
            return;
        }
        if (!el) {
            el = document.createElement("div");
            el.id = "yws-repbanner";
            el.className = "yws-banner yws-banner-rep";
            el.setAttribute("role", "status");
            const prev = $("#yws-banner");
            if (prev && prev.parentNode === card.parentNode) prev.parentNode.insertBefore(el, prev.nextSibling); else card.parentNode.insertBefore(el, card);
            el.onclick = ev => {
                const t = ev.target.closest("[data-act]");
                if (!t) return;
                const a = t.getAttribute("data-act");
                if (a === "rep-banner-go") repBannerGo(); else if (a === "rep-banner-later") {
                    S.repLater = true;
                    repBannerTick();
                }
            };
        }
        el.innerHTML = '<span class="yws-banner-txt">' + esc(repBannerText(n)) + "</span>" + '<button class="yws-btn yws-primary yws-mini" data-act="rep-banner-go">去看看</button>' + '<button class="yws-btn yws-mini" data-act="rep-banner-later" title="先不看（下次打开商店还会提醒 —— 只有点了「已读」才真的不再提醒）">稍后</button>';
        el.dataset.ywsRep = String(n);
        applyAutoInk(el);
    } catch (e) {
        warn("回复通知画不出来（不影响别的）", e);
    }
}

function repBannerGo() {
    const it = repUnreadItems()[0];
    if (!it) {
        repBannerTick();
        return false;
    }
    repMarkRead(it.card, it.id);
    S.repLater = false;
    repBannerTick();
    S.mySeg = "rep";
    return repJump("see", it);
}

const hexColorOk = v => /^#[0-9a-f]{6}$/i.test(String(v == null ? "" : v).trim());

const hexColorOf = v => hexColorOk(v) ? String(v).trim().toLowerCase() : "";

function myColorsNow() {
    const s = getSettings() || {};
    return {
        nameColor: hexColorOf(s.myNameColor),
        avColor: hexColorOf(s.avColor)
    };
}

let _profLast = "";

const PROF_PUSH_DEBOUNCE_MS = 400;

let _profTimer = 0;

let _profUserEdit = false;

function pushMyProfileSoon() {
    _profUserEdit = true;
    if (_profTimer) clearTimeout(_profTimer);
    _profTimer = setTimeout(() => {
        _profTimer = 0;
        void pushMyProfile();
    }, PROF_PUSH_DEBOUNCE_MS);
}

function pushMyProfileNow() {
    if (_profTimer) {
        clearTimeout(_profTimer);
        _profTimer = 0;
    }
    _profUserEdit = true;
    return pushMyProfile();
}

function pushMyProfile() {
    const c = myColorsNow();
    const sig = c.nameColor + "|" + c.avColor;
    if (sig === _profLast) return Promise.resolve();
    if (!hasOwnerId()) return Promise.resolve();
    _profLast = sig;
    return api.profileSet(c).then(() => {
        _profUserEdit = false;
    }).catch(e => {
        _profLast = "";
        warn('把名字颜色/头像底色同步到服务端失败（只影响"别人看到的最新颜色"，你本机照样生效）', e);
        if (_profUserEdit) {
            _profUserEdit = false;
            toast("warning", "颜色已经存在本机、你自己看到的是对的；但同步到云端失败（" + String(e && e.message || "网络错误") + "）—— 别人那边还是旧色，过一会儿再改一次就会补上。");
        }
    });
}

function pullMyProfile() {
    const backendScope = apiScope();
    if (S.profTried) return Promise.resolve();
    S.profTried = true;
    if (!hasOwnerId()) return Promise.resolve();
    return api.profileGet().then(r => {
        if (!apiScopeCurrent(backendScope)) return;
        const nc = hexColorOf(r && r.nameColor);
        const av = hexColorOf(r && r.avColor);
        const hasRec = !!(r && String(r.at || "").trim());
        if (!nc && !av) {
            if (!hasRec) {
                const mine0 = myColorsNow();
                if (mine0.nameColor || mine0.avColor) void pushMyProfile();
            }
            return;
        }
        const s = getSettings();
        const mine = myColorsNow();
        let filled = false;
        if (nc && !mine.nameColor) {
            s.myNameColor = nc;
            filled = true;
        }
        if (av && !mine.avColor) {
            s.avColor = av;
            filled = true;
        }
        if (filled) {
            saveSettings();
            repaintComments();
            syncMyColorRow();
            renderAll();
        }
        const now = myColorsNow();
        if (now.nameColor === nc && now.avColor === av) _profLast = now.nameColor + "|" + now.avColor; else void pushMyProfile();
    }).catch(e => {
        warn('读服务端那份"我的颜色"失败（用本机值，界面不受影响）', e);
    });
}

function afterStitched(cardId, name, snap) {
    try {
        const id = String(cardId || "");
        if (!id) return false;
        const card = S.cards.find(c => String(c.id) === id) || null;
        const st = getSettings().stitched || (getSettings().stitched = {});
        const prev = st[id] || null;
        const snapRev = Math.max(0, Number(snap && snap.rev) || 0);
        const snapFp = String(snap && snap.fp || "");
        const verified = snapRev > 0;
        const revNow = verified ? snapRev : card ? revOf(card) : Number(prev && prev.rev) > 0 ? Number(prev.rev) : 0;
        const fpNow = verified ? snapFp : card && card.fp ? String(card.fp) : String(prev && prev.fp || "");
        const hist = Array.isArray(prev && prev.hist) ? prev.hist.slice(-19) : [];
        hist.push({
            at: Date.now(),
            rev: revNow,
            name: String(name || "")
        });
        st[id] = {
            at: Date.now(),
            name: String(name || ""),
            fp: fpNow,
            rev: revNow,
            verified: verified,
            hist: hist.slice(-20),
            kept: Math.max(0, Number(snap?.kept) || 0)
        };
        saveSettings();
        emitOfficialUpdate(true);
        S.notes = [ st[id].kept ? "已处理：" + String(name || "") + "（保留或跳过 " + st[id].kept + " 项）" : "已缝入：" + String(name || "") ];
        S.lastSaved = String(name || "");
        api.sew(id).then(() => {
            if (card) card.sews = (card.sews || 0) + 1;
        }).catch(() => {});
        S.view = "main";
        S.openId = "";
        S.cardView = null;
        S.openRows = {};
        markRead();
        renderAll();
        refresh(true);
        console.log("[条目商店] 已缝入「" + name + "」（卡片 " + id + "）——预设是更新器写的，这里只记账");
        return true;
    } catch (e) {
        warn("缝入记账失败（预设已经写好了，不影响）", e);
        return false;
    }
}

async function loadAwin(silent) {
    const backendScope = apiScope();
    if (!String(getSettings().reviewKey || "").trim()) {
        S.awin = null;
        updateCardTitle();
        return null;
    }
    try {
        const r = await api.reviewAutoGet();
        if (!apiScopeCurrent(backendScope)) return;
        S.awin = {
            on: r.on === true,
            pendN: Math.max(0, Number(r.pendingTotal) || 0),
            gotAt: Date.now(),
            miss: false,
            err: 0
        };
    } catch (e) {
        if (!apiScopeCurrent(backendScope)) return;
        const st = Number(e && e.status || 0);
        S.awin = {
            on: false,
            gotAt: Date.now(),
            miss: true,
            err: st,
            pendN: S.awin && Number(S.awin.pendN) || 0
        };
        if (!silent && st && st !== 403 && st !== 404 && st !== 405) warn("问免审开关没成功（" + st + "）", e);
    }
    updateCardTitle();
    return S.awin;
}

function officialListReady() {
    return !!(S.loaded && !S.cached && !S.cardsStale && !S.lastErr && S.online !== false);
}

function officialStitchedDone(c) {
    const rec = stitchedRec(c && c.id);
    if (!rec) return false;
    if (rec.verified === false) return false;
    const cardRev = revOf(c);
    const recRev = Number(rec.rev) || 0;
    if (recRev > 0) return recRev >= cardRev;
    const recFp = String(rec.fp || "");
    const cardFp = String(c && c.fp || "");
    if (recFp && cardFp) return recFp === cardFp;
    const hist = Array.isArray(rec.hist) ? rec.hist : [];
    for (let i = hist.length - 1; i >= 0; i--) {
        const r = Number(hist[i] && hist[i].rev) || 0;
        if (r > 0) return r >= cardRev;
    }
    return false;
}

function officialPatchCards() {
    return (S.cards || []).filter(c => c && c.official && (String(c.kind) === "ywp-entry" || String(c.kind) === "ywp-patch"));
}

function computeOfficialNotice(pending, ready) {
    if (!pending.length) return {
        pending: false,
        ready: ready,
        pendingCount: 0
    };
    const c = pending[0];
    const notes = pending.map(card => [ mdPlain(card.title), mdPlain(card.why) ].map(text => text.replace(/\s+/g, " ").trim()).filter(Boolean).join(" · ")).filter(Boolean);
    return {
        pending: true,
        ready: ready,
        cardId: String(c.id),
        rev: revOf(c),
        pendingCount: pending.length,
        notes: notes
    };
}

function getOfficialUpdateNotice() {
    const ready = officialListReady();
    if (ready) S.officialNotice = officialPatchCards().sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    const pending = (S.officialNotice || []).filter(card => !officialStitchedDone(card));
    return computeOfficialNotice(pending, ready);
}

function emitOfficialUpdate(force) {
    const n = getOfficialUpdateNotice();
    const sig = JSON.stringify([ !!n.pending, !!n.ready, String(n.cardId || ""), Number(n.rev) || 0 ]);
    if (!force && sig === S.officialNoticeSig) return n;
    S.officialNoticeSig = sig;
    try {
        if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
            const CE = typeof CustomEvent !== "undefined" ? CustomEvent : window.CustomEvent || null;
            if (CE) window.dispatchEvent(new CE("yw-store-official-update", {
                detail: n
            }));
        }
    } catch (e) {
        warn("广播官方更新提醒失败（不影响商店）", e);
    }
    return n;
}

async function readFullPack(id) {
    const r = await api.pack(id);
    if (!r || !r.pack) throw new Error("服务端没给全文");
    return r.pack;
}

function registerStoreApiPortal() {
    try {
        window.__ywStoreApi = {
            base: STORE_API,
            apiBase: apiBaseOf,
            apiEpoch: () => Number(S.apiEpoch) || 0,
            list: () => api.list(0),
            pack: id => readFullPack(id),
            stitched: (cardId, name, snap) => afterStitched(cardId, name, snap),
            bases: () => api.bases(),
            basePack: ver => api.basePack(ver)
        };
    } catch (e) {
        warn("注册云端数据入口失败", e);
    }
}
export {
    STORE_API, backupApiOf, apiBaseOf, apiScope, apiScopeCurrent, TIMEOUT, getSettings, saveSettings, S, $, esc, mdPlain, numOf, toast, warn, CLIENT_KEY, _client, clientId, OWNER_KEY, cleanOwner, ownerOk, OWNER_SAFE, _owner, ownerId, hasOwnerId, revOf, stitchedRec, cardHasUpdate, updSeenBag, offiNewCards, isWishCard, offiLit, nextStepOf, api, PLAY_CACHE_MAX, saveCache, loadCache, CACHE_KEY, refresh, checkStitched, unreadInfo, markRead, cardHost, updateCardTitle, myNewEntries, myReadInit, bannerNums, bannerText, bannerClass, bannerTick, bannerDone, noticeShape, noticeOfList, noticeVisible, noticeAck, setStoreBroadcast, noticeTick, checkStats, parseColor, _over, _lum, _ratio, _mix, _css, applyReadableSurface, _cssa, _inkSolve, applyAutoInk, STORE_NAV_UI, storeLang, awinT, setOffiOpen, setUserOpen, myCardIds, secReadBag, offiSyncSeen, secSeenInit, repFloors, repScan, repIsRead, repMarkRead, repUnreadItems, repUnreadCount, repBannerText, repBannerTick, hexColorOf, myColorsNow, pushMyProfileSoon, pushMyProfile, pullMyProfile, afterStitched, loadAwin, getOfficialUpdateNotice, readFullPack, registerStoreApiPortal, ackStoreBroadcast, getStoreBroadcast, syncStoreBroadcast
};
