export const healthMarkup = `
<details class="yw-mini-grp yw-health" style="min-width:0;margin:6px 0">
  <summary class="yw-mini-hd">健康诊断</summary>
  <div class="yw-health-body">
    <label class="checkbox_label yw-health-opt"><input type="checkbox" data-health-addons checked><span>附带已启用扩展列表</span></label>
    <div class="yw-health-acts">
      <button type="button" class="kimi-btn yw-health-btn-pri" data-health-run>生成诊断报告</button>
      <button type="button" class="kimi-btn yw-health-btn-sec" data-health-test>30 秒卡顿采样</button>
      <button type="button" class="kimi-btn yw-health-btn-min" data-health-minimize hidden>收起去操作</button>
    </div>
    <div class="yw-health-lead-row">
      <p class="kimi-hint yw-health-lead">点击左侧生成报告，若卡顿则加上右边的采样，在30秒内重复你觉得卡顿的操作，结束会自动合并报告</p>
      <button type="button" class="yw-help-q" data-health-help aria-expanded="false" aria-label="隐私与采样说明" title="点击查看隐私与采样说明">?</button>
    </div>
    <p class="kimi-hint yw-help-pop" data-health-help-pop hidden>仅在本机统计数值、样式与渲染状态，不记录聊天正文、输入框内容、角色名或密钥，不会自动上传；勾选「附带已启用扩展列表」会直接列出已启用的扩展名方便排查冲突，复制前可先完整预览。采样切到后台会自动结束。</p>
    <p class="kimi-hint yw-health-status" role="status" data-health-status hidden></p>
    <div class="yw-health-res" data-health-result hidden>
      <textarea class="yw-health-area" readonly aria-label="脱敏报告" rows="9"></textarea>
      <div class="yw-health-res-acts">
        <button type="button" class="kimi-btn yw-health-btn-pri" data-health-copy>复制报告</button>
        <button type="button" class="kimi-btn" data-health-save>导出 TXT</button>
        <button type="button" class="kimi-btn" data-health-clear>清空</button>
      </div>
    </div>
  </div>
</details>`;

// Session-only aggregates. Never retain targets, input values, raw entries or errors.
let sample;
export function measureStart() { return sample ? performance.now() : 0; }
export function measureEnd(label, start) {
    if (!sample || !start || start < sample.start) return;
    const ms = performance.now() - start;
    const m = sample.modules[label] ||= {count:0, sum:0, max:0};
    m.count++;
    m.sum += ms;
    m.max = Math.max(m.max, ms);
}
const round = Math.round;
const heap = () => performance.memory?.usedJSHeapSize;

function classifyRegion(node) {
    if (!node || typeof node.closest !== 'function') return '页面';
    if (node.id === 'send_textarea' || node.closest('#send_form, #form_sheld')) return '输入区';
    if (node.closest('#ywcc-root, .ywcc-setting-card')) return '总控台';
    if (node.closest('#chat')) return '聊天区';
    if (node.closest('#top-settings-holder, .drawer-content, #left-nav-panel, #right-nav-panel')) return '顶栏抽屉';
    return '其余区域';
}

function record(done, master, opts = {}) {
    const start = performance.now(), base = heap();
    let peakHeap = base;
    const includeAddons = !!opts.includeAddons;
    const isStreamingFn = typeof opts.isStreaming === 'function' ? opts.isStreaming : () => false;
    const data = sample = {start, modules:Object.create(null)};
    let frames=0, slow=0, gap=0, prev=start, resizes=0, changes=0, errors=0;
    let tasks=0, longest=0, severe=0, inputCount=0, lag=0, focus=0, paint=0;
    let frame, timer, observer, long, pressed, focused, inputFrame;
    const listeners=[];
    const timeline=[];
    let windows=0, blur=0, attrs=0, gapAt=0, loaf, eventObs, longFrames=0, maxRenderTail=0, blocked=0;
    let viewportFrame=0, nextViewport=0, viewportSamples=0;
    const pending=new Map(), firstResize=new Map();
    const costs=[0,0,0], forced=[0,0,0];
    let hasForced=false;
    const ownDir=new URL('.',import.meta.url).href;
    // Only keep fixed labels and timings, never a URL, stack, handler name or message.
    const pageRoot=new URL('/',import.meta.url).href;
    const sources=new Map(), jsSources=new Map(), kinds=new Map(), faults=new Map(), worst=[];
    const inc=(map,k,v=1)=>map.set(k,(map.get(k)||0)+v);

    // Whole-page interaction latency (Event Timing / INP) & scroll jank tracking
    let slowEvents=0, worstEv=null;
    const evByType=new Map();
    let scrollEvents=0, scrollSlowFrames=0, scrollMaxGap=0, lastScrollAt=-1;
    let sawStreaming=!!isStreamingFn();
    const docNodesStart = document.getElementsByTagName('*').length;
    const chatEl0 = document.getElementById('chat');
    const chatNodesStart = chatEl0 ? chatEl0.getElementsByTagName('*').length : 0;

    function source(url) {
        if(!url)return '来源缺失';
        if(url.startsWith(ownDir))return '工具箱';
        if(!url.startsWith(pageRoot))return '非本站或内联';
        const p=url.slice(pageRoot.length).split(/[?#]/,1)[0];
        const tpMatch = p.match(/^(?:scripts\/)?extensions\/third-party\/([^/?#]+)/i);
        if (tpMatch) {
            if (includeAddons && tpMatch[1]) {
                try { return '第三方·' + decodeURIComponent(tpMatch[1]); } catch { return '第三方·' + tpMatch[1]; }
            }
            return '其他第三方';
        }
        const biMatch = p.match(/^(?:scripts\/)?extensions\/([^/?#]+)/i);
        if (biMatch) {
            if (includeAddons && biMatch[1]) {
                try { return '内置·' + decodeURIComponent(biMatch[1]); } catch { return '内置·' + biMatch[1]; }
            }
            return '内置扩展';
        }
        if(p==='script.js')return '宿主主脚本';
        if(p==='scripts/browser-fixes.js')return '宿主浏览器适配';
        if(p==='scripts/power-user.js')return '宿主高级设置';
        if(p==='scripts/RossAscends-mods.js')return '宿主界面';
        if(p.startsWith('scripts/'))return '宿主其他脚本';
        if(!p||p==='index.html')return '宿主页面入口';
        if(p==='lib.js')return '宿主公共库打包文件';
        if(p.startsWith('lib/'))return p.includes('jquery')?'jQuery':'公共库';
        return '本站其他';
    }
    function kind(s) {
        if(s.invokerType==='event-listener')return /(?:^|[. :]|on)resize$/i.test(s.invoker||'')?'尺寸事件':'其他事件';
        if(s.invokerType==='user-callback'){
            const name=s.invoker||'';
            if(name.includes('requestAnimationFrame'))return '动画回调';
            if(name.includes('MutationObserver'))return '节点观察';
            if(name.includes('ResizeObserver'))return '尺寸观察';
            if(name.includes('setTimeout')||name.includes('setInterval'))return '定时回调';
            return '其他回调';
        }
        return s.invokerType==='resolve-promise'||s.invokerType==='reject-promise'?'异步回调':'其他调用';
    }
    const totals=(map, limit=6)=>Array.from(map).sort((a,b)=>b[1]-a[1]).slice(0, limit).map(([k,v])=>k+' '+round(v)).join(' ｜ ');
    let afterResize=0, secondFrame=0, resizeAt=0, maxBefore=0;
    let lastSizeKind='', lastSizeTime=0;
    function mark(kind, now=performance.now()) {
        if (timeline.length<24) timeline.push(round(now-start)+' '+kind);
    }
    function keyboard(kind) {
        lastSizeKind='';
        const now=performance.now();
        if(kind==='聚焦')pending.delete('失焦');
        else pending.clear();
        pending.set(kind,now);
        mark(kind,now);
    }
    // Android can hide the keyboard without blurring the textarea. Prefer
    // visualViewport dimensions so resize sampling never forces a synchronous
    // layout flush after ST writes --doc-height on window.resize.
    const readViewportSize = () => {
        const vv = window.visualViewport;
        if (vv && Number.isFinite(vv.height) && Number.isFinite(vv.width)) {
            const s = Number.isFinite(vv.scale) && vv.scale > 0 ? vv.scale : 1;
            return { h: round(vv.height * s), w: round(vv.width * s) };
        }
        return { h: window.innerHeight, w: window.innerWidth };
    };
    let { h: height, w: width } = readViewportSize();
    const directions=new Map(), resizeMarks=[];
    const boxes=new Map(), boxTimeline=[];
    let boxObserver;
    function trackHeight(now) {
        const { h, w } = readViewportSize();
        const dy=h-height, sameWidth=w===width;
        height=h; width=w;
        if(!sameWidth || !dy)return '';
        const key=dy>0?'变高':'变矮';
        const d=directions.get(key)||{n:0,before:0,after:0,done:0};
        directions.set(key,d);
        d.n++;
        // Record presence only. Never retain the draft, its length or a node.
        const input=document.getElementById('send_textarea');
        const draft=typeof input?.textLength!=='number'?'未知':input.textLength?'有字':'空白';
        d.drafts ||= new Map();
        const group=d.drafts.get(draft)||{count:0,long:0,max:0};
        d.drafts.set(draft,group);
        group.count++;
        if(resizeMarks.length>=64)resizeMarks.shift();
        resizeMarks.push({now,key,group});
        d.before=Math.max(d.before,now-prev);
        if(!d.frame) {
            d.frame=requestAnimationFrame(()=>{
                d.frame=requestAnimationFrame(()=>{
                    d.frame=0;
                    d.done++;
                    d.after=Math.max(d.after,performance.now()-now);
                });
            });
        }
        return key;
    }
    function viewport(kind) {
        const now=performance.now();
        // Window and visualViewport may both fire. Consume the input once so
        // closing the keyboard cannot inflate the earlier opening interval.
        let ref='';
        for(const [event,at] of pending){
            const elapsed=now-at;
            if(elapsed>2000)continue;
            const stats=firstResize.get(event)||{n:0,max:0};
            stats.n++;
            stats.max=Math.max(stats.max,elapsed);
            firstResize.set(event,stats);
            ref='('+event+'+'+round(elapsed)+')';
        }
        pending.clear();
        const direction=kind==='窗口'?trackHeight(now):'';
        if (lastSizeKind!==kind || now-lastSizeTime>120) {
            mark(kind+direction+ref,now);
            lastSizeKind=kind;
            lastSizeTime=now;
        }
        if (!viewportFrame) viewportFrame=requestAnimationFrame(()=>{
            viewportFrame=0;
            viewportSamples++;
            nextViewport=Math.max(nextViewport,performance.now()-now);
        });
        if (!secondFrame) {
            resizeAt=now;
            maxBefore=Math.max(maxBefore,now-prev);
            secondFrame=requestAnimationFrame(()=>{
                secondFrame=requestAnimationFrame(()=>{
                    secondFrame=0;
                    afterResize=Math.max(afterResize,performance.now()-resizeAt);
                });
            });
        }
    }
    function collectFrames(entries) {
        for(const e of entries) {
            if(e.startTime<start)continue;
            longFrames++;
            blocked+=e.blockingDuration||0;
            const renderTail = e.styleAndLayoutStart>0 ? Math.max(0, e.startTime+e.duration-e.styleAndLayoutStart) : 0;
            if(renderTail>0)maxRenderTail=Math.max(maxRenderTail,renderTail);
            // Correlation only. Count each long frame once, and skip frames
            // containing opposing size changes rather than assigning blame.
            const same=resizeMarks.filter(r=>r.now>=e.startTime && r.now<e.startTime+e.duration);
            const dir=same.length && same.every(r=>r.key===same[0].key) ? directions.get(same[0].key) : null;
            if(dir) {
                dir.long=(dir.long||0)+1;
                if(same.every(r=>r.group===same[0].group)){
                    const group=same[0].group;
                    group.long++;
                    group.max=Math.max(group.max,e.duration);
                }
                dir.max=Math.max(dir.max||0,e.duration);
                dir.sources ||= new Map();
            }
            let majorForced=0, forcedLabel='', majorJs=0, jsLabel='';
            for(const script of e.scripts||[]) {
                const url=script.sourceURL||'';
                const bucket=url.startsWith(ownDir)?0:url.includes('/extensions/third-party/')?1:2;
                const dur=script.duration||0;
                costs[bucket]+=dur;
                const src=source(url), call=kind(script);
                if(dur>0){
                    inc(jsSources,src,dur);
                    if(dur>majorJs){majorJs=dur;jsLabel=src+'/'+call+' '+round(dur)+'ms';}
                }
                if (Number.isFinite(script.forcedStyleAndLayoutDuration)) {
                    forced[bucket]+=script.forcedStyleAndLayoutDuration;
                    hasForced=true;
                    const ms=script.forcedStyleAndLayoutDuration;
                    if(ms>0){
                        inc(sources,src,ms);
                        if(dir)inc(dir.sources,src,ms);
                        inc(kinds,call,ms);
                        if(ms>majorForced){majorForced=ms;forcedLabel='强排 '+src+'/'+call+' '+round(ms)+'ms';}
                    }
                }
            }
            const parts = [];
            if (jsLabel) parts.push('JS ' + jsLabel);
            if (forcedLabel) parts.push(forcedLabel);
            if (renderTail >= 16) parts.push('渲染尾 ' + round(renderTail) + 'ms');
            const label = parts.length ? parts.join(' · ') : '纯渲染/合成或未知脚本';
            worst.push({at:e.startTime-start,ms:e.duration,label});
            worst.sort((a,b)=>b.ms-a.ms);
            if(worst.length>5)worst.pop();
        }
    }
    try {
        if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('long-animation-frame')){
            loaf=new PerformanceObserver(list=>collectFrames(list.getEntries()));
            loaf.observe({entryTypes:['long-animation-frame']});
        }
    } catch { loaf=undefined; }

    function collectEvents(entries) {
        const TRACK = new Set(['click', 'pointerdown', 'pointerup', 'keydown', 'input']);
        for (const e of entries) {
            if (e.startTime < start || !TRACK.has(e.name) || !(e.duration >= 40)) continue;
            slowEvents++;
            const region = classifyRegion(e.target);
            const key = e.name + '@' + region;
            const prevMax = evByType.get(key) || 0;
            if (e.duration > prevMax) evByType.set(key, e.duration);
            if (!worstEv || e.duration > worstEv.ms) {
                const inputDelay = Math.max(0, (e.processingStart || e.startTime) - e.startTime);
                const proc = Math.max(0, (e.processingEnd || e.processingStart || e.startTime) - (e.processingStart || e.startTime));
                const render = Math.max(0, e.duration - inputDelay - proc);
                worstEv = { at: e.startTime - start, ms: e.duration, key, inputDelay, proc, render };
            }
        }
    }
    try {
        if (globalThis.PerformanceObserver?.supportedEntryTypes?.includes('event')) {
            eventObs = new PerformanceObserver(list => collectEvents(list.getEntries()));
            eventObs.observe({ type: 'event', durationThreshold: 40, buffered: false });
        }
    } catch { eventObs = undefined; }

    function on(target,type,fn) {
        if (!target) return;
        target.addEventListener(type,fn,{capture:true,passive:true});
        listeners.push(()=>target.removeEventListener(type,fn,true));
    }
    const collect = entries => {
        for (const e of entries) {
            if (e.startTime < start) continue;
            tasks++;
            longest=Math.max(longest,e.duration);
            if (e.duration>=200) severe++;
        }
    };
    try {
        if (globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')) {
            long=new PerformanceObserver(list=>collect(list.getEntries()));
            long.observe({entryTypes:['longtask']});
        }
    } catch { long=undefined; }
    const chat=document.getElementById('chat');
    if (chat) {
        observer=new MutationObserver(records=>{for(const r of records)if(r.type==='attributes')attrs++;else changes++;});
        observer.observe(chat,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','open','hidden']});
    }
    // Read sizes from delivered entries only. No textarea value, layout
    // query, chat scroll writes, or observer outside the diagnostic window.
    if(typeof ResizeObserver==='function'){
        try {
            boxObserver=new ResizeObserver(entries=>{
                if(sample!==data)return;
                for(const {target,contentRect} of entries){
                    const key=target===chat?'聊天区':'输入框';
                    const h=round(contentRect.height);
                    const b=boxes.get(key)||{last:h,min:h,max:h,n:0};
                    boxes.set(key,b);
                    if(h===b.last)continue;
                    const dy=h-b.last;
                    b.last=h;b.min=Math.min(b.min,h);b.max=Math.max(b.max,h);b.n++;
                    if(boxTimeline.length<16)boxTimeline.push(round(performance.now()-start)+' '+key+(dy>0?'+':'')+dy);
                }
            });
            const input=document.getElementById('send_textarea');
            if(input)boxObserver.observe(input);
            if(chat)boxObserver.observe(chat);
        } catch {boxObserver?.disconnect();}
    }
    on(document,'scroll',()=>{ scrollEvents++; lastScrollAt=performance.now(); });
    on(window.visualViewport,'resize',()=>{resizes++;viewport('视口');});
    on(window,'resize',()=>{windows++;viewport('窗口');});
    on(document,'focusout',e=>{if(e.target?.id==='send_textarea'){pressed=undefined;blur++;keyboard('失焦');}});
    on(window,'error',e=>{
        if(e.target!==window)return;
        errors++;
        inc(faults,/^ResizeObserver loop/.test(e.message||'')?'尺寸观察循环':'脚本异常·'+source(e.filename));
    });
    on(window,'unhandledrejection',()=>{errors++;inc(faults,'异步异常');});
    on(document,'pointerdown',e=>{
        pressed=undefined;
        if(e.target?.id!=='send_textarea')return;
        inputCount++;keyboard('点按');
        const now=performance.now();
        pressed=e.timeStamp>0 && e.timeStamp<=now ? e.timeStamp : now;
        lag=Math.max(lag,now-pressed);
    });
    on(document,'focusin',e=>{
        if(e.target?.id!=='send_textarea')return;
        keyboard('聚焦');
        if(pressed===undefined || performance.now()-pressed>5000)return;
        focused=true;
        const t=pressed;
        pressed=undefined;
        focus=Math.max(focus,performance.now()-t);
        cancelAnimationFrame(inputFrame);
        inputFrame=requestAnimationFrame(()=>{paint=Math.max(paint,performance.now()-t);});
    });
    function tick(){
        const now=performance.now(), dt=now-prev;
        if(dt>gap){gap=dt;gapAt=prev-start;}
        if(dt>50)slow++;
        if(lastScrollAt>0 && now-lastScrollAt<=150){
            if(dt>50)scrollSlowFrames++;
            if(dt>scrollMaxGap)scrollMaxGap=dt;
        }
        if(frames%30===0){
            const hNow=heap();
            if(Number.isFinite(hNow) && (!Number.isFinite(peakHeap) || hNow>peakHeap)) peakHeap=hNow;
            if(!sawStreaming && isStreamingFn()) sawStreaming=true;
        }
        frames++; prev=now;
        frame=requestAnimationFrame(tick);
    }
    function stop(reason){
        if(sample!==data)return;
        sample=undefined;
        const elapsed=Math.max(1,performance.now()-start);
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        cancelAnimationFrame(inputFrame);
        for(const off of listeners)off();
        cancelAnimationFrame(viewportFrame);
        cancelAnimationFrame(secondFrame);
        for(const d of directions.values())if(d.frame)cancelAnimationFrame(d.frame);
        observer?.disconnect();
        boxObserver?.disconnect();
        if(loaf){collectFrames(loaf.takeRecords());loaf.disconnect();}
        if(eventObs){collectEvents(eventObs.takeRecords());eventObs.disconnect();}
        if(long){collect(long.takeRecords());long.disconnect();}
        if(!reason)return;
        const docNodesEnd = document.getElementsByTagName('*').length;
        const chatEl1 = document.getElementById('chat');
        const chatNodesEnd = chatEl1 ? chatEl1.getElementsByTagName('*').length : 0;
        const lines=[
            '【页面采样 · '+(elapsed/1000).toFixed(1)+' 秒 · '+reason+'】',
            '平均帧率 '+round(frames*1000/elapsed)+' ｜ 超 50ms 帧间隔 '+slow+' ｜ 最长间隔 '+round(gap)+'ms（起点 +'+round(gapAt)+'ms）',
            long ? '长任务 '+tasks+' ｜ ≥200ms '+severe+' ｜ 最长 '+round(longest)+'ms' : '长任务统计不可用，请参考帧间隔',
            '整页节点 '+docNodesStart+' → '+docNodesEnd+' ｜ 聊天节点 '+chatNodesStart+' → '+chatNodesEnd+' ｜ 期间流式生成 '+(sawStreaming?'是':'否'),
            '视口变化 '+resizes+' ｜ 窗口变化 '+windows+' ｜ 聊天属性变化 '+attrs+' ｜ 聊天 DOM 变动 '+changes+' ｜ 页面异常 '+errors,
            scrollEvents ? '滚动事件 '+scrollEvents+' 次 ｜ 滚动掉帧(>50ms) '+scrollSlowFrames+' ｜ 滚动最长帧 '+round(scrollMaxGap)+'ms' : '滚动事件 0 次',
        ];
        if (eventObs) {
            if (worstEv) {
                lines.push('全页慢交互(≥40ms) '+slowEvents+' 次 ｜ 最慢 '+worstEv.key+' '+round(worstEv.ms)+'ms（等待'+round(worstEv.inputDelay)+' / 脚本'+round(worstEv.proc)+' / 渲染'+round(worstEv.render)+'ms，+'+round(worstEv.at)+'ms）');
                if (evByType.size > 1) lines.push('各交互最慢（ms） '+totals(evByType, 5));
            } else {
                lines.push('全页慢交互(≥40ms) 0 次');
            }
        }
        lines.push('输入框点击 '+inputCount+(inputCount?' ｜ 最长派发等待 '+round(lag)+'ms':'')+' ｜ 失焦 '+blur+' ｜ 采样时总开关 '+(master?'开':'关'));
        if (inputCount || focused) {
            lines.push(focused?'点击至聚焦最长 '+round(focus)+'ms ｜ 至下一帧回调 '+(paint?round(paint)+'ms':'未采到'):'未采到点击后新聚焦');
        }
        if(windows+resizes){
            const timings=Array.from(firstResize,([event,s])=>event+' '+s.n+' 次 / '+round(s.max)+'ms');
            lines.push('输入后 2 秒内首次尺寸变化（次数 / 最长） '+(timings.join(' ｜ ')||'未采到')+' ｜ 尺寸变化至帧回调最长 '+(viewportSamples?round(nextViewport)+'ms':'未采到'));
            lines.push('上一帧回调至尺寸事件最长 '+round(maxBefore)+'ms ｜ 尺寸事件至第二帧回调最长 '+(afterResize?round(afterResize)+'ms':'未采到')+'（不代表上屏时间）');
        }
        for(const [key,d] of directions){
            lines.push('同宽窗口'+key+' '+d.n+' 次 ｜ 前一帧回调至事件最长 '+round(d.before)+'ms ｜ 事件至第二帧回调最长 '+(d.done?round(d.after)+'ms':'未采到'));
            for(const [draft,g] of d.drafts){
                lines.push('窗口'+key+' · 输入框'+draft+' ｜ 尺寸事件 '+g.count+' 次 ｜ 同帧长帧 '+g.long+' 次'+(g.long?' ｜ 最长 '+round(g.max)+'ms':''));
            }
            if(d.long)lines.push('窗口'+key+'同帧长帧 '+d.long+' 次 ｜ 最长 '+round(d.max)+'ms ｜ 同帧强制布局（ms） '+(totals(d.sources)||'未归类'));
        }
        if(boxes.size)lines.push('内容区高度（变化次数 / 范围） '+Array.from(boxes,([key,b])=>key+' '+b.n+' / '+b.min+'–'+b.max+'px').join(' ｜ '));
        if(boxTimeline.length)lines.push('高度变化（相对毫秒、变化像素，前 16 项） '+boxTimeline.join(' · '));
        if(faults.size)lines.push('异常分类（次） '+totals(faults));
        if(timeline.length)lines.push('事件时间线（相对毫秒，前 24 项） '+timeline.join(' · '));
        if(loaf){
            lines.push('长动画帧 '+longFrames+' ｜ 累计阻塞 '+round(blocked)+'ms ｜ 样式布局开始至帧末最长 '+round(maxRenderTail)+'ms（含后续渲染）');
            lines.push('长帧脚本累计（工具箱 / 其他第三方 / 其余或未知） '+costs.map(round).join(' / ')+' ms');
            if(jsSources.size)lines.push('长帧脚本耗时按来源（ms） '+totals(jsSources));
            if (hasForced) lines.push('其中强制样式与布局耗时（工具箱 / 其他第三方 / 其余或未知） '+forced.map(round).join(' / ')+' ms');
            if(sources.size)lines.push('强制布局按脚本来源（ms） '+totals(sources),'强制布局按调用方式（ms） '+totals(kinds));
            if(worst.length)lines.push('最长帧 Top '+worst.length+'（起点→时长，归因） '+worst.map(w=>'+'+round(w.at)+'→'+round(w.ms)+'ms ['+w.label+']').join(' ｜ '));
        }else lines.push('浏览器未提供长动画帧统计');
        const end=heap();
        if(Number.isFinite(base)&&Number.isFinite(end)) {
            const pk = Number.isFinite(peakHeap) ? Math.max(peakHeap, base, end) : Math.max(base, end);
            lines.push('页面 JS 堆估算 '+round(base/1048576)+' → 峰 '+round(pk/1048576)+' → '+round(end/1048576)+' MiB');
        }
        lines.push('【工具箱同步耗时 · 次数 / 累计 / 单次最长】');
        const rows=Object.entries(data.modules).sort((a,b)=>b[1].max-a[1].max);
        for(const [label,m] of rows)lines.push(label+' '+m.count+' / '+round(m.sum)+'ms / '+round(m.max)+'ms');
        if(!rows.length)lines.push('未触发已监测模块');
        if(Math.max(gap,longest,lag,focus,worstEv?.ms||0)>=200)lines.push('检测到明显延迟，建议对照同一聊天、相同操作次数的开关两份报告。');
        lines.push('页面数据包含其他扩展。模块耗时可能嵌套，聚焦耗时不含键盘完全展开时间。');
        done(lines);
    }
    on(document,'visibilitychange',()=>{if(document.hidden)stop('转入后台');});
    on(window,'pagehide',()=>stop('离开页面'));
    frame=requestAnimationFrame(tick);
    timer=setTimeout(()=>stop('自动结束'),30000);
    return stop;
}

export function bindHealth(scope, snapshot, enabled, opts = {}) {
    const root=scope.panel.querySelector('.yw-health');
    if(!root)return;
    const get=k=>root.querySelector('[data-health-'+k+']');
    const result=get('result'), area=result.querySelector('textarea'), test=get('test'), run=get('run');
    const status=get('status'), addons=get('addons'), minBtn=get('minimize'), helpBtn=get('help'), helpPop=get('help-pop');
    let finish, initial, tickTimer=0, last=[];
    function setStatus(text) {
        status.textContent = text || '';
        status.hidden = !text;
    }
    function stopCountdown(){
        if(tickTimer){clearInterval(tickTimer);tickTimer=0;}
        if(minBtn)minBtn.hidden=true;
    }
    if(helpBtn && helpPop){
        helpBtn.onclick=(ev)=>{
            ev.preventDefault();ev.stopPropagation();
            helpPop.hidden=!helpPop.hidden;
            helpBtn.setAttribute('aria-expanded',String(!helpPop.hidden));
        };
    }
    if(minBtn){
        minBtn.onclick=()=>{
            const closeBtn=document.querySelector('#ywcc-root .ywcc-close');
            if(closeBtn)closeBtn.click();
        };
    }
    function clear(){
        last=[];area.value='';result.hidden=true;run.textContent='生成诊断报告';
        setStatus('');
    }
    let reportSeq = 0;
    async function report(lines=last){
        if(!scope.alive())return;
        const seq = ++reportSeq;
        try {
            const raw = snapshot(addons.checked);
            const snap = raw && typeof raw.then === 'function' ? await raw : raw;
            if(!scope.alive() || seq !== reportSeq)return;
            const snapLines = Array.isArray(snap) ? snap : (Array.isArray(snap?.lines) ? snap.lines : []);
            area.value=[...snapLines,...lines].join('\n');
            result.hidden=false;
            if(lines.length)run.textContent='刷新概况（保留采样）';
            setStatus(lines.length?'采样与概况已合入同一份报告，可直接复制。':'诊断报告已生成，确认无隐私后再复制分享。');
        } catch {
            if(!scope.alive() || seq !== reportSeq)return;
            clear();
            setStatus('读取状态失败，请等聊天加载完成再试。');
        }
    }
    run.onclick=()=>report();
    get('clear').onclick=clear;
    addons.onchange=()=>{if(!result.hidden)report();};
    test.onclick=()=>{
        if(finish){finish('手动结束');return;}
        clear();
        initial=test.textContent;
        run.disabled=addons.disabled=true;
        let remain=30;
        test.textContent='结束采样（'+remain+'s）';
        if(minBtn)minBtn.hidden=!document.querySelector('#ywcc-root.ywcc-is-open .ywcc-close');
        setStatus('采样已开始：请点「收起去操作」，在 30 秒内重复你觉得卡顿的操作，结束后回来看报告。');
        tickTimer=setInterval(()=>{
            remain=Math.max(0,remain-1);
            if(finish)test.textContent='结束采样（'+remain+'s）';
        },1000);
        const before=enabled();
        finish=record(lines=>{
            finish=undefined;
            stopCountdown();
            run.disabled=addons.disabled=false;
            test.textContent=initial;
            if(before!==enabled())lines.push('检测开始和结束时总开关状态不同，请分开测量。');
            last=lines;
            report();
        },before,{ includeAddons: addons.checked, isStreaming: opts?.isStreaming });
    };
    scope.own(()=>{stopCountdown();finish?.();clear();});
    get('copy').onclick=async()=>{
        try{await navigator.clipboard.writeText(area.value);setStatus('已复制脱敏报告。');}
        catch{area.focus();area.select();setStatus('请长按选择复制。');}
    };
    get('save').onclick=()=>{
        const url=URL.createObjectURL(new Blob(['\uFEFF',area.value],{type:'text/plain;charset=utf-8'}));
        const a=document.createElement('a');
        a.href=url;a.download='余温健康诊断.txt';a.click();
        setTimeout(()=>URL.revokeObjectURL(url),1500);
    };
}
