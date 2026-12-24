import { matches } from './regex-bridge.js?b=1.46.628';
import { wrapperPass, encodeNativePayload, decodeNativePayload } from './native-panels.js?b=1.46.660';

const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const names={标题:'title',题目:'title',题名:'title',日期:'date',时间:'time',时刻:'time',地点:'place',位置:'place',场所:'place',天气:'weather',气候:'weather',题记:'verse',引语:'verse',引言:'verse',题词:'verse'};
function parseScene(raw) {
    const lineRx=/(?:^|\r?\n|[|；])[ \t]*(标题|题目|题名|日期|时间|时刻|地点|位置|场所|天气|气候|题记|引语|引言|题词|title|date|time|place|weather|verse)\s*[:：][ \t]*/gi;
    const looseRx=/(?:^|[\s|；])(?:[ \t]*)(标题|题目|题名|日期|时间|时刻|地点|位置|场所|天气|气候|题记|引语|引言|题词|title|date|time|place|weather|verse)\s*[:：][ \t]*/gi;
    let fields=Array.from(raw.matchAll(lineRx));
    if (fields.length<=1 && !/\r?\n/.test(raw.trim())) {
        const loose=Array.from(raw.matchAll(looseRx));
        if (loose.length>fields.length) fields=loose;
    }
    if (!fields.length || raw.slice(0,fields[0].index).trim()) return;
    const out={};
    for (const [i,m] of fields.entries()) {
        const key=names[m[1]]||m[1].toLowerCase();
        if (Object.hasOwn(out,key)) return;
        out[key]=escapeText(raw.slice(m.index+m[0].length,fields[i+1]?.index).trim().replace(/\s*\n\s*/g,' '));
    }
    return out;
}
const helperApi=/\b(?:TavernHelper|triggerSlash|getChatMessages|setChatMessages|eventEmit|eventOn|Mvu|getVariables|replaceVariables|SillyTavern|tavern_events|generateRaw|insertOrAssignVariables|updateVariablesWith|waitGlobalInitialized)\b/;
export function extraPage(value,play) {
    const source=value.trim();
    if (!source) return '';
    const html=(source.match(/^(\x60{3,}|~{3,})(?:html)?[ \t]*\r?\n([\s\S]*?)\r?\n\1$/i)?.[2]??source).trim();
    if (!/^(?:<!--[\s\S]*?-->\s*)*(?:<!doctype\s+html\b|<html\b|<head\b|<body\b)/i.test(html))
        return play('extra','文字番外',source);
    if (helperApi.test(html)) {
        if (window.TavernHelper || typeof window.triggerSlash==='function' || document.getElementById('tavern_helper')) {
            let size=3;
            for (const m of html.matchAll(/\x60{3,}/g)) size=Math.max(size,m[0].length+1);
            const fence='\x60'.repeat(size);
            return play('extra','HTML番外',fence+'html\n'+html+'\n'+fence);
        }
        return play('extra','HTML番外','<div>此番外使用酒馆助手接口，启用酒馆助手后可查看。</div>');
    }
    return play('extra','HTML番外','<div class="yw-extra-host" data-yw-extra="'+encodeNativePayload(html)+'"></div>');
}

function foldMarkup(value) {
    return '<details class="ywcot" title="点开看思考过程"><summary><span class="ywcot-s" aria-hidden="true">✦</span><span class="ywcot-t">THINKING</span><span class="ywcot-s ywcot-s2" aria-hidden="true">✦</span></summary><div class="ywcot-b">'+escapeText(value.trim())+'</div></details>';
}

// Emit blocks in source order. Both inline code and fenced examples are opaque,
// as are already-rendered templates and third-party card subtrees.
function* tokens(text) {
    const rx=/^[ \t]*(\x60{3,}|~{3,})[^\n]*|(\x60+)|<!--YWCOT-->|<!--|<(details|pre|code|textarea|script|style|template|iframe|html|div|section|article|form|aside|button|table|select|svg|thought|think|thinking|reasoning|yuwen|scene|critique|small_theater_[12]|extra|choice|todo|remind|events|zy|danmaku|mutter)\b[^>]*>|<(\/?content)>|^[ \t]*[（(]?[ \t]*>?[ \t]*阿七[：:][ \t]*([^\r\n<]+)/gim;
    let m;
    while ((m=rx.exec(text))) {
        const start=m.index, bodyStart=rx.lastIndex;
        let kind='protected',end=bodyStart,bodyEnd=end,partial=false;
        if (m[1]) {
            const close=new RegExp('^[ \\t]*'+m[1][0]+'{'+m[1].length+',}[ \\t]*\\r?$','gm');
            close.lastIndex=end;
            end=close.exec(text)?close.lastIndex:text.length;
        } else if (m[2] || m[0].startsWith('<!--')) {
            const close=m[2] || (m[0]==='<!--YWCOT-->'?'<!--/YWCOT-->':'-->');
            const p=text.indexOf(close,end);
            end=p>=0?p+close.length:text.length;
        } else if (m[3]) {
            const tag=m[3].toLowerCase();
            if(m[0].endsWith('/>'))continue;
            const close=new RegExp('<(/?)'+tag+'\\b[^>]*>','gi');
            close.lastIndex=end;
            let depth=1,last;
            while (depth && (last=close.exec(text))) depth+=last[1]?-1:1;
            partial=depth!==0;
            end=partial?text.length:close.lastIndex;
            bodyEnd=partial?end:last.index;
            if(!partial && ['div','section','article'].includes(tag) && wrapperPass(tag,m[0],text.slice(bodyStart,bodyEnd))){
                rx.lastIndex=bodyStart;
                continue;
            }
            if (/^(?:scene|critique|small_theater_[12]|extra|think|thinking|reasoning|yuwen|mutter)$/.test(tag)) kind=tag;
        } else if (m[4]) kind=m[4].toLowerCase();
        else kind='aside';
        rx.lastIndex=end;
        yield {kind,start,end,partial,raw:m[5]??text.slice(bodyStart,bodyEnd)};
    }
}
export function directDisplay(text,{scene,play,streaming,fold,autoFold}) {
    if (!/<(?:scene|critique|small_theater_[12]|extra|think|thinking|reasoning|yuwen|mutter)\b|阿七[：:]/i.test(text)) return text;
    let cursor=0,output='',story=false,metBoundary=false;
    for (const {kind,start,end,raw,partial} of tokens(text)) {
        if (kind==='content' || kind==='/content') {story=kind==='content';metBoundary=true;continue}
        if (kind==='protected') {metBoundary=true;continue}
        if (story && kind!=='aside' && kind!=='extra' && !kind.startsWith('small_theater_')) continue;
        if (kind==='aside' && raw.includes('\x60')) continue;
        if (!metBoundary && (kind==='scene' || kind==='critique') && fold && autoFold) {
            const before=text.slice(0,start);
            const cleaned=before.replace(/<\/(?:yuwen|think|thinking|reasoning)\s*>/gi,'');
            if (cleaned.trim() && !/[<>]|\x60|~~~/.test(cleaned)) {
                output+=foldMarkup(cleaned)+'\n\n';
                cursor=start;
            }
        }
        metBoundary=true;
        let replacement;
        if (partial) {
            if (streaming && /^(?:scene|critique|extra|small_theater_[12])$/.test(kind))
                replacement='<span hidden data-yw-incomplete="1" data-yw-tail="'+encodeNativePayload(text.slice(start))+'"></span>';
            else if (/^(think|thinking|reasoning|yuwen)$/.test(kind) && fold && streaming) replacement=foldMarkup(raw);
            else if (kind==='extra') replacement='<div>'+escapeText(raw)+'</div>';
            else if(kind==='mutter' && streaming) replacement='<span hidden data-yw-incomplete="1" data-yw-tail="'+encodeNativePayload(text.slice(start))+'"></span>';
        } else if (kind==='scene') {
            const fields=parseScene(raw);
            if (fields) replacement=scene(fields);
        } else if (kind==='extra') replacement=extraPage(raw,play);
        else if (kind.startsWith('small_theater_')) replacement=raw.trim()?play(kind,kind.endsWith('1')?'随机番外':'固定番外',raw.trim()):'';
        else if (kind==='critique') {
            const note=raw.trim().replace(/^>\s*阿七吐槽[：:]\s*/,'');
            replacement=note?'<details class="yw-critique"><summary>✦ 阿七吐槽</summary><div>'+escapeText(note)+'</div></details>':'';
        } else if (kind==='aside') replacement='<div class="yw-aside">✦ 阿七：'+escapeText(raw.trim().replace(/^\[/,'').replace(/\]?[）)]?$/,''))+'</div>';
        else if (kind==='mutter') replacement='<details class="yw-critique"><summary>碎碎念</summary><div>'+escapeText(raw.trim())+'</div></details>';
        else if (fold && /^(think|thinking|reasoning|yuwen)$/.test(kind)) replacement=raw.trim()?foldMarkup(raw):'';
        if (replacement==null) continue;
        output+=text.slice(cursor,start)+'\n\n'+replacement+'\n\n';
        cursor=end;
    }
    return cursor?output+text.slice(cursor):text;
}


// One listener per expanded standalone page. Ownership follows the view's
// AbortSignal. No document, chat APIs, or storage are shared with the child.
function sandboxDocument(html,id) {
    const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'; frame-src 'none'";
    const bridge='<meta http-equiv="Content-Security-Policy" content="'+policy+'"><script>('+
        function observeHeight(channel) {
            let queued=false,previous=0;
            function measure() {
                queued=false;
                const body=document.body;
                if (!body) return;
                const style=getComputedStyle(body);
                const h=Math.ceil(Math.max(body.offsetHeight,body.scrollHeight)+
                    (parseFloat(style.marginTop)||0)+(parseFloat(style.marginBottom)||0));
                if (h!==previous && h>0) {
                    previous=h;
                    parent.postMessage({ywExtra:channel,height:h},'*');
                }
            }
            const queue=()=>{if (!queued) {queued=true;requestAnimationFrame(measure)}};
            addEventListener('DOMContentLoaded',()=>{
                if (typeof ResizeObserver==='function' && document.body) new ResizeObserver(queue).observe(document.body);
                queue();
            },{once:true});
            addEventListener('load',queue,{once:true});
            addEventListener('resize',queue);
        }.toString()+')('+JSON.stringify(id)+');</script>';
    // Policy goes before any user-provided content, including scripts in head.
    return '<!doctype html>'+bridge+html.replace(/^\s*<!doctype\s+html[^>]*>/i,'');
}

export function bindExtraPages(plays,signal) {
    const owners=new Map();
    function remove(panel) {
        const entry=owners.get(panel);
        if (!entry) return;
        owners.delete(panel);
        entry.controller.abort();
        entry.frame.remove();
    }
    function sync(panel) {
        const host=panel.querySelector(':is(.yw-extra-host,.custom-yw-extra-host)[data-yw-extra]');
        const entry=owners.get(panel);
        if (!panel.open || !host?.isConnected || signal.aborted) return remove(panel);
        if (entry?.frame.parentNode===host && entry.payload===host.dataset.ywExtra) return;
        remove(panel);
        const payload=host.dataset.ywExtra;
        const html=decodeNativePayload(payload);
        if (!html || helperApi.test(html)) return;
        const id=crypto.getRandomValues(new Uint32Array(4)).join('-');
        const controller=new AbortController();
        const frame=document.createElement('iframe');
        frame.className='yw-extra-frame';
        frame.title='余温 · HTML 番外';
        frame.setAttribute('sandbox','allow-scripts');
        frame.referrerPolicy='no-referrer';
        frame.style.cssText='display:block;width:100%;border:0;background:transparent;height:120px';
        window.addEventListener('message',event=>{
            if (event.source!==frame.contentWindow || event.data?.ywExtra!==id || !frame.isConnected ||
                !panel.open || !Number.isFinite(event.data.height)) return;
            const size=Math.min(5000,Math.max(64,Math.ceil(event.data.height)))+'px';
            if (frame.style.height!==size) frame.style.setProperty('height',size,'important');
        },{signal:controller.signal});
        owners.set(panel,{controller,frame,payload});
        frame.srcdoc=sandboxDocument(html,id);
        host.replaceChildren(frame);
    }
    for (const panel of plays) panel.addEventListener('toggle',()=>sync(panel),{signal});
    signal.addEventListener('abort',()=>{for (const panel of owners.keys()) remove(panel);},{once:true});
    return ()=>{for (const panel of plays) sync(panel);};
}


// Some hosts clone the preset array before evaluating it. In that case
// recover only byte-identical, authenticated official wrappers. Never restore
// a snapshot of the original message over another extension's text changes.
export function recoverOfficial(text,rules,digest) {
    for (const rule of rules) {
        if (!matches(rule,digest)) continue;
        const name=rule.scriptName;
        if (!['爆出的思维链折叠','阿七毒舌自检美化','中插吐槽美化'].includes(name)) continue;
        const [open,close]=rule.replaceString.split('$1');
        if (!open || !close || !text.includes(open)) continue;
        if (name==='爆出的思维链折叠') {
            if (!text.startsWith(open)) continue;
            const end=text.indexOf(close,open.length);
            if (end<0) continue;
            let inner=text.slice(open.length,end);
            let critique='';
            const tail=/&lt;critique(?:>|&gt;)([\s\S]*?)&lt;\/critique(?:>|&gt;)\s*$/i.exec(inner);
            if (tail) {
                inner=inner.slice(0,tail.index);
                critique='<critique>'+tail[1]+'</critique>';
            }
            const notes=inner.replace(/&lt;\/?(?:yuwen|think|thinking|reasoning)(?:>|&gt;)/gi,'').trim();
            text=(notes?foldMarkup(notes.replaceAll('&lt;','<')):'')+'\n'+critique+'\n'+text.slice(end+close.length);
        } else {
            let output='',cursor=0;
            for (;;) {
                const at=text.indexOf(open,cursor);
                if (at<0) break;
                const end=text.indexOf(close,at+open.length);
                if (end<0) break;
                const body=text.slice(at+open.length,end);
                output+=text.slice(cursor,at)+(name==='中插吐槽美化'?'\n阿七：'+body+'\n':'<critique>'+body+'</critique>');
                cursor=end+close.length;
            }
            if (cursor) text=output+text.slice(cursor);
        }
    }
    return text;
}

