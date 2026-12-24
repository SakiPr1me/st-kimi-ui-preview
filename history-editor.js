export const HISTORY_EDITOR_VERSION = '1.0.7';

const asText = value => typeof value === 'string' ? value : '';
const lf = text => text.replace(/\r\n?/g, '\n');
const comparable = text => lf(text).trim();
export function readingText(text) {
    return comparable(text).replace(/\n(?:[ \t]*\n){2,}/g, '\n\n');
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

    return { capture, sameChat, preview, resolveEdit, write, remove };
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

export function createHistoryEditor({ access, doc = document, events, eventSource, renderMarkup, language = () => 'zh' }) {
    const words = {
        zh: {
            title:'历史记录修改', hint:'按当前预设、工具箱上下文管理与状态栏设置显示发送时保留的楼层文字。双击一段即可改。',
            search:'搜索文字、角色或 #楼号', close:'关闭', undo:'撤销修改', maximize:'最大化', restore:'还原大小',
            showEmpty:'显示隐藏楼层', includeRaw:'包括原文', matchInSource:line=>'原文第 '+line+' 行', empty:'没有符合条件的楼层。', noChat:'打开一段聊天后即可查看。', loading:'正在整理历史…',
            count:(n,total)=>n+'/'+total+' 楼', more:'继续显示', nothing:'发送时没有保留文字', hidden:'酒馆已隐藏', technical:'工具消息',
            edit:'编辑', raw:'原文', remove:'删楼', cancel:'取消', save:'保存', removeOk:'删除整楼',
            saving:'正在保存…', edited:'已保存。', renderPending:'已保存，聊天显示将在重新打开时更新。', removed:'已删除这一楼。', undone:'已撤销。',
            user:'用户', assistant:'AI', lost:'已切换聊天。', draft:'放弃未保存的修改？',
            unmapped:'无法确认这段在原楼中的位置，草稿留在这里。',
            editNote:'清空文字再保存即可删掉这段。', rawNote:'这里修改的是当前分支整楼原文。',
            editDepth:'编辑文字', deleteQuestion:'删除整楼及它的所有分支？',
            failed:'读取失败，请关闭后重新打开。', conflict:'楼层有变动，请关闭后重新打开。',
        },
        en: {
            title:'Edit chat history', hint:'Review retained text under the current preset, toolbox context, and status settings. Double-click a paragraph to edit.',
            search:'Search text, names, or #floor', close:'Close', undo:'Undo edit', maximize:'Maximize', restore:'Restore size',
            showEmpty:'Show hidden floors', includeRaw:'Search source', matchInSource:line=>'Source line '+line, empty:'No matching floors.', noChat:'Open a chat to see its history.', loading:'Reading history…',
            count:(n,total)=>n+'/'+total+' floors', more:'Show more', nothing:'No text retained for sending', hidden:'Hidden by Tavern', technical:'Tool message',
            edit:'Edit', raw:'Source', remove:'Delete', cancel:'Cancel', save:'Save', removeOk:'Delete floor',
            saving:'Saving…', edited:'Saved.', renderPending:'Saved. Reopen the chat to update its display.', removed:'Floor deleted.', undone:'Edit undone.',
            user:'User', assistant:'AI', lost:'Chat changed.', draft:'Discard the unsaved edit?',
            unmapped:'Could not locate this paragraph safely. Your draft is still here.',
            editNote:'To delete this text, empty the field and save.', rawNote:'This edits the entire source of the current swipe.',
            editDepth:'Edit text', deleteQuestion:'Delete this floor and all its swipes?',
            failed:'Could not read history. Close and reopen.', conflict:'This floor changed. Close and reopen.',
        },
    };
    const w = () => words[language()] || words.en;
    const renderedParts = new WeakMap();
    let reader, sourcePanel, sourceStatus, sourceScroll, sourceOpener;
    let dialog, list, search, status, tally, all, includeRaw, undoButton, snapshot, draft, undo, epoch = 0, limit = 100, waiting = false, saving = false;
    let opener, refreshNotice, refreshTimer = null, searchTimer = null;
    const view = doc.defaultView;
    const fieldHeightKey = 'yw-history-editor-height';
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
        for (const control of dialog.querySelectorAll('button,textarea,input')) {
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
        else dialog.close();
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
        const closeButton = button('×',close,'ywh-close');
        closeButton.setAttribute('aria-label',w().close);
        const maximize = button('⤢',()=>{
            const expanded = dialog.classList.toggle('ywh-maximized');
            maximize.textContent = expanded ? '⤡' : '⤢';
            maximize.title = expanded ? w().restore : w().maximize;
            maximize.setAttribute('aria-label',maximize.title);
            maximize.setAttribute('aria-pressed',String(expanded));
        },'ywh-maximize');
        maximize.title = w().maximize;
        maximize.setAttribute('aria-label',w().maximize);
        maximize.setAttribute('aria-pressed','false');
        head.append(heading,maximize,closeButton);
        const tools = element('div','ywh-tools');
        search = element('input','ywh-search');
        search.type = 'search';
        search.placeholder = w().search;
        search.setAttribute('aria-label',w().search);
        search.addEventListener('input',()=>{
            clearTimeout(searchTimer);
            searchTimer = setTimeout(()=>{ limit=100; list.scrollTop=0; render(); },100);
        });
        undoButton = button(w().undo,undoEdit);
        tools.append(search,undoButton);
        const filters = element('div','ywh-filters');
        const toggle = (label, callback) => {
            const wrapper = element('label');
            const input = element('input');
            input.type = 'checkbox';
            input.addEventListener('change',callback);
            wrapper.append(input,element('span','',label));
            filters.append(wrapper);
            return input;
        };
        const changeFilter = control => {
            if (confirmDiscard()) { draft=null; list.scrollTop=0; render(); }
            else control.checked = !control.checked;
        };
        includeRaw = toggle(w().includeRaw,()=>changeFilter(includeRaw));
        all = toggle(w().showEmpty,()=>changeFilter(all));
        tally = element('span','ywh-tally');
        filters.append(tally);
        status = element('div','ywh-status');
        status.setAttribute('role','status');
        list = element('div','ywh-list');
        panel.append(head,element('p','ywh-hint',w().hint),tools,filters,status,list);
        sourcePanel = element('div','ywh-source');
        sourcePanel.hidden = true;
        sourceStatus = element('div','ywh-status');
        sourceStatus.setAttribute('role','status');
        dialog.append(panel,sourcePanel);
        dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
        view.addEventListener('pagehide',saveFieldHeight);
        dialog.addEventListener('close',()=>{
            fieldResize.disconnect();
            saveFieldHeight();
            ++epoch;
            clearTimeout(refreshTimer);
            clearTimeout(searchTimer);
            waiting=false;
            refreshNotice=undefined;
            snapshot=null;
            draft=null;
            hideSource(false);
            opener?.focus?.({preventScroll:true});
        });
        doc.body.appendChild(dialog);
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
    function render() {
        if (!dialog?.open || !snapshot || saving || !sourcePanel.hidden) return;
        fieldResize.disconnect();
        const top = list.scrollTop;
        const query = search.value.trim();
        const floor = /^#(\d+)$/.exec(query);
        const pattern = floor ? null : searchPattern(query);
        const rows = [];
        for (const row of snapshot.rows) {
            if (draft?.row === row) { rows.push({row}); continue; }
            const hidden = !row.parts.length || !row.included;
            if (hidden && !all.checked) continue;
            if (floor && row.id !== Number(floor[1])) continue;
            const contentMatch = !pattern || pattern.test(row.filtered) || pattern.test(row.name);
            const sourceHit = (includeRaw.checked || (hidden && all.checked)) && !row.tool ? findSourceHit(row,pattern) : null;
            if (contentMatch || sourceHit) rows.push({row,sourceHit,showSnippet:!contentMatch});
        }
        tally.textContent = w().count(rows.length,snapshot.rows.length);
        undoButton.disabled = !undo || !access.sameChat(undo.snapshot);
        const page = doc.createDocumentFragment();
        for (const { row,sourceHit,showSnippet } of rows.slice(0,limit)) page.append(renderRow(row,sourceHit,showSnippet));
        if (rows.length > limit) page.append(button(w().more,()=>{limit+=100;render();},'ywh-more'));
        if (!rows.length) page.append(element('p','ywh-empty',snapshot.id ? w().empty : w().noChat));
        list.replaceChildren(page);
        list.scrollTop = top;
    }
    function renderReading(row) {
        const content = element('div','ywh-text mes_text');
        const titles = language()==='zh' ? {zy:'摘要', history_summary:'大总结', todo:'备忘录'}
            : {zy:'Summary', history_summary:'Full recap', todo:'Notes'};
        const term = search.value.trim();
        const hitPattern = term ? new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'giu') : null;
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
            if (hitPattern) {
                const walker = doc.createTreeWalker(paragraph,4);
                const nodes = [];
                for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node);
                for (const node of nodes) {
                    const text = node.data;
                    const matches = [...text.matchAll(hitPattern)];
                    if (!matches.length) continue;
                    const highlighted = doc.createDocumentFragment();
                    let start = 0;
                    for (const { 0: match, index } of matches) {
                        highlighted.append(text.slice(start,index),element('mark','',match));
                        start = index + match.length;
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
    function renderRow(row, sourceHit, showSnippet) {
        const card = element('article','ywh-floor');
        card.dataset.floor = row.id;
        const header = element('div','ywh-floor-head');
        header.append(element('span','ywh-number','#'+row.id),element('span','ywh-name',row.name || (row.isUser ? w().user : w().assistant)));
        const actions = element('div','ywh-actions');
        const hasText = row.parts.length > 0;
        if (allowed(row) && draft?.row !== row) {
            if (hasText) actions.append(button(w().edit,()=>begin(row,'edit')));
            actions.append(button(w().raw,()=>begin(row,'raw',{ hit:sourceHit })),button(w().remove,()=>begin(row,'remove'),'ywh-danger'));
        }
        header.append(actions);
        card.append(header);
        if (draft?.row === row && !draft.part) card.append(renderDraft());
        else {
            const label = row.tool ? w().technical : row.included ? w().nothing : w().hidden;
            card.append(hasText ? renderReading(row) : element('div','ywh-placeholder',label));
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
                if (result.changed) undo = { snapshot:source, row:{ ...current.row, raw }, previous:current.row.raw };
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
    async function undoEdit() {
        if (!undo || saving || waiting || !confirmDiscard()) return;
        const operation = undo;
        setSaving(true);
        let notice;
        try {
            const result = await access.write(operation.snapshot,operation.row,operation.previous);
            draft=null;
            undo=null;
            notice=result.displayPending ? w().renderPending : w().undone;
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
        }
        waiting=true;
        if (!snapshot || refreshNotice !== undefined) say(w().loading);
        try {
            await access.preview(current,()=>pass!==epoch || !access.sameChat(current));
            if (pass !== epoch || !dialog.open) return;
            if (!access.sameChat(current)) { void refresh(w().lost); return; }
            waiting=false;
            snapshot=current;
            render();
            if (refreshNotice !== undefined || status.textContent === w().loading) say(refreshNotice ?? '');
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
            hideSource(false);
            list.replaceChildren();
            list.scrollTop=0;
            limit=100;
            void refresh(w().lost);
        });
    }
    function open() {
        if (!dialog) create();
        if (dialog.open) return;
        opener=doc.activeElement;
        search.value='';
        undo=null;
        limit=100;
        list.replaceChildren();
        list.scrollTop=0;
        dialog.showModal();
        void refresh();
    }
    return { open, refresh: queuedRefresh };
}
