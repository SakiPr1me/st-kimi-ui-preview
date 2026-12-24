const KEEP = 'yw_keep_talk_floor';
const CHAT_HIDDEN = 'yw_hide_talk_floors';
const MODE = 'yw_talk_floor_mode';
const MANAGED = 'yw_talk_floor_hidden';
const NEXT_MODE = { auto: 'hide', hide: 'show', show: 'auto' };

export function hasTalkFloor(text, maskCode) {
    const markup = maskCode(text).replace(/<!--[\s\S]*?(?:-->|$)|<(yuwen|think|thinking)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    return /(?:^|[^`])<talk(?:\s[^<>]*)?>(?!`)/i.test(markup);
}

export function createTalkFloors({ getContext, maskCode, canChange, reflect }) {
    let busy = false;
    const hasTalk = message => hasTalkFloor(message.mes, maskCode);
    const modeOf = message => message[MODE] === 'hide' ? 'hide'
        : message[MODE] === 'show' || message[KEEP] === true ? 'show' : 'auto';

    function scope() {
        const ctx = getContext();
        if (!Array.isArray(ctx?.chat) || !ctx.chatId || !ctx.chatMetadata || typeof ctx.saveChat !== 'function') return null;
        return { chat: ctx.chat, chatId: ctx.chatId, characterId: ctx.characterId, groupId: ctx.groupId,
            meta: ctx.chatMetadata, save: ctx.saveChat };
    }

    function isCurrent(target) {
        const current = scope();
        return !!(target && current && target.meta === current.meta && target.chat === current.chat && target.chatId === current.chatId
            && target.characterId === current.characterId && target.groupId === current.groupId);
    }

    function hiddenByDefault(target) {
        if (!target) return false;
        const saved = target.meta[CHAT_HIDDEN];
        if (typeof saved === 'boolean') return saved;
        // Before a mode is saved, recognize the old bulk hide so the first click can restore it.
        return target.chat.some(message => message?.is_system === true && modeOf(message) === 'auto' && hasTalk(message));
    }

    function list(target) {
        if (!isCurrent(target)) return [];
        return target.chat.flatMap((message, id) => {
            if (!message) return [];
            const mode = modeOf(message);
            const talk = hasTalk(message);
            return talk || mode !== 'auto' ? [{ id, message, mode, talk, hidden: message.is_system === true }] : [];
        });
    }

    function plan(edits, record, key, value, id) {
        if (record[key] === value) return;
        edits.push({ id, message: record, key, value, previous: record[key], existed: Object.hasOwn(record, key) });
    }

    function planVisibility(edits, message, id, mode, globalHidden) {
        if (!hasTalk(message)) {
            if (message[MANAGED] !== true) return;
            plan(edits, message, MANAGED, undefined, id);
            plan(edits, message, 'is_system', false, id);
            return;
        }
        const hidden = mode === 'hide' || (mode === 'auto' && globalHidden);
        plan(edits, message, MANAGED, hidden ? true : undefined, id);
        if (!!message.is_system !== hidden) plan(edits, message, 'is_system', hidden, id);
    }

    function apply(edits, refreshSwipes) {
        for (const { message, key, value } of edits) {
            if (value === undefined) delete message[key];
            else message[key] = value;
        }
        const visible = edits.filter(edit => edit.key === 'is_system');
        if (visible.length) reflect(visible, refreshSwipes);
        return visible;
    }

    // These host events are followed by the host's normal chat save.
    function applySavedMode(id) {
        const target = scope();
        const message = target?.chat[id];
        if (!message) return;
        const mode = modeOf(message);
        const globalHidden = target.meta[CHAT_HIDDEN] === true;
        if (!globalHidden && mode === 'auto' && message[MANAGED] !== true) return;
        const edits = [];
        planVisibility(edits, message, id, mode, globalHidden);
        apply(edits, false);
    }

    async function change(target, entry) {
        if (!isCurrent(target)) return { ok: false, message: '请先打开要操作的聊天。' };
        if (busy || !canChange()) return { ok: false, message: '正在生成或保存，请稍后再试。' };
        const edits = [];
        const current = hiddenByDefault(target);
        const globalHidden = entry ? current : !current;
        if (entry) {
            const message = target.chat[entry.id];
            if (!message || message !== entry.message) return { ok: false, message: '这层楼已变化，请重新选择。' };
            const previous = modeOf(message);
            if (previous === 'auto' && !hasTalk(message)) return { ok: false, message: '这层已不是本体楼层。' };
            const mode = NEXT_MODE[previous];
            plan(edits, message, MODE, mode === 'auto' ? undefined : mode, entry.id);
            plan(edits, message, KEEP, undefined, entry.id);
            planVisibility(edits, message, entry.id, mode, globalHidden);
        } else {
            target.chat.forEach((message, id) => {
                if (message) planVisibility(edits, message, id, modeOf(message), globalHidden);
            });
        }
        plan(edits, target.meta, CHAT_HIDDEN, globalHidden);
        busy = true;
        try {
            apply(edits, true);
            if (await target.save() === false) throw new Error('Chat save failed');
            return { ok: true };
        } catch {
            for (const { message, key, value, previous, existed } of edits) {
                if (message[key] !== value) continue;
                if (existed) message[key] = previous;
                else delete message[key];
            }
            const visible = edits.filter(edit => edit.key === 'is_system');
            if (visible.length && isCurrent(target)) reflect(visible, true);
            return { ok: false, message: '本体楼层没保存，请重试。' };
        } finally {
            busy = false;
        }
    }

    return { scope, isCurrent, list, hiddenByDefault, change, applySavedMode };
}
