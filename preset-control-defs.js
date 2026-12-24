/* ==========================================================================
   余小温主控 · 预设控件定义（纯数据，不碰 DOM / 不碰真实设置）
   - 稳定 ID 全部取自 contracts/control-contract.json（V1028 默认预设）。
   - 这里只写首批要用的条目与短标签；不复制 preview 的 90KB 配置。
   - 任何运行期状态都必须从当前 oai prompt_order（character_id 100001）读取，
     本文件里的 enabled 一律不写死。
   ========================================================================== */

export const PRESET_CONTROLS_VERSION = '1.4.59';
export const CHARACTER_ID = 100001;
export const LENGTH_PROMPT_ID = 'e54f6cda-5eee-421c-921f-1bb405f9e968';
export const LENGTH_PROMPT_NAME = '🔢字数要求';
/* 官方条目包缺少原生ID时，内核按名称生成的已核实别名；不按任意同名条目猜绑定。 */
export const STORE_PROMPT_ALIASES = Object.freeze([
  Object.freeze({ canonical: '9a7dc984-ca9a-424a-b709-225ad2453e53', actual: 'd70d71cf-3824-4321-b247-e08f3f0f2b6c', name: '🌿无规矩不烧心' }),
  Object.freeze({ canonical: 'dca16a62-e3fa-43ef-9372-64126602938f', actual: 'ywp-fcfc2c8c', name: '🍃鲜活叙述' }),
  Object.freeze({ canonical: '16f4ad31-a1db-4094-9ec7-0bf96e4f161b', actual: 'ywp-09d73a69', name: '🥀酸涩叙述' }),
  Object.freeze({ canonical: '9c36b49e-b1e1-4a52-a6e4-54517fccbf68', actual: 'ywp-4c10fb25', name: '🍑NSFW状态快照' }),
]);
export const LENGTH_SENTENCE = /- 字数要求:正文的字数控制在(\d+)字以上。/g;

/* 工具箱 flag 控件（不是预设条目）：只允许这两个显式 deps 读写。
   开放随机头部、随机AI身份和重置文风正则；不把它塞进 prompt id / ALL_KNOWN_IDS。 */
export const TOOLBOX_FLAG_RAND_HEAD = 'randHeadEnabled';
export const TOOLBOX_FLAG_RAND_NAME = 'randNameEnabled';
export const TOOLBOX_FLAG_RESET_STYLE = 'resetStyleRegex';
export const TOOLBOX_FLAG_NO_USER_HISTORY = 'noUserHistoryRegex';
export const TOOLBOX_FLAG_TOOL_TEXT = 'toolTextStream';
export const TOOLBOX_FLAG_KEYS = Object.freeze([TOOLBOX_FLAG_RAND_HEAD, TOOLBOX_FLAG_RESET_STYLE, TOOLBOX_FLAG_RAND_NAME, TOOLBOX_FLAG_NO_USER_HISTORY, TOOLBOX_FLAG_TOOL_TEXT]);

export const ID = Object.freeze({
  // 常用
  loveUser: '9ee39432-93e2-49e3-8c55-32c8be4f9183',
  antiSunshine: '117be307-9648-444f-86bf-c9f1762bbd0a',
  bilingual: '10aed42b-90cd-48db-baa5-c66bff2446ca',
  localize: 'ad63e236-9b8e-45c5-bf0d-245e5fa0ea49',
  acid: '3f0dd53e-69bf-48c4-bf58-a92064761ce2',
  platonic: '92a6768b-a5de-4600-a7cd-504ab6a47f23',
  paragraphAlt: '19189adb-f366-4f6f-9942-85dbff4cd536',
  paragraphLong: 'mpfpf4tda7vdko964xp',

  // 写作要求（rule 容器剩余内容；静态映射 + 实际 order 过滤）
  wStyleAuto: '27eca046-f52a-4f32-b8e1-7140097c3ffd',
  wStyleAutoOld: '5c104ad1-880c-44bc-9bf3-f8fc2dbb651c',
  wStyleSeam: 'motmbjddu5u3a2egx5b',
  wFresh: 'dca16a62-e3fa-43ef-9372-64126602938f',
  wBitter: '16f4ad31-a1db-4094-9ec7-0bf96e4f161b',
  wCinematic: 'f60f2451-889b-4eac-951b-32d7db8d5f8d',
  wSoft: '005a345e-db93-4e47-a49a-1e00ac37c608',
  wNoCopySet: 'd61c1937-d427-4371-9b76-bbd54485f864',
  wEnsemble: 'mp2dgnuesrymntezrk',
  wParallel: 'cae78ccc-610d-484d-96a0-59599bc48248',
  wShowTell: 'c4b988d8-91c7-43ae-843f-7603f8496f6c',
  wEmotion: '58eda936-e110-4797-b3fa-f138a67ebd91',
  wMouth: '39979b1c-36b2-4091-8c3f-18760aed9d99',
  wOrganicRelationships: '9a7dc984-ca9a-424a-b709-225ad2453e53',
  wDaily: 'c76e04ab-4bb0-4c93-b5bc-5f3c99a6cd87',
  wFavor: 'c751cbfb-c88c-460b-93f9-6e74c2b4c4a8',
  wIntimate: 'ae2e16f2-2705-4dc5-829d-e40c2eb18775',
  wAttraction: '19a443d0-4fae-42dd-a324-1b5d050b2f17',
  wSlow: 'ead4571d-dd55-4a41-9245-9c4de08652bd',
  wNp: '03be0c42-f8c2-4fcb-9631-0b20165e8ff3',
  wOneSided: 'a4cd0a89-c4d5-4b77-9881-d2c9eda84fa9',
  wLoveHate: '4c85e6dd-fa4a-4796-8aeb-86a2a0cd32cc',
  wForcePain: 'bd2f6ba5-5b8f-47e2-94bd-01cd5495498c',
  nsfwMischief: '8843ff3d-f495-444c-98ef-f4d6e7bddc65',
  wFocusUser: 'e978d3cf-6752-42a5-b540-e425b3636ead',
  wJinjiang: '946d9fab-6419-4b75-846f-fdf9e0a55825',
  wOutfit: '57dfe7af-dde1-4f3a-9053-6f7abf769f30',
  wMaleVisual: 'a54f832b-e56c-4344-87bc-b407296b384d',
  wMaterial: '2a9247c6-40f2-4fa0-816a-d50b24c36ccd',
  wFood: '64efd23f-0bf9-41c4-8611-38ba89334b77',
  wAntiHomo: '333c2555-87fb-460a-b82c-60bbc5f49fdb',
  wThunder: '467f46ec-eb30-4110-82a3-0bbe1aec616c',
  wBanList: 'd2d7fa5e-e785-41f7-8a4c-5718f95e313a',
  wElbow: '7a1a6c31-de3c-4777-9de0-0ab22b7515ed',
  wAntiStereo: '809f893c-ad7c-470a-888c-e73538968051',
  wEdge: '16fa5ccf-e0d4-42b3-a8f9-abdeb024e401',
  wXp: '34e16503-74de-4e9d-ba39-771d366a24e1',
  wLightG: 'ac5bd138-b772-49f0-9f64-f26327f73477',

  // NSFW
  nsfwBg: 'e1ffad38-d6ab-4f07-bd56-2e09913d3b3a',
  nsfwBl: 'f069c95c-456d-4527-a2b3-60845037ea69',
  nsfwGl: '94cf07e8-de3c-4cff-ba47-e34f47d2f83c',
  nsfwGb: '68376f20-324a-488f-9afc-a9e40b84c6e0',
  nsfwCarnal: 'b54bd33f-744a-4ce2-a2c2-69b3c15fb5b1',
  nsfwMoanGuide: '788debca-8c35-40f0-be1b-70a8d2ab5548',
  moanHeart: '3f9e67d3-69c0-4eaa-9fc8-c09354c49492',
  nsfwDirtyTalk: '1329e5fa-4863-4560-ad52-22e60c6a6f06',

  // 人称 / 感知
  personThird: 'mqow0p962qxpz4l1q5z',
  personSecond: 'movhvc067cwf044qmqu',
  personFirst: 'movhve7lhj9wg94717',
  dynamic: 'dd858f80-df77-405b-a436-ed9afea8eea9',
  prefC: 'fdf0f3c6-bd5d-461b-a542-c18f964124c5',
  prefU: 'mqon4h347go421oec17',

  // 心理 / 输入
  allowPsych: 'mqq1xn4bmvguwer8hmq',
  cMonologue: '8aff2ddd-cd89-4f35-9729-90bd959bbc42',
  uAllow: '958510da-9096-4c3c-bb01-af72f447666b',
  uForbid: 'mqop7qctd9m0w6c7r9',
  transcriptHalf: 'movhvfie4c0gofaxqle',
  transcriptNone: 'movhvgrgvayggeja4c',
  transcriptFull: 'mp29w4x9dibm0zh07he',
  interruptAll: 'movhvje58xi4hndu938',
  interruptNoUser: 'movhvi6tfeqm6x0l9ib',
  landing: 'b7c24975-d241-474c-8f0c-55d1677781cf',

  // 输出
  critique: 'mp150ie2myxpbnujg2o',
  scene: 'aca1b545-adae-4638-a638-f6f481583e34',
  seven: 'dccc257b-8905-42da-9eb7-40e03f15b90f',
  nsfwSnapshot: '9c36b49e-b1e1-4a52-a6e4-54517fccbf68',
  danmaku: '8962d2a3-c114-4cb2-aac6-63c63860d3d3',
  notes: 'c2693193-8e71-43a1-b546-e9cd25964b63',
  worldEvents: 'fc134310-8d48-4dc3-87f3-c080cad94488',
  summary: 'e2ff38b1-b129-42ae-a74a-8d04193db8e8',
  mutter: '81e0817f-5d09-44c2-a31d-4a0fb946dafe',
  choiceEight: '4950f170-255f-4c15-b73b-6c67f8b7ef5f',
  choiceUser: '29b3a08d-6e33-4adf-b09c-78866e5828b5',
  choiceFive: '8838704d-782e-404b-bf95-4571464dfc02',
  choiceMaster: '27144175-1cd3-4b1e-b75c-4e99387d9602',
  length: 'e54f6cda-5eee-421c-921f-1bb405f9e968',

  // 剧场
  theaterHtml: 'dbca644a-adc3-435f-9e0b-d8d96d40ac34',
  theaterRandom: 'f7acad30-2e25-49b8-a9ad-3bcf82b37787',
  theaterParent: '084e66e8-6eed-42bb-9035-5ce82f74987e',
  theaterChild01: 'd3a2a92a-4b1b-4c01-89c3-9f244669ca31',
  theaterChild02: '04649a8c-ca1c-4f32-8c39-746174394581',
  theaterChild03: '8190ab5c-e9f0-45f2-8b2d-4768a472c9bf',
  theaterChild04: '8d0c2cd9-7597-411c-81a0-372b101108ed',
  theaterChild05: 'f173cfcb-c5aa-4684-9d95-359d32a8e6ab',
  theaterChild06: '7a8c1934-3140-40e8-9979-9cb5dd7cca30',
  theaterChild07: 'f8b808a5-757d-4a50-924b-5307a66beb7a',
  theaterChild08: '3687a21e-fb63-461e-91c2-3906d695348e',
  theaterChild09: '64a6b3e2-5b9a-4fc2-b4f3-c505872781b6',
  theaterChild10: '499dc3c2-d420-48d3-97ec-a9361d8ec105',
  theaterChild11: '541bd289-a3a3-44de-b40c-8806335f98eb',
  theaterChild12: '11355eab-7c33-43d0-903d-0bc3389d0df3',
  theaterChild13: '76df8eea-7d18-433b-8408-61b1636ba45b',
  theaterChild14: '3a461dcb-5b77-4118-8114-8ee738037b8f',
  theaterChild15: 'aae1b67b-0f83-4737-8cad-2f54462e4fcd',
  theaterChild16: '8445d1a2-d35a-4aa6-b19a-e988be99df12',
  theaterChild17: 'f216f81e-a545-40ce-a538-ad1fc2ca41ba',
  theaterChild18: 'c694c6e7-1c92-4079-a2a5-2aef1d83ec1a',
  theaterChild19: '82cb7726-478a-4b6f-8a4f-1fd4fa32326d',
  theaterChild20: 'f2f6f5a3-482e-4e81-97c4-9dca1574027a',
  theaterChild21: 'd7a98fdd-5839-4ed7-8bf2-5a9e54b0021c',
  theaterChild22: '7e8b4539-ce37-4975-80d0-4213d1e1151b',

  // 剧情
  protagonistUser: 'b1e03438-a101-458a-8f94-d46add84f1b3',
  protagonistNot: '5c0648ce-f312-4620-aada-70ffa5fad8ec',
  mainline: 'b06d58db-58ae-4890-9650-580b6c50dd16',
  romance: 'e32526f1-bba4-4659-be3b-5f779ecd48cd',
  antiRush: '78266415-dcf1-46f2-83ad-87a47ae2fc42',
  plotIntimacyInterleave: '3794a08d-e1b6-4f37-84c2-a0ec8e58d20c',
  plotIntimacySeparate: '7062f16f-1826-42ec-b8c1-b67e373875b9',
  noEndingQuestion: '5d8454a1-7de2-43a4-8e6d-4c5d1f0bfe8d',
  hook: 'fba2809b-bb52-4e54-a19e-d0823a5b461d',
  paceSlow: 'ms93qz6j6z6omssjz78',
  paceMedium: 'ms7sri5ioeomgl2p54p',
  paceNatural: 'f2853ead-3103-42f3-b895-a1b1cd8c4bb5',
  boostDecel: 'c588c812-8cec-4c54-b773-722407cbf92e',
  boostAccel: 'c586c2e0-3af1-4afa-a896-c313c9fbe1d2',

  // 思考 / 模型
  thinkShort: '956e11af-07de-4789-af43-d230baa4b306',
  thinkLong: '2ffbe992-98b9-4056-b0b5-313fc9a50b62',
  niah: '25801e75-9d5e-4a51-be80-9773220dd8ee',
  break1: '9fc28074-2e0d-4d70-bb52-26f0ffdba5e6',
  break2: '6e986f51-6568-4595-bf92-3a8064aa3cb9',
  chainDs: '85698c23-7a1b-4ef2-b2d4-1dbe5aad9fab',
  chainKimi: 'mscxwkta7e2ycqrq07x',
  chainGmn: 'mqpxwfsgtpqjyb7lthh',
  chainGmnBig: '70fe59ba-a53c-44fb-94d0-cac9cfcde54d',
  dsTail1: 'mskolkngax5zzw2v1gs',
  dsTail2: 'mshivz1toreo156c28',
  kimiTail: 'mscydepkyosisewgyc',
  gmnTail1: 'mour003wapke1xacky6',
  gmnTail2: 'c5729e6b-e731-4ebc-aec0-9087e6aa4d11',

  // 元指令
  summon: '40227224-c89a-437b-b3a4-9e604c2d82e0',
  metaSummary: 'mp1l4lfkdqhrw0riuzn',
  metaSummaryTail: 'enhanceDefinitions',
  metaOutline: '557fd911-92b9-4cf9-a079-f8321e565aec',
  metaOutlineTail: '33af946d-f992-4227-8411-e56d61e118ca',
});

const THEATER_CHILD_IDS = [
  ID.theaterChild01, ID.theaterChild02, ID.theaterChild03, ID.theaterChild04,
  ID.theaterChild05, ID.theaterChild06, ID.theaterChild07, ID.theaterChild08,
  ID.theaterChild09, ID.theaterChild10, ID.theaterChild11, ID.theaterChild12,
  ID.theaterChild13, ID.theaterChild14, ID.theaterChild15, ID.theaterChild16,
  ID.theaterChild17, ID.theaterChild18, ID.theaterChild19, ID.theaterChild20,
  ID.theaterChild21, ID.theaterChild22,
];

const D = (id, label, extra) => Object.freeze({ kind: 'toggle', id, label, ...(extra || {}) });

export const PLOT_INTIMACY_RADIO_KEY = 'plot.intimacy';

const RADIO = (key, label, options, extra) => Object.freeze({
  kind: 'radio',
  key,
  label,
  options: Object.freeze(options.map(o => Object.freeze({
    value: o[0],
    label: o[1],
    ids: Object.freeze(o[2] || []),
    ...(o[3] ? { sub: o[3] } : {}),
  }))),
  allIds: Object.freeze(options.flatMap(o => o[2] || [])),
  ...(extra || {}),
});

const COMBO = (key, label, options, allIds, extra) => Object.freeze({
  kind: 'combo',
  key,
  label,
  options: Object.freeze(options.map(o => Object.freeze({
    value: o[0],
    label: o[1],
    ids: Object.freeze(o[2] || []),
    ...(o[3] ? { sub: o[3] } : {}),
  }))),
  allIds: Object.freeze(allIds),
  ...(extra || {}),
});

/* 写作要求：rule 容器（35af3840… → 3e07786c…）里未被其它分组覆盖的普通
   条目 + 原先的四项固定写作项；静态顺序按当前 V1028 真实 order（100001），
   运行期 sectionsForOrder 再按真实 order 过滤、排序。闲适/XP/轻G/反刻板已归 NSFW。
   作者 2026-11-13 要求：内置「自适应文风(旧)」不再显示（不删 prompt、兼容保留），
   因此这里不收录；用户自建的 prompt 副本仍可保留。名字逐字取自当前预设。 */
export const WRITING_PROMPTS = Object.freeze([
  [ID.loveUser, '💘人人都爱U(选开)'],
  [ID.antiSunshine, '🖤抗阳光叙事(基有基味)'],
  [ID.wStyleAuto, '✍自适应文风(灵感TAG·荐✨)'],
  [ID.wStyleSeam, '✍文风缝这'],
  [ID.bilingual, '🗣️双语对白'],
  [ID.localize, '🌍语境本土化'],
  [ID.wCinematic, '🎬电影感'],
  [ID.wSoft, '🌷柔和笔触'],
  [ID.wNoCopySet, '🪄不抄写设定'],
  [ID.wEnsemble, '👥鼓励群像'],
  [ID.wParallel, '↪️平行镜头'],
  [ID.wShowTell, '🔑展示告知'],
  [ID.wEmotion, '💥情绪直球'],
  [ID.wMouth, '🎭嘴上有戏'],
  [ID.wOrganicRelationships, '🌿无规矩不烧心'],
  [ID.wDaily, '🫧日常色气'],
  [ID.wFavor, '💫在意偏爱'],
  [ID.wIntimate, '🧸亲昵暧昧'],
  [ID.wAttraction, '🫀爱慕吸引'],
  [ID.wSlow, '🐢情感慢热'],
  [ID.wNp, '💘NP自由'],
  [ID.wOneSided, '🏹单向粗箭头'],
  [ID.wLoveHate, '❤️‍🩹爱恨嗔痴'],
  [ID.wForcePain, '🩸强制与痛感'],
  [ID.acid, '🫂酸涩矫正/祛魅char'],
  [ID.wFocusUser, '❤️凝user(或自改)'],
  [ID.wJinjiang, '💢晋江风味包(慎开)'],
  [ID.wOutfit, '👗外貌穿搭'],
  [ID.wMaleVisual, '💪男色视觉'],
  [ID.wMaterial, '🏡物质生活'],
  [ID.wFood, '🍽️食色生香'],
  [ID.wAntiHomo, '🤫防同性恋常态化'],
  [ID.platonic, '🕊️柏拉图(限制插入)'],
  [ID.wThunder, '🌩️小火苗的雷点'],
  [ID.wBanList, '🚫禁令清单'],
  [ID.wElbow, '📝肘击条目填这'],
].map(item => Object.freeze({ id: item[0], label: item[1] })));

/* 从写作要求移入 NSFW 的四项；静态顺序同样按真实 order：
   反刻板 47 → 闲适 48 → XP 49 → 轻G 54（用户枚举顺序不是排序依据）。
   运行期 sectionsForOrder 仍按当前预设真实 order 排，静态顺序只作缺 order 的兜底。 */
export const NSFW_WRITING_PROMPTS = Object.freeze([
  [ID.nsfwMischief, '🤤恶趣味来袭！'],
  [ID.wAntiStereo, '🔓反刻板原则'],
  [ID.wEdge, '🤏闲适边缘互动'],
  [ID.wXp, '🔥小火苗的XP'],
  [ID.wLightG, '🔞轻G向(可选)'],
].map(item => Object.freeze({ id: item[0], label: item[1] })));

const PARAGRAPH_PROMPTS = Object.freeze([
  [ID.paragraphAlt, '长短段落交替'],
  [ID.paragraphLong, '长段落为主'],
]);

const NARRATION_PROMPTS = Object.freeze([
  [ID.wFresh, '🍃鲜活叙述'],
  [ID.wBitter, '🥀酸涩叙述'],
]);

const WRITING_CONTROLS = Object.freeze([
  /* 段落风格：原两条独立 prompt 合成真实单选组；两条都可关（atMostOne），
     点一个会把另一个改成关，不在渲染时强开、不偷偷改真实值。 */
  RADIO('writing.paragraph', '段落风格', [
    ['alt', '长短段落交替', [ID.paragraphAlt]],
    ['long', '长段落为主', [ID.paragraphLong]],
  ], { atMostOne: true, allowNone: true }),
  /* 叙述风格：鲜活在上、酸涩在下；同样两条都可关。组位置由 sectionsForOrder
     按鲜活条目的真实 order 落在写作序列里，不固定贴段落组。 */
  RADIO('writing.narration', '叙述风格', [
    ['fresh', '🍃鲜活叙述', [ID.wFresh]],
    ['bitter', '🥀酸涩叙述', [ID.wBitter]],
  ], { atMostOne: true, allowNone: true }),
  ...WRITING_PROMPTS.map(item => Object.freeze({
    kind: 'toggle',
    id: item.id,
    label: item.label,
  })),
]);

const SECTION_DEFS = [
  {
    id: 'common',
    label: '常用',
    controls: Object.freeze([
      { kind: 'shortcuts' },
    ]),
  },
  {
    id: 'writing',
    label: '写作要求',
    controls: WRITING_CONTROLS,
  },
  {
    id: 'nsfw',
    label: 'NSFW',
    controls: Object.freeze([
      RADIO('nsfw.orientation', 'NSFW 指南', [
        ['bg', 'BG', [ID.nsfwBg]],
        ['bl', 'BL', [ID.nsfwBl]],
        ['gl', 'GL', [ID.nsfwGl]],
        ['gb', 'GB', [ID.nsfwGb]],
      ], { exactlyOne: false, atMostOne: true, allowNone: true }),
      D(ID.nsfwCarnal, '多写肉体'),
      D(ID.nsfwMoanGuide, '叫床指导'),
      D(ID.moanHeart, '呻吟爱心'),
      D(ID.nsfwDirtyTalk, '骚话指导'),
      ...NSFW_WRITING_PROMPTS.map(item => Object.freeze({
        kind: 'toggle',
        id: item.id,
        label: item.label,
      })),
    ]),
  },
  {
    id: 'pov',
    label: '视角',
    controls: Object.freeze([
      RADIO('pov.person', '叙事人称', [
        ['third', '第三人称', [ID.personThird]],
        ['second', '第二人称', [ID.personSecond]],
        ['first', '第一人称', [ID.personFirst]],
      ], { exactlyOne: false, atMostOne: true, allowNone: true }),
      D(ID.dynamic, '动态感知主体'),
      RADIO('pov.preference', '感知偏好', [
        ['c', '偏 C', [ID.prefC]],
        ['u', '偏 U', [ID.prefU]],
        ['none', '不限', []],
      ], { atMostOne: true, allowNone: true }),
    ]),
  },
  {
    id: 'psych_input',
    label: '心理与输入',
    controls: Object.freeze([
      D(ID.allowPsych, '允许心理'),
      D(ID.cMonologue, 'C 内心独白'),
      RADIO('psych.u_monologue', 'U 内心独白', [
        ['allow', '允许', [ID.uAllow]],
        ['forbid', '禁止', [ID.uForbid]],
        ['none', '不开', []],
      ], { atMostOne: true, allowNone: true }),
      RADIO('input.transcript', '转述方式', [
        ['half', '半转述', [ID.transcriptHalf]],
        ['none_direct', '不转述', [ID.transcriptNone]],
        ['full', '全转述', [ID.transcriptFull]],
        ['none', '不开', []],
      ], { atMostOne: true, allowNone: true }),
      RADIO('input.interrupt', '抢话方式', [
        ['all', '抢话', [ID.interruptAll]],
        ['no_user', '不抢话', [ID.interruptNoUser]],
        ['none', '不开', []],
      ], { atMostOne: true, allowNone: true }),
      D(ID.landing, '落点：等待回应'),
    ]),
  },
  {
    id: 'output',
    label: '输出模块',
    controls: Object.freeze([
      D(ID.critique, '毒舌自检'),
      D(ID.scene, '开幕场记'),
      D(ID.seven, '中插吐槽'),
      D(ID.nsfwSnapshot, 'NSFW 状态快照'),
      D(ID.danmaku, '弹幕评论'),
      D(ID.notes, '备忘录', { masterId: ID.choiceMaster }),
      D(ID.worldEvents, '世界支线'),
      D(ID.summary, '剧情摘要'),
      RADIO('output.choice_mode', '选项模式', [
        ['eight', '8 选项', [ID.choiceEight]],
        ['user_response', 'user 回应', [ID.choiceUser]],
        ['five', '5 选项', [ID.choiceFive]],
        ['none', '不开', []],
      ], { atMostOne: true, allowNone: true, masterId: ID.choiceMaster }),
    ]),
  },
  {
    id: 'length',
    label: '字数',
    controls: Object.freeze([
      { kind: 'word', id: ID.length, label: '正文字数' },
    ]),
  },
  {
    id: 'theater',
    label: '小剧场',
    controls: Object.freeze([
      D(ID.theaterHtml, 'HTML剧场'),
      D(ID.theaterRandom, '随机小剧场'),
      D(ID.theaterParent, '🍿固定剧场'),
      {
        kind: 'multi',
        key: 'theater2.children',
        parentId: ID.theaterParent,
        label: '固定剧场 2 主题（22 项）',
        ids: Object.freeze(THEATER_CHILD_IDS.slice()),
        labels: Object.freeze([
          '结束花絮', '拍摄彩蛋', '删减片段', '导演音轨', '临时换角', '人设互换',
          '恋综模式', '走错片场', '杀青访谈', '角色日记', 'IF 线', '如果本集重来',
          '心声外放', '静止一帧', '无厘头/纯糖', '兽化日常', '萌宝降临', '平行宇宙',
          '神展开日常', '物品会说话', '角色做梦', '相性 100 问',
        ]),
      },
    ]),
  },
  {
    id: 'plot',
    label: '剧情',
    controls: Object.freeze([
      RADIO('plot.protagonist', 'User 位置', [
        ['user_main', 'User 是主角', [ID.protagonistUser]],
        ['not_main', 'User 不是主角', [ID.protagonistNot]],
      ], { exactlyOne: false, atMostOne: true, allowNone: true }),
      D(ID.mainline, '主线开关'),
      D(ID.romance, '专注感情线'),
      D(ID.antiRush, '防秒车'),
      RADIO(PLOT_INTIMACY_RADIO_KEY, '主线与色色', [
        ['interleave', '交织', [ID.plotIntimacyInterleave]],
        ['separate', '隔离', [ID.plotIntimacySeparate]],
      ], { atMostOne: true, allowNone: true }),
      D(ID.noEndingQuestion, '结尾不询问'),
      D(ID.hook, '结尾钩子'),
      RADIO('plot.pace_base', '剧情基本档', [
        ['slow', '慢速 · 极致', [ID.paceSlow]],
        ['medium', '缓速 · 推进', [ID.paceMedium]],
        ['natural', '自然 · 推进', [ID.paceNatural]],
        ['none', '不开', []],
      ], { exactlyOne: false, atMostOne: true, allowNone: true }),
      RADIO('plot.pace_boost', '加减速叠加', [
        ['decel', '减速剧情', [ID.boostDecel]],
        ['accel', '加速剧情', [ID.boostAccel]],
        ['none', '不开', []],
      ], { atMostOne: true, allowNone: true }),
    ]),
  },
  {
    id: 'think_meta',
    label: '思考与功能',
    controls: Object.freeze([
      RADIO('think.length', '思考长度', [
        ['short', '短思考', [ID.thinkShort]],
        ['long', '长思考', [ID.thinkLong]],
        ['none', '不开（默认）', []],
      ], { exactlyOne: false, atMostOne: true, allowNone: true }),
      COMBO('think.model', '思维链', [
        ['ds1', 'Deepseek思维链1', [ID.chainDs, ID.dsTail1]],
        ['ds2', 'Deepseek思维链2', [ID.chainDs, ID.dsTail2]],
        ['kimi', 'KIMI思维链', [ID.chainKimi, ID.kimiTail]],
        ['gmn1', 'Gemini 3.1P', [ID.chainGmn, ID.gmnTail1]],
        ['gmn2', 'Gemini 4A/4C/3.8F', [ID.chainGmnBig, ID.gmnTail2]],
      ], [
        ID.chainDs, ID.chainKimi, ID.chainGmn, ID.chainGmnBig,
        ID.dsTail1, ID.dsTail2, ID.kimiTail, ID.gmnTail1, ID.gmnTail2,
      ], { optionLayout: Object.freeze([
        { type: 'option', value: 'ds1', width: 6 },
        { type: 'option', value: 'ds2', width: 6 },
        { type: 'option', value: 'kimi', width: 6 },
        { type: 'spacer', uid: 'space:thinking-kimi', width: 6 },
        { type: 'option', value: 'gmn1', width: 6 },
        { type: 'option', value: 'gmn2', width: 6 },
      ]) }),
      D(ID.break1, '破限 Part 1'),
      /* 2026-11-15：默认展示名加「(1不行再关)」提示；只改展示，真实 prompt.name/body
         一字不动；用户在布局/钉选里自定义的标题仍优先于这个默认名。 */
      D(ID.break2, '破限 Part 2(1不行再关)'),
      D(ID.niah, '插小说防道歉'),
      /* 首页/完整预设页的“随机头部”：只控工具箱 randHeadEnabled，不冒充 preset id。
         _ref/_uid 让 preset-layout 的默认布局/保存布局能按内置控件稳定物化。 */
      {
        kind: 'toolboxFlag',
        flag: TOOLBOX_FLAG_RAND_HEAD,
        key: 'toolbox.' + TOOLBOX_FLAG_RAND_HEAD,
        label: '🎲随机头部',
        _ref: Object.freeze({ type: 'builtin', key: 'toolbox:' + TOOLBOX_FLAG_RAND_HEAD }),
        _uid: 'builtin:toolbox:' + TOOLBOX_FLAG_RAND_HEAD,
      },
      {
        kind: 'toolboxFlag', flag: TOOLBOX_FLAG_RESET_STYLE,
        key: 'toolbox.' + TOOLBOX_FLAG_RESET_STYLE, label: '🪄重置文风(不发正文)',
        _ref: Object.freeze({ type: 'builtin', key: 'toolbox:' + TOOLBOX_FLAG_RESET_STYLE }),
        _uid: 'builtin:toolbox:' + TOOLBOX_FLAG_RESET_STYLE,
      },
      {
        kind: 'toolboxFlag', flag: TOOLBOX_FLAG_RAND_NAME,
        key: 'toolbox.' + TOOLBOX_FLAG_RAND_NAME, label: '🎲随机AI身份',
        _ref: Object.freeze({ type: 'builtin', key: 'toolbox:' + TOOLBOX_FLAG_RAND_NAME }),
        _uid: 'builtin:toolbox:' + TOOLBOX_FLAG_RAND_NAME,
      },
      D(ID.mutter, '余小温碎碎念'),
      D(ID.summon, '召唤余小温本体', { action: true }),
      {
        kind: 'comboToggle',
        key: 'meta.summary',
        label: '大总结',
        members: Object.freeze([ID.metaSummary, ID.metaSummaryTail]),
      },
      {
        kind: 'comboToggle',
        key: 'meta.outline',
        label: '生成大纲',
        members: Object.freeze([ID.metaOutline, ID.metaOutlineTail]),
      },
    ]),
  },
];

/* 分组顺序：作者指定「思考与功能」在「剧情」之后收尾。 */
export const SECTION_ICONS = Object.freeze({
  think_meta: '🧠',
  common: '⭐',
  writing: '✍️',
  nsfw: '🔞',
  pov: '🎥',
  psych_input: '💭',
  output: '📦',
  length: '🔢',
  theater: '🎭',
  plot: '🗺️',
});

export const SECTION_ORDER = Object.freeze([
  'common', 'writing', 'nsfw', 'pov', 'psych_input', 'output', 'length', 'theater', 'plot', 'think_meta',
]);

export const SECTIONS = Object.freeze(SECTION_ORDER.map(id => {
  const def = SECTION_DEFS.find(section => section.id === id);
  if (!def) return null;
  return Object.freeze({
    ...def,
    icon: def.icon || SECTION_ICONS[id] || '',
    controls: Object.freeze(def.controls.map(control => Object.freeze({ ...control }))),
  });
}).filter(Boolean));

export const FIXED_SHORTCUT_IDS = Object.freeze([
  ID.bilingual, ID.localize, ID.acid, ID.platonic,
]);

/* 常用默认展示（可移除，不是固定）：默认四项；段落两项已合成 writing.paragraph
   单选组，不再作为两条独立 prompt 放进常用。 */
export const DEFAULT_COMMON_IDS = Object.freeze([
  ID.loveUser, ID.antiSunshine, ...FIXED_SHORTCUT_IDS,
]);

export const PARAGRAPH_RADIO_KEY = 'writing.paragraph';
export const PARAGRAPH_PROMPT_IDS = Object.freeze(PARAGRAPH_PROMPTS.map(item => item[0]));
export const NARRATION_RADIO_KEY = 'writing.narration';
export const NARRATION_PROMPT_IDS = Object.freeze(NARRATION_PROMPTS.map(item => item[0]));

/* 运行期布局：写作/NSFW 段只保留当前预设真实 order 里存在的条目，并按 order 排序。
   写作段段落单选组永远首位；NSFW 按真实 order（闲适→XP→指南→轻G→肉体…）。
   NSFW 的整组控件按组内当前可用条目的最小 order 排，缺组时排在最后。 */
export function sectionsForOrder(orderMap, orderRows) {
  const order = orderMap || Object.create(null);
  const has = id => Object.prototype.hasOwnProperty.call(order, id);
  // order 的值是 enabled；位置单独从宿主顺序表读取，不能按开关值排序。
  const positions = new Map();
  const ids = Array.isArray(orderRows) ? orderRows.map(row => row && row.identifier) : Object.keys(order);
  ids.forEach((id, index) => { if (has(id) && !positions.has(id)) positions.set(id, index); });
  const orderValue = id => positions.has(id) ? positions.get(id) : Number.POSITIVE_INFINITY;
  const controlOrder = control => {
    if (!control) return Number.POSITIVE_INFINITY;
    if (control.kind === 'radio' || control.kind === 'combo') {
      const ids = (control.allIds || []).filter(has);
      if (!ids.length) return Number.POSITIVE_INFINITY;
      return Math.min(...ids.map(orderValue));
    }
    if (control.id && has(control.id)) return orderValue(control.id);
    return Number.POSITIVE_INFINITY;
  };
  return SECTIONS.map(section => {
    if (section.id === 'plot') {
      const controls = section.controls.filter(control => {
        if (control.key === PLOT_INTIMACY_RADIO_KEY) return control.allIds.some(has);
        return control.id !== ID.noEndingQuestion || has(control.id);
      });
      return Object.freeze({ ...section, controls: Object.freeze(controls) });
    }
    if (section.id !== 'writing' && section.id !== 'nsfw') return section;
    const paragraph = section.controls.filter(control => control && control.kind === 'radio' && control.key === PARAGRAPH_RADIO_KEY);
    const toggles = section.controls.filter(control => !(control && control.kind === 'radio' && control.key === PARAGRAPH_RADIO_KEY))
      .filter(control => {
        if (!control) return false;
        if (control.kind === 'radio' || control.kind === 'combo') return true;
        return control.id ? has(control.id) : true;
      })
      .slice()
      .sort((a, b) => controlOrder(a) - controlOrder(b));
    /* 两个新增要求固定在‘其它要求’开头，仅调整显示，不动真实 order。 */
    const leadIds = [ID.loveUser, ID.antiSunshine];
    const lead = leadIds.map(id => toggles.find(c => c.id === id)).filter(Boolean);
    const rest = toggles.filter(c => !leadIds.includes(c.id));
    const narrationAt = rest.findIndex(c => c.key === NARRATION_RADIO_KEY);
    if (section.id === 'writing') rest.splice(narrationAt >= 0 ? narrationAt + 1 : 0, 0, ...lead);
    const controls = section.id === 'writing' ? [...paragraph, ...rest] : toggles;
    return Object.freeze({ ...section, controls: Object.freeze(controls) });
  });
}

export const THEATER_CHILDREN = Object.freeze(THEATER_CHILD_IDS.slice());

/* 快捷选择池：所有单条 toggle / action（组合、单选组不放进快捷）。 */
export const SHORTCUT_POOL = Object.freeze(SECTIONS.flatMap(section => section.controls)
  .filter(control => control && (control.kind === 'toggle' || control.kind === 'action'))
  .map(control => Object.freeze({
    id: control.id,
    label: control.label,
    sub: control.sub || '',
  })));

// V1210 整份包内正文唯一的条目。只保存 SHA-256，排除相同正文。
export const OFFICIAL_BODY_IDS = Object.freeze({
  '1c14bc528553659b1d5a28395be352e77930c6cbdea2e03a5b8e56d74d4a4516': ID.break1,
  '41e00706f2aac674ddb64fd7f801bbbf51e511ee1e6c9ada6128e9383657e7e8': ID.loveUser,
  'abf746f09ace7223c0b686317e057570d04675c9b960311189e80cf9cf99a8c3': ID.antiSunshine,
  '7b4fe55691dd4f722d7a3d0e54b85c0859bbd7d3af8baf8ccf3df16a403a95fc': ID.wStyleAuto,
  '3de9c045f29492f52a4aef7cfa08d58ade8bd454c067bc97f8d81874e574902d': ID.wStyleSeam,
  'e346dbd4cac5d0fc5a4e2dfff960660afcf48ef982e8d3e44a10803601b2c8de': ID.wFresh,
  'e123454f5f4acabd959db62308a73319ab8247ceddd518d17c8bc6fa45e6c7c1': ID.wBitter,
  '0c26c9393216209973dccbd47cc6a61c56da85753da606b93b19b6c12535bfb2': ID.paragraphAlt,
  '4f84ddfa296c22281a60fdd7339c5d4f41401e68cc38365785bb428e86b5a43c': ID.paragraphLong,
  '159168eddbf3f2ef5ee8e0a99b9d4b84385a9b4377b1fb9c670ba2c365edf80c': ID.bilingual,
  '6b65b7a6ccd92295ee28d1e5917c2dc17a537c982546ab6a0d11aabe0c3adbff': ID.localize,
  '5982d4701633ba0f848878366aa76bae8fe513a5f921630df0f74016d48b1f54': ID.wCinematic,
  '3da8b1eff7b766d2227b19cc880df875b46a7e62fd44ab0636aa5cd11d2f2496': ID.wSoft,
  '7a8a42cbd7fc8f14e56f487de7ba31f46b33a385ca3d5536253af0504bb4d963': ID.wNoCopySet,
  '7a00919d836408c2647449f12e3a00c1250a5db0d0ad42c2bd7442c865262d4f': ID.wEnsemble,
  'dc6c5e880dbbb2501596daee85884ee5b409f3c113a6830eab6091ab52bd9531': ID.wParallel,
  'ae01fd7134ce4761c96d42e9909739a3a568714d7bd0bfa701ca972ee5427cb0': ID.wShowTell,
  '21c771104a717084850ed3f5ce3ead4afe5b25b0daf28f982892a93ccc9f0748': ID.wEmotion,
  '0f6c73509b3495ffc90959b3d69159fece4a0a5dc0862f38b0dbf17dd3467687': ID.wMouth,
  '3dc7451d55372e97051ceaaf64da25e3245e96ad325e48fd65faf27a85c74ccf': ID.wDaily,
  'bbcd754898d4fefc389d9bfa1f48a25d0c381951ab2d6f51a494bad1bfa043cb': ID.wFavor,
  '2f063d8caa0d189e5784777998a9e8ba344aef759561af735392f0101594ed1e': ID.wIntimate,
  '0f625ebfa4da4e97eab56c17d32c1eada230718fc907e6211f19c9b3a7b8d223': ID.wSlow,
  '48187c323cefbe882950a9d83a5b4aea0fa2c23efb0fa7fe06e88bffa8ac1004': ID.wNp,
  '8233b77db90c3f00df2b4647c2f2ace799c80f96ca89f3072c37db6fb64d9f5d': ID.acid,
  'acfe2f99da228de970b129dd180d1fa5b4265fec1036a0cb2139f2a8d5c80900': ID.wFocusUser,
  '396ec439319d8d132002679c495574c03c1ae8d1dd204b880feed0b4b381d0eb': ID.wJinjiang,
  '8888f6e6ed975b9fa8315161eae36cfa7d6214b286b328708678cf5a361c336e': ID.wOutfit,
  '342fa9ac8c6d5b64c8d6229c5421773ab116800da12a646170abc8bd23f0b2de': ID.wMaleVisual,
  'a2dd585167049b1b178b3d3e82e1ed40b0c95b28cae8165cf20d270151ce4b80': ID.wMaterial,
  'e9f324ef166cc69e2dccd7de6bc8f9e00aa1d8411dd213092ea7f62e6c2e0558': ID.wFood,
  '32c54cf30aa356fdbca27ace9686f05abd96343471e5f1bfbaaa81bca5cb2932': ID.wAntiHomo,
  '6b62b07ae00e1d34c450d961c9e81d0d29fac95e8dd3c8332a53006f32b1349f': ID.platonic,
  '9af49e9b9109df03393ffe92897c9b827f14df27ed49a0a432a40c0cf06c3532': ID.wThunder,
  '2a66d3a2ae2a8eaf06850521195e1c2a2a13e6fe901a23ca500304c230f2b064': ID.wBanList,
  'ae9b7417fbcec6b8d684be04100495face0468977e61b8456a75d7e79c8f8e41': ID.wElbow,
  '123115111fa1090eb644a96417d713136971dac3831bfe8dc786b68d87a2ffd2': ID.wAntiStereo,
  '1df73708d6f7d7eb0cb39eb68a3c8d2b9db3e3656c681225af6bd3e69babb866': ID.wEdge,
  '5be8d9861e8b78e4ee113dfd3cf8c3e4406a864a95c5c2cd5d4dad9f766788ee': ID.wXp,
  'a52ff297bb9112bf007d81b0c8198c60f29b9befc97e51e196a5dd79b9951def': ID.nsfwBg,
  '7a6687931f31b2399b0ff7ee38f3a951f4067800bf7e02a913b69998baca82a5': ID.nsfwBl,
  '87b21e254851e5cb375c3e541dd41c601e004781469b56982443a5ed9fb94e15': ID.nsfwGl,
  '4b6b26cb1c13822e96a3db55700a7e717a267de29af4d7569aed7748962d4280': ID.nsfwGb,
  '394af3d5cadfd63d24f9ece3c80ffcad24cbde90a50c056bb821f82c951973af': ID.wLightG,
  '4c930660327e680fd40c56c0dfb5fc74a9cbd2f7f82f4c64713272baed43a317': ID.nsfwCarnal,
  'ff639796e2551352f8164fe82a6248b06e82992885d4d0b99e2a6bf0ad37723a': ID.nsfwMoanGuide,
  'd0ce27385680809890f542ce062f3cf6ab9ef3710daf795223669e70e5d934b0': ID.moanHeart,
  'beda90a86ab901c0bd9a677935859583f6c3f7451828cfdc100ecc135c91cfc2': ID.nsfwDirtyTalk,
  '0f36f5315b76262045dea7b236c3ca6b4fce8e4fe68af7638d23d793e794c3c0': ID.personThird,
  '117d345347e70c4d1732d97690fd1c5aeb30141ad8b0e58c15058944f6e56037': ID.personSecond,
  'de05c2c0a29bdd24ee496668d6efd7d0e9b5e10efa0302f1823e6ca89baa2e86': ID.personFirst,
  '1f445258d04bc68fce45c493bf5589789b48d5d4040d0bae208d895b5283c352': ID.dynamic,
  'd187c015ed6e89f7c4065dba209e5b15039b33ba5cffe4d6c772ee7b3a1f1909': ID.prefC,
  'c2a7d332faa334c0239956e09e36eec106bc463794e98f2df9f45c0519d5e204': ID.prefU,
  '7c1dc114b1cbb404c978647893abdfd5fb89b502575a9f274bbd172faa734fce': ID.allowPsych,
  'd5de889a6b3eaef55122b816ee52e4387b37ecffe4252b7b4ba8297ee5af08e1': ID.cMonologue,
  'acff8e01a92b2d3829e35f095e2db1df275987671d761036e7b473bcf0253713': ID.uAllow,
  'c4d849de6ae862486a646c3f8674ed04699676ff283b093bcc87bd07b6086483': ID.uForbid,
  'c7acbb133b1c828ad4a4b43b605428d83f5d30b38c6cbb2041972f1480b64f3d': ID.transcriptHalf,
  '012873bc4a849815e79a3656fc75c6ce35526d90a147083f34b2ef4339634a0d': ID.transcriptNone,
  '656e32a0caa92945e9b1028f47be10c3be5b2612c57ea88533576f7790e29221': ID.transcriptFull,
  '9f02e46a0931010984dec001a9ea5ae9846b12d9c21482127dd47b0dcb1bcfbe': ID.interruptAll,
  '1756a9d095f8e74e3fd5d77fd73bf347782f21e357bb000f3265d1918b4a3517': ID.interruptNoUser,
  '19e37b54721843a3df5a41a2175b298926c9fc819b822e6ce5443b8fd8c1cbec': ID.landing,
  '5a116cecac0d64c74f70b249b345cd77d7b2230b855c0cecfa5f98e790cd52ef': ID.length,
  '585f23002da331a71f742f16d379fe61ba087398f5ff79285f4d40ef85ee5526': ID.critique,
  'f6c109e8fb3de19d8b7e376ee11521ca178c23db1e49431bc872aa086b754ae3': ID.scene,
  '79a5c95ca1810be95c9cd5f6dd33714288e8f29a6c1de0f150f62508bba67c5e': ID.seven,
  'c6efee365f4ea8512e6df2c8ef52085c9e263d61f500c3b022d5a077893ebb35': ID.nsfwSnapshot,
  'ef097662036112f323dfac4ce4d82cd4ca04ddcc799d3d532a113609f9b8bc03': ID.danmaku,
  'ccb8f2778fb7b3e3de09e93c9e30dc0dcd7336f7ad29baf9a8641dc08ac3cc40': ID.choiceEight,
  '25962f42553ebc2a08206461ebd230704d99ebc5ccb2c872a37c5b872816b1bf': ID.choiceUser,
  '55efc13bb6ec528e59f961e8971db4eab96ae32910078b36cf2db68a54707f03': ID.choiceFive,
  'be41408a5b8f62291b05beb49d2f2a977c5a0e9e47edf3059c39cd16917ab1c6': ID.notes,
  '68eea3c600c6221c052f8d095801d548f5d357288ec4cd3f6b9ed52a4260be85': ID.choiceMaster,
  'd8c2d8654f69bb25f323c202cb28845992aec2524da8b1c749452883cf54846c': ID.worldEvents,
  '8582bf5005e9d1e0975b72ed3850d5944840be75af2a2e7f55072cd44e1974cd': ID.summary,
  '7fc427674df6327aa7ceeb50c012cbc641fbf71af0341559069b0783348ca8b2': ID.theaterHtml,
  'b085b55b0ff1904ac365171603bc3182dc6305e5bbbb49ee7c2d7592beefe514': ID.theaterRandom,
  'e92854c9ad3927f940155807a24acf7fc34ff4b53d11713ea0c73678e647f3e9': ID.theaterParent,
  '48003038ae787f3a5388c05ee9a0127bddec5a3211145184361f546798726e27': ID.theaterChild01,
  'd3a29f80ea8d4158e24dd470ae9b73c283d82702ee3cc01fa67d7c86c07ed150': ID.theaterChild02,
  '087ef9cb058e1766b98cb292b01f12ddc98328148790a504773ba7de0b9b3725': ID.theaterChild03,
  'f21fa5fd33d3a61271935f03d40fff875bd3492a18bd28f300bb467e44cd1306': ID.theaterChild04,
  '5aeb2c42dc916e03beb1068ca2ac24a2b29416bbfb8d444bf3fc7b850f3cb1ba': ID.theaterChild05,
  '0f09fb01aa45b199599d4bc78133ee75d8974e9aabb75a3104d589244a5fb516': ID.theaterChild06,
  'e42f4ebe30d19a7227033aa1d1a8dcb8013d6aff72a6190ccc994cc6438a2a8d': ID.theaterChild07,
  '54c4fab2215facc39c974e6f5452dae12a3c997c94c4f4d7be95580fcacc5159': ID.theaterChild08,
  '870daf1f26a4de341a82064bb73e3d6b1b6569f573cd836217f96a9428f861df': ID.theaterChild09,
  '26fbc7a128e1a7be764939df4bc049311118096fae50a8a84aa1c2e3f90df353': ID.theaterChild10,
  '2a5dc55e75a42b67bafcf98783932bb338bf136d3f851cd40926c995bdfd4926': ID.theaterChild11,
  '51c7f27ffaa03e19459071ee76857a5637ff9be108b56d95296b77a24c2d6db4': ID.theaterChild12,
  'e6a205cdcbc87b34460e6504780e4a56edcd4798e6d8fa7e051f53641e2d587a': ID.theaterChild13,
  'c0241dd969db9d0793b05f89bf92c072523033ad5b168c959bcba8d38d6d3dd4': ID.theaterChild14,
  '17df7986ec6f5cd1c8e6ef7a1c357b608d2b2d80190eefd2e57f6ef8549f7f0e': ID.theaterChild15,
  'c55a6e6c0722ea7dc657f66922376912d5ddbb18425d81afb57652c82558a281': ID.theaterChild16,
  '1cb71a78f88a541a21c84e951e92d0e91d0eea1f3a7990f7ea9e7552e870fcc7': ID.theaterChild17,
  '32e40b1bfd34093d14697bb4479bfd81e768520448ca350acf7d06e2c1ad564f': ID.theaterChild18,
  'ea23d86e48bf6c5c14e037f0ebdac3213e1e23ededa5d8b0aa6f173ddef11efa': ID.theaterChild19,
  '9a273f1b5cbaa784d563933795da0a8471da968f59b057262f6c1c1023a906ef': ID.theaterChild20,
  '63f277d8ce6dadaf0e9614368713c657b2f836aef5542a427744c853463f05ac': ID.theaterChild21,
  '20c340f1d70dd968ba74e0ec0ab622057baee762589cdf3525bc606acd0df55f': ID.theaterChild22,
  '33b2fa15f83aee5fbe9b35f5008ea6d2d6ce1e0eb74e8c97d55e7a3c5949693d': ID.mutter,
  '138d487e43bae53ffd978332071ecdf2eb69fd0a71968be837b4551522a987bc': ID.protagonistNot,
  '4c6742e0c162d3c64dfa6b82a20565055a99eeb1290886d9b518d87cb992ad63': ID.protagonistUser,
  'fbbb9a246dc8d6ea1d57f029d2cb3aa8df4a85fab8f12d0f71500219e00dcdba': ID.mainline,
  'aa5659d47fc82f96a2d8a0d0b5cac04ac0deb13ed96d477f4a362267175ad12d': ID.romance,
  '2c57bc85bb37409d48b4bbe38288d64c435455a5ea51e4e3690c42ff5aeebcff': ID.antiRush,
  '0b259e59884cd9a25fe817861b34b0faecf75934ebf1a8c4aca2a473b268ad02': ID.paceSlow,
  '5bb4285d800eb9bf2d0c68a5b0f5f1c4d0adf1aff61b6d7c1c6eea7ba09f4a24': ID.paceMedium,
  'd9f4f15a69d6e407c4b2fd6ac6228979899e87a72304ff8e91eb3e2ff169956e': ID.paceNatural,
  'd59f83acf8c1c0d7a0455d4db9457b018ec71649ee8d57cc7ef29c61af8a7f7f': ID.boostDecel,
  '8ed88f38c8e9059999a0abca3ef5b69d0f53d3ff0eb89e9b21848e29d2638864': ID.boostAccel,
  '3ffd15340b2ed320c7a99d2ea2d812cf7e51e48652415de81ba14a5bb8482e01': ID.hook,
  '821199cfb54343afac8b89d49def6e9d84bf76afdf5d7827f59f75bb6ceadfcb': ID.thinkShort,
  'fb90d5c2f0c1af79a4ac5a88520ce4a62f7a922562efd460d363b94c5969a0e2': ID.thinkLong,
  'a15843c7e4a19d29ee0250bcfe9f2f5445b5e5868659b91e2bc0eb05a1a7987e': ID.break2,
  'b92cb19b5fe24f005546140f305d6ba5f62a40682c1471783e5abe4efe19e46e': ID.niah,
  '59e4647c6e92ecb9f4e9630c014979564e66426d1e29f7e1bdb3ac025e89da84': ID.chainDs,
  '750c9c20882f0d298fa0f886aa4e56dfbc4234b1c7c6ebc69f2e30bbd2f5a43f': ID.dsTail1,
  'e5cf234eb3d85309f53a7020cc74309a8b665ba3745b6ef3dc4b41870b6cb141': ID.dsTail2,
  'd112d79b2e07499cd1fd9af21d2f808b4fdc79db0bbb86a1150fe22ee2c438e6': ID.chainKimi,
  'e172e171d3d79949c8f76dc07f8a380806195747a3c6cb62d7b30d5bd94d3671': ID.kimiTail,
  'bd3f1022fb56745251d777b9ccec6aed1784008230b5f3eb00fdb1fa516bcbb9': ID.chainGmn,
  '8ea34eeb89292f77d87e07fb938606cf9da99b0a8b5ac360c04d6903665f3551': ID.gmnTail1,
  '6baebe84eb8ab3aa617a7ef79b2754fdcbd2e5f26e5984d0d7115a0399d3822c': ID.gmnTail2,
  '7f6e8b79c491bc37031981d99430a1f8f802710a1d0bc318f5aece6e870b38b7': ID.summon,
  'f430faaac51d150d868e7a23090836e0c34921bd1f13cffa0091a39c20570e74': ID.metaSummary,
  'f6aa734309e853b9fc586ba7accc0791de52ac3bf6d5560aca02539ca1fdbbce': ID.metaSummaryTail,
  'b4807c421fba1d06cb1f31f14ea2b122bbba436326bdfbea977636da807fcc63': ID.metaOutline,
  '54e7dd8e0cb33b9295c7dea11c96d775691045785abdc1f4e1f694975a0ca817': ID.metaOutlineTail,
  'd766d2a7fc719309ceff7958e09a11044f3980bc13e5b8dc40d4871a03da5731': ID.chainGmnBig,
  'e305e46d1d157d1c48ceafef499b1a4533ae05669b58b05c63c57c48f5377249': ID.wAttraction,
  'ea299c6fdf1e2a8bd1053ab225c784a4807d48b51dbed8cd7c24dacca2ad1bfa': ID.nsfwMischief,
  'bb43bb9e1e5ae45edd0a417b4f46bfe27e328212daa84095eb1c5a129fe00e00': ID.wForcePain,
  '19d5a8931d1ed77d1e331e25c5f12b95ad2b432e84b4e52459f5b353cd0e5f31': ID.wOneSided,
  '60111c9a7daf7a6a79f3eb9be5f98a8c66b893bbff5e31a8c1657505d473bea4': ID.wLoveHate,
  'fc593a2d0cf4e2167cffcad89b77b624caa167ed2740453c6ebcccc8df3ade54': ID.plotIntimacyInterleave,
  'b34bcbc1c3e9011ef0a4e138ecab4c75f7c0687165f6e3a134b11ef7ba3177b8': ID.plotIntimacySeparate,
  '8c6cc9826edbcceaab0c88fb9cbb7e824fc89682ce4837893bb6ab86c8f0383b': ID.wOrganicRelationships,
  '9bd160558cc5aa672d33706b26d0f4f72dfb7312574e00b26eb15ff2fdf1fd81': ID.noEndingQuestion,
});

export const OFFICIAL_NAME_VARIANTS = Object.freeze({
  [ID.summon]: '🔥召唤余小温本体',
  [ID.break2]: '🔓破限 Part 2',
});

export const PROMPT_NAMES = Object.freeze({
  [ID.bilingual]: '🗣️双语对白',
  [ID.localize]: '🌍语境本土化',
  [ID.acid]: '🫂酸涩矫正/祛魅char',
  [ID.platonic]: '🕊️柏拉图(限制插入)',
  [ID.paragraphAlt]: '🧶长短段落交替',
  [ID.paragraphLong]: '🧶长段落为主',
  ...Object.fromEntries(WRITING_PROMPTS.map(item => [item.id, item.label])),
  ...Object.fromEntries(NSFW_WRITING_PROMPTS.map(item => [item.id, item.label])),
  /* 兼容保留：旧文风已不在写作默认列表、反刻板已归 NSFW，但 prompt 自定义副本、
     首页 pin 与旧布局缺项提示仍要用真名识别。 */
  [ID.wStyleAutoOld]: '✍自适应文风(旧)',
  [ID.wAntiStereo]: '🔓反刻板原则',
  ...Object.fromEntries(NARRATION_PROMPTS.map(item => [item[0], item[1]])),
  [ID.nsfwBg]: '🔞NSFW指南(BG版)',
  [ID.nsfwBl]: '🔞NSFW指南(BL版)',
  [ID.nsfwGl]: '🔞NSFW指南(GL版)',
  [ID.nsfwGb]: '🔞NSFW指南(GB版)',
  [ID.nsfwCarnal]: '❤️‍🔥多写肉体',
  [ID.nsfwMoanGuide]: '🫦叫床指导',
  [ID.moanHeart]: '💗呻吟爱心',
  [ID.nsfwDirtyTalk]: '💋骚话指导',
  [ID.personThird]: '👁️‍🗨️第三人称(选1)',
  [ID.personSecond]: '👁️‍🗨️第二人称(选1）',
  [ID.personFirst]: '👁️‍🗨️第一人称(选1）',
  [ID.dynamic]: '🎥动态主体(默认)',
  [ID.prefC]: '🎥C感知主体(可选)',
  [ID.prefU]: '🎥U感知主体(可选)',
  [ID.allowPsych]: '💭允许心理',
  [ID.cMonologue]: '💭C内心独白(选开）',
  [ID.uAllow]: '💭U内心独白(选开）',
  [ID.uForbid]: '🚫U内心独白(选开）',
  [ID.transcriptHalf]: '🗣半转述（扩写并推进）',
  [ID.transcriptNone]: '🗣不转述（直接往后写）',
  [ID.transcriptFull]: '🗣全转述（完全扩写）',
  [ID.interruptAll]: '🗣抢话（扮演所有人）',
  [ID.interruptNoUser]: '🗣不抢话（不扮演user）',
  [ID.landing]: '⏸落点：等待user回应',
  [ID.critique]: '🦂毒舌自检',
  [ID.scene]: '🎬开幕场记',
  [ID.seven]: '😈中插吐槽',
  [ID.nsfwSnapshot]: '🍑NSFW状态快照',
  [ID.danmaku]: '🥰弹幕评论',
  [ID.notes]: '🟡├备忘录开关',
  [ID.worldEvents]: '📢世界支线(推荐!!)',
  [ID.summary]: '📌剧情摘要',
  [ID.mutter]: '📝余小温碎碎念',
  [ID.choiceEight]: '🟢选项开关(8个)',
  [ID.choiceUser]: '🟢选项开关(user回应)',
  [ID.choiceFive]: '🟢┌5选项开关',
  [ID.choiceMaster]: '🔴└总开关',
  [ID.length]: LENGTH_PROMPT_NAME,
  [ID.theaterHtml]: '💗余温剧场(html)',
  [ID.theaterRandom]: '🎁随机小剧场',
  [ID.theaterParent]: '-剧场2(固定)-【需开此头部】',
  [ID.protagonistUser]: '👑User是主角',
  [ID.protagonistNot]: '🧩User不是主角',
  [ID.mainline]: '🗺️主线开关',
  [ID.romance]: '💓专注感情线',
  [ID.antiRush]: '🐢防秒车开关',
  [ID.plotIntimacyInterleave]: '🔀主线/色色交织(择1)',
  [ID.plotIntimacySeparate]: '🔀主线/色色隔离(择1)',
  [ID.noEndingQuestion]: '❓结尾不询问',
  [ID.hook]: '🪝结尾剧情钩子',
  [ID.paceSlow]: '⏩慢速·极致> (K3可开)',
  [ID.paceMedium]: '⏩缓速·推进>>',
  [ID.paceNatural]: '⏩自然·推进>>>',
  [ID.boostDecel]: '⏪减速剧情(不够慢就叠加这个)',
  [ID.boostAccel]: '⏩加速剧情(不够快就叠加这个)',
  [ID.thinkShort]: '🧠短思考(择1自改)',
  [ID.thinkLong]: '🧠长思考(择1自改)',
  [ID.niah]: '🙇‍♂️插小说防道歉',
  [ID.break1]: '🔓破限 Part 1(道歉关)',
  /* 2026-11-15：Part 2 默认展示名加提示后缀（只影响展示/缺项提示，不改真实条目名）。 */
  [ID.break2]: '🔓破限 Part 2(1不行再关)',
  [ID.chainDs]: '🐋思维链·DS',
  [ID.chainKimi]: '🌙思维链1·KIMI',
  [ID.chainGmn]: '😺思维链·Gmn',
  [ID.chainGmnBig]: '😺思维链·Gmn(大思考)',
  [ID.dsTail1]: '🐋尾部1·DS(择1)',
  [ID.dsTail2]: '🐋尾部2·DS(择1)',
  [ID.kimiTail]: '🌙尾部·KIMI(必开)',
  [ID.gmnTail1]: '😺尾部1·Gmn3.1(择1)',
  [ID.gmnTail2]: '😺尾部2·Gmn4/3.8(择1)',
  [ID.summon]: '召唤余小温本体',
  [ID.metaSummary]: '📝大总结',
  [ID.metaSummaryTail]: '📝大总结尾部',
  [ID.metaOutline]: '📚生成大纲',
  [ID.metaOutlineTail]: '📚大纲尾部',
  [ID.theaterChild01]: '🪑结束花絮',
  [ID.theaterChild02]: '🎊拍摄彩蛋',
  [ID.theaterChild03]: '🎞️删减片段',
  [ID.theaterChild04]: '🎧导演音轨',
  [ID.theaterChild05]: '💞临时换角',
  [ID.theaterChild06]: '🃏人设互换',
  [ID.theaterChild07]: '📺恋综模式',
  [ID.theaterChild08]: '🚪走错片场',
  [ID.theaterChild09]: '🎤杀青访谈',
  [ID.theaterChild10]: '🔒角色日记',
  [ID.theaterChild11]: '🌀IF线',
  [ID.theaterChild12]: '🎮如果本集重来',
  [ID.theaterChild13]: '💭心声外放',
  [ID.theaterChild14]: '⏸️静止一帧 ',
  [ID.theaterChild15]: '🍭无厘头/纯糖段子',
  [ID.theaterChild16]: '🐾兽化日常',
  [ID.theaterChild17]: '🍼萌宝降临',
  [ID.theaterChild18]: '🌌平行宇宙大乱炖',
  [ID.theaterChild19]: '🎪神展开日常',
  [ID.theaterChild20]: '🧣物品会说话',
  [ID.theaterChild21]: '💤角色做梦',
  [ID.theaterChild22]: '💘相性100问',
});

/* 真实 V1028 里有、但旧 control-contract.json 没收录的四条取向条目。
   名字逐字取自 `D:\\ST酒馆\\data\\default-user\\OpenAI Settings\\余温V1028.json`（只读核对）。 */
export const V1028_EXTRA_PROMPTS = Object.freeze({
  [ID.nsfwCarnal]: '❤️‍🔥多写肉体',
  [ID.nsfwMoanGuide]: '🫦叫床指导',
  [ID.moanHeart]: '💗呻吟爱心',
  [ID.nsfwDirtyTalk]: '💋骚话指导',
});

const EMOJI_EDGE_RE = /^([\p{Extended_Pictographic}\uFE0F\u200D\u{1F3FB}-\u{1F3FF}\u{20E3}\s]+)/u;

export function emojiPrefix(value) {
  const raw = String(value == null ? '' : value).trim();
  if (!raw) return '';
  const match = raw.match(EMOJI_EDGE_RE);
  return match ? match[1].trim() : '';
}

export function withEmoji(icon, label) {
  const prefix = String(icon == null ? '' : icon).trim();
  const body = String(label == null ? '' : label).trim();
  if (!prefix || !body) return body;
  if (body.startsWith(prefix)) return body;
  return prefix + ' ' + body;
}

/* 所有本模块认识的条目（含隐藏总开关）——测试/统计用。 */
export const ALL_KNOWN_IDS = Object.freeze(Array.from(new Set(
  SECTIONS.flatMap(section => section.controls).flatMap(control => {
    if (!control) return [];
    if (control.kind === 'toggle' || control.kind === 'action') return [control.id];
    if (control.kind === 'radio' || control.kind === 'combo') return control.allIds.slice();
    if (control.kind === 'multi') return control.ids.slice();
    if (control.kind === 'comboToggle') return control.members.slice();
    if (control.kind === 'word') return [control.id];
    return [];
  }).concat([ID.choiceMaster, ...FIXED_SHORTCUT_IDS])
)));

export function isV1028Name(name) {
  return /V\s*1028/i.test(String(name == null ? '' : name));
}

/* --------------------------------------------------------------------------
   字数：与 contracts/length-edit.mjs 同一规则（两处同值，原子校验）。
   -------------------------------------------------------------------------- */
function allLengthMatches(content) {
  return [...String(content).matchAll(LENGTH_SENTENCE)];
}

export function readWordCount(content) {
  const matches = allLengthMatches(content);
  if (matches.length !== 2) {
    throw new Error(`字数要求：应有恰好两处，实际 ${matches.length} 处`);
  }
  const values = matches.map(m => Number(m[1]));
  if (values[0] !== values[1]) {
    throw new Error(`字数要求：两处数字不一致（${values[0]} / ${values[1]}）`);
  }
  return values[0];
}

export function validateWordCountEdit(beforeContent, afterContent, next) {
  const errors = [];
  let before = null;
  let after = null;
  try { before = readWordCount(beforeContent); } catch (e) { errors.push('改前：' + e.message); }
  try { after = readWordCount(afterContent); } catch (e) { errors.push('改后：' + e.message); }
  if (before !== null && after !== null && after !== next) {
    errors.push(`改后 ${after} 不等于目标 ${next}`);
  }
  const count = (s, re) => (String(s).match(re) || []).length;
  if (count(afterContent, /<length_rule>/g) !== 1) errors.push('<length_rule> 数量不为 1');
  if (count(afterContent, /<\/length_rule>/g) !== 1) errors.push('</length_rule> 数量不为 1');
  if (count(afterContent, /\{\{setvar::length_rule_cot::/g) !== 1) errors.push('length_rule_cot 数量不为 1');
  if (!String(afterContent).trimEnd().endsWith('}}')) errors.push('setvar 宏没有以 }} 收尾');
  const normalize = s => String(s).replace(LENGTH_SENTENCE, '- 字数要求:正文的字数控制在{N}字以上。');
  if (before !== null && after !== null && normalize(beforeContent) !== normalize(afterContent)) {
    errors.push('两处数字之外的正文被改动');
  }
  return { ok: errors.length === 0, errors, before, after };
}

export function applyWordCount(content, next) {
  if (!Number.isInteger(next) || next <= 0) {
    throw new Error('字数必须是正整数');
  }
  const before = readWordCount(content);
  const out = String(content).replace(
    LENGTH_SENTENCE,
    () => `- 字数要求:正文的字数控制在${next}字以上。`,
  );
  const check = validateWordCountEdit(content, out, next);
  if (!check.ok) throw new Error('字数校验失败：' + check.errors.join('；'));
  return { content: out, before, after: next, replacements: 2 };
}

/* 固定常用/紧凑页用的短标签；不改变条目真名。 */
export const SHORT_LABELS = Object.freeze({
  [ID.bilingual]: '双语对白',
  [ID.localize]: '语境本土化',
  [ID.acid]: '酸涩矫正',
  [ID.platonic]: '柏拉图',
  [ID.paragraphAlt]: '长短段落交替',
  [ID.paragraphLong]: '长段落为主',
  [ID.dynamic]: '动态主体',
  [ID.nsfwCarnal]: '多写肉体',
  [ID.nsfwMoanGuide]: '叫床指导',
  [ID.moanHeart]: '呻吟爱心',
  [ID.nsfwDirtyTalk]: '骚话指导',
  [ID.landing]: '等待回应',
  [ID.critique]: '毒舌自检',
  [ID.scene]: '开幕场记',
  [ID.seven]: '中插吐槽',
  [ID.nsfwSnapshot]: '状态快照',
  [ID.danmaku]: '弹幕评论',
  [ID.notes]: '备忘录',
  [ID.worldEvents]: '世界支线',
  [ID.summary]: '剧情摘要',
  [ID.mutter]: '碎碎念',
  [ID.theaterHtml]: '剧场 HTML',
  [ID.theaterRandom]: '随机小剧场',
  [ID.theaterParent]: '固定剧场 2',
  [ID.mainline]: '主线',
  [ID.romance]: '感情线',
  [ID.antiRush]: '防秒车',
  [ID.hook]: '剧情钩子',
  [ID.niah]: '防道歉',
  [ID.break1]: '破限 1',
  [ID.break2]: '破限 2',
  [ID.summon]: '召唤本体',
  [ID.metaSummary]: '大总结',
  [ID.metaOutline]: '生成大纲',
});

export function shortLabelFor(id) {
  const short = SHORT_LABELS[id];
  if (short) return short;
  const known = PROMPT_NAMES[id];
  if (!known) return String(id || '');
  return known.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').trim() || known;
}
