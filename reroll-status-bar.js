const CSS = `
#kimi-reroll-status-bar {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex: 0 0 26px;
    min-width: 0;
    padding: 0 6px 0 10px;
    border-bottom: 1px solid var(--SmartThemeBorderColor, #7775);
    background: var(--SmartThemeBlurTintColor, #252527);
    color: var(--SmartThemeBodyColor, #ddd);
    font-size: 12px;
    line-height: 1;
}
#kimi-reroll-status-bar[hidden], #kimi-reroll-status-bar button[hidden] { display: none !important; }
#kimi-reroll-status-bar .kimi-reroll-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
}
#kimi-reroll-status-bar .kimi-reroll-btn {
    flex: 0 0 54px;
    align-self: stretch;
    padding: 0;
    margin: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 650;
    cursor: pointer;
}
#kimi-reroll-status-bar .kimi-reroll-btn:is(:hover, :focus-visible) {
    background: var(--SmartThemeBorderColor, #7775);
}
@media (max-width: 600px) {
    #kimi-reroll-status-bar { flex-basis: 32px; }
}
`;

export function shortRerollReason(detail) {
    const reason = String(detail || '').trim();
    if (/^[45]\d{2}$/.test(reason)) return reason;
    const vertexStatus = /^PVP：Vertex ([45]\d{2}) 接口错误$/.exec(reason);
    if (vertexStatus) return vertexStatus[1];
    if (reason.includes('网络错误')) return '网络错误';
    if (/空回|没有正文/.test(reason)) return '空回';
    if (/英文/.test(reason)) return '英文思考';
    if (/无思[维考]|没[有出]思[维考]/.test(reason)) return '无思考';
    if (/思[维考].*(太短|只有)/.test(reason)) return '思考太短';
    if (/关键词/.test(reason)) return '关键词';
    if (/正文出现/.test(reason)) return '正文标记';
    if (/截断|半截/.test(reason)) return '截断';
    if (/没进入|没成功/.test(reason)) return '分支未切换';
    if (/接口/.test(reason)) return '接口错误';
    return '';
}

export function createRerollStatusBar({ document, onStop }) {
    let row, label, stop;

    function attach(chat) {
        if (!row) {
            const style = document.createElement('style');
            style.textContent = CSS;
            document.head.append(style);

            row = document.createElement('div');
            row.id = 'kimi-reroll-status-bar';
            label = document.createElement('span');
            label.className = 'kimi-reroll-label';
            label.setAttribute('role', 'status');
            label.setAttribute('aria-live', 'polite');
            stop = document.createElement('button');
            stop.type = 'button';
            stop.className = 'kimi-reroll-btn';
            stop.textContent = '停止';
            stop.setAttribute('aria-label', '停止自动重roll');
            stop.addEventListener('click', onStop);
            row.append(label, stop);
        }
        chat.before(row);
    }

    return {
        show(message, canStop) {
            const chat = document.getElementById('chat');
            if (!chat?.parentElement) return;
            if (!row || row.nextElementSibling !== chat) attach(chat);
            if (label.textContent !== message) label.textContent = message;
            stop.hidden = !canStop;
            row.hidden = false;
        },
        clear() {
            if (row) row.hidden = true;
        },
    };
}
