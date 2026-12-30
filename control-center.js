import { rootThemeChanged } from './theme-watch.js?b=1.46.660';
import { readStyleTags, replaceStyleTags, normalizeStyleTag, ORIGINAL_FIXED_TAGS, ORIGINAL_TAGS } from './preset-style-tags.js?b=v1.46.716';
/* ==========================================================================
   余小温主控 · 统一总控台
   - 只负责外壳与页面切换；模块状态、预设、角色设置全部由主模块提供。
   - 根节点 id 固定为 ywcc-root；业务卡片的样式由主模块注入到 #ywcc-root。
   - 不写业务数据；只通过 getSettings/saveSettings 保存 controlCenter.favorites/recent。
   ========================================================================== */

export const CONTROL_CENTER_VERSION = '2.5.28';
export const PANEL_SELECTOR = '#ywcc-root .ywcc-panel';

const ROOT_ID = 'ywcc-root';
const STYLE_ID = 'ywcc-style';
const MOBILE_QUERY = '(max-width: 720px), (pointer: coarse) and (max-width: 1024px)';
const PAGE_IDS = ['home', 'preset', 'modules', 'settings'];
const RECENT_LIMIT = 6;
/* 同一动作的防连点窗口：一次点击只执行一次，避免手抖双击造成有后果的操作跑两遍。 */
const ACTION_REENTRY_MS = 350;
/* 首页 hero 的商店入口文案：pending 只由主模块的只读桥决定（未就绪/失败一律 false）。 */
const STORE_ENTRY_TEXT = '条目商店';
const STORE_ENTRY_UPDATE_TEXT = '一键缝合更新！';

const ICONS = {
    flame: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 2.8c.4 3.4 3.4 5 4.8 7.5a6.2 6.2 0 1 1-9.8 1.2c.3-2 1.6-3.7 2.5-4.8.1 1.6.9 2.6 2 3-.2-2.6-.1-4.8.5-6.9z"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 11l8-7 8 7v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5z"/><path d="M9.5 21v-6h5v6"/></svg>',
    preset: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 4h14M5 9h9M5 14h14M5 19h9"/><path d="M17.5 7.5v5M15 10h5"/></svg>',
    modules: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="4" width="6" height="6" rx="1.6"/><rect x="14" y="4" width="6" height="6" rx="1.6"/><rect x="4" y="14" width="6" height="6" rx="1.6"/><rect x="14" y="14" width="6" height="6" rx="1.6"/></svg>',
    settings: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.6l2.5 5.1 5.6.8-4 3.9.9 5.5-5-2.6-5 2.6.9-5.5-4-3.9 5.6-.8z"/></svg>',
    starFilled: '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3.6l2.5 5.1 5.6.8-4 3.9.9 5.5-5-2.6-5 2.6.9-5.5-4-3.9 5.6-.8z"/></svg>',
    chev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 6l6 6-6 6"/></svg>',
    up: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 19V5"/><path d="M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="M6 13l6 6 6-6"/></svg>',
    edit: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M13.5 6.5l3 3"/></svg>',
    cart: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 4h2l2.2 11h10.9l2-8H6"/><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M19.6 10.5A8 8 0 1 0 18 17"/><path d="M20 4.5v6h-6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg>',
    more: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="5.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/></svg>',
    help: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.7-2.5 2.1-2.5 3.6"/><circle cx="12" cy="17.2" r=".7" fill="currentColor" stroke="none"/></svg>',
    orbit: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="2.5" fill="currentColor"/><circle cx="10" cy="10" r="6.5" stroke-dasharray="3 2.5"/></svg>',
    orbitHint: '<svg viewBox="0 0 12 12" width="9" height="9" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="4.5" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="6" cy="6" r="1.5" fill="currentColor"/></svg>',
    sealC: '<svg viewBox="0 0 20 20" width="13" height="13" fill="none" aria-hidden="true"><rect x="1.5" y="1.5" width="17" height="17" rx="2" stroke="currentColor" stroke-width="1.3"/><path d="M6 6.2h8M10 4.5v11M6.3 9.8h7.4M6.8 13.8h6.4" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/></svg>',
    /* 12 个原生工具箱直达精雕双色 SVG 图标 */
    m_base: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 4.7L18.5 9.5l-4.6 1.8L12 16l-1.9-4.7-4.6-1.8 4.6-1.8L12 3Z" fill="currentColor" fill-opacity=".18"/><path d="M18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z"/></svg>',
    m_tools: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" fill-opacity=".18"/><rect x="13.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" fill-opacity=".12"/><rect x="3.5" y="13.5" width="7" height="7" rx="2" fill="currentColor" fill-opacity=".12"/><path d="M17 14v6M14 17h6"/></svg>',
    m_inject: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2" fill="currentColor" fill-opacity=".16"/><rect x="13" y="13" width="7" height="7" rx="2" fill="currentColor" fill-opacity=".16"/><path d="M14 7.5h4.5M16.25 5.25v4.5M6.5 14.5v3a2 2 0 0 0 2 2H11"/></svg>',
    m_reroll: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-4.5M4 4.5v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5M20 19.5v-4h-4"/></svg>',
    m_psnap: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><circle cx="15.5" cy="12" r="2.2" fill="currentColor"/><circle cx="10.5" cy="17" r="2.2" fill="currentColor"/></svg>',
    m_presetupd: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2.2" fill="currentColor" fill-opacity=".2"/><circle cx="18" cy="6" r="2.2" fill="currentColor" fill-opacity=".2"/><circle cx="12" cy="18" r="2.2" fill="currentColor" fill-opacity=".2"/><path d="M6 8.2V11a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V8.2M12 14v1.8"/></svg>',
    m_word: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5h5l10.2-10.2a2 2 0 0 0 0-2.8L17.5 4.8a2 2 0 0 0-2.8 0L4.5 15v4.5Z" fill="currentColor" fill-opacity=".15"/><path d="M13 6.5l4.5 4.5"/></svg>',
    m_tag: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 7L4 12l4.5 5M15.5 7L20 12l-4.5 5M13.5 5.5l-3 13"/></svg>',
    m_nsfw: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 2.9c0 5.2-7 9.6-7 9.6Z" fill="currentColor" fill-opacity=".18"/></svg>',
    m_api: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3L5.5 13h5.5l-1 8 8.5-10h-5.5l0-8Z" fill="currentColor" fill-opacity=".18"/></svg>',
    m_fix: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.2-.8-.8-2.2 2.3-2.3Z" fill="currentColor" fill-opacity=".16"/></svg>',
    m_history: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v12H7a2 2 0 0 0-2 2V4Z" fill="currentColor" fill-opacity=".14"/><path d="M5 19a2 2 0 0 1 2-2h12M9 8h6M9 12h4"/></svg>',
    /* V3 分类、快捷动作与条目精雕 SVG 图标 */
    bolt: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4.5 13h6l-1.5 9L19.5 11h-6L13 2z" fill="currentColor" fill-opacity=".18"/></svg>',
    heart: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 2.9c0 5.2-7 9.6-7 9.6z" fill="currentColor" fill-opacity=".18"/></svg>',
    eye: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="12" r="2.7"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" fill="currentColor" fill-opacity=".14"/><path d="M10 9l5 3-5 3V9z" fill="currentColor"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="15" rx="3" fill="currentColor" fill-opacity=".18"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" fill="currentColor" fill-opacity=".16"/></svg>',
    compass: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".12"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/></svg>',
    book: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12z" fill="currentColor" fill-opacity=".14"/><path d="M8 7h7M8 11h5"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9l-5 4V6z" fill="currentColor" fill-opacity=".14"/></svg>',
    ruler: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5" fill="currentColor" fill-opacity=".14"/><path d="M7 6v4M12 6v3M17 6v4"/></svg>',
    /* 按原条目 emoji 风格统一绘制的双色 SVG 图标集 */
    cupid: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19.5s-6.5-4.1-6.5-8.9A3.9 3.9 0 0 1 12 7.8a3.9 3.9 0 0 1 6.5 2.8c0 4.8-6.5 8.9-6.5 8.9z" fill="currentColor" fill-opacity=".16"/><path d="M4 20L20 4M16 4h4v4"/></svg>',
    moonDark: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" fill="currentColor" fill-opacity=".18"/></svg>',
    feather: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4c-4.5 0-9.5 3.5-12 8.5L5 19l6.5-3C16.5 13.5 20 8.5 20 4z" fill="currentColor" fill-opacity=".16"/><path d="M5 19l9-9"/></svg>',
    globe: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".12"/><path d="M3.8 12h16.4M12 3.5c2.6 2.3 2.6 14.7 0 17M12 3.5c-2.6 2.3-2.6 14.7 0 17"/></svg>',
    clapper: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7" width="17" height="13" rx="2.5" fill="currentColor" fill-opacity=".14"/><path d="M3.5 11h17M7 7l2.5 4M13 7l2.5 4"/></svg>',
    flower: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14c-3.5 0-6-2.5-6-6.5 2.2 0 4 1.2 6 3 2-1.8 3.8-3 6-3 0 4-2.5 6.5-6 6.5z" fill="currentColor" fill-opacity=".18"/><path d="M12 14v7M9 18.5c1 .5 2 .5 3-.5 1 1 2 1 3 .5"/></svg>',
    wand: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20L15 9l2 2L6 22z" fill="currentColor" fill-opacity=".18"/><path d="M16 4v3M19.5 7.5h-3M18.5 4.5l-1 1M12 4.5l.8 1.5"/></svg>',
    users: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3" fill="currentColor" fill-opacity=".16"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M16.5 14.5c2 0 3.6 1.1 4 3.5"/></svg>',
    splitArrow: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h10a4 4 0 0 1 4 4v5M14 5l3 3-3 3M4 16h7"/></svg>',
    key: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="14" r="4" fill="currentColor" fill-opacity=".16"/><path d="M11 11l8.5-7M16.5 6.5l2.5 2.5M14 9l2 2"/></svg>',
    burst: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 5.2L20 7.5l-3.8 4.3L19.5 17l-5.6-1.2L12 21l-1.9-5.2L4.5 17l3.3-5.2L4 7.5l5.8.7z" fill="currentColor" fill-opacity=".16"/></svg>',
    masks: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5c4.5-1 11.5-1 16 0v5.8c0 4.6-3.3 7.7-8 9.2-4.7-1.5-8-4.6-8-9.2V5.5z" fill="currentColor" fill-opacity=".14"/><path d="M8.5 10.5h.01M15.5 10.5h.01M9 14.5c1.5 1.3 4.5 1.3 6 0"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19c1-8 6.5-13.5 14.5-14.5-1 8-6.5 13.5-14.5 14.5z" fill="currentColor" fill-opacity=".16"/><path d="M5 19l9-9"/></svg>',
    bubbles: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><circle cx="9" cy="14" r="4.5" fill="currentColor" fill-opacity=".16"/><circle cx="16.5" cy="8.5" r="3" fill="currentColor" fill-opacity=".14"/><circle cx="17" cy="16.5" r="1.8"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor" fill-opacity=".18"/></svg>',
    hourglass: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h11M6.5 20.5h11M8 3.5v3.5l4 5-4 5v3.5M16 3.5v3.5l-4 5 4 5v3.5" fill="currentColor" fill-opacity=".12"/></svg>',
    drop: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5C8.5 8.5 6 11.4 6 14.5a6 6 0 0 0 12 0c0-3.1-2.5-6-6-11z" fill="currentColor" fill-opacity=".18"/></svg>',
    dress: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4l3 2.5L15 4l2 4-2.5 2 3 9.5h-11l3-9.5L7 8z" fill="currentColor" fill-opacity=".16"/></svg>',
    utensils: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v7a2.5 2.5 0 0 0 2.5 2.5V21M9.5 3v4.5M12 3v7a2.5 2.5 0 0 1-2.5 2.5M17 3v18M17 3c2 1.8 2 5.2 0 7"/></svg>',
    dove: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15c3.5 0 6-2 8-5.5 1.8-3 4.5-4.5 7.5-4.5-1 3.5-2.5 6.5-5.5 8.5 1.5 1 3 1.5 4.5 1.5-3 3.5-7 4.5-11 3.5L4 15z" fill="currentColor" fill-opacity=".16"/></svg>',
    cloudBolt: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 15.5h-1A3.5 3.5 0 0 1 5 8.6a5.2 5.2 0 0 1 10-1.1 3.5 3.5 0 0 1 3.5 3.5 3.5 3.5 0 0 1-2 3.2" fill="currentColor" fill-opacity=".14"/><path d="M12.5 12l-2.5 4.5h3l-1.5 4.5"/></svg>',
    ban: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity=".12"/><path d="M6.2 6.2l11.6 11.6"/></svg>',
    dice: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3.5" fill="currentColor" fill-opacity=".14"/><circle cx="9" cy="9" r="1.1" fill="currentColor"/><circle cx="15" cy="9" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="9" cy="15" r="1.1" fill="currentColor"/><circle cx="15" cy="15" r="1.1" fill="currentColor"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2.7 2.7 0 0 0 3.8 3.8"/><path d="M9.4 5.3A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a16.8 16.8 0 0 1-3.3 4.3"/><path d="M6.6 6.6C4.1 8.4 2.5 12 2.5 12s3.5 7 9.5 7c1.6 0 3.1-.4 4.4-1.1"/></svg>',
    grip: '<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="4" r="1.2"/><circle cx="10.5" cy="4" r="1.2"/><circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="5.5" cy="12" r="1.2"/><circle cx="10.5" cy="12" r="1.2"/></svg>',
    layout: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17M10 9.5V20"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor" fill-opacity=".16"/><path d="M8.5 11V7.5a3.5 3.5 0 0 1 7 0V11"/></svg>',
    unlock: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor" fill-opacity=".16"/><path d="M8.5 11V7.5a3.5 3.5 0 0 1 6.7-1.4"/></svg>',
    note: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="3.5" width="15" height="17" rx="2.5" fill="currentColor" fill-opacity=".14"/><path d="M8.5 8.5h7M8.5 12.5h7M8.5 16.5h4.5"/></svg>',
    brain: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 4.5a3.2 3.2 0 0 0-3.2 3.2c-1.5.6-2.3 2-2.3 3.6 0 1.4.8 2.6 2 3.2-.2 2.4 1.6 4.5 4 4.5h1.5V4.5zM14.5 4.5a3.2 3.2 0 0 1 3.2 3.2c1.5.6 2.3 2 2.3 3.6 0 1.4-.8 2.6-2 3.2.2 2.4-1.6 4.5-4 4.5h-1.5V4.5z" fill="currentColor" fill-opacity=".14"/></svg>',
    danmaku: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M3.5 7h10M8.5 12h12M4.5 17h9M16.5 7h4M16.5 17h3"/></svg>',
    mute: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" fill-opacity=".16"/><path d="M16 9l5 6M21 9l-5 6"/></svg>'
};

const QUICK_ACTION_META = {
    'action:stop':       { short: '停止重Roll', ico: 'stop',  fg: '#f43f5e' },
    'action:tag-now':    { short: '修复标签',   ico: 'm_tag', fg: '#38bdf8' },
    'action:playfav':    { short: '小剧场收藏', ico: 'star',  fg: '#fbbf24' },
    'action:playlatest': { short: '最新小剧场', ico: 'play',  fg: '#a78bfa' },
    'action:cline':      { short: 'Cline 路由', ico: 'm_api', fg: '#34d399', hiddenOnHome: true }
};

const HOME_QUICK_ACTION_ORDER = ['action:stop', 'action:tag-now', 'action:playfav', 'action:playlatest'];

/* 精简 7 分类：思考模型归入「写作要求」底部小分类，碎碎念归「输出」 */
const PRESET_TABS = [
    { id: 'core',    label: '常用工具', ico: 'bolt',    fg: '#7c8cff' },
    { id: 'writing', label: '写作要求', ico: 'feather', fg: '#0ea5e9' },
    { id: 'nsfw',    label: 'NSFW',     ico: 'heart',   fg: '#f472b6' },
    { id: 'plot',    label: '剧情推进', ico: 'compass', fg: '#34d399' },
    { id: 'pov',     label: '视角心理', ico: 'eye',     fg: '#a78bfa' },
    { id: 'output',  label: '输出',     ico: 'ruler',   fg: '#fbbf24' },
    { id: 'theater', label: '小剧场',   ico: 'masks',   fg: '#fb7185' },
    { id: 'custom',  label: '自加条目', ico: 'plus',    fg: '#38bdf8', dynamic: true }
];

/* 写作要求 6 大分类（别样情感已合并进风格化，按作者指定顺序精确排列） */
const WRITING_SUBGROUPS = [
    {
        id: 'writing.func',
        title: '功能型',
        includeOrbits: true,
        rules: [/鼓励群像/, /平行镜头/, /双语对白/, /语境本土化/, /NP自由/i, /情感慢热/, /柏拉图/]
    },
    {
        id: 'writing.style',
        title: '风格化',
        rules: [/电影感/, /柔和笔触/, /抗阳光/, /爱恨嗔痴/, /强制与痛感/, /酸涩矫正/]
    },
    {
        id: 'writing.basic',
        title: '基本条目',
        rules: [/自适应文风/, /文风缝这/, /不抄写设定/, /展示告知/, /情绪直球/, /嘴上有戏/]
    },
    {
        id: 'writing.love',
        title: '感情包（虐恋/攻略慎开）',
        rules: [/人人都爱/, /日常色气/, /在意偏爱/, /亲昵暧昧/, /爱慕吸引/, /晋江风味/, /单向粗箭头/, /凝user/i]
    },
    {
        id: 'writing.sense',
        title: '感官与生活',
        rules: [/外貌穿搭/, /男色视觉/, /物质生活/, /食色生香/]
    },
    {
        id: 'writing.guard',
        title: '禁忌与避雷',
        rules: [/防同性恋常态化/, /无规矩不烧心/, /雷点/, /禁令清单/, /肘击/]
    }
];

const MODULE_META = {
    'card:presetstore':{ short: '条目商店',   ico: 'store',       fg: '#f59e0b', bg: 'rgba(245,158,11,.16)' },
    'card:tools':     { short: '便捷小功能', ico: 'm_tools',     fg: '#06b6d4', bg: 'rgba(6,182,212,.16)' },
    'card:base':      { short: '接管美化',   ico: 'm_base',      fg: '#f59e0b', bg: 'rgba(245,158,11,.16)' },
    'card:inject':    { short: '注入相关',   ico: 'm_inject',    fg: '#7a8cff', bg: 'rgba(122,140,255,.18)' },
    'card:reroll':    { short: '重Roll截断', ico: 'm_reroll',    fg: '#14b8a6', bg: 'rgba(20,184,166,.16)' },
    'action:history': { short: '历史修改',   ico: 'm_history',   fg: '#10b981', bg: 'rgba(16,185,129,.16)' },
    'card:psnap':     { short: '预设方案',   ico: 'm_psnap',     fg: '#a855f7', bg: 'rgba(168,85,247,.16)' },
    'card:presetupd': { short: '预设合并',   ico: 'm_presetupd', fg: '#3b82f6', bg: 'rgba(59,130,246,.16)' },
    'card:word':      { short: '词汇替换',   ico: 'm_word',      fg: '#f43f5e', bg: 'rgba(244,63,94,.16)' },
    'card:tag':       { short: '标签修复',   ico: 'm_tag',       fg: '#0ea5e9', bg: 'rgba(14,165,233,.16)' },
    'card:nsfw':      { short: 'NSFW面板',  ico: 'm_nsfw',      fg: '#ec4899', bg: 'rgba(236,72,153,.16)' },
    'card:api':       { short: 'API 池',     ico: 'm_api',       fg: '#eab308', bg: 'rgba(234,179,8,.16)' },
    'card:fix':       { short: '不常用',     ico: 'm_fix',       fg: '#94a3b8', bg: 'rgba(148,163,184,.16)' }
};

const TOOLBOX_ORDER = [
    'card:tools', 'card:base', 'card:inject', 'card:reroll',
    'card:psnap', 'card:presetupd', 'action:history', 'card:word',
    'card:tag', 'card:nsfw', 'card:api', 'card:fix'
];

const ORBIT_META = {
    '__scheme__':        { label: '预设方案', ico: 'orbit',     fg: '#7a8cff', bg: 'rgba(122,140,255,.20)', isScheme: true },
    'think.model':       { label: '思维链',   ico: 'm_inject',  fg: '#38bdf8', bg: 'rgba(56,189,248,.16)' },
    'plot.pace_base':    { label: '剧情节奏', ico: 'm_reroll',  fg: '#10b981', bg: 'rgba(16,185,129,.16)' },
    'nsfw.orientation':  { label: 'NSFW指南', ico: 'm_nsfw',    fg: '#f472b6', bg: 'rgba(244,114,182,.16)' },
    'plot.pace_boost':   { label: '加减速',   ico: 'm_api',     fg: '#f59e0b', bg: 'rgba(245,158,11,.16)' },
    'plot.intimacy':     { label: '主线色色', ico: 'm_nsfw',    fg: '#ec4899', bg: 'rgba(236,72,153,.16)' },
    'writing.paragraph': { label: '段落风格', ico: 'm_history', fg: '#fbbf24', bg: 'rgba(251,191,36,.16)' },
    'writing.narration': { label: '叙述风格', ico: 'm_word',    fg: '#34d399', bg: 'rgba(52,211,153,.16)' },
    'input.transcript':  { label: '转述方式', ico: 'm_word',    fg: '#0ea5e9', bg: 'rgba(14,165,233,.16)' },
    'input.interrupt':   { label: '抢话方式', ico: 'm_fix',     fg: '#14b8a6', bg: 'rgba(20,184,166,.16)' },
    'pov.preference':    { label: '感知偏好', ico: 'm_psnap',   fg: '#6366f1', bg: 'rgba(99,102,241,.16)' },
    'psych.u_monologue': { label: 'U独白',    ico: 'm_tag',     fg: '#f43f5e', bg: 'rgba(244,63,94,.16)' },
    'pov.person':        { label: '叙事人称', ico: 'm_tools',   fg: '#a78bfa', bg: 'rgba(167,139,250,.16)' },
    'plot.protagonist':  { label: 'User位置', ico: 'm_base',    fg: '#a855f7', bg: 'rgba(168,85,247,.16)' },
    'output.choice_mode':{ label: '选项模式', ico: 'm_base',    fg: '#8b5cf6', bg: 'rgba(139,92,246,.16)' },
    'think.length':      { label: '思考长度', ico: 'm_reroll',  fg: '#22d3ee', bg: 'rgba(34,211,238,.16)' }
};

const ORBIT_ORDER = Object.keys(ORBIT_META);
const DEFAULT_ORBIT_TOP = ['__scheme__', 'think.model', 'plot.pace_base', 'nsfw.orientation'];
const LEGACY_ORBIT_TOP = ['__scheme__', 'think.model', 'pov.person', 'nsfw.orientation'];
const SKINS = [
    { id: 'B', label: '琉璃星轨' },
    { id: 'N', label: '极光胶囊' },
    { id: 'C', label: '烟墨琉璃' }
];
const THEME_MODES = [
    { id: 'light', label: '浅色' },
    { id: 'dark', label: '暗色' },
    { id: 'auto', label: '跟随酒馆' }
];

const NAV_ITEMS = [
    { page: 'home', label: '首页', icon: 'home' },
    { page: 'preset', label: '预设', icon: 'preset' },
    { page: 'modules', label: '模块', icon: 'modules' },
    { page: 'settings', label: '设置', icon: 'settings' }
];

export function createControlCenter(options) {
    const deps = options && typeof options === 'object' ? options : {};
    const doc = deps.document || (typeof document !== 'undefined' ? document : null);
    const win = deps.window || (typeof window !== 'undefined' ? window : null);
    if (!doc || !win) throw new Error('createControlCenter 需要 document 和 window');

    const state = {
        built: false,
        open: false,
        disposed: false,
        page: 'home',
        moduleId: null,
        /* 模块详情是从哪一页进来的：只记 'home' / 'modules' 两种来源，
           返回按钮回到来源页，不写死模块列表。 */
        moduleOrigin: null,
        search: '',
        scroll: new Map(),
        pageCleanup: null,
        lastFocus: null,
        refs: {},
        root: null,
        panel: null,
        head: null,
        markEl: null,
        titleEl: null,
        subEl: null,
        backBtn: null,
        closeBtn: null,
        scrollEl: null,
        pageEl: null,
        navEl: null,
        toastEl: null,
        toastTimer: 0,
        drag: null,
        panelPos: null,
        lastPanelRect: null,
        theme: 'light',
        observer: null,
        themeTimer: 0,
        focusTimer: 0,
        vv: null,
        settingsMounts: new Map(),
        registrySig: '',
        actionRuns: new Map(),
        homeSort: '',
        pinMode: false,
        headerHost: null,
        schemeBusy: '',
        schemeSig: '',
        markSig: '',
        /* 收藏区的渲染签名：收藏顺序/整理态/模块清单都没变就不重画（保存后的
           SETTINGS_UPDATED 刷新不会拆掉刚点过的箭头、不会丢焦点）。 */
        homeFavSig: '',
        orbitSig: '',
        orbitExtraOpen: false,
        toolboxCompactLimit: 4,
        toolboxEditOpen: false,
        presetEditMode: false,
        renamingTabId: '',
        updateBannerDismissed: false,
        tabMenuOpen: false,
        radialOverlay: null,
        topStoreBtn: null,
        topSettingsBtn: null,
        presetTab: 'core',
        pdirTabsExpanded: false,
        presetSearchOpen: false,
        presetSearch: '',
        presetCatSig: '',
        backGuardSid: 'ywcc_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36),
        backGuardLastDepth: 0,
        backGuardUnwinding: 0,
        backGuardUnwindTimer: 0,
        backGuardSyncTimer: 0,
        backGuardPushTickTimer: 0,
        backGuardPushInTick: false,
        backGuardInPopstate: false,
        backGuardDirectEntry: false,
        backGuardBaseState: null,
        backGuardHash: '',
        backGuardModalObs: null,
        backGuardHostObs: [],
        backGuardCleanup: null
    };

    function H(tag, cls, text) {
        const el = doc.createElement(tag);
        if (cls) el.className = cls;
        if (text !== undefined && text !== null) el.textContent = String(text);
        return el;
    }

    function icon(name, cls) {
        const span = H('span', 'ywcc-ico' + (cls ? ' ' + cls : ''));
        span.setAttribute('aria-hidden', 'true');
        span.innerHTML = ICONS[name] || '';
        return span;
    }

    function iconButton(name, label, cls) {
        const btn = H('button', 'ywcc-icon-btn' + (cls ? ' ' + cls : ''));
        btn.type = 'button';
        btn.title = label;
        btn.setAttribute('aria-label', label);
        btn.appendChild(icon(name));
        return btn;
    }

    function messageOf(err) {
        const raw = err && (err.message || err.error || err);
        const text = String(raw === undefined || raw === null ? '' : raw).replace(/\s+/g, ' ').trim();
        return text ? text.slice(0, 180) : '未知原因';
    }

    function ensureStyle() {
        const targetHref = new URL('./control-center.css?v=' + encodeURIComponent(CONTROL_CENTER_VERSION), import.meta.url).href;
        let link = doc.getElementById(STYLE_ID);
        if (link && (link.href === targetHref || /\/control-center\.css(?:\?|$)/.test(link.href || ''))) return link;
        if (link) link.remove();
        link = doc.createElement('link');
        link.id = STYLE_ID;
        link.rel = 'stylesheet';
        link.href = targetHref;
        (doc.head || doc.documentElement).appendChild(link);
        return link;
    }

    function releaseStyleIfIdle() {
        const link = doc.getElementById(STYLE_ID);
        if (!link) return;
        if (doc.querySelector('.ywcc-root, .ywcc-setting-card')) return;
        link.remove();
    }

    function getModulesSafe() {
        try {
            const fn = deps.getModules;
            if (typeof fn !== 'function') return { modules: [], error: '没有提供模块清单接口' };
            const raw = fn();
            if (!Array.isArray(raw)) return { modules: [], error: '模块清单格式不对' };
            const seen = new Set();
            const modules = [];
            for (const item of raw) {
                if (!item || typeof item !== 'object') continue;
                const id = typeof item.id === 'string' ? item.id.trim() : '';
                if (!id || seen.has(id)) continue;
                const open = typeof item.open === 'function' ? item.open : null;
                const run = typeof item.run === 'function' ? item.run : null;
                /* 显式契约：kind:'action' + run；兼容“没写 kind 但只有 run、没有 open”的旧入口。
                   两者都没有的条目直接不显示 —— 不给空入口。 */
                let kind = item.kind === 'action' ? 'action' : 'module';
                if (item.kind !== 'action' && !open && run) kind = 'action';
                if (kind === 'action' ? !run : !open) continue;
                seen.add(id);
                modules.push({
                    id,
                    label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : id,
                    category: typeof item.category === 'string' && item.category.trim() ? item.category.trim() : '其他',
                    description: typeof item.description === 'string' ? item.description.trim() : '',
                    emoji: typeof item.emoji === 'string' ? item.emoji.trim().slice(0, 8) : '',
                    kind,
                    open: kind === 'module' ? open : null,
                    run: kind === 'action' ? run : null
                });
            }
            return { modules, error: '' };
        } catch (err) {
            console.error('[余小温主控] 读取模块清单失败', err);
            return { modules: [], error: messageOf(err) };
        }
    }

    function registrySigOf(result) {
        if (result.error) return 'error:' + result.error;
        return result.modules.map(function (m) {
            return [m.id, m.label, m.category, m.description, m.emoji, m.kind, m.open ? '1' : '0', m.run ? '1' : '0'].join('\u0001');
        }).join('\u0002');
    }

    function favoriteSigOf(favs, result) {
        return (state.homeSort === 'favorites' ? 'E' : 'N') + '\u0003' + favs.join('\u0002') + '\u0003' + registrySigOf(result);
    }

    function moduleById(id) {
        if (typeof id !== 'string' || !id.trim()) return null;
        const result = getModulesSafe();
        return result.modules.find(function (m) { return m.id === id.trim(); }) || null;
    }

    function currentPresetName() {
        try {
            const fn = deps.getCurrentPreset;
            if (typeof fn !== 'function') return '';
            const value = fn();
            if (value && typeof value === 'object') {
                const name = value.name || value.label || value.title || '';
                return typeof name === 'string' ? name.trim() : '';
            }
            return typeof value === 'string' ? value.trim() : '';
        } catch (err) {
            console.error('[余小温主控] 读取当前预设失败', err);
            return '';
        }
    }

    function settingsObject() {
        try {
            const fn = deps.getSettings;
            if (typeof fn !== 'function') return null;
            const settings = fn();
            return settings && typeof settings === 'object' ? settings : null;
        } catch (err) {
            console.error('[余小温主控] 读取设置失败', err);
            return null;
        }
    }

    function listFrom(settings, key) {
        if (!settings) return [];
        const cc = settings.controlCenter;
        if (cc && typeof cc === 'object' && !Array.isArray(cc) && Array.isArray(cc[key])) {
            return cc[key].filter(function (x) { return typeof x === 'string'; });
        }
        const flat = settings['controlCenter.' + key];
        if (Array.isArray(flat)) return flat.filter(function (x) { return typeof x === 'string'; });
        return [];
    }

    function setListOn(settings, key, list) {
        if (!settings) return false;
        try {
            let cc = settings.controlCenter;
            if (!cc || typeof cc !== 'object' || Array.isArray(cc)) {
                cc = {};
                settings.controlCenter = cc;
            }
            cc[key] = list;
            return true;
        } catch (err) {
            console.error('[余小温主控] 写入设置键失败', key, err);
            return false;
        }
    }

    function sameList(a, b) {
        if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
        return true;
    }

    function ccPref(key, fallback) {
        const settings = settingsObject();
        const cc = settings && settings.controlCenter && typeof settings.controlCenter === 'object' ? settings.controlCenter : null;
        if (!cc || !Object.prototype.hasOwnProperty.call(cc, key)) return fallback;
        return cc[key];
    }

    function setCcPref(key, value) {
        const settings = settingsObject();
        if (!settings) return false;
        try {
            let cc = settings.controlCenter;
            if (!cc || typeof cc !== 'object' || Array.isArray(cc)) {
                cc = {};
                settings.controlCenter = cc;
            }
            cc[key] = value;
            persist();
            return true;
        } catch (err) {
            console.error('[余小温主控] 写入外观设置失败', key, err);
            return false;
        }
    }

    function getSkin() {
        const raw = ccPref('skin', 'B');
        return raw === 'N' || raw === 'C' ? raw : 'B';
    }

    function isWideMode() {
        return ccPref('wide', false) === true;
    }

    function isCollapsed(boxId) {
        const map = ccPref('collapsed', null);
        return !!(map && typeof map === 'object' && map[boxId] === true);
    }

    function setCollapsed(boxId, collapsed) {
        const cur = ccPref('collapsed', null);
        const next = Object.assign({}, cur && typeof cur === 'object' && !Array.isArray(cur) ? cur : {});
        next[boxId] = !!collapsed;
        setCcPref('collapsed', next);
    }

    function getOrbitTopIds() {
        const saved = ccPref('orbitTop', null);
        if (Array.isArray(saved)) {
            const clean = saved.filter(function (x) { return typeof x === 'string' && x.trim(); });
            const ver = Number(ccPref('orbitTopVer', 0)) || 0;
            if (ver < 2 && sameList(clean, LEGACY_ORBIT_TOP)) {
                return DEFAULT_ORBIT_TOP.slice();
            }
            return clean;
        }
        return DEFAULT_ORBIT_TOP.slice();
    }

    function toggleOrbitPin(hubKey) {
        const cur = getOrbitTopIds();
        const idx = cur.indexOf(hubKey);
        const next = idx >= 0
            ? cur.filter(function (k) { return k !== hubKey; })
            : cur.concat([hubKey]);
        setCcPref('orbitTopVer', 2);
        setCcPref('orbitTop', next);
        state.orbitSig = '';
        renderHomeOrbit();
        return idx < 0;
    }

    function getTempMutedMap() {
        const raw = ccPref('tempMuted', null);
        return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    }

    function setTempMutedEntry(groupId, snapshot) {
        const cur = getTempMutedMap();
        const next = Object.assign({}, cur);
        if (snapshot) next[groupId] = snapshot;
        else delete next[groupId];
        setCcPref('tempMuted', next);
    }

    function getOrbitOrder() {
        const saved = ccPref('orbitOrder', null);
        if (Array.isArray(saved) && saved.length) {
            return saved.filter(function (x) { return typeof x === 'string' && x.trim(); });
        }
        return ORBIT_ORDER.slice();
    }

    function getOrbitMoreExpanded() {
        return !!ccPref('orbitMoreExpanded', false);
    }

    function setOrbitMoreExpanded(expanded) {
        setCcPref('orbitMoreExpanded', !!expanded);
    }

    function getOrbitCompactLimit() {
        const raw = Number(ccPref('orbitCompactLimit', 4));
        if (!Number.isFinite(raw) || raw < 1) return 4;
        return Math.max(1, Math.min(24, Math.floor(raw)));
    }

    function setOrbitCompactLimit(limit) {
        const n = Math.max(1, Math.min(24, Math.floor(Number(limit) || 4)));
        setCcPref('orbitCompactLimit', n);
    }

    function getToolboxExpanded() {
        return !!ccPref('toolboxExpanded', false);
    }

    function setToolboxExpanded(expanded) {
        setCcPref('toolboxExpanded', !!expanded);
    }

    function getToolboxOrder() {
        const saved = ccPref('toolboxOrder', null);
        if (Array.isArray(saved) && saved.length) {
            return saved.filter(function (x) { return typeof x === 'string' && x.trim(); });
        }
        return TOOLBOX_ORDER.slice();
    }

    function getQuickActionOrder() {
        const saved = ccPref('quickActionOrder', null);
        if (Array.isArray(saved) && saved.length) {
            return saved.filter(function (x) { return typeof x === 'string' && x.trim(); });
        }
        return HOME_QUICK_ACTION_ORDER.slice();
    }

    function getHiddenQuickActions() {
        const saved = ccPref('hiddenQuickActions', null);
        if (!Array.isArray(saved)) return new Set();
        return new Set(saved.filter(function (x) { return typeof x === 'string' && x.trim(); }));
    }

    function toggleQuickActionHidden(actId) {
        const set = getHiddenQuickActions();
        if (set.has(actId)) set.delete(actId);
        else set.add(actId);
        setCcPref('hiddenQuickActions', Array.from(set));
        if (state.page === 'home') renderHomeToolbox();
    }

    function getPresetLayout() {
        const raw = ccPref('presetLayout', null);
        const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
        return {
            cols: obj.cols === '1' || obj.cols === '2' ? obj.cols : 'auto',
            tabOrder: Array.isArray(obj.tabOrder) ? obj.tabOrder.slice() : [],
            hiddenTabs: Array.isArray(obj.hiddenTabs) ? obj.hiddenTabs.slice() : [],
            groupOrder: obj.groupOrder && typeof obj.groupOrder === 'object' && !Array.isArray(obj.groupOrder) ? Object.assign({}, obj.groupOrder) : {},
            hiddenGroups: Array.isArray(obj.hiddenGroups) ? obj.hiddenGroups.slice() : [],
            itemOrder: obj.itemOrder && typeof obj.itemOrder === 'object' && !Array.isArray(obj.itemOrder) ? Object.assign({}, obj.itemOrder) : {},
            hiddenItems: Array.isArray(obj.hiddenItems) ? obj.hiddenItems.slice() : [],
            customTabItems: obj.customTabItems && typeof obj.customTabItems === 'object' && !Array.isArray(obj.customTabItems) ? Object.assign({}, obj.customTabItems) : {}
        };
    }

    function patchPresetLayout(mutator) {
        const lay = getPresetLayout();
        mutator(lay);
        setCcPref('presetLayout', lay);
        state.presetCatSig = '';
        renderHomePresetDirect();
    }

    function moveArrayItem(arr, fromKey, toKey) {
        const next = arr.slice();
        const fi = next.indexOf(fromKey);
        const ti = next.indexOf(toKey);
        if (fi < 0 || ti < 0 || fi === ti) return null;
        const [moved] = next.splice(fi, 1);
        next.splice(ti, 0, moved);
        return next;
    }

    /* 通用指针+触摸拖拽排序（桌面鼠标与手机触摸均丝滑，仅在把手/编辑态元素上生效，绝不破坏页面正常滚动） */
    function bindDragReorder(container, itemSelector, keyAttr, getKeys, onReorder, opts) {
        opts = opts || {};
        const handleSelector = opts.handleSelector || '';
        Array.from(container.querySelectorAll(itemSelector)).forEach(function (el) {
            const key = el.getAttribute(keyAttr);
            if (!key) return;
            const handle = handleSelector ? (el.querySelector(handleSelector) || el) : el;
            handle.addEventListener('pointerdown', function (ev) {
                if (ev.button !== undefined && ev.button !== 0) return;
                if (ev.target && ev.target.closest && ev.target.closest('[data-ywcc-nodrag], .ywcc-orbit-pin, .ywcc-eye-badge, .ywcc-tab-eye, .ywcc-tab-ren')) return;
                const startX = ev.clientX;
                const startY = ev.clientY;
                let active = false;
                let currentTarget = null;
                let lastTargetKey = '';
                const clearHover = function () {
                    if (currentTarget) {
                        currentTarget.classList.remove('is-drop-target');
                        currentTarget = null;
                    }
                };
                const onMove = function (mv) {
                    if (!active) {
                        if (Math.hypot(mv.clientX - startX, mv.clientY - startY) < 5) return;
                        active = true;
                        el.classList.add('is-dragging');
                        container.classList.add('is-drag-active');
                    }
                    mv.preventDefault();
                    const hit = doc.elementFromPoint(mv.clientX, mv.clientY);
                    const cand = hit && hit.closest ? hit.closest(itemSelector) : null;
                    if (cand && container.contains(cand) && cand !== el) {
                        const tk = cand.getAttribute(keyAttr);
                        if (tk && tk !== key) {
                            if (currentTarget !== cand) {
                                clearHover();
                                currentTarget = cand;
                                currentTarget.classList.add('is-drop-target');
                            }
                            lastTargetKey = tk;
                            return;
                        }
                    }
                    clearHover();
                    lastTargetKey = '';
                };
                const cleanup = function () {
                    win.removeEventListener('pointermove', onMove, true);
                    win.removeEventListener('pointerup', onUp, true);
                    win.removeEventListener('pointercancel', onCancel, true);
                    el.classList.remove('is-dragging');
                    container.classList.remove('is-drag-active');
                    clearHover();
                };
                const onUp = function () {
                    const wasActive = active;
                    const dropKey = lastTargetKey;
                    cleanup();
                    if (wasActive && dropKey && dropKey !== key) {
                        const cur = getKeys();
                        const next = moveArrayItem(cur, key, dropKey);
                        if (next) onReorder(next);
                        // 拖拽完成后屏蔽紧随其后的 click，防止误触弹窗
                        const swallow = function (ce) { ce.preventDefault(); ce.stopPropagation(); };
                        container.addEventListener('click', swallow, true);
                        win.setTimeout(function () { container.removeEventListener('click', swallow, true); }, 80);
                    }
                };
                const onCancel = function () { cleanup(); };
                win.addEventListener('pointermove', onMove, true);
                win.addEventListener('pointerup', onUp, true);
                win.addEventListener('pointercancel', onCancel, true);
            });
        });
    }

    function getHiddenModules() {
        const saved = ccPref('hiddenModules', null);
        if (!Array.isArray(saved)) return new Set();
        return new Set(saved.filter(function (x) { return typeof x === 'string' && x.trim(); }));
    }

    function toggleModuleHidden(modId) {
        const set = getHiddenModules();
        if (set.has(modId)) set.delete(modId);
        else set.add(modId);
        setCcPref('hiddenModules', Array.from(set));
        if (state.page === 'home') renderHomeToolbox();
    }

    function syncSkin() {
        const skin = getSkin();
        const wide = isWideMode() ? '1' : '0';
        if (state.root) {
            state.root.dataset.ywccSkin = skin;
            state.root.dataset.ywccWide = wide;
        }
        state.settingsMounts.forEach(function (entry) {
            if (entry.card) entry.card.dataset.ywccSkin = skin;
        });
        const dlgHost = doc.getElementById('yws-dlg-host');
        if (dlgHost && state.root && state.root.classList.contains('ywcc-is-open')) {
            dlgHost.dataset.ywccSkin = skin;
            dlgHost.dataset.ywccTheme = state.theme;
        }
        try { win.dispatchEvent(new CustomEvent('ywcc:theme')); } catch (err) { /* ignore */ }
    }

    /* 宿主两种保存语义：
       - saveSettingsNow：立即保存（index.js 传 ST 真实 saveSettings），刷新前不丢；
       - saveSettings：ST 的 saveSettingsDebounced（1000ms 自定义 debounce，无 flush），作为兜底。
       只调用一个，且都不带参数（宿主签名是 loopCounter）。 */
    function persist(onFailure) {
        const save = typeof deps.saveSettingsNow === 'function'
            ? deps.saveSettingsNow
            : (typeof deps.saveSettings === 'function' ? deps.saveSettings : null);
        if (!save) {
            if (typeof onFailure === 'function') onFailure(new Error('没有可用的保存接口'));
            return false;
        }
        let ret;
        try {
            ret = save();
        } catch (err) {
            console.error('[余小温主控] 保存设置失败', err);
            if (typeof onFailure === 'function') onFailure(err);
            return false;
        }
        /* 有的宿主用同步 false 表示没保存成功（不是 Promise），不能当成功放过去。 */
        if (ret === false) {
            if (typeof onFailure === 'function') onFailure(new Error('保存接口返回失败'));
            return false;
        }
        if (ret && typeof ret.then === 'function') {
            /* Promise 也可能 resolve(false) 表示没保存成功，不能只看 reject。 */
            ret.then(function (value) {
                if (value !== false) return;
                const err = new Error('保存接口返回失败');
                console.error('[余小温主控] 保存设置失败', err);
                if (typeof onFailure === 'function') onFailure(err);
            }, function (err) {
                console.error('[余小温主控] 保存设置失败', err);
                if (typeof onFailure === 'function') onFailure(err);
            });
        }
        return true;
    }

    function flash(text) {
        if (!state.toastEl || !text) return;
        state.toastEl.textContent = text;
        state.toastEl.classList.add('is-show');
        clearTimeout(state.toastTimer);
        state.toastTimer = win.setTimeout(function () {
            if (state.toastEl) state.toastEl.classList.remove('is-show');
        }, 2600);
    }

    function noteCard(title, detail, opts) {
        opts = opts || {};
        const box = H('div', 'ywcc-note' + (opts.error ? ' is-error' : ''));
        if (title) box.appendChild(H('strong', '', title));
        if (detail) box.appendChild(H('p', 'ywcc-note-text', detail));
        if (opts.actionLabel && typeof opts.onAction === 'function') {
            const btn = H('button', 'ywcc-btn ywcc-btn-ghost', opts.actionLabel);
            btn.type = 'button';
            btn.addEventListener('click', opts.onAction);
            box.appendChild(btn);
        }
        return box;
    }

    function normalizeCleanup(ret) {
        if (typeof ret === 'function') return ret;
        if (Array.isArray(ret)) {
            const list = ret.map(normalizeCleanup).filter(Boolean);
            if (!list.length) return null;
            return function () {
                list.forEach(function (fn) {
                    try { fn(); } catch (err) { /* 单个清理失败不影响其它 */ }
                });
            };
        }
        if (ret && typeof ret === 'object') {
            /* companion.mountSettings 返回 { section, controls, sync, destroy }；
               destroy 必须优先，否则对象被当成“没有清理” ⇒ settings 面板残留。 */
            if (typeof ret.destroy === 'function') {
                return function () { ret.destroy(); };
            }
            if (typeof ret.cleanup === 'function') {
                return function () { ret.cleanup(); };
            }
        }
        return null;
    }

    function parseColor(raw) {
        const text = String(raw || '').trim();
        let match = text.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
        if (match) return [Number(match[1]), Number(match[2]), Number(match[3])];
        match = text.match(/^#([0-9a-f]{3,8})$/i);
        if (match) {
            let hex = match[1];
            if (hex.length === 3 || hex.length === 4) {
                hex = hex.slice(0, 3).split('').map(function (c) { return c + c; }).join('');
            }
            if (hex.length >= 6) {
                return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
            }
        }
        return null;
    }

    function luminance(rgb) {
        if (!rgb) return 0.5;
        return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    }

    function detectTheme() {
        const body = doc.body;
        const html = doc.documentElement;
        function attrDark(el) {
            if (!el || !el.getAttribute) return false;
            return el.getAttribute('data-theme') === 'dark' ||
                el.getAttribute('data-theme-mode') === 'dark' ||
                (el.classList && el.classList.contains('dark'));
        }
        if (attrDark(body) || attrDark(html)) return 'dark';
        const probe = body || html;
        let bodyColor = null;
        let tint = null;
        try {
            const cs = win.getComputedStyle(probe);
            bodyColor = parseColor(cs.getPropertyValue('--SmartThemeBodyColor'));
            tint = parseColor(cs.getPropertyValue('--SmartThemeBlurTintColor'));
        } catch (err) { /* 读不到主题变量时按浅色 */ }
        if (bodyColor && luminance(bodyColor) > 0.58) return 'dark';
        if (bodyColor && luminance(bodyColor) <= 0.58) return 'light';
        if (tint && luminance(tint) < 0.42) return 'dark';
        if (tint && luminance(tint) >= 0.42) return 'light';
        try {
            if (typeof win.matchMedia === 'function' && win.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
        } catch (err) { /* 忽略 */ }
        return 'light';
    }

    function ensureThemeDefaultLightMigration() {
        const settings = settingsObject();
        if (!settings) return;
        try {
            let cc = settings.controlCenter;
            if (!cc || typeof cc !== 'object' || Array.isArray(cc)) {
                cc = {};
                settings.controlCenter = cc;
            }
            if (cc.themeDefaultLightMigratedV1 === true) return;
            cc.themeMode = 'light';
            cc.themeDefaultLightMigratedV1 = true;
            persist();
        } catch (err) { /* 忽略迁移写入失败 */ }
    }

    function getThemeMode() {
        ensureThemeDefaultLightMigration();
        const v = String(ccPref('themeMode', 'light') || 'light');
        return v === 'dark' || v === 'auto' ? v : 'light';
    }

    function resolveTheme() {
        const mode = getThemeMode();
        if (mode === 'light' || mode === 'dark') return mode;
        return detectTheme();
    }

    function syncTheme() {
        state.theme = resolveTheme();
        if (state.root) state.root.dataset.ywccTheme = state.theme;
        state.settingsMounts.forEach(function (entry) {
            if (entry.card) entry.card.dataset.ywccTheme = state.theme;
        });
        syncSkin();
    }

    function startThemeWatch() {
        if (state.observer || typeof win.MutationObserver !== 'function') return;
        const changed = rootThemeChanged(doc.documentElement);
        const schedule = function (records) {
            const rootChanged = changed();
            if (!rootChanged && records.every(r => r.target === doc.documentElement && r.attributeName === 'style')) return;
            clearTimeout(state.themeTimer);
            state.themeTimer = win.setTimeout(syncTheme, 120);
        };
        const observer = new win.MutationObserver(schedule);
        if (doc.documentElement) {
            observer.observe(doc.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-theme', 'data-theme-mode'] });
        }
        if (doc.body) {
            observer.observe(doc.body, { attributes: true, attributeFilter: ['style', 'class', 'data-theme', 'data-theme-mode'] });
        }
        if (doc.head) {
            observer.observe(doc.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'media', 'disabled'] });
        }
        state.observer = observer;
    }

    function isMobile() {
        try {
            if (typeof win.matchMedia === 'function') return win.matchMedia(MOBILE_QUERY).matches;
        } catch (err) { /* 忽略 */ }
        return (win.innerWidth || 0) <= 720;
    }

    function toolboxCompactLimit() {
        return (isWideMode() && !isMobile()) ? 6 : 4;
    }

    function syncViewport() {
        if (!state.root) return;
        const vv = win.visualViewport;
        if (!isMobile() || !vv) {
            state.root.style.removeProperty('--ywcc-vvh');
            state.root.style.removeProperty('--ywcc-vvtop');
            return;
        }
        state.root.style.setProperty('--ywcc-vvh', Math.max(240, Math.round(vv.height)) + 'px');
        state.root.style.setProperty('--ywcc-vvtop', Math.max(0, Math.round(vv.offsetTop)) + 'px');
    }

    function buildShell() {
        if (state.built || state.disposed) return;
        ensureStyle();
        syncTheme();
        const old = doc.getElementById(ROOT_ID);
        if (old && old !== state.root) old.remove();

        const root = H('div', 'ywcc-root');
        root.id = ROOT_ID;
        root.tabIndex = -1;
        // Closed shell stays mounted for transitions, but must not advertise an active dialog.
        root.setAttribute('aria-label', '余温总控台');
        root.setAttribute('aria-labelledby', 'ywcc-title');
        root.setAttribute('aria-hidden', 'true');
        root.dataset.ywccTheme = state.theme;
        root.dataset.ywccSkin = getSkin();
        root.dataset.ywccWide = isWideMode() ? '1' : '0';
        try { root.inert = true; } catch (err) { /* 老浏览器忽略 */ }

        const panel = H('div', 'ywcc-panel');

        const head = H('header', 'ywcc-head');
        head.dataset.ywccDrag = '1';
        const backBtn = iconButton('back', '返回首页', 'ywcc-back');
        backBtn.hidden = true;
        const mark = H('span', 'ywcc-mark');
        mark.setAttribute('aria-hidden', 'true');
        mark.innerHTML = ICONS.flame;
        const headText = H('div', 'ywcc-head-text');
        const title = H('h2', 'ywcc-title', '余温总控台');
        title.id = 'ywcc-title';
        const sub = H('p', 'ywcc-sub', '');
        headText.append(title, sub);
        /* 当前页的标题栏操作，切页时清空。 */
        const headTools = H('div', 'ywcc-head-tools');
        headTools.setAttribute('data-ywcc-head-tools', '');
        headTools.setAttribute('data-ywcc-nodrag', '');
        const topStoreBtn = H('button', 'ywcc-top-pill ywcc-top-store');
        topStoreBtn.type = 'button';
        topStoreBtn.setAttribute('data-ywcc-nodrag', '');
        topStoreBtn.setAttribute('data-ywcc-top-store', '1');
        topStoreBtn.title = '打开条目商店';
        topStoreBtn.setAttribute('aria-label', '打开条目商店');
        topStoreBtn.append(icon('cart', 'ywcc-top-ico'), H('span', 'ywcc-top-label', '商店'), H('span', 'ywcc-top-dot'));
        const topSettingsBtn = iconButton('settings', '外观与全局设置', 'ywcc-top-settings');
        topSettingsBtn.setAttribute('data-ywcc-nodrag', '');
        topSettingsBtn.setAttribute('data-ywcc-top-settings', '1');
        const closeBtn = iconButton('close', '关闭统一总控台', 'ywcc-close');
        head.append(backBtn, mark, headText, headTools, topStoreBtn, topSettingsBtn, closeBtn);

        const body = H('div', 'ywcc-body');
        const scroll = H('div', 'ywcc-scroll');
        scroll.tabIndex = -1;
        const pageEl = H('div', 'ywcc-page-root');
        scroll.appendChild(pageEl);
        body.appendChild(scroll);

        const nav = H('nav', 'ywcc-nav');
        nav.hidden = true;
        nav.setAttribute('aria-label', '总控台分页');
        const navButtons = [];
        NAV_ITEMS.forEach(function (item) {
            const btn = H('button', 'ywcc-nav-item');
            btn.type = 'button';
            btn.dataset.ywccNav = item.page;
            btn.appendChild(icon(item.icon));
            btn.appendChild(H('span', '', item.label));
            btn.addEventListener('click', function () {
                if (item.page === 'modules' && state.page === 'modules' && state.moduleId) open('modules');
                else open(item.page);
            });
            nav.appendChild(btn);
            navButtons.push(btn);
        });

        const toast = H('div', 'ywcc-toast');
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');

        panel.append(head, body, nav, toast);
        root.appendChild(panel);
        (doc.body || doc.documentElement).appendChild(root);

        state.root = root;
        state.panel = panel;
        state.head = head;
        state.markEl = mark;
        state.titleEl = title;
        state.subEl = sub;
        state.backBtn = backBtn;
        state.topStoreBtn = topStoreBtn;
        state.topSettingsBtn = topSettingsBtn;
        state.closeBtn = closeBtn;
        state.headerHost = headTools;
        state.scrollEl = scroll;
        state.pageEl = pageEl;
        state.navEl = nav;
        state.toastEl = toast;
        state.navButtons = navButtons;

        backBtn.addEventListener('click', goBack);
        topStoreBtn.addEventListener('click', openOfficialStoreFromHome);
        topSettingsBtn.addEventListener('click', function () {
            if (state.page === 'settings') open('home');
            else open('settings');
        });
        closeBtn.addEventListener('click', function () { closeInternal(false); });
        const onEscKey = function (ev) {
            if (ev.key === 'Escape' && state.radialOverlay) {
                ev.preventDefault();
                ev.stopPropagation();
                closeRadialOrbit();
            } else if (ev.key === 'Escape' && state.open) {
                scheduleBackGuardSync(false);
            }
        };
        doc.addEventListener('keydown', onEscKey, true);
        state.escCleanup = function () { doc.removeEventListener('keydown', onEscKey, true); };
        const onDocBackGuardClick = function () {
            if (!state.open || state.disposed || state.backGuardInPopstate) return;
            scheduleBackGuardSync(true);
        };
        win.addEventListener('popstate', onPopState);
        doc.addEventListener('click', onDocBackGuardClick, true);
        state.backGuardCleanup = function () {
            win.removeEventListener('popstate', onPopState);
            doc.removeEventListener('click', onDocBackGuardClick, true);
            stopBackGuardModalObserver();
        };
        /* ST 的抽屉自动收起是 document 冒泡阶段的 click（script.js:12181）。
           在根节点截住冒泡：模块卡片自己的 click 仍先跑完，只是不再传给 document。
           不 capture、不 preventDefault，输入/滚动完全不受影响。 */
        root.addEventListener('click', function (ev) {
            ev.stopPropagation();
        });
        root.addEventListener('mousedown', function (ev) { ev.stopPropagation(); });
        root.addEventListener('touchstart', function (ev) { ev.stopPropagation(); }, { passive: true });
        /* 原卡/菜单手风琴：只在用户明确点 summary 把卡片打开后，把这张卡的标题滚到滚动区顶部。
           刷新、程序改 open、收起都不滚。预设页的手风琴由 PC 自己处理，这里只认 details.kimi-card。 */
        root.addEventListener('click', onAccordionClick);
        scroll.addEventListener('scroll', onScroll, { passive: true });
        scroll.addEventListener('focusin', scheduleActiveVisible);
        head.addEventListener('pointerdown', onDragStart);
        win.addEventListener('resize', onViewportChange);
        win.addEventListener('orientationchange', onViewportChange);

        const vv = win.visualViewport;
        if (vv && typeof vv.addEventListener === 'function') {
            vv.addEventListener('resize', onViewportChange);
            vv.addEventListener('scroll', onViewportChange);
            state.vv = vv;
        }
        startThemeWatch();
        state.built = true;
    }

    function onScroll() {
        if (!state.open || !state.scrollEl) return;
        state.scroll.set(pageKey(), state.scrollEl.scrollTop);
    }

    function onAccordionClick(ev) {
        const target = ev.target;
        const summary = target && target.closest ? target.closest('details.kimi-card > summary') : null;
        if (!summary || !state.root) return;
        /* summary 里的按钮/输入有自己的动作，点了不当作“切组”。 */
        if (target.closest('button, a, input, select, textarea')) return;
        const details = summary.parentElement;
        if (!details || details.tagName !== 'DETAILS') return;
        const wasOpen = !!details.open;
        /* 浏览器默认开合在 click 之后执行，这里等一帧再看是不是真的被用户打开了。 */
        win.setTimeout(function () {
            if (!state.open || !details.isConnected || !details.open || wasOpen) return;
            scrollDetailsToTop(details);
        }, 0);
    }

    function scrollDetailsToTop(details) {
        if (!state.scrollEl || !details) return;
        const head = details.querySelector(':scope > summary') || details;
        const box = state.scrollEl.getBoundingClientRect();
        const rect = head.getBoundingClientRect();
        const delta = rect.top - box.top;
        if (Math.abs(delta) < 2) return;
        state.scrollEl.scrollTop = Math.max(0, state.scrollEl.scrollTop + delta);
    }

    function pageKey() {
        return state.page === 'modules' && state.moduleId ? 'modules#' + state.moduleId : state.page;
    }

    function saveScroll() {
        if (!state.scrollEl) return;
        state.scroll.set(pageKey(), state.scrollEl.scrollTop);
    }

    function restoreScroll(key) {
        if (!state.scrollEl) return;
        const top = state.scroll.get(key) || 0;
        state.scrollEl.scrollTop = top;
        const raf = typeof win.requestAnimationFrame === 'function'
            ? win.requestAnimationFrame
            : function (cb) { return win.setTimeout(cb, 0); };
        raf(function () {
            if (!state.scrollEl || pageKey() !== key) return;
            if (state.scrollEl.scrollTop !== top) state.scrollEl.scrollTop = top;
        });
    }

    function releasePage() {
        closeRadialOrbit({ replace: true });
        const cleanup = state.pageCleanup;
        state.pageCleanup = null;
        if (cleanup) {
            try { cleanup(); } catch (err) {
                console.error('[余小温主控] 页面清理失败', err);
            }
        }
        if (state.pageEl) state.pageEl.replaceChildren();
    }

    function normalizeTarget(page, moduleId) {
        let targetPage = typeof page === 'string' ? page : 'home';
        let targetModule = typeof moduleId === 'string' && moduleId.trim() ? moduleId.trim() : null;
        if (PAGE_IDS.indexOf(targetPage) < 0) targetPage = 'home';
        if (targetModule) targetPage = 'modules';
        return { page: targetPage, moduleId: targetPage === 'modules' ? targetModule : null };
    }

    function navigate(page, moduleId) {
        const same = page === state.page && moduleId === state.moduleId;
        if (same && state.pageEl && state.pageEl.firstChild) {
            updateChrome();
            return;
        }
        // 关闭后页面已经卸载，空容器的滚动位置不能覆盖关闭前的记录。
        if (state.pageEl?.firstChild) saveScroll();
        releasePage();
        /* 离开预设页就退出钉选；headerHost 只属于 full 预设挂载，切页时清掉 PC 残留节点。 */
        if (page !== 'preset') state.pinMode = false;
        if (page !== 'home') state.homeSort = '';
        if (state.headerHost) state.headerHost.replaceChildren();
        state.page = page;
        state.moduleId = moduleId || null;
        renderPage();
        updateChrome();
    }

    function markOpen() {
        if (state.open) return false;
        state.open = true;
        state.lastFocus = doc.activeElement;
        state.root.classList.add('ywcc-is-open');
        state.root.setAttribute('role', 'dialog');
        state.root.setAttribute('aria-modal', 'false');
        state.root.setAttribute('aria-hidden', 'false');
        try { state.root.inert = false; } catch (err) { /* 忽略 */ }
        syncViewport();
        syncTheme();
        return true;
    }

    /* 模块详情的来源：首页收藏/最近进入 ⇒ 返回首页；工具箱列表进入 ⇒ 返回列表。
       面板未打开时的外部 open(moduleId) 按首页来源处理，避免沿用上次残留。 */
    function moduleOriginFor(wasOpen, previousPage, previousModule) {
        if (!wasOpen) return 'home';
        if (previousPage === 'modules') {
            if (!previousModule) return 'modules';
            return state.moduleOrigin === 'home' ? 'home' : 'modules';
        }
        return 'home';
    }

    /* ---------- 移动端手势后退 / 返回键历史栈接管（有界 0..4 层，不改 URL、不污染宿主 state） ---------- */
    const EXT_MODAL_PERSISTENT_IDS = ['ywpu-root', 'ywpu-sheet', 'ywpu-cmp', 'ywpu-patch', 'yws-dlg-host'];

    function findOpenExtensionDialog() {
        const hTitle = doc.getElementById('yw-history-title');
        if (hTitle) {
            const dlg = hTitle.closest('dialog');
            if (dlg && dlg.open) return { dlg: dlg, kind: 'history' };
        }
        const openDlgs = doc.querySelectorAll('dialog[open]');
        for (let i = openDlgs.length - 1; i >= 0; i--) {
            const d = openDlgs[i];
            const tag = (d.id || '') + ' ' + (typeof d.className === 'string' ? d.className : '');
            if (/(?:^|[\s_-])(?:yw|kimi)/i.test(tag)) return { dlg: d, kind: 'ext' };
        }
        return null;
    }

    function hasSecondaryUpdaterModal() {
        return !!(doc.querySelector('#ywpu-sheet.ywpu-open, #ywpu-cmp.ywpu-open'));
    }

    function hasPrimaryExternalModal() {
        if (doc.querySelector('#yw_inline_ins_wi, #yw_inline_ins_ask')) return true;
        if (doc.querySelector('#ywpu-patch.ywpu-open, #ywpu-root.ywpu-open')) return true;
        if (doc.querySelector('#yws-dlg-host .yws-modal')) return true;
        if (doc.getElementById('kimi_scheme_editor')) return true;
        if (doc.getElementById('yw-full-preview-overlay')) return true;
        if (doc.querySelector('.kimi-cline-overlay')) return true;
        if (findOpenExtensionDialog()) return true;
        return false;
    }

    function externalModalLayerCount() {
        const secondary = hasSecondaryUpdaterModal();
        const primary = hasPrimaryExternalModal();
        if (secondary && primary) return 2;
        return (secondary || primary) ? 1 : 0;
    }

    function isApologyTipsOpen() {
        const card = state.root ? state.root.querySelector('#ywcc-apology-tips') : null;
        return !!(card && !card.hidden);
    }

    function hasHomeSubMode() {
        return state.page === 'home' && !!(
            isApologyTipsOpen()
            || state.presetSearchOpen
            || state.toolboxEditOpen
            || state.presetEditMode
            || state.orbitExtraOpen
        );
    }

    function desiredBackDepth() {
        if (!state.open) return 0;
        let depth = 1;
        if (!state.backGuardDirectEntry && (state.page !== 'home' || hasHomeSubMode())) depth += 1;
        if (state.radialOverlay) depth += 1;
        depth += externalModalLayerCount();
        return Math.min(4, depth);
    }

    function readBackGuard(st) {
        const g = st && typeof st === 'object' ? st.__ywccGuard : null;
        if (!g || typeof g !== 'object' || g.sid !== state.backGuardSid) return 0;
        const d = Number(g.depth);
        return Number.isInteger(d) && d > 0 ? d : 0;
    }

    function buildGuardState(depth) {
        let cur = null;
        try { cur = win.history && win.history.state; } catch (e) { cur = null; }
        if (depth <= 0) {
            if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
                const rest = Object.assign({}, cur);
                delete rest.__ywccGuard;
                if (Object.keys(rest).length > 0) return rest;
            }
            return state.backGuardBaseState;
        }
        const next = cur && typeof cur === 'object' && !Array.isArray(cur)
            ? Object.assign({}, cur)
            : {};
        next.__ywccGuard = { sid: state.backGuardSid, depth: depth };
        return next;
    }

    function markBackGuardPushedThisTick() {
        state.backGuardPushInTick = true;
        clearTimeout(state.backGuardPushTickTimer);
        state.backGuardPushTickTimer = setTimeout(function () {
            state.backGuardPushInTick = false;
            state.backGuardPushTickTimer = 0;
        }, 0);
    }

    function stopBackGuardModalObserver() {
        if (state.backGuardModalObs) {
            try { state.backGuardModalObs.disconnect(); } catch (_) { /* 忽略 */ }
            state.backGuardModalObs = null;
        }
        if (state.backGuardHostObs && state.backGuardHostObs.length) {
            for (const o of state.backGuardHostObs) {
                try { o.disconnect(); } catch (_) { /* 忽略 */ }
            }
            state.backGuardHostObs = [];
        }
    }

    function attachHostModalObservers() {
        if (!win.MutationObserver || !state.open || state.disposed) return;
        for (const o of state.backGuardHostObs) {
            try { o.disconnect(); } catch (_) { /* 忽略 */ }
        }
        state.backGuardHostObs = [];
        const onMut = function () {
            if (!state.open || state.disposed) return;
            syncBackGuardDepth({ allowPush: true });
        };
        for (const id of EXT_MODAL_PERSISTENT_IDS) {
            const el = doc.getElementById(id);
            if (!el) continue;
            const obs = new win.MutationObserver(onMut);
            if (id === 'yws-dlg-host') obs.observe(el, { childList: true });
            else obs.observe(el, { attributes: true, attributeFilter: ['class'] });
            state.backGuardHostObs.push(obs);
        }
        const openDlgs = doc.querySelectorAll('dialog');
        for (const d of openDlgs) {
            const tag = (d.id || '') + ' ' + (typeof d.className === 'string' ? d.className : '') + ' ' + (d.querySelector('#yw-history-title') ? 'yw' : '');
            if (!/(?:^|[\s_-])(?:yw|kimi)/i.test(tag)) continue;
            const obs = new win.MutationObserver(onMut);
            obs.observe(d, { attributes: true, attributeFilter: ['open'] });
            state.backGuardHostObs.push(obs);
        }
    }

    function startBackGuardModalObserver() {
        stopBackGuardModalObserver();
        if (!win.MutationObserver || !doc.body || !state.open || state.disposed) return;
        attachHostModalObservers();
        const bodyObs = new win.MutationObserver(function () {
            if (!state.open || state.disposed) return;
            attachHostModalObservers();
            syncBackGuardDepth({ allowPush: true });
        });
        bodyObs.observe(doc.body, { childList: true });
        state.backGuardModalObs = bodyObs;
    }

    function syncBackGuardDepth(opts) {
        if (state.disposed || !win || !win.history || typeof win.history.pushState !== 'function') return;
        const allowPush = !opts || opts.allowPush !== false;
        const forceSingleTick = !!(opts && opts.ignoreTickLock);
        const desired = desiredBackDepth();
        if (state.backGuardUnwinding > 0) return;

        let current = 0;
        try { current = readBackGuard(win.history.state); } catch (e) { current = 0; }
        state.backGuardLastDepth = current;
        if (desired === current) return;

        if (desired > current) {
            if (!allowPush) return;
            if (!forceSingleTick && state.backGuardPushInTick) return;
            const nextDepth = current + 1;
            try {
                win.history.pushState(buildGuardState(nextDepth), '');
                state.backGuardLastDepth = nextDepth;
                state.backGuardHash = win.location ? win.location.hash : '';
                markBackGuardPushedThisTick();
            } catch (err) {
                try {
                    win.history.pushState({ __ywccGuard: { sid: state.backGuardSid, depth: nextDepth } }, '');
                    state.backGuardLastDepth = nextDepth;
                    state.backGuardHash = win.location ? win.location.hash : '';
                    markBackGuardPushedThisTick();
                } catch (_) { /* 忽略受限沙盒 */ }
            }
            return;
        }

        const delta = current - desired;
        if (delta > 0 && typeof win.history.go === 'function') {
            state.backGuardUnwinding += 1;
            clearTimeout(state.backGuardUnwindTimer);
            /* P0-1：兜底定时器仅负责复位卡死标记并同步深度快照，绝不重发二次 history.go 导致超退离开酒馆。 */
            state.backGuardUnwindTimer = setTimeout(function () {
                state.backGuardUnwinding = 0;
                state.backGuardUnwindTimer = 0;
                try { state.backGuardLastDepth = readBackGuard(win.history.state); } catch (_) { state.backGuardLastDepth = 0; }
            }, 1000);
            try {
                win.history.go(-delta);
            } catch (err) {
                state.backGuardUnwinding = Math.max(0, state.backGuardUnwinding - 1);
            }
        }
    }

    function scheduleBackGuardSync(withDelayedCheck) {
        if (state.disposed) return;
        Promise.resolve().then(function () {
            if (!state.disposed && state.open) syncBackGuardDepth({ allowPush: true });
        });
        if (withDelayedCheck) {
            clearTimeout(state.backGuardSyncTimer);
            state.backGuardSyncTimer = setTimeout(function () {
                state.backGuardSyncTimer = 0;
                if (!state.disposed && state.open) syncBackGuardDepth({ allowPush: true });
            }, 120);
        }
    }

    function closeTopExternalModal() {
        const inlineAsk = doc.querySelector('#yw_inline_ins_wi, #yw_inline_ins_ask');
        if (inlineAsk) {
            const btn = inlineAsk.querySelector('.kimi-ins-ask-x');
            if (btn) btn.click();
            else inlineAsk.remove();
            return true;
        }
        const puSheet = doc.querySelector('#ywpu-sheet.ywpu-open');
        if (puSheet) {
            const btn = puSheet.querySelector('#ywpu-sheet-close');
            if (btn) btn.click();
            else puSheet.classList.remove('ywpu-open');
            return true;
        }
        const puCmp = doc.querySelector('#ywpu-cmp.ywpu-open');
        if (puCmp) {
            const btn = puCmp.querySelector('#ywpu-cmp-close');
            if (btn) btn.click();
            else puCmp.classList.remove('ywpu-open');
            return true;
        }
        const puPatch = doc.querySelector('#ywpu-patch.ywpu-open');
        if (puPatch) {
            const btn = puPatch.querySelector('#ywpu-patch-close');
            if (btn) btn.click();
            else puPatch.classList.remove('ywpu-open');
            return true;
        }
        const pu = doc.querySelector('#ywpu-root.ywpu-open');
        if (pu) {
            const btn = pu.querySelector('#ywpu-close');
            if (btn) btn.click();
            else pu.classList.remove('ywpu-open');
            return true;
        }
        const storeModal = doc.querySelector('#yws-dlg-host .yws-modal');
        if (storeModal) {
            const btn = storeModal.querySelector('[data-act="dlg-close"], [data-act="lp-cancel"]');
            if (btn) btn.click();
            else storeModal.click();
            return true;
        }
        const schemeOv = doc.getElementById('kimi_scheme_editor');
        if (schemeOv) {
            const btn = schemeOv.querySelector('#kimi_scheme_close');
            if (btn) btn.click();
            else schemeOv.remove();
            return true;
        }
        const galleryOv = doc.getElementById('yw-full-preview-overlay');
        if (galleryOv) {
            galleryOv.click();
            if (galleryOv.isConnected) galleryOv.remove();
            return true;
        }
        const clineOv = doc.querySelector('.kimi-cline-overlay');
        if (clineOv) {
            const btn = clineOv.querySelector('.kimi-cline-close');
            if (btn) btn.click();
            else clineOv.remove();
            return true;
        }
        const extDlg = findOpenExtensionDialog();
        if (extDlg) {
            if (extDlg.kind === 'history') {
                const btn = extDlg.dlg.querySelector('.ywh-close');
                if (btn) btn.click();
                else { try { extDlg.dlg.close(); } catch (_) { /* 忽略 */ } }
            } else {
                const cancelEv = new win.Event('cancel', { cancelable: true });
                const notPrevented = extDlg.dlg.dispatchEvent(cancelEv);
                if (notPrevented && extDlg.dlg.open) {
                    try { extDlg.dlg.close(); } catch (_) { /* 忽略 */ }
                }
            }
            return true;
        }
        return false;
    }

    function handleBackStepFromPopstate() {
        if (!state.open) return;
        if (closeTopExternalModal()) {
            syncBackGuardDepth({ allowPush: true });
            return;
        }
        if (state.radialOverlay) {
            closeRadialOrbit({ fromPopstate: true });
            syncBackGuardDepth({ allowPush: true });
            return;
        }
        if (state.page === 'home') {
            if (isApologyTipsOpen()) {
                const closeTipBtn = state.root ? state.root.querySelector('#ywcc-apology-tips .ywcc-tips-close') : null;
                if (closeTipBtn) closeTipBtn.click();
                else {
                    const card = state.root.querySelector('#ywcc-apology-tips');
                    if (card) card.hidden = true;
                }
                syncBackGuardDepth({ allowPush: true });
                return;
            }
            if (state.presetSearchOpen) {
                state.presetSearchOpen = false;
                state.presetSearch = '';
                renderHomePresetDirect();
                syncBackGuardDepth({ allowPush: true });
                return;
            }
            if (state.toolboxEditOpen) {
                state.toolboxEditOpen = false;
                renderHomeToolbox();
                syncBackGuardDepth({ allowPush: true });
                return;
            }
            if (state.presetEditMode) {
                state.presetEditMode = false;
                state.renamingTabId = '';
                renderHomePresetDirect();
                syncBackGuardDepth({ allowPush: true });
                return;
            }
            if (state.orbitExtraOpen) {
                state.orbitExtraOpen = false;
                renderHomeOrbit();
                syncBackGuardDepth({ allowPush: true });
                return;
            }
            closeInternal(false, { fromPopstate: true });
            return;
        }
        if (state.backGuardDirectEntry) {
            closeInternal(false, { fromPopstate: true });
            return;
        }
        goBack({ fromPopstate: true });
        syncBackGuardDepth({ allowPush: true });
    }

    function onPopState(ev) {
        if (state.disposed) return;
        clearTimeout(state.backGuardSyncTimer);
        state.backGuardSyncTimer = 0;
        const rawState = ev && 'state' in ev ? ev.state : (win.history && win.history.state);
        const landedDepth = readBackGuard(rawState);
        const curHash = win.location ? win.location.hash : '';
        if (state.backGuardUnwinding > 0) {
            state.backGuardUnwinding -= 1;
            state.backGuardLastDepth = landedDepth;
            state.backGuardHash = curHash;
            if (state.backGuardUnwinding === 0) {
                clearTimeout(state.backGuardUnwindTimer);
                state.backGuardUnwindTimer = 0;
                syncBackGuardDepth({ allowPush: true });
            }
            return;
        }
        /* P1-4：宿主链接或代码触发 URL hash 片段跳转时，浏览器会派发 popstate(state=null)；
           这不是总控台守卫回退，绝不能误关总控台。 */
        if (state.open && rawState === null && curHash !== state.backGuardHash) {
            state.backGuardHash = curHash;
            state.backGuardLastDepth = landedDepth;
            return;
        }
        state.backGuardHash = curHash;
        const prevDepth = state.backGuardLastDepth;
        state.backGuardLastDepth = landedDepth;
        if (!state.open) {
            if (landedDepth > 0 && win.history && typeof win.history.replaceState === 'function') {
                try {
                    win.history.replaceState(buildGuardState(0), '');
                    state.backGuardLastDepth = 0;
                } catch (_) { /* 忽略 */ }
            }
            return;
        }
        if (landedDepth >= prevDepth) {
            syncBackGuardDepth({ allowPush: false });
            return;
        }
        state.backGuardInPopstate = true;
        try {
            handleBackStepFromPopstate();
        } finally {
            state.backGuardInPopstate = false;
        }
    }

    function open(page, moduleId, opts) {
        if (state.disposed) return;
        buildShell();
        /* 动作不是页面：open('modules','action:x') 只执行一次，不画中间同名按钮、不建详情页。 */
        const action = moduleById(moduleId);
        if (action && action.kind === 'action') {
            const wasOpenAction = state.open;
            if (!wasOpenAction) {
                try {
                    const hs = win.history ? win.history.state : null;
                    if (!readBackGuard(hs)) state.backGuardBaseState = hs;
                } catch (_) { state.backGuardBaseState = null; }
                state.backGuardHash = win.location ? win.location.hash : '';
                state.backGuardDirectEntry = true;
            }
            const openedNow = markOpen();
            const previousPage = state.page;
            const previousModule = state.moduleId;
            navigate('modules', null);
            if (openedNow || previousPage !== 'modules' || previousModule !== null) focusRoot();
            if (openedNow) {
                startBackGuardModalObserver();
                emit(true, 'modules', null);
            }
            syncBackGuardDepth({ allowPush: true });
            runAction(action);
            scheduleBackGuardSync(true);
            return;
        }
        // 普通入口续上当前页面。只恢复可挂载的模块，避免重新执行一次性动作。
        const resume = page === undefined && moduleId === undefined;
        if (resume) {
            page = state.page;
            const previous = moduleById(state.moduleId);
            moduleId = previous && previous.kind !== 'action' ? previous.id : null;
        }
        const target = normalizeTarget(page, moduleId);
        const wasOpen = state.open;
        const previousPage = state.page;
        const previousModule = state.moduleId;
        const origin = !resume && target.page === 'modules' && target.moduleId
            ? moduleOriginFor(wasOpen, previousPage, previousModule)
            : null;
        if (!wasOpen) {
            try {
                const hs = win.history ? win.history.state : null;
                if (!readBackGuard(hs)) state.backGuardBaseState = hs;
            } catch (_) { state.backGuardBaseState = null; }
            state.backGuardHash = win.location ? win.location.hash : '';
            state.backGuardDirectEntry = target.page !== 'home';
        } else if (target.page === 'home') {
            state.backGuardDirectEntry = false;
        }
        const openedNow = markOpen();
        /* 先记来源再渲染：updateChrome 在 navigate 内读取 moduleOrigin 决定返回文案。 */
        if (origin) state.moduleOrigin = origin;
        navigate(target.page, target.moduleId);
        const pageChanged = target.page !== previousPage || target.moduleId !== previousModule;
        if (openedNow || pageChanged) focusRoot();
        if (openedNow) {
            startBackGuardModalObserver();
            emit(true, target.page, target.moduleId);
        }
        syncBackGuardDepth({ allowPush: !(opts && opts.fromPopstate) });
    }

    function closeInternal(silent, opts) {
        if (!state.open) return;
        saveScroll();
        releasePage();
        stopBackGuardModalObserver();
        state.open = false;
        state.pinMode = false;
        state.homeSort = '';
        state.presetSearchOpen = false;
        state.presetSearch = '';
        state.toolboxEditOpen = false;
        state.presetEditMode = false;
        state.renamingTabId = '';
        state.orbitExtraOpen = false;
        state.backGuardDirectEntry = false;
        if (state.headerHost) state.headerHost.replaceChildren();
        if (state.root) {
            const tipsCard = state.root.querySelector('#ywcc-apology-tips');
            if (tipsCard) tipsCard.hidden = true;
            state.root.classList.remove('ywcc-is-open');
            state.root.removeAttribute('role');
            state.root.removeAttribute('aria-modal');
            state.root.setAttribute('aria-hidden', 'true');
            try { state.root.inert = true; } catch (err) { /* 忽略 */ }
        }
        const focus = state.lastFocus;
        state.lastFocus = null;
        if (focus && focus.isConnected && typeof focus.focus === 'function') {
            try { focus.focus({ preventScroll: true }); } catch (err) { /* 忽略 */ }
        }
        if (opts && opts.fromDispose) {
            try {
                if (win.history && readBackGuard(win.history.state) > 0 && typeof win.history.replaceState === 'function') {
                    win.history.replaceState(buildGuardState(0), '');
                }
            } catch (_) { /* 忽略 */ }
            state.backGuardLastDepth = 0;
        } else {
            /* P1-1：即便本次关闭来自 popstate，若因外部弹窗滞留仍有未清理的残余层级，仍须彻底回退到 depth=0，避免幽灵历史困住用户。 */
            let rem = 0;
            try { rem = win.history ? readBackGuard(win.history.state) : 0; } catch (_) { rem = 0; }
            if (!(opts && opts.fromPopstate) || rem > 0) {
                syncBackGuardDepth({ allowPush: false });
            }
        }
        if (!silent) emit(false, state.page, state.moduleId);
    }

    function emit(open, page, moduleId) {
        const rect = getPanelRect();
        state.lastPanelRect = open && rect ? rect : null;
        if (typeof deps.onOpenChange !== 'function') return;
        try {
            deps.onOpenChange(open, { page: page, moduleId: moduleId || null, rect: rect });
        } catch (err) {
            console.error('[余小温主控] onOpenChange 回调失败', err);
        }
    }

    function getPanelRect() {
        if (!state.panel) return null;
        const rect = state.panel.getBoundingClientRect();
        return {
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
            width: rect.width,
            height: rect.height
        };
    }

    function samePanelRect(a, b) {
        return !!a && !!b
            && a.left === b.left && a.top === b.top
            && a.right === b.right && a.bottom === b.bottom
            && a.width === b.width && a.height === b.height;
    }

    /* 面板拖动/视口变化后几何会变，但 cc 只在开/关时 emit；
       这里补一次“几何已变”的 open 上报，让伴侣重算 avoid，不碰动作/位置。 */
    function emitPanelGeometry() {
        if (!state.open || !state.panel) return;
        const rect = getPanelRect();
        if (!rect || samePanelRect(rect, state.lastPanelRect)) return;
        emit(true, state.page, state.moduleId);
    }

    function focusRoot() {
        if (!state.root) return;
        try { state.root.focus({ preventScroll: true }); } catch (err) {
            try { state.root.focus(); } catch (ignore) { /* 忽略 */ }
        }
    }

    function goBack(opts) {
        const navOpts = opts && typeof opts === 'object' && opts.fromPopstate ? { fromPopstate: true } : undefined;
        if (state.page === 'modules' && state.moduleId) {
            open(state.moduleOrigin === 'modules' ? 'modules' : 'home', null, navOpts);
        } else open('home', null, navOpts);
    }

    function updateChrome() {
        if (!state.built) return;
        let title = '余温总控台';
        let sub = '';
        let backLabel = '';

        if (state.page === 'preset') {
            title = '预设条目';
            if (state.pinMode) sub = '点条目钉到首页';
            backLabel = '返回首页';
        } else if (state.page === 'settings') {
            title = '外观与设置';
            backLabel = '返回首页';
        } else if (state.page === 'modules') {
            if (state.moduleId) {
                const result = getModulesSafe();
                const mod = result.modules.find(function (m) { return m.id === state.moduleId; });
                title = mod ? (moduleDisplayMeta(mod).short || mod.label) : '模块';
                sub = mod ? '' : '这次没有加载';
                backLabel = state.moduleOrigin === 'modules' ? '返回工具箱' : '返回首页';
            } else {
                const result = getModulesSafe();
                title = '全部工具';
                sub = result.error ? '模块清单暂时读不到' : '';
                backLabel = '返回首页';
            }
        }

        state.titleEl.textContent = title;
        state.subEl.textContent = sub;
        state.subEl.hidden = !sub;
        state.backBtn.hidden = !backLabel;
        if (backLabel) {
            state.backBtn.setAttribute('aria-label', backLabel);
            state.backBtn.title = backLabel;
        }
        if (state.topStoreBtn) {
            state.topStoreBtn.hidden = state.page !== 'home';
        }
        const active = state.page === 'modules' ? 'modules' : state.page;
        if (state.navButtons) {
            state.navButtons.forEach(function (btn) {
                if (btn.dataset.ywccNav === active) btn.setAttribute('aria-current', 'page');
                else btn.removeAttribute('aria-current');
            });
        }
        if (state.topSettingsBtn) {
            const onSettings = state.page === 'settings';
            state.topSettingsBtn.classList.toggle('is-active', onSettings);
            state.topSettingsBtn.setAttribute('aria-pressed', onSettings ? 'true' : 'false');
        }
        updateTopStoreBtn();
        renderTitleMark();
    }

    function renderPage() {
        if (!state.pageEl) return;
        state.pageEl.replaceChildren();
        state.refs = {};
        try {
            if (state.page === 'home') renderHome();
            else if (state.page === 'preset') renderPreset();
            else if (state.page === 'modules') {
                if (state.moduleId) renderModuleDetail(state.moduleId);
                else renderModules();
            } else {
                renderSettings();
            }
        } catch (err) {
            console.error('[余小温主控] 页面渲染失败', err);
            state.pageEl.appendChild(noteCard('这一页没打开', messageOf(err), {
                error: true,
                actionLabel: '回到首页',
                onAction: function () { open('home'); }
            }));
        }
        restoreScroll(pageKey());
    }

    function makeSection(title) {
        const el = H('section', 'ywcc-section');
        const head = H('div', 'ywcc-section-head');
        head.appendChild(H('h3', '', title));
        el.appendChild(head);
        return { el: el };
    }

    /* 首页三个入口：图标在左、文字在旁边横排，卡片只占一行高；
       副说明只在确有异常（如清单读不到）时出现，正常态留空由 CSS 收起。 */
    function quickCard(name, label, sub, onClick) {
        const btn = H('button', 'ywcc-quick-card');
        btn.type = 'button';
        const ico = H('span', 'ywcc-quick-ico');
        ico.appendChild(icon(name));
        const text = H('span', 'ywcc-quick-text');
        text.appendChild(H('span', 'ywcc-quick-label', label));
        text.appendChild(H('span', 'ywcc-quick-sub', sub || ''));
        btn.append(ico, text);
        btn.addEventListener('click', onClick);
        return btn;
    }

    function mountPresetInto(host, opts, label) {
        if (typeof deps.mountPresetControls !== 'function') {
            host.appendChild(noteCard(label + '这次没有加载', '主控没有拿到预设条目接口；其它功能不受影响。'));
            return null;
        }
        try {
            const ret = deps.mountPresetControls(host, opts);
            return normalizeCleanup(ret);
        } catch (err) {
            console.error('[余小温主控] 预设条目挂载失败', err);
            host.appendChild(noteCard(label + '这次没打开', messageOf(err), { error: true }));
            return null;
        }
    }

    function starButton(item, favSet) {
        const on = favSet.has(item.id);
        const btn = iconButton(on ? 'starFilled' : 'star', (on ? '取消收藏 ' : '收藏 ') + item.label, 'ywcc-star');
        btn.dataset.ywccFav = item.id;
        btn.dataset.ywccLabel = item.label;
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            toggleFavorite(item.id, false);
        });
        return btn;
    }

    /* 首页整理模式：收藏的 ↑/↓ 只改 settings.controlCenter.favorites 的相邻顺序，
       不动成员、不执行模块动作；保存成功后按同一份数组就地挪 DOM，焦点不丢。 */
    function favoriteMoveButton(id, dir, label, disabled, move = moveFavorite) {
        const btn = iconButton(dir < 0 ? 'up' : 'down', label);
        btn.classList.add('ywcc-fav-move');
        btn.setAttribute('data-ywcc-move-id', id);
        btn.setAttribute('data-ywcc-move-dir', dir < 0 ? '-1' : '1');
        if (disabled) {
            btn.disabled = true;
            /* 沿用预设钉选行同一档禁用透明度；共享 CSS 不动，只在按钮自身标状态。 */
            btn.style.opacity = '0.35';
        }
        btn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            move(id, dir);
        });
        ['pointerdown', 'mousedown', 'touchstart'].forEach(function (type) {
            btn.addEventListener(type, function (ev) { ev.stopPropagation(); }, { passive: true });
        });
        return btn;
    }

    function syncFavoriteButtons(id, on) {
        if (!state.root) return;
        state.root.querySelectorAll('[data-ywcc-fav]').forEach(function (btn) {
            if (btn.getAttribute('data-ywcc-fav') !== id) return;
            const label = btn.getAttribute('data-ywcc-label') || id;
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            btn.title = (on ? '取消收藏 ' : '收藏 ') + label;
            btn.setAttribute('aria-label', btn.title);
            const ico = btn.querySelector('.ywcc-ico');
            if (ico) ico.innerHTML = on ? ICONS.starFilled : ICONS.star;
        });
    }

    function toggleFavorite(id, removeOnly) {
        const settings = settingsObject();
        if (!settings) {
            flash('设置还没准备好，收藏没有保存。');
            return;
        }
        const before = listFrom(settings, 'favorites');
        const has = before.indexOf(id) >= 0;
        const next = removeOnly
            ? before.filter(function (x) { return x !== id; })
            : (has ? before.filter(function (x) { return x !== id; }) : before.concat([id]));
        if (next.length === before.length && has === (next.indexOf(id) >= 0)) return;
        if (!setListOn(settings, 'favorites', next)) {
            flash('收藏没有保存：设置里没有可写的位置。');
            return;
        }
        const onFailure = function (err) {
            const current = listFrom(settings, 'favorites');
            /* 只有“当前收藏仍是这次写下的那一份”才回滚；用户若已快速改成别的新收藏，
               不能拿旧快照把它盖掉。 */
            const untouched = sameList(current, next);
            if (untouched) {
                setListOn(settings, 'favorites', before);
                syncFavoriteButtons(id, before.indexOf(id) >= 0);
                if (state.page === 'home') {
                    renderHomeFavorites();
                    renderHomeRecent();
                }
            }
            flash('收藏没有保存：' + messageOf(err) + (untouched ? '。已恢复原来的收藏。' : '。刚才的改动可能没保存。'));
        };
        if (!persist(onFailure)) return;
        const now = listFrom(settings, 'favorites');
        syncFavoriteButtons(id, now.indexOf(id) >= 0);
        if (state.page === 'home') {
            renderHomeFavorites();
            renderHomeRecent();
        }
    }

    function moveFavorite(id, dir) {
        const delta = Number(dir) < 0 ? -1 : 1;
        const settings = settingsObject();
        if (!settings) {
            flash('设置还没准备好，收藏顺序没有保存。');
            return false;
        }
        const before = listFrom(settings, 'favorites');
        const from = before.indexOf(id);
        const to = from + delta;
        if (from < 0 || to < 0 || to >= before.length) return false;
        const next = before.slice();
        next[from] = before[to];
        next[to] = before[from];
        if (sameList(next, before)) return false;
        if (!setListOn(settings, 'favorites', next)) {
            flash('收藏顺序没有保存：设置里没有可写的位置。');
            return false;
        }
        const onFailure = function (err) {
            const current = listFrom(settings, 'favorites');
            /* 与收藏增删同一口径：只有当前顺序仍是这次写下的那一份才回滚，
               用户已经接着调下一次时不拿旧快照盖掉。 */
            const untouched = sameList(current, next);
            if (untouched) {
                setListOn(settings, 'favorites', before);
                syncFavoriteOrderDom();
            }
            flash('收藏顺序没有保存：' + messageOf(err) + (untouched ? '。已恢复原来的顺序。' : '。刚才的改动可能没保存。'));
        };
        if (!persist(onFailure)) return false;
        syncFavoriteOrderDom();
        return true;
    }

    /* 收藏调序后不整块重画：按新数组把已有 chip 依次 append 回来（同一节点 ⇒ 滚动不跳），
       再同步首尾箭头的禁用状态。appendChild 移动已聚焦节点时部分浏览器会按 focus fixup
       规则把焦点退回 body，所以移动前记住本区焦点、移动后显式恢复（优先 preventScroll 不滚动）。 */
    function syncFavoriteOrderDom() {
        const host = state.refs.homeFavHost;
        if (!host || !host.isConnected) return;
        const list = host.querySelector('.ywcc-fav-grid, .ywcc-mini-list');
        if (!list) return;
        const active = doc.activeElement;
        const refocus = active && active !== doc.body && host.contains(active)
            && typeof active.focus === 'function' ? active : null;
        const order = listFrom(settingsObject(), 'favorites');
        const nodes = new Map();
        Array.from(list.children).forEach(function (node) {
            const id = node.getAttribute ? node.getAttribute('data-ywcc-id') : '';
            if (id) nodes.set(id, node);
        });
        order.forEach(function (id) {
            const node = nodes.get(id);
            if (node) list.appendChild(node);
        });
        nodes.forEach(function (node, id) {
            if (order.indexOf(id) < 0 && node.parentNode) node.parentNode.removeChild(node);
        });
        syncFavoriteMoveButtons();
        /* 就地挪完把签名对齐，避免紧接着的 SETTINGS_UPDATED 刷新又整块重画。 */
        state.homeFavSig = favoriteSigOf(order, getModulesSafe());
        if (!refocus || !refocus.isConnected) return;
        let target = refocus;
        /* 移到首/末时原箭头会变 disabled，焦点改落到同一收藏还可用的一侧箭头。 */
        if (refocus.classList && refocus.classList.contains('ywcc-fav-move')) {
            const id = refocus.getAttribute('data-ywcc-move-id');
            const dir = Number(refocus.getAttribute('data-ywcc-move-dir')) < 0 ? -1 : 1;
            const buttons = Array.from(list.querySelectorAll('.ywcc-fav-move'));
            target = buttons.find(function (btn) {
                return btn.getAttribute('data-ywcc-move-id') === id
                    && Number(btn.getAttribute('data-ywcc-move-dir')) === dir && !btn.disabled;
            }) || buttons.find(function (btn) {
                return btn.getAttribute('data-ywcc-move-id') === id
                    && Number(btn.getAttribute('data-ywcc-move-dir')) === -dir && !btn.disabled;
            }) || refocus;
        }
        if (target.disabled) return;
        try {
            target.focus({ preventScroll: true });
        } catch (err) {
            try { target.focus(); } catch (ignore) { /* 忽略 */ }
        }
    }

    function syncFavoriteMoveButtons() {
        const host = state.refs.homeFavHost;
        if (!host || !host.isConnected) return;
        const order = listFrom(settingsObject(), 'favorites');
        host.querySelectorAll('.ywcc-fav-move').forEach(function (btn) {
            const id = btn.getAttribute('data-ywcc-move-id');
            const dir = Number(btn.getAttribute('data-ywcc-move-dir')) < 0 ? -1 : 1;
            const index = order.indexOf(id);
            const disabled = index < 0 || (dir < 0 ? index === 0 : index === order.length - 1);
            btn.disabled = disabled;
            btn.style.opacity = disabled ? '0.35' : '';
        });
    }

    function rememberRecent(id) {
        const settings = settingsObject();
        if (!settings) return;
        const before = listFrom(settings, 'recent');
        const next = [id].concat(before.filter(function (x) { return x !== id; })).slice(0, RECENT_LIMIT);
        if (sameList(next, before)) return;
        if (!setListOn(settings, 'recent', next)) return;
        const onFailure = function (err) {
            if (sameList(listFrom(settings, 'recent'), next)) setListOn(settings, 'recent', before);
            flash('最近使用没保存：' + messageOf(err) + '。不影响继续使用。');
        };
        if (!persist(onFailure)) return;
        if (state.page === 'home') renderHomeRecent();
    }

    function forgetRecent(id) {
        const settings = settingsObject();
        if (!settings) return;
        const before = listFrom(settings, 'recent');
        const next = before.filter(function (x) { return x !== id; });
        if (next.length === before.length) return;
        if (!setListOn(settings, 'recent', next)) return;
        const onFailure = function (err) {
            if (sameList(listFrom(settings, 'recent'), next)) setListOn(settings, 'recent', before);
            flash('最近使用没保存：' + messageOf(err) + '。不影响继续使用。');
        };
        if (!persist(onFailure)) return;
        if (state.page === 'home' && state.refs.homeRecentHost && state.refs.homeRecentHost.isConnected) {
            renderHomeRecent();
        }
    }

    function moveRecent(id, dir) {
        const settings = settingsObject();
        const before = listFrom(settings, 'recent');
        const favorites = new Set(listFrom(settings, 'favorites'));
        const visible = before.filter(item => !favorites.has(item));
        const index = visible.indexOf(id);
        const adjacent = index >= 0 ? visible[index + dir] : null;
        if (!adjacent) return;
        const next = before.map(item => item === id ? adjacent : (item === adjacent ? id : item));
        if (!setListOn(settings, 'recent', next)) return;
        if (persist(error => {
            if (sameList(listFrom(settings, 'recent'), next)) setListOn(settings, 'recent', before);
            renderHomeRecent();
            flash('最近使用顺序没有保存：' + messageOf(error));
        })) renderHomeRecent();
    }

    function runAction(item) {
        if (!item || item.kind !== 'action' || typeof item.run !== 'function') return false;
        const now = Date.now();
        const last = state.actionRuns.get(item.id) || 0;
        if (now - last < ACTION_REENTRY_MS) return false;
        state.actionRuns.set(item.id, now);
        let ret;
        try {
            ret = item.run();
        } catch (err) {
            console.error('[余小温主控] 动作执行失败: ' + item.id, err);
            flash('这个动作没有执行成功：' + messageOf(err));
            return false;
        }
        rememberRecent(item.id);
        if (ret && typeof ret.then === 'function') {
            ret.catch(function (err) {
                console.error('[余小温主控] 动作执行到一半出错: ' + item.id, err);
                flash('这个动作执行到一半出错了：' + messageOf(err));
            });
        }
        return true;
    }

    /* 重新画当前页（切整理模式用）：先记滚动，再拆挂载重画，位置不跳。 */
    function rerenderPage() {
        if (!state.pageEl) return;
        saveScroll();
        releasePage();
        if (state.headerHost) state.headerHost.replaceChildren();
        renderPage();
        updateChrome();
    }

    /* 首页「整理首页」里的唯一入口：交给 PC 画「添加首页常用」，
       CC 只把 full 预设页切成 pinMode。 */
    function enterPinMode() {
        if (!state.open || state.page === 'preset') return;
        state.pinMode = true;
        open('preset');
    }

    /* PC 钉完/取消后回调：退出 pinMode 回首页（homeEdit 保持，用户接着整理）。 */
    function handlePinFinished() {
        state.pinMode = false;
        if (state.page === 'preset') open('home');
        else if (state.page === 'home') rerenderPage();
    }

    function safeSchemeIconSrc(raw) {
        const text = String(raw || '').trim();
        if (!text) return '';
        /* 出厂方案图标是 LobeHub 的 data:image/svg+xml;base64，必须放行；
           只作为 <img src> 使用（不 innerHTML），SVG 里的脚本不会执行。 */
        if (/^data:image\/svg\+xml(?:[;][^,]*)?,/i.test(text)) return text;
        if (/^data:image\/(?:png|jpe?g|webp|gif|avif|bmp|x-icon);base64,[a-z0-9+/=\s]+$/i.test(text)) return text;
        if (/^blob:/i.test(text)) return text;
        if (/^https?:\/\//i.test(text)) return text;
        if (/^(?:\.\/|\/|assets\/)/i.test(text)) return text;
        return '';
    }

    /* 当前生效方案：主 index 直接返回 {id,name,icon,iconData} 或 null。
       它是独立桥，不受 showHome 过滤影响；旧宿主没给这个桥时才回退首页列表。 */
    function getActiveSchemeSafe() {
        let raw = null;
        let hasBridge = false;
        try {
            const fn = deps.getActiveScheme;
            if (typeof fn === 'function') {
                hasBridge = true;
                raw = fn();
            }
        } catch (err) {
            console.error('[余小温主控] 读取当前方案失败', err);
            return null;
        }
        if (hasBridge) {
            if (!raw || typeof raw !== 'object') return null;
        } else {
            const item = getHomeSchemesSafe().find(function (entry) { return entry.active; });
            if (!item) return null;
            raw = item;
        }
        const id = typeof raw.id === 'string' ? raw.id.trim() : '';
        const name = typeof raw.name === 'string' ? raw.name.trim() : '';
        if (!id && !name) return null;
        return {
            id: id || name,
            name: name || id,
            icon: typeof raw.icon === 'string' ? raw.icon.trim().slice(0, 8) : '',
            iconData: typeof raw.iconData === 'string' ? raw.iconData.trim() : ''
        };
    }

    /* 标题左图标：有生效方案就显示方案图标（img 优先、emoji 兜底），
       没有生效方案恢复火苗。用户数据只走 textContent / img src，不拼 HTML。 */
    function renderTitleMark() {
        const mark = state.markEl;
        if (!mark) return;
        const active = getActiveSchemeSafe();
        const sig = active ? [active.id, active.name, active.icon, active.iconData].join('\u0001') : '';
        /* 同一方案不反复拆挂 img（刷新时避免闪一下）；方案换人或改名才重画。 */
        if (sig === state.markSig && mark.firstChild) return;
        state.markSig = sig;
        mark.classList.toggle('is-scheme', !!active);
        mark.replaceChildren();
        if (!active) {
            mark.removeAttribute('title');
            mark.innerHTML = ICONS.flame;
            return;
        }
        mark.title = active.name;
        const src = safeSchemeIconSrc(active.iconData);
        if (src) {
            const img = doc.createElement('img');
            img.className = 'ywcc-mark-img';
            img.alt = '';
            img.decoding = 'async';
            img.draggable = false;
            img.addEventListener('error', function () {
                img.remove();
                mark.textContent = active.icon || (active.name ? active.name.slice(0, 1) : '◆');
            });
            img.src = src;
            mark.appendChild(img);
            return;
        }
        mark.textContent = active.icon || (active.name ? active.name.slice(0, 1) : '◆');
    }

    function getHomeSchemesSafe() {
        try {
            const fn = deps.getHomeSchemes;
            if (typeof fn !== 'function') return [];
            const raw = fn();
            if (!Array.isArray(raw)) return [];
            const seen = new Set();
            const list = [];
            for (const item of raw) {
                if (!item || typeof item !== 'object') continue;
                const id = typeof item.id === 'string' ? item.id.trim() : '';
                if (!id || seen.has(id)) continue;
                const run = typeof item.run === 'function' ? item.run : null;
                if (!run) continue;
                seen.add(id);
                list.push({
                    id,
                    name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : id,
                    icon: typeof item.icon === 'string' ? item.icon.trim().slice(0, 8) : '',
                    iconData: typeof item.iconData === 'string' ? item.iconData.trim() : '',
                    active: item.active === true,
                    run,
                    configure: typeof item.configure === 'function' ? item.configure : null,
                    overwrite: typeof item.overwrite === 'function' ? item.overwrite : null
                });
            }
            return list;
        } catch (err) {
            console.error('[余小温主控] 读取首页方案失败', err);
            return [];
        }
    }

    function schemesSignatureOf(list) {
        return list.map(function (item) {
            return [item.id, item.name, item.icon, item.iconData, item.active ? '1' : '0',
                item.configure ? '1' : '0', item.overwrite ? '1' : '0'].join('\u0001');
        }).join('\u0002') + '\u0003' + (state.homeSort === 'schemes' ? 'E' : 'N') + state.schemeBusy;
    }

    function schemeIconEl(item) {
        const box = H('span', 'ywcc-scheme-icon');
        const src = safeSchemeIconSrc(item.iconData);
        if (src) {
            const img = doc.createElement('img');
            img.className = 'ywcc-scheme-img';
            img.alt = '';
            img.decoding = 'async';
            img.loading = 'lazy';
            img.draggable = false;
            img.addEventListener('error', function () {
                img.remove();
                box.textContent = item.icon || (item.name ? item.name.slice(0, 1) : '◆');
            });
            img.src = src;
            box.appendChild(img);
            return box;
        }
        box.textContent = item.icon || (item.name ? item.name.slice(0, 1) : '◆');
        return box;
    }

    function callSchemeAction(item, act) {
        const fn = item[act];
        if (typeof fn !== 'function') return;
        let ret;
        try {
            ret = fn();
        } catch (err) {
            console.error('[余小温主控] 方案操作失败: ' + item.id + ' / ' + act, err);
            flash('方案操作没有完成：' + messageOf(err));
            return;
        }
        if (ret && typeof ret.then === 'function') {
            ret.catch(function (err) {
                console.error('[余小温主控] 方案操作中途失败: ' + item.id + ' / ' + act, err);
                flash('方案操作中途出错：' + messageOf(err));
            });
        }
    }

    function schemeActionButton(item, act, label, enabled) {
        const btn = H('button', 'ywcc-scheme-act');
        btn.type = 'button';
        btn.dataset.ywccSchemeAct = act;
        btn.title = label;
        btn.setAttribute('aria-label', label);
        btn.appendChild(icon(act === 'configure' ? 'gear' : 'refresh'));
        if (!enabled) {
            btn.disabled = true;
        } else {
            btn.addEventListener('click', function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                if (state.schemeBusy) return;
                callSchemeAction(item, act);
            });
        }
        ['pointerdown', 'mousedown', 'touchstart'].forEach(function (type) {
            btn.addEventListener(type, function (ev) { ev.stopPropagation(); }, { passive: true });
        });
        return btn;
    }

    function runScheme(item, card) {
        if (state.schemeBusy || state.homeSort === 'schemes') return;
        state.schemeBusy = item.id;
        /* busy 变化不进签名时，finish 会因签名相同跳过重画、按钮一直灰着。 */
        state.schemeSig = '';
        const host = state.refs.homeSchemesHost;
        if (host) {
            host.querySelectorAll('.ywcc-scheme-main, .ywcc-scheme-act').forEach(function (btn) { btn.disabled = true; });
        }
        if (card) card.classList.add('is-busy');
        let ret;
        const finish = function () {
            if (state.schemeBusy !== item.id) return;
            state.schemeBusy = '';
            state.schemeSig = '';
            renderHomeSchemes();
            refresh();
        };
        try {
            ret = item.run();
        } catch (err) {
            console.error('[余小温主控] 切换方案失败: ' + item.id, err);
            flash('方案没有切换成功：' + messageOf(err));
            finish();
            return;
        }
        if (ret && typeof ret.then === 'function') {
            ret.then(finish, function (err) {
                console.error('[余小温主控] 切换方案中途失败: ' + item.id, err);
                flash('方案切换中途出错：' + messageOf(err));
                finish();
            });
        } else {
            finish();
        }
    }

    function schemeMoveButton(item, dir, disabled) {
        const btn = iconButton(dir < 0 ? 'up' : 'down', (dir < 0 ? '上移 ' : '下移 ') + item.name, 'ywcc-scheme-act');
        btn.dataset.ywccSchemeMove = String(dir);
        btn.disabled = disabled || !!state.schemeBusy;
        btn.addEventListener('click', function () {
            if (!deps.moveHomeScheme?.(item.id, dir)) {
                flash('方案顺序没有改动。');
                return;
            }
            renderHomeSchemes();
            const host = state.refs.homeSchemesHost;
            const card = Array.from(host.querySelectorAll('[data-ywcc-scheme]')).find(node => node.dataset.ywccScheme === item.id);
            const preferred = card?.querySelector('[data-ywcc-scheme-move="' + dir + '"]:not(:disabled)');
            (preferred || card?.querySelector('[data-ywcc-scheme-move]:not(:disabled)'))?.focus({ preventScroll: true });
        });
        return btn;
    }

    function schemeCard(item, index, count) {
        const sorting = state.homeSort === 'schemes';
        const card = H('div', 'ywcc-scheme-card'
            + (item.active ? ' is-active' : '')
            + (state.schemeBusy === item.id ? ' is-busy' : ''));
        card.dataset.ywccScheme = item.id;
        const main = H(sorting ? 'span' : 'button', 'ywcc-scheme-main');
        main.appendChild(schemeIconEl(item));
        main.appendChild(H('span', 'ywcc-scheme-name', item.name));
        if (item.active) main.setAttribute('aria-current', 'true');
        if (!sorting) {
            main.type = 'button';
            main.disabled = !!state.schemeBusy;
            main.title = '切换到 ' + item.name;
            main.addEventListener('click', function (ev) {
                ev.stopPropagation();
                if (state.schemeBusy) return;
                runScheme(item, card);
            });
        }
        card.appendChild(main);
        const actions = H('div', 'ywcc-scheme-actions');
        if (sorting) {
            actions.append(schemeMoveButton(item, -1, index === 0), schemeMoveButton(item, 1, index === count - 1));
        } else {
            actions.appendChild(schemeActionButton(item, 'configure', '设置方案 ' + item.name, !state.schemeBusy));
            actions.appendChild(schemeActionButton(item, 'overwrite', '用当前状态更新 ' + item.name, !state.schemeBusy));
        }
        card.appendChild(actions);
        return card;
    }

    function renderHomeSchemes() {
        const host = state.refs.homeSchemesHost;
        if (!host || !host.isConnected) return;
        const list = getHomeSchemesSafe();
        if (list.length < 2 && state.homeSort === 'schemes') state.homeSort = '';
        const sig = schemesSignatureOf(list);
        setHomeWidgetVisibility(host, !!list.length);
        syncHomeSortButton('schemes', typeof deps.moveHomeScheme === 'function' ? list.length : 0, '调整方案顺序', !!state.schemeBusy);
        /* 换了页面容器（重新 renderHome）时 host 是空的，签名相同也必须重画。 */
        if (!host.firstChild) state.schemeSig = '';
        if (sig === state.schemeSig) return;
        state.schemeSig = sig;
        host.replaceChildren();
        if (!list.length) return;
        const grid = H('div', 'ywcc-scheme-list' + (state.homeSort === 'schemes' ? ' is-sorting' : ''));
        list.forEach(function (item, index) { grid.appendChild(schemeCard(item, index, list.length)); });
        host.appendChild(grid);
    }

    /* 首页 hero 的商店/更新广播入口：只读桥，任何异常都按“没有更新”处理，
       不让主模块一次读失败把首页打崩（与铁律 27 的坏数据防御同一口径）。 */
    function getStoreUpdateNoticeSafe() {
        try {
            const fn = deps.getStoreUpdateNotice;
            if (typeof fn !== 'function') return { pending: false };
            const raw = fn();
            /* 只认严格的 true：bridge 未就绪/失败可能给 null、{}、'true'，一律当没有更新。 */
            return { pending: raw?.pending === true,
                notes: Array.isArray(raw?.notes) ? raw.notes.filter(note => typeof note === 'string' && note.trim()) : [] };
        } catch (err) {
            console.error('[余小温主控] 读取商店更新提醒失败', err);
            return { pending: false };
        }
    }

    function storeEntryLabel(pending) {
        return pending
            ? STORE_ENTRY_UPDATE_TEXT + '（打开条目商店）'
            : '打开条目商店';
    }

    /* 只改文案/class/data，不 replaceChildren、不重挂：PC 的滚动与焦点都留在原位。 */
    function applyStoreEntryState(btn, textEl, pending) {
        if (!btn) return;
        const on = !!pending;
        const text = on ? STORE_ENTRY_UPDATE_TEXT : STORE_ENTRY_TEXT;
        if (btn.classList.contains('is-update') !== on) btn.classList.toggle('is-update', on);
        if (btn.dataset.ywccStorePending !== (on ? '1' : '0')) btn.dataset.ywccStorePending = on ? '1' : '0';
        if (btn.dataset.ywccStoreState !== (on ? 'update' : 'store')) btn.dataset.ywccStoreState = on ? 'update' : 'store';
        if (textEl && textEl.textContent !== text) textEl.textContent = text;
        const label = storeEntryLabel(on);
        if (btn.getAttribute('aria-label') !== label) {
            btn.setAttribute('aria-label', label);
            btn.title = label;
        }
    }

    function updateTopStoreBtn() {
        const btn = state.topStoreBtn;
        if (!btn) return;
        const pending = getStoreUpdateNoticeSafe().pending;
        btn.classList.toggle('is-update', pending);
        btn.dataset.ywccStorePending = pending ? '1' : '0';
        const label = pending ? '条目商店有更新（点击一键缝合）' : '打开条目商店';
        btn.title = label;
        btn.setAttribute('aria-label', label);
    }

    function updateStoreEntry() {
        updateTopStoreBtn();
        const btn = state.refs.homeStoreEntry;
        if (!btn || !btn.isConnected) return;
        const notice = getStoreUpdateNoticeSafe();
        const pending = notice.pending;
        const row = state.refs.homeUpdateRow;
        const showUpdate = !!(pending && !state.updateBannerDismissed);
        if (row) row.hidden = !showUpdate;
        const textEl = state.refs.homeStoreEntryText;
        if (textEl) {
            const firstNote = notice.notes && notice.notes[0] ? notice.notes[0].trim() : '';
            const txt = firstNote ? ('更新：' + firstNote) : '有官方条目更新 · 前往缝合 ›';
            textEl.textContent = txt;
            textEl.style.setProperty('--ywcc-patch-speed', Math.max(12, 8 + Array.from(txt).length / 4.5) + 's');
        }
        btn.title = pending ? ((notice.notes || []).join(' ｜ ') || '点击打开条目商店缝合更新') : '打开条目商店';
        /* S5: 当更新提示条显示时隐藏商店广播，防止 Hero 叠两条通知撑高或出现残缝 */
        const bc = state.refs.homeBroadcast;
        if (bc && bc.isConnected) {
            const hasBc = !!String(bc.dataset.noticeText || '').trim();
            bc.hidden = showUpdate || !hasBc;
        }
    }

    function updateHomePatchNotice() {
        const banner = state.refs.homePatchNotice;
        if (banner && banner.isConnected) banner.hidden = true;
        updateStoreEntry();
    }

    function refreshStoreBroadcast() {
        const banner = state.refs.homeBroadcast;
        if (!banner?.isConnected) return;
        const notice = deps.getStoreBroadcast?.();
        const text = notice?.text?.replace(/\s+/gu, ' ').trim() || '';
        banner.dataset.noticeId = notice?.id || '';
        banner.dataset.noticeText = text;
        const line = banner.querySelector('.ywcc-patch-line');
        if (line) {
            line.textContent = text;
            line.style.setProperty('--ywcc-patch-speed', Math.max(12, 8 + Array.from(text).length / 4.5) + 's');
        }
        const showUpdate = !!(state.refs.homeUpdateRow && !state.refs.homeUpdateRow.hidden);
        banner.hidden = !text || showUpdate;
        banner.setAttribute('aria-description', text);
        banner.title = text ? text + '\n点击标为已读' : '';
    }

    function watchStoreBroadcast() {
        if (!deps.syncStoreBroadcast) return;
        const sync = () => { if (!doc.hidden) void deps.syncStoreBroadcast(); };
        const timer = win.setInterval(sync, 60000);
        doc.addEventListener('visibilitychange', sync);
        const prevCleanup = state.pageCleanup;
        state.pageCleanup = () => {
            win.clearInterval(timer);
            doc.removeEventListener('visibilitychange', sync);
            if (prevCleanup) prevCleanup();
        };
        sync();
    }

    function paintMarquee(banner, text) {
        banner.hidden = !text;
        const line = banner.querySelector('.ywcc-patch-line');
        if (line.textContent === text) return;
        line.textContent = text;
        line.style.setProperty('--ywcc-patch-speed', Math.max(12, 9 + Array.from(text).length / 5) + 's');
        banner.title = text;
    }

    function homeMarquee(label, { tag = 'span', className = '' } = {}) {
        const banner = H(tag, 'ywcc-patch-notice ywcc-patch-viewport' + className);
        if (tag === 'button') banner.type = 'button';
        banner.hidden = true;
        banner.tabIndex = 0;
        banner.setAttribute('aria-label', label);
        banner.appendChild(H('span', 'ywcc-patch-line'));
        return banner;
    }

    function openOfficialStoreFromHome() {
        const fn = deps.openOfficialStore;
        if (typeof fn !== 'function') {
            console.error('[余小温主控] 主模块没有提供条目商店入口');
            flash('条目商店这次没有加载');
            return;
        }
        let ret;
        try {
            ret = fn();
        } catch (err) {
            console.error('[余小温主控] 打开条目商店失败', err);
            flash('条目商店没打开：' + messageOf(err));
            return;
        }
        /* 主模块自己会给“商店没加载”的人话；这里只兜“中途失败”的 Promise。 */
        if (ret && typeof ret.then === 'function') {
            ret.catch(function (err) {
                console.error('[余小温主控] 打开条目商店中途失败', err);
                flash('条目商店没打开：' + messageOf(err));
            });
        }
    }

    function renderHomeTools() {
        const bar = H('div', 'ywcc-home-tools');
        bar.setAttribute('data-ywcc-home-tools', '');
        const edit = H('button', 'ywcc-home-tool ywcc-home-edit-btn');
        edit.type = 'button';
        edit.appendChild(icon('edit'));
        edit.appendChild(H('span', '', '首页修改'));
        edit.addEventListener('click', function () { deps.openHomeLayoutEditor?.(); });
        bar.appendChild(edit);

        const contentEdit = H('button', 'ywcc-home-tool ywcc-home-content-edit');
        contentEdit.type = 'button';
        contentEdit.setAttribute('data-ywcc-content-edit', '1');
        contentEdit.appendChild(icon('edit'));
        contentEdit.appendChild(H('span', '', '条目编辑'));
        contentEdit.addEventListener('click', function () {
            try {
                if (typeof deps.openPresetContentEditor !== 'function') throw new Error('条目编辑还没有加载好，请稍后再试。');
                const ret = deps.openPresetContentEditor();
                if (ret === false) throw new Error('当前预设暂时不能编辑内容。');
                if (ret && typeof ret.catch === 'function') ret.catch(function (err) { flash(messageOf(err)); });
            } catch (err) { flash(messageOf(err)); }
        });
        bar.appendChild(contentEdit);

        const allPresets = H('button', 'ywcc-home-tool ywcc-home-all-presets');
        allPresets.type = 'button';
        allPresets.appendChild(icon('preset'));
        allPresets.appendChild(H('span', '', '全部预设'));
        allPresets.addEventListener('click', function () { open('preset'); });
        bar.appendChild(allPresets);
        return bar;
    }

    function moduleDisplayMeta(mod) {
        const meta = MODULE_META[mod.id];
        if (meta) return meta;
        return {
            short: mod.label.slice(0, 6),
            ico: mod.kind === 'action' ? 'm_history' : 'modules',
            fg: '#7a8cff',
            bg: 'rgba(122,140,255,.16)'
        };
    }

    function makeCollapsibleBox(boxId, title, badgeText, opts) {
        opts = opts || {};
        const collapsed = isCollapsed(boxId);
        const box = H('section', 'ywcc-box' + (collapsed ? ' is-collapsed' : ''));
        box.dataset.ywccBox = boxId;
        const head = H('div', 'ywcc-box-head');
        const toggleBtn = H('button', 'ywcc-box-toggle');
        toggleBtn.type = 'button';
        toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        if (opts.ico) toggleBtn.appendChild(icon(opts.ico, 'ywcc-box-ico'));
        toggleBtn.appendChild(H('span', 'ywcc-box-title', title));
        const badge = H('span', 'ywcc-box-badge', badgeText || '');
        badge.hidden = !badgeText;
        toggleBtn.appendChild(badge);
        toggleBtn.addEventListener('click', function () {
            const next = !box.classList.contains('is-collapsed');
            box.classList.toggle('is-collapsed', next);
            toggleBtn.setAttribute('aria-expanded', next ? 'false' : 'true');
            setCollapsed(boxId, next);
        });
        head.appendChild(toggleBtn);
        if (opts.beforeChev) {
            head.appendChild(opts.beforeChev);
        }
        const chevBtn = H('button', 'ywcc-box-chev-btn');
        chevBtn.type = 'button';
        chevBtn.setAttribute('aria-label', '折叠或展开 ' + title);
        chevBtn.appendChild(icon('chev', 'ywcc-box-chev'));
        chevBtn.addEventListener('click', function () { toggleBtn.click(); });
        head.appendChild(chevBtn);
        if (opts.extra) {
            const extraWrap = H('div', 'ywcc-box-extra');
            extraWrap.appendChild(opts.extra);
            head.appendChild(extraWrap);
        }
        const body = H('div', 'ywcc-box-body');
        box.append(head, body);
        return { box: box, body: body, badge: badge, toggleBtn: toggleBtn };
    }

    function getTabLabel(tabId, fallback) {
        const map = ccPref('tabNames', null);
        if (map && typeof map === 'object' && typeof map[tabId] === 'string' && map[tabId].trim()) {
            return map[tabId].trim().slice(0, 12);
        }
        return fallback;
    }

    function setTabLabel(tabId, nextName) {
        const cur = ccPref('tabNames', null);
        const next = Object.assign({}, cur && typeof cur === 'object' && !Array.isArray(cur) ? cur : {});
        const clean = String(nextName || '').trim().slice(0, 12);
        if (clean) next[tabId] = clean;
        else delete next[tabId];
        setCcPref('tabNames', next);
        state.presetCatSig = '';
        renderHomePresetDirect();
    }

    const GRAPHEME_SEG = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
        ? new Intl.Segmenter('zh', { granularity: 'grapheme' })
        : null;

    function splitLabelIcon(raw) {
        const str = String(raw || '').trim();
        if (!str) return { emoji: null, text: '' };
        let emoji = null;
        let rest = str;
        if (GRAPHEME_SEG) {
            const it = GRAPHEME_SEG.segment(str)[Symbol.iterator]();
            const first = it.next();
            if (!first.done && first.value && /\p{Extended_Pictographic}/u.test(first.value.segment)) {
                emoji = first.value.segment;
                rest = str.slice(emoji.length).trim();
            }
        } else {
            const m = str.match(/^([\u{1F300}-\u{1FAFF}\u2600-\u27BF](?:\uFE0F|\u200D[\u{1F300}-\u{1FAFF}\u2600-\u27BF])*)\s*/u);
            if (m) {
                emoji = m[1];
                rest = str.slice(m[0].length).trim();
            }
        }
        // 清理前导剩余装饰符号与末尾 ✨
        rest = rest
            .replace(/^[\u2190-\u21FF\u2300-\u23FF\uFE0F\u200D]+\s*/gu, '')
            .replace(/\s*[\u2728\uFE0F]+(?=\)?$)/gu, '')
            .trim();
        return { emoji: emoji, text: rest || str };
    }

    function cleanUiLabel(raw) {
        return splitLabelIcon(raw).text;
    }

    function openStyleTagsModal(title, item, ids) {
        if (!state.panel || !item) return false;
        const parsed = readStyleTags(item.content);
        if (!parsed) return false;
        closeRadialOrbit({ replace: true });

        const uniqueTags = function (arr) {
            const seen = new Set();
            const out = [];
            for (let i = 0; i < arr.length; i++) {
                const v = arr[i];
                if (!v || seen.has(v)) continue;
                seen.add(v);
                out.push(v);
            }
            return out;
        };

        const overlay = H('div', 'ywcc-radial-overlay ywcc-editor-overlay');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-label', '文风TAG');

        const card = H('div', 'ywcc-radial-card ywcc-editor-card ywcc-stags-card');
        const head = H('div', 'ywcc-radial-head');
        const titleWrap = H('div', 'ywcc-radial-title-wrap');
        const icoBox = H('span', 'ywcc-radial-ico');
        icoBox.style.color = 'var(--ywcc-flame-ink)';
        icoBox.style.background = 'var(--ywcc-flame-soft)';
        icoBox.appendChild(icon('feather'));
        const titleCol = H('div', 'ywcc-radial-title-col');
        titleCol.append(
            H('strong', 'ywcc-radial-title', '文风TAG'),
            H('span', 'ywcc-radial-sub', '点选底色 · 拖 ⠿ 调序 · 自动保存')
        );
        titleWrap.append(icoBox, titleCol);

        const headActs = H('div', 'ywcc-stags-head-acts');
        const rawBtn = H('button', 'ywcc-radial-act ywcc-stags-raw-btn', '编辑原文');
        rawBtn.type = 'button';
        const closeBtn = iconButton('close', '关闭文风TAG', 'ywcc-radial-close');
        headActs.append(rawBtn, closeBtn);
        head.append(titleWrap, headActs);
        card.appendChild(head);

        const fixedSec = H('div', 'ywcc-stags-sec');
        fixedSec.appendChild(H('div', 'ywcc-stags-sec-title', '固定底色'));
        const fixedList = H('div', 'ywcc-stags-chips ywcc-stags-fixed');
        fixedSec.appendChild(fixedList);
        card.appendChild(fixedSec);

        const poolSec = H('div', 'ywcc-stags-sec');
        poolSec.appendChild(H('div', 'ywcc-stags-sec-title', '灵感 TAG 池'));
        const filter = H('input', 'ywcc-stags-input');
        filter.type = 'search';
        filter.placeholder = '查找 TAG';
        filter.setAttribute('aria-label', '查找 TAG');
        const poolList = H('div', 'ywcc-stags-chips ywcc-stags-pool');
        poolSec.append(filter, poolList);
        card.appendChild(poolSec);

        const form = H('form', 'ywcc-stags-form');
        const addInput = H('input', 'ywcc-stags-input');
        addInput.type = 'search';
        addInput.placeholder = '新增 TAG（不带 # 或空格）';
        addInput.setAttribute('aria-label', '新增 TAG');
        const addBtn = H('button', 'ywcc-wc-save ywcc-stags-add-btn', '添加');
        addBtn.type = 'submit';
        form.append(addInput, addBtn);
        card.appendChild(form);

        const foot = H('div', 'ywcc-stags-foot');
        const statusEl = H('span', 'ywcc-stags-status', '');
        statusEl.setAttribute('role', 'status');
        const retryBtn = H('button', 'ywcc-radial-act', '重试保存');
        retryBtn.type = 'button';
        retryBtn.hidden = true;
        foot.append(statusEl, retryBtn);
        card.appendChild(foot);

        const fixed = new Set(parsed.fixed);
        const pool = new Set(parsed.pool);
        const remembered = typeof deps.getStyleTagOrder === 'function' ? deps.getStyleTagOrder(item.id) : null;
        let order = Array.isArray(remembered)
            ? uniqueTags(remembered.filter(function (tag) { return tag && normalizeStyleTag(tag) === tag; }))
            : [];
        const selectedOrder = function () { return order.filter(function (tag) { return fixed.has(tag); }); };
        if (selectedOrder().join('\n') !== parsed.fixed.join('\n')) order = parsed.fixed.slice();

        const choices = new Map();
        let saved = parsed.content;
        let saving = false;
        let blocked = false;
        let closed = false;
        let drag = null;

        function setStatus(message, retryable) {
            statusEl.textContent = message || '';
            retryBtn.hidden = !retryable;
        }

        async function flush() {
            if (saving || closed || blocked) return;
            if (typeof deps.savePromptItem !== 'function') {
                setStatus('保存失败：未连接保存接口', false);
                return;
            }
            saving = true;
            closeBtn.disabled = true;
            rawBtn.disabled = true;
            try {
                while (!closed) {
                    const nextOrder = order.slice();
                    const additions = [];
                    pool.forEach(function (t) { if (parsed.pool.indexOf(t) < 0) additions.push(t); });
                    const removals = parsed.pool.filter(function (t) { return !pool.has(t); });
                    const next = replaceStyleTags(parsed, selectedOrder(), additions, removals);
                    if (next === saved) break;
                    setStatus('保存中…', false);
                    const res = await deps.savePromptItem(item.id, next, saved);
                    if (!res || res.ok !== true) {
                        const msg = (res && res.message) || '酒馆没有确认保存';
                        if (/变化|冲突|已切换|重新打开|mismatch|conflict/i.test(msg)) {
                            blocked = true;
                            setStatus('当前预设或条目已变化，请关闭后重新打开核对。', false);
                            return;
                        }
                        throw new Error(msg);
                    }
                    saved = next;
                    item.content = next;
                    item.expectedContent = next;
                    try { deps.setStyleTagOrder?.(item.id, nextOrder); } catch (e) {}
                    if (!closed) setStatus('已保存', false);
                }
            } catch (err) {
                if (!closed) setStatus('保存失败：' + (messageOf(err) || '请重试'), true);
            } finally {
                saving = false;
                closeBtn.disabled = false;
                rawBtn.disabled = false;
            }
        }

        function moveFixed(tag, target, shouldFocus) {
            if (blocked || !target || tag === target || !fixed.has(tag) || !fixed.has(target)) return;
            const current = selectedOrder();
            const index = current.indexOf(target);
            const fromIdx = current.indexOf(tag);
            if (index < 0 || fromIdx < 0) return;
            current.splice(fromIdx, 1);
            current.splice(index, 0, tag);
            let k = 0;
            order = order.map(function (entry) { return fixed.has(entry) ? current[k++] : entry; });
            renderFixed();
            if (shouldFocus && fixedList.children[index] && fixedList.children[index].firstElementChild) {
                try { fixedList.children[index].firstElementChild.focus({ preventScroll: true }); } catch (e) {}
            }
            void flush();
        }

        function renderFixed() {
            fixedList.replaceChildren();
            const list = selectedOrder();
            for (let i = 0; i < list.length; i++) {
                const tag = list[i];
                const itemEl = H('div', 'ywcc-stags-fixed-item');
                itemEl.dataset.styleFixed = tag;
                const handle = H('button', 'ywcc-stags-handle', '⠿');
                handle.type = 'button';
                handle.title = '拖动排序，也可用方向键';
                handle.setAttribute('aria-label', '移动固定底色 ' + tag);
                handle.addEventListener('pointerdown', function (ev) {
                    if (blocked || drag || ev.button !== 0) return;
                    try { handle.setPointerCapture(ev.pointerId); } catch (e) {}
                    drag = { tag: tag, id: ev.pointerId, x: ev.clientX, y: ev.clientY, target: null };
                });
                handle.addEventListener('keydown', function (ev) {
                    const delta = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[ev.key];
                    if (!delta) return;
                    ev.preventDefault();
                    const cur = selectedOrder();
                    moveFixed(tag, cur[cur.indexOf(tag) + delta], true);
                });
                const chip = H('button', 'ywcc-stags-chip is-fixed', '#' + tag + ' ×');
                chip.type = 'button';
                chip.setAttribute('aria-label', '移除固定底色 ' + tag);
                chip.setAttribute('aria-pressed', 'true');
                chip.addEventListener('click', function () {
                    toggleTag(tag);
                    try { choices.get(tag)?.chip?.focus({ preventScroll: true }); } catch (e) {}
                });
                itemEl.append(handle, chip);
                fixedList.appendChild(itemEl);
            }
            if (!fixed.size) {
                fixedList.appendChild(H('span', 'ywcc-stags-empty', '未选固定底色'));
            }
        }

        fixedList.addEventListener('pointermove', function (ev) {
            if (!drag || drag.id !== ev.pointerId) return;
            if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 5 && !drag.target) return;
            const hit = doc.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('[data-style-fixed]');
            const target = hit && fixedList.contains(hit) && hit.dataset.styleFixed !== drag.tag ? hit : null;
            if (target === drag.target) return;
            drag.target?.classList.remove('is-drop');
            target?.classList.add('is-drop');
            drag.target = target;
        });
        const endDrag = function (ev) {
            if (!drag || drag.id !== ev.pointerId) return;
            const cur = drag;
            drag = null;
            cur.target?.classList.remove('is-drop');
            if (ev.type === 'pointerup' && cur.target) {
                moveFixed(cur.tag, cur.target.dataset.styleFixed, true);
            }
        };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
            fixedList.addEventListener(type, endDrag);
        });

        function toggleTag(tag) {
            if (blocked) return;
            if (fixed.has(tag)) fixed.delete(tag);
            else {
                fixed.add(tag);
                if (order.indexOf(tag) < 0) order.push(tag);
            }
            const rec = choices.get(tag);
            if (rec && rec.chip) {
                const on = fixed.has(tag);
                rec.chip.setAttribute('aria-pressed', String(on));
                rec.chip.classList.toggle('is-on', on);
            }
            renderFixed();
            void flush();
        }

        function addChoice(tag) {
            const optEl = H('div', 'ywcc-stags-option');
            const on = fixed.has(tag);
            const chip = H('button', 'ywcc-stags-chip' + (on ? ' is-on' : ''), '#' + tag);
            chip.type = 'button';
            chip.setAttribute('aria-pressed', String(on));
            chip.addEventListener('click', function () { toggleTag(tag); });
            optEl.appendChild(chip);
            if (pool.has(tag) && !ORIGINAL_TAGS.has(tag)) {
                const rm = H('button', 'ywcc-stags-remove', '×');
                rm.type = 'button';
                rm.title = '删除自定义 TAG';
                rm.setAttribute('aria-label', '删除自定义 TAG ' + tag);
                rm.addEventListener('click', function () {
                    if (blocked) return;
                    fixed.delete(tag);
                    pool.delete(tag);
                    order = order.filter(function (entry) { return entry !== tag; });
                    choices.delete(tag);
                    optEl.remove();
                    renderFixed();
                    void flush();
                });
                optEl.appendChild(rm);
            }
            choices.set(tag, { item: optEl, chip: chip });
            poolList.appendChild(optEl);
        }

        const allTags = uniqueTags([].concat(parsed.fixed, ORIGINAL_FIXED_TAGS, parsed.pool));
        for (let i = 0; i < allTags.length; i++) addChoice(allTags[i]);
        renderFixed();

        function applyFilter() {
            const query = filter.value.trim().replace(/^#/, '').toLocaleLowerCase();
            choices.forEach(function (rec, tag) {
                rec.item.hidden = query ? tag.toLocaleLowerCase().indexOf(query) < 0 : false;
            });
        }
        filter.addEventListener('input', applyFilter);

        form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            if (blocked) return;
            const tag = normalizeStyleTag(addInput.value);
            if (!tag) {
                setStatus('请输入一个不带空格或分隔符的 TAG。', !retryBtn.hidden);
                return;
            }
            if (pool.has(tag)) {
                setStatus('TAG 池里已有这一项。', !retryBtn.hidden);
                return;
            }
            pool.add(tag);
            const prevRec = choices.get(tag);
            if (prevRec && prevRec.item) prevRec.item.remove();
            addChoice(tag);
            addInput.value = '';
            filter.value = '';
            applyFilter();
            try { choices.get(tag)?.item?.scrollIntoView?.({ block: 'nearest' }); } catch (e) {}
            void flush();
        });

        retryBtn.addEventListener('click', function () { void flush(); });

        const tryClose = function () {
            if (saving) {
                setStatus('正在保存，请稍候…', false);
                return;
            }
            closeRadialOrbit();
        };
        overlay.addEventListener('click', function (ev) {
            if (ev.target === overlay) tryClose();
        });
        closeBtn.addEventListener('click', tryClose);
        rawBtn.addEventListener('click', function () {
            if (saving) {
                setStatus('正在保存，请稍候…', false);
                return;
            }
            openPromptEditorModal(title, ids, { forceRaw: true });
        });
        overlay.__ywccOnClose = function () { closed = true; };

        overlay.appendChild(card);
        state.panel.appendChild(overlay);
        state.radialOverlay = overlay;
        syncBackGuardDepth({ allowPush: true });
        try { filter.focus({ preventScroll: true }); } catch (e) {}
        return true;
    }

    function openPromptEditorModal(title, ids, opts) {
        if (!state.panel) return;
        const list = typeof deps.readPromptItems === 'function' ? deps.readPromptItems(ids) : [];
        if (!list.length) {
            if (typeof deps.openOrbitEditor === 'function') deps.openOrbitEditor(title, ids);
            else flash('未能读取该条目正文。');
            return;
        }
        const canStyleTags = list.length === 1 && !!readStyleTags(list[0].content);
        if (!opts?.forceRaw && canStyleTags) {
            if (openStyleTagsModal(title, list[0], ids)) return;
        }
        closeRadialOrbit({ replace: true });
        const overlay = H('div', 'ywcc-radial-overlay ywcc-editor-overlay');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-label', '编辑正文：' + title);
        overlay.addEventListener('click', function (ev) {
            if (ev.target === overlay) closeRadialOrbit();
        });

        const card = H('div', 'ywcc-radial-card ywcc-editor-card');
        const head = H('div', 'ywcc-radial-head');
        const titleWrap = H('div', 'ywcc-radial-title-wrap');
        const icoBox = H('span', 'ywcc-radial-ico');
        icoBox.style.color = 'var(--ywcc-flame-ink)';
        icoBox.style.background = 'var(--ywcc-flame-soft)';
        icoBox.appendChild(icon('feather'));
        const titleCol = H('div', 'ywcc-radial-title-col');
        titleCol.append(H('strong', 'ywcc-radial-title', title));
        if (list.length > 1) titleCol.append(H('span', 'ywcc-radial-sub', '共 ' + list.length + ' 条'));
        titleWrap.append(icoBox, titleCol);
        const headActs = H('div', 'ywcc-stags-head-acts');
        const closeBtn = iconButton('close', '关闭正文编辑', 'ywcc-radial-close');
        closeBtn.addEventListener('click', closeRadialOrbit);
        if (canStyleTags) {
            const tagsBtn = H('button', 'ywcc-radial-act ywcc-stags-raw-btn', '文风TAG');
            tagsBtn.type = 'button';
            tagsBtn.addEventListener('click', function () {
                if (area.value !== list[0].content) {
                    flash('正文有未保存改动，请先保存后再切回文风TAG');
                    return;
                }
                openStyleTagsModal(title, list[0], ids);
            });
            headActs.append(tagsBtn, closeBtn);
        } else {
            headActs.appendChild(closeBtn);
        }
        head.append(titleWrap, headActs);
        card.appendChild(head);

        let curIdx = 0;
        const drafts = list.map(function (x) { return x.content; });
        let tabsEl = null;
        if (list.length > 1) {
            tabsEl = H('div', 'ywcc-editor-tabs');
            list.forEach(function (item, idx) {
                const tb = H('button', 'ywcc-editor-tab' + (idx === 0 ? ' is-active' : ''), item.name);
                tb.type = 'button';
                tb.addEventListener('click', function () {
                    drafts[curIdx] = area.value;
                    curIdx = idx;
                    area.value = drafts[curIdx];
                    countEl.textContent = area.value.length + ' 字';
                    tabsEl.querySelectorAll('.ywcc-editor-tab').forEach(function (b, i) { b.classList.toggle('is-active', i === curIdx); });
                });
                tabsEl.appendChild(tb);
            });
            card.appendChild(tabsEl);
        }

        const area = H('textarea', 'ywcc-editor-area');
        area.value = drafts[0];
        area.rows = 10;
        area.placeholder = '输入该条目的提示词正文…';
        card.appendChild(area);

        const foot = H('div', 'ywcc-editor-foot');
        const countEl = H('span', 'ywcc-editor-count', area.value.length + ' 字');
        area.addEventListener('input', function () {
            drafts[curIdx] = area.value;
            countEl.textContent = area.value.length + ' 字';
        });
        const btns = H('div', 'ywcc-editor-btns');
        const cancelBtn = H('button', 'ywcc-radial-act', '取消');
        cancelBtn.type = 'button';
        cancelBtn.addEventListener('click', closeRadialOrbit);
        const saveBtn = H('button', 'ywcc-wc-save', '保存正文');
        saveBtn.type = 'button';
        saveBtn.addEventListener('click', async function () {
            drafts[curIdx] = area.value;
            if (typeof deps.savePromptItem !== 'function') {
                flash('保存正文失败：未连接保存接口');
                return;
            }
            const dirtyIdx = [];
            for (let i = 0; i < list.length; i++) {
                if (drafts[i] !== list[i].content) dirtyIdx.push(i);
            }
            if (!dirtyIdx.length) {
                closeRadialOrbit();
                flash('「' + title + '」正文未改动');
                return;
            }
            saveBtn.disabled = true;
            saveBtn.textContent = '保存中…';
            try {
                for (let k = 0; k < dirtyIdx.length; k++) {
                    const idx = dirtyIdx[k];
                    const item = list[idx];
                    const nextText = drafts[idx];
                    const res = await deps.savePromptItem(item.id, nextText, item.expectedContent);
                    if (!res || !res.ok) {
                        saveBtn.disabled = false;
                        saveBtn.textContent = '保存正文';
                        flash((res && res.message) || '保存正文失败');
                        return;
                    }
                    item.content = nextText;
                    item.expectedContent = nextText;
                }
                closeRadialOrbit();
                flash('已保存「' + title + '」正文');
            } catch (err) {
                saveBtn.disabled = false;
                saveBtn.textContent = '保存正文';
                flash(messageOf(err) || '保存正文失败');
            }
        });
        btns.append(cancelBtn, saveBtn);
        foot.append(countEl, btns);
        card.appendChild(foot);
        overlay.appendChild(card);
        state.panel.appendChild(overlay);
        state.radialOverlay = overlay;
        syncBackGuardDepth({ allowPush: true });
        try { (card.querySelector('.ywcc-pdir-search-input') || closeBtn).focus({ preventScroll: true }); } catch (e) {}
    }

    function openTalkFloorsModal() {
        if (!state.panel || typeof deps.getPresetCatalog !== 'function') return;
        closeRadialOrbit({ replace: true });
        const overlay = H('div', 'ywcc-radial-overlay ywcc-editor-overlay');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-label', '按楼层管理本体讨论');
        overlay.addEventListener('click', function (ev) { if (ev.target === overlay) closeRadialOrbit(); });

        const card = H('div', 'ywcc-radial-card ywcc-editor-card');
        const head = H('div', 'ywcc-radial-head');
        const titleWrap = H('div', 'ywcc-radial-title-wrap');
        const icoBox = H('span', 'ywcc-radial-ico');
        icoBox.style.color = '#38bdf8';
        icoBox.style.background = 'rgba(56,189,248,.16)';
        icoBox.appendChild(icon('chat'));
        const titleCol = H('div', 'ywcc-radial-title-col');
        titleCol.append(H('strong', 'ywcc-radial-title', '本体讨论楼层显隐'), H('span', 'ywcc-radial-sub', '点击右侧按钮在 自动 / 隐藏 / 显示 间切换'));
        titleWrap.append(icoBox, titleCol);
        const closeBtn = iconButton('close', '关闭', 'ywcc-radial-close');
        closeBtn.addEventListener('click', closeRadialOrbit);
        head.append(titleWrap, closeBtn);
        card.appendChild(head);

        const listBox = H('div', 'ywcc-talk-list');
        function fillList() {
            listBox.replaceChildren();
            const cat = deps.getPresetCatalog();
            const floors = (cat && cat.talkInfo && cat.talkInfo.floors) || [];
            if (!floors.length) {
                listBox.appendChild(H('p', 'ywcc-radial-empty', '当前聊天还没有带 <talk> 的本体讨论楼层。'));
                return;
            }
            floors.forEach(function (fl) {
                const row = H('div', 'ywcc-talk-row');
                const txt = H('span', 'ywcc-talk-txt', '#' + (fl.id + 1) + ' · ' + fl.preview);
                const modeLabel = fl.mode === 'hide' ? '已隐藏' : (fl.mode === 'show' ? '强制显示' : (fl.hidden ? '随全局隐藏' : '随全局显示'));
                const btn = H('button', 'ywcc-radial-act' + (fl.hidden ? ' is-on' : ''), modeLabel);
                btn.type = 'button';
                btn.addEventListener('click', function () {
                    Promise.resolve(deps.toggleTalkFloorEntry?.(fl.id)).then(function () {
                        fillList();
                        state.presetCatSig = '';
                        renderHomePresetDirect();
                        renderHomeQuickActions();
                    });
                });
                row.append(txt, btn);
                listBox.appendChild(row);
            });
        }
        fillList();
        card.appendChild(listBox);
        overlay.appendChild(card);
        state.panel.appendChild(overlay);
        state.radialOverlay = overlay;
        syncBackGuardDepth({ allowPush: true });
        try { (card.querySelector('.ywcc-pdir-search-input') || closeBtn).focus({ preventScroll: true }); } catch (e) {}
    }

    function appendSchemeGlyph(container, scheme, fallbackIcon) {
        const src = scheme ? safeSchemeIconSrc(scheme.iconData) : '';
        if (src) {
            const img = doc.createElement('img');
            img.className = 'ywcc-scheme-img';
            img.alt = '';
            img.decoding = 'async';
            img.draggable = false;
            img.addEventListener('error', function () {
                img.remove();
                if (scheme && scheme.icon) container.appendChild(H('span', 'ywcc-scheme-glyph', scheme.icon));
                else if (fallbackIcon) container.appendChild(icon(fallbackIcon));
            });
            img.src = src;
            container.appendChild(img);
            return true;
        }
        if (scheme && scheme.icon) {
            container.appendChild(H('span', 'ywcc-scheme-glyph', scheme.icon));
            return true;
        }
        if (fallbackIcon) container.appendChild(icon(fallbackIcon));
        return false;
    }

    function getOrbitGroupsSafe() {
        const hubs = [];
        const schemes = getHomeSchemesSafe();
        const activeScheme = getActiveSchemeSafe();
        if (schemes.length || activeScheme) {
            const meta = ORBIT_META.__scheme__;
            hubs.push({
                key: '__scheme__',
                label: meta.label,
                ico: meta.ico,
                fg: meta.fg,
                bg: meta.bg,
                isScheme: true,
                activeScheme: activeScheme,
                activeLabel: activeScheme ? activeScheme.name : '未启用方案',
                activeValue: activeScheme ? activeScheme.id : '',
                schemes: schemes
            });
        }
        try {
            const raw = typeof deps.getOrbitGroups === 'function' ? deps.getOrbitGroups() : [];
            if (Array.isArray(raw)) {
                for (const g of raw) {
                    if (!g || !g.key || !Array.isArray(g.options) || !g.options.length) continue;
                    const meta = ORBIT_META[g.key] || { label: g.label || g.key, ico: 'orbit', fg: '#7a8cff', bg: 'rgba(122,140,255,.16)' };
                    hubs.push({
                        key: g.key,
                        label: meta.label || g.label,
                        section: g.section || '',
                        ico: meta.ico,
                        fg: meta.fg || '#7a8cff',
                        bg: meta.bg || 'rgba(122,140,255,.16)',
                        isScheme: false,
                        allowNone: !!g.allowNone,
                        allIds: Array.isArray(g.allIds) ? g.allIds : [],
                        options: g.options,
                        activeValue: g.activeValue || '',
                        activeLabel: g.activeLabel || '未开启'
                    });
                }
            }
        } catch (err) {
            console.error('[余小温主控] 读取常用快切失败', err);
        }
        const order = getOrbitOrder();
        hubs.sort(function (a, b) {
            const ia = order.indexOf(a.key);
            const ib = order.indexOf(b.key);
            const fa = ia < 0 ? (ORBIT_ORDER.indexOf(a.key) < 0 ? 999 : 500 + ORBIT_ORDER.indexOf(a.key)) : ia;
            const fb = ib < 0 ? (ORBIT_ORDER.indexOf(b.key) < 0 ? 999 : 500 + ORBIT_ORDER.indexOf(b.key)) : ib;
            return fa - fb;
        });
        return hubs;
    }

    function orbitSignatureOf(hubs, topIds) {
        return (state.orbitExtraOpen ? '1' : '0') + '|' + (getOrbitMoreExpanded() ? '1' : '0') + '|' + getOrbitCompactLimit() + '|' + topIds.join(',') + '|' + getOrbitOrder().join(',') + '|' + hubs.map(function (h) {
            const sIco = h.activeScheme ? ((h.activeScheme.icon || '') + ':' + (h.activeScheme.iconData || '').slice(0, 24)) : '';
            return h.key + ':' + h.activeValue + ':' + h.activeLabel + ':' + sIco + ':' + (h.isScheme ? (h.schemes || []).length : (h.options || []).length);
        }).join(';');
    }

    function closeRadialOrbit(opts) {
        if (!state.radialOverlay) return;
        const el = state.radialOverlay;
        state.radialOverlay = null;
        if (el.parentNode) el.parentNode.removeChild(el);
        if (typeof el.__ywccOnClose === 'function') {
            try { el.__ywccOnClose(); } catch (e) {}
        }
        const skipHistory = !!(opts && typeof opts === 'object' && (opts.replace || opts.fromPopstate));
        if (!skipHistory && state.open) syncBackGuardDepth({ allowPush: false });
    }

    function openRadialOrbit(hubKey) {
        if (!state.panel) return;
        const hubs = getOrbitGroupsSafe();
        const hub = hubs.find(function (h) { return h.key === hubKey; });
        if (!hub) return;
        closeRadialOrbit({ replace: true });

        const overlay = H('div', 'ywcc-radial-overlay');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-label', hub.label + ' 星轨快切');
        overlay.addEventListener('click', function (ev) {
            if (ev.target === overlay) closeRadialOrbit();
        });

        const card = H('div', 'ywcc-radial-card');
        const head = H('div', 'ywcc-radial-head');
        const titleWrap = H('div', 'ywcc-radial-title-wrap');
        const icoBox = H('span', 'ywcc-radial-ico');
        icoBox.style.color = hub.fg || 'var(--ywcc-flame)';
        icoBox.style.background = hub.bg || 'var(--ywcc-flame-soft)';
        if (hub.isScheme && hub.activeScheme) appendSchemeGlyph(icoBox, hub.activeScheme, hub.ico);
        else icoBox.appendChild(icon(hub.ico));
        const titleCol = H('div', 'ywcc-radial-title-col');
        titleCol.append(H('strong', 'ywcc-radial-title', hub.label), H('span', 'ywcc-radial-sub', '当前 · ' + cleanUiLabel(hub.activeLabel)));
        titleWrap.append(icoBox, titleCol);
        const closeBtn = iconButton('close', '关闭快切弹窗', 'ywcc-radial-close');
        closeBtn.addEventListener('click', closeRadialOrbit);
        head.append(titleWrap, closeBtn);
        card.appendChild(head);

        let items = [];
        if (hub.isScheme) {
            items = (hub.schemes || []).map(function (s) {
                return {
                    id: s.id,
                    label: s.name,
                    scheme: s,
                    active: !!s.active,
                    onPick: function () {
                        closeRadialOrbit();
                        runScheme(s);
                    }
                };
            });
        } else {
            items = (hub.options || []).map(function (o) {
                const optLabel = cleanUiLabel(o.label);
                const isNoneOpt = o.value === 'none' || o.value === '__off__' || (Array.isArray(o.ids) && o.ids.length === 0) || /^(?:不开|关闭|默认|不限)/.test(optLabel);
                return {
                    id: o.value,
                    label: optLabel,
                    active: !!o.active,
                    isOff: isNoneOpt,
                    onPick: function () {
                        const ok = deps.applyOrbitOption?.(hub.key, o.value);
                        closeRadialOrbit();
                        if (ok !== false) {
                            flash('已切换 · ' + hub.label + '：' + optLabel);
                            state.orbitSig = '';
                            renderHomeOrbit();
                            refresh();
                        } else {
                            flash('切换未生效，请检查当前预设。');
                        }
                    }
                };
            });
            const hasOffOpt = items.some(function (it) { return it.isOff || it.id === '__off__' || it.id === 'none' || /^(?:不开|关闭|默认|不限)/.test(it.label); });
            if (hub.allowNone && !hasOffOpt) {
                items.push({
                    id: '__off__',
                    label: '关闭',
                    active: !hub.activeValue,
                    isOff: true,
                    onPick: function () {
                        const ok = deps.applyOrbitOption?.(hub.key, '__off__');
                        closeRadialOrbit();
                        if (ok !== false) {
                            flash('已关闭 · ' + hub.label);
                            state.orbitSig = '';
                            renderHomeOrbit();
                            refresh();
                        }
                    }
                });
            }
        }

        const appendRadialItemGlyph = function (targetBtn, item, parsed) {
            if (item.scheme && (item.scheme.iconData || item.scheme.icon)) {
                const wrap = H('span', 'ywcc-radial-scheme-ico');
                appendSchemeGlyph(wrap, item.scheme, null);
                targetBtn.appendChild(wrap);
                return;
            }
            if (parsed.emoji) targetBtn.appendChild(H('span', 'ywcc-radial-emoji', parsed.emoji));
        };

        let radialStage = null;
        let radialSats = [];
        const longOptionCount = items.filter(function (it) {
            return splitLabelIcon(it.label).text.length >= 8;
        }).length;
        const preferGrid = items.length >= 7 || (items.length >= 4 && longOptionCount >= 2);
        if (!items.length) {
            card.appendChild(H('p', 'ywcc-radial-empty', hub.isScheme ? '还没有在首页显示的预设方案。' : '当前预设没有找到该组条目。'));
        } else if (items.length <= 3) {
            const seg = H('div', 'ywcc-radial-seg' + (items.length === 2 ? ' is-two' : ''));
            items.forEach(function (item) {
                const parsed = splitLabelIcon(item.label);
                const sat = H('button', 'ywcc-radial-seg-btn ywcc-radial-sat' + (item.active ? ' is-active' : '') + (item.isOff ? ' is-off' : ''));
                sat.type = 'button';
                sat.title = parsed.text;
                appendRadialItemGlyph(sat, item, parsed);
                sat.appendChild(H('span', 'ywcc-radial-sat-text', parsed.text));
                sat.addEventListener('click', item.onPick);
                seg.appendChild(sat);
            });
            card.appendChild(seg);
        } else if (!preferGrid) {
            const stage = H('div', 'ywcc-radial-stage');
            const ringOuter = H('div', 'ywcc-radial-ring is-outer');
            const ringInner = H('div', 'ywcc-radial-ring is-inner');
            const center = H('div', 'ywcc-radial-center');
            const activeClean = cleanUiLabel(hub.activeLabel);
            center.append(H('span', 'ywcc-radial-center-name', hub.label), H('span', 'ywcc-radial-center-val', activeClean));
            stage.append(ringOuter, ringInner, center);
            const count = items.length;
            const initRadius = isMobile() ? 84 : 102;
            items.forEach(function (item, idx) {
                const angle = (-Math.PI / 2) + (idx * 2 * Math.PI / count);
                const dx = Math.round(Math.cos(angle) * initRadius);
                const dy = Math.round(Math.sin(angle) * initRadius);
                const parsed = splitLabelIcon(item.label);
                const sat = H('button', 'ywcc-radial-sat' + (item.active ? ' is-active' : '') + (item.isOff ? ' is-off' : ''));
                sat.type = 'button';
                sat.style.setProperty('--ywcc-rx', dx + 'px');
                sat.style.setProperty('--ywcc-ry', dy + 'px');
                sat.title = parsed.text;
                appendRadialItemGlyph(sat, item, parsed);
                sat.appendChild(H('span', 'ywcc-radial-sat-text', parsed.text));
                sat.addEventListener('click', item.onPick);
                stage.appendChild(sat);
                radialSats.push({ el: sat, angle: angle });
            });
            radialStage = stage;
            card.appendChild(stage);
        } else {
            const grid = H('div', 'ywcc-radial-grid');
            items.forEach(function (item) {
                const parsed = splitLabelIcon(item.label);
                const sat = H('button', 'ywcc-radial-pill ywcc-radial-sat' + (item.active ? ' is-active' : '') + (item.isOff ? ' is-off' : ''));
                sat.type = 'button';
                sat.title = parsed.text;
                appendRadialItemGlyph(sat, item, parsed);
                sat.appendChild(H('span', 'ywcc-radial-sat-text', parsed.text));
                sat.addEventListener('click', item.onPick);
                grid.appendChild(sat);
            });
            card.appendChild(grid);
        }

        const foot = H('div', 'ywcc-radial-foot');
        if (hub.isScheme) {
            const activeItem = (hub.schemes || []).find(function (s) { return s.active; });
            if (activeItem && activeItem.configure) {
                const cfgBtn = H('button', 'ywcc-radial-act', '⚙ 修改方案');
                cfgBtn.type = 'button';
                cfgBtn.addEventListener('click', function () { closeRadialOrbit(); callSchemeAction(activeItem, 'configure'); });
                foot.appendChild(cfgBtn);
            }
            if (activeItem && activeItem.overwrite) {
                const ovBtn = H('button', 'ywcc-radial-act', '↻ 更新当前方案');
                ovBtn.type = 'button';
                ovBtn.addEventListener('click', function () { closeRadialOrbit(); callSchemeAction(activeItem, 'overwrite'); });
                foot.appendChild(ovBtn);
            }
            const mgrBtn = H('button', 'ywcc-radial-act', '管理方案');
            mgrBtn.type = 'button';
            mgrBtn.addEventListener('click', function () { closeRadialOrbit(); open('modules', 'card:psnap'); });
            foot.appendChild(mgrBtn);
        } else {
            if (hub.allIds && hub.allIds.length) {
                const edBtn = H('button', 'ywcc-radial-act', '✎ 编辑条目正文');
                edBtn.type = 'button';
                edBtn.addEventListener('click', function () {
                    openPromptEditorModal(hub.label, hub.allIds);
                });
                foot.appendChild(edBtn);
            }
            const pinned = getOrbitTopIds().indexOf(hub.key) >= 0;
            const pinBtn = H('button', 'ywcc-radial-act', pinned ? '★ 移出顶栏快切' : '☆ 钉到顶栏快切');
            pinBtn.type = 'button';
            pinBtn.addEventListener('click', function () {
                const added = toggleOrbitPin(hub.key);
                pinBtn.textContent = added ? '★ 移出顶栏快切' : '☆ 钉到顶栏快切';
                flash(added ? '已钉选到顶部星轨快切' : '已移回二次展开区');
            });
            foot.appendChild(pinBtn);
        }
        card.appendChild(foot);
        overlay.appendChild(card);
        state.panel.appendChild(overlay);
        state.radialOverlay = overlay;
        syncBackGuardDepth({ allowPush: true });
        try { (card.querySelector('.ywcc-pdir-search-input') || closeBtn).focus({ preventScroll: true }); } catch (e) {}
        if (radialStage && radialSats.length) {
            const layoutRadial = function () {
                if (!radialStage.isConnected) return;
                const w = radialStage.getBoundingClientRect().width;
                if (w <= 0) return;
                const r = Math.max(76, Math.min(108, Math.round(w * 0.34)));
                radialSats.forEach(function (s) {
                    s.el.style.setProperty('--ywcc-rx', Math.round(Math.cos(s.angle) * r) + 'px');
                    s.el.style.setProperty('--ywcc-ry', Math.round(Math.sin(s.angle) * r) + 'px');
                });
            };
            layoutRadial();
            if (typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(layoutRadial);
        }
    }

    function buildOrbitTile(hub, isPinned, showPinBtn) {
        const wrap = H('div', 'ywcc-orbit-item' + (isPinned ? ' is-pinned' : '') + (hub.isScheme ? ' is-scheme' : '') + (showPinBtn ? ' has-pin is-draggable' : ''));
        wrap.dataset.ywccDragKey = hub.key;
        if (showPinBtn) {
            const grip = H('span', 'ywcc-drag-grip');
            grip.title = '按住拖动调顺序';
            grip.appendChild(icon('grip'));
            wrap.appendChild(grip);
        }
        const btn = H('button', 'ywcc-orbit-pill');
        btn.type = 'button';
        btn.dataset.ywccOrbit = hub.key;
        const ico = H('span', 'ywcc-orbit-ico');
        if (hub.fg) ico.style.color = hub.fg;
        if (hub.bg) ico.style.background = hub.bg;
        if (hub.isScheme && hub.activeScheme) appendSchemeGlyph(ico, hub.activeScheme, hub.ico);
        else ico.appendChild(icon(hub.ico));
        const txt = H('span', 'ywcc-orbit-txt');
        const valText = cleanUiLabel(hub.activeLabel);
        txt.append(H('span', 'ywcc-orbit-label', cleanUiLabel(hub.label)), H('span', 'ywcc-orbit-val', valText));
        btn.title = cleanUiLabel(hub.label) + ' · ' + valText;
        btn.append(ico, txt);
        btn.addEventListener('click', function () { openRadialOrbit(hub.key); });
        wrap.appendChild(btn);
        if (showPinBtn) {
            const pin = H('button', 'ywcc-orbit-pin' + (isPinned ? ' is-on' : ''));
            pin.type = 'button';
            pin.title = isPinned ? '从顶部快切移出' : '收藏到顶部快切';
            pin.setAttribute('aria-label', pin.title);
            pin.setAttribute('aria-pressed', isPinned ? 'true' : 'false');
            pin.appendChild(icon(isPinned ? 'starFilled' : 'star'));
            pin.addEventListener('click', function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                const added = toggleOrbitPin(hub.key);
                flash(added ? ('已收藏「' + hub.label + '」到顶部') : ('已把「' + hub.label + '」移到展开区'));
            });
            wrap.appendChild(pin);
        }
        return wrap;
    }

    function renderHomeOrbit() {
        const host = state.refs.homeOrbitHost;
        const box = state.refs.homeOrbitBox;
        if (!host || !host.isConnected) return;
        const hubs = getOrbitGroupsSafe();
        const topIds = getOrbitTopIds();
        const sig = orbitSignatureOf(hubs, topIds);
        if (box) box.hidden = !hubs.length;
        if (!hubs.length) {
            host.replaceChildren();
            state.orbitSig = '';
            return;
        }
        if (host.firstChild && sig === state.orbitSig) return;
        const savedScroll = state.scrollEl ? state.scrollEl.scrollTop : 0;
        state.orbitSig = sig;
        host.replaceChildren();

        const topSet = new Set(topIds);
        const topHubs = [];
        topIds.forEach(function (id) {
            const found = hubs.find(function (h) { return h.key === id; });
            if (found) topHubs.push(found);
        });
        const extraHubs = hubs.filter(function (h) { return !topSet.has(h.key); });

        if (state.refs.homeOrbitBadge) {
            state.refs.homeOrbitBadge.textContent = '';
            state.refs.homeOrbitBadge.hidden = true;
        }
        if (state.refs.homeOrbitPlusBtn) {
            state.refs.homeOrbitPlusBtn.hidden = !extraHubs.length && !topHubs.length;
            state.refs.homeOrbitPlusBtn.classList.toggle('is-open', state.orbitExtraOpen);
            state.refs.homeOrbitPlusBtn.setAttribute('aria-expanded', state.orbitExtraOpen ? 'true' : 'false');
            state.refs.homeOrbitPlusBtn.title = state.orbitExtraOpen
                ? '收起快切编辑'
                : ('展开更多快切（可拖动调位置、点 ★ 收藏）');
            const lbl = state.refs.homeOrbitPlusBtn.querySelector('.ywcc-orbit-plus-lbl');
            if (lbl) lbl.textContent = state.orbitExtraOpen ? '完成' : ('展开 (' + extraHubs.length + ')');
        }

        if (state.orbitExtraOpen) {
            const bar = H('div', 'ywcc-edit-toolbar');
            bar.appendChild(H('span', 'ywcc-edit-hint', '按住 ⋮⋮ 拖动调序 · 拖虚线设默认显示数 · 点 ★ 收藏'));
            const rst = H('button', 'ywcc-edit-mini-btn', '恢复默认');
            rst.type = 'button';
            rst.addEventListener('click', function () {
                setCcPref('orbitTopVer', 2);
                setCcPref('orbitTop', DEFAULT_ORBIT_TOP.slice());
                setCcPref('orbitOrder', ORBIT_ORDER.slice());
                setOrbitCompactLimit(4);
                setOrbitMoreExpanded(false);
                state.orbitSig = '';
                renderHomeOrbit();
                flash('常用快切已恢复默认排序与显示数');
            });
            bar.appendChild(rst);
            host.appendChild(bar);
        }

        if (topHubs.length) {
            const compactLimit = getOrbitCompactLimit();
            const orbitExpanded = getOrbitMoreExpanded();
            const canFoldTop = !state.orbitExtraOpen && topHubs.length > compactLimit;
            const shownTop = (canFoldTop && !orbitExpanded) ? topHubs.slice(0, compactLimit) : topHubs;
            const topGrid = H('div', 'ywcc-orbit-grid');
            const topItemEls = [];
            shownTop.forEach(function (hub) {
                const el = buildOrbitTile(hub, true, state.orbitExtraOpen);
                topItemEls.push(el);
                topGrid.appendChild(el);
            });
            host.appendChild(topGrid);

            if (state.orbitExtraOpen && topHubs.length > 1) {
                const totalTop = topHubs.length;
                let curLimit = Math.max(1, Math.min(compactLimit, totalTop));

                const foldLine = H('div', 'ywcc-orbit-fold-line');
                foldLine.dataset.ywccOrbitFoldLimit = String(curLimit);
                const dashL = H('span', 'ywcc-orbit-fold-dash');
                const pill = H('div', 'ywcc-orbit-fold-pill');
                const decBtn = H('button', 'ywcc-orbit-fold-step', '−');
                decBtn.type = 'button';
                decBtn.dataset.ywccNodrag = '1';
                decBtn.title = '减少默认显示数量';
                decBtn.setAttribute('aria-label', '减少默认显示数量');
                const gripBtn = H('button', 'ywcc-orbit-fold-grip');
                gripBtn.type = 'button';
                gripBtn.title = '拖动此虚线调整收起时默认显示的快切数量（支持方向键）';
                const gripLbl = H('span', 'ywcc-orbit-fold-lbl', '');
                gripBtn.append(H('span', 'ywcc-orbit-fold-dots', '⠿'), gripLbl);
                const incBtn = H('button', 'ywcc-orbit-fold-step', '+');
                incBtn.type = 'button';
                incBtn.dataset.ywccNodrag = '1';
                incBtn.title = '增加默认显示数量';
                incBtn.setAttribute('aria-label', '增加默认显示数量');
                pill.append(decBtn, gripBtn, incBtn);
                const dashR = H('span', 'ywcc-orbit-fold-dash');
                foldLine.append(dashL, pill, dashR);

                const applyFoldVisual = function (n) {
                    const clamped = Math.max(1, Math.min(totalTop, n));
                    curLimit = clamped;
                    foldLine.dataset.ywccOrbitFoldLimit = String(clamped);
                    topGrid.insertBefore(foldLine, topItemEls[clamped] || null);
                    topItemEls.forEach(function (el, idx) {
                        el.classList.toggle('is-below-fold', idx >= clamped);
                    });
                    const isAll = clamped >= totalTop;
                    gripLbl.textContent = isAll
                        ? ('默认全显(' + totalTop + ') · 上拖折叠')
                        : ('默认显示前 ' + clamped + ' 个 · 拖动调线');
                    gripBtn.setAttribute('aria-label', isAll
                        ? ('当前默认全部显示 ' + totalTop + ' 个常用快切，拖动或按方向键可调整')
                        : ('当前收起时默认显示前 ' + clamped + ' 个常用快切，拖动或按方向键可调整'));
                    decBtn.disabled = clamped <= 1;
                    incBtn.disabled = clamped >= totalTop;
                };

                const commitLimit = function (next) {
                    const clamped = Math.max(1, Math.min(totalTop, next));
                    const prevSaved = getOrbitCompactLimit();
                    applyFoldVisual(clamped);
                    setOrbitCompactLimit(clamped);
                    if (clamped < totalTop) setOrbitMoreExpanded(false);
                    state.orbitSig = orbitSignatureOf(hubs, topIds);
                    if (clamped !== prevSaved) {
                        flash(clamped >= totalTop
                            ? ('已设为默认全部显示（' + totalTop + ' 个）')
                            : ('收起时默认显示前 ' + clamped + ' 个快切'));
                    }
                };

                decBtn.addEventListener('click', function (ev) {
                    ev.stopPropagation();
                    commitLimit(curLimit - 1);
                });
                incBtn.addEventListener('click', function (ev) {
                    ev.stopPropagation();
                    commitLimit(curLimit + 1);
                });
                gripBtn.addEventListener('keydown', function (ev) {
                    if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') {
                        ev.preventDefault();
                        commitLimit(curLimit - 1);
                    } else if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') {
                        ev.preventDefault();
                        commitLimit(curLimit + 1);
                    }
                });

                const startLineDrag = function (ev) {
                    if (ev.button !== undefined && ev.button !== 0) return;
                    if (ev.target && ev.target.closest && ev.target.closest('.ywcc-orbit-fold-step')) return;
                    ev.preventDefault();
                    ev.stopPropagation();

                    const startLimit = curLimit;
                    const lineRect = foldLine.getBoundingClientRect();
                    const lineSpace = Math.max(0, lineRect.height + 6);
                    // Normalize item rects as if the divider had zero height so dragging never jitters.
                    const normItems = topItemEls.map(function (el, idx) {
                        const r = el.getBoundingClientRect();
                        const shiftY = idx >= startLimit ? lineSpace : 0;
                        return {
                            idx: idx,
                            left: r.left,
                            right: r.right,
                            top: r.top - shiftY,
                            bottom: r.bottom - shiftY,
                            midX: (r.left + r.right) / 2,
                            midY: (r.top + r.bottom) / 2 - shiftY
                        };
                    });
                    const rows = [];
                    normItems.forEach(function (it) {
                        const last = rows[rows.length - 1];
                        if (last && Math.abs(it.top - last.top) <= 14) {
                            last.items.push(it);
                            last.top = Math.min(last.top, it.top);
                            last.bottom = Math.max(last.bottom, it.bottom);
                            last.midY = (last.top + last.bottom) / 2;
                            last.endCount = it.idx + 1;
                        } else {
                            rows.push({
                                top: it.top,
                                bottom: it.bottom,
                                midY: it.midY,
                                startIdx: it.idx,
                                endCount: it.idx + 1,
                                items: [it]
                            });
                        }
                    });

                    const computeTarget = function (clientX, clientY) {
                        if (rows.length === 1) {
                            // Wide single-row layout: horizontal drag picks exact cutoff 1..N
                            const row = rows[0];
                            let count = 1;
                            for (let i = 0; i < row.items.length; i++) {
                                if (clientX >= row.items[i].midX) count = i + 1;
                            }
                            return Math.max(1, Math.min(totalTop, count));
                        }
                        // Multi-row layout: dragging across rows snaps cleanly to row boundaries (e.g. 2, 4, 6)
                        if (clientY < rows[0].top + 6) {
                            // Dragged to very top edge: allow 1 if pointer is clearly on first item, else first row end
                            return (rows[0].items.length > 1 && clientX < rows[0].items[0].right) ? 1 : rows[0].endCount;
                        }
                        for (let r = 0; r < rows.length - 1; r++) {
                            if (clientY < rows[r + 1].midY) {
                                return rows[r].endCount;
                            }
                        }
                        return totalTop;
                    };

                    foldLine.classList.add('is-dragging');
                    const onMove = function (mv) {
                        mv.preventDefault();
                        const next = computeTarget(mv.clientX, mv.clientY);
                        if (next !== curLimit) applyFoldVisual(next);
                    };
                    const finish = function (commit) {
                        win.removeEventListener('pointermove', onMove, true);
                        win.removeEventListener('pointerup', onUp, true);
                        win.removeEventListener('pointercancel', onCancel, true);
                        foldLine.classList.remove('is-dragging');
                        if (commit) commitLimit(curLimit);
                        else applyFoldVisual(startLimit);
                    };
                    const onUp = function () { finish(true); };
                    const onCancel = function () { finish(false); };
                    win.addEventListener('pointermove', onMove, true);
                    win.addEventListener('pointerup', onUp, true);
                    win.addEventListener('pointercancel', onCancel, true);
                };
                foldLine.addEventListener('pointerdown', startLineDrag);
                applyFoldVisual(curLimit);
            }

            if (canFoldTop) {
                const moreBtn = H('button', 'ywcc-tbox-more-btn ywcc-orbit-more-btn' + (orbitExpanded ? ' is-open' : ''));
                moreBtn.type = 'button';
                moreBtn.setAttribute('aria-expanded', orbitExpanded ? 'true' : 'false');
                moreBtn.setAttribute('aria-label', orbitExpanded ? '收起其余常用快切' : ('展开其余 ' + (topHubs.length - compactLimit) + ' 项常用快切'));
                moreBtn.title = orbitExpanded ? '收起其余常用快切' : ('展开其余 ' + (topHubs.length - compactLimit) + ' 项常用快切');
                moreBtn.appendChild(icon('chev', 'ywcc-tbox-more-chev'));
                moreBtn.addEventListener('click', function () {
                    setOrbitMoreExpanded(!orbitExpanded);
                    state.orbitSig = '';
                    renderHomeOrbit();
                });
                host.appendChild(moreBtn);
            }
            if (state.orbitExtraOpen && topHubs.length > 1) {
                bindDragReorder(
                    topGrid,
                    '.ywcc-orbit-item',
                    'data-ywcc-drag-key',
                    function () { return topHubs.map(function (h) { return h.key; }); },
                    function (nextTop) {
                        setCcPref('orbitTopVer', 2);
                        setCcPref('orbitTop', nextTop);
                        state.orbitSig = '';
                        renderHomeOrbit();
                        flash('已调整常用快切顺序');
                    },
                    { handleSelector: '.ywcc-drag-grip' }
                );
            }
        } else {
            host.appendChild(H('p', 'ywcc-orbit-empty', '尚未收藏常驻快切，点右上角「+ 展开」即可收藏。'));
        }

        if (state.orbitExtraOpen && extraHubs.length) {
            const subGrid = H('div', 'ywcc-orbit-grid is-extra');
            extraHubs.forEach(function (hub) {
                subGrid.appendChild(buildOrbitTile(hub, false, true));
            });
            host.appendChild(subGrid);
            if (extraHubs.length > 1) {
                bindDragReorder(
                    subGrid,
                    '.ywcc-orbit-item',
                    'data-ywcc-drag-key',
                    function () { return extraHubs.map(function (h) { return h.key; }); },
                    function (nextExtra) {
                        const merged = topHubs.map(function (h) { return h.key; }).concat(nextExtra);
                        setCcPref('orbitOrder', merged);
                        state.orbitSig = '';
                        renderHomeOrbit();
                        flash('已调整快切排序');
                    },
                    { handleSelector: '.ywcc-drag-grip' }
                );
            }
        }
        if (state.scrollEl && state.scrollEl.scrollTop !== savedScroll) {
            state.scrollEl.scrollTop = savedScroll;
        }
    }

    function renderHomeToolbox() {
        const host = state.refs.homeToolboxHost;
        if (!host || !host.isConnected) return;
        const savedScroll = state.scrollEl ? state.scrollEl.scrollTop : 0;
        const result = getModulesSafe();
        const hidden = getHiddenModules();
        const editing = !!state.toolboxEditOpen;
        const order = getToolboxOrder();
        const allTools = result.modules.filter(function (m) {
            if (m.id === 'card:presetstore') return false;
            if (QUICK_ACTION_META[m.id]) return false;
            return true;
        });
        allTools.sort(function (a, b) {
            const ia = order.indexOf(a.id);
            const ib = order.indexOf(b.id);
            const fa = ia < 0 ? (TOOLBOX_ORDER.indexOf(a.id) < 0 ? 999 : 500 + TOOLBOX_ORDER.indexOf(a.id)) : ia;
            const fb = ib < 0 ? (TOOLBOX_ORDER.indexOf(b.id) < 0 ? 999 : 500 + TOOLBOX_ORDER.indexOf(b.id)) : ib;
            return fa - fb;
        });
        const list = editing ? allTools : allTools.filter(function (m) { return !hidden.has(m.id); });

        if (state.refs.homeToolboxEditBtn) {
            state.refs.homeToolboxEditBtn.classList.toggle('is-open', editing);
            state.refs.homeToolboxEditBtn.setAttribute('aria-expanded', editing ? 'true' : 'false');
            const lbl = state.refs.homeToolboxEditBtn.querySelector('.ywcc-tbox-edit-lbl');
            if (lbl) lbl.textContent = editing ? '完成' : '编辑';
        }

        host.replaceChildren();
        if (result.error) {
            host.appendChild(noteCard('模块清单暂时读不到', result.error, { error: true }));
            return;
        }
        if (state.refs.homeToolboxBadge) {
            state.refs.homeToolboxBadge.textContent = '';
            state.refs.homeToolboxBadge.hidden = true;
        }

        if (editing) {
            const bar = H('div', 'ywcc-edit-toolbar');
            bar.appendChild(H('span', 'ywcc-edit-hint', '拖动调位置 · 点右上角眼睛显隐'));
            const rst = H('button', 'ywcc-edit-mini-btn', '恢复默认');
            rst.type = 'button';
            rst.addEventListener('click', function () {
                setCcPref('toolboxOrder', TOOLBOX_ORDER.slice());
                setCcPref('hiddenModules', []);
                setCcPref('quickActionOrder', HOME_QUICK_ACTION_ORDER.slice());
                setCcPref('hiddenQuickActions', []);
                renderHomeToolbox();
                flash('工具箱排序与显隐已恢复默认');
            });
            bar.appendChild(rst);
            host.appendChild(bar);
        }

        if (!list.length) {
            host.appendChild(H('p', 'ywcc-orbit-empty', '工具箱图标已全部隐藏，点右上角「编辑」可重新显示。'));
        } else {
            const foldLimit = toolboxCompactLimit();
            state.toolboxCompactLimit = foldLimit;
            const toolboxExpanded = getToolboxExpanded();
            const canFold = !editing && list.length > foldLimit;
            const shown = (canFold && !toolboxExpanded) ? list.slice(0, foldLimit) : list;
            const grid = H('div', 'ywcc-tbox-grid' + (canFold && !toolboxExpanded ? ' is-compact' : '') + (editing ? ' is-editing' : ''));
            shown.forEach(function (mod) {
                const meta = moduleDisplayMeta(mod);
                const isHidden = hidden.has(mod.id);
                const tile = H(editing ? 'div' : 'button', 'ywcc-tbox-tile' + (editing ? ' is-editing-tile' : '') + (isHidden ? ' is-hidden-edit' : ''));
                if (!editing) tile.type = 'button';
                tile.dataset.ywccTile = mod.id;
                tile.dataset.ywccDragKey = mod.id;
                tile.title = editing ? ('拖动调顺序 · 点眼睛切换显隐：' + meta.short) : (mod.label + (mod.description ? ' — ' + mod.description : ''));
                if (editing) {
                    const eyeBtn = H('button', 'ywcc-eye-badge' + (isHidden ? ' is-off' : ''));
                    eyeBtn.type = 'button';
                    eyeBtn.dataset.ywccNodrag = '1';
                    eyeBtn.title = isHidden ? ('显示「' + meta.short + '」') : ('隐藏「' + meta.short + '」');
                    eyeBtn.setAttribute('aria-label', eyeBtn.title);
                    eyeBtn.appendChild(icon(isHidden ? 'eyeOff' : 'eye'));
                    eyeBtn.addEventListener('click', function (ev) {
                        ev.stopPropagation();
                        toggleModuleHidden(mod.id);
                    });
                    tile.appendChild(eyeBtn);
                }
                const ico = H('span', 'ywcc-tbox-ico');
                if (meta.fg) ico.style.color = meta.fg;
                if (meta.bg) ico.style.background = meta.bg;
                ico.appendChild(icon(meta.ico));
                tile.append(ico, H('span', 'ywcc-tbox-name', meta.short));
                if (!editing) {
                    tile.addEventListener('click', function () {
                        if (mod.kind === 'action') runAction(mod);
                        else open('modules', mod.id);
                    });
                }
                grid.appendChild(tile);
            });
            host.appendChild(grid);
            if (editing && shown.length > 1) {
                bindDragReorder(
                    grid,
                    '.ywcc-tbox-tile',
                    'data-ywcc-drag-key',
                    function () { return shown.map(function (m) { return m.id; }); },
                    function (nextOrder) {
                        setCcPref('toolboxOrder', nextOrder);
                        renderHomeToolbox();
                        flash('已调整工具箱顺序');
                    }
                );
            }
            if (canFold) {
                const moreBtn = H('button', 'ywcc-tbox-more-btn' + (toolboxExpanded ? ' is-open' : ''));
                moreBtn.type = 'button';
                moreBtn.setAttribute('aria-expanded', toolboxExpanded ? 'true' : 'false');
                moreBtn.setAttribute('aria-label', toolboxExpanded ? '收起其余工具' : ('展开其余 ' + (list.length - foldLimit) + ' 项工具'));
                moreBtn.title = toolboxExpanded ? '收起其余工具' : ('展开其余 ' + (list.length - foldLimit) + ' 项工具');
                moreBtn.appendChild(icon('chev', 'ywcc-tbox-more-chev'));
                moreBtn.addEventListener('click', function () {
                    setToolboxExpanded(!toolboxExpanded);
                    renderHomeToolbox();
                });
                host.appendChild(moreBtn);
            }
        }

        /* 4 个快捷动作（停止重Roll / 修复标签 / 小剧场收藏 / 最新小剧场）直接包裹进工具箱卡片底部 */
        const byId = new Map();
        result.modules.forEach(function (m) { byId.set(m.id, m); });
        const qOrder = getQuickActionOrder();
        const hiddenQ = getHiddenQuickActions();
        const allQIds = qOrder.concat(HOME_QUICK_ACTION_ORDER.filter(function (id) { return qOrder.indexOf(id) < 0; }));
        const actions = [];
        allQIds.forEach(function (id) {
            const mod = byId.get(id);
            if (mod && QUICK_ACTION_META[id] && !QUICK_ACTION_META[id].hiddenOnHome) {
                if (editing || !hiddenQ.has(id)) actions.push(mod);
            }
        });
        if (actions.length) {
            const qWrap = H('div', 'ywcc-qact-in-tbox');
            const row = H('div', 'ywcc-qact-row');
            row.style.setProperty('--ywcc-qact-n', String(actions.length));
            actions.forEach(function (mod) {
                const meta = QUICK_ACTION_META[mod.id];
                const isHiddenQ = hiddenQ.has(mod.id);
                const pill = H(editing ? 'div' : 'button', 'ywcc-qact-pill' + (editing ? ' is-editing-pill' : '') + (isHiddenQ ? ' is-hidden-edit' : ''));
                if (!editing) pill.type = 'button';
                pill.dataset.ywccQact = mod.id;
                pill.dataset.ywccDragKey = mod.id;
                const ico = icon(meta.ico, 'ywcc-qact-ico');
                if (meta.fg) ico.style.color = meta.fg;
                pill.append(ico, H('span', '', meta.short));
                if (editing) {
                    const eyeBtn = H('button', 'ywcc-eye-badge is-inline' + (isHiddenQ ? ' is-off' : ''));
                    eyeBtn.type = 'button';
                    eyeBtn.dataset.ywccNodrag = '1';
                    eyeBtn.title = isHiddenQ ? ('显示「' + meta.short + '」') : ('隐藏「' + meta.short + '」');
                    eyeBtn.setAttribute('aria-label', eyeBtn.title);
                    eyeBtn.appendChild(icon(isHiddenQ ? 'eyeOff' : 'eye'));
                    eyeBtn.addEventListener('click', function (ev) {
                        ev.stopPropagation();
                        toggleQuickActionHidden(mod.id);
                    });
                    pill.appendChild(eyeBtn);
                } else {
                    pill.addEventListener('click', function () { runAction(mod); });
                }
                row.appendChild(pill);
            });
            qWrap.appendChild(row);
            host.appendChild(qWrap);
            if (editing && actions.length > 1) {
                bindDragReorder(
                    row,
                    '.ywcc-qact-pill',
                    'data-ywcc-drag-key',
                    function () { return actions.map(function (m) { return m.id; }); },
                    function (nextQ) {
                        setCcPref('quickActionOrder', nextQ);
                        renderHomeToolbox();
                        flash('已调整快捷动作顺序');
                    }
                );
            }
        }
        if (state.scrollEl && state.scrollEl.scrollTop !== savedScroll) {
            state.scrollEl.scrollTop = savedScroll;
        }
    }

    function renderHomeQuickActions() {
        if (state.refs.homeToolboxHost && state.refs.homeToolboxHost.isConnected) {
            renderHomeToolbox();
        }
    }

    function itemIconFor(item, tabMeta) {
        const label = String(item.label || '');
        if (/防截断|破限/.test(label)) return { ico: 'shield', fg: '#f59e0b' };
        if (/人人都爱|NP自由/.test(label)) return { ico: 'cupid', fg: '#ec4899' };
        if (/抗阳光/.test(label)) return { ico: 'moonDark', fg: '#818cf8' };
        if (/文风|缝这/.test(label)) return { ico: 'feather', fg: '#38bdf8' };
        if (/双语/.test(label)) return { ico: 'chat', fg: '#06b6d4' };
        if (/本土化|世界支线/.test(label)) return { ico: 'globe', fg: '#10b981' };
        if (/电影|开幕场记/.test(label)) return { ico: 'clapper', fg: '#f59e0b' };
        if (/柔和|酸涩/.test(label)) return { ico: 'flower', fg: '#fb7185' };
        if (/不抄写|重置文风/.test(label)) return { ico: 'wand', fg: '#a78bfa' };
        if (/群像/.test(label)) return { ico: 'users', fg: '#38bdf8' };
        if (/平行镜头/.test(label)) return { ico: 'splitArrow', fg: '#22d3ee' };
        if (/展示告知/.test(label)) return { ico: 'key', fg: '#fbbf24' };
        if (/情绪直球|晋江/.test(label)) return { ico: 'burst', fg: '#f97316' };
        if (/嘴上有戏|剧场/.test(label)) return { ico: 'masks', fg: '#fb7185' };
        if (/规矩|鲜活/.test(label)) return { ico: 'leaf', fg: '#34d399' };
        if (/色气|碎碎念/.test(label)) return { ico: 'bubbles', fg: '#a78bfa' };
        if (/偏爱|召唤/.test(label)) return { ico: 'sparkle', fg: '#818cf8' };
        if (/慢热/.test(label)) return { ico: 'hourglass', fg: '#14b8a6' };
        if (/强制|痛感/.test(label)) return { ico: 'drop', fg: '#f43f5e' };
        if (/穿搭|外貌/.test(label)) return { ico: 'dress', fg: '#ec4899' };
        if (/男色/.test(label)) return { ico: 'bolt', fg: '#6366f1' };
        if (/物质/.test(label)) return { ico: 'home', fg: '#f59e0b' };
        if (/食色/.test(label)) return { ico: 'utensils', fg: '#fb923c' };
        if (/同性恋|防秒车/.test(label)) return { ico: 'mute', fg: '#64748b' };
        if (/柏拉图/.test(label)) return { ico: 'dove', fg: '#38bdf8' };
        if (/雷点/.test(label)) return { ico: 'cloudBolt', fg: '#eab308' };
        if (/禁令|结尾不询问/.test(label)) return { ico: 'ban', fg: '#f43f5e' };
        if (/肘击|备忘录|总结|大纲|摘要/.test(label)) return { ico: 'note', fg: '#38bdf8' };
        if (/随机/.test(label)) return { ico: 'dice', fg: '#34d399' };
        if (/反刻板/.test(label)) return { ico: 'unlock', fg: '#22d3ee' };
        if (/XP|恶趣味/.test(label)) return { ico: 'flame', fg: '#f97316' };
        if (/弹幕/.test(label)) return { ico: 'danmaku', fg: '#38bdf8' };
        if (/毒舌自检/.test(label)) return { ico: 'eye', fg: '#f59e0b' };
        if (/中插吐槽|讨论|对话|独白|心理|落点/.test(label)) return { ico: 'chat', fg: '#818cf8' };
        if (/小说|道歉|历史/.test(label)) return { ico: 'book', fg: '#38bdf8' };
        if (/NSFW|肉体|叫床|呻吟|骚话|轻G|闲适|暧昧|吸引|箭头|爱恨|凝user|感情/.test(label)) return { ico: 'heart', fg: '#f472b6' };
        if (/主线|钩子/.test(label)) return { ico: 'compass', fg: '#34d399' };
        if (/字数/.test(label)) return { ico: 'ruler', fg: '#fbbf24' };
        return { ico: (tabMeta && tabMeta.ico) || 'sparkle', fg: (tabMeta && tabMeta.fg) || '#7c8cff' };
    }

    function buildWordCountCard(lengthInfo) {
        const card = H('div', 'ywcc-wc-card' + (lengthInfo.on ? ' is-on' : ''));
        const head = H('div', 'ywcc-wc-head');
        const left = H('button', 'ywcc-wc-title-btn');
        left.type = 'button';
        left.title = '点击就地编辑「正文字数要求」条目正文';
        const ico = icon('ruler', 'ywcc-wc-ico');
        left.append(ico, H('strong', 'ywcc-wc-title', '正文字数要求'));
        left.addEventListener('click', function () {
            if (lengthInfo.id) openPromptEditorModal('正文字数要求', [lengthInfo.id]);
        });
        const headRight = H('div', 'ywcc-wc-head-right');
        const seg = H('div', 'ywcc-wc-seg');
        let curMode = lengthInfo.mode === 'range' ? 'range' : 'min';
        let curMin = Number(lengthInfo.min) || 1500;
        let curMax = Number(lengthInfo.max) || Math.max(curMin + 800, 2200);

        const btnMin = H('button', 'ywcc-wc-mode' + (curMode === 'min' ? ' is-active' : ''), '字以上');
        btnMin.type = 'button';
        const btnRange = H('button', 'ywcc-wc-mode' + (curMode === 'range' ? ' is-active' : ''), '范围以内');
        btnRange.type = 'button';
        seg.append(btnMin, btnRange);

        const wcItem = { kind: 'toggle', key: lengthInfo.id, id: lengthInfo.id, ids: lengthInfo.id ? [lengthInfo.id] : [], label: '正文字数要求', on: !!lengthInfo.on };
        const wcSw = H('button', 'ywcc-sw' + (lengthInfo.on ? ' is-on' : ''));
        wcSw.type = 'button';
        wcSw.setAttribute('role', 'switch');
        wcSw.setAttribute('aria-checked', lengthInfo.on ? 'true' : 'false');
        wcSw.setAttribute('aria-label', '开关正文字数要求');
        wcSw.appendChild(H('span', 'ywcc-sw-knob'));
        wcSw.addEventListener('click', function (ev) {
            ev.stopPropagation();
            toggleDirectItem(wcItem, card, wcSw);
        });
        headRight.append(seg, wcSw);
        head.append(left, headRight);
        card.appendChild(head);

        const ctrlRow = H('div', 'ywcc-wc-row');
        const decBtn = H('button', 'ywcc-wc-step', '−');
        decBtn.type = 'button';
        const minInp = H('input', 'ywcc-wc-input');
        minInp.type = 'number';
        minInp.min = '100';
        minInp.step = '100';
        minInp.value = String(curMin);
        const tilde = H('span', 'ywcc-wc-tilde', '~');
        const maxInp = H('input', 'ywcc-wc-input');
        maxInp.type = 'number';
        maxInp.min = '200';
        maxInp.step = '100';
        maxInp.value = String(curMax);
        const incBtn = H('button', 'ywcc-wc-step', '+');
        incBtn.type = 'button';
        const unit = H('span', 'ywcc-wc-unit', curMode === 'range' ? '字以内' : '字以上');
        const saveBtn = H('button', 'ywcc-wc-save', '应用');
        saveBtn.type = 'button';

        function syncModeUi() {
            const isRange = curMode === 'range';
            btnMin.classList.toggle('is-active', !isRange);
            btnRange.classList.toggle('is-active', isRange);
            tilde.hidden = !isRange;
            maxInp.hidden = !isRange;
            unit.textContent = isRange ? '字以内' : '字以上';
        }
        syncModeUi();

        btnMin.addEventListener('click', function () { curMode = 'min'; syncModeUi(); });
        btnRange.addEventListener('click', function () {
            curMode = 'range';
            if (Number(maxInp.value) <= Number(minInp.value)) {
                curMax = (Number(minInp.value) || 1200) + 800;
                maxInp.value = String(curMax);
            }
            syncModeUi();
        });
        decBtn.addEventListener('click', function () {
            const v = Math.max(100, (Number(minInp.value) || 1200) - 200);
            minInp.value = String(v);
        });
        incBtn.addEventListener('click', function () {
            if (curMode === 'range') {
                const v = Math.max(Number(minInp.value) || 1200, (Number(maxInp.value) || 2000) + 200);
                maxInp.value = String(v);
            } else {
                const v = (Number(minInp.value) || 1200) + 200;
                minInp.value = String(v);
            }
        });
        saveBtn.addEventListener('click', function () {
            const m1 = Math.max(100, Math.round(Number(minInp.value) || 1200));
            const m2 = Math.max(m1, Math.round(Number(maxInp.value) || (m1 + 800)));
            Promise.resolve(deps.applyLengthRule?.(curMode, m1, m2)).then(function (res) {
                if (res && res.ok) {
                    flash(curMode === 'range' ? ('字数已设：' + m1 + '~' + m2 + ' 字以内') : ('字数已设：' + m1 + ' 字以上'));
                    state.presetCatSig = '';
                    renderHomePresetDirect();
                } else {
                    flash((res && res.message) || '字数修改失败');
                }
            });
        });

        ctrlRow.append(decBtn, minInp, tilde, maxInp, incBtn, unit, saveBtn);
        card.appendChild(ctrlRow);
        return card;
    }

    function buildPresetTogglePill(item, tabMeta, opts) {
        opts = opts || {};
        const editMode = !!opts.editMode;
        const isHidden = !!opts.isHidden;
        const isMutedLock = !!opts.isMutedLock;
        const wasMutedOn = !!(isMutedLock && opts.mutedSnapKeys && opts.mutedSnapKeys.has(item.key));
        const card = H('div', 'ywcc-ptog'
            + (item.on && !editMode && !isMutedLock ? ' is-on' : '')
            + (wasMutedOn ? ' is-muted-on' : '')
            + (isMutedLock && !wasMutedOn ? ' is-muted-off' : '')
            + (editMode ? ' is-editing-ptog' : '')
            + (isHidden ? ' is-hidden-edit' : ''));
        card.dataset.ywccPkey = item.key || '';
        card.dataset.ywccDragKey = item.key || '';
        const parsed = splitLabelIcon(item.label);
        const cleanLabel = parsed.text;

        if (editMode) {
            const grip = H('span', 'ywcc-drag-grip');
            grip.title = '按住拖动调位置';
            grip.appendChild(icon('grip'));
            card.appendChild(grip);
        }

        const left = H('button', 'ywcc-ptog-left');
        left.type = 'button';
        const jumpsToInject = item.kind === 'toolboxFlag' && (item.flag === 'toolTextStream' || item.flag === 'randHeadEnabled' || item.flag === 'randNameEnabled');
        const isEditablePrompt = item.kind !== 'talkFloors' && item.kind !== 'toolboxFlag' && item.ids && item.ids.length > 0;
        left.title = editMode
            ? (isHidden ? ('点击重新显示「' + cleanLabel + '」') : ('点击在首页隐藏「' + cleanLabel + '」'))
            : (item.kind === 'talkFloors'
                ? '点击切换隐藏/显示本体讨论楼层'
                : (jumpsToInject ? ('点击打开「注入相关」详细设置；点右侧开关秒切') : (item.kind === 'toolboxFlag' ? ('点击切换 ' + cleanLabel) : ('编辑「' + cleanLabel + '」正文'))));
        /* 自带 Emoji 优先（条目短名 或 真实预设原名里的 Emoji）；确实无 Emoji 才补精雕彩色 SVG */
        const displayEmoji = parsed.emoji || item.promptEmoji || '';
        const ico = H('span', 'ywcc-ptog-ico' + (displayEmoji ? ' is-emoji' : ' is-svg'));
        if (displayEmoji) {
            ico.textContent = displayEmoji;
        } else {
            const im = itemIconFor(item, tabMeta);
            if (im.fg) ico.style.color = im.fg;
            ico.appendChild(icon(im.ico));
        }
        const lbl = H('span', 'ywcc-ptog-label', cleanLabel);
        left.append(ico, lbl);
        if (!editMode && isEditablePrompt) {
            const cue = icon('edit', 'ywcc-ptog-edit-cue');
            left.appendChild(cue);
        }
        if (editMode) {
            const toggleVis = function (ev) {
                if (ev) ev.stopPropagation();
                if (typeof opts.onToggleHide === 'function') opts.onToggleHide(item.key);
            };
            left.addEventListener('click', toggleVis);
            const eyeBtn = H('button', 'ywcc-eye-badge is-inline' + (isHidden ? ' is-off' : ''));
            eyeBtn.type = 'button';
            eyeBtn.dataset.ywccNodrag = '1';
            eyeBtn.title = isHidden ? ('显示「' + cleanLabel + '」') : ('隐藏「' + cleanLabel + '」');
            eyeBtn.setAttribute('aria-label', eyeBtn.title);
            eyeBtn.appendChild(icon(isHidden ? 'eyeOff' : 'eye'));
            eyeBtn.addEventListener('click', toggleVis);
            card.append(left, eyeBtn);
            return card;
        }

        left.addEventListener('click', function () {
            if (item.kind === 'talkFloors') {
                toggleDirectItem(item, card, sw);
                return;
            }
            if (item.kind === 'toolboxFlag') {
                if (item.flag === 'toolTextStream' || item.flag === 'randHeadEnabled' || item.flag === 'randNameEnabled') {
                    open('modules', 'card:inject');
                } else {
                    toggleDirectItem(item, card, sw);
                }
                return;
            }
            if (item.ids && item.ids.length) {
                openPromptEditorModal(cleanLabel, item.ids);
            }
        });

        const swWrap = H('span', 'ywcc-sw-hit');
        const sw = H('button', 'ywcc-sw' + (item.on && !isMutedLock ? ' is-on' : '') + (wasMutedOn ? ' is-muted-on' : ''));
        sw.type = 'button';
        sw.setAttribute('role', 'switch');
        sw.setAttribute('aria-checked', item.on ? 'true' : 'false');
        sw.setAttribute('aria-label', '切换 ' + cleanLabel);
        if (isMutedLock) {
            sw.dataset.ywccMutedSnap = wasMutedOn ? '1' : '0';
            sw.title = '该分类已暂关，点右上角「解锁恢复」即可恢复';
        }
        sw.appendChild(H('span', 'ywcc-sw-knob'));
        const onSwitchClick = function (ev) {
            ev.stopPropagation();
            if (isMutedLock) {
                flash('该分类已暂关，点分组右上角「解锁恢复」即可恢复');
                return;
            }
            toggleDirectItem(item, card, sw);
        };
        sw.addEventListener('click', onSwitchClick);
        swWrap.addEventListener('click', onSwitchClick);
        swWrap.appendChild(sw);
        card.append(left);
        if (item.kind === 'talkFloors') {
            const pickBtn = H('button', 'ywcc-talk-pick');
            pickBtn.type = 'button';
            pickBtn.title = '按楼层单独管理显示/隐藏';
            pickBtn.setAttribute('aria-label', '按楼层管理本体讨论');
            pickBtn.appendChild(icon('chev', 'ywcc-talk-pick-ico'));
            pickBtn.addEventListener('click', function (ev) {
                ev.stopPropagation();
                openTalkFloorsModal();
            });
            card.append(pickBtn);
        } else if (item.isStyleTags && item.ids && item.ids.length) {
            left.title = '点击打开「文风TAG」手操修改界面';
            const pickBtn = H('button', 'ywcc-talk-pick');
            pickBtn.type = 'button';
            pickBtn.title = '打开文风TAG手操设置';
            pickBtn.setAttribute('aria-label', '打开文风TAG手操设置');
            pickBtn.appendChild(icon('chev', 'ywcc-talk-pick-ico'));
            pickBtn.addEventListener('click', function (ev) {
                ev.stopPropagation();
                openPromptEditorModal(cleanLabel, item.ids);
            });
            card.append(pickBtn);
        }
        card.append(swWrap);
        return card;
    }

    function toggleDirectItem(item, card, sw) {
        const savedScroll = state.scrollEl ? state.scrollEl.scrollTop : 0;
        const optimistic = !item.on;
        item.on = optimistic;
        if (card) card.classList.toggle('is-on', optimistic);
        if (sw) {
            sw.classList.toggle('is-on', optimistic);
            sw.setAttribute('aria-checked', optimistic ? 'true' : 'false');
        }
        Promise.resolve(deps.togglePresetItem?.(item)).then(function (res) {
            const failed = res === false || (res && typeof res === 'object' && res.ok === false);
            if (failed) {
                item.on = !optimistic;
                flash((res && typeof res === 'object' && res.message) || '开关切换未生效，请检查当前预设。');
            }
            state.presetCatSig = '';
            renderHomePresetDirect();
            if (item.kind === 'talkFloors') renderHomeQuickActions();
            if (state.scrollEl && state.scrollEl.scrollTop !== savedScroll) {
                state.scrollEl.scrollTop = savedScroll;
            }
        });
    }

    function toggleSubGroupTempMute(groupId, groupTitle, items, orbits) {
        const savedScroll = state.scrollEl ? state.scrollEl.scrollTop : 0;
        const mutedMap = getTempMutedMap();
        const existing = mutedMap[groupId];
        const toggleList = (items || []).filter(function (it) { return it && it.kind !== 'orbit' && it.kind !== 'talkFloors'; });
        const orbitList = Array.isArray(orbits) ? orbits : [];

        if (existing && ((existing.keys && existing.keys.length) || (existing.orbits && Object.keys(existing.orbits).length))) {
            // 解锁恢复：把暂关前开启的条目与星轨一键恢复
            const wantSet = new Set(existing.keys || []);
            const toEnable = toggleList.filter(function (it) { return wantSet.has(it.key) && !it.on; });
            const orbitRestore = existing.orbits || {};
            const orbitKeys = Object.keys(orbitRestore);
            const runEnable = toEnable.length
                ? (typeof deps.batchSetItems === 'function'
                    ? Promise.resolve(deps.batchSetItems(toEnable.map(function (it) { return { item: it, on: true }; })))
                    : Promise.all(toEnable.map(function (it) { return deps.togglePresetItem?.(it); })).then(function () { return { ok: true, count: toEnable.length }; }))
                : Promise.resolve({ ok: true, count: 0 });
            runEnable.then(function () {
                let orbitCnt = 0;
                orbitKeys.forEach(function (ok) {
                    const val = orbitRestore[ok];
                    if (val && deps.applyOrbitOption?.(ok, val) !== false) orbitCnt++;
                });
                setTempMutedEntry(groupId, null);
                const totalRestored = (existing.keys ? existing.keys.length : 0) + orbitCnt;
                flash('已解锁恢复「' + groupTitle + '」共 ' + totalRestored + ' 项');
                state.orbitSig = '';
                state.presetCatSig = '';
                renderHomeOrbit();
                renderHomePresetDirect();
                if (state.scrollEl && state.scrollEl.scrollTop !== savedScroll) state.scrollEl.scrollTop = savedScroll;
            });
            return;
        }

        // 锁定暂关：记录本组当前已开条目与星轨，然后一键全部关闭
        const onToggles = toggleList.filter(function (it) { return !!it.on; });
        const onOrbits = {};
        orbitList.forEach(function (oi) {
            if (oi && oi.key && oi.activeValue && oi.activeValue !== 'none' && oi.activeValue !== '__off__') {
                onOrbits[oi.key] = oi.activeValue;
            }
        });
        const totalOn = onToggles.length + Object.keys(onOrbits).length;
        if (!totalOn) {
            flash('「' + groupTitle + '」目前没有已开启的条目。');
            return;
        }
        const runDisable = onToggles.length
            ? (typeof deps.batchSetItems === 'function'
                ? Promise.resolve(deps.batchSetItems(onToggles.map(function (it) { return { item: it, on: false }; })))
                : (typeof deps.batchDisableItems === 'function'
                    ? Promise.resolve(deps.batchDisableItems(onToggles))
                    : Promise.all(onToggles.map(function (it) { return deps.togglePresetItem?.(it); })).then(function () { return { ok: true, count: onToggles.length }; })))
            : Promise.resolve({ ok: true, count: 0 });
        runDisable.then(function () {
            Object.keys(onOrbits).forEach(function (ok) {
                deps.applyOrbitOption?.(ok, '__off__');
            });
            setTempMutedEntry(groupId, {
                keys: onToggles.map(function (it) { return it.key; }),
                orbits: onOrbits
            });
            flash('已暂关「' + groupTitle + '」共 ' + totalOn + ' 项（再点解锁恢复）');
            state.orbitSig = '';
            state.presetCatSig = '';
            renderHomeOrbit();
            renderHomePresetDirect();
            if (state.scrollEl && state.scrollEl.scrollTop !== savedScroll) state.scrollEl.scrollTop = savedScroll;
        });
    }

    function renderSubGroupBlock(title, items, tabMeta, opts) {
        opts = opts || {};
        const groupId = opts.groupId || ((tabMeta ? tabMeta.id : 'sec') + '.' + title);
        const orbits = Array.isArray(opts.orbits) ? opts.orbits : [];
        const editMode = !!opts.editMode;
        const layout = opts.layout || getPresetLayout();
        const hiddenItemsSet = new Set(layout.hiddenItems || []);
        const isGroupHidden = (layout.hiddenGroups || []).indexOf(groupId) >= 0;

        // 按用户自定义条目顺序排序
        const savedOrder = Array.isArray(layout.itemOrder && layout.itemOrder[groupId]) ? layout.itemOrder[groupId] : [];
        const orderedItems = items.slice();
        if (savedOrder.length) {
            orderedItems.sort(function (a, b) {
                const ia = savedOrder.indexOf(a.key);
                const ib = savedOrder.indexOf(b.key);
                if (ia < 0 && ib < 0) return 0;
                if (ia < 0) return 1;
                if (ib < 0) return -1;
                return ia - ib;
            });
        }
        const visibleItems = editMode ? orderedItems : orderedItems.filter(function (it) { return !hiddenItemsSet.has(it.key); });
        if (!editMode && (isGroupHidden || (!visibleItems.length && !orbits.length && !(opts.footerLinks && opts.footerLinks.length)))) {
            return null;
        }

        const mutedSnap = (!editMode && !opts.masterToggleItem && !opts.noTempMute) ? getTempMutedMap()[groupId] : null;
        const isLocked = !!(mutedSnap && ((mutedSnap.keys && mutedSnap.keys.length) || (mutedSnap.orbits && Object.keys(mutedSnap.orbits).length)));
        const mutedSnapKeys = isLocked ? new Set(mutedSnap.keys || []) : null;
        const mutedOrbits = isLocked ? (mutedSnap.orbits || {}) : null;

        const sec = H('div', 'ywcc-subgrp' + (isGroupHidden ? ' is-hidden-edit' : '') + (isLocked ? ' is-muted-lock' : ''));
        sec.dataset.ywccSubgrp = groupId;
        if (isLocked) sec.dataset.ywccLocked = '1';
        const head = H('div', 'ywcc-subgrp-head');
        const left = H('div', 'ywcc-subgrp-left');
        const cleanTitle = String(title || '').replace(/（\d+\s*项）/g, '').trim();
        left.append(H('span', 'ywcc-subgrp-title', cleanTitle));
        head.appendChild(left);

        if (editMode) {
            const edActs = H('div', 'ywcc-subgrp-edit-acts');
            if (typeof opts.onMoveGroup === 'function') {
                const upBtn = iconButton('up', '上移分组', 'ywcc-subgrp-mv');
                upBtn.disabled = !!opts.isFirstGroup;
                upBtn.addEventListener('click', function () { opts.onMoveGroup(groupId, -1); });
                const dnBtn = iconButton('down', '下移分组', 'ywcc-subgrp-mv');
                dnBtn.disabled = !!opts.isLastGroup;
                dnBtn.addEventListener('click', function () { opts.onMoveGroup(groupId, 1); });
                edActs.append(upBtn, dnBtn);
            }
            const gEye = H('button', 'ywcc-eye-badge is-inline' + (isGroupHidden ? ' is-off' : ''));
            gEye.type = 'button';
            gEye.title = isGroupHidden ? ('显示分组「' + cleanTitle + '」') : ('隐藏分组「' + cleanTitle + '」');
            gEye.setAttribute('aria-label', gEye.title);
            gEye.appendChild(icon(isGroupHidden ? 'eyeOff' : 'eye'));
            gEye.addEventListener('click', function () {
                patchPresetLayout(function (lay) {
                    const idx = lay.hiddenGroups.indexOf(groupId);
                    if (idx >= 0) lay.hiddenGroups.splice(idx, 1);
                    else lay.hiddenGroups.push(groupId);
                });
            });
            edActs.appendChild(gEye);
            head.appendChild(edActs);
        } else if (opts.masterToggleItem) {
            /* 固定剧场等父子联动组：不显示一键暂关，直接把主开关挂在分组头控制下方全部主题 */
            const mt = opts.masterToggleItem;
            const parsedMt = splitLabelIcon(mt.label);
            const mtEmoji = parsedMt.emoji || mt.promptEmoji || '';
            const wrap = H('div', 'ywcc-subgrp-master' + (mt.on ? ' is-on' : ''));
            const editL = H('button', 'ywcc-subgrp-master-lbl');
            editL.type = 'button';
            editL.title = '点击编辑「' + parsedMt.text + '」正文；右侧开关联动下方主题';
            if (mtEmoji) editL.appendChild(H('span', '', mtEmoji));
            editL.appendChild(H('span', '', parsedMt.text));
            editL.addEventListener('click', function () {
                if (mt.ids && mt.ids.length) openPromptEditorModal(parsedMt.text, mt.ids);
            });
            const swWrap = H('span', 'ywcc-sw-hit');
            const sw = H('button', 'ywcc-sw' + (mt.on ? ' is-on' : ''));
            sw.type = 'button';
            sw.dataset.ywccMasterSw = mt.key || '';
            sw.setAttribute('role', 'switch');
            sw.setAttribute('aria-checked', mt.on ? 'true' : 'false');
            sw.setAttribute('aria-label', '开关 ' + parsedMt.text + ' 并联动下方主题');
            sw.appendChild(H('span', 'ywcc-sw-knob'));
            const onMasterClick = function (ev) {
                ev.stopPropagation();
                toggleDirectItem(mt, wrap, sw);
            };
            sw.addEventListener('click', onMasterClick);
            swWrap.addEventListener('click', onMasterClick);
            swWrap.appendChild(sw);
            wrap.append(editL, swWrap);
            head.appendChild(wrap);
        } else if (!opts.noTempMute) {
            const mutedSnap = getTempMutedMap()[groupId];
            const isLocked = !!(mutedSnap && ((mutedSnap.keys && mutedSnap.keys.length) || (mutedSnap.orbits && Object.keys(mutedSnap.orbits).length)));
            const lockedCnt = isLocked ? ((mutedSnap.keys ? mutedSnap.keys.length : 0) + (mutedSnap.orbits ? Object.keys(mutedSnap.orbits).length : 0)) : 0;
            const muteBtn = H('button', 'ywcc-temp-mute' + (isLocked ? ' is-locked' : ''));
            muteBtn.type = 'button';
            muteBtn.dataset.ywccTempMute = groupId;
            muteBtn.setAttribute('aria-pressed', isLocked ? 'true' : 'false');
            muteBtn.title = isLocked
                ? ('点击解锁并恢复之前暂关的 ' + lockedCnt + ' 项')
                : ('暂时关闭「' + cleanTitle + '」里所有已开启的条目，再点可一键恢复');
            muteBtn.append(
                icon(isLocked ? 'unlock' : 'lock', 'ywcc-temp-mute-ico'),
                H('span', '', isLocked ? ('解锁恢复 (' + lockedCnt + ')') : '一键暂关')
            );
            muteBtn.addEventListener('click', function () {
                toggleSubGroupTempMute(groupId, cleanTitle, visibleItems, orbits);
            });
            head.appendChild(muteBtn);
        }
        sec.appendChild(head);

        if (orbits.length) {
            const og = H('div', 'ywcc-orbit-grid ywcc-pdir-orbits' + (orbits.length === 1 ? ' is-single' : ''));
            orbits.forEach(function (oi) {
                const meta = ORBIT_META[oi.key] || { label: oi.label, ico: 'orbit', fg: '#7a8cff', bg: 'rgba(122,140,255,.16)' };
                const snappedVal = mutedOrbits && mutedOrbits[oi.key];
                const snappedOpt = snappedVal && Array.isArray(oi.options) ? oi.options.find(function (o) { return o.value === snappedVal; }) : null;
                const tile = buildOrbitTile({
                    key: oi.key, label: meta.label || oi.label, ico: meta.ico, fg: meta.fg, bg: meta.bg,
                    activeLabel: snappedOpt ? (snappedOpt.label + '（暂关）') : (oi.activeLabel || '未开启')
                }, false, false);
                if (snappedOpt) tile.classList.add('is-muted-on');
                og.appendChild(tile);
            });
            sec.appendChild(og);
        }

        if (visibleItems.length) {
            const grid = H('div', opts.chipMode ? 'ywcc-theater-chips' : 'ywcc-pdir-grid');
            const onToggleHideItem = function (itemKey) {
                patchPresetLayout(function (lay) {
                    const idx = lay.hiddenItems.indexOf(itemKey);
                    if (idx >= 0) lay.hiddenItems.splice(idx, 1);
                    else lay.hiddenItems.push(itemKey);
                });
            };
            visibleItems.forEach(function (it) {
                if (opts.chipMode) {
                    const parsed = splitLabelIcon(it.label);
                    const chipEmoji = parsed.emoji || it.promptEmoji || '';
                    const chipHidden = hiddenItemsSet.has(it.key);
                    const chip = H('button', 'ywcc-theater-chip' + (it.on && !editMode ? ' is-on' : '') + (chipHidden ? ' is-hidden-edit' : ''));
                    chip.type = 'button';
                    chip.dataset.ywccDragKey = it.key;
                    chip.setAttribute('aria-pressed', it.on ? 'true' : 'false');
                    if (chipEmoji) chip.appendChild(H('span', 'ywcc-chip-emoji', chipEmoji));
                    chip.appendChild(H('span', '', parsed.text));
                    if (editMode) {
                        chip.appendChild(icon(chipHidden ? 'eyeOff' : 'eye', 'ywcc-chip-eye'));
                        chip.addEventListener('click', function () { onToggleHideItem(it.key); });
                    } else {
                        chip.addEventListener('click', function () { toggleDirectItem(it, chip, null); });
                    }
                    grid.appendChild(chip);
                } else {
                    grid.appendChild(buildPresetTogglePill(it, tabMeta, {
                        editMode: editMode,
                        isHidden: hiddenItemsSet.has(it.key),
                        isMutedLock: isLocked,
                        mutedSnapKeys: mutedSnapKeys,
                        onToggleHide: onToggleHideItem
                    }));
                }
            });
            sec.appendChild(grid);
            if (editMode && visibleItems.length > 1) {
                bindDragReorder(
                    grid,
                    opts.chipMode ? '.ywcc-theater-chip' : '.ywcc-ptog',
                    'data-ywcc-drag-key',
                    function () { return visibleItems.map(function (it) { return it.key; }); },
                    function (nextItemKeys) {
                        patchPresetLayout(function (lay) {
                            lay.itemOrder[groupId] = nextItemKeys;
                        });
                        flash('已调整「' + cleanTitle + '」条目顺序');
                    },
                    opts.chipMode ? {} : { handleSelector: '.ywcc-drag-grip' }
                );
            }
        }

        if (Array.isArray(opts.footerLinks) && opts.footerLinks.length) {
            const tipBar = H('div', 'ywcc-think-links');
            opts.footerLinks.forEach(function (lk) {
                const b = H('button', 'ywcc-radial-act', lk.label);
                b.type = 'button';
                b.addEventListener('click', lk.onClick);
                tipBar.appendChild(b);
            });
            sec.appendChild(tipBar);
        }
        return sec;
    }

    function openCustomItemsPickerModal(tabId, tabLabel, customItems) {
        if (!state.panel) return;
        closeRadialOrbit({ replace: true });
        const overlay = H('div', 'ywcc-radial-overlay ywcc-editor-overlay');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-label', '追加预设条目到 ' + tabLabel);
        overlay.addEventListener('click', function (ev) { if (ev.target === overlay) closeRadialOrbit(); });

        const card = H('div', 'ywcc-radial-card ywcc-editor-card');
        const head = H('div', 'ywcc-radial-head');
        const titleWrap = H('div', 'ywcc-radial-title-wrap');
        const icoBox = H('span', 'ywcc-radial-ico');
        icoBox.appendChild(icon('plus'));
        const titleCol = H('div', 'ywcc-radial-title-col');
        titleCol.append(H('strong', 'ywcc-radial-title', '追加预设条目到「' + tabLabel + '」'), H('span', 'ywcc-radial-sub', '勾选你在当前预设里自己新增或缝入的条目'));
        titleWrap.append(icoBox, titleCol);
        const closeBtn = iconButton('close', '关闭', 'ywcc-radial-close');
        closeBtn.addEventListener('click', closeRadialOrbit);
        head.append(titleWrap, closeBtn);
        card.appendChild(head);

        const list = Array.isArray(customItems) ? customItems : [];
        if (!list.length) {
            card.appendChild(H('p', 'ywcc-radial-empty', '当前预设里还没有检测到额外自加条目。你在酒馆预设列表里新增或缝入新条目后，会自动出现在「自加条目」分页，也可以在这里勾进任意分页。'));
        } else {
            const sbar = H('div', 'ywcc-pdir-search');
            sbar.appendChild(icon('search', 'ywcc-pdir-search-ico'));
            const inp = H('input', 'ywcc-pdir-search-input');
            inp.type = 'search';
            inp.placeholder = '搜自加条目名称…';
            sbar.appendChild(inp);
            card.appendChild(sbar);

            const box = H('div', 'ywcc-talk-list ywcc-picker-list');
            function fillPicker() {
                box.replaceChildren();
                const q = inp.value.trim().toLowerCase();
                const lay = getPresetLayout();
                const assigned = new Set(Array.isArray(lay.customTabItems[tabId]) ? lay.customTabItems[tabId] : []);
                const filtered = list.filter(function (it) { return !q || String(it.label || '').toLowerCase().indexOf(q) >= 0; });
                if (!filtered.length) {
                    box.appendChild(H('p', 'ywcc-radial-empty', '没有匹配的自加条目。'));
                    return;
                }
                filtered.forEach(function (it) {
                    const checked = assigned.has(it.key);
                    const row = H('button', 'ywcc-picker-row' + (checked ? ' is-on' : ''));
                    row.type = 'button';
                    row.dataset.ywccPickId = it.key;
                    const parsed = splitLabelIcon(it.label);
                    const em = parsed.emoji || it.promptEmoji || '';
                    if (em) row.appendChild(H('span', 'ywcc-chip-emoji', em));
                    row.appendChild(H('span', 'ywcc-picker-name', parsed.text));
                    row.appendChild(H('span', 'ywcc-picker-badge', checked ? '已追加' : '+ 追加'));
                    row.addEventListener('click', function () {
                        patchPresetLayout(function (nextLay) {
                            const cur = Array.isArray(nextLay.customTabItems[tabId]) ? nextLay.customTabItems[tabId].slice() : [];
                            const idx = cur.indexOf(it.key);
                            if (idx >= 0) cur.splice(idx, 1);
                            else cur.push(it.key);
                            if (cur.length) nextLay.customTabItems[tabId] = cur;
                            else delete nextLay.customTabItems[tabId];
                        });
                        fillPicker();
                    });
                    box.appendChild(row);
                });
            }
            inp.addEventListener('input', fillPicker);
            fillPicker();
            card.appendChild(box);
        }
        overlay.appendChild(card);
        state.panel.appendChild(overlay);
        state.radialOverlay = overlay;
        syncBackGuardDepth({ allowPush: true });
        try { (card.querySelector('.ywcc-pdir-search-input') || closeBtn).focus({ preventScroll: true }); } catch (e) {}
    }

    function renderHomePresetDirect() {
        const host = state.refs.homePresetDirectHost;
        if (!host || !host.isConnected || typeof deps.getPresetCatalog !== 'function') return;
        const catalog = deps.getPresetCatalog();
        if (!catalog || !Array.isArray(catalog.sections)) return;

        const editMode = !!state.presetEditMode;
        const layout = getPresetLayout();
        host.dataset.ywccPcols = layout.cols || 'auto';
        if (state.refs.homePresetEditBtn) {
            state.refs.homePresetEditBtn.classList.toggle('is-open', editMode);
            state.refs.homePresetEditBtn.setAttribute('aria-expanded', editMode ? 'true' : 'false');
            const lbl = state.refs.homePresetEditBtn.querySelector('.ywcc-pdir-edit-lbl');
            if (lbl) lbl.textContent = editMode ? '完成' : '排版';
        }

        const byRawId = new Map();
        catalog.sections.forEach(function (s) { byRawId.set(s.id, s); });
        const customItems = Array.isArray(catalog.customItems) ? catalog.customItems : [];
        const customByKey = new Map();
        customItems.forEach(function (it) { customByKey.set(it.key, it); });
        const pinnedCustomSet = new Set();
        Object.keys(layout.customTabItems || {}).forEach(function (tid) {
            if (tid === 'custom') return;
            (layout.customTabItems[tid] || []).forEach(function (k) { if (customByKey.has(k)) pinnedCustomSet.add(k); });
        });

        const thinkMetaItems = (byRawId.get('think_meta')?.items) || [];
        const mutterItem = thinkMetaItems.find(function (x) { return /碎碎念/.test(String(x.label || '')); }) || null;
        const thinkOrbits = thinkMetaItems.filter(function (x) { return x.kind === 'orbit'; });
        const coreSpecialRaw = thinkMetaItems.filter(function (x) { return x.kind !== 'orbit' && x !== mutterItem; });

        const allTabs = [];
        PRESET_TABS.forEach(function (tdef) {
            const seen = new Set();
            const items = [];
            const pushUnique = function (it) {
                if (!it || seen.has(it.key)) return;
                seen.add(it.key);
                items.push(it);
            };
            if (tdef.id === 'core') {
                coreSpecialRaw.forEach(pushUnique);
                (catalog.extraFlags || []).forEach(pushUnique);
                if (catalog.talkInfo && catalog.talkInfo.available !== false) {
                    const talkLbl = catalog.talkInfo.hasChat === false
                        ? '本体楼层(未进聊天)'
                        : (catalog.talkInfo.hidden ? '本体楼层(隐藏中)' : '本体楼层(显示中)');
                    pushUnique({
                        kind: 'talkFloors',
                        key: 'talk.floors',
                        label: talkLbl,
                        on: !!catalog.talkInfo.hidden
                    });
                }
            } else if (tdef.id === 'writing') {
                (byRawId.get('writing')?.items || []).forEach(pushUnique);
                thinkOrbits.forEach(pushUnique);
            } else if (tdef.id === 'nsfw') {
                (byRawId.get('nsfw')?.items || []).forEach(pushUnique);
            } else if (tdef.id === 'plot') {
                (byRawId.get('plot')?.items || []).forEach(pushUnique);
            } else if (tdef.id === 'pov') {
                (byRawId.get('pov')?.items || []).forEach(pushUnique);
                (byRawId.get('psych_input')?.items || []).forEach(pushUnique);
            } else if (tdef.id === 'output') {
                (byRawId.get('output')?.items || []).forEach(pushUnique);
                if (mutterItem) pushUnique(mutterItem);
            } else if (tdef.id === 'theater') {
                (byRawId.get('theater')?.items || []).forEach(pushUnique);
            } else if (tdef.id === 'custom') {
                customItems.forEach(function (ci) {
                    if (!pinnedCustomSet.has(ci.key)) pushUnique(ci);
                });
            }
            if (tdef.id !== 'custom') {
                const extraPinned = Array.isArray(layout.customTabItems && layout.customTabItems[tdef.id]) ? layout.customTabItems[tdef.id] : [];
                extraPinned.forEach(function (ck) {
                    const ci = customByKey.get(ck);
                    if (ci) pushUnique(ci);
                });
            }

            const hasWordCard = tdef.id === 'output' && catalog.lengthInfo && catalog.lengthInfo.available;
            if (items.length || hasWordCard) {
                const displayLabel = getTabLabel(tdef.id, tdef.label);
                allTabs.push({
                    id: tdef.id, defaultLabel: tdef.label, label: displayLabel, ico: tdef.ico, fg: tdef.fg,
                    items: items, hasWordCard: hasWordCard, thinkOrbits: tdef.id === 'core' ? thinkOrbits : []
                });
            }
        });

        if (layout.tabOrder && layout.tabOrder.length) {
            allTabs.sort(function (a, b) {
                const ia = layout.tabOrder.indexOf(a.id);
                const ib = layout.tabOrder.indexOf(b.id);
                if (ia < 0 && ib < 0) return 0;
                if (ia < 0) return 1;
                if (ib < 0) return -1;
                return ia - ib;
            });
        }
        const hiddenTabSet = new Set(layout.hiddenTabs || []);
        let tabs = editMode ? allTabs : allTabs.filter(function (t) { return !hiddenTabSet.has(t.id); });
        if (!tabs.length) tabs = allTabs;

        const tabNamesSig = JSON.stringify(ccPref('tabNames', null) || {});
        const tempMutedSig = JSON.stringify(getTempMutedMap());
        const layoutSig = JSON.stringify(layout);
        const sig = state.presetTab + '|' + (editMode ? 'E' : 'N') + '|' + (state.renamingTabId || '') + '|' + (state.presetSearchOpen ? '1' : '0') + '|' + state.presetSearch + '|' + tabNamesSig + '|' + tempMutedSig + '|' + layoutSig + '|'
            + JSON.stringify(catalog.lengthInfo) + '|' + JSON.stringify(catalog.talkInfo?.hidden) + '|' + JSON.stringify(catalog.talkInfo?.hasChat) + '|'
            + allTabs.map(function (t) {
                return t.id + ':' + t.items.map(function (x) {
                    if (x.kind === 'multi') return x.key + '=' + x.children.map(function (c) { return c.on ? '1' : '0'; }).join('');
                    return x.key + '=' + (x.kind === 'orbit' ? x.activeValue : (x.on ? '1' : '0'));
                }).join(',');
            }).join(';');
        if (host.firstChild && sig === state.presetCatSig) return;

        const savedScroll = state.scrollEl ? state.scrollEl.scrollTop : 0;
        const activeEl = doc.activeElement;
        const keepSearchFocus = activeEl && activeEl.classList && activeEl.classList.contains('ywcc-pdir-search-input');
        const selStart = keepSearchFocus ? activeEl.selectionStart : null;
        state.presetCatSig = sig;
        host.replaceChildren();

        if (!tabs.length) {
            host.appendChild(H('p', 'ywcc-orbit-empty', '当前预设未匹配到余温标准条目，点右上角「⚙」可打开旧版预设总览。'));
            return;
        }
        if (!tabs.some(function (t) { return t.id === state.presetTab; })) state.presetTab = tabs[0].id;

        if (editMode) {
            const ebar = H('div', 'ywcc-edit-toolbar is-preset-edit');
            const leftGrp = H('div', 'ywcc-edit-col-seg');
            leftGrp.appendChild(H('span', 'ywcc-edit-hint', '排版:'));
            const mkColBtn = function (val, text) {
                const isOn = (val === '2' && layout.cols !== '1') || (val === '1' && layout.cols === '1');
                const b = H('button', 'ywcc-edit-col-btn' + (isOn ? ' is-active' : ''), text);
                b.type = 'button';
                b.dataset.ywccSetCols = val;
                b.addEventListener('click', function () {
                    patchPresetLayout(function (lay) { lay.cols = val; });
                });
                return b;
            };
            leftGrp.append(mkColBtn('2', '两列'), mkColBtn('1', '单列'));
            const rightGrp = H('div', 'ywcc-edit-col-seg');
            const addCustomBtn = H('button', 'ywcc-edit-mini-btn', '+ 追加条目');
            addCustomBtn.type = 'button';
            addCustomBtn.dataset.ywccAddCustom = '1';
            addCustomBtn.title = '把你在预设里自己新增的条目追加到当前分页';
            addCustomBtn.addEventListener('click', function () {
                const targetTab = tabs.find(function (t) { return t.id === state.presetTab; }) || tabs[0];
                openCustomItemsPickerModal(targetTab.id === 'custom' ? 'core' : targetTab.id, targetTab.id === 'custom' ? '专属核心' : targetTab.label, customItems);
            });
            const rst = H('button', 'ywcc-edit-mini-btn', '恢复默认');
            rst.type = 'button';
            rst.addEventListener('click', function () {
                setCcPref('presetLayout', {});
                setCcPref('tabNames', {});
                state.renamingTabId = '';
                state.presetCatSig = '';
                renderHomePresetDirect();
                flash('预设排版与显隐已恢复默认');
            });
            rightGrp.append(addCustomBtn, rst);
            ebar.append(leftGrp, rightGrp);
            host.appendChild(ebar);
            host.appendChild(H('p', 'ywcc-edit-subhint', '拖动分页或 ⋮⋮ 调位置 · 点眼睛显隐 · 点分组 ↑↓ 挪顺序'));
        }

        if (state.presetSearchOpen) {
            const sbar = H('div', 'ywcc-pdir-search');
            sbar.appendChild(icon('search', 'ywcc-pdir-search-ico'));
            const inp = H('input', 'ywcc-pdir-search-input');
            inp.type = 'search';
            inp.placeholder = '输入关键词秒找任意条目（如：破限、防道歉、字数、小剧场）';
            inp.value = state.presetSearch;
            inp.addEventListener('input', function () {
                state.presetSearch = inp.value;
                state.presetCatSig = '';
                renderHomePresetDirect();
            });
            sbar.appendChild(inp);
            if (state.presetSearch) {
                const clr = H('button', 'ywcc-pdir-search-clr', '清空');
                clr.type = 'button';
                clr.addEventListener('click', function () {
                    state.presetSearch = '';
                    state.presetCatSig = '';
                    renderHomePresetDirect();
                });
                sbar.appendChild(clr);
            }
            host.appendChild(sbar);
            if (keepSearchFocus) {
                try {
                    inp.focus({ preventScroll: true });
                    if (selStart !== null) inp.setSelectionRange(selStart, selStart);
                } catch (e) {}
            }
        }

        const q = state.presetSearchOpen ? state.presetSearch.trim().toLowerCase() : '';
        if (q) {
            const matched = [];
            allTabs.forEach(function (t) {
                t.items.forEach(function (it) {
                    if (it.kind === 'multi' && Array.isArray(it.children)) {
                        it.children.forEach(function (ch) {
                            if ((ch.label + ' 小剧场').toLowerCase().indexOf(q) >= 0) matched.push(Object.assign({}, ch, { _tabMeta: t }));
                        });
                    } else {
                        const hay = (it.label + ' ' + (it.activeLabel || '') + ' ' + t.label).toLowerCase();
                        if (hay.indexOf(q) >= 0) matched.push(Object.assign({}, it, { _tabMeta: t }));
                    }
                });
            });
            const mOrbits = matched.filter(function (x) { return x.kind === 'orbit'; });
            const mToggles = matched.filter(function (x) { return x.kind !== 'orbit'; });
            if (mOrbits.length) {
                const og = H('div', 'ywcc-orbit-grid ywcc-pdir-orbits' + (mOrbits.length === 1 ? ' is-single' : ''));
                mOrbits.forEach(function (oi) {
                    const meta = ORBIT_META[oi.key] || { label: oi.label, ico: 'orbit', fg: '#7a8cff', bg: 'rgba(122,140,255,.16)' };
                    og.appendChild(buildOrbitTile({ key: oi.key, label: meta.label || oi.label, ico: meta.ico, fg: meta.fg, bg: meta.bg, activeLabel: oi.activeLabel || '未开启' }, false, false));
                });
                host.appendChild(og);
            }
            if (/字数|长度|字以上|范围/.test(q) && catalog.lengthInfo && catalog.lengthInfo.available) {
                host.appendChild(buildWordCountCard(catalog.lengthInfo));
            }
            if (mToggles.length) {
                const tg = H('div', 'ywcc-pdir-grid');
                mToggles.forEach(function (it) { tg.appendChild(buildPresetTogglePill(it, it._tabMeta)); });
                host.appendChild(tg);
            } else if (!mOrbits.length && !/字数|长度/.test(q)) {
                host.appendChild(H('p', 'ywcc-orbit-empty', '没有找到包含「' + state.presetSearch + '」的条目。'));
            }
            if (state.scrollEl && state.scrollEl.scrollTop !== savedScroll) state.scrollEl.scrollTop = savedScroll;
            return;
        }

        /* 7 分页标签栏：彻底去掉 X/XX 计数，保持干净纯粹；右侧提供展开下拉钮（电脑端无需横向拖拽），排版模式下支持拖拽排序、眼睛显隐、改名 */
        const tabsExpanded = !editMode && !!state.pdirTabsExpanded;
        const tabBarWrap = H('div', 'ywcc-pdir-tabbar' + (tabsExpanded ? ' is-expanded' : '') + (editMode ? ' is-editing-tabs' : ''));
        const tabBar = H('div', 'ywcc-pdir-tabs' + (editMode ? ' is-editing-tabs' : ''));
        tabBar.setAttribute('role', 'tablist');
        let activeTabBtn = null;
        tabs.forEach(function (t) {
            const isTabHidden = hiddenTabSet.has(t.id);
            const btn = H('button', 'ywcc-pdir-tab' + (t.id === state.presetTab ? ' is-active' : '') + (isTabHidden ? ' is-hidden-edit' : ''));
            btn.type = 'button';
            btn.dataset.ywccDragKey = t.id;
            btn.dataset.ywccTabId = t.id;
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', t.id === state.presetTab ? 'true' : 'false');
            const ico = icon(t.ico, 'ywcc-pdir-tab-ico');
            btn.append(ico, H('span', '', t.label));
            if (editMode) {
                if (t.id === state.presetTab) {
                    const ren = H('span', 'ywcc-tab-ren');
                    ren.dataset.ywccNodrag = '1';
                    ren.title = '重命名分类「' + t.label + '」';
                    ren.appendChild(icon('edit'));
                    ren.addEventListener('click', function (ev) {
                        ev.stopPropagation();
                        state.renamingTabId = state.renamingTabId === t.id ? '' : t.id;
                        state.presetCatSig = '';
                        renderHomePresetDirect();
                    });
                    btn.appendChild(ren);
                }
                const eye = H('span', 'ywcc-tab-eye' + (isTabHidden ? ' is-off' : ''));
                eye.dataset.ywccNodrag = '1';
                eye.title = isTabHidden ? ('显示分页「' + t.label + '」') : ('隐藏分页「' + t.label + '」');
                eye.appendChild(icon(isTabHidden ? 'eyeOff' : 'eye'));
                eye.addEventListener('click', function (ev) {
                    ev.stopPropagation();
                    const visibleCount = allTabs.filter(function (x) { return !hiddenTabSet.has(x.id); }).length;
                    if (!isTabHidden && visibleCount <= 1) {
                        flash('至少需要保留 1 个显示中的分页。');
                        return;
                    }
                    patchPresetLayout(function (lay) {
                        const idx = lay.hiddenTabs.indexOf(t.id);
                        if (idx >= 0) lay.hiddenTabs.splice(idx, 1);
                        else lay.hiddenTabs.push(t.id);
                    });
                });
                btn.appendChild(eye);
            }
            btn.addEventListener('click', function () {
                state.presetTab = t.id;
                state.renamingTabId = '';
                state.presetCatSig = '';
                renderHomePresetDirect();
            });
            tabBar.appendChild(btn);
            if (t.id === state.presetTab) activeTabBtn = btn;
        });
        tabBarWrap.appendChild(tabBar);
        if (!editMode && tabs.length > 1) {
            const expandBtn = H('button', 'ywcc-pdir-tabs-expand' + (tabsExpanded ? ' is-open' : ''));
            expandBtn.type = 'button';
            expandBtn.setAttribute('aria-expanded', tabsExpanded ? 'true' : 'false');
            expandBtn.setAttribute('aria-label', tabsExpanded ? '收起预设分类栏' : '展开全部预设分类');
            expandBtn.title = tabsExpanded ? '收起分类栏' : '展开全部分类，无需横向拖动';
            expandBtn.appendChild(icon('chev', 'ywcc-pdir-tabs-exp-chev'));
            expandBtn.addEventListener('click', function () {
                state.pdirTabsExpanded = !state.pdirTabsExpanded;
                tabBarWrap.classList.toggle('is-expanded', state.pdirTabsExpanded);
                expandBtn.classList.toggle('is-open', state.pdirTabsExpanded);
                expandBtn.setAttribute('aria-expanded', state.pdirTabsExpanded ? 'true' : 'false');
                expandBtn.setAttribute('aria-label', state.pdirTabsExpanded ? '收起预设分类栏' : '展开全部预设分类');
                expandBtn.title = state.pdirTabsExpanded ? '收起分类栏' : '展开全部分类，无需横向拖动';
            });
            tabBarWrap.appendChild(expandBtn);
            tabBar.addEventListener('wheel', function (ev) {
                if (state.pdirTabsExpanded || tabBar.scrollWidth <= tabBar.clientWidth + 2) return;
                if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX) && ev.deltaY !== 0) {
                    ev.preventDefault();
                    tabBar.scrollLeft += ev.deltaY;
                }
            }, { passive: false });
        }
        host.appendChild(tabBarWrap);
        if (editMode && tabs.length > 1) {
            bindDragReorder(
                tabBar,
                '.ywcc-pdir-tab',
                'data-ywcc-drag-key',
                function () { return tabs.map(function (t) { return t.id; }); },
                function (nextTabs) {
                    patchPresetLayout(function (lay) { lay.tabOrder = nextTabs; });
                    flash('已调整分类顺序');
                }
            );
        }
        if (activeTabBtn && !editMode && !tabsExpanded) {
            const centerActiveTab = function () {
                if (!tabBar.isConnected || !activeTabBtn.isConnected) return;
                const br = tabBar.getBoundingClientRect();
                const ar = activeTabBtn.getBoundingClientRect();
                if (br.width > 0 && ar.width > 0) {
                    tabBar.scrollLeft = Math.max(0, tabBar.scrollLeft + (ar.left - br.left) - (br.width - ar.width) / 2);
                }
            };
            centerActiveTab();
            if (typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(centerActiveTab);
        }

        const curTab = tabs.find(function (t) { return t.id === state.presetTab; }) || tabs[0];

        if (editMode && state.renamingTabId === curTab.id) {
            const renBar = H('div', 'ywcc-edit-toolbar');
            const inp = H('input', 'ywcc-tab-rename-input');
            inp.type = 'text';
            inp.maxLength = 12;
            inp.value = curTab.label;
            inp.placeholder = curTab.defaultLabel;
            const saveRen = H('button', 'ywcc-edit-mini-btn is-primary', '保存名称');
            saveRen.type = 'button';
            const commit = function () {
                state.renamingTabId = '';
                setTabLabel(curTab.id, inp.value);
                flash(inp.value.trim() ? ('分类已更名为「' + inp.value.trim() + '」') : ('已恢复默认名「' + curTab.defaultLabel + '」'));
            };
            saveRen.addEventListener('click', commit);
            inp.addEventListener('keydown', function (ev) {
                if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
                if (ev.key === 'Escape') { ev.preventDefault(); state.renamingTabId = ''; state.presetCatSig = ''; renderHomePresetDirect(); }
            });
            renBar.append(inp, saveRen);
            host.appendChild(renBar);
        }

        const orbitItems = curTab.items.filter(function (x) { return x.kind === 'orbit'; });
        const multiItems = curTab.items.filter(function (x) { return x.kind === 'multi'; });
        const toggleItems = curTab.items.filter(function (x) { return x.kind !== 'orbit' && x.kind !== 'multi'; });

        /* 输出分页：正文字数要求卡放在「选项模式」星轨之前 */
        if (curTab.id === 'output' && curTab.hasWordCard && catalog.lengthInfo && catalog.lengthInfo.available) {
            host.appendChild(buildWordCountCard(catalog.lengthInfo));
        }

        /* 写作要求的段落/叙述归入「功能型」顶部，思考模型星轨归入「写作要求」底部「思考模型」小分类 */
        if (orbitItems.length && curTab.id !== 'writing' && curTab.id !== 'core') {
            const og = H('div', 'ywcc-orbit-grid ywcc-pdir-orbits' + (orbitItems.length === 1 ? ' is-single' : ''));
            orbitItems.forEach(function (oi) {
                const meta = ORBIT_META[oi.key] || { label: oi.label, ico: 'orbit', fg: '#7a8cff', bg: 'rgba(122,140,255,.16)' };
                og.appendChild(buildOrbitTile({
                    key: oi.key, label: meta.label || oi.label, ico: meta.ico, fg: meta.fg, bg: meta.bg,
                    activeLabel: oi.activeLabel || '未开启'
                }, false, false));
            });
            host.appendChild(og);
        }

        if (curTab.id !== 'output' && curTab.hasWordCard && catalog.lengthInfo && catalog.lengthInfo.available) {
            host.appendChild(buildWordCountCard(catalog.lengthInfo));
        }

        /* 统一收集当前分页的子分组，支持排版模式上下移动与显隐 */
        const subGroups = [];
        let theaterMasterItem = null;
        if (curTab.id === 'theater') {
            const mainToggles = [];
            toggleItems.forEach(function (it) {
                if (!theaterMasterItem && (it.isTheaterParent || /固定剧场/.test(String(it.label || '')))) {
                    theaterMasterItem = it;
                } else {
                    mainToggles.push(it);
                }
            });
            if (mainToggles.length) subGroups.push({ groupId: 'theater.main', title: curTab.label, items: mainToggles });
        } else if (curTab.id === 'core') {
            const g1 = toggleItems.filter(function (it) { return /破限|道歉|防截断|User输入|重置文风/.test(String(it.label || '')); });
            const g1Set = new Set(g1);
            const g2 = toggleItems.filter(function (it) { return !g1Set.has(it); });
            /* 追加一份「文风TAG」到核心工具最下面（与写作要求页联动同一条目） */
            let styleTagItem = null;
            (catalog.sections || []).some(function (sec) {
                const found = (sec.items || []).find(function (it) { return it && it.isStyleTags; });
                if (found) { styleTagItem = found; return true; }
                return false;
            });
            if (styleTagItem && !g1.some(function (it) { return it.key === styleTagItem.key || it.isStyleTags; })) {
                g1.push(Object.assign({}, styleTagItem, { label: '✍文风TAG' }));
            }
            const summonIdx = g2.findIndex(function (x) { return /召唤/.test(String(x.label || '')); });
            const talkIdx = g2.findIndex(function (x) { return x.kind === 'talkFloors'; });
            if (summonIdx >= 0 && talkIdx >= 0 && talkIdx !== summonIdx + 1) {
                const [tk] = g2.splice(talkIdx, 1);
                const newS = g2.findIndex(function (x) { return /召唤/.test(String(x.label || '')); });
                g2.splice(newS + 1, 0, tk);
            }
            if (g1.length) subGroups.push({ groupId: 'core.guard', title: '防道歉与核心工具', items: g1 });
            if (g2.length) subGroups.push({ groupId: 'core.other', title: '其它互动与防路由', items: g2 });
        } else if (curTab.id === 'writing') {
            const writingOrbits = orbitItems.filter(function (x) { return !String(x.key || '').startsWith('think.'); });
            const writingThinkOrbits = orbitItems.filter(function (x) { return String(x.key || '').startsWith('think.'); });
            const used = new Set();
            WRITING_SUBGROUPS.forEach(function (sg) {
                const list = [];
                (sg.rules || []).forEach(function (re) {
                    toggleItems.forEach(function (it) {
                        if (!used.has(it.key) && re.test(String(it.label || ''))) {
                            used.add(it.key);
                            list.push(it);
                        }
                    });
                });
                const sgOrbits = sg.includeOrbits ? writingOrbits : [];
                if (list.length || sgOrbits.length) {
                    subGroups.push({ groupId: sg.id, title: sg.title, items: list, orbits: sgOrbits });
                }
            });
            const rest = toggleItems.filter(function (it) { return !used.has(it.key); });
            if (rest.length) subGroups.push({ groupId: 'writing.other', title: '自加与其它条目', items: rest });
            if (writingThinkOrbits.length) {
                const sortedThinkOrbits = writingThinkOrbits.slice().sort(function (a, b) {
                    const ia = a.key === 'think.model' ? 0 : (a.key === 'think.length' ? 1 : 2);
                    const ib = b.key === 'think.model' ? 0 : (b.key === 'think.length' ? 1 : 2);
                    return ia - ib;
                });
                subGroups.push({
                    groupId: 'writing.think',
                    title: '思考模型',
                    items: [],
                    orbits: sortedThinkOrbits
                });
            }
        } else if (toggleItems.length) {
            subGroups.push({ groupId: curTab.id + '.main', title: curTab.label, items: toggleItems });
        }

        multiItems.forEach(function (mi) {
            if (Array.isArray(mi.children) && mi.children.length) {
                const isFixedTheater = curTab.id === 'theater';
                subGroups.push({
                    groupId: curTab.id + '.' + (mi.key || 'multi'),
                    title: isFixedTheater ? '固定剧场主题' : (mi.label || '固定剧场主题'),
                    items: mi.children,
                    chipMode: true,
                    noTempMute: isFixedTheater,
                    masterToggleItem: isFixedTheater ? theaterMasterItem : null
                });
            }
        });

        const savedGrpOrder = Array.isArray(layout.groupOrder && layout.groupOrder[curTab.id]) ? layout.groupOrder[curTab.id] : [];
        if (savedGrpOrder.length && subGroups.length > 1) {
            subGroups.sort(function (a, b) {
                const ia = savedGrpOrder.indexOf(a.groupId);
                const ib = savedGrpOrder.indexOf(b.groupId);
                if (ia < 0 && ib < 0) return 0;
                if (ia < 0) return 1;
                if (ib < 0) return -1;
                return ia - ib;
            });
        }

        const onMoveGroup = subGroups.length > 1 ? function (gid, dir) {
            const curIds = subGroups.map(function (g) { return g.groupId; });
            const idx = curIds.indexOf(gid);
            const target = idx + dir;
            if (idx < 0 || target < 0 || target >= curIds.length) return;
            const next = curIds.slice();
            const [mv] = next.splice(idx, 1);
            next.splice(target, 0, mv);
            patchPresetLayout(function (lay) { lay.groupOrder[curTab.id] = next; });
        } : null;

        subGroups.forEach(function (sg, idx) {
            const block = renderSubGroupBlock(sg.title, sg.items, curTab, {
                groupId: sg.groupId,
                orbits: sg.orbits,
                chipMode: sg.chipMode,
                noTempMute: sg.noTempMute,
                masterToggleItem: sg.masterToggleItem,
                footerLinks: sg.footerLinks,
                editMode: editMode,
                layout: layout,
                onMoveGroup: onMoveGroup,
                isFirstGroup: idx === 0,
                isLastGroup: idx === subGroups.length - 1
            });
            if (block) host.appendChild(block);
        });

        if (state.scrollEl && state.scrollEl.scrollTop !== savedScroll) {
            state.scrollEl.scrollTop = savedScroll;
        }
    }

    function renderHomeStoreButton() {
        const notice = getStoreUpdateNoticeSafe();
        const store = H('button', 'ywcc-home-tool ywcc-home-store-btn');
        store.type = 'button';
        store.dataset.ywccStoreEntry = 'official';
        const storeText = H('span', 'ywcc-home-store-text', notice.pending ? STORE_ENTRY_UPDATE_TEXT : STORE_ENTRY_TEXT);
        const cart = icon('cart');
        cart.classList.add('ywcc-home-store-icon');
        cart.setAttribute('aria-hidden', 'true');
        store.append(cart, storeText);
        applyStoreEntryState(store, storeText, notice.pending);
        store.addEventListener('click', openOfficialStoreFromHome);
        return store;
    }

    function renderApologyTips(hero, triggerHost) {
        const trigger = H('button', 'ywcc-tips-icon-btn');
        trigger.type = 'button';
        trigger.title = 'GMN 道歉怎么办？';
        trigger.setAttribute('aria-label', 'GMN道歉怎么办？');
        trigger.append(H('span', 'ywcc-tips-label', 'GMN道歉'), icon('help'));
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-controls', 'ywcc-apology-tips');
        const card = H('section', 'ywcc-tips-card');
        card.id = 'ywcc-apology-tips';
        card.hidden = true;
        card.setAttribute('aria-labelledby', 'ywcc-apology-tips-title');
        const header = H('div', 'ywcc-tips-head');
        const title = H('h3', '', 'Gmn道歉怎么办？');
        title.id = 'ywcc-apology-tips-title';
        const close = H('button', 'ywcc-tips-close');
        close.type = 'button';
        close.setAttribute('aria-label', '收起道歉提示');
        close.appendChild(icon('close'));
        header.append(title, close);
        const list = H('ol', 'ywcc-tips-list');
        for (const text of [
            '检查预设是否是最新（从条目商店缝入V1113）',
            '关掉破限 part1（改完123流程还道歉就关part2），打开塞小说防道歉 （已经塞了默认示例 但你楼越高 需要塞的越厚 可以自己改）。一直出不来就尝试打开 重置文风。',
            '打开角色卡的世界书，把深度D 1、2、3这些，全部丢到D4，如果你是记忆插件，看看是否能调整插入内容位置，查看提示词管理器，把它注入到提示词的 #历史记录 这部分',
        ]) list.appendChild(H('li', '', text));
        const foot = H('p', 'ywcc-tips-foot', '可以搭配重roll里的半截楼重roll使用。多roll吧 roll治百病。');
        card.append(header, list, foot);
        const setOpen = open => {
            card.hidden = !open;
            trigger.setAttribute('aria-expanded', String(open));
            if (state.open) syncBackGuardDepth({ allowPush: open });
        };
        trigger.addEventListener('click', () => setOpen(card.hidden));
        close.addEventListener('click', () => {
            setOpen(false);
            try { trigger.focus({ preventScroll: true }); } catch (e) { }
        });
        (triggerHost || hero).appendChild(trigger);
        hero.appendChild(card);
    }

    function renderHome() {
        const preset = currentPresetName();
        const result = getModulesSafe();
        const page = H('div', 'ywcc-page ywcc-home');

        /* 回归 V3 HTML 星空琉璃 Hero 头卡（星轨几何水印 + 大气预设名 + 流光更新条） */
        const hero = H('section', 'ywcc-hero');
        const heroArt = H('div', 'ywcc-hero-art');
        heroArt.setAttribute('aria-hidden', 'true');
        heroArt.innerHTML = '<svg viewBox="0 0 220 110" fill="none"><ellipse cx="148" cy="56" rx="84" ry="30" transform="rotate(-14 148 56)" stroke="currentColor" stroke-opacity=".18" stroke-width="1"/><ellipse cx="148" cy="56" rx="56" ry="20" transform="rotate(-14 148 56)" stroke="currentColor" stroke-opacity=".12" stroke-dasharray="3 4" stroke-width="1"/><circle cx="196" cy="34" r="2.2" fill="currentColor" fill-opacity=".42"/><circle cx="110" cy="74" r="1.6" fill="currentColor" fill-opacity=".30"/></svg>';
        hero.appendChild(heroArt);
        const heroRow = H('div', 'ywcc-hero-row');
        const name = H('p', 'ywcc-preset-name' + (preset ? '' : ' is-muted'), preset || '未读取到当前预设');
        name.title = preset || '未读取到当前预设';
        const heroRight = H('div', 'ywcc-hero-right');
        const broadcast = homeMarquee('商店广播，点击标为已读', { tag: 'button', className: ' ywcc-home-broadcast' });
        broadcast.addEventListener('click', () => {
            deps.ackStoreBroadcast?.(broadcast.dataset.noticeId);
        });
        heroRow.append(name, heroRight);
        hero.appendChild(heroRow);
        renderApologyTips(hero, heroRight);
        hero.appendChild(broadcast);

        const updateRow = H('div', 'ywcc-home-update');
        const store = H('button', 'ywcc-home-store-btn');
        store.type = 'button';
        store.dataset.ywccStoreEntry = 'official';
        const storeViewport = H('span', 'ywcc-patch-viewport');
        const storeText = H('span', 'ywcc-home-store-text ywcc-patch-line', '有官方条目更新 · 前往缝合 ›');
        storeViewport.appendChild(storeText);
        store.append(H('span', 'ywcc-update-dot'), storeViewport);
        store.addEventListener('click', openOfficialStoreFromHome);
        const banner = H('span', 'ywcc-patch-notice');
        banner.hidden = true;
        banner.appendChild(H('span', 'ywcc-patch-line'));
        const dismissBtn = iconButton('close', '暂时收起更新提示', 'ywcc-update-dismiss');
        dismissBtn.addEventListener('click', function () {
            state.updateBannerDismissed = true;
            updateRow.hidden = true;
            updateStoreEntry();
        });
        updateRow.append(store, banner, dismissBtn);
        updateRow.hidden = !getStoreUpdateNoticeSafe().pending || state.updateBannerDismissed;
        hero.appendChild(updateRow);
        page.appendChild(hero);

        /* 区块 1：常用快切（默认 2×2 / 宽屏 4×1；+ 展开支持手动拖拽调位置与收藏） */
        const orbitPlusBtn = H('button', 'ywcc-box-link ywcc-orbit-plus');
        orbitPlusBtn.type = 'button';
        orbitPlusBtn.title = '展开更多快切并可拖动调顺序与收藏';
        orbitPlusBtn.setAttribute('aria-label', '展开或收起更多快切');
        orbitPlusBtn.setAttribute('aria-expanded', state.orbitExtraOpen ? 'true' : 'false');
        orbitPlusBtn.append(icon('plus', 'ywcc-orbit-plus-ico'), H('span', 'ywcc-orbit-plus-lbl', '展开'));
        orbitPlusBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (orbitSec.box.classList.contains('is-collapsed')) {
                orbitSec.box.classList.remove('is-collapsed');
                orbitSec.toggleBtn.setAttribute('aria-expanded', 'true');
                setCollapsed('orbit', false);
            }
            state.orbitExtraOpen = !state.orbitExtraOpen;
            state.orbitSig = '';
            renderHomeOrbit();
            syncBackGuardDepth({ allowPush: state.orbitExtraOpen });
        });
        const orbitSec = makeCollapsibleBox('orbit', '常用快切', '', { ico: 'orbit', beforeChev: orbitPlusBtn });
        const orbitHost = H('div', 'ywcc-orbit-host');
        orbitSec.body.appendChild(orbitHost);
        page.appendChild(orbitSec.box);

        /* 区块 2：工具箱（前 4 格 + 居中向下折叠箭头 + 4 个快捷动作全包在同一张卡里；支持展开编辑显隐与拖拽排序） */
        const tboxEditBtn = H('button', 'ywcc-box-link ywcc-tbox-edit-btn');
        tboxEditBtn.type = 'button';
        tboxEditBtn.title = '编辑工具箱与快捷动作的显示/隐藏和顺序';
        tboxEditBtn.setAttribute('aria-expanded', state.toolboxEditOpen ? 'true' : 'false');
        tboxEditBtn.append(icon('edit', 'ywcc-pdir-sico'), H('span', 'ywcc-tbox-edit-lbl', '编辑'));
        tboxEditBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (tboxSec.box.classList.contains('is-collapsed')) {
                tboxSec.box.classList.remove('is-collapsed');
                tboxSec.toggleBtn.setAttribute('aria-expanded', 'true');
                setCollapsed('toolbox', false);
            }
            state.toolboxEditOpen = !state.toolboxEditOpen;
            renderHomeToolbox();
            syncBackGuardDepth({ allowPush: state.toolboxEditOpen });
        });
        const tboxActs = H('div', 'ywcc-pdir-head-acts');
        const allModBtn = H('button', 'ywcc-box-link', '搜索');
        allModBtn.type = 'button';
        allModBtn.addEventListener('click', function () { open('modules'); });
        tboxActs.append(tboxEditBtn, allModBtn);
        const tboxSec = makeCollapsibleBox('toolbox', '工具箱', '', { ico: 'modules', beforeChev: tboxActs });
        const toolboxHost = H('div', 'ywcc-tbox-host');
        tboxSec.body.appendChild(toolboxHost);
        page.appendChild(tboxSec.box);

        /* 区块 3：预设条目直控（首屏直接可见；右上角「排版」直达直观可视化排版/显隐工具） */
        const pdirExtra = H('div', 'ywcc-pdir-head-acts');
        const pdirEditBtn = H('button', 'ywcc-box-link ywcc-pdir-edit-btn');
        pdirEditBtn.type = 'button';
        pdirEditBtn.title = '直观可视化排版：拖顺序、隐藏/显示分页与条目、切换单双列';
        pdirEditBtn.setAttribute('aria-expanded', state.presetEditMode ? 'true' : 'false');
        pdirEditBtn.append(icon('layout', 'ywcc-pdir-sico'), H('span', 'ywcc-pdir-edit-lbl', '排版'));
        pdirEditBtn.addEventListener('click', function () {
            if (commonSec.box.classList.contains('is-collapsed')) {
                commonSec.box.classList.remove('is-collapsed');
                commonSec.toggleBtn.setAttribute('aria-expanded', 'true');
                setCollapsed('common', false);
            }
            state.presetEditMode = !state.presetEditMode;
            state.renamingTabId = '';
            state.presetCatSig = '';
            renderHomePresetDirect();
            syncBackGuardDepth({ allowPush: state.presetEditMode });
        });
        const pdirSearchBtn = H('button', 'ywcc-box-link ywcc-pdir-search-btn');
        pdirSearchBtn.type = 'button';
        pdirSearchBtn.append(icon('search', 'ywcc-pdir-sico'), H('span', '', '搜条目'));
        pdirSearchBtn.addEventListener('click', function () {
            state.presetSearchOpen = !state.presetSearchOpen;
            if (!state.presetSearchOpen) state.presetSearch = '';
            state.presetCatSig = '';
            renderHomePresetDirect();
            syncBackGuardDepth({ allowPush: state.presetSearchOpen });
        });
        pdirExtra.append(pdirEditBtn, pdirSearchBtn);

        const commonSec = makeCollapsibleBox('common', '预设条目', '', { ico: 'preset', beforeChev: pdirExtra });
        const presetDirectHost = H('div', 'ywcc-pdir-host');
        const schemeHost = H('div', 'ywcc-schemes');
        const sortButtons = Object.fromEntries(['schemes', 'favorites', 'recent'].map(group => {
            const sort = H('button', 'ywcc-scheme-sort', '⇅');
            sort.type = 'button';
            sort.hidden = true;
            sort.addEventListener('click', function () { setHomeSort(group); });
            return [group, sort];
        }));
        const favHost = H('div', 'ywcc-host');
        const recentHost = H('div', 'ywcc-host');
        const commonHost = H('div', 'ywcc-host ywcc-home-common');
        if (typeof deps.getPresetCatalog === 'function') {
            commonSec.body.appendChild(presetDirectHost);
        } else {
            commonSec.body.appendChild(commonHost);
            const presetOpts = { compact: true, homeWidgets: { schemes: schemeHost, favorites: favHost, recent: recentHost }, homeWidgetSorts: sortButtons };
            state.pageCleanup = mountPresetInto(commonHost, presetOpts, '常用项');
        }
        page.appendChild(commonSec.box);

        /* 先挂进文档再画收藏/最近 */
        state.pageEl.appendChild(page);
        state.refs = {
            homeName: name,
            homeActiveName: null,
            homeStoreEntry: store,
            homeStoreEntryText: storeText,
            homeUpdateRow: updateRow,
            homePage: page,
            homeOrbitBox: orbitSec.box,
            homeOrbitHost: orbitHost,
            homeOrbitBadge: orbitSec.badge,
            homeOrbitPlusBtn: orbitPlusBtn,
            homeToolboxHost: toolboxHost,
            homeToolboxBadge: tboxSec.badge,
            homeToolboxEditBtn: tboxEditBtn,
            homePresetEditBtn: pdirEditBtn,
            homePresetDirectHost: presetDirectHost,
            homeSchemesHost: schemeHost,
            homeSortButtons: sortButtons,
            homePatchNotice: banner,
            homeBroadcast: broadcast,
            homeCommonHost: commonHost,
            homeFavHost: favHost,
            homeRecentHost: recentHost
        };
        state.orbitSig = '';
        state.presetCatSig = '';
        renderHomeOrbit();
        renderHomeToolbox();
        renderHomeQuickActions();
        renderHomePresetDirect();
        renderHomeSchemes();
        renderHomeFavorites();
        renderHomeRecent();
        updateHomePatchNotice();
        refreshStoreBroadcast();
        watchStoreBroadcast();
        state.registrySig = registrySigOf(result);
    }

    function moduleGlyph(mod) {
        if (mod && mod.emoji) {
            const emoji = H('span', 'ywcc-emoji');
            emoji.textContent = mod.emoji;
            return emoji;
        }
        if (mod && mod.kind === 'action') {
            const fallback = H('span', 'ywcc-emoji ywcc-emoji-fallback');
            fallback.textContent = '⚡';
            return fallback;
        }
        return H('span', 'ywcc-row-dot');
    }

    function miniRow(mod, id, kind, favSet) {
        const row = H('div', 'ywcc-mini' + (mod ? '' : ' is-missing'));
        row.dataset.ywccId = id;
        if (!mod) {
            const missing = H('div', 'ywcc-mini-main ywcc-mini-missing');
            const glyph = H('span', 'ywcc-emoji ywcc-emoji-fallback');
            glyph.textContent = '⚠';
            const text = H('span', 'ywcc-mini-text');
            text.appendChild(H('span', 'ywcc-mini-title', '暂时没加载'));
            text.appendChild(H('span', 'ywcc-mini-meta', '这次没有加载'));
            missing.append(glyph, text);
            row.appendChild(missing);
            const del = iconButton('close', '移除 ' + id, 'ywcc-mini-del');
            del.addEventListener('click', function () {
                if (kind === 'fav') toggleFavorite(id, true);
                else forgetRecent(id);
            });
            row.appendChild(del);
            return row;
        }
        const isAction = mod.kind === 'action';
        const main = H('button', 'ywcc-mini-main' + (isAction ? ' is-action' : ''));
        main.type = 'button';
        main.appendChild(moduleGlyph(mod));
        const text = H('span', 'ywcc-mini-text');
        text.appendChild(H('span', 'ywcc-mini-title', mod.label));
        text.appendChild(H('span', 'ywcc-mini-meta', isAction ? '执行' : mod.category));
        main.appendChild(text);
        if (!isAction) main.appendChild(icon('chev', 'ywcc-mini-chev'));
        main.addEventListener('click', function () {
            if (isAction) runAction(mod);
            else open('modules', mod.id);
        });
        row.appendChild(main);
        row.appendChild(starButton(mod, favSet));
        return row;
    }

    function favoriteChip(id, mod, favSet, kind = 'fav', opts) {
        const chip = H('div', 'ywcc-fav-chip' + (mod ? '' : ' is-missing'));
        chip.dataset.ywccId = id;
        const entryLabel = mod ? mod.label : '这个收藏';
        if (!mod) {
            const missing = H('span', 'ywcc-fav-main is-missing');
            const glyph = H('span', 'ywcc-emoji ywcc-emoji-fallback');
            glyph.textContent = '⚠';
            missing.append(glyph, H('span', 'ywcc-fav-name', '暂时没加载'));
            chip.appendChild(missing);
        } else if (opts?.edit) {
            const main = H('span', 'ywcc-fav-main');
            main.append(moduleGlyph(mod), H('span', 'ywcc-fav-name', mod.label));
            chip.appendChild(main);
        } else {
            const isAction = mod.kind === 'action';
            const main = H('button', 'ywcc-fav-main' + (isAction ? ' is-action' : ''));
            main.type = 'button';
            main.appendChild(moduleGlyph(mod));
            main.appendChild(H('span', 'ywcc-fav-name', mod.label));
            main.addEventListener('click', function () {
                if (isAction) runAction(mod);
                else open('modules', mod.id);
            });
            chip.appendChild(main);
        }
        if (opts && opts.edit) {
            const move = kind === 'recent' ? moveRecent : moveFavorite;
            chip.appendChild(favoriteMoveButton(id, -1, '上移 ' + entryLabel, opts.index === 0, move));
            chip.appendChild(favoriteMoveButton(id, 1, '下移 ' + entryLabel, opts.index >= opts.total - 1, move));
            return chip;
        }
        const remove = !mod && kind === 'recent'
            ? iconButton('close', '移除 ' + id, 'ywcc-fav-remove')
            : starButton({ id: id, label: entryLabel }, favSet);
        if (!mod && kind === 'recent') remove.addEventListener('click', function () { forgetRecent(id); });
        remove.classList.add('ywcc-fav-remove');
        chip.appendChild(remove);
        return chip;
    }

    function renderHomeFavorites() {
        const host = state.refs.homeFavHost;
        if (!host || !host.isConnected) return;
        const settings = settingsObject();
        const favs = listFrom(settings, 'favorites');
        if (favs.length < 2 && state.homeSort === 'favorites') state.homeSort = '';
        syncHomeSortButton('favorites', favs.length, '调整收藏顺序');
        const favSet = new Set(favs);
        const result = getModulesSafe();
        /* 收藏顺序/整理态/模块清单都没变就保留现有 chip 节点：保存成功后的
           SETTINGS_UPDATED 刷新不再拆掉刚点过的箭头，焦点和滚动都不跳。 */
        const sig = favoriteSigOf(favs, result);
        if (!host.firstChild) state.homeFavSig = '';
        if (sig === state.homeFavSig) return;
        state.homeFavSig = sig;
        const map = new Map(result.modules.map(function (m) { return [m.id, m]; }));
        setHomeWidgetVisibility(host, !!favs.length);
        host.replaceChildren();
        if (!favs.length) return;
        /* 整理模式用现有竖向列表容器（一项一行，箭头放得下）；普通首页保持两列网格。 */
        const edit = state.homeSort === 'favorites';
        const grid = edit ? H('div', 'ywcc-mini-list') : H('div', 'ywcc-fav-grid');
        favs.forEach(function (id, index) {
            grid.appendChild(favoriteChip(id, map.get(id), favSet, 'fav',
                edit ? { edit: true, index: index, total: favs.length } : null));
        });
        host.appendChild(grid);
    }

    function renderHomeRecent() {
        const host = state.refs.homeRecentHost;
        if (!host || !host.isConnected) return;
        const settings = settingsObject();
        const recent = listFrom(settings, 'recent');
        const favSet = new Set(listFrom(settings, 'favorites'));
        /* 收藏区已经有一份的条目不再在「最近使用」重复出现；只过滤这次显示，
           不回写 settings.recent —— 取消收藏后原记录还在，能重新露出来。 */
        const visible = recent.filter(function (id) { return !favSet.has(id); });
        if (visible.length < 2 && state.homeSort === 'recent') state.homeSort = '';
        syncHomeSortButton('recent', visible.length, '调整最近使用顺序');
        const result = getModulesSafe();
        const map = new Map(result.modules.map(function (m) { return [m.id, m]; }));
        setHomeWidgetVisibility(host, !!visible.length);
        host.replaceChildren();
        if (!visible.length) return;
        const edit = state.homeSort === 'recent';
        const list = H('div', edit ? 'ywcc-mini-list' : 'ywcc-fav-grid ywcc-recent-grid');
        visible.forEach(function (id, index) {
            list.appendChild(favoriteChip(id, map.get(id), favSet, 'recent', edit ? { edit: true, index, total: visible.length } : null));
        });
        host.appendChild(list);
    }

    function setHomeWidgetVisibility(host, visible) {
        host.hidden = !visible;
        const section = host.closest('[data-ywpc-home-dynamic]');
        if (section) {
            section.hidden = !visible;
            if (section.parentElement?.classList.contains('ywpc-home-section-with-sort')) section.parentElement.hidden = !visible;
        } else {
            const cell = host.closest('.ywpc-cell');
            if (cell) cell.hidden = !visible;
        }
    }

    function setHomeSort(group) {
        state.homeSort = state.homeSort === group ? '' : group;
        renderHomeSchemes();
        renderHomeFavorites();
        renderHomeRecent();
    }

    function syncHomeSortButton(group, count, title, busy = false) {
        const sort = state.refs.homeSortButtons?.[group];
        if (!sort) return;
        const sorting = state.homeSort === group;
        sort.hidden = count < 2;
        sort.disabled = busy;
        sort.setAttribute('aria-pressed', String(sorting));
        sort.title = sorting ? '完成排序' : title;
        sort.setAttribute('aria-label', sort.title);
    }

    function renderPreset() {
        const page = H('div', 'ywcc-page ywcc-preset-page' + (state.pinMode ? ' is-pin-mode' : ''));
        const host = H('div', 'ywcc-host');
        page.appendChild(host);
        state.pageEl.appendChild(page);
        state.pageCleanup = mountPresetInto(host, {
            compact: false,
            pinMode: state.pinMode,
            onPin: handlePinFinished,
            headerHost: state.headerHost
        }, '预设条目');
    }

    function renderModules() {
        const page = H('div', 'ywcc-page ywcc-modules-page');
        const search = H('div', 'ywcc-search');
        search.appendChild(icon('search', 'ywcc-search-ico'));
        const input = H('input', 'ywcc-search-input');
        input.type = 'search';
        input.value = state.search;
        input.placeholder = '搜模块、功能或分类';
        input.setAttribute('aria-label', '搜索模块');
        input.addEventListener('input', function () {
            state.search = input.value;
            renderModuleList();
        });
        search.appendChild(input);
        const listHost = H('div', 'ywcc-module-groups');
        page.append(search, listHost);
        state.refs = { searchInput: input, listHost: listHost };
        state.pageEl.appendChild(page);
        renderModuleList();
    }

    function renderModuleList() {
        const host = state.refs.listHost;
        if (!host || !host.isConnected) return;
        const result = getModulesSafe();
        state.registrySig = registrySigOf(result);
        host.replaceChildren();
        if (result.error) {
            host.appendChild(noteCard('模块清单暂时读不到', result.error, {
                error: true,
                actionLabel: '重试',
                onAction: function () { refresh(); }
            }));
            updateChrome();
            return;
        }
        const query = state.search.trim();
        const lower = query.toLowerCase();
        let list = result.modules;
        if (lower) {
            list = list.filter(function (m) {
                return (m.label + ' ' + m.description + ' ' + m.category + ' ' + m.id).toLowerCase().indexOf(lower) >= 0;
            });
        }
        if (!list.length) {
            host.appendChild(H('p', 'ywcc-empty', query ? '没有找到「' + query + '」。' : '还没有可用的模块。'));
            if (query) {
                const clear = H('button', 'ywcc-btn ywcc-btn-ghost', '清空搜索');
                clear.type = 'button';
                clear.addEventListener('click', function () {
                    state.search = '';
                    if (state.refs.searchInput) {
                        state.refs.searchInput.value = '';
                        state.refs.searchInput.focus();
                    }
                    renderModuleList();
                });
                host.appendChild(clear);
            }
            updateChrome();
            return;
        }
        const favSet = new Set(listFrom(settingsObject(), 'favorites'));
        const groups = new Map();
        list.forEach(function (m) {
            if (!groups.has(m.category)) groups.set(m.category, []);
            groups.get(m.category).push(m);
        });
        groups.forEach(function (items, category) {
            const sec = makeSection(category);
            const box = H('div', 'ywcc-list');
            items.forEach(function (item) { box.appendChild(moduleRow(item, favSet)); });
            sec.el.appendChild(box);
            host.appendChild(sec.el);
        });
        updateChrome();
    }

    function moduleRow(item, favSet) {
        const isAction = item.kind === 'action';
        const row = H('div', 'ywcc-row' + (isAction ? ' ywcc-row-action' : ''));
        row.dataset.ywccId = item.id;
        const main = H('button', 'ywcc-row-main');
        main.type = 'button';
        main.appendChild(moduleGlyph(item));
        const text = H('span', 'ywcc-row-text');
        text.appendChild(H('span', 'ywcc-row-title', item.label));
        if (item.description) text.appendChild(H('span', 'ywcc-row-desc', item.description));
        main.appendChild(text);
        if (!isAction) main.appendChild(icon('chev', 'ywcc-chev'));
        main.addEventListener('click', function () {
            if (isAction) runAction(item);
            else open('modules', item.id);
        });
        row.appendChild(main);
        row.appendChild(starButton(item, favSet));
        return row;
    }

    function decorateNameFieldLabels(host) {
        const added = [];
        let released = false;
        function apply() {
            if (released || !host || typeof host.querySelector !== 'function') return;
            const fields = [
                { selector: '[id$="_rand_ai_panel"] > input[id$="_rand_name_src"]', label: 'AI 名字' },
                { selector: '[id$="_rand_user_panel"] > input[id$="_rand_user_src"]', label: '用户名字' }
            ];
            fields.forEach(function (field) {
                const input = host.querySelector(field.selector);
                if (!input || !input.parentNode) return;
                const prev = input.previousElementSibling;
                if (prev && prev.hasAttribute('data-ywcc-field-label')) return;
                const label = doc.createElement('label');
                label.className = 'ywcc-field-label';
                label.setAttribute('data-ywcc-field-label', '1');
                label.textContent = field.label;
                if (input.id) label.setAttribute('for', input.id);
                input.parentNode.insertBefore(label, input);
                added.push(label);
            });
        }
        apply();
        return {
            apply: apply,
            cleanup: function () {
                released = true;
                while (added.length) {
                    const label = added.pop();
                    if (label && label.parentNode) label.parentNode.removeChild(label);
                }
            }
        };
    }

    /* 将工具箱原生子页中裸露的长说明（.kimi-hint / .kimi-gemini-hint）统一收纳到对应项旁的 ? 问号弹窗中；卸载时完整复原 */
    function collapseBareHintsToHelp(host, modId) {
        const cleanups = [];
        if (!host || typeof host.querySelectorAll !== 'function') return { cleanup: function () {} };
        const card = host.querySelector('.ywcc-original-card');
        if (!card) return { cleanup: function () {} };
        const cardKey = (card.dataset.card || String(modId || '').replace(/^card:/, '')).trim();
        if (cardKey === 'presetstore' || cardKey === 'presetupd' || cardKey === 'tag') return { cleanup: function () {} };
        const defaultOpen = cardKey === 'nsfw' || cardKey === 'word' || cardKey === 'api';

        const hints = Array.from(card.querySelectorAll('p.kimi-hint, div.kimi-hint, p.kimi-gemini-hint, div.kimi-gemini-hint'));
        const handled = new Set();
        hints.forEach(function (el) {
            if (handled.has(el)) return;
            if (el.classList.contains('yw-help-pop') || el.closest('.yw-help-pop') || el.closest('.yw-library')) return;
            if (el.getAttribute('role') === 'status' || el.hasAttribute('aria-live')) return;
            if (el.hidden || el.style.display === 'none') return;
            const txt = String(el.textContent || '').trim();
            if (!txt || txt.length < 8) return;
            /* 收集紧邻连续的多段说明并成同一组 */
            const group = [el];
            handled.add(el);
            let next = el.nextElementSibling;
            while (next && (next.matches('p.kimi-hint, div.kimi-hint, p.kimi-gemini-hint, div.kimi-gemini-hint')) && !next.classList.contains('yw-help-pop') && !next.hasAttribute('role') && !next.hasAttribute('aria-live') && !next.hidden && next.style.display !== 'none' && String(next.textContent || '').trim().length >= 8) {
                group.push(next);
                handled.add(next);
                next = next.nextElementSibling;
            }
            /* 找前一个标题/开关行作为 ? 锚点 */
            let anchor = el.previousElementSibling;
            while (anchor && (anchor.classList.contains('yw-help-pop') || anchor.hidden)) anchor = anchor.previousElementSibling;
            const qBtn = H('button', 'yw-help-q');
            qBtn.type = 'button';
            qBtn.dataset.ywccAutoHelp = '1';
            qBtn.textContent = '?';
            qBtn.title = '点击查看说明';
            qBtn.setAttribute('aria-label', '查看说明');
            qBtn.setAttribute('aria-expanded', defaultOpen ? 'true' : 'false');

            const origStates = group.map(function (h) {
                const prevHidden = h.hidden;
                const hadPop = h.classList.contains('yw-help-pop');
                h.hidden = !defaultOpen;
                h.classList.add('yw-help-pop');
                return { el: h, prevHidden: prevHidden, hadPop: hadPop };
            });

            qBtn.addEventListener('click', function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                const openNow = group[0].hidden;
                group.forEach(function (h) { h.hidden = !openNow; });
                qBtn.setAttribute('aria-expanded', openNow ? 'true' : 'false');
            });

            let insertedHost = null;
            let standaloneWrap = null;
            if (anchor && (anchor.matches('label.checkbox_label, label.kimi-gemini-row, summary.yw-mini-hd, .kimi-section-label, .kimi-entry-group-title, .yw-reroll-top-row, .yw-inline-bar, .kimi-row'))) {
                if (anchor.matches('label.checkbox_label')) anchor.classList.add('yw-has-help');
                anchor.appendChild(qBtn);
                insertedHost = anchor;
            } else if (anchor && anchor.querySelector && anchor.querySelector('label.checkbox_label, label.kimi-gemini-row, .kimi-section-label, .yw-mini-hd')) {
                const subA = anchor.querySelector('.kimi-section-label, .yw-mini-hd, label.checkbox_label, label.kimi-gemini-row');
                if (subA.matches('label.checkbox_label')) subA.classList.add('yw-has-help');
                subA.appendChild(qBtn);
                insertedHost = subA;
            } else {
                standaloneWrap = H('div', 'yw-help-inline-bar');
                standaloneWrap.dataset.ywccAutoHelp = '1';
                standaloneWrap.append(H('span', 'yw-help-inline-lbl', '说明'), qBtn);
                el.parentNode.insertBefore(standaloneWrap, el);
            }

            cleanups.push(function () {
                if (standaloneWrap && standaloneWrap.parentNode) standaloneWrap.remove();
                if (qBtn.parentNode) qBtn.remove();
                if (insertedHost && insertedHost.classList) insertedHost.classList.remove('yw-has-help');
                origStates.forEach(function (s) {
                    s.el.hidden = s.prevHidden;
                    if (!s.hadPop) s.el.classList.remove('yw-help-pop');
                });
            });
        });
        return {
            cleanup: function () {
                while (cleanups.length) {
                    try { cleanups.pop()(); } catch (e) {}
                }
            }
        };
    }

    function renderModuleDetail(id) {
        const result = getModulesSafe();
        const mod = result.modules.find(function (m) { return m.id === id; });
        const page = H('div', 'ywcc-page ywcc-module-page');
        const host = H('div', 'ywcc-module-host');
        if (!mod) {
            page.appendChild(noteCard('这个模块这次没有加载',
                result.error ? '模块清单读不到：' + result.error : '它可能被移除，或者还没准备好。', {
                error: true,
                actionLabel: state.moduleOrigin === 'modules' ? '返回工具箱' : '返回首页',
                onAction: function () { open(state.moduleOrigin === 'modules' ? 'modules' : 'home'); }
            }));
            state.pageEl.appendChild(page);
            state.registrySig = registrySigOf(result);
            return;
        }
        /* S7: 删掉与顶栏 < 重复的「< 首页」胶囊，仅在工具箱子页显示模块快切轨（条目商店独立全屏不显示） */
        if (id !== 'card:presetstore') {
            const modBar = H('div', 'ywcc-pinned-modbar' + (state.modBarExpanded ? ' is-expanded' : ''));
            const track = H('div', 'ywcc-modbar-track');
            let activePill = null;
            const modBarList = result.modules.filter(function (item) {
                return item.id !== 'card:presetstore' && !QUICK_ACTION_META[item.id];
            });
            modBarList.sort(function (a, b) {
                const ia = TOOLBOX_ORDER.indexOf(a.id);
                const ib = TOOLBOX_ORDER.indexOf(b.id);
                return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
            });
            modBarList.forEach(function (item) {
                const meta = moduleDisplayMeta(item);
                const pill = H('button', 'ywcc-modbar-pill' + (item.id === id ? ' is-active' : ''));
                pill.type = 'button';
                pill.dataset.ywccModpill = item.id;
                const ico = H('span', 'ywcc-modbar-ico');
                if (meta.fg) ico.style.color = meta.fg;
                ico.appendChild(icon(meta.ico));
                pill.append(ico, H('span', '', meta.short));
                pill.addEventListener('click', function () {
                    if (item.id === id) return;
                    if (item.kind === 'action') runAction(item);
                    else open('modules', item.id);
                });
                track.appendChild(pill);
                if (item.id === id) activePill = pill;
            });
            const expandBtn = H('button', 'ywcc-modbar-expand' + (state.modBarExpanded ? ' is-open' : ''));
            expandBtn.type = 'button';
            expandBtn.setAttribute('aria-expanded', state.modBarExpanded ? 'true' : 'false');
            expandBtn.setAttribute('aria-label', state.modBarExpanded ? '收起工具箱分页栏' : '展开全部工具箱分页');
            expandBtn.title = state.modBarExpanded ? '收起分页栏' : '展开全部分页，无需左右拖动';
            expandBtn.appendChild(icon('chev', 'ywcc-modbar-exp-chev'));
            expandBtn.addEventListener('click', function () {
                state.modBarExpanded = !state.modBarExpanded;
                modBar.classList.toggle('is-expanded', state.modBarExpanded);
                expandBtn.classList.toggle('is-open', state.modBarExpanded);
                expandBtn.setAttribute('aria-expanded', state.modBarExpanded ? 'true' : 'false');
                expandBtn.title = state.modBarExpanded ? '收起分页栏' : '展开全部分页，无需左右拖动';
            });
            modBar.append(track, expandBtn);
            page.appendChild(modBar);
            page.appendChild(host);
            state.pageEl.appendChild(page);
            if (activePill) {
                const centerPill = function () {
                    if (!track.isConnected || !activePill.isConnected) return;
                    const br = track.getBoundingClientRect();
                    const ar = activePill.getBoundingClientRect();
                    if (br.width > 0 && ar.width > 0) {
                        track.scrollLeft = Math.max(0, track.scrollLeft + (ar.left - br.left) - (br.width - ar.width) / 2);
                    }
                };
                centerPill();
                if (typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(centerPill);
            }
        } else {
            page.appendChild(host);
            state.pageEl.appendChild(page);
        }
        state.registrySig = registrySigOf(result);

        if (!mod.open) {
            host.appendChild(noteCard('这个模块这次没有提供打开方式',
                '主控拿到了它的名字，但没有可用的打开函数；其它模块不受影响。'));
            return;
        }
        let ret;
        try {
            ret = mod.open(host);
        } catch (err) {
            console.error('[余小温主控] 模块打开失败: ' + id, err);
            host.appendChild(noteCard('这个模块打开时出错了', messageOf(err), {
                error: true,
                actionLabel: state.moduleOrigin === 'modules' ? '返回工具箱' : '返回首页',
                onAction: function () { open(state.moduleOrigin === 'modules' ? 'modules' : 'home'); }
            }));
            return;
        }
        state.pageCleanup = normalizeCleanup(ret);
        const labels = decorateNameFieldLabels(host);
        const hints = collapseBareHintsToHelp(host, id);
        const moduleCleanup = state.pageCleanup;
        state.pageCleanup = function () {
            hints.cleanup();
            labels.cleanup();
            if (moduleCleanup) moduleCleanup();
        };
        if (ret && typeof ret.then === 'function') {
            ret.then(function () { labels.apply(); }).catch(function (err) {
                console.error('[余小温主控] 模块异步打开失败: ' + id, err);
                flash('这个模块打开时出错了');
            });
        }
        rememberRecent(id);
    }

    function renderSettingsAppearance() {
        const card = H('section', 'ywcc-set-card');
        const head = H('div', 'ywcc-set-head-row');
        head.append(H('h3', 'ywcc-set-title', '外观皮肤与首页定制'));
        card.appendChild(head);

        const skinRow = H('div', 'ywcc-set-row');
        skinRow.appendChild(H('span', 'ywcc-set-label', '总控台高定皮肤'));
        const skinSeg = H('div', 'ywcc-skin-seg');
        const curSkin = getSkin();
        SKINS.forEach(function (sk) {
            const btn = H('button', 'ywcc-skin-btn' + (curSkin === sk.id ? ' is-active' : ''), sk.label);
            btn.type = 'button';
            btn.dataset.ywccPickSkin = sk.id;
            btn.setAttribute('aria-pressed', curSkin === sk.id ? 'true' : 'false');
            btn.addEventListener('click', function () {
                setCcPref('skin', sk.id);
                syncSkin();
                skinSeg.querySelectorAll('.ywcc-skin-btn').forEach(function (b) {
                    const on = b.dataset.ywccPickSkin === sk.id;
                    b.classList.toggle('is-active', on);
                    b.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                flash('已切换皮肤 · ' + sk.label);
            });
            skinSeg.appendChild(btn);
        });
        skinRow.appendChild(skinSeg);
        card.appendChild(skinRow);

        const themeRow = H('div', 'ywcc-set-row');
        themeRow.appendChild(H('span', 'ywcc-set-label', '色彩模式（默认浅色）'));
        const themeSeg = H('div', 'ywcc-skin-seg');
        const curMode = getThemeMode();
        THEME_MODES.forEach(function (tm) {
            const btn = H('button', 'ywcc-skin-btn' + (curMode === tm.id ? ' is-active' : ''), tm.label);
            btn.type = 'button';
            btn.dataset.ywccPickTheme = tm.id;
            btn.setAttribute('aria-pressed', curMode === tm.id ? 'true' : 'false');
            btn.addEventListener('click', function () {
                setCcPref('themeDefaultLightMigratedV1', true);
                setCcPref('themeMode', tm.id);
                syncTheme();
                themeSeg.querySelectorAll('.ywcc-skin-btn').forEach(function (b) {
                    const on = b.dataset.ywccPickTheme === tm.id;
                    b.classList.toggle('is-active', on);
                    b.setAttribute('aria-pressed', on ? 'true' : 'false');
                });
                flash(tm.id === 'auto' ? '已设为跟随酒馆主题' : ('已切换为' + tm.label + '模式'));
            });
            themeSeg.appendChild(btn);
        });
        themeRow.appendChild(themeSeg);
        card.appendChild(themeRow);

        const widthRow = H('div', 'ywcc-set-row is-inline');
        widthRow.appendChild(H('span', 'ywcc-set-label', '桌面端宽工作台（720px）'));
        const wideBtn = H('button', 'ywcc-mini-switch' + (isWideMode() ? ' is-on' : ''));
        wideBtn.type = 'button';
        wideBtn.setAttribute('role', 'switch');
        wideBtn.setAttribute('aria-checked', isWideMode() ? 'true' : 'false');
        wideBtn.textContent = isWideMode() ? '宽屏 720px' : '标准 436px';
        wideBtn.addEventListener('click', function () {
            const next = !isWideMode();
            setCcPref('wide', next);
            syncSkin();
            wideBtn.classList.toggle('is-on', next);
            wideBtn.setAttribute('aria-checked', next ? 'true' : 'false');
            wideBtn.textContent = next ? '宽屏 720px' : '标准 436px';
            applyPanelPosition();
        });
        widthRow.appendChild(wideBtn);
        card.appendChild(widthRow);
        return card;
    }

    function renderSettings() {
        const page = H('div', 'ywcc-page ywcc-settings-page');
        const cleanups = [];
        if (typeof deps.mountGlobalSystemSettings === 'function') {
            const sysCard = H('section', 'ywcc-set-card ywcc-sys-card');
            const sysHead = H('div', 'ywcc-set-head-row');
            sysHead.append(H('h3', 'ywcc-set-title', '插件开关与健康诊断'));
            const sysHost = H('div', 'ywcc-sys-host');
            sysCard.append(sysHead, sysHost);
            page.appendChild(sysCard);
            try {
                const sysRet = deps.mountGlobalSystemSettings(sysHost);
                cleanups.push(normalizeCleanup(sysRet));
                if (!sysHost.childElementCount) sysCard.remove();
            } catch (err) {
                console.error('[余小温主控] 插件开关与诊断挂载失败', err);
                sysCard.remove();
            }
        }
        page.appendChild(renderSettingsAppearance());
        const host = H('div', 'ywcc-host');
        page.appendChild(host);
        state.pageEl.appendChild(page);
        if (typeof deps.mountActorSettings !== 'function') {
            host.appendChild(noteCard('角色与全局设置这次没有加载', '主控没有拿到角色设置接口。'));
        } else {
            try {
                const ret = deps.mountActorSettings(host);
                cleanups.push(normalizeCleanup(ret));
            } catch (err) {
                console.error('[余小温主控] 角色设置挂载失败', err);
                host.appendChild(noteCard('角色与全局设置没打开', messageOf(err), { error: true }));
            }
        }
        state.pageCleanup = function () {
            while (cleanups.length) {
                try { cleanups.pop()(); } catch (e) {}
            }
        };
    }

    function updateHomeStatic(result) {
        const preset = currentPresetName();
        const name = state.refs.homeName;
        if (name && name.isConnected) {
            name.textContent = preset || '未读取到当前预设';
            name.classList.toggle('is-muted', !preset);
        }
        /* 商店广播只做文案/class 的最小更新；绝不能重画首页（PC 的滚动/焦点会丢）。 */
        updateStoreEntry();
        updateHomePatchNotice();
        const active = getActiveSchemeSafe();
        const activeName = state.refs.homeActiveName;
        if (activeName && activeName.isConnected) {
            activeName.textContent = active ? '当前方案 · ' + active.name : '';
            activeName.hidden = !active;
        }
        if (state.refs.homeOrbitHost && state.refs.homeOrbitHost.isConnected) renderHomeOrbit();
        if (state.refs.homeToolboxHost && state.refs.homeToolboxHost.isConnected && state.registrySig !== registrySigOf(result)) {
            renderHomeToolbox();
        }
        if (state.refs.homeQuickActHost && state.refs.homeQuickActHost.isConnected) renderHomeQuickActions();
        if (state.refs.homePresetDirectHost && state.refs.homePresetDirectHost.isConnected) renderHomePresetDirect();
        if (state.refs.homeSchemesHost && state.refs.homeSchemesHost.isConnected) renderHomeSchemes();
        if (state.refs.homeFavHost && state.refs.homeFavHost.isConnected) renderHomeFavorites();
        if (state.refs.homeRecentHost && state.refs.homeRecentHost.isConnected) renderHomeRecent();
    }

    function updateSettingsCards() {
        if (!state.settingsMounts.size) return;
        const result = getModulesSafe();
        state.settingsMounts.forEach(function (entry) {
            if (!entry.card) return;
            entry.card.dataset.ywccTheme = state.theme;
            if (!entry.note) return;
            /* 当前预设行已按作者反馈删除；这里只留模块清单异常这一种必要提示。 */
            const text = result.error ? '模块清单暂时读不到' : '';
            entry.note.textContent = text;
            entry.note.hidden = !text;
        });
    }

    function refresh() {
        if (state.disposed) return;
        syncTheme();
        syncViewport();
        updateSettingsCards();
        if (!state.open || !state.built) return;
        const result = getModulesSafe();
        const signature = registrySigOf(result);
        const changed = signature !== state.registrySig;
        state.registrySig = signature;
        if (state.page === 'modules' && !state.moduleId) {
            if (changed) renderModuleList();
            else updateChrome();
        } else if (state.page === 'modules' && state.moduleId) {
            const exists = result.modules.some(function (m) { return m.id === state.moduleId; });
            if (changed && !exists) {
                releasePage();
                renderPage();
                updateChrome();
            } else {
                updateChrome();
            }
        } else if (state.page === 'home') {
            updateHomeStatic(result);
            updateChrome();
        } else {
            updateChrome();
        }
    }

    function mountSettings(container) {
        if (state.disposed) return function () { };
        if (typeof container === 'string') container = doc.querySelector(container);
        if (container && container.jquery && container[0]) container = container[0];
        if (!container || typeof container.appendChild !== 'function') {
            console.warn('[余小温主控] mountSettings 需要一个容器元素');
            return function () { };
        }
        ensureStyle();
        buildShell();
        startThemeWatch();
        const previous = state.settingsMounts.get(container);
        if (previous) {
            try { previous.cleanup(); } catch (err) { /* 忽略 */ }
        }

        const card = H('section', 'ywcc-setting-card');
        card.dataset.ywccTheme = resolveTheme();
        card.dataset.ywccSkin = getSkin();
        card.setAttribute('data-ywcc-settings-card', '');
        const head = H('div', 'ywcc-setting-head');
        const mark = H('span', 'ywcc-setting-mark');
        mark.setAttribute('aria-hidden', 'true');
        mark.innerHTML = ICONS.flame;
        const text = H('div', 'ywcc-setting-text');
        text.appendChild(H('h4', 'ywcc-setting-title', '余温总控台'));
        head.append(mark, text);

        const actions = H('div', 'ywcc-setting-actions');
        actions.setAttribute('data-ywcc-settings-actions', '');
        const openBtn = H('button', 'ywcc-btn ywcc-btn-primary', '打开总控台');
        openBtn.type = 'button';
        openBtn.dataset.ywccAct = 'open';
        openBtn.setAttribute('aria-haspopup', 'dialog');
        openBtn.setAttribute('aria-controls', ROOT_ID);
        const settingsBtn = H('button', 'ywcc-btn', '设置');
        settingsBtn.type = 'button';
        settingsBtn.dataset.ywccAct = 'settings';
        settingsBtn.setAttribute('aria-haspopup', 'dialog');
        settingsBtn.setAttribute('aria-controls', ROOT_ID);
        actions.append(openBtn, settingsBtn);
        head.appendChild(actions);

        /* 两个给主模块用的真实节点槽：
           - versionSlot：主把原 kimi-ver-card（版本/检查更新/更新徽标）整节点移进来；
           - content：主把原 11 张 details 与动态商店/更新器按原节点移进来。
           cc 只创建空壳，不清空、不复制、不接管子节点。 */
        const versionSlot = H('div', 'ywcc-setting-version');
        versionSlot.setAttribute('data-ywcc-version-slot', '');
        const content = H('div', 'ywcc-setting-content');
        content.setAttribute('data-ywcc-settings-content', '');
        const note = H('p', 'ywcc-setting-note', '');
        note.setAttribute('data-ywcc-settings-note', '');
        note.hidden = true;
        card.append(head, versionSlot, content, note);

        function onClick(ev) {
            const btn = ev.target && ev.target.closest ? ev.target.closest('button[data-ywcc-act]') : null;
            if (!btn || !card.contains(btn)) return;
            if (btn.dataset.ywccAct === 'settings') open('settings');
            else open();
        }
        card.addEventListener('click', onClick);
        container.appendChild(card);

        const refs = {
            card: card,
            head: head,
            actions: actions,
            content: content,
            versionSlot: versionSlot,
            note: note,
            container: container
        };
        const entry = { card: card, note: note, refs: refs, cleanup: null };
        entry.cleanup = function () {
            card.removeEventListener('click', onClick);
            card.remove();
            if (state.settingsMounts.get(container) === entry) state.settingsMounts.delete(container);
            releaseStyleIfIdle();
        };
        /* 返回契约仍是 cleanup 函数；refs 挂在同一函数上，主可 cleanup.refs.content 直接 append。
           主负责在调用 cleanup 前把移入的原节点还原。 */
        entry.cleanup.refs = refs;
        state.settingsMounts.set(container, entry);
        updateSettingsCards();
        return entry.cleanup;
    }

    function getSettingsRefs(container) {
        if (state.disposed) return null;
        if (container !== undefined && container !== null) {
            if (typeof container === 'string') container = doc.querySelector(container);
            if (container && container.jquery && container[0]) container = container[0];
            const entry = state.settingsMounts.get(container);
            return entry ? entry.refs : null;
        }
        const first = state.settingsMounts.values().next();
        return first && !first.done ? first.value.refs : null;
    }

    function applyPanelPosition() {
        if (!state.panel) return;
        const panel = state.panel;
        if (isMobile()) {
            panel.style.removeProperty('left');
            panel.style.removeProperty('top');
            panel.style.removeProperty('right');
            panel.style.removeProperty('width');
            panel.style.removeProperty('height');
            return;
        }
        if (state.panelPos) {
            panel.style.left = Math.round(state.panelPos.left) + 'px';
            panel.style.top = Math.round(state.panelPos.top) + 'px';
            panel.style.right = 'auto';
            clampPanel();
        } else {
            panel.style.removeProperty('left');
            panel.style.removeProperty('top');
            panel.style.removeProperty('right');
        }
    }

    function clampPanel() {
        if (!state.panel || isMobile()) return;
        const rect = state.panel.getBoundingClientRect();
        const vw = win.innerWidth || 0;
        const vh = win.innerHeight || 0;
        const margin = 8;
        let left = parseFloat(state.panel.style.left);
        let top = parseFloat(state.panel.style.top);
        if (isNaN(left)) left = rect.left;
        if (isNaN(top)) top = rect.top;
        left = Math.min(Math.max(left, margin), Math.max(margin, vw - rect.width - margin));
        top = Math.min(Math.max(top, margin), Math.max(margin, vh - rect.height - margin));
        state.panel.style.left = Math.round(left) + 'px';
        state.panel.style.top = Math.round(top) + 'px';
        state.panel.style.right = 'auto';
        state.panelPos = { left: left, top: top };
    }

    function onViewportChange() {
        if (!state.open || state.drag) return;
        syncViewport();
        if (state.page === 'home' && !getToolboxExpanded() && !state.toolboxEditOpen && state.toolboxCompactLimit !== toolboxCompactLimit()) {
            renderHomeToolbox();
        }
        applyPanelPosition();
        emitPanelGeometry();
        scheduleActiveVisible();
    }

    function scheduleActiveVisible() {
        clearTimeout(state.focusTimer);
        state.focusTimer = win.setTimeout(function () {
            if (!state.open || !isMobile() || !state.root || !state.scrollEl) return;
            const active = doc.activeElement;
            if (!active || !state.root.contains(active) || !state.scrollEl.contains(active)) return;
            const tag = (active.tagName || '').toUpperCase();
            const editable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable;
            if (!editable) return;
            try {
                active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            } catch (err) {
                try { active.scrollIntoView(false); } catch (ignore) { /* 忽略 */ }
            }
        }, 80);
    }

    function onDragStart(ev) {
        if (!state.panel || isMobile()) return;
        if (ev.button !== undefined && ev.button !== 0) return;
        if (ev.pointerType === 'touch') return;
        const target = ev.target;
        if (target && target.closest && target.closest('button, a, input, select, textarea, [data-ywcc-nodrag]')) return;
        const rect = state.panel.getBoundingClientRect();
        state.drag = {
            id: ev.pointerId,
            startX: ev.clientX,
            startY: ev.clientY,
            left: rect.left,
            top: rect.top,
            moved: false
        };
        state.panel.style.left = rect.left + 'px';
        state.panel.style.top = rect.top + 'px';
        state.panel.style.right = 'auto';
        state.root.classList.add('ywcc-dragging');
        try { state.head.setPointerCapture(ev.pointerId); } catch (err) { /* 忽略 */ }
        win.addEventListener('pointermove', onDragMove, true);
        win.addEventListener('pointerup', onDragEnd, true);
        win.addEventListener('pointercancel', onDragEnd, true);
        ev.preventDefault();
    }

    function onDragMove(ev) {
        const drag = state.drag;
        if (!drag || ev.pointerId !== drag.id) return;
        const dx = ev.clientX - drag.startX;
        const dy = ev.clientY - drag.startY;
        if (!drag.moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
        drag.moved = true;
        const rect = state.panel.getBoundingClientRect();
        const vw = win.innerWidth || 0;
        const vh = win.innerHeight || 0;
        const margin = 8;
        let left = drag.left + dx;
        let top = drag.top + dy;
        left = Math.min(Math.max(left, margin), Math.max(margin, vw - rect.width - margin));
        top = Math.min(Math.max(top, margin), Math.max(margin, vh - rect.height - margin));
        state.panel.style.left = Math.round(left) + 'px';
        state.panel.style.top = Math.round(top) + 'px';
        state.panelPos = { left: left, top: top };
        ev.preventDefault();
    }

    function onDragEnd(ev) {
        const drag = state.drag;
        if (!drag || (ev && ev.pointerId !== undefined && ev.pointerId !== drag.id)) return;
        state.drag = null;
        if (state.root) state.root.classList.remove('ywcc-dragging');
        try { state.head.releasePointerCapture(drag.id); } catch (err) { /* 忽略 */ }
        win.removeEventListener('pointermove', onDragMove, true);
        win.removeEventListener('pointerup', onDragEnd, true);
        win.removeEventListener('pointercancel', onDragEnd, true);
        if (drag.moved) {
            clampPanel();
            emitPanelGeometry();
        }
    }

    function dispose() {
        if (state.disposed) return;
        closeInternal(true, { fromDispose: true });
        state.settingsMounts.forEach(function (entry) {
            try { entry.cleanup(); } catch (err) { /* 忽略 */ }
        });
        state.settingsMounts.clear();
        if (state.observer) {
            state.observer.disconnect();
            state.observer = null;
        }
        clearTimeout(state.themeTimer);
        clearTimeout(state.toastTimer);
        clearTimeout(state.focusTimer);
        clearTimeout(state.backGuardUnwindTimer);
        clearTimeout(state.backGuardSyncTimer);
        clearTimeout(state.backGuardPushTickTimer);
        state.backGuardPushInTick = false;
        stopBackGuardModalObserver();
        if (state.vv) {
            try {
                state.vv.removeEventListener('resize', onViewportChange);
                state.vv.removeEventListener('scroll', onViewportChange);
            } catch (err) { /* 忽略 */ }
            state.vv = null;
        }
        if (state.built) {
            win.removeEventListener('resize', onViewportChange);
            win.removeEventListener('orientationchange', onViewportChange);
            if (state.escCleanup) { state.escCleanup(); state.escCleanup = null; }
            if (state.backGuardCleanup) { state.backGuardCleanup(); state.backGuardCleanup = null; }
            win.removeEventListener('pointermove', onDragMove, true);
            win.removeEventListener('pointerup', onDragEnd, true);
            win.removeEventListener('pointercancel', onDragEnd, true);
        }
        if (state.root) state.root.remove();
        state.root = null;
        state.panel = null;
        state.head = null;
        state.scrollEl = null;
        state.pageEl = null;
        state.navEl = null;
        state.toastEl = null;
        state.built = false;
        state.disposed = true;
        state.actionRuns.clear();
        releaseStyleIfIdle();
    }

    return {
        mountSettings: mountSettings,
        getSettingsRefs: getSettingsRefs,
        open: open,
        close: function () { closeInternal(false); },
        refresh: refresh,
        refreshStoreBroadcast: refreshStoreBroadcast,
        dispose: dispose,
        isOpen: function () { return state.open; },
        getPanelRect: getPanelRect
    };
}

export default createControlCenter;
