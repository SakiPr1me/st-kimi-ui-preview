export const HISTORY_EDITOR_VERSION = '1.2.2';

const asText = value => typeof value === 'string' ? value : '';
const lf = text => text.replace(/\r\n?/g, '\n');
const comparable = text => lf(text).trim();
export function readingText(text) {
    return comparable(text).replace(/\n(?:[ \t]*\n){2,}/g, '\n\n');
}

export function parseFloorRange(input) {
    const raw = String(input ?? '').trim();
    if (!raw) return { active: false, valid: true, ranges: [], matches: () => true };
    const tokens = raw.split(/[\s,，;；、]+/).filter(Boolean);
    if (!tokens.length) return { active: true, valid: false, ranges: [], matches: () => false };
    const ranges = [];
    for (const token of tokens) {
        const single = /^#?(\d+)$/.exec(token);
        if (single) {
            const n = Number(single[1]);
            if (!Number.isSafeInteger(n) || n < 0) return { active: true, valid: false, ranges: [], matches: () => false };
            ranges.push([n, n]);
            continue;
        }
        const pair = /^(?:#?(\d+))?(?:\.\.|[-~～—–])(?:#?(\d+))?$/.exec(token);
        if (!pair || (pair[1] === undefined && pair[2] === undefined)) {
            return { active: true, valid: false, ranges: [], matches: () => false };
        }
        const lo = pair[1] === undefined ? 0 : Number(pair[1]);
        const hi = pair[2] === undefined ? Infinity : Number(pair[2]);
        if ((lo !== 0 && !Number.isSafeInteger(lo)) || (hi !== Infinity && !Number.isSafeInteger(hi)) || lo < 0 || hi < 0) {
            return { active: true, valid: false, ranges: [], matches: () => false };
        }
        ranges.push(lo <= hi ? [lo, hi] : [hi, lo]);
    }
    return {
        active: true,
        valid: true,
        ranges,
        matches: id => Number.isInteger(id) && id >= 0 && ranges.some(([lo, hi]) => id >= lo && id <= hi),
    };
}

function findLiteralLfSpans(srcLf, needleLf, ignoreCase) {
    if (!needleLf || !srcLf) return [];
    let hay = srcLf;
    let pat = needleLf;
    let mapLowerToLf = null;
    if (ignoreCase) {
        hay = srcLf.toLowerCase();
        pat = needleLf.toLowerCase();
        if (!pat) return [];
        if (hay.length !== srcLf.length) {
            mapLowerToLf = [];
            for (let i = 0; i < srcLf.length; i++) {
                const lc = srcLf[i].toLowerCase();
                for (let k = 0; k < lc.length; k++) mapLowerToLf.push(i);
            }
            mapLowerToLf.push(srcLf.length);
        }
    }
    const spans = [];
    let scan = 0;
    while (scan <= hay.length - pat.length) {
        const at = hay.indexOf(pat, scan);
        if (at < 0) break;
        const end = at + pat.length;
        if (mapLowerToLf) {
            const lfStart = mapLowerToLf[at];
            const lfEnd = mapLowerToLf[end];
            const startsOnBoundary = at === 0 || lfStart !== mapLowerToLf[at - 1];
            const endsOnBoundary = end === hay.length || lfEnd !== mapLowerToLf[end - 1];
            if (!startsOnBoundary || !endsOnBoundary || lfEnd <= lfStart) {
                scan = at + 1;
                continue;
            }
            spans.push([lfStart, lfEnd]);
        } else {
            spans.push([at, end]);
        }
        scan = end;
    }
    return spans;
}

export function countLiteralMatches(source, find, { ignoreCase = false } = {}) {
    const src = lf(asText(source));
    const needle = lf(asText(find));
    return findLiteralLfSpans(src, needle, ignoreCase).length;
}

export function replaceLiteralText(source, find, replacement, { ignoreCase = false } = {}) {
    const raw = asText(source);
    const needle = lf(asText(find));
    if (!needle || !raw) return raw;
    const srcLf = lf(raw);
    const spans = findLiteralLfSpans(srcLf, needle, ignoreCase);
    if (!spans.length) return raw;
    const repLf = lf(asText(replacement));
    const wholeCrlf = raw.includes('\r\n') && !raw.replaceAll('\r\n', '').includes('\n');

    let lfPos = 0;
    let rawPos = 0;
    const advanceToLf = targetLf => {
        while (lfPos < targetLf && rawPos < raw.length) {
            if (raw.charCodeAt(rawPos) === 13) {
                rawPos += raw.charCodeAt(rawPos + 1) === 10 ? 2 : 1;
            } else {
                rawPos += 1;
            }
            lfPos += 1;
        }
        return rawPos;
    };

    const pieces = [];
    let lastRawEnd = 0;
    for (const [lfStart, lfEnd] of spans) {
        const rawStart = advanceToLf(lfStart);
        const rawEnd = advanceToLf(lfEnd);
        const hitRaw = raw.slice(rawStart, rawEnd);
        const useCrlf = wholeCrlf || hitRaw.includes('\r\n');
        const written = useCrlf ? repLf.replace(/\n/g, '\r\n') : repLf;
        pieces.push(raw.slice(lastRawEnd, rawStart), written);
        lastRawEnd = rawEnd;
    }
    pieces.push(raw.slice(lastRawEnd));
    return pieces.join('');
}

function isTool(message) {
    return message.role === 'tool' || Boolean(message.tool_calls?.length || message.extra?.tool_invocations?.length);
}

export function historyRows(chat, { openAi, tauri, filterTools = true } = {}) {
    const hiddenOwners = new Map();
    const rows = chat.map((message, id) => {
        const tool = isTool(message);
        let included = !message.is_system;
        if (openAi && tauri) {
            if (message.role === 'tool') included = hiddenOwners.get(message.tool_call_id) !== true;
            else {
                if (!message.is_user) for (const call of Array.isArray(message.tool_calls) ? message.tool_calls : []) {
                    if (call?.id) hiddenOwners.set(call.id, Boolean(message.is_system));
                }
                included ||= Object.hasOwn(message.extra ?? {}, 'tool_invocations');
            }
        } else if (openAi && filterTools && Array.isArray(message.extra?.tool_invocations)) {
            included = true;
        }
        return {
            message, id, tool, included, raw: asText(message.mes), swipe: message.swipe_id, depth:null, filtered:'', parts:[],
            isSystem:message.is_system, isUser:message.is_user, name:asText(message.name),
        };
    });
    let depth = 0;
    for (let index = rows.length - 1; index >= 0; index--) if (rows[index].included) rows[index].depth = depth++;
    return rows;
}

function rawMatches(raw, sample) {
    if (!sample) return [];
    const matches = [];
    for (const value of new Set([sample,sample.replace(/\n/g,'\r\n')])) {
        let at = raw.indexOf(value);
        while (at >= 0) {
            if (matches.length >= 18) return [];
            matches.push({ at,value });
            at = raw.indexOf(value,at+1);
        }
    }
    return matches;
}

function markedInterval(rendered, open, close, prefix, suffix) {
    const start = rendered.indexOf(open);
    const end = rendered.indexOf(close);
    if (start < 0 || end < start + open.length
        || rendered.indexOf(open,start+open.length) >= 0 || rendered.indexOf(close,end+close.length) >= 0) return null;
    const before = rendered.slice(0,start);
    const after = rendered.slice(end+close.length);
    if (comparable(before) !== comparable(prefix) || comparable(after) !== comparable(suffix)) return null;
    return before + rendered.slice(start+open.length,end) + after;
}

// Convert a diff into spans in both strings without losing the raw-only gaps.
function diffSpans(diffs) {
    const spans = [];
    let a = 0;
    let b = 0;
    for (const [operation,text] of diffs) {
        const previous = spans.at(-1);
        const startA = a;
        const startB = b;
        if (operation <= 0) a += text.length;
        if (operation >= 0) b += text.length;
        if (operation !== 0 && previous && !previous.equal) {
            previous.endA = a;
            previous.endB = b;
        } else spans.push({ startA,endA:a,startB,endB:b,equal:operation === 0 });
    }
    return spans;
}

function mappedWrites(alignment, changes, after, chooseRight) {
    const writes = [];
    for (const change of changes) {
        const from = change.startA;
        const to = change.endA;
        const replacement = after.slice(change.startB,change.endB);
        if (from === to) {
            const anchors = alignment.filter(span=>span.startB<=from && from<=span.endB);
            const anchor = chooseRight ? anchors.at(-1) : anchors[0];
            if (!anchor) return null;
            const at = anchor.equal ? anchor.startA + from - anchor.startB
                : from === anchor.startB ? anchor.startA : from === anchor.endB ? anchor.endA : null;
            if (at === null) return null;
            writes.push({ start:at,end:at,from,to,replacement });
            continue;
        }

        let visible = from;
        for (const span of alignment) {
            const start = Math.max(from,span.startB);
            const end = Math.min(to,span.endB);
            if (start >= end) continue;
            if (start !== visible) return null;
            if (!span.equal && (start !== span.startB || end !== span.endB)) return null;
            const rawStart = span.equal ? span.startA + start - span.startB : span.startA;
            const rawEnd = span.equal ? span.startA + end - span.startB : span.endA;
            writes.push({ start:rawStart,end:rawEnd,from:start,to:end,replacement:start === from ? replacement : '' });
            visible = end;
        }
        if (visible !== to) return null;
    }
    return writes;
}

function applySpans(text, splices) {
    const pieces = [];
    let position = 0;
    for (const {start,end,replacement} of splices) {
        if (start < position) return null;
        pieces.push(text.slice(position,start),replacement);
        position = end;
    }
    return pieces.join('')+text.slice(position);
}

// Use the host diff to propose a mapping and the actual send rules to prove it.
// Raw text that never appears in the preview stays outside the written spans.
async function projectMappedHistoryEdit(raw, before, after, apply, diff) {
    if (!diff) return null;
    const source = lf(raw);
    const alignment = diffSpans(diff(source,before)).filter(span=>{
        if (span.equal) return true;
        const replaced = source.slice(span.startA,span.endA);
        return replaced.length > 0 && replaced.length <= 16
            && span.endB > span.startB && !/[<>\n]/.test(replaced);
    });
    const changes = diffSpans(diff(before,after)).filter(span=>!span.equal);
    const breaks = Array.from(raw.matchAll(/\r\n/g),({index},i)=>index-i);
    const rawOffset = originalOffset(raw);
    const wholeCRLF = breaks.length > 0 && !raw.replaceAll('\r\n','').includes('\n');
    for (const chooseRight of [false,true]) {
        const writes = mappedWrites(alignment,changes,after,chooseRight);
        if (!writes?.length || writes.length>120) continue;
        const splices = writes.map(write=>({...write,start:rawOffset(write.start),end:rawOffset(write.end)}));
        // Boundaries are checked at the original positions, including any repeated text.
        const marked = splices.map((span,index)=>({
            ...span, open:String.fromCharCode(0xE200+index), close:String.fromCharCode(0xE300+index),
        }));
        if (marked.some(span=>raw.includes(span.open) || raw.includes(span.close)
            || before.includes(span.open) || before.includes(span.close))) return null;
        const probe = applySpans(raw,marked.map(span=>({...span,replacement:span.open+raw.slice(span.start,span.end)+span.close})));
        const wanted = applySpans(before,marked.map(span=>({
            start:span.from,end:span.to,replacement:span.open+before.slice(span.from,span.to)+span.close,
        })));
        if (probe === null || wanted === null || readingText(await apply(probe)) !== readingText(wanted)) continue;
        const output = applySpans(raw,splices.map(span=>({
            ...span,replacement:wholeCRLF || raw.slice(span.start,span.end).includes('\r\n')
                ? span.replacement.replace(/\n/g,'\r\n') : span.replacement,
        })));
        if (output !== null && readingText(await apply(output)) === readingText(after)) return output;
    }
    return null;
}

async function projectSourceParagraph(raw, filtered, replacement, apply, target) {
    const source = lf(raw);
    const before = comparable(filtered);
    const after = comparable(replacement);
    if (!target) {
        const oldParts = historyParagraphs(filtered);
        const newParts = historyParagraphs(replacement);
        if (oldParts.length !== newParts.length) return null;
        const changed = oldParts.filter((part,index)=>part.text !== newParts[index].text);
        if (changed.length !== 1) return null;
        [target] = changed;
    }
    if (!target.section) return null;
    const offset = lf(filtered).length-lf(filtered).trimStart().length;
    const prefix = before.slice(0,target.start-offset);
    const suffix = before.slice(target.end-offset);
    if (!after.startsWith(prefix) || !after.endsWith(suffix) || prefix.length+suffix.length>after.length) return null;
    const value = after.slice(prefix.length,after.length-suffix.length);
    // Whole paragraph edits may replace wording a send regex rewrote or omitted.
    // Only a proved, tagged paragraph without nested markup can be replaced here.
    const open = '\uE404';
    const close = '\uE405';
    if ([raw,before,after].some(text=>text.includes(open)||text.includes(close))) return null;
    const sourceOffset = originalOffset(raw);
    const expected = readingText(prefix+open+target.text+close+suffix);
    let hit = null;
    for (const part of historyParagraphs(source)) {
        if (part.section !== target.section || /[<>]/.test(part.text)) continue;
        const start = sourceOffset(part.start);
        const end = sourceOffset(part.end);
        const old = raw.slice(start,end);
        const head = raw.slice(0,start);
        const tail = raw.slice(end);
        if (readingText(await apply(head+open+old+close+tail)) !== expected) continue;
        const written = old.includes('\r\n') || (raw.includes('\r\n') && !raw.replaceAll('\r\n','').includes('\n'))
            ? value.replace(/\n/g,'\r\n') : value;
        const result = head+written+tail;
        if (readingText(await apply(result)) !== readingText(after)) continue;
        if (hit !== null) return null;
        hit = result;
    }
    return hit;
}

function originalOffset(raw) {
    const breaks = Array.from(raw.matchAll(/\r\n/g),({index},i)=>index-i);
    return index => index + breaks.filter(at=>at<index).length;
}

// Editing the preview always maps to the original paragraph. A repeated phrase is
// usable when only the intended occurrence changes in the filtered result.
export async function projectHistoryEdit(raw, filtered, replacement, apply, createDiff, target) {
    const before = comparable(filtered);
    const after = comparable(replacement);
    if (before === after) return raw;
    if (!before) return null;
    let left = 0;
    while (left < Math.min(before.length, after.length) && before[left] === after[left]) left++;
    let right = 0;
    while (right < Math.min(before.length - left, after.length - left)
        && before[before.length - right - 1] === after[after.length - right - 1]) right++;

    const spans = new Map();
    for (const context of [before.length,350,100,32,0]) {
        const start = Math.max(0,left-context);
        const end = Math.max(0,right-context);
        spans.set(start+':'+end,{ start,end });
    }
    const expected = readingText(after);
    const projected = new Map();
    const normalize = [];
    const useCRLF = raw.includes('\r\n') && !raw.replaceAll('\r\n','').includes('\n');
    for (const {start,end} of spans.values()) {
        const from = before.slice(start,before.length-end);
        const to = after.slice(start,after.length-end);
        const matches = rawMatches(raw,from);
        const hits = new Set();
        const variants = [];
        for (const {at,value} of matches) {
            const prefix = raw.slice(0,at);
            const suffix = raw.slice(at+value.length);
            const changed = useCRLF || value.includes('\r\n') ? to.replace(/\n/g,'\r\n') : to;
            const output = prefix+changed+suffix;
            if (!projected.has(output)) projected.set(output,readingText(await apply(output)));
            const result = projected.get(output);
            if (result === expected) hits.add(output);
            else variants.push({start,end,prefix,suffix,value,changed,output,result});
            if (hits.size>1) return null;
        }
        if (hits.size) return hits.values().next().value;
        if (variants.length) normalize.push(variants);
    }

    // A send regex can normalize the new text. Prove that it still touches the
    // same visible interval before saving it. The temporary markers never reach chat.
    const open = '\uE000\uE001';
    const close = '\uE002\uE003';
    if ([raw,before,after].some(text=>text.includes(open) || text.includes(close))) return null;
    for (const variants of normalize) {
        const hits = new Set();
        for (const {start,end,prefix,suffix,value,changed,output,result} of variants) {
            const oldPrefix = before.slice(0,start);
            const oldSuffix = before.slice(before.length-end);
            const oldMarked = await apply(prefix+open+value+close+suffix);
            const oldProjection = markedInterval(oldMarked,open,close,oldPrefix,oldSuffix);
            if (oldProjection === null || readingText(oldProjection) !== readingText(before)) continue;
            const newMarked = await apply(prefix+open+changed+close+suffix);
            const newProjection = markedInterval(newMarked,open,close,oldPrefix,oldSuffix);
            if (newProjection !== null && readingText(newProjection) === result) hits.add(output);
            if (hits.size>1) return null;
        }
        if (hits.size) return hits.values().next().value;
    }
    const mapped = await projectMappedHistoryEdit(raw,before,after,apply,createDiff?.());
    return mapped ?? projectSourceParagraph(raw,filtered,replacement,apply,target);
}

export function createHistoryAccess({ host, regex, tauri, doc = document, toolSupport, groupId, nsfwPolicy, stripHistory, filterMutterPrompt, syncContext, customTags, stripCustomTags, contextKey, createDiff }) {
    const key = () => host.getCurrentChatId?.();
    const busy = () => Boolean(host.isGenerating?.() || host.is_send_press || host.streamingProcessor
        || doc.querySelector('#chat .edit_textarea'));
    const capture = () => {
        syncContext?.();
        const id = key();
        const chat = host.chat;
        const openAi = host.main_api === 'openai';
        const rows = id == null || id === '' || !Array.isArray(chat) ? []
            : historyRows(chat, { openAi, tauri, filterTools: toolSupport?.() ?? false });
        const rules = typeof customTags === 'function' ? (customTags() || []) : [];
        return {
            id, chat, rows, group:groupId?.(), character:host.this_chid,
            policy:nsfwPolicy?.(), customRules:rules, contextKey:contextKey?.() ?? '',
        };
    };
    const sameChat = snapshot => snapshot.id === key() && snapshot.chat === host.chat
        && snapshot.group === groupId?.() && snapshot.character === host.this_chid;
    const assertCurrent = (snapshot, row) => {
        if (!sameChat(snapshot) || snapshot.chat[row.id] !== row.message || row.message.mes !== row.raw
            || row.message.swipe_id !== row.swipe || row.message.is_system !== row.isSystem || row.message.is_user !== row.isUser) {
            throw new Error('这层楼已经变动。请关闭后重新打开。');
        }
        if (busy()) throw new Error('等生成结束或退出酒馆的楼层编辑后再保存。');
    };

    const placement = regex.regex_placement;
    const inputFor = (row, raw) => ({
        rawString: row.id === 0 && host.substituteParams
            && !raw.replace(/\{\{(?:user|char)\}\}/gi, '').includes('{{')
            ? host.substituteParams(raw) : raw,
        placement: row.isUser ? placement.USER_INPUT : placement.AI_OUTPUT,
        params: {isPrompt:true, depth:row.depth},
    });
    const apply = inputs => {
        if (!inputs.length) return [];
        if (tauri && typeof regex.getRegexedStringBatchAsync === 'function') return regex.getRegexedStringBatchAsync(inputs);
        return inputs.map(input => regex.getRegexedString(input.rawString, input.placement, input.params));
    };
    function isRealAssistantRow(row, text) {
        if (!row?.included || row.isUser || row.tool || row.message?.role === 'tool') return false;
        if (row.message?.partial === true || row.message?.example === true || row.message?.is_example === true) return false;
        if (/^example_/i.test(String(row.name || ''))) return false;
        return asText(text).trim().length > 0;
    }
    function applyCustomTagTrim(text, assistantTurn, customRules) {
        if (!stripCustomTags || assistantTurn == null || !Array.isArray(customRules) || !customRules.length) return text;
        const activeTags = [];
        for (const r of customRules) {
            if (r.mode === 'omit' || assistantTurn >= Number(r.mode)) activeTags.push(r.tag);
        }
        return activeTags.length ? stripCustomTags(text, activeTags) : text;
    }
    function baseOutgoingText(row, text, policy) {
        const floor = { ...row.message, mes: asText(text) };
        filterMutterPrompt?.([floor]);
        const message = { role: row.isUser ? "user" : "assistant", content: floor.mes };
        if (policy !== "history") stripHistory?.([message]);
        return message.content;
    }

    async function preview(snapshot, cancelled = () => false) {
        const candidates = snapshot.rows.filter(row => row.included && row.message.role !== "tool");
        const preCustom = new Map();
        for (let offset = 0; offset < candidates.length && !cancelled(); offset += 32) {
            const group = candidates.slice(offset, offset + 32);
            const texts = await apply(group.map(row => inputFor(row,row.raw)));
            group.forEach((row, index) => { preCustom.set(row, baseOutgoingText(row,texts[index],snapshot.policy)); });
            if (offset + group.length < candidates.length) await new Promise(resolve => setTimeout(resolve,0));
        }
        if (cancelled()) return snapshot.rows;
        let assistantTurn = 0;
        for (let i = snapshot.rows.length - 1; i >= 0; i--) {
            const row = snapshot.rows[i];
            const base = preCustom.get(row);
            row.assistantTurn = base !== undefined && isRealAssistantRow(row, base) ? assistantTurn++ : null;
        }
        for (const row of candidates) {
            const base = preCustom.get(row) ?? '';
            row.filtered = applyCustomTagTrim(base, row.assistantTurn, snapshot.customRules);
            row.parts = historyParagraphs(row.filtered);
        }
        return snapshot.rows;
    }

    async function resolveEdit(snapshot, row, value, part) {
        assertCurrent(snapshot,row);
        const current = capture();
        const fresh = current.rows[row.id];
        if (!fresh?.included || fresh.depth !== row.depth || current.policy !== snapshot.policy || current.contextKey !== snapshot.contextKey) {
            throw new Error("发送设置已变动。请关闭后重新打开，再核对这一楼。");
        }
        const run = async text => {
            const base = baseOutgoingText(fresh,(await apply([inputFor(fresh,text)]))[0],current.policy);
            return applyCustomTagTrim(base, row.assistantTurn, current.customRules);
        };
        if (await run(row.raw) !== row.filtered) throw new Error("发送设置已变动。请关闭后重新打开，再核对这一楼。");
        const edit = await projectHistoryEdit(row.raw,row.filtered,value,run,createDiff,part);
        assertCurrent(snapshot,row);
        return edit;
    }

    async function saveCurrent(snapshot, matches) {
        if (typeof host.saveChatConditional !== 'function') throw new Error('当前酒馆没有聊天保存接口。');
        if (await host.saveChatConditional() === false) throw new Error('酒馆没有确认保存。');
        // Some host versions report a failed save only in the UI, so check the local chat file.
        if (!host.getChatsFromFiles) return;
        if (!sameChat(snapshot)) throw new Error('聊天已切换，无法核对保存。');
        const file = String(snapshot.id);
        const groups = Boolean(snapshot.group);
        const saved = await host.getChatsFromFiles([{ file_name:file }],groups);
        let rows = saved?.[file];
        if (groups && rows?.[0]?.chat_metadata) rows = rows.slice(1);
        if (!sameChat(snapshot) || !Array.isArray(rows) || !matches(rows)) throw new Error('酒馆没有确认保存。');
    }

    async function write(snapshot, row, text) {
        assertCurrent(snapshot,row);
        if (text === row.raw) return { changed:false };
        if (typeof host.saveChatConditional !== 'function') throw new Error('当前酒馆没有聊天保存接口。');
        const message = row.message;
        const extra = message.extra;
        const swipe = row.swipe;
        const swipes = message.swipes;
        const swipeInfo = message.swipe_info;
        const oldSwipe = swipes?.[swipe];
        const oldInfo = swipeInfo?.[swipe];
        const activeSwipe = Number.isInteger(swipe) && Array.isArray(swipes) && swipe in swipes;
        const metadata = host.chat_metadata;
        const tainted = metadata?.tainted;
        message.mes = text;
        message.extra = { ...extra };
        delete message.extra.native;
        delete message.extra.reasoning_signature;
        delete message.extra.token_count;
        // A presentation override would still show the old version after editing the real floor.
        delete message.extra.display_text;
        if (metadata) metadata.tainted = true;
        if (activeSwipe) {
            swipes[swipe] = text;
            if (oldInfo && Array.isArray(swipeInfo)) swipeInfo[swipe] = { ...oldInfo, extra:{ ...message.extra } };
        }
        const expectedExtra = message.extra;
        const savedTextIs = (rows, value) => rows[row.id]?.mes === value
            && (!activeSwipe || rows[row.id]?.swipes?.[swipe] === value);
        try {
            await saveCurrent(snapshot, rows => savedTextIs(rows,text));
        } catch {
            if (!sameChat(snapshot) || snapshot.chat[row.id] !== message || message.mes !== text
                || message.swipe_id !== swipe || message.extra !== expectedExtra) {
                throw new Error('保存结果未确认，聊天已经变化。请重新打开并核对这一楼。');
            }
            message.mes = row.raw;
            if (extra === undefined) delete message.extra; else message.extra = extra;
            if (activeSwipe) {
                swipes[swipe] = oldSwipe;
                if (oldInfo && Array.isArray(swipeInfo)) swipeInfo[swipe] = oldInfo;
            }
            if (metadata) {
                if (tainted === undefined) delete metadata.tainted; else metadata.tainted = tainted;
            }
            try { await saveCurrent(snapshot,rows => savedTextIs(rows,row.raw)); } catch {
                throw new Error('写入未确认，酒馆也未确认恢复。请检查存档，当前编辑内容仍在。');
            }
            throw new Error('保存失败，原文已恢复。当前编辑内容仍在。');
        }
        if (!sameChat(snapshot) || snapshot.chat[row.id] !== message) return { changed:true };
        const events = host.event_types;
        try {
            if (events?.MESSAGE_EDITED) await host.eventSource.emit(events.MESSAGE_EDITED,row.id);
        } catch { /* A listener failure must not prevent the native floor redraw. */ }
        try {
            if (sameChat(snapshot) && snapshot.chat[row.id] === message) {
                const mounted = doc.querySelector(`#chat .mes[mesid="${row.id}"]`);
                if (mounted) host.updateMessageBlock?.(row.id,message);
                if (mounted && host.finalizeMessageContent) await host.finalizeMessageContent(row.id,events?.MESSAGE_UPDATED);
                else if (events?.MESSAGE_UPDATED) await host.eventSource.emit(events.MESSAGE_UPDATED,row.id);
            }
        } catch {
            return { changed:true, displayPending:true };
        }
        return { changed:true };
    }

    async function writeBatch(snapshot, entries) {
        if (!Array.isArray(entries) || !entries.length) {
            return { changed: false, committed: 0, displayPending: false };
        }
        const seen = new Set();
        const staged = [];
        for (const item of entries) {
            if (!item || !item.row) continue;
            const row = item.row;
            if (seen.has(row.id)) continue;
            seen.add(row.id);
            assertCurrent(snapshot, row);
            const text = asText(item.text);
            if (text === row.raw) continue;
            const message = row.message;
            const swipe = row.swipe;
            const swipes = message.swipes;
            const swipeInfo = message.swipe_info;
            const activeSwipe = Number.isInteger(swipe) && Array.isArray(swipes) && swipe in swipes;
            staged.push({
                row, text, message, oldRaw: row.raw,
                oldExtra: message.extra, swipe, swipes, swipeInfo,
                oldSwipe: swipes?.[swipe], oldInfo: swipeInfo?.[swipe], activeSwipe,
                expectedExtra: null,
            });
        }
        if (!staged.length) return { changed: false, committed: 0, displayPending: false };
        if (typeof host.saveChatConditional !== 'function') throw new Error('当前酒馆没有聊天保存接口。');
        const metadata = host.chat_metadata;
        const oldTainted = metadata?.tainted;
        for (const item of staged) {
            item.message.mes = item.text;
            item.message.extra = { ...item.oldExtra };
            delete item.message.extra.native;
            delete item.message.extra.reasoning_signature;
            delete item.message.extra.token_count;
            delete item.message.extra.display_text;
            item.expectedExtra = item.message.extra;
            if (item.activeSwipe) {
                item.swipes[item.swipe] = item.text;
                if (item.oldInfo && Array.isArray(item.swipeInfo)) {
                    item.swipeInfo[item.swipe] = { ...item.oldInfo, extra: { ...item.message.extra } };
                }
            }
        }
        if (metadata) metadata.tainted = true;
        const allSavedAs = (rows, useOriginal) => staged.every(item => {
            const want = useOriginal ? item.oldRaw : item.text;
            return rows[item.row.id]?.mes === want
                && (!item.activeSwipe || rows[item.row.id]?.swipes?.[item.swipe] === want);
        });
        try {
            await saveCurrent(snapshot, rows => allSavedAs(rows, false));
        } catch {
            const untouched = sameChat(snapshot) && staged.every(item =>
                snapshot.chat[item.row.id] === item.message
                && item.message.mes === item.text
                && item.message.swipe_id === item.swipe
                && item.message.extra === item.expectedExtra);
            if (!untouched) {
                throw new Error('批量保存结果未确认，聊天已经变化。请重新打开并核对。');
            }
            for (const item of staged) {
                item.message.mes = item.oldRaw;
                if (item.oldExtra === undefined) delete item.message.extra;
                else item.message.extra = item.oldExtra;
                if (item.activeSwipe) {
                    item.swipes[item.swipe] = item.oldSwipe;
                    if (item.oldInfo && Array.isArray(item.swipeInfo)) item.swipeInfo[item.swipe] = item.oldInfo;
                }
            }
            if (metadata) {
                if (oldTainted === undefined) delete metadata.tainted;
                else metadata.tainted = oldTainted;
            }
            try { await saveCurrent(snapshot, rows => allSavedAs(rows, true)); } catch {
                throw new Error('批量写入未确认，酒馆也未确认恢复。请检查存档。');
            }
            throw new Error('批量保存失败，所有楼层原文已恢复。');
        }
        if (!sameChat(snapshot)) return { changed: true, committed: staged.length, displayPending: false };
        const events = host.event_types;
        let displayPending = false;
        for (const item of staged) {
            if (!sameChat(snapshot) || snapshot.chat[item.row.id] !== item.message) continue;
            try {
                if (events?.MESSAGE_EDITED) await host.eventSource.emit(events.MESSAGE_EDITED, item.row.id);
            } catch { /* A listener failure must not prevent the native floor redraw. */ }
            try {
                if (sameChat(snapshot) && snapshot.chat[item.row.id] === item.message) {
                    const mounted = doc.querySelector(`#chat .mes[mesid="${item.row.id}"]`);
                    if (mounted) host.updateMessageBlock?.(item.row.id, item.message);
                    if (mounted && host.finalizeMessageContent) await host.finalizeMessageContent(item.row.id, events?.MESSAGE_UPDATED);
                    else if (events?.MESSAGE_UPDATED) await host.eventSource.emit(events.MESSAGE_UPDATED, item.row.id);
                }
            } catch {
                displayPending = true;
            }
        }
        return { changed: true, committed: staged.length, displayPending };
    }

    async function remove(snapshot, row) {
        assertCurrent(snapshot,row);
        if (!host.deleteMessage || !host.saveChatConditional) throw new Error('当前酒馆没有聊天删除或保存接口。');
        if (!tauri && !doc.querySelector(`#chat > .mes[mesid="${row.id}"]`)) {
            const first = host.getFirstDisplayedMessageId?.();
            if (Number.isInteger(first) && first > row.id && host.showMoreMessages) {
                await host.showMoreMessages(first-row.id);
            }
            assertCurrent(snapshot,row);
        }
        await host.deleteMessage(row.id,undefined,false,false);
        if (!sameChat(snapshot)) throw new Error('聊天已切换，请打开原聊天确认删除结果。');
        if (snapshot.chat.includes(row.message)) throw new Error('酒馆没有删掉这一楼。');
        const remaining = snapshot.chat.map(message => message.mes);
        try { await saveCurrent(snapshot,rows => rows.length === remaining.length
            && rows.every((message,id) => message.mes === remaining[id])); }
        catch { throw new Error('这一楼已在界面移除，酒馆尚未确认保存。请重新打开聊天核对。'); }
    }

    return { capture, sameChat, preview, resolveEdit, write, writeBatch, remove };
}

// Use the host Markdown engine without rerunning the chat display hooks on the filtered text.
export function historyMarkdown(text, { converter, sanitizer, encodeTags, fix }) {
    if (!converter?.makeHtml || !sanitizer?.sanitize) return null;
    let source = fix ? fix(text,true) : text;
    if (encodeTags) source = source.replaceAll('<','&lt;').replace(/^([ \t]*>+)|>/gm,(_, block)=>block || '&gt;');
    // Match the quote styles used by Tavern. Skip HTML attributes and code.
    const quotes = /<style>[\s\S]*?<\/style>|<[^>\n]*>|```[\s\S]*?```|~~~[\s\S]*?~~~|``[^\n]*?``|`[^\n]*?`|("[^"\n]*?")|(“[^”\n]*?”)|(«[^»\n]*?»)|(「[^」\n]*?」)|(『[^』\n]*?』)|(＂[^＂\n]*?＂)/gi;
    source = source.replace(quotes,(match,...groups)=>groups.slice(0,6).some(Boolean) ? '<q>'+match+'</q>' : match);
    return sanitizer.sanitize(converter.makeHtml(source),{
        RETURN_DOM_FRAGMENT:true,
        ALLOWED_TAGS:['p','br','em','i','strong','b','q','u','s','del','small','sub','sup','ruby','rt','rp','blockquote',
            'h1','h2','h3','h4','h5','h6','hr','ul','ol','li','pre','code','table','thead','tbody','tr','th','td','a'],
        ALLOWED_ATTR:[], ALLOW_ARIA_ATTR:false, ALLOW_DATA_ATTR:false,
    });
}

function fencedRanges(text) {
    const ranges = [];
    let open;
    for (const line of text.matchAll(/^[ ]{0,3}(`{3,}|~{3,})([^\n]*)$/gm)) {
        const marker = line[1];
        if (!open) open = { marker, start:line.index };
        else if (marker[0] === open.marker[0] && marker.length >= open.marker.length && !line[2].trim()) {
            ranges.push([open.start,line.index+line[0].length]);
            open = undefined;
        }
    }
    if (open) ranges.push([open.start,text.length]);
    return ranges;
}

export function historyParagraphs(text) {
    const source = lf(text);
    const fences = fencedRanges(source);
    let structure = source;
    for (const [start,end] of fences) {
        structure = structure.slice(0,start) + structure.slice(start,end).replace(/[^\n]/g,' ') + structure.slice(end);
    }
    const sections = /<(zy|history_summary|todo|content|user_input|status)\s*>([\s\S]*?)<\/\1\s*>/gi;
    const parts = [];
    function add(start, end, title = '') {
        const section = title;
        const body = source.slice(start,end);
        let at = 0;
        function part(stop) {
            const raw = body.slice(at,stop);
            const content = raw.trim();
            if (!content) return;
            const from = start + at + raw.length - raw.trimStart().length;
            parts.push({ start:from, end:from+content.length, text:content, title, section });
            title = '';
        }
        for (const gap of body.matchAll(/\n[ \t]*\n(?:[ \t]*\n)*/g)) {
            if (fences.some(([from,to])=>start+gap.index>=from && start+gap.index<to)) continue;
            part(gap.index);
            at = gap.index + gap[0].length;
        }
        part(body.length);
    }
    let cursor = 0;
    for (const section of structure.matchAll(sections)) {
        add(cursor,section.index);
        const from = section.index + section[0].indexOf('>') + 1;
        add(from,from+section[2].length,section[1].toLowerCase());
        cursor = section.index + section[0].length;
    }
    add(cursor,source.length);
    return parts;
}

export function createHistoryEditor({ access, doc = document, events, eventSource, renderMarkup, language = () => 'zh', theme }) {
    const words = {
        zh: {
            title:'历史记录修改', hint:'按当前预设、工具箱上下文管理与状态栏设置显示发送时保留的楼层文字。双击一段即可改；勾选「AI楼层/用户楼层」可过滤显示与批量操作范围，所有勾选项会自动记忆。',
            helpTip:'查看说明',
            search:'搜索文字、角色或 #楼号', close:'关闭', undo:'撤销修改', maximize:'最大化', restore:'还原大小',
            filterAi:'AI楼层', filterUser:'用户楼层',
            noRoleSelected:'请至少勾选「AI楼层」或「用户楼层」。',
            showEmpty:'显示隐藏楼层', includeRaw:'搜原文', includeRawTip:'顶部搜索框同时检索每楼隐藏的完整原文', matchInSource:line=>'原文第 '+line+' 行', empty:'没有符合条件的楼层。', noChat:'打开一段聊天后即可查看。', loading:'正在整理历史…',
            sortDesc:'↓ 最新', sortAsc:'↑ 最早', sortTip:'切换最新楼在前 / 最早楼在前',
            foldAll:'收起长楼', unfoldAll:'展开全部', foldTip:'长楼折叠为 3 行预览，方便快速划动',
            expandFloor:'展开全文', collapseFloor:'收起',
            jumpPh:'跳 #楼号', jumpGo:'跳', jumpTop:'到顶部', jumpBottom:'到底部',
            jumpNotFound:id=>`未找到 #${id} 楼（共 0 处匹配或超出楼层范围）。`,
            jumpFilteredOut:id=>`#${id} 楼被当前筛选（搜索/AI与用户楼层/楼层范围）隐藏了，调整上方选项即可查看。`,
            restoredAt:id=>`已回到上次浏览位置 #${id} 楼`,
            charsShort:n=>n>=1000?(n/1000).toFixed(1)+'k字':n+'字',
            count:(n,total)=>n+'/'+total+' 楼', more:'继续显示', nothing:'发送时没有保留文字', hidden:'酒馆已隐藏', technical:'工具消息',
            edit:'编辑', raw:'原文', remove:'删楼', cancel:'取消', save:'保存', removeOk:'删除整楼',
            saving:'正在保存…', edited:'已保存。', renderPending:'已保存，聊天显示将在重新打开时更新。', removed:'已删除这一楼。', undone:'已撤销。',
            user:'用户', assistant:'AI', lost:'已切换聊天。', draft:'放弃未保存的修改？',
            unmapped:'无法确认这段在原楼中的位置，草稿留在这里。',
            editNote:'清空文字再保存即可删掉这段。', rawNote:'这里修改的是当前分支整楼原文。',
            editDepth:'编辑文字', deleteQuestion:'删除整楼及它的所有分支？',
            failed:'读取失败，请关闭后重新打开。', conflict:'楼层有变动，请关闭后重新打开。',
            batchToggle:'批量替换', rangePh:'楼层范围如 10-30', rangeBad:'楼层范围格式有误（示例：10-30、#5、1, 10-20、10-、-20）。',
            batchFindPh:'查找文字（支持多行长段落，不限字数，保留空格与换行）',
            batchReplacePh:'替换为（留空即删除所查文字，不限字数）',
            scopeLabel:'作用范围', scopeFiltered:'仅修改AI看到的部分', scopeRaw:'修改整楼原文',
            ignoreCase:'不区分大小写', onlyHit:'只看命中楼层', selectAllHit:'全选命中', clearSel:'清空勾选',
            hitBadge:n=>`命中 ${n} 处`,
            batchApplyReplace:n=>`批量替换（${n} 处）`, batchApplyDelete:n=>`批量删除（${n} 处）`,
            batchSummaryEmpty:'输入要查找的文字以预览全聊天命中统计。',
            batchSummaryNone:'当前范围内没有命中楼层。',
            batchSummaryOutOfRange:(sel,matched)=>`已勾选 ${sel} 楼均不在当前范围内（范围内另有 ${matched} 楼命中），请点「清空勾选」或调整范围。`,
            batchSummarySelNoHit:(sel,matched)=>`当前范围内已勾选的 ${sel} 楼无命中（范围内另有 ${matched} 楼命中），请点「清空勾选」或改选命中楼层。`,
            batchSummary:(floors,hits,sel)=>sel>0
                ? `已勾选 ${sel} 楼中命中 ${floors} 楼（共 ${hits} 处）`
                : `范围内共命中 ${floors} 楼（共 ${hits} 处，未勾选则处理全部命中）`,
            batchConfirmReplace:(floors,hits,scope)=>`确定将 ${floors} 层楼中的 ${hits} 处命中替换为新内容？（作用层：${scope}）`,
            batchConfirmDelete:(floors,hits,scope)=>`确定删除 ${floors} 层楼中的 ${hits} 处命中文字？（作用层：${scope}）`,
            batchDoneReplace:(floors,hits)=>`已批量替换 ${floors} 楼（共 ${hits} 处）。`,
            batchDoneDelete:(floors,hits)=>`已批量删除 ${floors} 楼（共 ${hits} 处）。`,
            batchSkipped:ids=>` 已跳过 ${ids}（无法安全映射回原文，可切至「修改整楼原文」处理）。`,
            batchAllSkipped:ids=>`以下楼层无法安全映射回原文：${ids}，请切换为「修改整楼原文」再执行。`,
            undoBatch:n=>`撤销批量(${n}楼)`, undoneBatch:n=>`已撤销批量修改（恢复 ${n} 楼）。`,
            selectFloor:id=>`选择 #${id} 楼`,
        },
        en: {
            title:'Edit chat history', hint:'Review retained text under current preset & context settings. Double-click a paragraph to edit; AI/User checkboxes filter both the list and batch operations, and options are remembered.',
            helpTip:'Help',
            search:'Search text, names, or #floor', close:'Close', undo:'Undo edit', maximize:'Maximize', restore:'Restore size',
            filterAi:'AI floors', filterUser:'User floors',
            noRoleSelected:'Select at least "AI floors" or "User floors".',
            showEmpty:'Show hidden floors', includeRaw:'Search source', includeRawTip:'Also search hidden full raw source in the top search box', matchInSource:line=>'Source line '+line, empty:'No matching floors.', noChat:'Open a chat to see its history.', loading:'Reading history…',
            sortDesc:'↓ Newest', sortAsc:'↑ Oldest', sortTip:'Toggle newest-first / oldest-first order',
            foldAll:'Fold long', unfoldAll:'Expand all', foldTip:'Clamp floors to 3-line previews for fast scrolling',
            expandFloor:'Expand', collapseFloor:'Fold',
            jumpPh:'Jump #', jumpGo:'Go', jumpTop:'Top', jumpBottom:'Bottom',
            jumpNotFound:id=>`Floor #${id} not found.`,
            jumpFilteredOut:id=>`Floor #${id} is hidden by current search, role, or floor range filter.`,
            restoredAt:id=>`Restored last position: #${id}`,
            charsShort:n=>n>=1000?(n/1000).toFixed(1)+'k':String(n),
            count:(n,total)=>n+'/'+total+' floors', more:'Show more', nothing:'No text retained for sending', hidden:'Hidden by Tavern', technical:'Tool message',
            edit:'Edit', raw:'Source', remove:'Delete', cancel:'Cancel', save:'Save', removeOk:'Delete floor',
            saving:'Saving…', edited:'Saved.', renderPending:'Saved. Reopen the chat to update its display.', removed:'Floor deleted.', undone:'Edit undone.',
            user:'User', assistant:'AI', lost:'Chat changed.', draft:'Discard the unsaved edit?',
            unmapped:'Could not locate this paragraph safely. Your draft is still here.',
            editNote:'To delete this text, empty the field and save.', rawNote:'This edits the entire source of the current swipe.',
            editDepth:'Edit text', deleteQuestion:'Delete this floor and all its swipes?',
            failed:'Could not read history. Close and reopen.', conflict:'This floor changed. Close and reopen.',
            batchToggle:'Batch replace', rangePh:'Floor range e.g. 10-30', rangeBad:'Invalid floor range (e.g. 10-30, #5, 1, 10-20, 10-, -20).',
            batchFindPh:'Find text (unlimited multiline paragraphs, keeps spaces & newlines)',
            batchReplacePh:'Replace with (leave empty to delete matches)',
            scopeLabel:'Scope', scopeFiltered:'AI-visible text only', scopeRaw:'Full raw source',
            ignoreCase:'Ignore case', onlyHit:'Matched only', selectAllHit:'Select matched', clearSel:'Clear',
            hitBadge:n=>`${n} match${n===1?'':'es'}`,
            batchApplyReplace:n=>`Replace (${n})`, batchApplyDelete:n=>`Delete (${n})`,
            batchSummaryEmpty:'Enter text to find for a full-chat match preview.',
            batchSummaryNone:'No matching floors in the current range.',
            batchSummaryOutOfRange:(sel,matched)=>`All ${sel} selected floor(s) are outside the current range (${matched} other matched floor(s) in range). Click "Clear" or adjust the range.`,
            batchSummarySelNoHit:(sel,matched)=>`None of the ${sel} selected floor(s) in range matched (${matched} other matched floor(s) in range). Click "Clear" or select matched floors.`,
            batchSummary:(floors,hits,sel)=>sel>0
                ? `${floors} matched among ${sel} selected (${hits} occurrences)`
                : `${floors} matched floors in range (${hits} occurrences; none checked = all matched)`,
            batchConfirmReplace:(floors,hits,scope)=>`Replace ${hits} occurrence(s) across ${floors} floor(s)? (Scope: ${scope})`,
            batchConfirmDelete:(floors,hits,scope)=>`Delete ${hits} occurrence(s) across ${floors} floor(s)? (Scope: ${scope})`,
            batchDoneReplace:(floors,hits)=>`Replaced ${hits} occurrence(s) across ${floors} floor(s).`,
            batchDoneDelete:(floors,hits)=>`Deleted ${hits} occurrence(s) across ${floors} floor(s).`,
            batchSkipped:ids=>` Skipped ${ids} (could not safely map to source; switch to "Full raw source").`,
            batchAllSkipped:ids=>`Could not safely map ${ids} to source. Switch to "Full raw source" and retry.`,
            undoBatch:n=>`Undo batch (${n})`, undoneBatch:n=>`Batch undone (${n} floor(s) restored).`,
            selectFloor:id=>`Select floor #${id}`,
        },
    };
    const w = () => words[language()] || words.en;
    const renderedParts = new WeakMap();
    const viewMemory = new Map();
    const expandedFloors = new Set();
    let reader, sourcePanel, sourceStatus, sourceScroll, sourceOpener;
    let dialog, list, search, rangeInput, status, tally, includeAi, includeUser, all, includeRaw, undoButton, snapshot, draft, undo, epoch = 0, limit = 100, waiting = false, saving = false;
    let helpButton, helpBox, sortButton, foldButton, jumpInput;
    let sortDesc = true, foldLong = false, pendingRestoreChatId = null, lastRenderedRows = [];
    let batchToggleButton, batchPanel, batchFind, batchReplace, batchScope, batchIgnoreCase, batchOnlyHit, batchSelectAllBtn, batchClearSelBtn, batchSummaryEl, batchApplyBtn;
    let batchOpen = false;
    const selectedFloors = new Set();
    let opener, refreshNotice, refreshTimer = null, searchTimer = null;
    const view = doc.defaultView;
    const fieldHeightKey = 'yw-history-editor-height';
    const prefsStorageKey = 'yw-history-editor-prefs';
    const viewsStorageKey = 'yw-history-editor-views';
    const defaultPrefs = {
        includeAi: true,
        includeUser: false,
        includeRaw: false,
        showEmpty: false,
        sortDesc: true,
        foldLong: false,
        batchOpen: false,
        batchScope: 'filtered',
        batchIgnoreCase: false,
        batchOnlyHit: false,
        maximized: false,
    };
    function loadPrefs() {
        try {
            const raw = view.localStorage.getItem(prefsStorageKey);
            if (!raw) return { ...defaultPrefs };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return { ...defaultPrefs };
            return {
                includeAi: typeof parsed.includeAi === 'boolean' ? parsed.includeAi : defaultPrefs.includeAi,
                includeUser: typeof parsed.includeUser === 'boolean' ? parsed.includeUser : defaultPrefs.includeUser,
                includeRaw: typeof parsed.includeRaw === 'boolean' ? parsed.includeRaw : defaultPrefs.includeRaw,
                showEmpty: typeof parsed.showEmpty === 'boolean' ? parsed.showEmpty : defaultPrefs.showEmpty,
                sortDesc: typeof parsed.sortDesc === 'boolean' ? parsed.sortDesc : defaultPrefs.sortDesc,
                foldLong: typeof parsed.foldLong === 'boolean' ? parsed.foldLong : defaultPrefs.foldLong,
                batchOpen: typeof parsed.batchOpen === 'boolean' ? parsed.batchOpen : defaultPrefs.batchOpen,
                batchScope: parsed.batchScope === 'raw' ? 'raw' : 'filtered',
                batchIgnoreCase: typeof parsed.batchIgnoreCase === 'boolean' ? parsed.batchIgnoreCase : defaultPrefs.batchIgnoreCase,
                batchOnlyHit: typeof parsed.batchOnlyHit === 'boolean' ? parsed.batchOnlyHit : defaultPrefs.batchOnlyHit,
                maximized: typeof parsed.maximized === 'boolean' ? parsed.maximized : defaultPrefs.maximized,
            };
        } catch { return { ...defaultPrefs }; }
    }
    const prefs = loadPrefs();
    sortDesc = prefs.sortDesc;
    foldLong = prefs.foldLong;
    batchOpen = prefs.batchOpen;
    function savePrefs() {
        prefs.includeAi = includeAi ? Boolean(includeAi.checked) : prefs.includeAi;
        prefs.includeUser = includeUser ? Boolean(includeUser.checked) : prefs.includeUser;
        prefs.includeRaw = includeRaw ? Boolean(includeRaw.checked) : prefs.includeRaw;
        prefs.showEmpty = all ? Boolean(all.checked) : prefs.showEmpty;
        prefs.sortDesc = Boolean(sortDesc);
        prefs.foldLong = Boolean(foldLong);
        prefs.batchOpen = Boolean(batchOpen);
        prefs.batchScope = batchScope?.value === 'raw' ? 'raw' : 'filtered';
        prefs.batchIgnoreCase = batchIgnoreCase ? Boolean(batchIgnoreCase.checked) : prefs.batchIgnoreCase;
        prefs.batchOnlyHit = batchOnlyHit ? Boolean(batchOnlyHit.checked) : prefs.batchOnlyHit;
        prefs.maximized = dialog ? dialog.classList.contains('ywh-maximized') : prefs.maximized;
        try { view.localStorage.setItem(prefsStorageKey, JSON.stringify(prefs)); } catch { /* Storage is optional. */ }
    }
    function loadStoredViews() {
        try {
            const raw = view.localStorage.getItem(viewsStorageKey);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return;
            for (const [chatId, entry] of Object.entries(parsed)) {
                if (!entry || typeof entry !== 'object') continue;
                const floorId = Number.isInteger(entry.floorId) && entry.floorId >= 0 ? entry.floorId : null;
                const scrollTop = Number.isFinite(entry.scrollTop) && entry.scrollTop >= 0 ? entry.scrollTop : 0;
                viewMemory.set(chatId, { floorId, scrollTop });
            }
        } catch { /* Storage is optional. */ }
    }
    function saveStoredViews() {
        try {
            const entries = Array.from(viewMemory.entries()).slice(-20);
            const obj = {};
            for (const [k, v] of entries) obj[k] = { floorId: v.floorId, scrollTop: v.scrollTop };
            view.localStorage.setItem(viewsStorageKey, JSON.stringify(obj));
        } catch { /* Storage is optional. */ }
    }
    loadStoredViews();
    let fieldHeight = 0, heightTimer = null;
    try { fieldHeight = Number(view.localStorage.getItem(fieldHeightKey)) || 0; } catch { /* Storage is optional. */ }
    function saveFieldHeight() {
        if (heightTimer === null) return;
        clearTimeout(heightTimer);
        heightTimer = null;
        try { view.localStorage.setItem(fieldHeightKey,String(fieldHeight)); } catch { /* Keep it for this page. */ }
    }
    // Native dragging writes an inline pixel height. Viewport clamps do not change it.
    const fieldResize = new view.MutationObserver(([{ target:field }])=>{
        if (!field.isConnected || !field.style.height.endsWith('px')) return;
        const height = Math.round(Number.parseFloat(field.style.height));
        if (!Number.isFinite(height) || height <= 0 || height === fieldHeight) return;
        fieldHeight = height;
        clearTimeout(heightTimer);
        heightTimer = setTimeout(saveFieldHeight,150);
    });
    const element = (tag, className, text) => {
        const node = doc.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    const button = (text, action, className = '') => {
        const node = element('button',className,text);
        node.type = 'button';
        node.addEventListener('click',action);
        return node;
    };
    const say = text => { status.textContent = text; if (sourcePanel) sourceStatus.textContent = text; };
    const allowed = row => !row.tool && !saving;
    function setSaving(value) {
        saving = value;
        dialog.setAttribute('aria-busy', String(value));
        for (const control of dialog.querySelectorAll('button,textarea,input,select')) {
            if (value) {
                if (!control.disabled) { control.disabled = true; control.dataset.ywhBusyLock = 'true'; }
            } else if (control.dataset.ywhBusyLock === 'true') {
                control.disabled = false;
                delete control.dataset.ywhBusyLock;
            }
        }
    }
    function confirmDiscard() {
        if (!draft?.field || draft.field.value === draft.initial) return true;
        return doc.defaultView.confirm(w().draft);
    }
    function hideSource(focus = true) {
        if (!sourcePanel || sourcePanel.hidden) return;
        sourcePanel.hidden = true;
        sourcePanel.replaceChildren();
        dialog.classList.remove('ywh-source-open');
        reader.hidden = false;
        list.scrollTop = sourceScroll;
        if (focus) sourceOpener?.focus?.({preventScroll:true});
        sourceOpener = null;
    }
    function cancelDraft() {
        const inSource = !sourcePanel.hidden;
        draft = null;
        if (inSource) hideSource();
        else render();
    }
    function close() {
        if (saving || !confirmDiscard()) return;
        if (!sourcePanel.hidden) cancelDraft();
        else { rememberViewPosition(); dialog.close(); }
    }
    function showSource(hit) {
        fieldResize.disconnect();
        sourceScroll = list.scrollTop;
        sourceOpener = doc.activeElement;
        const heading = element('header','ywh-head');
        const name = draft.row.name ? ' · '+draft.row.name : '';
        heading.append(element('h2','ywh-title',w().raw+' #' + draft.row.id + name));
        if (hit) heading.append(element('span','ywh-line-label',w().matchInSource(hit.line)));
        sourcePanel.replaceChildren(heading,sourceStatus,renderDraft());
        dialog.classList.add('ywh-source-open');
        reader.hidden = true;
        sourcePanel.hidden = false;
        const field = draft.field;
        if (!hit) return;
        field.focus({preventScroll:true});
        field.setSelectionRange(hit.start,hit.end);
        moveToSourceLine(field,hit.start);
    }
    function moveToSourceLine(field,index) {
        if (index === 0) return;
        // Match the textarea wrapping so this also locates hits in long lines on narrow screens.
        const measure = element('div','ywh-source-measure');
        const style = doc.defaultView.getComputedStyle(field);
        for (const prop of ['fontFamily','fontSize','lineHeight','fontWeight','letterSpacing','tabSize','paddingInlineStart','paddingInlineEnd','paddingTop']) {
            measure.style[prop] = style[prop];
        }
        measure.style.width = field.clientWidth+'px';
        const cursor = element('span','','\u200b');
        measure.append(field.value.slice(0,index),cursor,field.value.slice(index));
        sourcePanel.append(measure);
        field.scrollTop = Math.max(0,cursor.offsetTop - field.clientHeight / 3);
        measure.remove();
    }
    function create() {
        if (!doc.getElementById('yw-history-css')) {
            const link = element('link');
            link.id = 'yw-history-css';
            link.rel = 'stylesheet';
            link.href = new URL('./history-editor.css?v=' + HISTORY_EDITOR_VERSION,import.meta.url).href;
            doc.head.appendChild(link);
        }
        dialog = element('dialog','yw-history');
        dialog.setAttribute('aria-labelledby','yw-history-title');
        const panel = reader = element('div','ywh-panel');
        const head = element('header','ywh-head');
        const heading = element('h2','ywh-title',w().title);
        heading.id = 'yw-history-title';
        const titleBadge = element('span','ywh-title-ico');
        titleBadge.setAttribute('aria-hidden','true');
        titleBadge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M9 8h6"/><path d="M9 12h4"/></svg>';
        helpBox = element('p','ywh-hint ywh-help-pop',w().hint);
        helpBox.hidden = true;
        helpButton = button('?',()=>{
            helpBox.hidden = !helpBox.hidden;
            helpButton.classList.toggle('ywh-active',!helpBox.hidden);
            helpButton.setAttribute('aria-expanded',String(!helpBox.hidden));
        },'ywh-help-btn');
        helpButton.title = w().helpTip;
        helpButton.setAttribute('aria-label',w().helpTip);
        helpButton.setAttribute('aria-expanded','false');
        const closeButton = button('×',close,'ywh-close');
        closeButton.setAttribute('aria-label',w().close);
        const maximize = button('⤢',()=>{
            const expanded = dialog.classList.toggle('ywh-maximized');
            maximize.textContent = expanded ? '⤡' : '⤢';
            maximize.title = expanded ? w().restore : w().maximize;
            maximize.setAttribute('aria-label',maximize.title);
            maximize.setAttribute('aria-pressed',String(expanded));
            savePrefs();
        },'ywh-maximize');
        if (prefs.maximized) {
            dialog.classList.add('ywh-maximized');
            maximize.textContent = '\u2921';
            maximize.title = w().restore;
            maximize.setAttribute('aria-label',w().restore);
            maximize.setAttribute('aria-pressed','true');
        } else {
            maximize.title = w().maximize;
            maximize.setAttribute('aria-label',w().maximize);
            maximize.setAttribute('aria-pressed','false');
        }
        head.append(titleBadge,heading,helpButton,maximize,closeButton);
        const tools = element('div','ywh-tools');
        search = element('input','ywh-search');
        search.type = 'search';
        search.placeholder = w().search;
        search.setAttribute('aria-label',w().search);
        search.addEventListener('input',()=>{
            clearTimeout(searchTimer);
            searchTimer = setTimeout(()=>{ limit=100; list.scrollTop=0; render(); },100);
        });
        batchToggleButton = button(w().batchToggle,()=>{
            batchOpen = !batchOpen;
            batchPanel.hidden = !batchOpen;
            batchToggleButton.classList.toggle('ywh-active',batchOpen);
            batchToggleButton.setAttribute('aria-expanded',String(batchOpen));
            savePrefs();
            if (batchOpen && !batchFind.value) {
                const q = search.value;
                if (q && !/^#\d+$/.test(q.trim())) batchFind.value = q;
            }
            render();
        },'ywh-batch-toggle');
        batchToggleButton.classList.toggle('ywh-active',batchOpen);
        batchToggleButton.setAttribute('aria-expanded',String(batchOpen));
        undoButton = button(w().undo,undoEdit);
        tools.append(search,batchToggleButton,undoButton);
        const filters = element('div','ywh-filters');
        const toggle = (label, callback, cls = '') => {
            const wrapper = element('label', cls ? cls + '-lbl' : '');
            const input = element('input', cls);
            input.type = 'checkbox';
            input.addEventListener('change',callback);
            wrapper.append(input,element('span','',label));
            filters.append(wrapper);
            return input;
        };
        const changeFilter = control => {
            if (confirmDiscard()) { draft=null; list.scrollTop=0; savePrefs(); render(); }
            else control.checked = !control.checked;
        };
        includeAi = toggle(w().filterAi,()=>changeFilter(includeAi),'ywh-filter-ai');
        includeAi.checked = prefs.includeAi;
        includeUser = toggle(w().filterUser,()=>changeFilter(includeUser),'ywh-filter-user');
        includeUser.checked = prefs.includeUser;
        includeRaw = toggle(w().includeRaw,()=>changeFilter(includeRaw),'ywh-filter-raw');
        includeRaw.checked = prefs.includeRaw;
        includeRaw.parentElement.title = w().includeRawTip;
        all = toggle(w().showEmpty,()=>changeFilter(all),'ywh-filter-hidden');
        all.checked = prefs.showEmpty;
        rangeInput = element('input','ywh-range');
        rangeInput.type = 'text';
        rangeInput.placeholder = w().rangePh;
        rangeInput.setAttribute('aria-label',w().rangePh);
        rangeInput.addEventListener('input',()=>{
            clearTimeout(searchTimer);
            searchTimer = setTimeout(()=>{ limit=100; list.scrollTop=0; render(); },80);
        });
        sortButton = button(w().sortDesc,()=>{
            sortDesc = !sortDesc;
            syncNavButtons();
            savePrefs();
            limit = 100;
            list.scrollTop = 0;
            render();
        },'ywh-nav-btn ywh-sort-btn');
        sortButton.title = w().sortTip;
        foldButton = button(w().foldAll,()=>{
            foldLong = !foldLong;
            expandedFloors.clear();
            syncNavButtons();
            savePrefs();
            render();
        },'ywh-nav-btn ywh-fold-btn');
        foldButton.title = w().foldTip;
        const jumpBox = element('span','ywh-jump-box');
        jumpInput = element('input','ywh-jump-input');
        jumpInput.type = 'text';
        jumpInput.inputMode = 'numeric';
        jumpInput.placeholder = w().jumpPh;
        jumpInput.setAttribute('aria-label',w().jumpPh);
        jumpInput.addEventListener('keydown',e=>{
            if (e.key === 'Enter') { e.preventDefault(); jumpToInput(); }
        });
        const jumpGo = button(w().jumpGo,()=>jumpToInput(),'ywh-jump-go');
        const jumpTopBtn = button('⤒',()=>{ if (list) list.scrollTop = 0; },'ywh-jump-edge');
        jumpTopBtn.title = w().jumpTop;
        jumpTopBtn.setAttribute('aria-label',w().jumpTop);
        const jumpBotBtn = button('⤓',()=>{ if (list) list.scrollTop = list.scrollHeight; },'ywh-jump-edge');
        jumpBotBtn.title = w().jumpBottom;
        jumpBotBtn.setAttribute('aria-label',w().jumpBottom);
        jumpBox.append(jumpInput,jumpGo,jumpTopBtn,jumpBotBtn);
        tally = element('span','ywh-tally');
        filters.append(rangeInput,sortButton,foldButton,jumpBox,tally);

        batchPanel = element('section','ywh-batch');
        batchPanel.hidden = !batchOpen;
        const batchInputs = element('div','ywh-batch-inputs');
        batchFind = element('textarea','ywh-batch-input ywh-batch-find');
        batchFind.rows = 2;
        batchFind.placeholder = w().batchFindPh;
        batchFind.setAttribute('aria-label',w().batchFindPh);
        batchReplace = element('textarea','ywh-batch-input ywh-batch-replace');
        batchReplace.rows = 2;
        batchReplace.placeholder = w().batchReplacePh;
        batchReplace.setAttribute('aria-label',w().batchReplacePh);
        batchFind.addEventListener('input',()=>{
            clearTimeout(searchTimer);
            searchTimer = setTimeout(()=>{ render(); },80);
        });
        batchReplace.addEventListener('input',()=>{
            updateBatchUi(computeBatchPlan());
        });
        batchInputs.append(batchFind,batchReplace);

        const batchOpts = element('div','ywh-batch-opts');
        const scopeField = element('label','ywh-scope-field');
        const scopeLbl = element('span','ywh-scope-lbl',w().scopeLabel);
        const scopeWrap = element('span','ywh-scope-wrap');
        batchScope = element('select','ywh-batch-scope');
        batchScope.setAttribute('aria-label',w().scopeLabel);
        const optFiltered = element('option','',w().scopeFiltered);
        optFiltered.value = 'filtered';
        const optRaw = element('option','',w().scopeRaw);
        optRaw.value = 'raw';
        batchScope.append(optFiltered,optRaw);
        batchScope.value = prefs.batchScope;
        batchScope.addEventListener('change',()=>{ savePrefs(); render(); });
        scopeWrap.append(batchScope);
        scopeField.append(scopeLbl,scopeWrap);

        const batchCheck = (label, cls, cb) => {
            const wrap = element('label','ywh-opt-chip');
            const inp = element('input',cls);
            inp.type = 'checkbox';
            inp.addEventListener('change',cb);
            wrap.append(inp,element('span','',label));
            batchOpts.append(wrap);
            return inp;
        };
        batchOpts.append(scopeField);
        batchIgnoreCase = batchCheck(w().ignoreCase,'ywh-batch-icase',()=>{ savePrefs(); render(); });
        batchIgnoreCase.checked = prefs.batchIgnoreCase;
        batchOnlyHit = batchCheck(w().onlyHit,'ywh-batch-only-hit',()=>{ savePrefs(); list.scrollTop=0; render(); });
        batchOnlyHit.checked = prefs.batchOnlyHit;
        const batchSelActs = element('span','ywh-batch-sel-acts');
        batchSelectAllBtn = button(w().selectAllHit,()=>{
            const plan = computeBatchPlan();
            if (!plan.range.valid) return;
            for (const item of plan.matched) selectedFloors.add(item.row.id);
            render();
        },'ywh-batch-sel-all');
        batchClearSelBtn = button(w().clearSel,()=>{
            selectedFloors.clear();
            render();
        },'ywh-batch-sel-clear');
        batchSelActs.append(batchSelectAllBtn,batchClearSelBtn);
        batchOpts.append(batchSelActs);

        const batchFoot = element('div','ywh-batch-foot');
        batchSummaryEl = element('span','ywh-batch-summary');
        batchApplyBtn = button(w().batchApplyDelete(0),()=>{ void applyBatch(); },'ywh-batch-apply ywh-destructive');
        batchApplyBtn.disabled = true;
        batchFoot.append(batchSummaryEl,batchApplyBtn);
        batchPanel.append(batchInputs,batchOpts,batchFoot);

        status = element('div','ywh-status');
        status.setAttribute('role','status');
        list = element('div','ywh-list');
        let scrollMemRaf = 0;
        let viewSaveTimer = 0;
        const scheduleSaveViews = () => {
            if (viewSaveTimer) return;
            viewSaveTimer = setTimeout(()=>{ viewSaveTimer = 0; saveStoredViews(); }, 350);
        };
        list.addEventListener('scroll',()=>{
            if (scrollMemRaf) return;
            scrollMemRaf = view.requestAnimationFrame(()=>{
                scrollMemRaf = 0;
                rememberViewPosition();
                scheduleSaveViews();
            });
        },{ passive:true });
        panel.append(head,helpBox,tools,filters,batchPanel,status,list);
        sourcePanel = element('div','ywh-source');
        sourcePanel.hidden = true;
        sourceStatus = element('div','ywh-status');
        sourceStatus.setAttribute('role','status');
        dialog.append(panel,sourcePanel);
        dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
        view.addEventListener('pagehide',saveFieldHeight);
        dialog.addEventListener('close',()=>{
            rememberViewPosition(undefined, true);
            savePrefs();
            fieldResize.disconnect();
            saveFieldHeight();
            ++epoch;
            clearTimeout(refreshTimer);
            clearTimeout(searchTimer);
            waiting=false;
            refreshNotice=undefined;
            snapshot=null;
            draft=null;
            undo=null;
            selectedFloors.clear();
            expandedFloors.clear();
            syncUndoButton();
            hideSource(false);
            opener?.focus?.({preventScroll:true});
        });
        doc.body.appendChild(dialog);
    }

    function syncNavButtons() {
        if (sortButton) {
            sortButton.textContent = sortDesc ? w().sortDesc : w().sortAsc;
            sortButton.classList.toggle('ywh-active', !sortDesc);
        }
        if (foldButton) {
            foldButton.textContent = foldLong ? w().unfoldAll : w().foldAll;
            foldButton.classList.toggle('ywh-active', foldLong);
            foldButton.setAttribute('aria-pressed', String(foldLong));
        }
    }
    function detectTopVisibleFloorId() {
        if (!dialog?.open || !list || list.clientHeight <= 0) return null;
        const listTop = list.getBoundingClientRect().top + 4;
        for (const el of list.querySelectorAll('article.ywh-floor[data-floor]')) {
            const rect = el.getBoundingClientRect();
            if (rect.height > 0 && rect.bottom >= listTop) {
                const n = Number(el.dataset.floor);
                return Number.isInteger(n) ? n : null;
            }
        }
        return null;
    }
    function rememberViewPosition(explicitFloorId, persistNow = false) {
        if (!snapshot?.id || !list) return;
        const prev = viewMemory.get(snapshot.id);
        let floorId = Number.isInteger(explicitFloorId) ? explicitFloorId : detectTopVisibleFloorId();
        let scrollTop = dialog?.open && list.clientHeight > 0 ? list.scrollTop : (prev?.scrollTop ?? 0);
        if (floorId === null && prev && Number.isInteger(prev.floorId)) floorId = prev.floorId;
        viewMemory.delete(snapshot.id);
        viewMemory.set(snapshot.id, { floorId, scrollTop });
        if (persistNow) saveStoredViews();
    }
    function flashFloorElement(el) {
        if (!el) return;
        el.classList.remove('ywh-jump-flash');
        void el.offsetWidth;
        el.classList.add('ywh-jump-flash');
        setTimeout(()=>{ el.classList.remove('ywh-jump-flash'); }, 1500);
    }
    function jumpToFloor(floorId, { quiet = false, align = 'center' } = {}) {
        if (!snapshot || !Number.isInteger(floorId) || floorId < 0) return false;
        const idx = lastRenderedRows.findIndex(item => item.row.id === floorId);
        if (idx < 0) {
            if (!quiet) {
                const exists = snapshot.rows.some(r => r.id === floorId);
                say(exists ? w().jumpFilteredOut(floorId) : w().jumpNotFound(floorId));
            }
            return false;
        }
        if (idx >= limit) {
            limit = idx + 30;
            render();
        }
        const el = list.querySelector(`article.ywh-floor[data-floor="${floorId}"]`);
        if (!el) return false;
        el.scrollIntoView({ block: align, behavior: 'auto' });
        rememberViewPosition(floorId, true);
        if (!quiet) {
            flashFloorElement(el);
            say('');
        }
        return true;
    }
    function jumpToInput() {
        if (!jumpInput) return;
        const raw = jumpInput.value.trim().replace(/^#/, '');
        if (!/^\d+$/.test(raw)) {
            jumpInput.focus();
            return;
        }
        const id = Number(raw);
        if (jumpToFloor(id)) jumpInput.value = '';
    }

    function searchPattern(value) {
        return value ? new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'iu') : null;
    }
    function findSourceHit(row, pattern) {
        if (!pattern) return null;
        const source = lf(row.raw);
        const match = pattern.exec(source);
        if (!match) return null;
        const start = match.index;
        const end = start + match[0].length;
        const before = source.slice(0,start);
        const line = (before.match(/\n/g)?.length || 0) + 1;
        const lineStart = before.lastIndexOf('\n') + 1;
        const lineEnd = source.indexOf('\n',end);
        const from = Math.max(lineStart,start-56);
        const to = Math.min(lineEnd<0 ? source.length : lineEnd,end+80);
        return { start, end, line, text:match[0], before:(from>lineStart ? '…' : '')+source.slice(from,start),
            after:source.slice(end,to)+(to<(lineEnd<0 ? source.length : lineEnd) ? '…' : '') };
    }
    function renderSourceHit(hit) {
        const snippet = element('div','ywh-source-hit');
        snippet.append(element('span','ywh-line-label',w().matchInSource(hit.line)),
            '  '+hit.before,element('mark','',hit.text),hit.after);
        return snippet;
    }
    function roleMatches(row) {
        if (!row) return false;
        if (row.isUser) return Boolean(includeUser?.checked);
        return Boolean(includeAi?.checked);
    }
    function noRoleSelected() {
        return !includeAi?.checked && !includeUser?.checked;
    }
    function batchTextFor(row, scope) {
        if (!row || row.tool) return '';
        if (!roleMatches(row)) return '';
        const hidden = !row.parts.length || !row.included;
        if (hidden && !all.checked) return '';
        if (scope === 'raw') return row.raw;
        return row.included && row.parts.length ? row.filtered : '';
    }
    function computeBatchPlan() {
        const range = parseFloorRange(rangeInput ? rangeInput.value : '');
        const find = batchFind ? batchFind.value : '';
        const scope = batchScope ? batchScope.value : 'filtered';
        const ignoreCase = Boolean(batchIgnoreCase?.checked);
        const hitMap = new Map();
        const matched = [];
        const noRole = noRoleSelected();
        if (!snapshot || !range.valid || !find || noRole) {
            return { range, find, scope, ignoreCase, hitMap, matched, targets: [], totalHits: 0, targetHits: 0, selectedCount: selectedFloors.size, selectedInRangeCount: 0, noRole };
        }
        let totalHits = 0;
        const inRangeIds = new Set();
        for (const row of snapshot.rows) {
            if (row.tool || !range.matches(row.id) || !roleMatches(row)) continue;
            inRangeIds.add(row.id);
            const hay = batchTextFor(row, scope);
            if (!hay) continue;
            const hits = countLiteralMatches(hay, find, { ignoreCase });
            if (hits > 0) {
                hitMap.set(row.id, hits);
                matched.push({ row, hits });
                totalHits += hits;
            }
        }
        const selectedInRange = [];
        for (const id of selectedFloors) {
            if (inRangeIds.has(id)) selectedInRange.push(id);
        }
        const useSelection = selectedFloors.size > 0;
        const targets = useSelection ? matched.filter(item => selectedFloors.has(item.row.id)) : matched;
        const targetHits = targets.reduce((sum, item) => sum + item.hits, 0);
        return { range, find, scope, ignoreCase, hitMap, matched, targets, totalHits, targetHits, selectedCount: selectedFloors.size, selectedInRangeCount: selectedInRange.length, noRole: false };
    }
    function syncUndoButton() {
        if (!undoButton) return;
        const active = Boolean(undo && access.sameChat(undo.snapshot));
        undoButton.disabled = !active;
        undoButton.textContent = active && undo.batch ? w().undoBatch(undo.entries.length) : w().undo;
    }
    function updateBatchUi(plan) {
        if (!batchPanel) return;
        const isDelete = !batchReplace.value;
        const outOfRangeWarn = plan.range.valid && !plan.noRole && Boolean(plan.find) && plan.selectedCount > 0 && plan.selectedInRangeCount === 0 && plan.matched.length > 0;
        const selNoHitWarn = plan.range.valid && !plan.noRole && Boolean(plan.find) && plan.selectedInRangeCount > 0 && !plan.targets.length && plan.matched.length > 0;
        batchSummaryEl.classList.toggle('ywh-summary-err', !plan.range.valid || plan.noRole || outOfRangeWarn || selNoHitWarn);
        if (!plan.range.valid) {
            batchSummaryEl.textContent = w().rangeBad;
        } else if (plan.noRole) {
            batchSummaryEl.textContent = w().noRoleSelected;
        } else if (!plan.find) {
            batchSummaryEl.textContent = w().batchSummaryEmpty;
        } else if (outOfRangeWarn) {
            batchSummaryEl.textContent = w().batchSummaryOutOfRange(plan.selectedCount, plan.matched.length);
        } else if (selNoHitWarn) {
            batchSummaryEl.textContent = w().batchSummarySelNoHit(plan.selectedInRangeCount, plan.matched.length);
        } else if (!plan.targets.length) {
            batchSummaryEl.textContent = w().batchSummaryNone;
        } else {
            batchSummaryEl.textContent = w().batchSummary(plan.targets.length, plan.targetHits, plan.selectedCount);
        }
        batchApplyBtn.textContent = isDelete ? w().batchApplyDelete(plan.targetHits) : w().batchApplyReplace(plan.targetHits);
        batchApplyBtn.classList.toggle('ywh-primary', !isDelete);
        batchApplyBtn.classList.toggle('ywh-destructive', isDelete);
        batchApplyBtn.disabled = saving || waiting || !plan.range.valid || plan.noRole || !plan.find || plan.targetHits === 0;
        batchSelectAllBtn.disabled = saving || waiting || !plan.range.valid || plan.noRole || !plan.matched.length;
        batchClearSelBtn.disabled = saving || waiting || selectedFloors.size === 0;
    }
    function render() {
        if (!dialog?.open || !snapshot || saving || !sourcePanel.hidden) return;
        fieldResize.disconnect();
        const top = list.scrollTop;
        const plan = computeBatchPlan();
        if (rangeInput) rangeInput.classList.toggle('ywh-invalid', !plan.range.valid);
        updateBatchUi(plan);
        const query = search.value.trim();
        const floor = /^#(\d+)$/.exec(query);
        const pattern = floor ? null : searchPattern(query);
        const rows = [];
        if (plan.range.valid && !plan.noRole) {
            for (const row of snapshot.rows) {
                if (draft?.row === row) { rows.push({row, batchHits: plan.hitMap.get(row.id) || 0}); continue; }
                if (!roleMatches(row)) continue;
                const hidden = !row.parts.length || !row.included;
                if (hidden && !all.checked) continue;
                if (!plan.range.matches(row.id)) continue;
                if (floor && row.id !== Number(floor[1])) continue;
                const batchHits = plan.hitMap.get(row.id) || 0;
                if (batchOpen && batchOnlyHit?.checked && plan.find && batchHits === 0) continue;
                const contentMatch = !pattern || pattern.test(row.filtered) || pattern.test(row.name);
                const sourceHit = (includeRaw.checked || (hidden && all.checked)) && !row.tool ? findSourceHit(row,pattern) : null;
                if (contentMatch || sourceHit) rows.push({row,sourceHit,showSnippet:!contentMatch,batchHits});
            }
        }
        if (sortDesc) rows.reverse();
        lastRenderedRows = rows;
        tally.textContent = w().count(rows.length,snapshot.rows.length);
        syncUndoButton();
        syncNavButtons();
        const page = doc.createDocumentFragment();
        for (const { row,sourceHit,showSnippet,batchHits } of rows.slice(0,limit)) page.append(renderRow(row,sourceHit,showSnippet,batchHits));
        if (rows.length > limit) page.append(button(w().more,()=>{limit+=100;render();},'ywh-more'));
        if (!rows.length) {
            const emptyMsg = !snapshot.id ? w().noChat : !plan.range.valid ? w().rangeBad : plan.noRole ? w().noRoleSelected : w().empty;
            page.append(element('p','ywh-empty',emptyMsg));
        }
        list.replaceChildren(page);
        list.scrollTop = top;
    }
    function renderReading(row) {
        const content = element('div','ywh-text mes_text');
        const titles = language()==='zh' ? {zy:'摘要', history_summary:'大总结', todo:'备忘录'}
            : {zy:'Summary', history_summary:'Full recap', todo:'Notes'};
        const batchTerm = batchOpen && batchFind?.value ? lf(batchFind.value) : '';
        const batchIcase = Boolean(batchIgnoreCase?.checked);
        const searchTerm = search.value.trim();
        const hitTerm = batchTerm || (/^#\d+$/.test(searchTerm) ? '' : searchTerm);
        const hitIgnoreCase = batchTerm ? batchIcase : true;
        const highlightNeedle = hitTerm && hitTerm.length <= 2000 ? hitTerm : '';
        const highlightLines = highlightNeedle && highlightNeedle.includes('\n')
            ? highlightNeedle.split('\n').map(s => s.trim()).filter(Boolean)
            : highlightNeedle ? [highlightNeedle] : [];
        for (const part of row.parts) {
            const title = titles[part.title];
            if (title) content.append(element('div','ywh-section-title',title));
            if (draft?.row === row && draft.part?.start === part.start) {
                content.append(renderDraft());
                continue;
            }
            const paragraph = element('div','ywh-paragraph');
            if (!renderedParts.has(part)) {
                let markup;
                try { markup = renderMarkup?.(part.text); } catch { /* Use source if formatting is unavailable. */ }
                renderedParts.set(part,markup || null);
            }
            const markup = renderedParts.get(part);
            if (markup?.childNodes.length) paragraph.append(markup.cloneNode(true));
            else {
                paragraph.classList.add('ywh-plain');
                paragraph.textContent = part.text;
            }
            if (highlightLines.length) {
                const walker = doc.createTreeWalker(paragraph,4);
                const nodes = [];
                for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
                for (const node of nodes) {
                    const text = node.data;
                    const hay = hitIgnoreCase ? text.toLowerCase() : text;
                    const ranges = [];
                    for (const term of highlightLines) {
                        const pat = hitIgnoreCase ? term.toLowerCase() : term;
                        if (!pat) continue;
                        let pos = 0;
                        while (pos <= hay.length - pat.length) {
                            const idx = hay.indexOf(pat, pos);
                            if (idx < 0) break;
                            ranges.push([idx, idx + pat.length]);
                            pos = idx + pat.length;
                        }
                    }
                    if (!ranges.length) continue;
                    ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
                    const merged = [];
                    for (const r of ranges) {
                        if (!merged.length || r[0] >= merged.at(-1)[1]) merged.push(r);
                    }
                    const highlighted = doc.createDocumentFragment();
                    let start = 0;
                    for (const [from, to] of merged) {
                        highlighted.append(text.slice(start, from), element('mark', '', text.slice(from, to)));
                        start = to;
                    }
                    highlighted.append(text.slice(start));
                    node.replaceWith(highlighted);
                }
            }
            if (allowed(row)) {
                paragraph.classList.add('ywh-editable');
                paragraph.addEventListener('dblclick',event=>{
                    event.preventDefault();
                    begin(row,'part',{ part });
                });
            }
            content.append(paragraph);
        }
        return content;
    }
    function renderRow(row, sourceHit, showSnippet, batchHits = 0) {
        const card = element('article','ywh-floor');
        card.dataset.floor = row.id;
        const selected = batchOpen && !row.tool && selectedFloors.has(row.id);
        if (selected) card.classList.add('ywh-selected');
        const header = element('div','ywh-floor-head');
        if (batchOpen && !row.tool) {
            const cb = element('input','ywh-floor-check');
            cb.type = 'checkbox';
            cb.checked = selected;
            cb.setAttribute('aria-label',w().selectFloor(row.id));
            cb.addEventListener('change',()=>{
                if (cb.checked) selectedFloors.add(row.id);
                else selectedFloors.delete(row.id);
                card.classList.toggle('ywh-selected',cb.checked);
                updateBatchUi(computeBatchPlan());
            });
            header.append(cb);
        }
        header.append(element('span','ywh-number','#'+row.id));
        if (batchOpen && batchHits > 0) header.append(element('span','ywh-hit-badge',w().hitBadge(batchHits)));
        header.append(element('span','ywh-name',row.name || (row.isUser ? w().user : w().assistant)));
        const hasText = row.parts.length > 0;
        const charLen = hasText ? row.filtered.length : 0;
        if (charLen > 0) header.append(element('span','ywh-chars',w().charsShort(charLen)));
        const actions = element('div','ywh-actions');
        const isFolded = foldLong && hasText && draft?.row !== row && !expandedFloors.has(row.id);
        if (foldLong && hasText && draft?.row !== row) {
            actions.append(button(isFolded ? w().expandFloor : w().collapseFloor,()=>{
                if (expandedFloors.has(row.id)) expandedFloors.delete(row.id);
                else expandedFloors.add(row.id);
                render();
            },'ywh-fold-one'));
        }
        if (allowed(row) && draft?.row !== row) {
            if (hasText) actions.append(button(w().edit,()=>begin(row,'edit')));
            actions.append(button(w().raw,()=>begin(row,'raw',{ hit:sourceHit })),button(w().remove,()=>begin(row,'remove'),'ywh-danger'));
        }
        header.append(actions);
        card.append(header);
        if (isFolded) card.classList.add('ywh-folded');
        if (draft?.row === row && !draft.part) card.append(renderDraft());
        else {
            const label = row.tool ? w().technical : row.included ? w().nothing : w().hidden;
            const body = hasText ? renderReading(row) : element('div','ywh-placeholder',label);
            if (isFolded) {
                body.addEventListener('click',()=>{ expandedFloors.add(row.id); render(); },{ once:true });
            }
            card.append(body);
        }
        if (showSnippet && sourceHit && !draft) card.append(renderSourceHit(sourceHit));
        return card;
    }
    function begin(row, mode, { part, hit } = {}) {
        if (saving || waiting || !confirmDiscard()) return;
        if (draft?.row === row && draft.mode === mode && draft.part?.start === part?.start) return;
        const text = lf(mode === 'raw' ? row.raw : row.filtered);
        const wrapper = mode === 'edit' && /^(\s*<(zy|history_summary|todo|content|user_input|status)\s*>)([\s\S]*?)(<\/\2\s*>\s*)$/i.exec(text);
        const singleSection = wrapper && !/<\/?(?:zy|history_summary|todo|content|user_input|status)\s*>/i.test(wrapper[3]);
        const initial = part ? part.text : singleSection ? wrapper[3] : text;
        draft = { row, mode, part, initial, value:initial,
            leading:singleSection ? wrapper[1] : '', trailing:singleSection ? wrapper[4] : '' };
        say('');
        if (mode === 'raw') { showSource(hit); return; }
        render();
        const target = draft.field || list.querySelector('.ywh-form .ywh-cancel');
        target?.focus({preventScroll:true});
        target?.scrollIntoView({block:'nearest'});
    }
    function renderDraft() {
        const current = draft;
        const form = element('div','ywh-form');
        if (current.mode !== 'remove') {
            const key = current.mode === 'raw' ? 'rawNote' : 'editNote';
            form.append(element('p','ywh-hint',w()[key]));
            const field = element('textarea','ywh-field');
            field.setAttribute('aria-label',current.mode === 'raw' ? w().raw : w().editDepth);
            field.value = current.value;
            if (current.mode !== 'raw') {
                if (fieldHeight > 0 && Number.isFinite(fieldHeight)) field.style.height = fieldHeight+'px';
                fieldResize.observe(field,{attributes:true,attributeFilter:['style']});
            }
            field.addEventListener('input',()=>{current.value=field.value;});
            field.addEventListener('keydown',event=>{
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                    event.preventDefault();
                    void commit();
                }
            });
            current.field = field;
            form.append(field);
        } else form.append(element('p','ywh-hint',w().deleteQuestion));
        const buttons = element('div','ywh-form-buttons');
        const label = current.mode === 'remove' ? w().removeOk : w().save;
        buttons.append(button(w().cancel,cancelDraft,'ywh-cancel'),
            button(label,commit,current.mode === 'remove' ? 'ywh-primary ywh-destructive' : 'ywh-primary'));
        form.append(buttons);
        return form;
    }
    async function commit() {
        if (!draft || saving || waiting) return;
        const current = draft;
        const source = snapshot;
        let notice;
        setSaving(true);
        say(w().saving);
        try {
            if (current.mode === 'remove') {
                await access.remove(source,current.row);
                undo=null;
                notice=w().removed;
            } else {
                const value = current.leading + current.field.value + current.trailing;
                const previewValue = current.part ? lf(current.row.filtered).slice(0,current.part.start)
                    + value + lf(current.row.filtered).slice(current.part.end) : value;
                const raw = current.mode === 'raw'
                    ? (current.row.raw.includes('\r\n') ? value.replace(/\n/g,'\r\n') : value)
                    : await access.resolveEdit(source,current.row,previewValue,current.part);
                if (raw === null) {
                    say(w().unmapped);
                    return;
                }
                const result = await access.write(source,current.row,raw);
                if (result.changed) undo = { snapshot:source, entries:[{ row:{ ...current.row, raw }, previous:current.row.raw }], batch:false };
                notice = result.displayPending ? w().renderPending : w().edited;
            }
            draft = null;
        } catch (error) { say(error.message || w().conflict); }
        finally {
            setSaving(false);
            if (notice) { hideSource(); await refresh(notice); }
            else if (!access.sameChat(source)) { hideSource(false); await refresh(w().lost); }
        }
    }
    async function applyBatch() {
        if (saving || waiting || !snapshot || !confirmDiscard()) return;
        const plan = computeBatchPlan();
        if (!plan.range.valid || !plan.find || !plan.targets.length) return;
        const replacement = batchReplace.value;
        const isDelete = !replacement;
        const scopeLabel = plan.scope === 'raw' ? w().scopeRaw : w().scopeFiltered;
        const promptText = isDelete
            ? w().batchConfirmDelete(plan.targets.length, plan.targetHits, scopeLabel)
            : w().batchConfirmReplace(plan.targets.length, plan.targetHits, scopeLabel);
        if (!view.confirm(promptText)) return;
        const source = snapshot;
        let notice;
        draft = null;
        setSaving(true);
        say(w().saving);
        try {
            const toWrite = [];
            const skipped = [];
            let appliedHits = 0;
            for (const { row, hits } of plan.targets) {
                if (plan.scope === 'raw') {
                    const nextRaw = replaceLiteralText(row.raw, plan.find, replacement, { ignoreCase: plan.ignoreCase });
                    if (nextRaw !== row.raw) {
                        toWrite.push({ row, text: nextRaw });
                        appliedHits += hits;
                    }
                } else {
                    const nextFiltered = replaceLiteralText(row.filtered, plan.find, replacement, { ignoreCase: plan.ignoreCase });
                    if (nextFiltered === row.filtered) continue;
                    const nextRaw = await access.resolveEdit(source, row, nextFiltered);
                    if (nextRaw === null) {
                        skipped.push('#' + row.id);
                        continue;
                    }
                    if (nextRaw !== row.raw) {
                        toWrite.push({ row, text: nextRaw });
                        appliedHits += hits;
                    }
                }
            }
            if (!toWrite.length) {
                notice = skipped.length ? w().batchAllSkipped(skipped.join('、')) : w().batchSummaryNone;
                say(notice);
                notice = undefined;
                return;
            }
            const result = await access.writeBatch(source, toWrite);
            if (result.changed) {
                undo = {
                    snapshot: source,
                    entries: toWrite.map(item => ({ row: { ...item.row, raw: item.text }, previous: item.row.raw })),
                    batch: true,
                };
            }
            const baseMsg = isDelete
                ? w().batchDoneDelete(result.committed, appliedHits)
                : w().batchDoneReplace(result.committed, appliedHits);
            notice = baseMsg + (skipped.length ? w().batchSkipped(skipped.join('、')) : '')
                + (result.displayPending ? ' ' + w().renderPending : '');
        } catch (error) { say(error.message || w().conflict); }
        finally {
            setSaving(false);
            if (notice) await refresh(notice);
            else if (!access.sameChat(source)) await refresh(w().lost);
            else updateBatchUi(computeBatchPlan());
        }
    }
    async function undoEdit() {
        if (!undo || saving || waiting || !confirmDiscard()) return;
        const operation = undo;
        setSaving(true);
        say(w().saving);
        let notice;
        try {
            const entries = Array.isArray(operation.entries) ? operation.entries : [];
            const result = operation.batch || entries.length > 1
                ? await access.writeBatch(operation.snapshot, entries.map(e => ({ row: e.row, text: e.previous })))
                : await access.write(operation.snapshot, entries[0].row, entries[0].previous);
            draft=null;
            undo=null;
            notice = result.displayPending
                ? w().renderPending
                : (operation.batch ? w().undoneBatch(entries.length) : w().undone);
        } catch (error) { say(error.message || w().conflict); }
        finally { setSaving(false); }
        if (notice) await refresh(notice);
        else if (!access.sameChat(operation.snapshot)) await refresh(w().lost);
    }

    async function refresh(message) {
        if (!dialog?.open || saving) return;
        clearTimeout(refreshTimer);
        if (message !== undefined) refreshNotice=message;
        const pass = ++epoch;
        const current = access.capture();
        if (snapshot && !access.sameChat(snapshot)) {
            list.replaceChildren();
            list.scrollTop=0;
            limit=100;
            undo=null;
            draft=null;
            selectedFloors.clear();
            syncUndoButton();
        }
        waiting=true;
        if (!snapshot || refreshNotice !== undefined) say(w().loading);
        try {
            await access.preview(current,()=>pass!==epoch || !access.sameChat(current));
            if (pass !== epoch || !dialog.open) return;
            if (!access.sameChat(current)) { void refresh(w().lost); return; }
            waiting=false;
            snapshot=current;
            const mem = pendingRestoreChatId !== null && pendingRestoreChatId === current.id ? viewMemory.get(current.id) : null;
            pendingRestoreChatId = null;
            syncNavButtons();
            render();
            let restoredNote = '';
            if (mem && Number.isInteger(mem.floorId) && mem.floorId >= 0) {
                const ok = jumpToFloor(mem.floorId, { quiet: true, align: 'start' });
                if (ok) restoredNote = w().restoredAt(mem.floorId);
                else if (mem.scrollTop > 0) list.scrollTop = mem.scrollTop;
            }
            if (refreshNotice !== undefined || status.textContent === w().loading) say(refreshNotice ?? restoredNote);
            else if (restoredNote) say(restoredNote);
            refreshNotice=undefined;
        } catch {
            if (pass !== epoch || !dialog.open) return;
            snapshot=null;
            refreshNotice=undefined;
            list.replaceChildren();
            say(w().failed);
        } finally { if(pass===epoch) waiting=false; }
    }
    function queuedRefresh() {
        if (!dialog?.open || saving || draft) return;
        clearTimeout(refreshTimer);
        refreshTimer=setTimeout(()=>{if (!draft) void refresh();},150);
    }
    if (eventSource) {
        for (const event of new Set([events?.MESSAGE_EDITED,events?.MESSAGE_DELETED,events?.MESSAGE_SWIPED,
            events?.GENERATION_ENDED,events?.OAI_PRESET_CHANGED_AFTER,events?.PRESET_CHANGED,events?.SETTINGS_UPDATED].filter(Boolean))) {
            eventSource.on(event,queuedRefresh);
        }
        if (events?.CHAT_CHANGED) eventSource.on(events.CHAT_CHANGED,()=>{
            if (!dialog?.open || saving) return;
            draft=null;
            undo=null;
            selectedFloors.clear();
            if (rangeInput) { rangeInput.value=''; rangeInput.classList.remove('ywh-invalid'); }
            if (batchFind) batchFind.value='';
            if (batchReplace) batchReplace.value='';
            hideSource(false);
            list.replaceChildren();
            list.scrollTop=0;
            limit=100;
            syncUndoButton();
            void refresh(w().lost);
        });
    }
    function syncSkinTheme() {
        if (!dialog) return;
        let skin = 'B', mode = 'light';
        try {
            const provided = typeof theme === 'function' ? theme() : null;
            if (provided && typeof provided === 'object') {
                if (provided.skin) skin = String(provided.skin);
                if (provided.theme) mode = String(provided.theme);
            } else {
                const cc = doc.getElementById('ywcc-root');
                if (cc?.dataset?.ywccSkin) skin = cc.dataset.ywccSkin;
                if (cc?.dataset?.ywccTheme) mode = cc.dataset.ywccTheme;
            }
        } catch {}
        if (!['B','N','C'].includes(skin)) skin = 'B';
        if (mode !== 'dark') mode = 'light';
        dialog.dataset.ywccSkin = skin;
        dialog.dataset.ywccTheme = mode;
    }
    function open() {
        if (!dialog) create();
        syncSkinTheme();
        if (dialog.open) return;
        opener=doc.activeElement;
        search.value='';
        if (rangeInput) { rangeInput.value=''; rangeInput.classList.remove('ywh-invalid'); }
        if (batchFind) batchFind.value='';
        if (batchReplace) batchReplace.value='';
        selectedFloors.clear();
        expandedFloors.clear();
        undo=null;
        syncUndoButton();
        const curSnap = access.capture();
        const saved = curSnap?.id ? viewMemory.get(curSnap.id) : null;
        sortDesc = prefs.sortDesc;
        foldLong = prefs.foldLong;
        batchOpen = prefs.batchOpen;
        if (batchPanel) batchPanel.hidden = !batchOpen;
        if (batchToggleButton) {
            batchToggleButton.classList.toggle('ywh-active', batchOpen);
            batchToggleButton.setAttribute('aria-expanded', String(batchOpen));
        }
        pendingRestoreChatId = saved ? curSnap.id : null;
        syncNavButtons();
        if (jumpInput) jumpInput.value = '';
        limit=100;
        list.replaceChildren();
        list.scrollTop=0;
        dialog.showModal();
        void refresh();
    }
    return { open, refresh: queuedRefresh };
}
