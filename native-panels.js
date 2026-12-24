// 余温工具箱 · 四大核心模块原生渲染引擎（弹幕 / 推进+备忘录+提醒 / 世界支线 / 摘要）
// 彻底脱离酒馆助手 iframe，复用全部 440 套画境 .page 样式，Open Shadow DOM 隔离外部主题污染。

import { lockMessages, rollbackFields, captureMessage, isSameChat, runVerifiedSave } from './message-writes.js?b=1.46.643';

export const NATIVE_PANELS_VERSION = '1.1.0';

const MODULE_BASE_CSS = {
    danmaku: `
:where(.yw-pbody) * { box-sizing: border-box; margin: 0; padding: 0; }
.yw-pbody { background: transparent; font-family: 'Noto Serif SC','Noto Serif CJK','Source Han Serif SC',SimSun,'Songti SC',serif; padding: 0; color: inherit; }
:where(.yw-pbody, .yw-pbody div, .yw-pbody span), :where(.yw-pbody p) { color: inherit; }
.dmk-wrap { background: rgba(150,150,150,0.05); border-radius: 6px; padding: 15px 20px; font-size: 0.9em; line-height: 1.6; text-align: center; cursor: default; }
.dmk-inner { display: inline-block; text-align: left; }
.dmk-line { font-weight: 600; opacity: 0.9; margin-bottom: 1px; }
.dmk-user { opacity: 0.65; }
.dmk-star { opacity: 0.4; margin: 0 6px; }
.dmk-text { opacity: 0.95; }
`,
    advance: `
:where(.yw-pbody) * { box-sizing: border-box; margin: 0; padding: 0; }
.yw-pbody { background: transparent; display: flex; flex-direction: column; padding: 0; width: 100%; overflow-y: hidden; font-family: 'Noto Serif SC','Noto Serif CJK','Source Han Serif SC',SimSun,'Songti SC',serif; color: inherit; }
:where(.yw-pbody, .yw-pbody div, .yw-pbody span), :where(.yw-pbody p) { color: inherit; }
.options-bg { background: rgba(150,150,150,0.05); border-radius: 6px; padding: 4px 8px 6px 8px; text-align: center; width: 100%; font-size: 0.9em; }
.opt-wrapper { display: inline-block; text-align: left; max-width: 100%; }
.opt-row { padding: 3px 8px; cursor: pointer; transition: background 0.15s; border-radius: 4px; line-height: 1.45; letter-spacing: 0.3px; }
.opt-row:hover { background: rgba(150,150,150,0.15); }
.card-tag { font-weight: 600; opacity: 0.65; letter-spacing: 0.5px; }
.star-divider { opacity: 0.4; margin: 0 6px; }
.opt-text { opacity: 0.95; letter-spacing: 0.3px; font-weight: 600; }
.sit-line { opacity: 0.65; font-size: 0.8em; line-height: 1.4; padding: 0 5px 4px 5px; font-weight: 600; }
.bottom-bar { display: flex; align-items: center; justify-content: center; gap: 14px; padding: 3px 8px 0 8px; }
.bottom-btn { display: flex; align-items: center; gap: 5px; cursor: pointer; padding: 1px 10px; border-radius: 4px; background: rgba(150,150,150,0.05); transition: background 0.15s, opacity 0.15s; opacity: 0.65; user-select: none; }
.bottom-btn:hover { background: rgba(150,150,150,0.16); opacity: 1; }
.bottom-hint { font-size: 0.7em; opacity: 0.55; letter-spacing: 0.6px; }
.bottom-label { font-weight: 700; letter-spacing: 1px; }
.memo-row { padding: 3px 6px; border-radius: 4px; transition: background 0.15s; display: flex; align-items: baseline; line-height: 1.45; }
.memo-row:hover { background: rgba(150,150,150,0.1); }
.memo-left { flex-shrink: 0; min-width: calc(18px + 4px + 3em); padding-right: 6px; }
.memo-right { flex: 1; min-width: 0; }
.memo-mark { cursor: pointer; opacity: 0.5; margin-right: 4px; width: 18px; display: inline-block; text-align: center; user-select: none; }
.memo-mark:hover { opacity: 0.8; }
.memo-subject { opacity: 0.5; font-size: 0.82em; }
.memo-body { cursor: pointer; font-weight: 600; opacity: 0.85; }
.memo-body:hover { opacity: 1; }
.memo-body.done-body { text-decoration: line-through; opacity: 0.45; cursor: default; }
.memo-body.done-body:hover { opacity: 0.45; }
.memo-dl { opacity: 0.5; font-size: 0.82em; margin-left: 6px; }
.memo-close { cursor: pointer; opacity: 0.3; color: #c55; margin-left: 6px; user-select: none; }
.memo-close:hover { opacity: 0.65; }
.divider { display: flex; align-items: center; margin: 8px 0 4px 0; opacity: 0.45; }
.divider-l { flex: 1; height: 1px; background-image: linear-gradient(to right, transparent, currentColor); opacity: 0.4; }
.divider-r { flex: 1; height: 1px; background-image: linear-gradient(to left, transparent, currentColor); opacity: 0.4; }
.divider-txt { padding: 0 10px; letter-spacing: 2px; font-weight: 600; font-size: 0.8em; }
`,
    events: `
:where(.yw-pbody) * { box-sizing: border-box; margin: 0; padding: 0; }
.yw-pbody { background: transparent; display: flex; flex-direction: column; padding: 0; width: 100%; overflow-y: hidden; font-family: 'Noto Serif SC','Noto Serif CJK','Source Han Serif SC',SimSun,'Songti SC',serif; color: inherit; }
:where(.yw-pbody, .yw-pbody div, .yw-pbody span) { color: inherit; }
.options-bg { background: rgba(150,150,150,0.05); border-radius: 6px; padding: 12px 12px 6px 12px; text-align: center; width: 100%; font-size: 0.9em; }
.opt-wrapper { display: inline-block; text-align: left; max-width: 100%; }
.bulletin-row { padding: 6px 8px; cursor: pointer; transition: background 0.15s; border-radius: 4px; line-height: 1.45; letter-spacing: 0.3px; margin-bottom: 4px; border-bottom: 1px solid rgba(128,128,128,0.15); }
.bulletin-row:hover { background: rgba(150,150,150,0.15); }
.bulletin-row:last-child { margin-bottom: 0; border-bottom: none; }
.bulletin-top { cursor: pointer; }
.bulletin-tag { font-weight: 600; opacity: 0.65; letter-spacing: 0.5px; }
.bulletin-text { opacity: 0.95; letter-spacing: 0.3px; font-weight: 600; }
.bulletin-date { text-align: right; font-style: italic; opacity: 0.7; font-size: 0.85em; margin-top: 2px; }
.bulletin-mark { cursor: pointer; opacity: 0.25; font-size: 1.15em; font-style: normal; margin-left: 6px; padding: 0 3px; border-radius: 2px; transition: all 0.15s; user-select: none; }
.bulletin-mark:hover { opacity: 0.55; background: rgba(150,150,150,0.1); }
.bulletin-row.marked .bulletin-text, .bulletin-row.marked .bulletin-tag { text-decoration: line-through; opacity: 0.4; }
.bulletin-row.marked .bulletin-top { cursor: default; pointer-events: none; }
.bulletin-row.marked .bulletin-date { opacity: 0.35; }
.bulletin-row.marked .bulletin-mark { opacity: 0.55; color: #c55; }
.bulletin-row.marked .bulletin-mark:hover { opacity: 0.8; background: rgba(200,85,85,0.1); }
`,
    summary: `
:where(.yw-pbody) * { box-sizing: border-box; margin: 0; padding: 0; }
.yw-pbody { background: transparent; font-family: 'Noto Serif SC','Noto Serif CJK','Source Han Serif SC',SimSun,'Songti SC',serif; padding: 0; color: inherit; }
:where(.yw-pbody, .yw-pbody div, .yw-pbody span), :where(.yw-pbody p) { color: inherit; }
.memo-wrap { display: inline-block; width: 100%; background: rgba(150,150,150,0.05); border-radius: 6px; padding: 15px; font-size: 0.9em; font-weight: 600; line-height: 1.5; text-align: center; cursor: default; }
.memo-inner { opacity: 0.95; display: inline-block; text-align: left; white-space: pre-wrap; }
.memo-inner p { margin: 2px 0 !important; padding: 0 !important; }
.memo-inner p:first-child { margin-top: 0 !important; }
.memo-inner p:last-child { margin-bottom: 0 !important; }
`,
};

const HOST_CSS = `
:host {
    display: block;
    width: 100%;
    color: var(--yw-panel-ink,inherit) !important;
    font-size: var(--yw-panel-size,inherit) !important;
    container-type: inline-size;
    contain: layout style;
    white-space:normal; text-indent:0; letter-spacing:normal; text-align:start; font-weight:400; font-style:normal;
}
`;

// Rewrites `body` selectors in chapterCss / edition.page to `.yw-pbody` so all
// 440 editions' .page rules apply 1:1 inside Shadow DOM without touching assets.
function adaptBodyCss(cssText) {
    return String(cssText || '')
        .replace(/@media\s*\(max-width:\s*280px\)/g,'@container (max-width:280px)').replaceAll('40vw','40cqi')
        .replace(/<\/?style[^>]*>/gi, '')
        .replace(/(^|[,{}\s])body(?=[\s.{:#\[,]|$)/g, '$1.yw-pbody');
}

// Convert iframe-width @media(max-width:540px) in compactDanmaku to @container so
// narrow chat columns on desktop behave identically to the original iframe.
function adaptCompactCss(cssText) {
    const base = adaptBodyCss(cssText);
    return base.replace(
        /@media\s*\(max-width:\s*540px\)\s*,\s*\(pointer:\s*coarse\)\s*\{([\s\S]*)\}/,
        (_, inner) => `@container (max-width: 540px) {${inner}}\n@media (pointer: coarse) {${inner}}`
    );
}

const supportsAdopted = typeof CSSStyleSheet === 'function'
    && 'replaceSync' in CSSStyleSheet.prototype
    && typeof ShadowRoot === 'function'
    && 'adoptedStyleSheets' in ShadowRoot.prototype;

const baseSheetCache = new Map();
const editionSheetCache = new Map();
const baseTextCache = new Map();
const editionTextCache = new Map();

function getBaseCssText(kind, chapterCss, compactDanmaku) {
    const key = kind + '|' + (chapterCss?.length || 0) + '|' + (compactDanmaku?.length || 0);
    let txt = baseTextCache.get(key);
    if (!txt) {
        txt = HOST_CSS
            + '\n' + (MODULE_BASE_CSS[kind] || '')
            + '\n' + adaptBodyCss(chapterCss)
            + (kind==='advance' ? "\n.yw-pbody .options-bg {font-family:'Songti SC','Noto Serif SC',SimSun,'Segoe UI Symbol','Segoe UI Emoji',serif}" : '');
        baseTextCache.set(key, txt);
    }
    return txt;
}

function getBaseSheet(kind, chapterCss, compactDanmaku) {
    const key = kind + '|' + (chapterCss?.length || 0) + '|' + (compactDanmaku?.length || 0);
    let sheet = baseSheetCache.get(key);
    if (!sheet) {
        sheet = new CSSStyleSheet();
        sheet.replaceSync(getBaseCssText(kind, chapterCss, compactDanmaku));
        baseSheetCache.set(key, sheet);
    }
    return sheet;
}

function getEditionCssText(theme) {
    const id = theme?.id || 'default';
    let txt = editionTextCache.get(id);
    if (txt === undefined) {
        txt = adaptBodyCss(theme?.page || '');
        if (editionTextCache.size>=16) editionTextCache.delete(editionTextCache.keys().next().value);
        editionTextCache.set(id, txt);
    }
    return txt;
}

function getEditionSheet(theme) {
    const id = theme?.id || 'default';
    let sheet = editionSheetCache.get(id);
    if (!sheet) {
        sheet = new CSSStyleSheet();
        sheet.replaceSync(getEditionCssText(theme));
        if (editionSheetCache.size>=16) editionSheetCache.delete(editionSheetCache.keys().next().value);
        editionSheetCache.set(id, sheet);
    }
    return sheet;
}

let narrowSheet;
function getNarrowSheet(css) {
    if (!narrowSheet) {
        narrowSheet=new CSSStyleSheet();
        narrowSheet.replaceSync(adaptCompactCss(css));
    }
    return narrowSheet;
}
// Parse only the four shared sheets once during a generation idle gap. No
// DOM insertion, external downloads, or per-message callback after warmup.
let primed=false;
export function preparePanelStyles(theme,chapterCss,compactDanmaku) {
    if (primed || !supportsAdopted || typeof requestIdleCallback!=='function') return;
    primed=true;
    requestIdleCallback(()=>{
        if (document.hidden) { primed=false; return; }
        for (const kind of Object.keys(MODULE_BASE_CSS)) getBaseSheet(kind,chapterCss,compactDanmaku);
        if (theme) getEditionSheet(theme);
        getNarrowSheet(compactDanmaku);
    });
}
function applyShadowStyles(shadow, kind, theme, chapterCss, compactDanmaku) {
    if (supportsAdopted) {
        shadow.adoptedStyleSheets = [
            getBaseSheet(kind, chapterCss, compactDanmaku),
            getEditionSheet(theme),
            ...(kind==='danmaku' ? [getNarrowSheet(compactDanmaku)] : []),
        ];
        return;
    }
    let stBase = shadow.querySelector('style[data-yw-base]');
    if (!stBase) {
        stBase = document.createElement('style');
        stBase.dataset.ywBase = kind;
        shadow.prepend(stBase);
    }
    const baseTxt = getBaseCssText(kind, chapterCss, compactDanmaku);
    if (stBase.textContent !== baseTxt) stBase.textContent = baseTxt;

    let stEd = shadow.querySelector('style[data-yw-ed]');
    if (!stEd) {
        stEd = document.createElement('style');
        stEd.dataset.ywEd = '1';
        stBase.after(stEd);
    }
    const edTxt = getEditionCssText(theme) + (kind==='danmaku' ? adaptCompactCss(compactDanmaku) : '');
    if (stEd.textContent !== edTxt) stEd.textContent = edTxt;
}

export function encodeNativePayload(raw) {
    const bytes = new TextEncoder().encode(String(raw ?? ''));
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
}

export function decodeNativePayload(b64) {
    if (!b64) return '';
    try {
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
    } catch {
        return '';
    }
}

export function buildNativeMountHtml(kind, editionId, raw) {
    const payload = encodeNativePayload(raw);
    const safeKind = String(kind || '').replace(/[^a-z]/g, '');
    const safeEd = String(editionId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    return `<div class="yw-native-panel" data-yw-kind="${safeKind}" data-yw-edition="${safeEd}" data-yw-payload="${payload}"></div>`;
}

function unescapeEntities(raw) {
    if (!raw || !raw.includes('&')) return String(raw || '');
    return raw.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
}

function hasActiveSelection(shadow) {
    try {
        const sel = (typeof shadow?.getSelection === 'function' ? shadow.getSelection() : null) || window.getSelection();
        return !!sel && sel.toString().length > 0;
    } catch {
        return false;
    }
}

const moduleNames = {danmaku:'danmaku', choice:'advance', todo:'advance', remind:'advance', events:'events', zy:'summary'};


// Walk the input once, skipping entire opaque regions. Never concatenate across
// intervening prose. V1210's greedy advance capture can itself contain prose.
// Only cross unstyled layout wrappers when a complete multi-module tail
// identifies the official protocol. Foreign widgets own their whole subtree.
export function wrapperPass(tag,open,body) {
    if(tag==='content')return true;
    if(!/^<(?:div|section|article)\s*>$/i.test(open))return false;
    if(/<(?:script|style|template|iframe|button|input|form|svg|select|pre|code)\b/i.test(body))return false;
    return /<Danmaku\s*>/i.test(body) && /<(?:Events|zy|todo|remind)\s*>/i.test(body)
        || /<scene\s*>/i.test(body) && /<content\s*>/i.test(body);
}
function* blocks(text, template) {
    const token = /^[ \t]*(\x60{3,}|~{3,})[^\n]*|(\x60+)|<!--YWCOT-->|<!--|<(style|details|pre|code|script|textarea|iframe|template|html|think|thinking|reasoning|thought|yuwen|extra|critique|scene|mutter|small_theater_[12]|content|div|section|article|svg|form|select|aside|button|table)(?=[\s/>])(?:[^>"']|"[^"]*"|'[^']*')*>|<(Danmaku|choice|todo|remind|Events|zy)\b[^>]*>/gim;
    const inContent=[];
    let m;
    while ((m = token.exec(text))) {
        const at=m.index;
        while(inContent.length && at>=inContent.at(-1))inContent.pop();
        if (m[1]) {
            const end=new RegExp('^[ \\t]*'+m[1][0]+'{'+m[1].length+',}[ \\t]*\\r?$','gm');
            end.lastIndex=token.lastIndex;
            if(!end.exec(text))return;
            token.lastIndex=end.lastIndex;
        } else if (m[2] || m[0].startsWith('<!--')) {
            const close=m[2] || (m[0].toUpperCase()==='<!--YWCOT-->'?'<!--/YWCOT-->':'-->');
            const end=text.indexOf(close,token.lastIndex);
            if(end>=0) token.lastIndex=end+close.length;
            else if(!m[2]) return;
        } else if(m[3]) {
            const name=m[3].toLowerCase();
            if(template && (name==='style'||name==='details')){
                template.lastIndex=at;
                const hit=template.exec(text);
                if(hit){
                    token.lastIndex=template.lastIndex;
                    const [original,kind,,page,raw]=hit;
                    const start=original.indexOf('>',original.indexOf('<textarea id="raw-data"'))+1;
                    yield {at,end:token.lastIndex,kind,page,raw,sample:original.slice(0,start)+original.slice(start+raw.length)};
                    continue;
                }
            }
            if(/\/>$/.test(m[0]))continue;
            const tags=new RegExp('<(/?)'+name+'(?=[\\s/>])[^>]*>','gi');
            tags.lastIndex=token.lastIndex;
            let depth=1,tag;
            while(depth && (tag=tags.exec(text)))if(!tag[0].endsWith('/>'))depth+=tag[1]?-1:1;
            const hasPanelsRx = /<(?:Danmaku|choice|todo|remind|Events|zy)\b|<details\b[^>]*id="(?:danmaku|advance|events|summary)-details"/i;
            if(depth){
                if((name==='content'||wrapperPass(name,m[0],text.slice(token.lastIndex))) && hasPanelsRx.test(text.slice(token.lastIndex))){
                    if(name==='content')inContent.push(text.length);
                    continue;
                }
                return;
            }
            if(name==='content'||name==='div'||name==='section'||name==='article'){
                const body=text.slice(token.lastIndex,tag.index);
                const allowWrap = name==='content'
                    || wrapperPass(name,m[0],body);
                if(allowWrap && hasPanelsRx.test(body)){
                    if(name==='content')inContent.push(tag.index);
                    continue;
                }
            }
            token.lastIndex=tags.lastIndex;
        }else{
            const name=m[4].toLowerCase(),kind=moduleNames[name];
            const end=/<\/?(?:Danmaku|choice|todo|remind|Events|zy|content|scene|extra|mutter|small_theater_[12]|div|section|article|details|script|pre|code|think|yuwen)\b[^>]*>/ig;
            end.lastIndex=token.lastIndex;
            const close=end.exec(text);
            if(close && !new RegExp('^</'+name+'\\s*>$','i').test(close[0]))continue;
            if(!close){
                if(inContent.length || /<[/]?(?:section|article|content|div|extra|think|scene|details)\b/i.test(text.slice(token.lastIndex)))return;
                yield {at,kind,name,partial:true,end:text.length};
                return;
            }
            const raw=kind==='advance'?text.slice(at,end.lastIndex):text.slice(token.lastIndex,close.index);
            token.lastIndex=end.lastIndex;
            yield {at,end:end.lastIndex,kind,name,raw,inside:!!inContent.length};
        }
    }
}

function groupAdvance(items,text) {
    const result=[];
    for (const item of items) {
        const last=result.at(-1);
        if (item.kind==='advance' && last?.kind==='advance' && !last.page && !item.page && !item.partial &&
            !last.names.has(item.name) && !text.slice(last.end,item.at).trim()) {
            last.end=item.end;
            last.raw=text.slice(last.at,item.end);
            last.names.add(item.name);
        } else {
            if (item.kind==='advance') item.names=new Set([item.name]);
            result.push(item);
        }
    }
    return result;
}

export function supported(kind,raw) {
    if (/<(?:!doctype|html|script|iframe|style|textarea|details|template)\b/i.test(raw)) return false;
    if (kind==='events') {
        const clean = raw.trim();
        if (!clean || /<I>\s*<S>[01]<\/S>\s*<H>/i.test(clean)) return true;
        return !/<[a-z][\w:-]*\b/i.test(clean);
    }
    if (kind!=='advance') return true;
    return !/<(?!\/?(?:choice|todo|remind|R|S|B|T|D)\s*>)[a-z][\w:-]*\b/i.test(raw);
}

export function formatPanelBlocks(text, options) {
    const {native, official, streaming, template, known, render}=options;
    const items=groupAdvance(blocks(text,template),text);
    const trusted=new Set(items.filter(x=>x.page && known(x.sample)));
    // Allow any single Yuwen module freely; only reject a lone generic <choice>
    // or lowercase <events> inside an unrelated third-party card with no Yuwen context.
    const distinctKinds = new Set(items.map(x=>x.kind));
    const hasYuwenContext = /<\/?(?:content|scene|critique|mutter|extra|small_theater_[12])\b/i.test(text);
    const hasUniqueTag = items.some(x => !x.partial && !x.page && (
        x.kind==='danmaku' ||
        x.kind==='summary' ||
        x.names?.has('todo') ||
        x.names?.has('remind') ||
        (x.kind==='events' && (/<I>\s*<S>[01]<\/S>/i.test(x.raw || '') || /^<Events\b/.test(text.slice(x.at, x.at + 8))))
    ));
    const hasYuwenChoice = items.some(x => !x.partial && !x.page &&
        x.kind==='advance' && /^\s*(?:局势[：:]|(?:[-*•]|\d+[.、)])?\s*[\[\【][^\]\】]{1,24}[\]\】]\s*[：:])/m.test((x.raw || '').replace(/<\/?choice\b[^>]*>/gi, ''))
    );
    const protocol=official || trusted.size || distinctKinds.size>=2 || hasUniqueTag || hasYuwenContext || hasYuwenChoice;
    let result='', cursor=0;
    for (const item of items) {
        const {kind,at,end,raw,page}=item;
        if(item.inside && distinctKinds.size===1 && item.name==="choice" && item.names.size===1)continue;
        if(!page && kind==='advance' && !item.partial && item.names.size===1 && item.name==='choice' &&
            distinctKinds.size===1 && !trusted.size && !/<\/content>/i.test(text) &&
            !/(?:局势[：:]|[【\[][^】\]]+[】\]]\s*[：:])/i.test(raw))continue;
        if (page ? !trusted.has(item) : !native || !protocol) continue;
        let html;
        if (item.partial) {
            if (!streaming) continue;
            // Keep the undecided tail recoverable if generation is cancelled.
            html='<span hidden data-yw-incomplete="1" data-yw-tail="'+encodeNativePayload(text.slice(at))+'"></span>';
        } else if (native && supported(kind,raw)) {
            if (kind==='advance' && page) {
                const parts=groupAdvance(blocks(raw),raw);
                if (!parts.length || parts.some(p=>p.kind!=='advance' || p.partial) ||
                    parts.length>1 || raw.slice(0,parts[0].at).trim() || raw.slice(parts[0].end).trim()) {
                    // Unwrap only the official capture. Keep intervening narrative intact.
                    if (parts.length) html=formatPanelBlocks(raw,{...options,official:true,template:null});
                }
            }
            html ??= render(kind,raw);
        }
        if (html==null && page) html=render(kind,raw,page);
        if (html==null) continue;
        result+=text.slice(cursor,at)+html;
        cursor=end;
    }
    const rest=text.slice(cursor);
    return cursor ? result+rest : text;
}

// Edits always target the exact live floor and branch. A stale DOM node must
// never "helpfully" find a different floor carrying the same task.
const recordPatterns = {
    events: /<I>\s*<S>[01]<\/S>\s*<H>[\s\S]*?<\/H>\s*<B>[\s\S]*?<\/B>\s*<D>[\s\S]*?<\/D>\s*<\/I>/gi,
    todo: /<R>\s*<S>[01]<\/S>\s*<B>[\s\S]*?<\/B>\s*<T>[\s\S]*?<\/T>\s*<D>[\s\S]*?<\/D>\s*<\/R>/gi,
    remind: /<R>\s*<B>[\s\S]*?<\/B>\s*<T>[\s\S]*?<\/T>\s*<D>[\s\S]*?<\/D>\s*<\/R>/gi,
};
function patchRecord(value, action, local=false) {
    if (typeof value!=='string') return;
    const {tag,index,expected,remove}=action;
    const regions = local && tag==='events' ? [{at:0,end:value.length}] :
        Array.from(blocks(value)).filter(x=>x.name===tag && !x.partial);
    // A template can hide code or reorder blocks. Refuse ambiguous edits.
    if (regions.length!==1) return;
    const {at,end}=regions[0];
    const chunk=value.slice(at,end);
    const row=Array.from(chunk.matchAll(recordPatterns[tag]))[index];
    if (!row || unescapeEntities(row[0])!==expected) return;
    const offset=at+row.index;
    const changed=remove ? '' : row[0].replace(/<S>([01])<\/S>/i,(s,n)=>s.replace(n,n==='1'?'0':'1'));
    return value.slice(0,offset)+changed+value.slice(offset+row[0].length);
}

function note(parent,value){
    const text=value.trim();
    if(!text)return;
    const line=document.createElement('div');
    line.className='sit-line';
    line.style.whiteSpace='pre-wrap';
    line.textContent=text;
    parent.append(line);
}
export function createPanelHost(adapter) {
    const warn=msg=>window.toastr?.warning?.(msg);
    return {
        mounted(element,signal) {
            const body=element.matches('.mes_text') ? element : element.querySelector('.mes_text');
            if (!signal?.aborted && body?.isConnected && adapter.enabled()) adapter.refresh(body);
        },
        bind(element,view) {
            const {message,swipe}=view;
            const row=element.closest('.mes[mesid]');
            const current=()=>element.isConnected && row?.contains(element) && adapter.enabled()
                && adapter.chat()?.[row.getAttribute('mesid')]===message && message.swipe_id===swipe
                && !row.querySelector('.edit_textarea,#curEditTextarea,.kimi-tag-diff');
            return {
                append(text) {
                    const input=document.getElementById('send_textarea');
                    if (!current() || !text || !input || input.disabled || input.readOnly) return;
                    const draft=input.value;
                    input.value=draft+(draft && !draft.endsWith('\n') ? '\n' : '')+text;
                    input.dispatchEvent(new Event('input',{bubbles:true}));
                },
                async edit(action) {
                    if (!current()) return;
                    const stream=adapter.stream();
                    if (stream?.isFinished===false && Number(stream.messageId)===Number(row.getAttribute('mesid')))
                        return warn('这一楼还在生成，完成后再修改。');

                    const raw=decodeNativePayload(element.dataset.ywPayload);
                    const local=patchRecord(raw,action,true);
                    const next=patchRecord(message.mes,action);
                    if (local==null || next==null) return warn('原文与当前条目不一致，请刷新这一楼再操作。');
                    const branch=swipe ?? 0;
                    const beforeMes=message.mes;
                    const changes=[];
                    const plan=(object,key)=>{
                        if (!object || changes.some(([o,k])=>object===o && key===k)) return true;
                        const value=object[key];
                        if (typeof value!=='string') return true;
                        const edited=value===beforeMes ? next : patchRecord(value,action);
                        if (edited==null) return false;
                        changes.push([object,key,value,edited]);
                        return true;
                    };
                    if ((message.swipes?.length && (!Number.isInteger(branch) || typeof message.swipes[branch]!=='string' || !plan(message.swipes,branch))) ||
                        !plan(message.extra,'display_text') || !plan(message.swipe_info?.[branch]?.extra,'display_text'))
                        return warn('分支或显示文本已经变化，未修改原文。');
                    // Last field staged is the first restored on failure, matching message-writes.js.
                    changes.push([message,'mes',beforeMes,next]);
                    const ref=captureMessage(globalThis.SillyTavern?.getContext?.(),Number(row.getAttribute('mesid')));
                    if(ref && ref.message!==message)return;
                    const release=lockMessages([message]);
                    if (!release) return warn('正在保存上一处修改，请稍后再试。');
                    const branches=message.swipes, msgExtra=message.extra, info=message.swipe_info?.[branch]?.extra;
                    const active=()=>message.swipe_id===swipe;
                    const owned=()=>!active() || message.mes===beforeMes;
                    for (const change of changes) {
                        const obj=change[0];
                        change.push(obj===message ? active :
                            obj===branches ? ()=>message.swipes===branches && owned() :
                            obj===info ? ()=>message.swipe_info?.[branch]?.extra===info && owned() :
                            ()=>active() && message.extra===msgExtra && owned());
                    }
                    const paint=payload=>{
                        if (!current()) return;
                        element.dataset.ywPayload=payload;
                        const state=mountedState.get(element);
                        if (state) drawContent(element,state);
                    };
                    const previous=element.dataset.ywPayload;
                    try {
                        for (const [o,k,,after] of changes) o[k]=after;
                        paint(encodeNativePayload(local));
                        const outcome=await runVerifiedSave(() => adapter.save(), ref ? [{ref,text:next}] : []);
                        if (outcome.status==='switched') return;
                        if (outcome.status==='unconfirmed') {
                            warn('保存结果暂未回读确认，已保留当前修改，请刷新核对聊天记录。');
                            return;
                        }
                        if (outcome.status!=='confirmed') {
                            if (!ref || isSameChat(ref)) {
                                rollbackFields(changes);
                                if (message.swipe_id===swipe && message.mes===beforeMes) {
                                    paint(previous);
                                    const body=row.querySelector('.mes_text');
                                    if (body?.isConnected && !current() && adapter.chat()?.[row.getAttribute('mesid')]===message) adapter.redraw(row);
                                }
                            }
                            warn('没能确认保存，请检查这一楼后重试。');
                        }
                    } finally {
                        release();
                    }
                }
            };
        }
    };
}
function putToComposer(text,host) { host.append(text); }

function renderDanmaku(root, rawText) {
    let raw = unescapeEntities(rawText).replace(/<\/?Danmaku>/gi, '').trim();
    const wrap = document.createElement('div');
    wrap.className = 'dmk-wrap';
    const inner = document.createElement('div');
    inner.className = 'dmk-inner';

    for (const rawLine of raw.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line) continue;
        const p = document.createElement('div');
        p.className = 'dmk-line';
        const idx = line.indexOf('✦');
        if (idx === -1) {
            const t = document.createElement('span');
            t.className = 'dmk-text';
            t.textContent = line;
            p.appendChild(t);
        } else {
            const u = document.createElement('span');
            u.className = 'dmk-user';
            u.textContent = line.substring(0, idx).trim();
            const s = document.createElement('span');
            s.className = 'dmk-star';
            s.textContent = '✦';
            const t = document.createElement('span');
            t.className = 'dmk-text';
            t.textContent = line.substring(idx + 1).trim();
            p.append(u, s, t);
        }
        inner.appendChild(p);
    }
    wrap.appendChild(inner);
    root.appendChild(wrap);
}

function renderSummary(root, rawText) {
    const wrap = document.createElement('div');
    wrap.className = 'memo-wrap';
    const inner = document.createElement('span');
    inner.className = 'memo-inner';
    inner.textContent = unescapeEntities(rawText);
    wrap.appendChild(inner);
    root.appendChild(wrap);
}

function renderEvents(root, shadow, rawText, host) {
    const raw = unescapeEntities(rawText);
    const container = document.createElement('div');
    container.className = 'options-bg';
    const optWrapper = document.createElement('div');
    optWrapper.className = 'opt-wrapper';

    let ordinal=0;
    const itemRegex = /<I>\s*<S>([01])<\/S>\s*<H>([\s\S]*?)<\/H>\s*<B>([\s\S]*?)<\/B>\s*<D>([\s\S]*?)<\/D>\s*<\/I>/gi;
    let match, cursor=0;
    while ((match = itemRegex.exec(raw)) !== null) {
        note(optWrapper,raw.slice(cursor,match.index));cursor=itemRegex.lastIndex;
        const index=ordinal++, expected=match[0];
        const status = match[1];
        const title = (match[2] || '').trim();
        const body = (match[3] || '').trim();
        const date = (match[4] || '').trim();
        if (!body) {note(optWrapper,expected);continue;}
        const isMarked = status === '0';

        const row = document.createElement('div');
        row.className = 'bulletin-row' + (isMarked ? ' marked' : '');

        const topLine = document.createElement('div');
        topLine.className = 'bulletin-top';
        const tagSpan = document.createElement('span');
        tagSpan.className = 'bulletin-tag';
        tagSpan.textContent = title;
        const textSpan = document.createElement('span');
        textSpan.className = 'bulletin-text';
        textSpan.textContent = body;
        topLine.append(tagSpan, document.createTextNode(' '), textSpan);

        const inputText = '进入支线：' + body;
        topLine.addEventListener('click', e => {
            e.stopPropagation();
            if (hasActiveSelection(shadow) || row.classList.contains('marked')) return;
            putToComposer(inputText, host);
        });

        const bottomLine = document.createElement('div');
        bottomLine.className = 'bulletin-date';
        bottomLine.appendChild(document.createTextNode('—— ' + date + ' ✦ '));
        const markBtn = document.createElement('span');
        markBtn.className = 'bulletin-mark';
        markBtn.textContent = isMarked ? '✕' : '↻';
        markBtn.addEventListener('click', e => {
            e.stopPropagation();
            host.edit({tag:'events',index,expected});
        });
        bottomLine.appendChild(markBtn);

        row.append(topLine, bottomLine);
        optWrapper.appendChild(row);
    }

    note(optWrapper,raw.slice(cursor));
    container.appendChild(optWrapper);
    root.appendChild(container);
}

function renderAdvance(root, shadow, rawText, host) {
    const raw=unescapeEntities(rawText);
    const choices=raw.match(/<choice\s*>([\s\S]*?)<\/choice\s*>/i)?.[1]||'';
    const stage = document.createElement('div');
    stage.className = 'options-bg';



    const optWrapper = document.createElement('div');
    optWrapper.className = 'opt-wrapper';
    const optRgx=/^\s*(?:[-*•]\s*)?(?:[（(]?([0-9０-９]+)[.．、)）]\s*)?(?:[\[【]([^\]】]+)[\]】]\s*[：:]?\s*)?(.+)$/;
    for(const line of choices.split(/\r?\n/)){
        const m=line.match(optRgx);
        if(!m || (!m[1] && !m[2])){note(optWrapper,line);continue;}
        const tagText=(m[2]||m[1]).trim().replace(/^NSFW.*$/i,'NSFW');
        const actionText=m[3].trim();
        if(!actionText){note(optWrapper,line);continue;}
        const row = document.createElement('div');
        row.className = 'opt-row';
        row.dataset.action = actionText;

        const tag = document.createElement('span');
        tag.className = 'card-tag';
        tag.textContent = tagText;
        const star = document.createElement('span');
        star.className = 'star-divider';
        star.textContent = '✦';
        const txt = document.createElement('span');
        txt.className = 'opt-text';
        txt.textContent = actionText;
        row.append(tag, star, txt);

        row.addEventListener('click', e => {
            e.stopPropagation();
            if (hasActiveSelection(shadow)) return;
            putToComposer(actionText, host);
        });
        optWrapper.appendChild(row);
    }
    stage.appendChild(optWrapper);

    const todoBlock = (raw.match(/<todo\b[^>]*>([\s\S]*?)<\/todo\s*>/i) || [])[1] || '';
    const remindBlock = (raw.match(/<remind\b[^>]*>([\s\S]*?)<\/remind\s*>/i) || [])[1] || '';
    const hasTodo = !!todoBlock.trim();
    const hasRemind = !!remindBlock.trim();

    if (hasTodo || hasRemind) {
        const divEl = document.createElement('div');
        divEl.className = 'divider';
        const dl = document.createElement('div'); dl.className = 'divider-l';
        const dt = document.createElement('span'); dt.className = 'divider-txt'; dt.textContent = '✦ 备忘录 ✦';
        const dr = document.createElement('div'); dr.className = 'divider-r';
        divEl.append(dl, dt, dr);
        optWrapper.appendChild(divEl);

        if (hasTodo) {
            const memoRgx = /<R>\s*<S>([01])<\/S>\s*<B>([\s\S]*?)<\/B>\s*<T>([\s\S]*?)<\/T>\s*<D>([\s\S]*?)<\/D>\s*<\/R>/gi;
            let tm, ordinal=0, cursor=0;
            while ((tm = memoRgx.exec(todoBlock)) !== null) {
                note(optWrapper,todoBlock.slice(cursor,tm.index));cursor=memoRgx.lastIndex;
                const action={tag:"todo",index:ordinal++,expected:tm[0]};
                const done = tm[1] === '0';
                const subj = (tm[2] || '').trim();
                const body = (tm[3] || '').trim();
                const dlText = (tm[4] || '').trim();

                const r = document.createElement('div');
                r.className = 'memo-row';

                const left = document.createElement('div');
                left.className = 'memo-left';
                const markEl = document.createElement('span');
                markEl.className = 'memo-mark';
                markEl.textContent = done ? '✓' : '○';
                markEl.addEventListener('click', e => {
                    e.stopPropagation();
                    host.edit(action);
                });
                const sj = document.createElement('span');
                sj.className = 'memo-subject';
                sj.textContent = subj;
                left.append(markEl, sj);

                const right = document.createElement('div');
                right.className = 'memo-right';
                const bd = document.createElement('span');
                bd.className = 'memo-body' + (done ? ' done-body' : '');
                bd.textContent = body;
                bd.addEventListener('click', e => {
                    e.stopPropagation();
                    if (bd.classList.contains('done-body') || hasActiveSelection(shadow)) return;
                    putToComposer('（Todo：' + body + '——' + subj + '）', host);
                });
                const dd = document.createElement('span');
                dd.className = 'memo-dl';
                dd.textContent = dlText;
                const cl = document.createElement('span');
                cl.className = 'memo-close';
                cl.textContent = '×';
                cl.addEventListener('click', e => {
                    e.stopPropagation();
                    host.edit({...action,remove:true});
                });
                right.append(bd, dd, cl);

                r.append(left, right);
                optWrapper.appendChild(r);
            }
            note(optWrapper,todoBlock.slice(cursor));
        }

        if (hasRemind) {
            const remRgx = /<R>\s*<B>([\s\S]*?)<\/B>\s*<T>([\s\S]*?)<\/T>\s*<D>([\s\S]*?)<\/D>\s*<\/R>/gi;
            let rm, ordinal=0, cursor=0;
            while ((rm = remRgx.exec(remindBlock)) !== null) {
                note(optWrapper,remindBlock.slice(cursor,rm.index));cursor=remRgx.lastIndex;
                const action={tag:"remind",index:ordinal++,expected:rm[0]};
                const rSubj = (rm[1] || '').trim();
                const rBody = (rm[2] || '').trim();
                const rDl = (rm[3] || '').trim();

                const r = document.createElement('div');
                r.className = 'memo-row';

                const left = document.createElement('div');
                left.className = 'memo-left';
                const mark = document.createElement('span');
                mark.className = 'memo-mark';
                mark.textContent = '📌';
                // Keep inline style="cursor:default" so chapterCss's .memo-mark[style] pin rule matches 1:1!
                mark.style.cursor = 'default';
                const sj = document.createElement('span');
                sj.className = 'memo-subject';
                sj.textContent = rSubj;
                left.append(mark, sj);

                const right = document.createElement('div');
                right.className = 'memo-right';
                const bd = document.createElement('span');
                bd.className = 'memo-body';
                bd.textContent = rBody;
                bd.addEventListener('click', e => {
                    e.stopPropagation();
                    if (hasActiveSelection(shadow)) return;
                    putToComposer('（快进到：' + rBody + '）', host);
                });
                const dd = document.createElement('span');
                dd.className = 'memo-dl';
                dd.textContent = rDl;
                const cl = document.createElement('span');
                cl.className = 'memo-close';
                cl.textContent = '×';
                cl.addEventListener('click', e => {
                    e.stopPropagation();
                    host.edit({...action,remove:true});
                });
                right.append(bd, dd, cl);

                r.append(left, right);
                optWrapper.appendChild(r);
            }
            note(optWrapper,remindBlock.slice(cursor));
        }
    }

    const bar = document.createElement('div');
    bar.className = 'bottom-bar';
    const hintSpan = document.createElement('span');
    hintSpan.style.cssText = 'font-size:0.7em;opacity:0.45;letter-spacing:0.6px';
    hintSpan.textContent = '总之先';
    bar.appendChild(hintSpan);

    for (const [label, cmd] of [['继续 ▸', '继续'], ['缓慢推进 ›', '缓慢推进'], ['推进 »', '推进']]) {
        const btn = document.createElement('div');
        btn.className = 'bottom-btn';
        const lbl = document.createElement('span');
        lbl.className = 'bottom-label';
        lbl.textContent = label;
        btn.appendChild(lbl);
        btn.addEventListener('click', e => {
            e.stopPropagation();
            putToComposer(cmd, host);
        });
        bar.appendChild(btn);
    }
    optWrapper.appendChild(bar);
    root.appendChild(stage);
}

// V1210 copies the parent document's body, not the chat bubble. Sample once
// per theme change, outside tab input handlers. One shared observer for all rows.
let hasTypography=false, refreshFrame=0;
function syncTypography() {
    refreshFrame=0;
    const chat=document.getElementById('chat');
    if (!chat) return;
    const style=getComputedStyle(document.body);
    const color=style.color, size=style.fontSize;
    if (chat.style.getPropertyValue('--yw-panel-ink')!==color) chat.style.setProperty('--yw-panel-ink',color);
    if (chat.style.getPropertyValue('--yw-panel-size')!==size) chat.style.setProperty('--yw-panel-size',size);
}
export function refreshPanelTypography() {
    if (hasTypography && !refreshFrame) refreshFrame=requestAnimationFrame(() => {
        if (document.documentElement.style.position === 'fixed') refreshFrame=requestAnimationFrame(syncTypography);
        else syncTypography();
    });
}
let typographyObserver, typographyResize;
export function stopPanelTypography(){
    typographyObserver?.disconnect(); typographyObserver=undefined;
    if (typographyResize) window.removeEventListener('resize',typographyResize);
    typographyResize=undefined;
    if(refreshFrame)cancelAnimationFrame(refreshFrame);
    refreshFrame=0;hasTypography=false;
}
function initTypography() {
    if (hasTypography) return;
    hasTypography=true;
    refreshPanelTypography();
    const stripRootTransient = css => (css || '').replace(/(^|;)\s*(?:position|--doc-height)\s*:[^;]*/gi, '$1').replace(/;+/g, ';').replace(/^[;\s]+|[;\s]+$/g, '');
    let lastRootStyle = stripRootTransient(document.documentElement?.style?.cssText);
    const observer=typographyObserver=new MutationObserver(records=>{
        if (records.every(r => r.target === document.documentElement && r.attributeName === 'style')) {
            const next = stripRootTransient(document.documentElement.style.cssText);
            if (next === lastRootStyle) return;
            lastRootStyle = next;
        }
        refreshPanelTypography();
    });
    for (const node of [document.body,document.documentElement]) {
        observer.observe(node,{attributes:true,attributeFilter:['style','class']});
    }
    const custom=document.getElementById('custom-style');
    if (custom) observer.observe(custom,{childList:true,characterData:true,subtree:true});
    const readWidth = () => {
        const vv = window.visualViewport;
        if (vv && Number.isFinite(vv.width)) {
            const s = Number.isFinite(vv.scale) && vv.scale > 0 ? vv.scale : 1;
            return Math.round(vv.width * s);
        }
        return window.innerWidth;
    };
    let lastWidth = readWidth();
    typographyResize = () => {
        const w = readWidth();
        if (w === lastWidth) return;
        lastWidth = w;
        refreshPanelTypography();
    };
    window.addEventListener('resize',typographyResize,{passive:true});
}
const mountedState = new WeakMap();
function drawContent(el,state) {
    const {kind,host}=state;
    const shadow=el.shadowRoot;
    const pbody=document.createElement('div');
    pbody.className='yw-pbody';
    state.payload=el.dataset.ywPayload;
    const raw=decodeNativePayload(state.payload);
    if (kind==='danmaku') renderDanmaku(pbody,raw);
    if (kind==='summary') renderSummary(pbody,raw);
    if (kind==='events') renderEvents(pbody,shadow,raw,host);
    if (kind==='advance') renderAdvance(pbody,shadow,raw,host);
    for (const button of pbody.querySelectorAll('.opt-row,.bottom-btn,.memo-mark:not([style]),.memo-body,.memo-close,.bulletin-top,.bulletin-mark')) {
        button.tabIndex=0;
        button.setAttribute('role','button');
        if (button.matches('.memo-close')) button.setAttribute('aria-label','删除这一项');
        if (button.matches('.bulletin-mark,.memo-mark')) button.setAttribute('aria-label','切换完成状态');
    }
    pbody.addEventListener('keydown',event=>{
        if (!event.target.matches('[role="button"]') || event.repeat || !['Enter',' '].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        event.target.click();
    });
    const old=shadow.querySelector('.yw-pbody');
    if (old) old.replaceWith(pbody); else shadow.append(pbody);
    el.dataset.ywMounted='1';
}

export function mountNativePanels(view,adapter,chapterCss,compactDanmaku,openOnly=false) {
    initTypography();
    for (const panel of view.nativePanels) {
        if (openOnly && !panel.open) continue;
        const el=panel.querySelector('.yw-native-panel,.custom-yw-native-panel');
        const kind=el?.dataset.ywKind;
        if (!Object.hasOwn(MODULE_BASE_CSS,kind)) continue;
        const shadow=el.shadowRoot || el.attachShadow({mode:'open'});
        let state=mountedState.get(el);
        if (!state || state.kind!==kind || state.message!==view.message || state.swipe!==view.swipe) {
            state={kind,message:view.message,swipe:view.swipe,host:adapter.bind(el,view)};
            mountedState.set(el,state);
        }
        if (state.edId!==view.theme.id) {
            applyShadowStyles(shadow,kind,view.theme,chapterCss,compactDanmaku);
            el.dataset.ywEdition=state.edId=view.theme.id;
        }
        if (state.payload!==el.dataset.ywPayload) drawContent(el,state);
    }
}

// Only closed pages get evicted. The expanded page still owns the scroll height.
export function releaseClosedPanels(view) {
    for (const panel of view.nativePanels) {
        if (panel.open) continue;
        const el=panel.querySelector('[data-yw-kind]');
        if (!el || !mountedState.delete(el)) continue;
        el.shadowRoot.replaceChildren();
        if (supportsAdopted) el.shadowRoot.adoptedStyleSheets=[];
        delete el.dataset.ywMounted;
    }
}
