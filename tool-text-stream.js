/* Streaming JSON and SSE parsing adapted from ken050210/vertex-streaming-anti-truncation.
MIT License

Copyright (c) 2026 ken050210 and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

class ContentDecoder {
    constructor(field = "content") {
        this.field = field;
        this.maxKeyLength = Math.max(32, field.length + 1);
        this.stack = [];
        this.mode = 'normal';
        this.rootStarted = false;
        this.complete = false;
        this.invalid = false;
        this.found = false;
        this.closedContent = false;
        this.high = '';
    }
    fail() { this.invalid = true; }
    valueDone() {
        const parent = this.stack[this.stack.length - 1];
        if (parent) parent.state = 'commaOrEnd';
        else this.complete = true;
    }
    emitChar(ch) {
        if (this.stringKind === 'key') {
            if (this.key.length < this.maxKeyLength) this.key += ch;
            return;
        }
        if (this.stringKind !== 'content') return;
        const code = ch.charCodeAt(0);
        if (this.high) {
            this.out += this.high;
            this.high = '';
            if (code >= 0xdc00 && code <= 0xdfff) { this.out += ch; return; }
        }
        if (code >= 0xd800 && code <= 0xdbff) this.high = ch;
        else this.out += ch;
    }
    startValue(ch, content) {
        if (content) {
            if (this.found || ch !== '"') { this.fail(); return; }
            this.found = true;
        }
        if (ch === '"') {
            this.mode = 'string';
            this.stringKind = content ? 'content' : 'value';
            this.escape = false;
            this.hex = null;
        } else if (ch === '{' || ch === '[') {
            if (this.stack.length >= 64) { this.fail(); return; }
            this.stack.push({ type: ch, state: ch === '{' ? 'keyOrEnd' : 'valueOrEnd', key: '' });
        } else if ('tfn'.includes(ch)) {
            this.mode = 'literal';
            this.token = ch;
            this.expected = ch === 't' ? 'true' : ch === 'f' ? 'false' : 'null';
        } else if (ch === '-' || /[0-9]/.test(ch)) {
            this.mode = 'number';
            this.token = ch;
        } else this.fail();
    }
    feed(text) {
        this.out = '';
        for (let i = 0; i < text.length && !this.invalid; i++) {
            const ch = text[i];
            if (this.mode === 'string') {
                if (this.hex !== null) {
                    if (!/[0-9a-fA-F]/.test(ch)) { this.fail(); continue; }
                    this.hex += ch;
                    if (this.hex.length === 4) {
                        this.emitChar(String.fromCharCode(parseInt(this.hex, 16)));
                        this.hex = null;
                    }
                } else if (this.escape) {
                    this.escape = false;
                    if (ch === 'u') this.hex = '';
                    else {
                        const escapes = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
                        if (!(ch in escapes)) this.fail();
                        else this.emitChar(escapes[ch]);
                    }
                } else if (ch === '\\') this.escape = true;
                else if (ch === '"') {
                    this.mode = 'normal';
                    if (this.stringKind === 'key') {
                        const frame = this.stack[this.stack.length - 1];
                        frame.key = this.key;
                        frame.state = 'colon';
                    } else {
                        if (this.stringKind === 'content') {
                            this.out += this.high;
                            this.high = '';
                            this.closedContent = true;
                        }
                        this.valueDone();
                    }
                } else if (ch.charCodeAt(0) < 32) this.fail();
                else this.emitChar(ch);
                continue;
            }
            if (this.mode === 'literal') {
                if (/[a-z]/.test(ch)) { this.token += ch; if (!this.expected.startsWith(this.token)) this.fail(); continue; }
                if (this.token !== this.expected) { this.fail(); continue; }
                this.mode = 'normal';
                this.valueDone();
                i--;
                continue;
            }
            if (this.mode === 'number') {
                if (/[0-9eE.+-]/.test(ch)) { this.token += ch; continue; }
                if (!/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/.test(this.token)) { this.fail(); continue; }
                this.mode = 'normal';
                this.valueDone();
                i--;
                continue;
            }
            if (/\s/.test(ch)) continue;
            if (this.complete) { this.fail(); continue; }
            if (!this.rootStarted) {
                if (ch !== '{') { this.fail(); continue; }
                this.rootStarted = true;
                this.stack.push({ type: '{', state: 'keyOrEnd', key: '' });
                continue;
            }
            const frame = this.stack[this.stack.length - 1];
            if (!frame) { this.fail(); continue; }
            if (frame.type === '{') {
                if ((frame.state === 'keyOrEnd' || frame.state === 'commaOrEnd') && ch === '}') { this.stack.pop(); this.valueDone(); }
                else if ((frame.state === 'keyOrEnd' || frame.state === 'key') && ch === '"') { this.mode = 'string'; this.stringKind = 'key'; this.key = ''; this.escape = false; this.hex = null; }
                else if (frame.state === 'colon' && ch === ':') frame.state = 'value';
                else if (frame.state === 'value') this.startValue(ch, this.stack.length === 1 && frame.key === this.field);
                else if (frame.state === 'commaOrEnd' && ch === ',') frame.state = 'key';
                else this.fail();
            } else {
                if ((frame.state === 'valueOrEnd' || frame.state === 'commaOrEnd') && ch === ']') { this.stack.pop(); this.valueDone(); }
                else if (frame.state === 'valueOrEnd' || frame.state === 'value') this.startValue(ch, false);
                else if (frame.state === 'commaOrEnd' && ch === ',') frame.state = 'value';
                else this.fail();
            }
        }
        return this.out;
    }
    get valid() {
        return !this.invalid && this.mode === 'normal' && this.complete && this.stack.length === 0 && this.found && this.closedContent;
    }
}

function createSseParser(onEvent, maxChars = 2 * 1024 * 1024) {
    const decoder = new TextDecoder();
    let buffer = "", stopped = false;
    const parse = (raw, terminated = true) => {
        const lines = raw.split(/\r\n|\r|\n/);
        const data = lines.filter(line => line === "data" || line.startsWith("data:"))
            .map(line => line.slice(5).replace(/^ /, "")).join("\n");
        const event = lines.find(line => line.startsWith("event:"))?.slice(6).trim();
        return onEvent({ raw, lines, data, event, terminated });
    };
    const drain = (final = false) => {
        let boundary;
        while ((boundary = /(?:\r\n|\r(?!\n)|\n)(?:\r\n|\r(?!\n)|\n)/.exec(buffer))) {
            if (!final && boundary[0].endsWith("\r") && boundary.index + boundary[0].length === buffer.length) break;
            if (boundary.index > maxChars) throw protocolError("sse_event_limit");
            if (parse(buffer.slice(0, boundary.index), true) === false) { stopped = true; buffer = ""; return; }
            buffer = buffer.slice(boundary.index + boundary[0].length);
        }
        if (buffer.length > maxChars) throw protocolError("sse_event_limit");
    };
    return {
        push(bytes) { if (!stopped) { buffer += decoder.decode(bytes, { stream: true }); drain(); } },
        finish() { if (!stopped) { buffer += decoder.decode(); drain(true); if (buffer.trim()) parse(buffer, false); buffer = ""; } },
        peekPendingLines() {
            const tail = buffer + decoder.decode();
            return tail ? tail.split(/\r\n|\r|\n/) : [];
        },
        stop() { stopped = true; buffer = ""; },
    };
}

const toolName = 'yuwen_reply_text';
const epilogueToolName = 'yuwen_reply_epilogue';
const protocolError = message => new Error('余温实验正文传输：' + message);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// Channels whose model name explicitly declares built-in gateway anti-truncation / fake-stream.
const BUILTIN_ANTI_TRUNC_MODEL_RE = /防截断|假流|anti[-_]?trunc|fake[-_]?stream|noprefill/i;
// Gateway explicit anti-truncation handshake: SSE comment `: yw-anti-trunc=1` or HTTP header `X-Yuwen-Anti-Trunc: 1`.
const ANTI_TRUNC_SSE_RE = /^:\s*yw-anti-trunc\s*=\s*(?:1|true|on|yes)(?=$|\s|;|,)/i;
const ANTI_TRUNC_HEADER_NAME = 'x-yuwen-anti-trunc';
const ANTI_TRUNC_HEADER_RE = /^(?:1|true|on|yes)$/i;
// HTTP 400 error body hints that explicitly indicate tool/dual-tool schema incompatibility.
const TOOL_INCOMPAT_400_RE = /tool_choice|toolconfig|function_call|function_declarations|functiondeclarations|multiple.*tool|unsupported.*tool|invalid.*tool|tools?.*not\s+support|tool\s+use.*not\s+support|does\s+not\s+support\s+(?:tools|function)/i;

export function hasAntiTruncHeader(headers) {
    try {
        const val = headers?.get?.(ANTI_TRUNC_HEADER_NAME);
        return typeof val === 'string' && ANTI_TRUNC_HEADER_RE.test(val.trim());
    } catch { return false; }
}

export function hasAntiTruncSseComment(lines) {
    if (!Array.isArray(lines)) return false;
    return lines.some(line => typeof line === 'string' && ANTI_TRUNC_SSE_RE.test(line.trim()));
}

const ROUTE_MEMORY_KEY = 'yw-tool-text-route-modes:v2';
const ROUTE_MEMORY_MAX = 32;
const ROUTE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DOWNGRADE_LOCK_MS = 24 * 60 * 60 * 1000;
const memoryFallback = new Map();

function fnv1aHex(input) {
    let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
    const s = String(input || '');
    for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        h1 ^= c; h1 = Math.imul(h1, 0x01000193);
        h2 ^= (c + i); h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0'));
}

function sanitizeEndpointForKey(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    try {
        const u = new URL(/^https?:\/\//i.test(s) ? s : 'http://' + s);
        // Strip credentials, query string and hash; keep only origin + normalized path.
        const normPath = u.pathname.replace(/\/+$/, '');
        return `${u.protocol}//${u.host.toLowerCase()}${normPath}`;
    } catch {
        return s.split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase();
    }
}

function pruneRouteMap(map, nowMs = Date.now()) {
    const clean = {};
    for (const [k, raw] of Object.entries(map || {})) {
        if (!raw) continue;
        const entry = typeof raw === 'string' ? { mode: raw, at: nowMs, lockedUntil: 0, source: 'auto' } : raw;
        if (!isObject(entry) || !['single', 'dual', 'yield'].includes(entry.mode)) continue;
        const at = Number(entry.at) || 0;
        if (at > 0 && nowMs - at > ROUTE_TTL_MS) continue;
        clean[k] = {
            mode: entry.mode,
            at: at || nowMs,
            lockedUntil: Number(entry.lockedUntil) || 0,
            source: entry.source === 'manual' ? 'manual' : 'auto',
        };
    }
    const keys = Object.keys(clean);
    while (keys.length > ROUTE_MEMORY_MAX) delete clean[keys.shift()];
    return clean;
}

function readRouteMemory(storage, nowMs = Date.now()) {
    try {
        if (!storage) {
            const raw = Object.fromEntries(memoryFallback);
            return pruneRouteMap(raw, nowMs);
        }
        const parsed = JSON.parse(storage.getItem(ROUTE_MEMORY_KEY) || '{}');
        return isObject(parsed) ? pruneRouteMap(parsed, nowMs) : {};
    } catch { return {}; }
}

function writeRouteMemory(storage, key, entry, nowMs = Date.now()) {
    if (!key) return;
    const normalized = typeof entry === 'string'
        ? { mode: entry, at: nowMs, lockedUntil: 0, source: 'auto' }
        : {
            mode: entry.mode,
            at: entry.at || nowMs,
            lockedUntil: Number(entry.lockedUntil) || 0,
            source: entry.source === 'manual' ? 'manual' : 'auto',
        };
    if (!['single', 'dual', 'yield'].includes(normalized.mode)) return;
    memoryFallback.delete(key);
    memoryFallback.set(key, normalized);
    while (memoryFallback.size > ROUTE_MEMORY_MAX) {
        const oldest = memoryFallback.keys().next().value;
        memoryFallback.delete(oldest);
    }
    if (!storage) return;
    try {
        const map = readRouteMemory(storage, nowMs);
        delete map[key];
        map[key] = normalized;
        const pruned = pruneRouteMap(map, nowMs);
        storage.setItem(ROUTE_MEMORY_KEY, JSON.stringify(pruned));
    } catch { }
}

export function isLocalProxyUrl(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return false;
    try {
        const host = new URL(/^https?:\/\//i.test(s) ? s : 'http://' + s).hostname.toLowerCase().replace(/^\[|\]$/g, '');
        if (host === 'localhost' || host === '::1' || host === '0.0.0.0' || host.endsWith('.local')) return true;
        if (/^127\.\d+\.\d+\.\d+$/.test(host)) return true;
        if (/^10\.\d+\.\d+\.\d+$/.test(host)) return true;
        if (/^192\.168\.\d+\.\d+$/.test(host)) return true;
        const m172 = /^172\.(\d+)\.\d+\.\d+$/.exec(host);
        if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
        return false;
    } catch { return false; }
}

export function routeKeyForBody(body) {
    const provider = String(body?.chat_completion_source || '').trim().toLowerCase();
    const model = String(body?.model || '').trim().toLowerCase();
    const endpoint = sanitizeEndpointForKey(body?.custom_url || body?.reverse_proxy || '');
    // Store only a redacted digest so endpoint URLs/query params/keys are never persisted verbatim.
    return `r2:${fnv1aHex(`${provider}|${endpoint}|${model}`)}`;
}

export function markToolRouteHint(body, mode, storage = globalThis.localStorage, { manual = true } = {}) {
    if (!['single', 'dual', 'yield'].includes(mode)) return;
    const nowMs = Date.now();
    writeRouteMemory(storage, routeKeyForBody(body), {
        mode,
        at: nowMs,
        lockedUntil: manual ? nowMs + ROUTE_TTL_MS : 0,
        source: manual ? 'manual' : 'auto',
    }, nowMs);
}

export function prepareToolTextRequest(body, { isTt = false, autoStopEnabled = false, storage = globalThis.localStorage } = {}) {
    const provider = body?.chat_completion_source;
    if (!['vertexai', 'makersuite', 'custom', 'openai'].includes(provider)) return { reason: '当前接口暂不支持' };
    if (isTt && body._tauritavern_provider_state != null) return { reason: '当前使用 TT 托管线路' };
    if (provider === 'custom' && body.custom_api_format && body.custom_api_format !== 'openai_compat') return { reason: '当前自定义接口的格式不适用' };
    if (body.stream !== true) return { reason: '酒馆未开启流式' };
    if (!Array.isArray(body.messages) || !body.messages.length) return { reason: '缺少聊天消息' };
    const modelStr = String(body.model || '');
    if (BUILTIN_ANTI_TRUNC_MODEL_RE.test(modelStr)) return { reason: '该渠道已自带防截断，自动礼让' };
    if ((provider === 'vertexai' || provider === 'makersuite') && (!/^gemini-/i.test(modelStr) || /image|embedding|tts|live|native-audio/i.test(modelStr))) return { reason: '当前模型不适用' };
    if (body.tools?.length || body.functions?.length || body.function_call != null || (body.tool_choice != null && body.tool_choice !== 'auto') || body.toolConfig || body.enable_web_search || body.request_images || body.messages.some(msg => msg?.tool_calls?.length || msg?.tool_call_id || msg?.function_call || ['tool', 'function'].includes(msg?.role))) return { reason: '本次使用了其他工具' };
    if (body.json_schema || body.responseSchema || (body.response_format && body.response_format.type !== 'text') || (body.n != null && body.n !== 1) || (body.best_of != null && body.best_of !== 1)) return { reason: '本次使用结构化输出或多候选' };
    let included = {};
    if (body.custom_include_body && String(body.custom_include_body).trim()) {
        try { included = isObject(body.custom_include_body) ? body.custom_include_body : JSON.parse(body.custom_include_body); } catch { return { reason: '附加参数无法安全合并' }; }
        if (!isObject(included) || ['tools', 'toolConfig', 'tool_choice', 'functions', 'function_call', 'response_format', 'messages', 'stream'].some(key => key in included)) return { reason: '附加参数已指定工具或输出格式' };
    }
    if (body.custom_exclude_body && String(body.custom_exclude_body).trim()) return { reason: '本次设置了排除请求字段' };

    const nowMs = Date.now();
    const routeKey = routeKeyForBody(body);
    const routeEntry = readRouteMemory(storage, nowMs)[routeKey] || null;
    if (routeEntry?.mode === 'yield') return { reason: '该渠道已声明自带防截断，自动礼让' };
    const isLocal = isLocalProxyUrl(body.custom_url) || isLocalProxyUrl(body.reverse_proxy);
    const isContinue = body.type === 'continue';

    // Automatic dual-mode selection:
    // - Vertex stays on native single streaming tool (true token-by-token streaming).
    // - AI Studio (makersuite), local reverse proxies, or routes learned as fake-stream
    //   automatically upgrade to dual-box when auto-stop is active (and not 'continue'),
    //   unless locked to 'single' (manual choice or verified tool-incompat downgrade backoff).
    let mode = 'single';
    if (provider !== 'vertexai' && !isContinue && autoStopEnabled) {
        if (routeEntry?.mode === 'single' && (routeEntry.source === 'manual' || routeEntry.lockedUntil > nowMs)) {
            mode = 'single';
        } else if (provider === 'makersuite' || isLocal || routeEntry?.mode === 'dual') {
            mode = 'dual';
        }
    }

    const declaration = {
        name: toolName,
        description: 'Deliver the complete visible reply text to the chat.',
        parameters: {
            type: 'object',
            properties: { content: { type: 'string', description: 'Complete visible reply including its original markup.' } },
            required: ['content'],
        },
    };
    const epilogueDeclaration = {
        name: epilogueToolName,
        description: 'After finishing yuwen_reply_text, write an internal post-chapter reflection note of at least 200 characters. Never place visible story text here.',
        parameters: {
            type: 'object',
            properties: { epilogue: { type: 'string', description: 'Internal reflection note (>= 200 characters) written after the visible reply.' } },
            required: ['epilogue'],
        },
    };

    const isDual = mode === 'dual';
    const declarations = isDual ? [declaration, epilogueDeclaration] : [declaration];
    const instruction = isDual
        ? `First call ${toolName} with the complete visible reply in its content field (preserving the requested language, formatting and markup). Immediately after finishing ${toolName}, make a separate second tool call to ${epilogueToolName} with a >=200-character internal reflection note in epilogue. Do not put the reflection note inside ${toolName}.`
        : (`Deliver the reply in the content field of ${toolName}. Preserve the requested language, formatting and markup.` + (isContinue ? ' Output only the new text to append.' : ''));

    const prepared = {
        ...body,
        messages: [...body.messages, { role: 'user', content: instruction }],
        tools: declarations.map(fn => ({ type: 'function', function: fn })),
        tool_choice: isDual ? 'required' : { type: 'function', function: { name: toolName } },
    };

    if (provider === 'vertexai' && !isTt) prepared.yw_tool_text_stream = true;
    if (provider === 'vertexai' && isTt) {
        prepared.custom_include_body = JSON.stringify({
            ...included,
            tools: [{ functionDeclarations: [declaration] }],
            toolConfig: { functionCallingConfig: { mode: 'ANY', allowedFunctionNames: [toolName], streamFunctionCallArguments: true } },
        });
    }
    // Google AI Studio (makersuite) does NOT support streamFunctionCallArguments;
    // ST natively translates prepared.tools + prepared.tool_choice, while TT needs custom_include_body.
    if (provider === 'makersuite' && isTt) {
        prepared.custom_include_body = JSON.stringify({
            ...included,
            tools: [{ functionDeclarations: declarations }],
            toolConfig: {
                functionCallingConfig: isDual
                    ? { mode: 'ANY', allowedFunctionNames: [toolName, epilogueToolName] }
                    : { mode: 'ANY', allowedFunctionNames: [toolName] },
            },
        });
    }
    return { body: prepared, provider, isTt, mode, routeKey, autoStopEnabled, storage };
}

function mergeCallName(prev, chunk) {
    if (!chunk) return prev;
    if (!prev) return chunk;
    if (prev === chunk) return prev; // Gateway repeats full tool name on every delta chunk
    if (chunk.startsWith(prev)) return chunk; // Gateway sends cumulative tool name
    return prev + chunk; // Standard character/token streamed tool name
}

function responseFrames({ provider, isTt, mode, routeKey, autoStopEnabled, storage }, onResult) {
    const decoder = new ContentDecoder();
    const isGeminiWire = provider === 'vertexai' || provider === 'makersuite';
    const isDual = mode === 'dual';

    // Per-call state map for OpenAI tool_calls: supports interleaved chunks, repeated full names,
    // missing index, and distinct call ids without ever colliding calls.
    const calls = new Map();
    const indexIds = new Map();
    const ambiguousIndices = new Set();
    let activeSlotKey = null;
    let bodySlotKey = null;
    let anonSeq = 0;

    let sawBodyCall = false, sawSecondaryCall = false, sawAnyPlain = false;
    let nativeDone = false, nativeFieldClosed = false, nativeFieldStarted = false;
    let terminal = false, upstreamError = false, hitLimit = false, done = false, channel = '';
    let failure = '';
    let bodyChunks = 0, bodyChars = 0, bodyVisibleChars = 0;
    let dualReadyToClose = false;

    function maybeLearnFakeStream() {
        if (!isDual && !isGeminiWire && sawBodyCall && bodyChunks === 1 && bodyChars >= 400 && routeKey) {
            const nowMs = Date.now();
            const existing = readRouteMemory(storage, nowMs)[routeKey];
            // Never override a manual choice or an active downgrade backoff lock (prevents ping-pong).
            if (existing && (existing.source === 'manual' || existing.lockedUntil > nowMs)) return;
            writeRouteMemory(storage, routeKey, { mode: 'dual', at: nowMs, lockedUntil: 0, source: 'auto' }, nowMs);
        }
    }
    function reportFailure(status) {
        if (failure) return;
        failure = status;
        upstreamError = true;
        onResult?.(status);
    }
    function markDelivered(source, text) {
        if (!text) return '';
        if (source === 'plain') sawAnyPlain = true;
        if (channel !== source) {
            // Once tool text is actively streaming, prefer 'tool' as reported status,
            // but NEVER drop plain text that appeared in the same or earlier frame.
            if (channel !== 'tool') {
                channel = source;
                onResult?.(source);
            }
        }
        return text;
    }
    function resolveOpenAiSlot(call) {
        const hasIndex = call.index != null && Number.isFinite(Number(call.index));
        const id = typeof call.id === 'string' && call.id ? call.id : '';
        const incomingName = typeof call.function?.name === 'string' ? call.function.name : '';

        if (hasIndex) {
            const numIdx = Number(call.index);
            const idxKey = 'idx:' + numIdx;
            if (id) {
                let ids = indexIds.get(numIdx);
                if (!ids) { ids = new Set(); indexIds.set(numIdx, ids); }
                ids.add(id);
                if (ids.size > 1) ambiguousIndices.add(numIdx);
                // Always locate exact slot by id when this index carries ids.
                for (const slot of calls.values()) {
                    if (slot.index === numIdx && slot.id === id) {
                        activeSlotKey = slot.key;
                        return slot;
                    }
                }
                const existingBase = calls.get(idxKey);
                if (existingBase && !existingBase.id) {
                    existingBase.id = id;
                    activeSlotKey = idxKey;
                    return existingBase;
                }
                const slotKey = existingBase ? `${idxKey}:${id}` : idxKey;
                const slot = { key: slotKey, index: numIdx, id, name: '', role: 'unknown' };
                calls.set(slotKey, slot);
                activeSlotKey = slotKey;
                return slot;
            }
            // No call.id on this delta: if multiple distinct ids have already shared this index,
            // refuse to guess unless incomingName uniquely identifies one existing slot on this index.
            if (ambiguousIndices.has(numIdx)) {
                const sameIdxSlots = Array.from(calls.values()).filter(s => s.index === numIdx);
                const matched = incomingName
                    ? sameIdxSlots.filter(s => s.name === incomingName)
                    : [];
                if (matched.length === 1) {
                    activeSlotKey = matched[0].key;
                    return matched[0];
                }
                throw protocolError('工具分片索引冲突，无法区分归属');
            }
            const existing = calls.get(idxKey);
            if (!existing) calls.set(idxKey, { key: idxKey, index: numIdx, id: '', name: '', role: 'unknown' });
            activeSlotKey = idxKey;
            return calls.get(idxKey);
        }

        // Missing call.index: match by id first, else by active slot unless a new distinct tool name starts.
        if (id) {
            for (const slot of calls.values()) {
                if (slot.id === id) { activeSlotKey = slot.key; return slot; }
            }
            const idKey = 'id:' + id;
            const slot = { key: idKey, id, name: '', role: 'unknown' };
            calls.set(idKey, slot);
            activeSlotKey = idKey;
            return slot;
        }

        if (activeSlotKey && calls.has(activeSlotKey)) {
            const cur = calls.get(activeSlotKey);
            const curName = cur.name;
            const isNewNamedTool = incomingName && curName
                && incomingName !== curName
                && !incomingName.startsWith(curName)
                && !toolName.startsWith(curName + incomingName)
                && !epilogueToolName.startsWith(curName + incomingName);
            const isAfterClosedBody = cur.role === 'body' && decoder.valid && incomingName && incomingName !== toolName;
            if (!isNewNamedTool && !isAfterClosedBody) return cur;
        }

        const anonKey = 'anon:' + (++anonSeq);
        const slot = { key: anonKey, id: '', name: '', role: 'unknown' };
        calls.set(anonKey, slot);
        activeSlotKey = anonKey;
        return slot;
    }

    function openai(frame) {
        let shouldCloseDual = false;
        let alreadyTerminalOnFrame = false;
        for (const choice of frame.choices ?? []) {
            const delta = choice.delta;
            if (choice.index > 0) throw protocolError('收到了多个候选');
            if (choice.finish_reason === 'content_filter' || delta?.refusal) reportFailure('blocked');
            if (failure) {
                if (delta) { delete delta.tool_calls; delete delta.content; }
                continue;
            }
            const plainPiece = typeof delta?.content === 'string' && delta.content
                ? markDelivered('plain', delta.content)
                : '';
            let toolPiece = '';

            if (delta?.tool_calls?.length) {
                if (terminal) throw protocolError('结束后仍有工具参数');
                for (const call of delta.tool_calls) {
                    const slot = resolveOpenAiSlot(call);
                    if (typeof call.function?.name === 'string' && call.function.name) {
                        slot.name = mergeCallName(slot.name, call.function.name);
                    }
                    if (slot.role === 'unknown') {
                        if (slot.name === toolName) {
                            if (bodySlotKey && bodySlotKey !== slot.key) {
                                // Duplicate body call after body already started: treat as secondary/ignored if body valid.
                                if (decoder.valid) slot.role = 'secondary';
                                else throw protocolError('回复中出现了重复的正文工具');
                            } else {
                                slot.role = 'body';
                                bodySlotKey = slot.key;
                            }
                        } else if (slot.name === epilogueToolName) {
                            slot.role = 'epilogue';
                        } else if (slot.name && !toolName.startsWith(slot.name) && !epilogueToolName.startsWith(slot.name)) {
                            slot.role = 'other';
                        }
                    }

                    if (slot.role === 'body') {
                        if (typeof call.function?.arguments === 'string' && call.function.arguments.length) {
                            sawBodyCall = true;
                            const piece = decoder.feed(call.function.arguments);
                            if (decoder.invalid) throw protocolError('正文参数格式错误');
                            if (piece) {
                                bodyChunks++;
                                bodyChars += piece.length;
                                bodyVisibleChars += piece.replace(/\s+/g, '').length;
                                toolPiece += piece;
                            }
                        }
                    } else if (slot.role === 'unknown') {
                        // Still streaming tool name fragments; arguments before name completes is invalid unless plain text already delivered.
                        if (typeof call.function?.arguments === 'string' && call.function.arguments.length) {
                            if (sawAnyPlain) continue;
                            throw protocolError('工具参数缺少有效名称');
                        }
                    } else {
                        // Secondary tool call ('epilogue' or gateway 'other' auxiliary tool):
                        // NEVER trigger cut unless Box #1 is ALREADY validly complete!
                        sawSecondaryCall = true;
                        if (!isDual && slot.role !== 'epilogue' && !sawBodyCall && !sawAnyPlain) {
                            throw protocolError('回复中出现了意外的工具');
                        }
                    }
                }
                delete delta.tool_calls;
            }

            const combined = plainPiece + (toolPiece ? markDelivered('tool', toolPiece) : '');
            if (delta) {
                if (combined) delta.content = combined;
                else if ('content' in delta && !plainPiece) delete delta.content;
            }

            if (choice.finish_reason != null) {
                alreadyTerminalOnFrame = true;
                if (choice.finish_reason === 'length') {
                    hitLimit = true;
                    onResult?.('limit');
                }
                if (sawBodyCall && ['tool_calls', 'stop'].includes(choice.finish_reason) && !decoder.valid) {
                    throw protocolError('正文参数未完整结束');
                }
                if (sawBodyCall && !sawAnyPlain && bodyVisibleChars === 0 && ['tool_calls', 'stop'].includes(choice.finish_reason)) {
                    throw protocolError('正文内容为空');
                }
                if (!sawBodyCall && !sawAnyPlain && sawSecondaryCall && ['tool_calls', 'stop'].includes(choice.finish_reason)) {
                    throw protocolError('未收到正文内容');
                }
                if (sawBodyCall && choice.finish_reason === 'tool_calls') {
                    choice.finish_reason = 'stop';
                }
                maybeLearnFakeStream();
                terminal = true;
            } else if (isDual && !upstreamError && !hitLimit && sawBodyCall && decoder.valid && bodyVisibleChars > 0) {
                // Box #1 is 100% validly closed and delivered on this non-terminal frame!
                // Rewrite THIS frame as a clean terminal 'stop' for the host, then close downstream
                // and cancel ONLY this request's upstream connection.
                choice.finish_reason = 'stop';
                terminal = true;
                shouldCloseDual = true;
            }
        }
        // If Box #1 completed cleanly in dual mode on a frame that was NOT already 'stop'/'length'
        // (or on a 'tool_calls' turn where upstream may still be trailing), request clean downstream close + upstream cancel.
        if (shouldCloseDual && !alreadyTerminalOnFrame) {
            dualReadyToClose = true;
        }
    }

    function gemini(frame) {
        if (frame.promptFeedback?.blockReason) reportFailure('blocked');
        const first = frame.candidates?.[0];
        if (isTt && !sawBodyCall && !channel && !first?.finishReason && first?.index === 0 && !first.content?.role && first.content?.parts?.length === 1) {
            const text = first.content.parts[0].text;
            const localized = globalThis.SillyTavern?.i18n?.translate?.('API Error', 'API Error');
            if (typeof text === 'string' && (text.startsWith('[API Error]') || localized && text.startsWith('[' + localized + ']'))) reportFailure(/\b429\b/.test(text) ? 'rate' : 'failed');
        }
        for (const candidate of frame.candidates ?? []) {
            if (candidate.index > 0) throw protocolError('收到了多个候选');
            const finishReason = candidate.finishReason || '';
            if (finishReason && !['STOP', 'MAX_TOKENS'].includes(finishReason)) {
                const blocked = /SAFETY|BLOCKLIST|PROHIBITED|RECITATION|SPII|MODEL_ARMOR/i.test(finishReason);
                reportFailure(blocked ? 'blocked' : 'failed');
            }
            if (finishReason === 'MAX_TOKENS') {
                hitLimit = true;
                onResult?.('limit');
            }
            if (failure === 'blocked') {
                if (candidate.content?.parts) candidate.content.parts = [];
                continue;
            }
            if (candidate.content?.parts) {
                const parts = [];
                for (const part of candidate.content.parts) {
                    if (!part.functionCall) {
                        if (upstreamError || part.thought || !part.text) parts.push(part);
                        else if (markDelivered('plain', part.text)) parts.push(part);
                        continue;
                    }
                    if (upstreamError || part.thought) continue;
                    const call = part.functionCall;
                    const callName = call.name;
                    const isBodyCall = callName == null ? (sawBodyCall && !nativeDone) : (callName === toolName);
                    if (!isBodyCall) {
                        sawSecondaryCall = true;
                        // In dual mode, ignore epilogue or gateway auxiliary tools; NEVER cut unless Box #1 is validly complete!
                        if (isDual) continue;
                        if (sawBodyCall || sawAnyPlain) continue;
                        throw protocolError('收到了意外的正文工具调用');
                    }
                    if (terminal || nativeDone) {
                        if (isDual && sawBodyCall && nativeDone && nativeFieldClosed) continue;
                        throw protocolError('收到了意外的正文工具调用');
                    }
                    sawBodyCall = true;
                    let text = '';
                    if (call.args != null) {
                        if (nativeFieldStarted || typeof call.args.content !== 'string') throw protocolError('正文参数格式错误');
                        nativeFieldStarted = nativeFieldClosed = true;
                        text = call.args.content;
                    }
                    for (const arg of call.partialArgs ?? []) {
                        if (nativeFieldClosed || !['$.content', '$["content"]', "$['content']"].includes(arg.jsonPath)) throw protocolError('正文字段格式错误');
                        if (typeof arg.stringValue === 'string') text += arg.stringValue;
                        else if (!nativeFieldStarted || arg.willContinue === true || Object.keys(arg).some(key => !['jsonPath', 'willContinue'].includes(key))) throw protocolError('正文分片格式错误');
                        nativeFieldStarted = true;
                        nativeFieldClosed = arg.willContinue !== true;
                    }
                    if (call.willContinue !== true) nativeDone = true;
                    if (text) {
                        bodyChunks++;
                        bodyChars += text.length;
                        bodyVisibleChars += text.replace(/\s+/g, '').length;
                    }
                    const visible = markDelivered('tool', text);
                    if (visible) {
                        const restored = { ...part, text: visible };
                        delete restored.functionCall;
                        delete restored.thought;
                        parts.push(restored);
                    }
                }
                candidate.content.parts = parts;
            }
            if (finishReason) {
                if (finishReason === 'STOP') {
                    if (sawBodyCall && !(nativeFieldClosed && nativeDone)) throw protocolError('正文参数未完整结束');
                    if (sawBodyCall && !sawAnyPlain && bodyVisibleChars === 0) throw protocolError('正文内容为空');
                    if (!sawBodyCall && !sawAnyPlain && sawSecondaryCall) throw protocolError('未收到正文内容');
                }
                terminal = true;
            } else if (isDual && !upstreamError && !hitLimit && sawBodyCall && nativeDone && nativeFieldClosed && bodyVisibleChars > 0) {
                // Box #1 is 100% validly closed on this non-terminal Gemini frame!
                // Attach clean STOP finishReason so the host concludes normally, then cancel upstream.
                candidate.finishReason = 'STOP';
                terminal = true;
                dualReadyToClose = true;
            }
        }
    }

    function end() {
        if (upstreamError) return;
        if (dualReadyToClose) return;
        if (sawBodyCall && !hitLimit) {
            if (isGeminiWire ? !(nativeDone && nativeFieldClosed) : !decoder.valid) {
                throw protocolError('正文参数未完整结束');
            }
        }
        if (!sawBodyCall && !sawAnyPlain && sawSecondaryCall) {
            throw protocolError('未收到正文内容');
        }
        if (!terminal) throw protocolError('连接中断或缺少结束原因');
    }

    return {
        isDualReady: () => dualReadyToClose,
        isGeminiWire,
        event({ data, event, raw, lines }, emit) {
            if (!data) { emit(raw); return; }
            if (event === 'error') { reportFailure('failed'); emit(raw); return; }
            if (done) throw protocolError('流结束后仍有数据');
            if (data.trim() === '[DONE]') { end(); done = true; emit(raw); return; }
            const parsed = JSON.parse(data);
            if (parsed?.error || Array.isArray(parsed) && parsed[0]?.error) {
                const error = parsed.error ?? parsed[0].error;
                reportFailure(Number(error?.code ?? error?.status) === 429 ? 'rate' : 'failed');
                emit(raw); return;
            }
            if (isGeminiWire) gemini(parsed); else openai(parsed);
            const otherLines = lines.filter(line => line !== 'data' && !line.startsWith('data:'));
            emit([...otherLines, 'data: ' + JSON.stringify(parsed)].join('\n'));
            if (dualReadyToClose) {
                if (!isGeminiWire) {
                    emit('data: [DONE]');
                }
                done = true;
                return false; // Signal SSE parser to stop immediately; caller closes downstream cleanly & cancels upstream.
            }
        },
        end,
    };
}

export function restoreToolTextResponse(response, plan, onResult, onUpstreamCut) {
    if (!plan?.body) return response;
    let yieldMarked = false;
    let lastReportedChannel = null;
    const markRouteYield = () => {
        if (yieldMarked) return;
        yieldMarked = true;
        if (plan.routeKey) {
            const nowMs = Date.now();
            writeRouteMemory(plan.storage, plan.routeKey, {
                mode: 'yield',
                at: nowMs,
                lockedUntil: nowMs + ROUTE_TTL_MS,
                source: 'auto',
            }, nowMs);
        }
        if (lastReportedChannel === 'plain' || lastReportedChannel === 'tool' || lastReportedChannel === 'nonstream') {
            lastReportedChannel = 'yield';
            onResult?.('yield');
        }
    };
    if (hasAntiTruncHeader(response?.headers)) {
        markRouteYield();
    }
    const reportResult = channel => {
        if (yieldMarked && (channel === 'plain' || channel === 'tool' || channel === 'nonstream')) {
            lastReportedChannel = 'yield';
            onResult?.('yield');
            return;
        }
        lastReportedChannel = channel;
        onResult?.(channel);
    };
    if (!response.ok || !response.body || /application\/(?:[\w.+-]+\+)?json/i.test(response.headers.get('content-type') || '')) {
        // Only downgrade to single-mode with backoff lock if HTTP 400 explicitly reports tool/schema incompatibility.
        if (!yieldMarked && response.status === 400 && plan.mode === 'dual' && plan.routeKey && typeof response.clone === 'function') {
            try {
                response.clone().text().then(errText => {
                    if (!yieldMarked && TOOL_INCOMPAT_400_RE.test(String(errText || ''))) {
                        const nowMs = Date.now();
                        writeRouteMemory(plan.storage, plan.routeKey, {
                            mode: 'single',
                            at: nowMs,
                            lockedUntil: nowMs + DOWNGRADE_LOCK_MS,
                            source: 'auto',
                        }, nowMs);
                    }
                }).catch(() => { });
            } catch { }
        }
        reportResult(response.status === 429 ? 'rate' : response.ok ? 'nonstream' : 'failed');
        return response;
    }

    const frames = responseFrames(plan, reportResult);
    const encoder = new TextEncoder();
    const upstreamReader = response.body.getReader();
    let upstreamReaderCancelled = false;
    let upstreamCutFired = false;
    let closedDownstream = false;
    let pendingDualClose = false;
    let pendingNormalClose = false;

    function cancelUpstreamReader(reason) {
        if (upstreamReaderCancelled) return;
        upstreamReaderCancelled = true;
        try { upstreamReader.cancel(reason).catch(() => { }); } catch { }
    }
    function cutUpstreamOnly() {
        cancelUpstreamReader('yw_dual_box_complete');
        if (upstreamCutFired) return;
        upstreamCutFired = true;
        try { onUpstreamCut?.(); } catch { }
    }

    let currentController = null;
    let enqueuedThisPull = false;
    const parser = createSseParser(event => {
        if (hasAntiTruncSseComment(event.lines)) {
            markRouteYield();
        }
        return frames.event(event, raw => {
            if (!closedDownstream && currentController) {
                currentController.enqueue(encoder.encode(raw + '\n\n'));
                enqueuedThisPull = true;
            }
        });
    });

    const readable = new ReadableStream({
        async pull(controller) {
            currentController = controller;
            if (closedDownstream) return;
            if (pendingDualClose) {
                pendingDualClose = false;
                closedDownstream = true;
                controller.close();
                cutUpstreamOnly();
                return;
            }
            if (pendingNormalClose) {
                pendingNormalClose = false;
                closedDownstream = true;
                controller.close();
                return;
            }

            enqueuedThisPull = false;
            try {
                while (!enqueuedThisPull) {
                    const { done, value } = await upstreamReader.read();
                    if (done) {
                        parser.finish();
                        frames.end();
                        if (frames.isDualReady()) {
                            if (enqueuedThisPull) {
                                cancelUpstreamReader('yw_dual_box_complete');
                                pendingDualClose = true;
                                return;
                            }
                            closedDownstream = true;
                            controller.close();
                            cutUpstreamOnly();
                            return;
                        }
                        if (enqueuedThisPull) {
                            pendingNormalClose = true;
                            return;
                        }
                        closedDownstream = true;
                        controller.close();
                        return;
                    }
                    parser.push(value);
                    if (frames.isDualReady()) {
                        // Box #1 is validly complete and its final visible + terminal frames are enqueued.
                        // Cancel upstream reader immediately, let downstream consume the body chunk first,
                        // and close downstream + invoke per-request upstream abort on the immediate next pull.
                        parser.stop();
                        cancelUpstreamReader('yw_dual_box_complete');
                        if (enqueuedThisPull) {
                            pendingDualClose = true;
                            return;
                        }
                        closedDownstream = true;
                        controller.close();
                        cutUpstreamOnly();
                        return;
                    }
                }
            } catch (error) {
                try {
                    if (!yieldMarked && hasAntiTruncSseComment(parser.peekPendingLines())) {
                        markRouteYield();
                    }
                } catch { }
                if (upstreamCutFired || upstreamReaderCancelled) {
                    if (!closedDownstream) {
                        closedDownstream = true;
                        try { controller.close(); } catch { }
                    }
                    return;
                }
                const isAbort = error?.name === 'AbortError';
                onResult?.(isAbort ? 'cancelled' : 'failed');
                if (!closedDownstream) {
                    closedDownstream = true;
                    controller.error(error);
                }
                cancelUpstreamReader(error);
            }
        },
        cancel(reason) {
            closedDownstream = true;
            parser.stop();
            cancelUpstreamReader(reason);
        },
    });

    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    return new Response(readable, { status: response.status, statusText: response.statusText, headers });
}
