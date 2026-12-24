export function mountEditionPicker(root, state) {
    const { saveSettingsDebounced, saveChatConditional, ST_Script, extensionName, t, settings, 
        sceneStyles, yuwenFoldStyles, pairYuwenStyles, formatScenePrint, syncContentIndent, 
        ywCompactDanmaku, bookPrints, ywTouch, ywCssForEditions, ywRelease, ywPrepare, 
        ywTrailMarkup, composeOpening, chapterByKey, editionScenes, editionFolds, chapterChoices, 
        editionShelves, favoriteEditions, excludedEditions, editionPool, preferredEdition, 
        editionLimits, drawEdition, editionPositions, ywDropUpcoming, editionField, randomEditionsEnabled, 
        acceptsEdition, newestEditionMessage, editionForMessage, rememberEdition, chapterTheme, 
        ywPaletteLift, glideChapterSwitch, ywSyncBrook, mountReadingTrail, paintChapter, 
        ywSceneSlots, bindBookPaint, redrawChapterIndexes, repaintEdition, ywGalleryStyles, 
        redrawScenePrints, applyYuwenFoldStyle, syncYuwenStreamFold }=state;
    if (!root) return;
    state.ywUnmountPicker?.();
    const pickerLife = new AbortController(), pageOwner={}, liveOwner={};
    const pickerWatchers = [];
    let lastLive='', lastPage='';
    function dropPreview() {
        ywRelease(pageOwner); ywRelease(liveOwner);
        lastLive=lastPage='';
        drawDirty=true;
    }
    state.ywUnmountPicker = () => {
        stopTracking?.();document.getElementById('yw-mix-preview-css')?.remove();
        pickerLife.abort(); pickerWatchers.forEach(o=>o.disconnect());
        if (frame) cancelAnimationFrame(frame);
        dropPreview(); state.ywCloseModal?.();
        state.refreshEditionPicker = undefined;
        state.ywRefreshMirror = undefined;
        state.ywUnmountPicker = undefined;
    };
    let stopTracking;
    function onVisibility(visible) {
        if (!root.isConnected) { state.ywUnmountPicker?.(); return; }
        if (rootVisible === visible) return;
        rootVisible=visible;
        trackVisibility();
        if (!visible) {document.getElementById('yw-mix-preview-css')?.remove();return dropPreview();}
        ywGalleryStyles();
        draw(); renderLiveStage(); sense();
    }
    const find = name => root.querySelector('[data-yw="' + name + '"]');
    const input = key => document.getElementById(extensionName + '_' + key);
    const scenes = input('scene_style'), folds = input('fold_style'), chapters = input('chapter_theme');
    const linked = input('link_chapter'), paired = input('link_styles'), enabled = input('chapter_index');
    const random = find('random'), browser = find('browser'), search = find('search'), group = find('group');
    const summaryBadge = document.getElementById(extensionName + '_beauty_badge');
    if (!Array.isArray(settings.customMixes)) settings.customMixes = [];
    settings.customMixes=settings.customMixes.filter(m=>m && typeof m==='object' && typeof m.name==='string').map(m=>({
        ...m,chapter:chapterByKey.has(m.chapter)?m.chapter:'coast',
        fold:Object.hasOwn(yuwenFoldStyles,m.fold)?m.fold:'preset',scene:Object.hasOwn(sceneStyles,m.scene)?m.scene:'preset'
    }));








    group.replaceChildren(
        new Option('全部', ''),
        new Option('收藏', 'favorites'),
        new Option('排除', 'excluded'),
        new Option('我的搭配', 'mixes')
    );
    for (const name of editionShelves.keys()) group.add(new Option(name, name));

    function detectFloor() {
        const chat = document.getElementById('chat');
        if (!settings.enabled || !settings.chapterIndex || !chat) return;
        const box = chat.getBoundingClientRect(), top = Math.max(0, box.top), bottom = Math.min(innerHeight, box.bottom);
        if (bottom <= top || !box.width) return;
        const mid = (top + bottom) / 2;
        let best, distance = Infinity;
        for (const row of chat.querySelectorAll('.mes[mesid]')) {
            const i = Number(row.getAttribute('mesid')), message = ST_Script.chat?.[i];
            if (!acceptsEdition(message) || !message.mes?.trim()) continue;
            const r = row.getBoundingClientRect();
            if (r.bottom <= top || r.top >= bottom || !r.width) continue;
            const d = Math.max(0, r.top - mid, mid - r.bottom);
            if (d >= distance) continue;
            const folio = row.querySelector('.yw-folio[data-edition]');
            if (!folio) continue;
            const pair = randomEditionsEnabled()
                ? (editionForMessage(message) ?? chapterByKey.get(folio.dataset.edition))
                : (chapterByKey.get(settings.chapterTheme) ?? chapterByKey.get(folio.dataset.edition));
            if (pair) { best = { i, message, pair, row, swipe: message.swipe_id }; distance = d; }
        }
        return best;
    }

    let focusFloor, pinned;
    function sight() {
        focusFloor = detectFloor();
        const f = focusFloor, fav = find('here-star'), dot = find('here-dot');
        const isRand = randomEditionsEnabled();
        const fixedPair = !isRand ? (selected('suit') || chapterByKey.get('coast')) : null;
        if (settings.enabled && !isRand && fixedPair && settings.chapterIndex) {
            find('here').textContent = (settings.linkChapterArt ? '固定 · ' : '固定搭配 · ') + fixedPair.theme.name;
            if (dot) { dot.style.background = fixedPair.theme.line || 'var(--accent)'; dot.hidden = false; }
        } else if (f) {
            find('here').textContent = '#' + f.i + ' · ' + (f.pair.mixName || f.pair.theme.name);
            if (dot) { dot.style.background = f.pair.theme.line || 'var(--accent)'; dot.hidden = false; }
        } else {
            find('here').textContent = settings.enabled && settings.chapterIndex ? '视线内暂无画境' : '已取消接管';
            if (dot) dot.hidden = true;
        }
        const activeStarPair = isRand ? f?.pair : fixedPair;
        fav.hidden = !settings.enabled || !activeStarPair || !settings.chapterIndex;
        // 固定一套模式下隐藏仅对单楼随机有效的按钮，避免点不动造成困惑
        find('here-change').hidden = find('here-reroll').hidden = !isRand || !f;
        const saved = activeStarPair && favoriteEditions.has(activeStarPair.theme.id);
        fav.textContent = saved ? '已藏' : '收藏';
        fav.setAttribute('aria-pressed', String(!!saved));
        find('unpin').hidden = !isRand || !f || !(f.message.extra?.yuwen_manual || f.message.extra?.yuwen_mix);
    }
    function valid(f) {
        return f && ST_Script.chat?.[f.i] === f.message && f.message.swipe_id === f.swipe && acceptsEdition(f.message)
            && f.row.isConnected && Number(f.row.getAttribute('mesid')) === f.i && !f.row.querySelector('.edit_textarea,#curEditTextarea,.reasoning_edit_textarea,.kimi-tag-diff');
    }
    function replaceFloor(f, pair) {
        if (!valid(f) || !settings.enabled || !settings.chapterIndex) {
            if (target === 'floor') setTarget('suit');
            sight();
            return toastr.info('楼层已变化，请重新定位');
        }
        if (state.is_send_press || ST_Script.streamingProcessor?.isFinished === false) return toastr.info('生成结束后再换款');
        const message = f.message;
        if (pair) { track(pair); rememberEdition(message, pair, true); saveSettingsDebounced(); }
        for (const item of [message, ...(Array.isArray(message.swipe_info) ? message.swipe_info : [])]) {
            if (!item) continue;
            if (item.extra) delete item.extra.yuwen_mix;
            if (pair) (item.extra ??= {}).yuwen_manual = true;
            else { if (item.extra) { delete item.extra.yuwen_manual; delete item.extra[editionField]; } }
        }
        if (!pair) {
            state.editionCache.delete(message);
            const rolled = drawEdition(message, f.pair.theme.id);
            if (rolled) rememberEdition(message,rolled,true);
        }
        if (target === 'floor') setTarget('suit');
        repaintEdition(message); void saveEdition(message); refresh();
        requestAnimationFrame(sight);
    }

    find('locate').onclick = () => {
        sight();
        if (focusFloor?.row?.isConnected) {
            focusFloor.row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (focusFloor?.pair) {
            previewMix = focusFloor.message.extra?.yuwen_mix || (!settings.linkChapterArt ? {name:'固定搭配',fold:settings.yuwenFoldStyle,scene:settings.sceneStyle,chapter:settings.chapterTheme} : null); previewPair = focusFloor.pair;
            renderLiveStage();
            const targetId = focusFloor.pair.theme.id;
            let list = matches();
            let idx = group.value === 'mixes' ? -1 : list.findIndex(p => p.theme.id === targetId);
            if (idx < 0) {
                group.value = '';
                search.value = '';
                list = matches();
                idx = list.findIndex(p => p.theme.id === targetId);
            }
            if (idx >= 0) {
                page = Math.floor(idx / pageSize);
                draw();
                const tile = find('items').querySelector('[data-edition="' + focusFloor.pair.key + '"]')?.closest('.yw-tile');
                if (tile) {
                    tile.classList.add('yw-located-flash');
                    tile.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    setTimeout(() => tile.classList.remove('yw-located-flash'), 1200);
                }
            }
        }
    };
    find('here-star').onclick = () => {
        if (!randomEditionsEnabled()) {
            const fp = selected('suit') || chapterByKey.get('coast');
            if (fp) toggleFavorite(fp);
            return;
        }
        const f = focusFloor;
        if (!valid(f)) return sight();
        toggleFavorite(f.pair);
    };
    find('unpin').onclick = () => replaceFloor(focusFloor, null);
    find('here-reroll').onclick = () => {
        const f = focusFloor;
        if (!valid(f)) return sight();
        const next = drawEdition(f.message, f.pair.theme.id);
        if (!next || next.theme.id === f.pair.theme.id) return toastr.info('当前随机池仅 1 款可用画境');
        replaceFloor(f, next);
    };
    find('here-change').onclick = () => {
        if (!valid(focusFloor)) return sight();
        if (target === 'floor' && pinned?.i === focusFloor.i) { setTarget('suit'); draw(); return; }

        const nextPin = focusFloor;
        if (!find('mix').hidden) closeMixStudio();
        pinned = nextPin; setTarget('floor');
        draw();
        browser.scrollIntoView({ block: 'nearest' });
    };

    let frame = 0, rootVisible = false, drawDirty = false;
    try { const r0 = root.getBoundingClientRect(); if (r0.width > 0 || r0.height > 0) rootVisible = true; } catch {}
    function sense() {
        if (frame || !rootVisible) return;
        const flush = () => { frame = 0; if (rootVisible) sight(); };
        frame = requestAnimationFrame(() => {
            if (document.documentElement.style.position === 'fixed') frame = requestAnimationFrame(flush);
            else flush();
        });
    }
    function trackVisibility(){
        stopTracking?.();
        if(!rootVisible)return;
        const active=new AbortController();
        stopTracking=()=>active.abort();
        document.addEventListener('scroll', e => {
            if (!rootVisible) return;
            if (e.target === document || e.target.id === 'chat' || e.target.contains?.(document.getElementById('chat'))) sense();
        }, { signal:active.signal, capture: true, passive: true });
        window.addEventListener('resize', sense, { signal:active.signal, passive: true });
        const chatBox = document.getElementById('chat');
        if (chatBox) {
            const mo = new MutationObserver(records=>{
                if (!root.isConnected) { state.ywUnmountPicker?.(); return; }
                if (rootVisible && records.some(r=>!r.target.closest?.('.yw-folio,.yw-stage,.yw-mini-symbol,.yw-mini-plate,.yw-mini-trim'))) sense();
            });
            active.signal.addEventListener('abort',()=>mo.disconnect(),{once:true});
            mo.observe(chatBox,{childList:true,subtree:true,attributes:true,attributeFilter:['data-edition','mesid']});
        }
    
    }
    if (typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(([entry])=>onVisibility(entry.contentRect.width>0 && entry.contentRect.height>0));
        pickerWatchers.push(ro); ro.observe(root);
    } else if (typeof IntersectionObserver === 'function') {
        const io = new IntersectionObserver(items=>onVisibility(items.some(e=>e.isIntersecting)));
        pickerWatchers.push(io); io.observe(root);
    } else rootVisible=true;
    trackVisibility();
    if (rootVisible) ywGalleryStyles();
    root.closest('details')?.addEventListener('toggle',event=>{
        if (event.target.open && root.getClientRects().length) ywGalleryStyles();
    },{signal:pickerLife.signal});


























    // Multi-select 随机池 (permanent 全库 + 我的收藏 + 6 styles)
    function commitPool(shelves,reset=false) {
        settings.editionShelves = [...shelves];
        if (reset) settings.editionSingles = [];
        settings.editionScope = '';
        syncScope();
        saveSettingsDebounced();
    }

    function syncScope() {
        const { shelves, singles, excluded, hasFilter, pool } = editionLimits();
        const effCount = pool.length ? pool.length : Math.max(0,chapterChoices.length-excluded.size);
        let status;
        if (!hasFilter && !excluded.size) {
            status = '全库 ' + chapterChoices.length + ' 套';
        } else if (!hasFilter && excluded.size) {
            status = '全库余 ' + effCount + ' 套（排 ' + excluded.size + '）';
        } else if (!pool.length) {
            status = '所选为空（回退可用画境）';
        } else {
            const names = [...shelves].map(k => k === 'favorites' ? '我的收藏' : k);
            if (singles.size) names.push('单选 '+singles.size+' 套');
            status = names.join(' + ') + '（' + effCount + ' 套）';
        }
        const poolSizeEl = find('pool-size');
        if (poolSizeEl) poolSizeEl.textContent = '随机池：' + status;
        const poolToggleEl = find('pool-toggle');
        if (poolToggleEl) {
            poolToggleEl.dataset.active = String(hasFilter || excluded.size > 0);
            poolToggleEl.title = '随机池：' + status;
        }

        const allBtn = root.querySelector('[data-pool-opt="all"]');
        if (allBtn) {
            const allCount = (!hasFilter && excluded.size) ? effCount : chapterChoices.length;
            allBtn.textContent = '全库（' + allCount + '套）';
            allBtn.setAttribute('aria-pressed', String(!hasFilter));
        }
        for (const btn of root.querySelectorAll('[data-pool-opt]')) {
            const k = btn.dataset.poolOpt;
            if (k === 'all') continue;
            const on = shelves.has(k);
            btn.setAttribute('aria-pressed', String(on));
            if (k === 'favorites') {
                btn.textContent = '我的收藏';
            }
        }

        if (summaryBadge) {
            if (!settings.enabled || !settings.chapterIndex) summaryBadge.textContent = '未接管';
            else if (randomEditionsEnabled()) summaryBadge.textContent = '随机 · ' + effCount + '套';
            else if (!settings.linkChapterArt) summaryBadge.textContent = '固定搭配';
            else summaryBadge.textContent = '固定 · ' + (selected('suit')?.theme.name || '');
        }
    }

    let poolOpen = false;
    const poolToggleBtn = find('pool-toggle');
    function syncPoolVisibility(rolling = randomEditionsEnabled(), mixOpen = !!(find('mix') && !find('mix').hidden)) {
        const showToggle = !!(rolling && !mixOpen);
        if (!showToggle) poolOpen = false;
        if (poolToggleBtn) {
            poolToggleBtn.hidden = !showToggle;
            poolToggleBtn.setAttribute('aria-expanded', String(showToggle && poolOpen));
            poolToggleBtn.textContent = poolOpen ? '选范围 ▴' : '选范围 ▾';
        }
        const poolBox = find('pool-box');
        if (poolBox) poolBox.hidden = !showToggle || !poolOpen;
    }
    if (poolToggleBtn) {
        poolToggleBtn.onclick = () => {
            poolOpen = !poolOpen;
            syncPoolVisibility();
        };
    }

    for (const btn of root.querySelectorAll('[data-pool-opt]')) {
        btn.onclick = () => {
            const k = btn.dataset.poolOpt;
            if (k === 'all') { commitPool([],true); return; }
            const { shelves } = editionLimits();
            if (shelves.has(k)) shelves.delete(k);
            else shelves.add(k);
            commitPool(shelves);
        };
    }

    const choices = { fold: folds, scene: scenes, chapter: chapters, suit: chapters };
    let target = 'suit', page = 0, currentMessage;
    let mixDraft = null;
    let previewPair = null;
    let previewMix = null;
    const sizes = [4,6,8,12], sizePicker = find('page-size');
    let pageSize = sizes.includes(Number(settings.editionPageSize)) ? Number(settings.editionPageSize)
        : (matchMedia('(max-width: 480px)').matches ? 4 : 8);
    sizePicker.value = String(pageSize);
    sizePicker.onchange = () => {
        const size=Number(sizePicker.value);
        if (!sizes.includes(size) || size===pageSize) return;
        const items=matches(), start=page*pageSize;
        const anchor=items.findIndex(x=>group.value==='mixes' ? x.id===previewMix?.id : x.theme=== (target==='suit'?previewPair?.theme:selected(target)?.theme));
        page=Math.floor((anchor>=start && anchor<start+pageSize ? anchor : start)/size);
        settings.editionPageSize=pageSize=size;
        saveSettingsDebounced(); draw();
    };
    state.ywRefreshMirror=ensureMixPreviewStyle;
    const ARCHIVE_FOLD_RE = /^(press|range|frame|lyric|tide|atlas|bamboo|vinyl|post|seal|prologue|moonL?|folio|ink|star|leaf|gloss|glossOpen|plate|note|film|voyage|papillon|dusk|lattice|goban|briar|pearl|ballet|flora|radio|rail|darkroom|couture|metro|streamlet|lantern|heron|kintsugi|tarot|cathedral|alchemy|citadel(?:SideC)?|sandglass|eclipse|shoal|chime|proof)[RC]?$/;

    function ensureMixPreviewStyle() {
        if (!rootVisible || document.getElementById('yw-mix-preview-css')) return;
        const parts = [
            // Base flex rules for real ST .kimi-ywcot-* layout so centered/hairline folds (like 章首 moon) match real ST 1:1!
            '.yw-pv-host .kimi-ywcot-title-layout{display:flex;flex-direction:column;flex:1 1 0;min-width:0}'
            + '.yw-pv-host .kimi-ywcot-heading{display:flex;align-items:center;gap:6px;max-width:100%}'
            + '.yw-pv-host .kimi-ywcot-time{display:flex;align-items:center;flex-wrap:wrap;gap:2px 9px;font:10px/1.3 system-ui,sans-serif;opacity:.76}'
            + '.yw-pv-host .yw-mini-symbol{display:inline-flex!important;align-items:center;justify-content:center;max-width:26px!important;max-height:20px!important;flex:none!important}'
            + '.yw-pv-host .yw-mini-symbol svg{width:100%!important;height:100%!important;display:block}'
            + '.yw-pv-host *,.yw-pv-host *::before,.yw-pv-host *::after{animation:none!important;transition:none!important}'
        ];
        if (typeof state.YUWEN_FOLD_STYLE === 'string') {
            parts.push(state.YUWEN_FOLD_STYLE.replaceAll('#chat', '.yw-pv-host'));
        }
        if (typeof state.KIMI_SETTINGS_CSS === 'string') {
            const s0 = state.KIMI_SETTINGS_CSS.indexOf(':is(.yw-scene,' + '.custom-yw-scene) {');
            const s1 = state.KIMI_SETTINGS_CSS.indexOf('#chat .mes_text ' + '.yw-folio {', s0);
            if (s0 >= 0 && s1 > s0) parts.push(state.KIMI_SETTINGS_CSS.slice(s0, s1).replaceAll('#chat', '.yw-pv-host'));
            // 只在首次打开时镜像完整规则。按行筛选会截断多行选择器和媒体查询。
            const needed = /yw-scene|yw-sc-|yw-front|yw-volume|yw-o-|yw-first-|yw-init-char|yw-has-plate|yw-has-trim|yw-has-symbol|yw-mini-plate|yw-mini-trim|yw-mini-symbol|yw-signet|yw-revolve|kimi-ywcot-/;
            const collect = rules => {
                const out = [];
                for (const rule of rules) {
                    if (rule.selectorText) {
                        if (needed.test(rule.selectorText) && rule.selectorText.includes('#chat')) out.push(rule.cssText);
                    } else if (rule.cssRules && rule.conditionText) {
                        const inner = collect(rule.cssRules);
                        if (inner) out.push(rule.cssText.slice(0,rule.cssText.indexOf('{')+1) + inner + '}');
                    }
                }
                return out.join('\n');
            };
            const main=document.getElementById('kimi-settings-style');
            let source=main?.sheet;
            if(main?.dataset.story==='false'){
                const temp=document.implementation.createHTMLDocument('');
                const style=temp.createElement('style');
                style.textContent=state.KIMI_SETTINGS_CSS;temp.head.append(style);source=style.sheet;
            }
            if (source) parts.push(collect(source.cssRules).replaceAll('#chat', '.yw-pv-host'));
            parts.push('.yw-pv-host [data-yw-fold^="folio-"] .mes_text details>summary.yw-has-symbol::before{content:none!important;display:none!important}');
        }
        const st = document.createElement('style');
        st.id = 'yw-mix-preview-css';
        st.textContent = parts.join('\n');
        const firstPv = document.head.querySelector('style[data-yw-sheet="preview"]');
        if (firstPv) firstPv.before(st);
        else document.head.append(st);

    }

    function initMixDraft(seedMix = null) {
        if (seedMix) {
            mixDraft = {
                fold: seedMix.fold || 'preset',
                scene: seedMix.scene || 'preset',
                chapter: seedMix.chapter || 'coast',
                name: seedMix.name || '',
            };
            return;
        }
        const base = previewPair || focusFloor?.pair || selected('suit') || chapterByKey.get('coast');
        mixDraft = {
            fold: (!settings.linkChapterArt ? settings.yuwenFoldStyle : base?.fold) || 'preset',
            scene: (!settings.linkChapterArt ? settings.sceneStyle : base?.scene) || 'preset',
            chapter: base?.key || 'coast',
            name: base?.mixName || '',
        };
    }

    function setTarget(nextTarget) {
        target = nextTarget;
        const ctxBar = find('ctx-bar');
        const ctxTxt = find('ctx-txt');
        // Remove redundant gold bar during Mix Studio! Only show when picking for a single floor ("换这楼").
        if (ctxBar) ctxBar.hidden = target !== 'floor';
        if (ctxTxt) ctxTxt.textContent = target === 'floor' ? ('为 #' + pinned?.i + ' 楼选款（点下方卡片切换）') : '';
        for (const button of root.querySelectorAll('[data-browse]')) {
            const isOn = button.dataset.browse === target;
            button.setAttribute('aria-pressed', String(isOn));
            const wrap = button.closest('.yw-mix-slot');
            if (wrap) wrap.dataset.active = String(isOn);
        }
        browser.dataset.pickMode = target;
        if (nextTarget !== 'floor') pinned = undefined;
    }

    function updateCollectionCounts() {
        const mixCount = Array.isArray(settings.customMixes) ? settings.customMixes.length : 0;
        const map = {
            '': '全部',
            favorites: favoriteEditions.size ? '收藏 ' + favoriteEditions.size : '收藏',
            excluded: excludedEditions.size ? '排除 ' + excludedEditions.size : '排除',
            mixes: mixCount ? '我的搭配 ' + mixCount : '我的搭配',
        };
        for (const b of root.querySelectorAll('[data-collection]')) {
            const label = map[b.dataset.collection];
            if (label) b.textContent = label;
        }
    }

    const recent = Array.isArray(settings.editionRecent) ? settings.editionRecent : [];
    settings.editionRecent = [...new Set(recent.map(id => chapterByKey.get(id)?.theme.id).filter(Boolean))].slice(0, 24);
    function track(pair) {
        if (!pair) return;
        const id = pair.theme.id;
        settings.editionRecent = [id, ...settings.editionRecent.filter(key => key !== id)].slice(0, 24);
    }

    // Unified scope switcher: NEVER wipe search.value so search ALWAYS filters within the selected scope!
    for (const button of root.querySelectorAll('[data-collection]')) {
        button.onclick = () => {
            group.value = button.dataset.collection;
            if (group.value === 'mixes' && !find('mix').hidden) {
                closeMixStudio();
            }
            page = 0; draw();
        };
    }
    for (const button of root.querySelectorAll('[data-cat-pill]')) {
        button.onclick = () => {
            const cat = button.dataset.catPill;
            group.value = group.value === cat ? '' : cat;
            page = 0; draw();
        };
    }

    let totalPages = 0;
    const jump = find('page');
    jump.onfocus = () => jump.select();
    const goPage = () => {
        const n = Number(jump.value);
        if (jump.value.trim() && Number.isSafeInteger(n)) page = n - 1;
        draw();
    };
    jump.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); goPage(); } };
    jump.onblur = goPage;
    find('clear').onclick = () => { search.value = ''; page = 0; draw(); search.focus(); };

    let saving = false, queuedMessage;
    async function saveEdition(message) {
        queuedMessage = message;
        if (saving) return;
        saving = true;
        try {
            while (queuedMessage) {
                const pending = queuedMessage;
                queuedMessage = undefined;
                if (ST_Script.chat.includes(pending)) await saveChatConditional();
            }
        } catch {
            toastr.error('套装保存失败，请重新选择');
        } finally {
            saving = false;
        }
    }

    const latest = () => randomEditionsEnabled() ? newestEditionMessage() : null;
    function selected(field) {
        if (mixDraft && ['fold', 'scene', 'chapter'].includes(field)) {
            if (field === 'scene') return editionScenes.get(mixDraft.scene);
            if (field === 'fold') return editionFolds.get(mixDraft.fold);
            return chapterByKey.get(mixDraft.chapter) ?? chapterByKey.get('coast');
        }
        if (field === 'scene') return editionScenes.get(settings.sceneStyle);
        if (field === 'fold') return editionFolds.get(settings.yuwenFoldStyle);
        if (field === 'floor') return pinned?.pair;
        if (field === 'suit' && randomEditionsEnabled()) return editionForMessage(currentMessage);
        return chapterByKey.get(settings.chapterTheme) ?? chapterByKey.get('coast');
    }

    function showPositions(field, pair) {
        const area = find(field + '-positions');
        if (!area) return;
        const isActiveSlot = field === target;
        const variants = isActiveSlot ? editionPositions.get(pair?.theme.id) : null;
        area.replaceChildren();
        area.hidden = !variants || variants.length < 2;
        if (area.hidden) return;
        for (const item of variants) {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = item.position;
            button.setAttribute('aria-pressed', String(item === pair));
            button.onclick = () => pickMixDraft(field, item, true);
            area.append(button);
        }
    }

    function decorateSceneNode(container, theme, images, uidPrefix) {
        if (!images || !container) return;
        ywSceneSlots(container, theme, images, (slot, raw, kind) => {
            if (!slot || !raw) return;
            const b = slot.ownerDocument.createElement('span');
            b.className = 'yw-mini-' + kind;
            b.setAttribute('aria-hidden','true');
            b.innerHTML = raw.replaceAll('UID', uidPrefix + kind + '-');
            slot.querySelector(':scope > .yw-mini-' + kind)?.remove();
            slot.classList.add('yw-has-' + kind);
            slot.prepend(b);
        });
    }

    function buildFoldDom(foldKey, uidPrefix, labelText = 'THINKING', showMeta = true) {

        const foldPair = editionFolds.get(foldKey);
        const bpFold = (typeof bookPrints === 'object' && bookPrints && foldPair) ? bookPrints[foldPair.theme.id] : null;
        const isArchiveEd = ARCHIVE_FOLD_RE.test(foldKey || '');
        const symHtml = bpFold?.symbol ? '<span class="yw-mini-symbol" aria-hidden="true">' + bpFold.symbol.replaceAll('UID', uidPrefix + 'sym-') + '</span>' : '';
        const mes = document.createElement('div');
        mes.className = 'mes';
        if (foldKey && foldKey !== 'preset') {
            mes.dataset.ywFold = foldKey;
            if (isArchiveEd) mes.setAttribute('data-yw-edition', '');
        }
        mes.innerHTML = '<div class="mes_text"><details class="ywcot"><summary class="' + (bpFold?.symbol ? 'yw-has-symbol' : '') + '">'
            + symHtml
            + '<span class="ywcot-s" aria-hidden="true">✦</span>'
            + '<span class="kimi-ywcot-title-layout"><span class="kimi-ywcot-heading"><span class="ywcot-t">' + labelText + '</span></span>'
            + (showMeta ? '<span class="kimi-ywcot-time"><span>First Text 2.8s</span><span>Tokens 1,240t</span></span>' : '')
            + '</span>'
            + '<span class="ywcot-s ywcot-s2" aria-hidden="true">✦</span>'
            + '</summary></details></div>';
        return mes;
    }

    // Unified Live Preview Stage — renders identically in BOTH normal 全套 mode AND 分开混搭 mode!
    function renderLiveStage() {
        const stage = find('mix-stage');
        const stageBar = find('suit-stage-bar');
        if (!stage) return;
        const mixBox = find('mix');
        const inMix = !!(mixBox && !mixBox.hidden);
        if (!inMix && !previewPair) {
            previewPair = focusFloor?.pair || selected('suit') || chapterByKey.get('coast');
        }
        if (!rootVisible) return;
        ensureMixPreviewStyle();

        let foldKey, sceneKey, chPair, displayTitle, displaySub, isMixPreview = false;
        if (inMix) {
            if (!mixDraft) initMixDraft();
            foldKey = mixDraft.fold;
            sceneKey = mixDraft.scene;
            chPair = chapterByKey.get(mixDraft.chapter) ?? chapterByKey.get('coast');
            displayTitle = (find('mix-name')?.value || '').trim() || '混搭预览';
            displaySub = '分开混搭';
        } else if (previewMix) {
            isMixPreview = true;
            foldKey = previewMix.fold;
            sceneKey = previewMix.scene;
            chPair = chapterByKey.get(previewMix.chapter) ?? chapterByKey.get('coast');
            displayTitle = previewMix.name;
            displaySub = '我的搭配';
        } else {
            const p = previewPair || chapterByKey.get('coast');
            foldKey = p.fold;
            sceneKey = p.scene;
            chPair = p;
            displayTitle = p.theme.name;
            displaySub = p.theme.shelf;
        }

        const liveIds = [chPair.theme.id, editionScenes.get(sceneKey)?.theme.id, editionFolds.get(foldKey)?.theme.id].filter(Boolean);
        const isFloorPinnedSame = randomEditionsEnabled() && valid(focusFloor) && (isMixPreview
            ? (!!focusFloor.message.extra?.yuwen_mix && focusFloor.message.extra.yuwen_mix.chapter === previewMix.chapter && focusFloor.message.extra.yuwen_mix.scene === previewMix.scene && focusFloor.message.extra.yuwen_mix.fold === previewMix.fold)
            : (!!focusFloor.message.extra?.yuwen_manual && !focusFloor.message.extra?.yuwen_mix && focusFloor.pair?.theme?.id === chPair.theme.id));
        const liveKey = JSON.stringify([liveIds,foldKey,sceneKey,inMix,isMixPreview,displayTitle,previewMix?.id,settings.sceneTitleFirstBig,settings.sceneTitleFirstColor,favoriteEditions.has(chPair.theme.id),isFloorPinnedSame,randomEditionsEnabled()]);
        if (!ywPrepare(liveOwner,stage,liveIds,liveIds.slice(1),'preview',renderLiveStage)) return;
        if (lastLive===liveKey && stage.firstElementChild) return;
        lastLive=liveKey;
        if (stageBar) {
            stageBar.hidden = inMix;
            if (!inMix) {
                const t = chPair.theme;
                const isFav = favoriteEditions.has(chPair.theme.id);
                stageBar.innerHTML = ''
                    + '<div class="yw-stage-meta">'
                    + '<span class="yw-dots"><i style="background:' + t.line + '"></i><i style="background:' + t.gold + '"></i></span>'
                    + '<strong>' + ywEscape(displayTitle) + '</strong>'
                    + '<span class="yw-tag">' + displaySub + '</span>'
                    + '</div>'
                    + '<div class="yw-stage-acts">'
                    + '<button type="button" class="yw-st-apply" data-st="apply" aria-pressed="' + isFloorPinnedSame + '">' + (isFloorPinnedSame ? '取消单楼固定' : '应用到当前') + '</button>'
                    + '<button type="button" data-st="modal" title="打开整楼可交互示例">整楼示例</button>'
                    + (isMixPreview
                        ? '<button type="button" data-st="edit">微调</button>'
                        : '<button type="button" data-st="fav" aria-pressed="' + isFav + '">' + (isFav ? '已藏' : '收藏') + '</button>')
                    + '</div>';
                stageBar.querySelector('[data-st="apply"]').onclick = () => isFloorPinnedSame ? replaceFloor(focusFloor, null) : (isMixPreview ? applyMixToCurrent(previewMix) : applySuiteToCurrent(chPair));
                stageBar.querySelector('[data-st="modal"]').onclick = () => isMixPreview ? openFullPreviewModal(chPair, previewMix) : openFullPreviewModal(chPair);
                const favOrEdit = stageBar.querySelector('[data-st="fav"],[data-st="edit"]');
                if (favOrEdit) favOrEdit.onclick = () => isMixPreview ? openMixStudio(previewMix, 'fold') : toggleFavorite(chPair);
            }
        }

        const foldPair = editionFolds.get(foldKey);
        const scenePair = editionScenes.get(sceneKey);
        const bpScene = (typeof bookPrints === 'object' && bookPrints && scenePair) ? bookPrints[scenePair.theme.id] : null;
        const uid = 'mx' + (++state.chapterSequence).toString(36) + '-';
        const bigCls = settings.sceneTitleFirstBig !== false ? ' yw-first-big' : '';
        const colCls = settings.sceneTitleFirstColor !== false ? ' yw-first-color' : '';

        const host = document.createElement('div');
        host.className = 'yw-pv-host yw-mix-live-host' + bigCls + colCls;

        // 1. Live THINKING fold preview (matches real ST 1:1!)
        if (foldKey && foldKey !== 'preset' && foldPair) {
            const fWrap = document.createElement('div');
            fWrap.className = 'yw-live-part yw-live-fold';
            fWrap.append(buildFoldDom(foldKey, uid + 'f-', 'THINKING', true));
            host.append(fWrap);
        } else {
            const p = document.createElement('div');
            p.className = 'yw-live-preset-chip';
            p.textContent = '思维链：沿用预设原样式';
            host.append(p);
        }

        // 2. Live 开幕场记 preview (ST-proof full-width block + clean zoom!)
        if (sceneKey && sceneKey !== 'preset' && scenePair) {
            const sWrap = document.createElement('div');
            sWrap.className = 'yw-live-part yw-live-scene';
            const mes = document.createElement('div');
            mes.className = 'mes';
            mes.innerHTML = '<div class="mes_text">' + buildPreviewSceneHtml(sceneKey, false) + '</div>';
            decorateSceneNode(mes, scenePair.theme, bpScene, uid + 's-');
            sWrap.append(mes);
            host.append(sWrap);
        } else {
            const p = document.createElement('div');
            p.className = 'yw-live-preset-chip';
            p.textContent = '开幕场记：沿用预设原样式';
            host.append(p);
        }

        // 3. Live 卷末画卷 preview
        const chTheme = chPair.theme;
        const cWrap = document.createElement('div');
        cWrap.className = 'yw-live-part yw-live-folio';
        cWrap.style.setProperty('--hue', chTheme.line);
        cWrap.style.setProperty('--gilt', chTheme.gold);
        const img = document.createElement('img');
        img.alt = chTheme.name;
        const setLiveArt = () => { img.src = svgImgUrl(chTheme.art || '', '0 0 400 100', chTheme.line, chTheme.gold, '<style>.yw-gift,.wildreward,.finale,.unsealed,.yw-passage,.yw-wake,.yw-roamer{display:none}</style>'); };
        setLiveArt();

        const tabsBar = document.createElement('div');
        tabsBar.className = 'yw-live-tabs';
        tabsBar.innerHTML = '<span>弹幕</span><span>推进</span><span>世界支线</span><span>摘要</span>';
        cWrap.append(img, tabsBar);
        host.append(cWrap);

        stage.replaceChildren(host);
    }

    function renderMixStudio() {
        const mixBox = find('mix');
        if (mixBox && !mixBox.hidden) {
            if (!mixDraft) initMixDraft();
            for (const field of ['fold', 'scene', 'chapter']) {
                const button = find(field);
                if (!button) continue;
                const pair = selected(field);
                const valEl = button.querySelector('em') || button;
                valEl.textContent = pair?.theme.name ?? '沿用预设';
                showPositions(field, pair);
            }
        }
        renderLiveStage();
    }

    function pickMixDraft(field, pair, savePosition = false) {
        if (!mixDraft) initMixDraft();
        if (savePosition && pair) {
            settings.editionPositions = { ...settings.editionPositions, [pair.theme.id]: pair.key };
        }
        if (field === 'chapter') {
            mixDraft.chapter = pair?.key || 'coast';
        } else if (field === 'fold') {
            mixDraft.fold = pair?.fold ?? 'preset';
            if (paired.checked) mixDraft.scene = pair?.scene ?? 'preset';
        } else if (field === 'scene') {
            mixDraft.scene = pair?.scene ?? 'preset';
            if (paired.checked) mixDraft.fold = pair?.fold ?? 'preset';
        }
        // ZERO outer chat updates! Only live preview + card highlight inside Mix Studio!
        renderMixStudio();
        draw();
    }

    function applySuiteToCurrent(pair) {
        if (!pair) return;
        const chosen = preferredEdition(pair);
        previewMix = null; previewPair = chosen;
        if (target === 'floor') {
            return replaceFloor(pinned, chosen);
        }
        if (randomEditionsEnabled()) {
            const targetFloor = valid(focusFloor) ? focusFloor : null;
            const msg = targetFloor ? targetFloor.message : latest();
            if (!msg) {
                return toastr.info('当前对话还没有 AI 回复楼层，可切「固定一套」提前预设');
            }
            if (state.is_send_press || ST_Script.streamingProcessor?.isFinished === false) {
                return toastr.info('生成结束后再换款');
            }
            track(chosen);
            rememberEdition(msg, chosen, true);
            for (const item of [msg, ...(Array.isArray(msg.swipe_info) ? msg.swipe_info : [])]) {
                if (!item) continue;
                if (item.extra) delete item.extra.yuwen_mix;
                (item.extra ??= {}).yuwen_manual = true;
            }
            state.editionCache.delete(msg);
            saveSettingsDebounced();
            repaintEdition(msg);
            void saveEdition(msg);
            refresh();
            const floorIdx = targetFloor ? targetFloor.i : ST_Script.chat.lastIndexOf(msg);
            toastr.success('已将「' + chosen.theme.name + '」应用到 #' + floorIdx + ' 楼');
            return;
        }
        // 固定一套模式：全局切换到这套并立刻刷新所有楼层！
        track(chosen);
        update(() => {
            settings.randomEditions = false;
            settings.linkChapterArt = true;
            settings.linkYuwenStyles = true;
            settings.chapterTheme = chosen.key;
            settings.sceneStyle = chosen.scene;
            settings.yuwenFoldStyle = chosen.fold;
        });
        toastr.success('全聊天已固定为「' + chosen.theme.name + '」');
    }

    function applyMixToCurrent(mix) {
        if (!mix) return;
        const mixPayload = {
            name: (mix.name || '').trim(),
            fold: mix.fold || 'preset',
            scene: mix.scene || 'preset',
            chapter: mix.chapter || 'coast',
        };
        if (target==='floor' && !valid(pinned)) return toastr.info('楼层已变化，请重新定位');
        if (randomEditionsEnabled() && !valid(target==='floor'?pinned:focusFloor)) return toastr.info('请先定位要应用搭配的楼层');
        if (randomEditionsEnabled() && valid(target==='floor'?pinned:focusFloor)) {
            if (state.is_send_press || ST_Script.streamingProcessor?.isFinished === false) {
                return toastr.info('生成结束后再应用搭配');
            }
            const f = target==='floor'?pinned:focusFloor;
            const message = f.message;
            const chPair = chapterByKey.get(mixPayload.chapter) ?? chapterByKey.get('coast');
            rememberEdition(message, chPair, true);
            for (const item of [message, ...(Array.isArray(message.swipe_info) ? message.swipe_info : [])]) {
                if (!item) continue;
                (item.extra ??= {}).yuwen_manual = true;
                item.extra.yuwen_mix = { ...mixPayload };
            }
            state.editionCache.delete(message);
            repaintEdition(message);
            const chat = document.getElementById('chat');
            if (chat) applyYuwenFoldStyle(f.row || chat);

            void saveEdition(message);
            refresh();
            toastr.success('已应用到 #' + f.i + ' 楼（其它楼层保持随机）');
            return;
        }
        previewMix = mix;
        previewPair = chapterByKey.get(mixPayload.chapter) || chapterByKey.get('coast');
        update(() => {
            settings.linkChapterArt = false;
            settings.randomEditions = false;
            settings.linkYuwenStyles = false;
            settings.yuwenFoldStyle = mixPayload.fold;
            settings.sceneStyle = mixPayload.scene;
            settings.chapterTheme = mixPayload.chapter;
        });
        toastr.success('全聊天已应用搭配' + (mixPayload.name ? '「' + mixPayload.name + '」' : ''));
    }

    function refresh() {
        if (rootVisible) sense();
        currentMessage = latest();
        const full = linked.checked = !!settings.linkChapterArt;
        const rolling = random.checked = !!(full && settings.randomEditions && settings.chapterIndex);
        random.disabled = !settings.enabled;
        if (find('mix').hidden) paired.checked = !!settings.linkYuwenStyles;
        enabled.checked = !!settings.chapterIndex;
        scenes.value = settings.sceneStyle;
        folds.value = settings.yuwenFoldStyle;
        chapters.value = settings.chapterTheme;

        find('mode-random').setAttribute('aria-pressed', String(rolling));
        find('mode-fixed').setAttribute('aria-pressed', String(!rolling));
        const mixBtn = find('mix-toggle');
        const mixBox = find('mix');
        const mixBot = find('mix-bottom');
        const mixOpen = !!(mixBox && !mixBox.hidden);
        if (mixBot) mixBot.hidden = !mixOpen;
        syncPoolVisibility(rolling, mixOpen);
        if (mixBtn && mixBox) {
            mixBtn.setAttribute('aria-expanded', String(mixOpen));
            mixBtn.textContent = mixOpen ? '收起混搭 ▴' : '分开混搭 ▾';
            mixBtn.dataset.active = String(mixOpen);
        }

        if (!previewPair && !settings.linkChapterArt) previewMix={name:'固定搭配',fold:settings.yuwenFoldStyle,scene:settings.sceneStyle,chapter:settings.chapterTheme};
        if (!previewPair) previewPair = focusFloor?.pair || selected('suit') || chapterByKey.get('coast');
        renderMixStudio();
        if (target === 'floor' && !valid(pinned)) setTarget('suit');
        syncScope();
        updateCollectionCounts();
        draw();
    }
    state.refreshEditionPicker = refresh;

    function healFloorFolios() {
        const chat = document.getElementById('chat');
        if (!chat || typeof paintChapter !== 'function') return;
        for (const row of chat.querySelectorAll('.mes[mesid]')) {
            const id = Number(row.getAttribute('mesid'));
            const message = ST_Script.chat?.[id];
            const body = row.querySelector('.mes_text');
            if (!body || !acceptsEdition(message)) continue;
            const curEd = body.querySelector('.yw-folio[data-edition]')?.dataset.edition;
            const wantEd = settings.enabled && settings.chapterIndex ? chapterTheme(message)?.id : null;
            if (curEd !== wantEd || !!wantEd) paintChapter(body);
        }
    }

    function update(change) {
        const beforeScene = settings.sceneStyle, beforeFold = settings.yuwenFoldStyle, beforeIndex = settings.chapterIndex;
        const beforeArt = chapterTheme(), beforeRandom = randomEditionsEnabled(), beforeLink = settings.linkChapterArt;
        change();
        const indexChanged = beforeIndex !== settings.chapterIndex;
        if(indexChanged)syncYuwenStreamFold(true);
        const modeChanged = !!beforeRandom !== !!randomEditionsEnabled() || beforeLink !== settings.linkChapterArt;
        const sceneChanged = modeChanged || indexChanged || beforeScene !== settings.sceneStyle;
        const foldChanged = modeChanged || indexChanged || beforeFold !== settings.yuwenFoldStyle;
        const artChanged = modeChanged || indexChanged || beforeArt !== chapterTheme();
        if (modeChanged || indexChanged) { state.pendingEdition=undefined; ywDropUpcoming(); }
        if (modeChanged || indexChanged) state.editionCache=new WeakMap();
        syncContentIndent();
        refresh();
        saveSettingsDebounced();
        const chat = document.getElementById('chat');
        if (chat) applyYuwenFoldStyle(chat);
        if (!settings.enabled) return;
        if (!artChanged && (sceneChanged || foldChanged)) {
            if (sceneChanged) redrawScenePrints();
            for (const body of document.querySelectorAll('#chat .mes_text')) paintChapter(body);
        }
        if (artChanged && (beforeIndex || settings.chapterIndex)) {
            redrawChapterIndexes(false,indexChanged);
            if (!indexChanged) requestAnimationFrame(() => { healFloorFolios(); sense(); });
        }
    }

    function choose(field, pair, savePosition = false) {
        if (['scene', 'fold', 'chapter'].includes(field) && mixDraft && !find('mix').hidden) {
            return pickMixDraft(field, pair, savePosition);
        }
        if (field === 'floor') return replaceFloor(pinned, pair);
        // Normal mode: clicking a card directly APPLIES it (and syncs the Live Preview Stage above)!
        if (pair) {
            previewMix = null;
            applySuiteToCurrent(pair);
        }
    }

    function applyCustomMix(mix) {
        applyMixToCurrent(mix);
    }

    function setRollingMode(isRandom) {
        mixDraft = null;
        previewMix = null;
        find('mix').hidden = true;
        const mixBot = find('mix-bottom');
        if (mixBot) mixBot.hidden = true;
        setTarget('suit');
        update(() => {
            settings.linkChapterArt = true;
            settings.randomEditions = isRandom;
            if (!isRandom) {
                const pair = preferredEdition(previewPair || selected('chapter') || chapterByKey.get('coast'));
                previewPair = pair;
                settings.chapterTheme = pair.key;
                settings.linkYuwenStyles = true;
                settings.sceneStyle = pair.scene;
                settings.yuwenFoldStyle = pair.fold;
            }
        });
    }

    find('mode-random').onclick = () => setRollingMode(true);
    find('mode-fixed').onclick = () => setRollingMode(false);

    function openMixStudio(seedMix = null, startSlot = 'fold') {
        const mixBox = find('mix');
        const mixBot = find('mix-bottom');
        initMixDraft(seedMix);
        paired.checked = seedMix ? !!(editionFolds.get(mixDraft.fold)?.scene === mixDraft.scene) : !!settings.linkYuwenStyles && !settings.linkChapterArt;
        if (find('mix-name')) find('mix-name').value = seedMix?.name || '';
        mixBox.hidden = false;
        if (mixBot) mixBot.hidden = false;
        if (group.value === 'mixes') group.value = '';
        setTarget(startSlot);
        refresh();
    }
    function closeMixStudio() {
        find('mix').hidden = true;
        const mixBot = find('mix-bottom');
        if (mixBot) mixBot.hidden = true;
        mixDraft = null;
        if (['scene', 'fold', 'chapter'].includes(target)) setTarget('suit');
        refresh();
    }

    // Clicking 分开混搭 smoothly opens Mix Studio in local draft mode (ZERO outer floor redraw/lag!)
    find('mix-toggle').onclick = () => {
        if (find('mix').hidden) openMixStudio(null, 'fold');
        else closeMixStudio();
    };
    find('mix-close').onclick = () => closeMixStudio();
    find('mix-reset').onclick = () => {
        if (!mixDraft) initMixDraft();
        const base = chapterByKey.get(mixDraft.chapter) ?? focusFloor?.pair ?? chapterByKey.get('coast');
        mixDraft.fold = base.fold;
        mixDraft.scene = base.scene;
        mixDraft.chapter = base.key;
        renderMixStudio();
        draw();









        toastr.info('预览已恢复为整套「' + base.theme.name + '」');
    };
    for (const rstBtn of root.querySelectorAll('[data-slot-rst]')) {
        rstBtn.onclick = e => {
            e.stopPropagation();
            if (!mixDraft) initMixDraft();
            const f = rstBtn.dataset.slotRst;
            if (f === 'fold') mixDraft.fold = 'preset';
            else if (f === 'scene') mixDraft.scene = 'preset';
            else if (f === 'chapter') mixDraft.chapter = focusFloor?.pair?.key || settings.chapterTheme || 'coast';
            renderMixStudio();
            draw();
        };
    }
    find('mix-apply').onclick = () => {
        if (!mixDraft) initMixDraft();
        const name = (find('mix-name').value || '').trim();
        applyMixToCurrent({ ...mixDraft, name });
    };
    find('mix-save').onclick = () => {
        if (!mixDraft) initMixDraft();
        const nameInput = find('mix-name');
        const flName = editionFolds.get(mixDraft.fold)?.theme.name || '预设';
        const scName = editionScenes.get(mixDraft.scene)?.theme.name || '预设';
        const chName = chapterByKey.get(mixDraft.chapter)?.theme.name || '默认';
        const name = (nameInput.value || '').trim() || (scName + ' × ' + chName);
        const item = {
            id: 'mix-' + Date.now(),
            name,
            fold: mixDraft.fold,
            scene: mixDraft.scene,
            chapter: mixDraft.chapter,
            createdAt: Date.now(),
        };
        const prevMixes = Array.isArray(settings.customMixes) ? settings.customMixes : [];
        settings.customMixes = [item, ...prevMixes.filter(x => x.name !== name)];
        nameInput.value = '';
        saveSettingsDebounced();
        updateCollectionCounts();
        toastr.success('已保存到「我的搭配」：' + name + '（' + flName + ' · ' + scName + ' · ' + chName + '）');
        if (group.value === 'mixes') draw();
    };

    linked.onchange = () => setRollingMode(settings.randomEditions);
    paired.onchange = () => {


        if (mixDraft && !find('mix').hidden) {
            if (paired.checked) {
                const sp = editionScenes.get(mixDraft.scene);
                const fp = editionFolds.get(mixDraft.fold);
                if (target === 'fold' && fp) mixDraft.scene = fp.scene;
                else if (sp) mixDraft.fold = sp.fold;
                renderMixStudio();
                draw();
            }
            return;
        }
        update(() => {
            settings.linkYuwenStyles = paired.checked;
            if (!paired.checked) settings.linkChapterArt = settings.randomEditions = false;
            else pairYuwenStyles(settings.sceneStyle === 'preset');
        });
    };
    enabled.onchange = () => update(() => { settings.chapterIndex = enabled.checked; });

    const defOpenCb = find('default-open');
    const firstBigCb = find('first-big');
    const firstColorCb = find('first-color');
    if (defOpenCb) {
        defOpenCb.checked = settings.chapterDefaultOpen !== false;
        defOpenCb.onchange = () => {
            settings.chapterDefaultOpen = defOpenCb.checked;
            saveSettingsDebounced();
            for (const body of document.querySelectorAll('#chat .mes_text')) paintChapter(body);
        };
    }
    if (firstBigCb) {
        firstBigCb.checked = settings.sceneTitleFirstBig !== false;
        firstBigCb.onchange = () => {
            settings.sceneTitleFirstBig = firstBigCb.checked;
            syncContentIndent();
            saveSettingsDebounced();
            renderLiveStage();
            if (target === 'scene') draw();
        };
    }
    if (firstColorCb) {
        firstColorCb.checked = settings.sceneTitleFirstColor !== false;
        firstColorCb.onchange = () => {
            settings.sceneTitleFirstColor = firstColorCb.checked;
            syncContentIndent();
            saveSettingsDebounced();
            renderLiveStage();
            if (target === 'scene') draw();
        };
    }
    random.onchange = () => setRollingMode(random.checked);

    for (const [field, node] of Object.entries(choices)) {
        if (field === 'suit') continue;
        node.onchange = () => {
            const map = field === 'scene' ? editionScenes : field === 'fold' ? editionFolds : chapterByKey;
            const pair = map.get(node.value);
            if (!pair && settings.linkChapterArt) settings.linkChapterArt = false;
            choose(settings.linkChapterArt ? 'suit' : field, pair);
        };
    }

    function toggleFavorite(pair) {
        if (!favoriteEditions.delete(pair.theme.id)) favoriteEditions.add(pair.theme.id);
        settings.editionFavorites = Array.from(favoriteEditions);
        sight(); syncScope(); updateCollectionCounts(); saveSettingsDebounced();
        draw();
        renderLiveStage();
    }
    function toggleExclude(pair) {
        if (!excludedEditions.has(pair.theme.id) && excludedEditions.size >= chapterChoices.length-1) return toastr.info('请至少保留一套可抽取画境');
        if (!excludedEditions.delete(pair.theme.id)) excludedEditions.add(pair.theme.id);
        settings.editionExcluded = Array.from(excludedEditions);
        syncScope(); updateCollectionCounts(); saveSettingsDebounced();
        draw();
    }

    function ywEscape(value) {
        return String(value ?? '').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
    }
    const thumbUrls = new Map();
    function svgImgUrl(inner, viewBox, line, gold, extraStyle = '') {
        const cached=thumbUrls.get(inner);
        if (cached && cached.line===line && cached.gold===gold && cached.viewBox===viewBox && cached.extraStyle===extraStyle)
            return ywTouch(thumbUrls,inner,cached).url;
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="' + viewBox + '" fill="none" stroke="currentColor" stroke-width=".85" stroke-linecap="round" stroke-linejoin="round" style="color:' + line + ';--line:' + line + ';--gold:' + gold + '">' + extraStyle + inner + '</svg>';
        const url='data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        ywTouch(thumbUrls,inner,{url,line,gold,viewBox,extraStyle});
        if (thumbUrls.size>16) thumbUrls.delete(thumbUrls.keys().next().value);
        return url;
    }

    function buildPreviewSceneHtml(sceneChoice, compact = false) {

        const title = '雨夜旧书店';
        const verse = compact ? '「檐雨滴破灯晕」' : '「檐雨滴破灯晕，旧页翻开未寄的信」';
        const parts = ['十月廿三', '深夜', '街角旧书店', '细雨'];
        if (!sceneChoice || sceneChoice === 'preset') {
            return '<div style="text-align:center;margin:8px 0"><b>' + title + '</b><div style="opacity:.7;font-size:12px">' + verse + '</div><div style="opacity:.55;font-size:11px">' + parts.join(' · ') + '</div></div>';
        }
        if (sceneChoice.startsWith('folio-')) return composeOpening(sceneChoice, title, verse, parts);
        const samplePreset = '<br><center><h3>' + title + '</h3></center>'
            + '<div style="display: flex; align-items: center; margin: 25px 0 15px 0; opacity: 0.4;"><div style="flex:1"></div><span style="margin:0 6px">✦</span><div style="flex:1"></div></div>'
            + '<div style="text-align:center">' + verse + '</div>'
            + '<div style="text-align:center">' + parts.join(' · ') + '</div>';
        const savedEnabled = settings.enabled, savedIndex = settings.chapterIndex, savedScene = settings.sceneStyle, savedRand = settings.randomEditions, savedLink = settings.linkChapterArt;
        try {
            settings.enabled = true; settings.chapterIndex = true; settings.randomEditions = false; settings.linkChapterArt = false; settings.sceneStyle = sceneChoice;
            return formatScenePrint(samplePreset, { messageId: -1, isUser: false, isSystem: false, isReasoning: false });
        } finally {
            settings.enabled = savedEnabled; settings.chapterIndex = savedIndex; settings.sceneStyle = savedScene; settings.randomEditions = savedRand; settings.linkChapterArt = savedLink;
        }
    }

    // Full-Floor Live Interactive Preview Modal (supports both single edition AND custom mix!)
    function openFullPreviewModal(initialPair, customMixObj = null) {
        let curList = customMixObj ? [initialPair] : matches();
        if (!customMixObj && (group.value==='mixes' || !curList.some(p => p.key === initialPair.key))) curList = chapterChoices;
        let curIdx = Math.max(0, curList.findIndex(p => p.key === initialPair.key));

        state.ywCloseModal?.();
        document.getElementById('yw-full-preview-overlay')?.remove();
        const overlay = document.createElement('div');
        overlay.id = 'yw-full-preview-overlay';
        overlay.className = 'yw-modal-mask';

        const dlg = document.createElement('div');
        dlg.className = 'yw-modal-card';
        dlg.setAttribute('role', 'dialog');
        dlg.setAttribute('aria-modal', 'true');
        overlay.append(dlg);
        document.body.append(overlay);

        let frame, previewLife, pendingDraw, drawnKey;
        const close = state.ywCloseModal = () => {
            document.removeEventListener('keydown',onKey);
            if (frame) frame.onload = null;
            previewLife?.abort();
            pendingDraw = null;
            ywRelease(dlg);
            overlay.remove();
            if (state.ywCloseModal===close) state.ywCloseModal=undefined;
        };
        const onKey = e => {
            if (e.key === 'Escape') close();
            else if (!customMixObj && e.key === 'ArrowLeft') { curIdx = (curIdx - 1 + curList.length) % curList.length; renderModal(); }
            else if (!customMixObj && e.key === 'ArrowRight') { curIdx = (curIdx + 1) % curList.length; renderModal(); }
        };
        document.addEventListener('keydown', onKey);
        overlay.onclick = e => { if (e.target === overlay) close(); };

        const hostCs = getComputedStyle(document.body);
        const bgCol = hostCs.backgroundColor && hostCs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? hostCs.backgroundColor : '#181c23';
        const fgCol = hostCs.color || '#ece5d8';

        function renderModal() {
            const pair = curList[curIdx];
            const theme = customMixObj ? (chapterByKey.get(customMixObj.chapter)?.theme || pair.theme) : pair.theme;
            const sceneChoice = customMixObj ? customMixObj.scene : pair.scene;
            const foldKey = customMixObj ? customMixObj.fold : pair.fold;
            const scenePair = editionScenes.get(sceneChoice);
            const foldPair = editionFolds.get(foldKey);
            if (!ywPrepare(dlg,dlg,[theme.id,scenePair?.theme.id,foldPair?.theme.id],[],'modal',renderModal)) {
                if (!dlg.firstElementChild) {
                    const exit=document.createElement('button');
                    exit.textContent='正在载入画境 · 关闭'; exit.type='button'; exit.onclick=close;
                    dlg.append(exit);
                }
                return;
            }
            const isFav = favoriteEditions.has(pair.theme.id);
            const isExcl = excludedEditions.has(theme.id);
            const bpFold = (typeof bookPrints === 'object' && bookPrints && foldPair) ? bookPrints[foldPair.theme.id] : null;
            const uid = 'pv' + (++state.chapterSequence) + '-';
            const sceneHtml = buildPreviewSceneHtml(sceneChoice);
            const isArchiveEd = /^(press|range|frame|lyric|tide|atlas|bamboo|vinyl|post|seal|prologue|moonL?|folio|ink|star|leaf|gloss|glossOpen|plate|note|film|voyage|papillon|dusk|lattice|goban|briar|pearl|ballet|flora|radio|rail|darkroom|couture|metro|streamlet|lantern|heron|kintsugi|tarot|cathedral|alchemy|citadel(?:SideC)?|sandglass|eclipse|shoal|chime|proof)[RC]?$/.test(foldKey || '');

            const foldSymHtml = bpFold?.symbol ? '<span class="yw-mini-symbol" aria-hidden="true">' + bpFold.symbol.replaceAll('UID', uid + 'sym-') + '</span>' : '';
            const stopsStyle = theme.stops.map((h, i) => '--y' + i + ':' + h + 'px').join(';');
            const bigCls = settings.sceneTitleFirstBig !== false ? ' yw-first-big' : '';
            const colCls = settings.sceneTitleFirstColor !== false ? ' yw-first-color' : '';
            const indentCls = settings.indentContent ? ' yw-indent-active' : '';
            const key = JSON.stringify([theme.id, foldKey, sceneChoice, bigCls, colCls, indentCls]);
            const pageCss = ywCssForEditions([theme.id, foldPair?.theme.id, scenePair?.theme.id]);
            const previewHtml = ''
                + '<div id="chat" class="' + (bigCls + colCls + indentCls).trim() + '">'
                + '<div class="mes" mesid="0"' + (foldKey && foldKey !== 'preset' ? ' data-yw-fold="' + foldKey + '"' : '') + (isArchiveEd ? ' data-yw-edition' : '') + '><div class="mes_text">'
                + '<details class="ywcot"><summary' + (bpFold?.symbol ? ' class="yw-has-symbol"' : '') + '>' + foldSymHtml + '<span class="ywcot-s" aria-hidden="true">✦</span><span class="kimi-ywcot-title-layout"><span class="kimi-ywcot-heading"><span class="ywcot-t">THINKING</span></span><span class="kimi-ywcot-time"><span>First Text 2.8s</span><span>Tokens 1,240t</span></span></span><span class="ywcot-s ywcot-s2" aria-hidden="true">✦</span></summary>'
                + '<div class="pv-cot-body">先勾勒雨夜旧书店的昏黄灯光与木柜气味，再让两人隔着半扇木门重逢，最后在卷末留出弹幕与推进选项。</div></details>'
                + sceneHtml
                + '<p><span class="yw-indent" aria-hidden="true"></span>铜铃在门楣轻轻一颤，潮湿的夜风顺着门缝溜进书店，拂过案头那盏将熄未熄的琥珀台灯。雨滴沿着旧木窗棂缓缓滑落，把街对面暖橙色的路灯晕染成一片朦胧水光。</p>'
                + '<p><span class="yw-indent" aria-hidden="true"></span>柜台后的人抬起眼，指尖还停在泛黄书页的折角处。半晌，他把那封夹在扉页里的信推过桌面，轻声笑道：“雨下得这么急，你倒还是和从前一样，总赶在打烊前最后一刻推门。”</p>'
                + '<div class="yw-folio" data-edition="' + theme.id + '" data-active="0" style="' + stopsStyle + '">'
                + '<svg viewBox="0 0 400 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round">' + ywPaletteLift(theme.id, theme.art || '').replaceAll('UID', uid) + '</svg>'
                + '<button type="button" data-slot="0" aria-expanded="true" style="grid-column:1"><span>弹幕<sup>3</sup></span><i>Voices</i></button>'
                + '<button type="button" data-slot="1" aria-expanded="false" style="grid-column:2"><span>推进</span><i>Next</i></button>'
                + '<button type="button" data-slot="2" aria-expanded="false" style="grid-column:3"><span>世界支线</span><i>Events</i></button>'
                + '<button type="button" data-slot="3" aria-expanded="false" style="grid-column:4"><span>摘要</span><i>Summary</i></button>'
                + '</div>'
                + '<div class="pv-panel" data-pv-slot="0"><div class="pv-dmk">'
                + '<span class="pv-dmk-line"><span class="pv-dmk-u">阿七</span><span class="pv-dmk-s">✦</span><span>雨夜旧书店氛围拉满了，好喜欢这句台词！</span></span>'
                + '<span class="pv-dmk-line"><span class="pv-dmk-u">深夜路过小猫</span><span class="pv-dmk-s">✦</span><span>夹在扉页里的未寄信件，里面到底写了什么呀？</span></span>'
                + '<span class="pv-dmk-line"><span class="pv-dmk-u">看戏群众</span><span class="pv-dmk-s">✦</span><span>点上面四个页签，能直接看画卷动态联动～</span></span>'
                + '</div></div>'
                + '<div class="pv-panel" data-pv-slot="1" hidden><div class="pv-adv">'
                + '<span class="pv-adv-t">继续推进</span><span>伸手拆开那封微微发皱的旧信封，看看落款日期。</span>'
                + '<span class="pv-adv-t">搞事推进</span><span>把湿漉漉的雨伞靠在柜台边，逼近一步追问他等了多久。</span>'
                + '<span class="pv-adv-t">场景推进</span><span>绕过书架走进后院廊下，听雨声渐密。</span>'
                + '</div></div>'
                + '<div class="pv-panel" data-pv-slot="2" hidden><div><b>世界支线 · 钟楼停摆</b>：城西老钟楼今夜零点未曾鸣响，街巷传言书店里藏着最后一枚发条钥匙。</div></div>'
                + '<div class="pv-panel" data-pv-slot="3" hidden><div><b>本回摘要</b>：细雨深夜重返街角旧书店，重逢旧友并收到一封尘封在扉页中的旧信。</div></div>'
                + '<div class="yw-stage" data-edition="' + theme.id + '">'
                + '<button type="button" class="yw-ticket" aria-expanded="false"><svg viewBox="0 0 160 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">' + (theme.pendant || '').replaceAll('UID', uid + 'p-') + '</svg><span>小剧场</span></button>'
                + '<div class="yw-program" hidden><button type="button" data-p="0" aria-pressed="true">随机番外</button><button type="button" data-p="1" aria-pressed="false">固定番外</button><button type="button" data-p="2" aria-pressed="false">HTML番外</button></div>'
                + '<div class="pv-play-body" hidden><b>【示例随机番外 · 雨后晴窗】</b><br>次日清晨雨过天青，书店窗台晒着一整排微卷的旧书，信纸折角处还留着昨夜未干的墨香。</div>'
                + '</div>'
                + '</div></div></div>';

            const headTitle = customMixObj ? customMixObj.name : theme.name;
            const headSub = customMixObj ? '自定义搭配' : theme.shelf;
            const chrome = document.createElement('template');
            chrome.innerHTML = ''
                + '<div class="yw-modal-head">'
                + '  <div class="yw-modal-meta">'
                + '    <span class="yw-dots"><i style="background:' + theme.line + '"></i><i style="background:' + theme.gold + '"></i></span>'
                + '    <strong>' + ywEscape(headTitle) + '</strong>'
                + '    <span class="yw-tag">' + headSub + '</span>'
                + (customMixObj ? '' : '<small>' + (curIdx + 1) + '/' + curList.length + '</small>')
                + '  </div>'
                + '  <div class="yw-modal-nav">'
                + (customMixObj ? '' : '<button type="button" data-m="prev">上一套</button><button type="button" data-m="next">下一套</button>')
                + '    <button type="button" data-m="close">关闭</button>'
                + '  </div>'
                + '</div>'
                + '<div class="yw-modal-foot">'
                + (customMixObj
                    ? '<button type="button" class="yw-m-primary" data-m="apply-mix">立即启用这套搭配</button>'
                    : '<button type="button" class="yw-m-primary" data-m="apply">' + (target === 'floor' ? '换到 #' + pinned?.i + ' 楼' : randomEditionsEnabled() ? (valid(focusFloor) ? '换到 #' + focusFloor.i + ' 楼' : currentMessage ? '换到最新楼' : '全局固定用这套') : '全局固定用这套') + '</button>'
                      + '<button type="button" data-m="fixed" title="关闭每楼随机，所有楼层固定用这套"' + (!randomEditionsEnabled() && target === 'suit' ? ' hidden' : '') + '>全局固定用这套</button>'
                      + '<button type="button" data-m="fav" aria-pressed="' + isFav + '">' + (isFav ? '已收藏' : '收藏') + '</button>'
                      + '<button type="button" data-m="excl" aria-pressed="' + isExcl + '">' + (isExcl ? '已排除' : '排除') + '</button>')
                + '</div>';

            const [head, foot] = chrome.content.children;
            if (frame) {
                dlg.querySelector('.yw-modal-head').replaceWith(head);
                dlg.querySelector('.yw-modal-foot').replaceWith(foot);
            } else {
                frame = document.createElement('iframe');
                frame.className = 'yw-modal-frame';
                frame.title = '整套画境实景示例';
                frame.setAttribute('sandbox','allow-same-origin');
                frame.onload = () => {
                    if (frame.contentDocument?.getElementById('yw-preview-edition')) pendingDraw?.();
                };
                // Keep the immutable sandbox and its parsed base sheets for the
                // lifetime of this dialog. No scripts are enabled in the frame.
                frame.srcdoc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
                    + '<style>*{box-sizing:border-box}:root{--SmartThemeBodyColor:' + fgCol + ';--SmartThemeBorderColor:color-mix(in srgb,' + fgCol + ' 16%,transparent)}'
                    + 'html,body{margin:0;padding:10px 14px 16px;background:' + bgCol + ';color:' + fgCol + ';font:13.5px/1.7 system-ui,"PingFang SC","Microsoft YaHei",sans-serif;overflow-x:hidden}'
                    + state.KIMI_SETTINGS_CSS + '</style><style id="yw-preview-edition"></style><style>' + state.YUWEN_FOLD_STYLE
                    + '#chat .mes{margin:0;padding:0;border:0;background:transparent}'
                    + '#chat .mes_text p{margin:.5em 0}'
                    + '.pv-cot-body{padding:7px 9px;font-size:12px;opacity:.78;line-height:1.55}'
                    + '.pv-panel{margin:7px 0 4px;padding:8px 10px;border-radius:9px;border:1px solid color-mix(in srgb,var(--pv-line) 26%,transparent);background:color-mix(in srgb,var(--pv-line) 6%,transparent);font-size:12.5px;line-height:1.6}'
                    + '.pv-panel[hidden]{display:none}'
                    + '.pv-dmk{display:grid;grid-template-columns:max-content auto 1fr;gap:3px 8px;align-items:baseline}'
                    + '.pv-dmk-u{text-align:right;color:var(--pv-gold);font-size:11.5px;white-space:nowrap}'
                    + '.pv-dmk-s{color:var(--pv-line);opacity:.7;font-size:10.5px}'
                    + '.pv-dmk-line{display:contents}' + ywCompactDanmaku
                    + '.pv-adv{display:grid;grid-template-columns:max-content 1fr;gap:5px 9px;align-items:baseline}'
                    + '.pv-adv-t{color:var(--pv-gold);font-size:11.5px;padding-right:8px;border-right:1px dashed color-mix(in srgb,var(--pv-line) 45%,transparent);white-space:nowrap}'
                    + '.pv-play-body{margin-top:6px;padding:7px 9px;border-radius:8px;border:1px solid color-mix(in srgb,var(--pv-line) 24%,transparent);background:color-mix(in srgb,var(--pv-line) 5%,transparent);font-size:12px;line-height:1.6}'
                    + '</style></head><body></body></html>';
                dlg.replaceChildren(head,frame,foot);
            }
            pendingDraw = () => {
                const doc = frame.contentDocument;
                const sheet = doc?.getElementById('yw-preview-edition');
                if (!sheet || !doc.body || !frame.isConnected || drawnKey===key) return;
                previewLife?.abort();
                previewLife = new AbortController();
                const signal = previewLife.signal;
                doc.documentElement.style.setProperty('--pv-line',theme.line);
                doc.documentElement.style.setProperty('--pv-gold',theme.gold);
                doc.documentElement.style.setProperty('--SmartThemeQuoteColor',theme.gold);
                sheet.textContent = pageCss;
                doc.body.innerHTML = previewHtml;
                const bar = doc.querySelector('.yw-folio');
                const art = bar.querySelector('svg');
                const stage = doc.querySelector('.yw-stage');
                const body = doc.querySelector('.mes_text');
                const samples = new Map([0,1,2,3].map((slot)=>[slot,[{className:'yw-clues-'+[3,2,2,1][slot]}]]));
                const trail = mountReadingTrail({bar,theme,selected:0},samples);
                const track = bar.querySelector('.yw-track');
                track.innerHTML = ywTrailMarkup(theme).replaceAll('UID',uid+'t-');
                for (let i=0;i<3;i++) trail.update(i);
                bindBookPaint(body,theme,stage,signal,uid,scenePair?.theme,foldPair?.theme);
                function reflect(slot) {
                    bar.dataset.active = String(slot);
                    trail.visit(slot);
                    ywSyncBrook(theme,bar,art);
                    art.querySelectorAll('.spot').forEach(el=>el.classList.toggle('on',slot>=0 && el.classList.contains('s'+slot)));
                }
                reflect(0);
                const buttons = bar.querySelectorAll('button[data-slot]');
                const panels = doc.querySelectorAll('[data-pv-slot]');
                for (const button of buttons) button.addEventListener('click',()=>{
                    const n = Number(button.dataset.slot);
                    const next = Number(bar.dataset.active)===n ? -1 : n;
                    glideChapterSwitch(bar,()=>reflect(next));
                    for (const btn of buttons) btn.setAttribute('aria-expanded',String(Number(btn.dataset.slot)===next));
                    for (const panel of panels) panel.hidden = Number(panel.dataset.pvSlot)!==next;
                },{signal});
                const tk=doc.querySelector(".yw-ticket"),prog=doc.querySelector(".yw-program"),pb=doc.querySelector(".pv-play-body");
                const pTxts=["<b>【示例随机番外 · 雨后晴窗】</b><br>次日清晨雨过天青，书店窗台晒着一整排微卷的旧书，信纸折角处还留着昨夜未干的墨香。","<b>【示例固定番外 · 旧柜账簿】</b><br>账本最后一页夹着一张泛黄车票，背面写着一行极淡的铅笔小字。","当前没有获取到哦~打开预设对应模块看看~！"];
                tk.onclick=()=>{const on=prog.hidden;prog.hidden=!on;pb.hidden=!on;tk.setAttribute("aria-expanded",String(on));tk.querySelector("svg").classList.toggle("on",on);};
                prog.querySelectorAll("button").forEach(b=>b.onclick=()=>{prog.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));pb.innerHTML=pTxts[Number(b.dataset.p)];});
                doc.addEventListener('keydown',onKey,{signal});
                if (drawnKey) doc.documentElement.scrollTop = 0;
                drawnKey = key;
            };
            if (frame.contentDocument?.readyState === 'complete') pendingDraw();

            dlg.querySelector('[data-m="close"]').onclick = close;
            if (!customMixObj) {
                dlg.querySelector('[data-m="prev"]').onclick = () => { curIdx = (curIdx - 1 + curList.length) % curList.length; renderModal(); };
                dlg.querySelector('[data-m="next"]').onclick = () => { curIdx = (curIdx + 1) % curList.length; renderModal(); };
                dlg.querySelector('[data-m="apply"]').onclick = () => {
                    applySuiteToCurrent(pair);
                    close();
                };
                const fBtn = dlg.querySelector('[data-m="fixed"]');
                if (fBtn) fBtn.onclick = () => { previewPair = preferredEdition(pair); setRollingMode(false); close(); };
                dlg.querySelector('[data-m="fav"]').onclick = () => { toggleFavorite(pair); renderModal(); };
                dlg.querySelector('[data-m="excl"]').onclick = () => { toggleExclude(pair); renderModal(); };
            } else {
                dlg.querySelector('[data-m="apply-mix"]').onclick = () => { applyCustomMix(customMixObj); close(); };
            }
        }
        renderModal();
    }

    function matches() {
        const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        if (group.value === 'mixes') {
            return (Array.isArray(settings.customMixes) ? settings.customMixes : []).filter(m => {
                const text = String(m.name || '').toLowerCase();
                return words.every(w => text.includes(w));
            });
        }
        const pool = editionPool(group.value).filter(Boolean);
        return pool.filter(({ theme }) => {
            const text = String([theme.name,theme.id,theme.shelf].join(' ')).toLowerCase();
            return words.every(word => text.includes(word));
        });
    }

    function microIcon(icon, title, pressed, cls, onClick) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'yw-micro ' + cls;
        b.textContent = icon;
        b.title = title;
        b.setAttribute('aria-label', title);
        b.setAttribute('aria-pressed', String(!!pressed));
        b.onclick = e => { e.stopPropagation(); onClick(); };
        return b;
    }

    // Build REAL visual preview inside gallery card matching active pickMode (思维链 / 开幕场记 / 卷末画卷)!
    function buildTilePreviewContent(pair, mode) {
        const t = pair.theme;
        const bp = (typeof bookPrints === 'object' && bookPrints) ? bookPrints[t.id] : null;
        if (mode === 'fold') {
            if (!rootVisible) return;
        ensureMixPreviewStyle();
            const wrap = document.createElement('div');
            wrap.className = 'yw-pv-mini-box yw-pv-mini-fold-box';
            const host = document.createElement('div');
            host.className = 'yw-pv-host yw-pv-mini-fold-scale';
            host.append(buildFoldDom(pair.fold, 'cf-' + t.id + '-', 'THINKING', false));
            wrap.append(host);
            return wrap;
        }
        if (mode === 'scene') {
            if (!rootVisible) return;
        ensureMixPreviewStyle();
            const wrap = document.createElement('div');
            wrap.className = 'yw-pv-mini-box yw-pv-mini-scene-box';
            const bigCls = settings.sceneTitleFirstBig !== false ? ' yw-first-big' : '';
            const colCls = settings.sceneTitleFirstColor !== false ? ' yw-first-color' : '';
            const host = document.createElement('div');
            host.className = 'yw-pv-host yw-pv-mini-scene-scale' + bigCls + colCls;
            const mes = document.createElement('div');
            mes.className = 'mes';
            mes.innerHTML = '<div class="mes_text">' + buildPreviewSceneHtml(pair.scene, true) + '</div>';
            decorateSceneNode(mes, pair.theme, bp, 'cs-' + t.id + '-');
            host.append(mes);
            wrap.append(host);
            return wrap;
        }
        const image = document.createElement('img');
        image.alt = '';
        const setTileArt = () => { image.src = svgImgUrl(t.art || '', '0 0 400 100', t.line, t.gold, '<style>.yw-gift,.wildreward,.finale,.unsealed,.yw-passage,.yw-wake,.yw-roamer{display:none}</style>'); };
        setTileArt();

        return image;
    }

    function draw() {
        if (!rootVisible) { drawDirty = true; return; }
        drawDirty = false;
        const results = matches();
        const isMixTab = group.value === 'mixes';
        const catPillsRow = root.querySelector('.yw-cat-pills');
        if (catPillsRow) catPillsRow.hidden = isMixTab;
        const pages = Math.ceil(results.length / pageSize);
        page = Math.max(0, Math.min(pages - 1, page));
        find('back').disabled = !page;
        const firstBtn = find('first'); if (firstBtn) firstBtn.disabled = !page;
        find('forward').disabled = page + 1 >= pages;
        const lastBtn = find('last'); if (lastBtn) lastBtn.disabled = page + 1 >= pages;
        for (const b of root.querySelectorAll('[data-collection]')) b.setAttribute('aria-pressed', String(group.value === b.dataset.collection));
        for (const b of root.querySelectorAll('[data-cat-pill]')) b.setAttribute('aria-pressed', String(group.value === b.dataset.catPill));
        totalPages = pages;
        jump.disabled = !pages; jump.value = pages ? String(page + 1) : '';
        find('total').textContent = '/ ' + pages;
        find('clear').hidden = !search.value;

        const area = find('items');
        const rows=results.slice(page*pageSize,(page+1)*pageSize);
        const wanted=rows.map(p=>isMixTab?(chapterByKey.get(p.chapter)||chapterByKey.get('coast')).theme.id:p.theme.id);
        const previewStyles = (target==='fold'||target==='scene') && !isMixTab ? wanted : [];
        if (!ywPrepare(pageOwner,area,wanted,previewStyles,'preview',draw)) return;
        const key=JSON.stringify([target,group.value,search.value,page,pageSize,results.length,wanted,previewMix?.id,
            previewPair?.key,selected(target)?.key,settings.sceneTitleFirstBig,settings.sceneTitleFirstColor,
            isMixTab?rows:null, wanted.map(id=>[favoriteEditions.has(id),excludedEditions.has(id)]),settings.chapterTheme,settings.sceneStyle,settings.yuwenFoldStyle,settings.linkChapterArt]);
        if (lastPage===key && area.firstElementChild) return;
        lastPage=key;
        area.replaceChildren();

        if (!results.length) {
            const qNow = search.value.trim();
            const emptyMsg = qNow ? '当前范围没有匹配「' + qNow + '」的画境'
                : isMixTab ? '还没有保存过自定义搭配'
                : group.value === 'favorites' ? '还没有收藏画境'
                : group.value === 'excluded' ? '暂无排除画境'
                : '没有匹配的画境';
            find('count').textContent = emptyMsg;
            if (isMixTab) {
                const box = document.createElement('div');
                box.className = 'yw-empty-mix';
                box.innerHTML = '<span>点「分开混搭」自由挑选场记、思维链与画卷，起个名字即可保存成你的专属套装</span>';
                const goBtn = document.createElement('button');
                goBtn.type = 'button';
                goBtn.textContent = '去分开混搭';
                goBtn.onclick = () => openMixStudio(null, 'fold');
                box.append(goBtn);
                area.append(box);
            }
            return;
        }
        find('count').textContent = results.length + (isMixTab ? ' 套搭配' : ' 套');

        if (isMixTab) {
            for (const mix of results.slice(page * pageSize, (page + 1) * pageSize)) {
                const chPair = chapterByKey.get(mix.chapter) || chapterByKey.get('coast');
                const scPair = editionScenes.get(mix.scene);
                const flPair = editionFolds.get(mix.fold);
                const t = chPair.theme;
                const isActive = previewMix?.id === mix.id || (!previewMix && !settings.linkChapterArt && !settings.randomEditions
                    && settings.sceneStyle === mix.scene && settings.yuwenFoldStyle === mix.fold && settings.chapterTheme === mix.chapter);
                const tile = document.createElement('div');
                tile.className = 'yw-tile yw-mix-tile';
                if (isActive) tile.dataset.selected = 'true';

                const applyThisMix = () => { previewMix = mix; applyCustomMix(mix); };
                const previewThisMix = () => { previewMix = mix; renderLiveStage(); draw(); };
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'yw-tile-main';
                button.append(buildTilePreviewContent(chPair, 'chapter'));
                button.onclick = applyThisMix;

                const corner = document.createElement('div');
                corner.className = 'yw-corner-acts';
                const pvMixBtn = document.createElement('button');
                pvMixBtn.type = 'button';
                pvMixBtn.className = 'yw-micro yw-m-pv';
                pvMixBtn.textContent = '预览';
                pvMixBtn.title = '在上方预览这套搭配：' + mix.name;
                pvMixBtn.onclick = e => { e.stopPropagation(); previewThisMix(); };
                corner.append(
                    pvMixBtn,
                    microIcon('✎', '载入混搭工坊微调', false, 'yw-m-edit', () => openMixStudio(mix, 'fold')),
                    microIcon('×', '删除搭配：' + mix.name, false, 'yw-m-excl', () => {
                        if (previewMix?.id === mix.id) previewMix = null;
                        settings.customMixes = settings.customMixes.filter(x => x.id !== mix.id);
                        saveSettingsDebounced();
                        updateCollectionCounts();
                        renderLiveStage();
                        draw();
                    })
                );

                const info = document.createElement('div');
                info.className = 'yw-tile-info yw-mix-tile-info';
                info.innerHTML = '<span class="yw-tile-name" title="' + ywEscape(mix.name) + '">' + ywEscape(mix.name) + '</span>'
                    + '<div class="yw-mix-parts">' + (flPair?.theme.name || '预设') + ' · ' + (scPair?.theme.name || '预设') + ' · ' + t.name + '</div>';
                info.onclick = applyThisMix;

                tile.append(button, corner, info);
                area.append(tile);
            }
            return;
        }

        const activeTheme = (target === 'suit' ? previewPair?.theme : selected(target)?.theme);
        const pickMode = ['scene', 'fold'].includes(target) ? target : 'chapter';
        for (const pair of results.slice(page * pageSize, (page + 1) * pageSize)) {
            const t = pair.theme;
            const tile = document.createElement('div');
            tile.className = 'yw-tile';
            if (t === activeTheme) tile.dataset.selected = 'true';

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'yw-tile-main';
            button.dataset.edition = pair.key;
            button.setAttribute('aria-pressed', String(t === activeTheme));
            button.style.setProperty('--hue', t.line);
            button.style.setProperty('--gilt', t.gold);
            button.append(buildTilePreviewContent(pair, pickMode));
            button.onclick = () => choose(target, preferredEdition(pair));

            // Top-right corner: 预览 (right beside 收藏!) · 收藏 (☆/★) · 排除 (⊘) — click card body = apply directly!
            const corner = document.createElement('div');
            corner.className = 'yw-corner-acts';
            const isFav = favoriteEditions.has(pair.key);
            const isExcl = excludedEditions.has(t.id);
            const pvBtn = document.createElement('button');
            pvBtn.type = 'button';
            pvBtn.className = 'yw-micro yw-m-pv';
            pvBtn.textContent = '预览';
            pvBtn.title = '在上方实时预览：' + t.name;
            pvBtn.onclick = e => {
                e.stopPropagation();
                if (!find('mix').hidden && ['fold', 'scene', 'chapter'].includes(target)) {
                    openFullPreviewModal(pair);
                } else {
                    previewMix = null;
                    previewPair = preferredEdition(pair);
                    renderLiveStage();
                    draw();
                }
            };
            corner.append(
                pvBtn,
                microIcon(isFav ? '★' : '☆', (isFav ? '取消收藏：' : '收藏：') + t.name, isFav, 'yw-m-fav', () => toggleFavorite(pair)),
                microIcon('⊘', (isExcl ? '恢复抽取：' : '排除不抽：') + t.name, isExcl, 'yw-m-excl', () => toggleExclude(pair))
            );

            // Refined compact single-line footer: small title + 2 color dots + category pill
            const info = document.createElement('div');
            info.className = 'yw-tile-info';
            const nameEl = document.createElement('span');
            nameEl.className = 'yw-tile-name';
            nameEl.textContent = t.name;
            nameEl.title = t.name + ' · ' + t.shelf;
            nameEl.onclick = () => button.click();
            const metaRight = document.createElement('span');
            metaRight.className = 'yw-tile-meta-r';
            metaRight.innerHTML = '<span class="yw-dots"><i style="background:' + t.line + '"></i><i style="background:' + t.gold + '"></i></span><span class="yw-tag">' + t.shelf + '</span>';
            info.append(nameEl, metaRight);

            tile.append(button, corner, info);
            area.append(tile);
        }
    }

    for (const button of root.querySelectorAll('[data-browse]')) {
        button.onclick = () => {
            const f = button.dataset.browse;
            if (['scene', 'fold', 'chapter'].includes(f)) {
                if (group.value === 'mixes') group.value = '';
                setTarget(f);
                renderMixStudio();
                draw();
            }
        };
    }
    find('ctx-back').onclick = () => {
        setTarget('suit');
        draw();
    };
    const firstBtnEl = find('first'); if (firstBtnEl) firstBtnEl.onclick = () => { page = 0; draw(); };
    find('back').onclick = () => { page--; draw(); };
    find('forward').onclick = () => { page++; draw(); };
    const lastBtnEl = find('last'); if (lastBtnEl) lastBtnEl.onclick = () => { page = Math.max(0, totalPages - 1); draw(); };
    search.oninput = group.onchange = () => { page = 0; draw(); };
    refresh();
}

