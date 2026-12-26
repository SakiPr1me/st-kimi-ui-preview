// Only the synchronous host regex executor may use these temporary matchers.
// Never modify a script, placement array, prototype, or cached RegExp.
const catalogue = new Map([
    ["c7a3111657b923b4476c73428f4dffa93ab9507960ffdd70bad79ceb07f2fa78","context"],
    ["1b400f4681d2a1d11bfbe4d85e574e086a1221843728a22e599dec849f410843","context"],
    ["a08017815c7abd8580a82501054efa2fa39f00861ab18ef91d56c63ee6edc6b5","context"],
    ["b3defa95213595aadbae2b74c1104daf9064f2f75f1d457b24fb77705ad9b8fc","context"],
    ["e4bfd440fc2b6345a8dbe7cc8b054afd6b2ff685552527891d6d6110ad501fa7","context"],
    ["8dfc388e38cf5a66292127f2eccf5f352fb1d51af8319dc274e64306ec438378","context"],
    ["284cd8db5f2f5fe5262f92ff8cc4e3d12e903d857245df0f51198005d07e065d","context"],
    ["13af65f6bb5ff46b648a7d735b346c24cca8f61e023d1ea57023523a5da0e596","context"],
    ["1836f7488a8f0913b60ca4196276e68e9b78960e4670f6018efaa57df60561b9","context"],
    ["8ef6f800635af42e32bd182df5e690598f2bad0dc2819cdf7775cc8432254d31","context"],
    ["cfb3c38ef3bf6de35c8ad6f389ed11a0112b1b6166602e1c7e9e3b883ea3d2db","context"],
    ["77f19a644d52edba71b2d748a84f1ef410cbd953c89f09a2310df0d035c5d1bb","context"],
    ["0ffd09a0ed1d6dc4679dacd81ffb485fab60a2aea78a2fc7b8d57260ca2b3c84","context"],
    ["cd6b797419488feb9d3660018ea73d572755b256461812ba88d2346442a3a101","context"],
    ["2fcc95289c0618869b883017eeb366747de6484152c864a578e067100203ca75","context"],
    ["684b7a947e40aaaf3b5551604864dc83af061b22ed5ce4eb289b6c38b0135826","context"],
    ["c3a5ee67fe5be70abd5871bd27789495954b08b2e5095ea74608f9cb2355ba42","context"],
    ["4a9314745b6dafbcd09757cab54fd4a5cdadc52ab6b83e2674c116780262aaa6","context"],
    ["c406afe4408f4cb88b74be89735fbfed8061931010bda3194f01c9b8ba4a68f1","context"],
    ["6a027ad48a6c86e6ea92720da8064b54051d06fed632b6cf9a0e2579179dacf6","context"],
    ["6f149f3b7639fb846f2ef27bf3f1cd1b08b2006065b04c48fec466e4765f8e48","guard"],
    ["b5b95e3a5a76f113373375657f6f3a3f6e2232c947dbfeda2cb6aa85e5b71b68","hide"],
    ["f57b25001cc2afb55b3016a995d026d5285d3819514389466da0cc585dce4be7","view"],
    ["03987dc946e81c0961168755a34cbc8221bf38823c5f813b8e6f36e0f87e12ae","view"],
    ["cc2985051d8bf8bdb2790010d2b4c85516af938686cef59bd1e114cfd10dd74b","view"],
    ["af61e9720dc5e12e0f0acfd6c3323550b7db0d7ee6e0b5c53a3c50f8ac6ee3ed","view"],
    ["21f7c7d5a942c1d9acda1c97f77948a3caf54f5ed053e6b42e30037d01d6f041","view"],
    ["d68bbc619ef761b6b5999c14876f0589cefc55a6c1e9799df5975f5e03d334f8","view"],
    ["08ff9793ab299ad935479d28fb5eb3b2cece1848e132d968fe7f71c081a5bfec","view"],
    ["e1f89dca3705369069d7de82fc9d37d6bde2cd29ed7391705795c356a7b26031","view"],
    ["1ca479da85fb9b081acbd4bb28f4fb19acd36d343cfeae49f1b5d383ed913ace","view"],
    ["11f119129df264c6fd35eb84f790434ca98069e29089a5797a135771c0abaf5c","view"],
    ["fd0eda1d08d0f0a449e86fa664af0f3c86128aaf1b02db01d19860b1d204b83f","view"],
    ["318e8aa09f147477b201fce1513d11814db4cecfcc6e73eb8fc4a64282337154","view"],
    ["d8a4f4716488a90b69d63b6b9c63e861bea6d24161ebcec9fd22670a67613235","view"],
    ["e0a2107c222b266057208adaedfeb65fc7dfb5b61c0dee2d1ad5bba6c8173f58","view"],
    ["d5f07290157f89f631c9a7cbdaedc7199525721026f04b1f4845a9bc76d46353","view"],
    ["528acc856132da33cf19f88ded63b2abec60b826b13adfa174148ceb8c734b95","view"],
    ["e67d683972b92ac0d4ec873c581e7cb8599263f05c9f9cce968f5fe98fcd3eca","view"],
    ["514fcc50892a70506f2482d385c5203b56cb102c86bd4584b26f1ac8ae82ebce","view"],
    ["7136397987d6e7203431ae2fed57c0435c3e027d25b23df3a0508bb2534fa3b3","view"],
    ["f5f33ac4f96ecd88343879d6e36627de8ad5435e3636f104b25adde33e965d3e","view"],
    ["b592662f8921d9f3e6c27a4fc09f1658bb70a35bda6a62fb90429dead55765c9","view"],
    ["f8796eb82f78ff66ed244bd4db85c85ffb2704382e9c971d4125a8a7f0257ad6","view"],
    ["d9f5aee7540e146125df622bf226d2e1eb9981ea301832553dc3e89c27ea9519","view"],
    ["1ca59fb171d1b5a67ad056c8d944c0ad4beda5611164895a0919f68c6c90bfb2","view"],
    ["acf4fa8e2805d586b574fb0ac0daf3c47e24d895c8d6c4a1b14f1d480a29ebf7","view"],
    ["36cc1d1f26340f31731ed0f754301db0a1d522bc4859b746338f2c8e266b7e89","view"],
    ["ec40d816dad8987dbf747b102b0df66124d6d8459119b2d4147d941f17f38a51","view"],
    ["6b17e1e05b6b070a234d49267c454978e7e55f37baeb0ec862bcf7ec5ce77f43","view"],
    ["d6fbca23baa9fb1695c61595f6f91991e25a501737855fc270f4a2028bc2cacc","view"],
    ["735aeba2a36302706c78544068589509c8c2f7012cd8a05d4e7de72e5ace5327","style"],
    ["a02f140c91508021e609d29b730f50af8f807e9b339a4841a95aa008dd149786","style"],
    ["189704b09367ad849d08c3dcfca9f65611cf2c7bd631e5a599481f0eb3d24f59","style"],
    ["7a0708f7e1374e345cee06a99b951637810f0cd94f2b3c541b5852994940bba0","style"],
    ["c7f330f791920b7741b804952a142d3da80bd565c306b5bf533d2be50be4a1a8","style"],
    ["9494af530e052ab98e9ed1f4e4687e6e0fa260fcbead435d7b696258a1496671","style"],
    ["a13fb6c3e8842b02779c6acbfe7332ee5ea53611face9a692df3a26588e94a63","keep"],
    ["a797eb7c5b8b17b4a84e35c14de3002f17928cdb0537cb17f6fd3a201a015867","style"],
    ["884e1e3c49235384262fe5cd4926a5e67932a20a9c7d9360ef011b8df964b871","style"],
    ["bd06e6f213af217d8ea5cca892746d867b7736a4d19d9aa8d9ef4e36c95c2293","style"],
    ["374c2f9012fa00d6c2d9fddde58e23a8a7e9c132fa24bf6ff8e45db81e5fb001","style"],
    ["c08a90b4c9a811a438da5806c1f5f44635622a4fa0f89a5b61ecf959abfe9620","style"],
    ["a3bb26ea37115590dad923b1f86088e9da376ed3a1721363f68d7134be46ed18","style"],
    ["c40725f36d3e5c6a473f8d789da079ea4f3d352f43771b8895f08083480edb4e","style"],
    ["64b96ba6488471b9b349e7e9cb63a0989ecfc497382edde8a39603688c4c761d","style"],
    ["7ae077815b001c0e98f8081a1ed60117fdf8e296756b9c3370a315403e79d0c3","style"],
    ["6e49c3ce31f703d73120d6c2f40e48ce1ac78be97da9351c1f80b5401094aa94","style"],
    ["9bbcced649fcb69fbace62f530fce70e3ecf1632160ef0bf5155b8628258e770","style"],
    ["89e79fd8c218177c0b737eee8f024d55e5306e9ed959f0a254e7d40eeff18d30","bang"],
    ["c75ff86c173c33af01aad477a2b7ad75e5705dd3de5e97b873e1cbd6b928973e","style"],
    ["d76e4bdd9abfd007aaa3463783d43d982d74fafbfd9cad2492e9c3366dd16ef0","qyl"],
    ["95b27d40b8eeb768c3f9ade05a0113ce3e60f2ec1b70e267beb7515006986b16","mutter"]
]);
const toneSource="/，?语气(?:和|跟|与)说[“”\"'「」']([^“”\"'「」']*)[“”\"'「」'].{0,6}(?:完全|几乎|简直|基本)?(?:一样|一模一样|差不多|似的)(，)?/g";
const candidates = new Set([
    toneSource,
    "^[\\s\\S]*(?=<scene>)",
    "/<critique>\\s*([\\s\\S]*?)\\s*<\\/critique>/gmi",
    "/<scene>\\s*(?:(?:标题|题名|题目)[：:]\\s*([\\s\\S]*?)\\s*)?(?:(?:日期|date)[：:]\\s*([\\s\\S]*?)\\s*)?(?:(?:时间|时刻|time)[：:]\\s*([\\s\\S]*?)\\s*)?(?:(?:地点|位置|场所)[：:]\\s*([\\s\\S]*?)\\s*)?(?:(?:天气|气候|weather)[：:]\\s*([\\s\\S]*?)\\s*)?(?:(?:题记|引语|引言|题词)[：:]\\s*([\\s\\S]*?)\\s*)?<\\/scene>/gmi",
    "/^\\s*[（(]?\\s*>?\\s*阿七[：:]\\s*\\[?(.+?)\\]?\\s*[）)]?\\s*$/gmi",
    "/<Danmaku>\\s*([\\s\\S]*?)\\s*<\\/Danmaku>/gmi",
    "/((?:<choice>|<todo>|<remind>)[\\s\\S]*(?:<\\/remind>|<\\/todo>|<\\/choice>))/gm",
    "/<Events>([\\s\\S]*?)<\\/Events>/gmi",
    "/<zy>([\\s\\S]*?)<\\/zy>/gmi",
    "/<extra>([\\s\\S]*?)<\\/extra>/gi",
    "/((?:<small_theater_1[^>]*>|<small_theater_2[^>]*>|<mutter[^>]*>)[\\s\\S]*(?:<\\/small_theater_1[^>]*>|<\\/small_theater_2[^>]*>|<\\/mutter[^>]*>))/gm",
    "^([\\s\\S]*)(?=<scene>)",
    "/(?<=<!--YWCOT-->[\\s\\S]*?)(?=[\\s\\S]+<!--\\/YWCOT-->)</g",
    "^([\\s\\S]*)(?=<scene>(?!`))",
    "/(?<![。，！？\\n\\r\"'“「『\\*])——(?=[\\s\\S])(?![“”\"\"''」「」『』\\*♥]|$|[！？。，；：、……!?])/gm",
    "/(?<!是)不是[^。！？\\n]*?(?:而是|，是|，只是)([^。！？\\n]*)/g",
    "/([。，\\n][\\s]*)是[^。，！？\\n]{1,3}[。，]/g",
    "/(“[^”]*”|「[^」]*」|『[^』]*』|（[^（）]*）|\"[^\"]*\")|(?<![。，！？\\n\\r\"'“「『\\*])(?=——(?=[\\s\\S])(?![“”\"\"''」「」『』\\*♥]|$|[！？。，；：、……!?]))/gm",
    "/@@@——/g",
    "/@@@/g",
    "/(“[^”]*”|「[^」]*」|『[^』]*』|\"[^\"]*\")|([。，\\n][\\s]*)是[^。，！？\\n]{1,3}[。，]/g",
    "/(“[^”]*”|「[^」]*」|『[^』]*』|（[^（）]*）|\"[^\"]*\")|(?=[！!])/gm",
    "/@@@[！!]+/g",
    "/(?<=<content>(?:(?!<\\/content>)[\\s\\S])*)((“[^”]*”|「[^」]*」|『[^』]*』|（[^（）]*）|\"[^\"]*\")|(?<![！？])(?=！(?![！？])))(?=(?:(?!<content>)[\\s\\S])*<\\/content>)/gm",
    "/@@@[！]+/g",
    "<mutter\\b[^>]*>[\\s\\S]*$"
]);
const verified = new WeakMap();
function identify(rule,digest,includeDisabled=false) {
    if (!rule || (!includeDisabled && rule.disabled!==false) || rule.substituteRegex!==0 || rule.runOnEdit!==true ||
        !Array.isArray(rule.placement) || !Array.isArray(rule.trimStrings) ||
        rule.trimStrings.length>0 || rule.placement.length>16 ||
        typeof rule.findRegex!=='string' || typeof rule.replaceString!=='string' ||
        typeof rule.scriptName!=='string' || typeof digest!=='function' ||
        typeof rule.markdownOnly!=='boolean' || typeof rule.promptOnly!=='boolean' ||
        !(rule.minDepth===null || Number.isInteger(rule.minDepth)) ||
        !(rule.maxDepth===null || Number.isInteger(rule.maxDepth))) return;
    const {scriptName,placement,markdownOnly,promptOnly,minDepth,maxDepth,trimStrings,substituteRegex,runOnEdit,findRegex,replaceString}=rule;
    // Official placements contain only integers and official trim lists are
    // empty. Verify every field, including in-place edits, before reusing a hit.
    const old=verified.get(rule);
    if (old && old.findRegex===findRegex && old.replaceString===replaceString &&
        old.name===scriptName && old.markdown===markdownOnly && old.prompt===promptOnly &&
        old.min===minDepth && old.max===maxDepth && !trimStrings.length &&
        old.slots.length===placement.length && !('toJSON' in placement) && !('toJSON' in trimStrings)) {
        let same=true;
        for(let i=0;i<placement.length;i++)if(placement[i]!==old.slots[i]){same=false;break;}
        if(same)return old.kind;
    }
    const meta=JSON.stringify([scriptName,placement,markdownOnly,promptOnly,minDepth,maxDepth,trimStrings,substituteRegex,runOnEdit]);
    const kind=catalogue.get(digest(meta.slice(0,-1)+','+JSON.stringify(findRegex)+','+JSON.stringify(replaceString)+']'));
    if (!trimStrings.length && placement.length<=16 && !('toJSON' in placement) && !('toJSON' in trimStrings) &&
        placement.every(Number.isInteger))
        verified.set(rule,{name:scriptName,markdown:markdownOnly,prompt:promptOnly,min:minDepth,max:maxDepth,
            slots:placement.slice(),findRegex,replaceString,kind});
    else verified.delete(rule);
    return kind;
}
export function matches(rule,digest) {
    return identify(rule,digest)==='view';
}

// For a single complete block, each opening delimiter either finds its first
// closer, or can be ruled out for the rest of this input. Parentheses stop at
// the next parenthesis of either kind. Empty bang matches advance one UTF-16 unit.
function bang(text) {
    const a=text.indexOf('<content>');
    if(a<0)return text;
    const start=a+9,end=text.indexOf('</content>',start);
    if(end<0)return text;
    if(text.indexOf('<content>',start)!==-1 || text.indexOf('</content>')!==end || text.indexOf('</content>',end+10)!==-1)return null;
    const body=text.slice(start,end);
    if(!/[“「『（"！]/.test(body))return text;
    const failed=new Set(),open='“「『（"',close='”」』）"';
    let out='',last=0;
    for(let i=0;i<body.length;i++){
        const ch=body[i];
        if(ch==='！'){
            if(!/[！？]/.test(body[i-1])&&!/[！？]/.test(body[i+1])){
                out+=body.slice(last,i)+'@@@';last=i;
            }
            continue;
        }
        const k=open.indexOf(ch);
        if(k<0||failed.has(k))continue;
        let j=i+1;
        if(k===3){
            while(j<body.length&&body[j]!=='（'&&body[j]!=='）')j++;
            if(body[j]!==close[k])continue;
        }else{
            j=body.indexOf(close[k],j);
            if(j<0){failed.add(k);continue;}
        }
        out+=body.slice(last,j+1)+'@@@';last=j+1;i=j;
    }
    return out?text.slice(0,start)+out+body.slice(last)+text.slice(end):text;
}

// Each style callback is independent, so partial chains and literal @@@ are
// kept in exactly the same place. All templates here are plain $1..$3 or literals.
function styleMatcher(original,rule,kind) {
    const template=rule.replaceString;
    const temporary=new RegExp(original.source,original.flags);
    temporary[Symbol.replace]=function(text,callback){
        if(typeof text!=='string'||typeof callback!=='function'||/[{}\0]|<(?:USER|BOT|CHAR|CHARIFNOTGROUP|GROUP)>/i.test(text))
            return text.replace(original,callback);
        if(kind==='bang')return bang(text)??text.replace(original,callback);
        return text.replace(original,template);
    };
    return temporary;
}

function eligibleDisplay(ctx, deps, rules, scoped, text) {
    if(!deps.active(ctx) || !/<(?:scene|critique|extra|mutter|Danmaku|choice|todo|remind|Events|zy|small_theater_[12])\b|阿七[：:]/i.test(text))return;
    // Unknown later consumers may rely on template HTML. Prefer their original input.
    const set=new Set();
    const keepScene=deps.keepScene(ctx);
    let keepFold=deps.keepFold() || rules.some(r=>r&&!r.disabled&&
        ['爆出的思维链折叠','思维链隔离美化'].includes(r.scriptName)&&!matches(r,deps.digest));
    // A standalone isolation rule can be consuming another renderer's comments.
    if(text.includes('<!--YWCOT-->'))keepFold=true;
    for(const rule of [...rules,...scoped]){
        if(!rule || rule.disabled || !rule.markdownOnly || !rule.placement?.includes(2))continue;
        const kind=scoped.includes(rule)?undefined:identify(rule,deps.digest);
        if(kind==='hide')keepFold=true;
        if(kind!=='view'){
            // 0923 ships two complete lists. Keep every style pass in place.
            if(kind==='style'||kind==='bang'||kind==='keep'||kind==='guard')continue;
            // The two QYL presets carry a separate optional frontend. Never
            // suppress it; absent its literal tag, other modules remain eligible.
            if(kind==='qyl' && !/<(?:status_)?qyl/i.test(text))continue;
            if(set.size)return;
            if(/思维链/.test(rule.scriptName))keepFold=true;
            continue;
        }
        if(keepFold && ['爆出的思维链折叠','思维链隔离美化'].includes(rule.scriptName))continue;
        if(keepScene && rule.scriptName==='开幕场记美化')continue;
        if(rule.scriptName==='文字小剧场美化' && !/<(?:small_theater_[12]|mutter)\b/i.test(text))continue;
        set.add(rule.findRegex);
    }
    return set;
}

// Optional author policy, independent of the byte-equivalent fast path.
// Split prose on punctuation outside quotes. A comparison can contain quoted
// sample speech, but an actual line of dialogue never becomes a deletion target.
function ywToneLine(line){
    if(!line.includes('语气'))return line;
    const close={'“':'”','「':'」','『':'』','"':'"','‘':'’',"'":"'"};
    let out='',start=0;
    for(let i=0;i<line.length;i++){
        const c=line[i];
        if(close[c]){
            const stack=[close[c]];
            let j=i;
            while(++j<line.length && stack.length){
                const q=line[j];
                if(q===stack.at(-1))stack.pop();
                else if(close[q])stack.push(close[q]);
                if(!stack.length)break;
            }
            if(stack.length)return out+line.slice(start);
            const intro=line.slice(start,i);
            if(!/语气[^，。！？；：]{0,28}(?:说|问|讲|念|道|问了一句)$/.test(intro)){
                out+=line.slice(start,j+1);start=j+1;
            }
            i=j;continue;
        }
        if(!'，。！？；：…（）'.includes(c))continue;
        const part=line.slice(start,i);
        const clause=part.trimStart();
        if(clause.length>86 || /[<>@{}#*\x60]/.test(clause)){out+=part+c;start=i+1;continue;}
        const tone=/^(?:[他她它你我]的?|那|这|话里的|连|说话的)?语气/.test(clause);
        let remove=
            (tone && /像|仿佛|如同|宛如|犹如|好似|宛若|[跟和与](?:说|讲|问|念).*(?:一样|差不多|似的)/.test(clause)
            || /^(用|以).{0,24}(?:仿佛|近乎|好像).{1,24}语气(?:答道|开口|说道)$/.test(clause));
        if(tone && /^.{0,4}语气(?:平静|平淡|轻描淡写|随意|轻松)$/.test(clause) && c==='，' && /^(?:像是|仿佛)(?:在|只是在)[^，。！？；：…（）<>“「『"\x60]{1,28}，/.test(line.slice(i+1))){
            i=line.indexOf('，',i+1);remove=true;
        }
        if(!remove)out+=part+c;
        else if(/[，；]$/.test(out))out=out.slice(0,-1)+c;
        else out+=part.slice(0,part.length-clause.length)+(c==='）'?c:'');
        start=i+1;
    }
    return out+line.slice(start);
}
function ywReviseTone(text){
    if(!text.includes('语气'))return text;
    // Process pure narration or explicit content only. Opaque descendants,
    // comments and code are copied byte for byte. A partial tail stays intact.
    const plain=!/[<>]/.test(text);
    if(!plain && !/<content\s*>/i.test(text))return text;
    const tokens=/<!--|\x60+|~{3,}|<\/?([a-z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
    const stack=[];
    let cursor=0,out='',m;
    function prose(value){
        const ok=plain || (stack[0]==='content' && stack.length<3 && (stack.length===1 || stack[1]==='p'));
        return ok && value.includes('语气') ? value.replace(/[^\r\n]+/g,ywToneLine) : value;
    }
    while((m=tokens.exec(text))){
        const [tag,name]=m;
        out+=prose(text.slice(cursor,m.index));
        if(!name){
            const end=tag==='<!--'?'-->':tag;
            const at=text.indexOf(end,tokens.lastIndex);
            if(at<0)return out+text.slice(m.index);
            tokens.lastIndex=at+end.length;
        }else if(tag[1]==='/'){
            if(stack.pop()!==name.toLowerCase())return out+text.slice(m.index);
        }else if(!tag.endsWith('/>') && !/^(br|hr|img|input|meta|link|source|wbr|area|base|col|embed|param|track)$/i.test(name)){
            stack.push(name.toLowerCase());
        }
        cursor=tokens.lastIndex;
        out+=text.slice(m.index,cursor);
    }
    return out+prose(text.slice(cursor));
}

const styleKeys=new Map([
  [
    "杀破折号（排除引号内）",
    "dash"
  ],
  [
    "杀不是而是1",
    "contrast"
  ],
  [
    "杀不是而是2",
    "contrast"
  ],
  [
    "杀掉‘，是…………’",
    "longShi"
  ],
  [
    "杀“是X…”单字",
    "shortShi"
  ],
  [
    "杀“是(使役介词)…”",
    "causative"
  ],
  [
    "杀`语气和“……”一样`",
    "tone"
  ],
  [
    "杀“想说/没说/没有”排比1",
    "parallel"
  ],
  [
    "杀“想说/没说/没有”排比2",
    "parallel"
  ],
  [
    "杀破折号1(三项全开)",
    "dash"
  ],
  [
    "杀破折号2(三项全开)",
    "dash"
  ],
  [
    "杀破折号3(三项全开)",
    "dash"
  ],
  [
    "杀感叹号1",
    "bang"
  ],
  [
    "杀感叹号2",
    "bang"
  ],
  [
    "杀感叹号3",
    "bang"
  ]
]);
const chains={"dash":["杀破折号1(三项全开)","杀破折号2(三项全开)","杀破折号3(三项全开)"],"bang":["杀感叹号1","杀感叹号2","杀感叹号3"]};
// A signed, prompt-only slot is the only place where a choice takes effect.
// Never inject rules into a preset lacking that slot. Host depth, placement,
// edit checks and TT's portable worker remain authoritative.
const contextSlots = new Map([
    ['保留2轮正文(开摘要→ON)DS可开可不开','body'],
    ['不发送<scene>','scene'],
    ['只保存1轮天气和题记','weather'],
    ['不发送think、弹幕、剧场','combined'],
    ['不发送选项','choice'],
    ['只保留1轮布告栏','events'],
    ['只保留1轮备忘录','memo'],
    ['不发送mutter','mutter'],
]);
const combinedKeys=['danmaku','extra','theater1','theater2'];
const roundChoices=['1','2','3','5','10'];
const contextRows=[
    ['body','正文','<content>'],['scene','开幕场记','<scene>'],['weather','天气与题记','<scene> 内天气/题记'],
    ['danmaku','弹幕','<Danmaku>'],['choice','推进选项','<choice>'],['events','世界支线','<Events>'],
    ['memo','备忘录与提醒','<todo> / <remind>'],['extra','HTML剧场','<extra>'],
    ['theater1','随机小剧场','<small_theater_1>'],['theater2','固定小剧场','<small_theater_2>'],['mutter','碎碎念','<mutter>'],
];
const OFFICIAL_CONTEXT_TAGS = new Set([
    'content','scene','danmaku','choice','events','todo','remind','extra','small_theater_1','small_theater_2','mutter',
]);
const CUSTOM_TAG_BLOCKLIST = new Set([
    // Standard HTML5 structural, formatting, media & form elements
    'html','head','body','title','base','link','meta','style','script','noscript','template','slot',
    'section','article','aside','nav','header','footer','main','h1','h2','h3','h4','h5','h6','hgroup','address',
    'p','div','span','br','hr','wbr','pre','code','blockquote','figure','figcaption','details','summary','dialog',
    'a','b','i','u','s','em','strong','small','mark','sub','sup','del','ins','kbd','samp','var','abbr','cite','dfn','q','time','data','ruby','rt','rp','bdi','bdo',
    'ul','ol','li','dl','dt','dd','menu',
    'table','caption','thead','tbody','tfoot','tr','td','th','col','colgroup',
    'img','picture','source','svg','math','canvas','audio','video','track','iframe','embed','object','param','map','area',
    'form','input','textarea','button','select','option','optgroup','datalist','label','fieldset','legend','output','progress','meter',
    // Yuwen official & internal protocol/thinking modules
    'content','scene','yuwen','think','thinking','reasoning','cot','user_input','chapter_end',
    'danmaku','choice','events','todo','remind','zy','extra','small_theater_1','small_theater_2',
    'mutter','critique','talk','seven','ng_scene','scene_guide',
]);
const CUSTOM_TAG_MODES = ['omit', ...roundChoices];

export function normalizeCustomContextTag(raw) {
    const clean = String(raw ?? '').trim().replace(/^<\/?\s*/, '').replace(/\s*\/?>$/, '').trim();
    if (!clean) return { ok: false, error: '请输入标签名（如 status 或 状态栏）' };
    if (!/^[\p{L}_][\p{L}\p{N}_:-]{0,39}$/u.test(clean)) {
        return { ok: false, error: '标签名仅支持中英文、数字、下划线、冒号或连字符' };
    }
    if (CUSTOM_TAG_BLOCKLIST.has(clean.toLowerCase())) {
        const msg = OFFICIAL_CONTEXT_TAGS.has(clean.toLowerCase())
            ? `<${clean}> 属于余温内置模块，请直接在上方官方项设置（支持单独选「最近 X 轮」），勿在自定义区重复添加`
            : `<${clean}> 属于原生 HTML 或余温内置标签，请勿作为自定义裁剪标签`;
        return { ok: false, error: msg };
    }
    return { ok: true, tag: clean };
}

export function normalizeCustomContextRules(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const item of list) {
        if (!item || typeof item !== 'object') continue;
        const checked = normalizeCustomContextTag(item.tag);
        if (!checked.ok) continue;
        const mode = String(item.mode ?? '');
        // Never coerce an unrecognized mode into destructive 'omit'; skip safely.
        if (!CUSTOM_TAG_MODES.includes(mode)) continue;
        const key = checked.tag.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ tag: checked.tag, mode });
        if (out.length >= 30) break;
    }
    return out;
}

// Unified O(N) lexical protected-range scanner:
// Finds non-overlapping sorted [start, end) ranges for fenced code blocks, HTML comments,
// <pre>/<code> blocks, and inline backtick code spans. Fast-paths to [] when none appear.
function scanLexicalProtected(text) {
    if (typeof text !== 'string' || !text) return [];
    if (!text.includes('`') && !text.includes('~~~') && !text.includes('<!--')
        && !/<(?:pre|code)(?=[\s/>])/i.test(text)) {
        return [];
    }
    const ranges = [];
    const tokenRx = /^[ \t]{0,3}(`{3,}|~{3,})[^\n]*|<!--|<(\/?)(pre|code)(?=[\s/>])(?:[^<>'"]|"[^"\r\n]*"|'[^'\r\n]*')*>|(`+)/gmi;
    let m;
    while ((m = tokenRx.exec(text))) {
        const start = m.index;
        const bodyStart = tokenRx.lastIndex;
        if (m[1]) {
            // Fenced code block: closes only on a line-start fence of same char and >= length.
            const fenceChar = m[1][0];
            const fenceLen = m[1].length;
            const fenceClose = new RegExp('^[ \\t]{0,3}' + fenceChar + '{' + fenceLen + ',}[ \\t]*\\r?$', 'gm');
            fenceClose.lastIndex = bodyStart;
            const fm = fenceClose.exec(text);
            const end = fm ? fenceClose.lastIndex : text.length;
            ranges.push([start, end]);
            tokenRx.lastIndex = end;
            continue;
        }
        if (m[0] === '<!--') {
            const at = text.indexOf('-->', bodyStart);
            const end = at >= 0 ? at + 3 : text.length;
            ranges.push([start, end]);
            tokenRx.lastIndex = end;
            continue;
        }
        if (m[3]) {
            // <pre> or <code> HTML element (ignore stray closing tags)
            if (m[2] || m[0].endsWith('/>')) continue;
            const tag = m[3].toLowerCase();
            const closeRx = new RegExp('<\\/' + tag + '\\s*>', 'gi');
            closeRx.lastIndex = bodyStart;
            const cm = closeRx.exec(text);
            const end = cm ? closeRx.lastIndex : text.length;
            ranges.push([start, end]);
            tokenRx.lastIndex = end;
            continue;
        }
        if (m[4]) {
            // Inline backtick code span: match exact backtick run on the same line.
            const ticks = m[4];
            const lineEnd = text.indexOf('\n', bodyStart);
            const limit = lineEnd >= 0 ? lineEnd : text.length;
            let pos = bodyStart;
            let found = -1;
            while (pos < limit) {
                const idx = text.indexOf(ticks, pos);
                if (idx < 0 || idx >= limit) break;
                const beforeTick = idx > bodyStart && text[idx - 1] === '`';
                const afterTick = idx + ticks.length < text.length && text[idx + ticks.length] === '`';
                if (!beforeTick && !afterTick) { found = idx + ticks.length; break; }
                pos = idx + 1;
            }
            if (found > 0) {
                ranges.push([start, found]);
                tokenRx.lastIndex = found;
            }
        }
    }
    return ranges;
}

function advanceRangeIndex(ranges, idx, pos) {
    while (idx < ranges.length && ranges[idx][1] <= pos) idx++;
    return idx;
}

function insideProtected(ranges, idx, pos) {
    return idx < ranges.length && pos >= ranges[idx][0] && pos < ranges[idx][1];
}

function mergeRanges(a, b) {
    if (!a.length) return b.slice();
    if (!b.length) return a.slice();
    const all = [...a, ...b].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const out = [all[0].slice()];
    for (let i = 1; i < all.length; i++) {
        const last = out[out.length - 1];
        if (all[i][0] <= last[1]) last[1] = Math.max(last[1], all[i][1]);
        else out.push(all[i].slice());
    }
    return out;
}

// Scan thinking blocks (<yuwen>/<think>/<thinking>/<reasoning>) while respecting lexical ranges
// so inline backticks like `</think>` or comments inside thinking never prematurely close it.
function scanProtectedThinking(text, lexicalRanges) {
    if (!/<(?:yuwen|think|thinking|reasoning)(?=[\s/>])/i.test(text)) return [];
    const rx = /<(\/?)(yuwen|think|thinking|reasoning)(?=[\s/>])(?:[^<>'"]|"[^"\r\n]*"|'[^'\r\n]*')*>/gi;
    const stacks = new Map();
    const ranges = [];
    let rIdx = 0, m;
    while ((m = rx.exec(text))) {
        const start = m.index;
        rIdx = advanceRangeIndex(lexicalRanges, rIdx, start);
        if (insideProtected(lexicalRanges, rIdx, start)) {
            rx.lastIndex = lexicalRanges[rIdx][1];
            continue;
        }
        const isClose = Boolean(m[1]);
        const tag = m[2].toLowerCase();
        if (!isClose) {
            if (m[0].endsWith('/>')) continue;
            if (!stacks.has(tag)) stacks.set(tag, []);
            stacks.get(tag).push(start);
        } else {
            const st = stacks.get(tag);
            if (st && st.length) {
                const openStart = st.pop();
                if (st.length === 0) ranges.push([openStart, rx.lastIndex]);
            }
        }
    }
    for (const st of stacks.values()) {
        if (st.length) ranges.push([st[0], text.length]);
    }
    return mergeRanges([], ranges);
}

// Only consecutive leading reasoning envelopes are eligible. Never consume
// a story or card just because it quotes a thinking tag further down.
export function shieldDisplayNotes(text,key,chunks) {
    const lexical=scanLexicalProtected(text);
    const spans=scanProtectedThinking(text,lexical).sort((a,b)=>a[0]-b[0] || b[1]-a[1]);
    let cursor=0,out='',edge=0;
    for(const [start,end] of spans){
        if(start<edge)continue;
        if(text.slice(edge,start).trim())break;
        const block=text.slice(start,end);
        const open=/^<(yuwen|think|thinking|reasoning)(?=[\s>])(?:[^<>'"]|"[^"\r\n]*"|'[^'\r\n]*')*>/i.exec(block);
        if(!open)break;
        const close=new RegExp('</'+open[1]+'\\s*>$','i').exec(block);
        let stop=close?start+close.index:end;
        if(!close){
            // An unfinished stream may already contain the real story.
            const boundary=/<(?:scene|content)(?=[\s>])/ig;
            boundary.lastIndex=start+open[0].length;
            let m,i=0;
            while((m=boundary.exec(text))){
                i=advanceRangeIndex(lexical,i,m.index);
                if(!insideProtected(lexical,i,m.index)){stop=m.index;break;}
            }
        }
        const from=start+open[0].length;
        if(stop>from){
            out+=text.slice(cursor,from)+key+String.fromCodePoint(0xF0000+chunks.length)+'\uE004';
            chunks.push(text.slice(from,stop));
            cursor=stop;
        }
        edge=end;
        if(!close)break;
    }
    return cursor?out+text.slice(cursor):text;
}

// Scan core story/thinking barrier positions outside lexical ranges so malformed custom tags
// can NEVER swallow <content>, <scene>, or thinking blocks.
function scanCoreBarrierPositions(text, lexicalRanges) {
    const positions = [];
    const rx = /<\/?(?:content|scene|yuwen|think|thinking|reasoning)(?=[\s/>])(?:[^<>'"]|"[^"\r\n]*"|'[^'\r\n]*')*>/gi;
    let rIdx = 0, m;
    while ((m = rx.exec(text))) {
        const pos = m.index;
        rIdx = advanceRangeIndex(lexicalRanges, rIdx, pos);
        if (insideProtected(lexicalRanges, rIdx, pos)) {
            rx.lastIndex = lexicalRanges[rIdx][1];
            continue;
        }
        positions.push(pos);
    }
    return positions;
}

function hasBarrierInSpan(barriers, start, end) {
    if (!barriers.length) return false;
    // Binary search first barrier > start
    let lo = 0, hi = barriers.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (barriers[mid] <= start) lo = mid + 1;
        else hi = mid;
    }
    return lo < barriers.length && barriers[lo] < end;
}

// Find sorted, merged [start, end) removal ranges for ONLY valid paired (or self-closing)
// target custom tags outside fenced code blocks, inline backticks, HTML comments, <pre>/<code>,
// and thinking blocks. Never crosses core story or thinking boundaries.
function findCustomTagRemovals(text, targetTagList) {
    if (typeof text !== 'string' || !text || !Array.isArray(targetTagList) || !targetTagList.length) return [];
    const targets = new Set(targetTagList.map(t => String(t).toLowerCase()));
    const escapeRx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const targetAlt = Array.from(targets).map(escapeRx).join('|');
    if (!targetAlt) return [];
    if (!new RegExp('<(?:' + targetAlt + ')(?=[\\s/>])', 'i').test(text)) return [];

    const lexicalRanges = scanLexicalProtected(text);
    const thinkingRanges = scanProtectedThinking(text, lexicalRanges);
    const protectedRanges = mergeRanges(lexicalRanges, thinkingRanges);
    const barriers = scanCoreBarrierPositions(text, lexicalRanges);

    const tagRx = new RegExp('<(/?)(' + targetAlt + ')(?=[\\s/>])(?:[^<>\'"]|"[^"\\r\\n]*"|\'[^\'\\r\\n]*\')*>', 'giu');
    const stacks = new Map();
    const removals = [];
    let pIdx = 0, m;
    while ((m = tagRx.exec(text))) {
        const start = m.index;
        const end = tagRx.lastIndex;
        pIdx = advanceRangeIndex(protectedRanges, pIdx, start);
        if (insideProtected(protectedRanges, pIdx, start)) {
            tagRx.lastIndex = protectedRanges[pIdx][1];
            continue;
        }
        const isClose = Boolean(m[1]);
        const tag = m[2].toLowerCase();
        if (!isClose) {
            if (m[0].endsWith('/>')) {
                removals.push([start, end]);
            } else {
                if (!stacks.has(tag)) stacks.set(tag, []);
                stacks.get(tag).push(start);
            }
        } else {
            const st = stacks.get(tag);
            if (!st || !st.length) continue;
            const openStart = st.pop();
            // Reject any span that would swallow a core story/thinking tag (<content>/<scene>/<yuwen>/...).
            if (hasBarrierInSpan(barriers, openStart, end)) {
                st.length = 0;
                continue;
            }
            removals.push([openStart, end]);
        }
    }
    return removals.length ? mergeRanges([], removals) : [];
}

function applyRemovals(text, removals) {
    if (!removals.length) return text;
    let out = '', cursor = 0;
    for (const [s, e] of removals) {
        if (s > cursor) out += text.slice(cursor, s);
        cursor = Math.max(cursor, e);
    }
    if (cursor < text.length) out += text.slice(cursor);
    return out;
}

// Strip ONLY valid paired (or self-closing) target custom tags outside protected ranges,
// preserving every unrelated byte (including blank lines) verbatim.
export function stripCustomTagsOutsideProtected(text, targetTagList) {
    const merged = findCustomTagRemovals(text, targetTagList);
    return merged.length ? applyRemovals(text, merged) : text;
}

function isRealAssistantHistoryMessage(msg) {
    if (!msg || msg.role !== 'assistant') return false;
    // Skip tool call wrappers, function calls, assistant prefills, and example dialogue injections.
    if (msg.tool_calls?.length || msg.function_call || msg.tool_call_id) return false;
    if (msg.partial === true || msg.example === true || msg.is_example === true) return false;
    if (/^example_/i.test(String(msg.name || ''))) return false;
    if (typeof msg.content === 'string') return msg.content.trim().length > 0;
    if (Array.isArray(msg.content)) {
        return msg.content.some(part => part && part.type === 'text' && typeof part.text === 'string' && part.text.trim().length > 0);
    }
    return false;
}

export function trimCustomContextMessages(messages, rawRules) {
    if (!Array.isArray(messages) || !messages.length) return false;
    const rules = normalizeCustomContextRules(rawRules);
    if (!rules.length) return false;
    let assistantTurn = 0;
    let anyChanged = false;
    for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        if (!isRealAssistantHistoryMessage(msg)) continue;
        const activeTags = [];
        for (const r of rules) {
            if (r.mode === 'omit' || assistantTurn >= Number(r.mode)) activeTags.push(r.tag);
        }
        assistantTurn++;
        if (!activeTags.length) continue;
        if (typeof msg.content === 'string') {
            const next = stripCustomTagsOutsideProtected(msg.content, activeTags);
            if (next !== msg.content) { msg.content = next; anyChanged = true; }
        } else if (Array.isArray(msg.content)) {
            const segments = [];
            let offset = 0;
            for (let p = 0; p < msg.content.length; p++) {
                const part = msg.content[p];
                if (part && part.type === 'text' && typeof part.text === 'string') {
                    const start = offset;
                    offset += part.text.length;
                    segments.push({ partIndex: p, start, end: offset, text: part.text });
                }
            }
            if (!segments.length) continue;
            if (segments.length === 1) {
                const seg = segments[0];
                const next = stripCustomTagsOutsideProtected(seg.text, activeTags);
                if (next !== seg.text) { msg.content[seg.partIndex].text = next; anyChanged = true; }
                continue;
            }
            // Concatenate text parts without sentinels and map exact [start, end) removal intervals
            // back to each segment's original offsets, preserving images, non-text parts, order, and empty segments.
            const joined = segments.map(s => s.text).join('');
            const removals = findCustomTagRemovals(joined, activeTags);
            if (!removals.length) continue;
            let rIdx = 0;
            for (const seg of segments) {
                if (seg.start === seg.end) continue;
                while (rIdx < removals.length && removals[rIdx][1] <= seg.start) rIdx++;
                const localRemovals = [];
                for (let j = rIdx; j < removals.length && removals[j][0] < seg.end; j++) {
                    const ls = Math.max(removals[j][0], seg.start) - seg.start;
                    const le = Math.min(removals[j][1], seg.end) - seg.start;
                    if (le > ls) localRemovals.push([ls, le]);
                }
                if (localRemovals.length) {
                    const nextText = applyRemovals(seg.text, localRemovals);
                    if (nextText !== seg.text) {
                        msg.content[seg.partIndex].text = nextText;
                        anyChanged = true;
                    }
                }
            }
        }
    }
    return anyChanged;
}

function contextMode(prefs,key){
    let v=prefs?.[key];
    if(v===undefined && (key==='theater1' || key==='theater2'))v=prefs?.theater;
    if(v==='keep' || v==='omit')return v;
    if(roundChoices.includes(v) && key!=='mutter')return v;
    return 'auto';
}
function contextDefaultShort(rule){
    if(!rule || rule.disabled)return '保留';
    const d=rule.minDepth;
    if(d==null || d<=0)return '不发';
    return d%2===0 ? (d/2)+'轮' : '深度≥'+d;
}
function contextKey(r){
    return r?.promptOnly===true && r.markdownOnly===false &&
        r.placement?.length===1 && r.placement[0]===2 ? contextSlots.get(r.scriptName) : undefined;
}
// Sentinel trimString with TT macro token `{{` routes ONLY explicitly overridden prompt-only
// context rules through TT's own main-thread fallback (runRegexScripts) so safeContextMatcher
// protects fenced code blocks / <pre> / <code> consistently on both sync and batch paths, while
// default 'auto' mode stays 100% on TT Worker. The private-use sentinel never matches user text.
const TT_CTX_SYNC_TRIM = ['\uE000{{//yw_ctx_sync}}\uE001'];
function contextCopy(r,findRegex,minDepth,tt,idSuffix){
    const copy={...r,disabled:false,placement:[2],trimStrings:tt?TT_CTX_SYNC_TRIM.slice():[],findRegex,minDepth,maxDepth:null};
    if(idSuffix && typeof r.id==='string' && r.id)copy.id=r.id+'::yw_'+idSuffix;
    return copy;
}
const combinedSafeBranches = {
    2: '((?<!\\x60)<Danmaku>(?!\\x60)(?:(?!<\\/?Danmaku>|<\\/?(?:content|scene)\\b)[\\s\\S])*?<\\/Danmaku>)',
    5: '((?<!\\x60)<extra>(?!\\x60)(?:(?!<\\/?extra>|<\\/?(?:content|scene)\\b)[\\s\\S])*?<\\/extra>)',
    7: '((?<!\\x60)<small_theater_1[^>]*>(?!\\x60)(?:(?!<\\/?small_theater_1\\b|<\\/?(?:content|scene)\\b)[\\s\\S])*?<\\/small_theater_1[^>]*>)',
    8: '((?<!\\x60)<small_theater_2[^>]*>(?!\\x60)(?:(?!<\\/?small_theater_2\\b|<\\/?(?:content|scene)\\b)[\\s\\S])*?<\\/small_theater_2[^>]*>)',
};
const safeContextSources = new Set();
function contextRule(r,key,prefs,tt){
    if(key==='combined'){
        // This exact official alternation has nine branches, no inner '|'.
        // Keep its original rule untouched when all four managed modules are 'auto'.
        // When overridden, split active branches by target minDepth (null = omit all,
        // 2*N = keep latest N rounds) while preserving non-crossing & code-block safety.
        // Leading (?:) keeps top-level alternatives=1 so TT gatedReplace never specialises away safeContextMatcher.
        if(!combinedKeys.some(k=>contextMode(prefs,k)!=='auto'))return;
        const pieces=r.findRegex.slice(1,-3).split('|');
        if(pieces.length!==9 || !r.findRegex.endsWith('/gm'))return;
        const keys=[null,null,'danmaku',null,null,'extra',null,'theater1','theater2'];
        const baseDepth=(r.minDepth!=null && Number.isInteger(r.minDepth) && r.minDepth>0)?r.minDepth:null;
        const buckets=new Map();
        const pushBranch=(depth,branch)=>{
            let arr=buckets.get(depth);
            if(!arr){arr=[];buckets.set(depth,arr);}
            arr.push(branch);
        };
        for(let i=0;i<pieces.length;i++){
            const mode=keys[i]?contextMode(prefs,keys[i]):'auto';
            if(mode==='keep')continue;
            const branch=combinedSafeBranches[i] || pieces[i];
            if(mode==='auto'){
                if(!r.disabled)pushBranch(baseDepth,branch);
            }else if(mode==='omit'){
                pushBranch(null,branch);
            }else if(roundChoices.includes(mode)){
                pushBranch(2*Number(mode),branch);
            }
        }
        if(!buckets.size)return null;
        const depths=Array.from(buckets.keys()).sort((a,b)=>(a===null?-1:b===null?1:a-b));
        const copies=depths.map((depth,idx)=>{
            const combinedSrc='/(?:)(?:'+buckets.get(depth).join('|')+')/gm';
            safeContextSources.add(combinedSrc);
            return contextCopy(r,combinedSrc,depth,tt,idx===0 && depth===null?'':'d'+(depth===null?'all':depth));
        });
        return copies.length===1?copies[0]:copies;
    }
    const mode=contextMode(prefs,key);
    if(mode==='auto')return;
    if(mode==='keep')return null;
    const min=mode==='omit'?null:2*Number(mode);
    // An explicit selection applies to all complete peers, never a partial
    // opening followed by a different module. Keep the literal-backtick guard.
    const source=contextPatterns[key] ?? r.findRegex;
    if(contextPatterns[key])safeContextSources.add(source);
    return contextCopy(r,source,min,tt);
}
const contextPatterns={
    body: /(?<!\x60)<content>(?!\x60)(?:(?!<\/?content>|<\/?scene\b)[\s\S])*?<\/content>/g.source,
    scene: /(?<!\x60)<scene>(?!\x60)(?:(?!<\/?scene>|<\/?content\b)[\s\S])*?<\/scene>/g.source,
    events: /(?<!\x60)<Events>(?!\x60)(?:(?!<\/?Events>|<\/?(?:content|scene)\b)[\s\S])*?<\/Events>/g.source,
    choice: /(?<!\x60)<choice>(?!\x60)(?:(?!<\/?choice>|<\/?(?:content|scene)\b)[\s\S])*?<\/choice>/g.source,
    memo: /(?<!\x60)<todo>(?!\x60)(?:(?!<\/?(?:todo|remind|scene|content|choice|Events|Danmaku|extra|small_theater_[12]|mutter|zy)\b)[\s\S])*?<\/todo>\s*<remind>(?:(?!<\/?(?:todo|remind|scene|content|choice|Events|Danmaku|extra|small_theater_[12]|mutter|zy)\b)[\s\S])*?<\/remind>/g.source,
    weather: /(?<!\x60)<scene>\s*((?:(?:(?!<\/?scene>)[\s\S])*?\r?\n)?)[ \t]*天气[ \t]*[:：](?:(?!<\/?scene>)[^\n])*\r?\n[ \t]*题记[ \t]*[:：](?:(?!<\/?scene>)[^\n])*\s*<\/scene>/g.source,
    mutter: /(?:)(?:(?<!\x60)<mutter\b[^>]*>(?!\x60)(?:(?!<\/?(?:mutter|content|scene|yuwen|think|thinking|reasoning)\b)[\s\S])*?<\/mutter\s*>|(?<!\x60)<mutter\b[^>]*>(?!\x60)(?:(?!<\/?(?:mutter|content|scene|yuwen|status|Events|choice|Danmaku|extra|small_theater_[12]|todo|remind)\b)[\s\S])*$)/gi.source,
};
for(const k of Object.keys(contextPatterns)){
    contextPatterns[k]='/'+contextPatterns[k]+'/'+(k==='mutter'?'gi':'g');
    safeContextSources.add(contextPatterns[k]);
}

function escapeAttr(s){return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function customModeOptions(selected){
    const labels={omit:'不发送'};
    return CUSTOM_TAG_MODES.map(v=>'<option value="'+v+'"'+(v===selected?' selected':'')+'>'+(labels[v]||'最近 '+v+' 轮')+'</option>').join('');
}

export function contextControls(prefs, customList){
    const labels={auto:'跟随预设',keep:'全部保留',omit:'不发送'};
    const customRules = normalizeCustomContextRules(customList);
    return '<details class="yw-mini-grp" data-yw-context style="min-width:0">'+
        '<summary class="yw-mini-hd" style="cursor:pointer">上下文管理</summary>'+
        '<p class="kimi-hint">默认「跟随预设」不接管，按预设原有正则开关生效；改选其它项才在发给 AI 前临时覆盖对应官方正则（不改原预设与聊天记录）。三大剧场已拆分，均支持单独选「最近 X 轮」。</p>'+
        '<div style="display:grid;gap:8px;min-width:0">'+contextRows.map(([key,label,tagHint])=>{
            const value=contextMode(prefs,key);
            return '<label style="display:grid;grid-template-columns:minmax(0,1fr) minmax(96px,42%);align-items:center;gap:6px;margin:0"><span'+(tagHint?' title="'+escapeAttr(tagHint)+'"':'')+'>'+label+
                '</span><select data-yw-context-key="'+key+'" style="box-sizing:border-box;width:100%;min-width:0;margin:0">'+
                ['auto','keep','omit',...roundChoices].filter(v=>contextMode({[key]:v},key)===v).map(v=>
                    '<option value="'+v+'"'+(v===value?' selected':'')+'>'+(labels[v]||'最近 '+v+' 轮')+'</option>').join('')+
                '</select></label>';
        }).join('')+'</div>'+
        '<p class="kimi-hint">天气与题记只在保留的场记内生效。备忘录与提醒成对处理。碎碎念选「跟随预设」时，沿用原有发送开关。</p>'+
        '<p class="kimi-hint" data-yw-context-note role="status"></p>'+
        '<button type="button" class="menu_button" data-yw-context-reset style="width:auto;max-width:100%;margin:4px 0 8px">官方项全部跟随预设</button>'+
        '<div data-yw-custom-tags-box style="border-top:1px dashed rgba(128,128,128,.28);padding-top:8px;margin-top:4px;display:grid;gap:6px;min-width:0">'+
        '<div style="font-size:12px;font-weight:600">自定义标签裁剪（全局生效 · 角色卡/第三方模块）</div>'+
        '<p class="kimi-hint" style="margin:0">在预设正则与上方官方项之后追加裁剪（只删不恢复；若原正则已删该标签，需先关掉原正则再由这里按轮数管），自动跳过代码块、注释与思维链。</p>'+
        '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0">'+
        '<input type="text" class="text_pole" data-yw-ctag-input placeholder="如 status 或 状态栏" style="flex:1 1 110px;min-width:0;margin:0" />'+
        '<select data-yw-ctag-mode style="flex:0 0 auto;min-width:86px;margin:0">'+customModeOptions('omit')+'</select>'+
        '<button type="button" class="menu_button" data-yw-ctag-add style="width:auto;margin:0;padding:4px 10px">添加</button>'+
        '</div>'+
        '<p class="kimi-hint" data-yw-ctag-err style="margin:0;color:#d9534f;display:none"></p>'+
        '<div data-yw-ctag-list style="display:grid;gap:5px;min-width:0">'+customRules.map(r=>
            '<div data-yw-ctag-row="'+escapeAttr(r.tag)+'" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:6px">'+
            '<code style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">&lt;'+escapeAttr(r.tag)+'&gt;</code>'+
            '<select data-yw-ctag-row-mode="'+escapeAttr(r.tag)+'" style="margin:0;min-width:84px">'+customModeOptions(r.mode)+'</select>'+
            '<button type="button" class="menu_button" data-yw-ctag-del="'+escapeAttr(r.tag)+'" aria-label="删除" style="width:auto;margin:0;padding:2px 8px">×</button>'+
            '</div>'
        ).join('')+'</div>'+
        '</div></details>';
}
export function bindContextControls(box,settings,bridge,save){
    if(!box)return;
    const inputs=Array.from(box.querySelectorAll('select[data-yw-context-key]'));
    const legacy=document.getElementById('kimi_reasoning_injector_mutter_omit_prompt');
    const cInput=box.querySelector('[data-yw-ctag-input]');
    const cMode=box.querySelector('[data-yw-ctag-mode]');
    const cAdd=box.querySelector('[data-yw-ctag-add]');
    const cErr=box.querySelector('[data-yw-ctag-err]');
    const cList=box.querySelector('[data-yw-ctag-list]');
    const showCustomErr=(msg)=>{
        if(!cErr)return;
        cErr.textContent=msg||'';
        cErr.style.display=msg?'block':'none';
    };
    const renderCustomList=()=>{
        if(!cList)return;
        const rules=normalizeCustomContextRules(settings.ywContextCustomTags);
        cList.innerHTML=rules.map(r=>
            '<div data-yw-ctag-row="'+escapeAttr(r.tag)+'" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:6px">'+
            '<code style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">&lt;'+escapeAttr(r.tag)+'&gt;</code>'+
            '<select data-yw-ctag-row-mode="'+escapeAttr(r.tag)+'" style="margin:0;min-width:84px">'+customModeOptions(r.mode)+'</select>'+
            '<button type="button" class="menu_button" data-yw-ctag-del="'+escapeAttr(r.tag)+'" aria-label="删除" style="width:auto;margin:0;padding:2px 8px">×</button>'+
            '</div>'
        ).join('');
    };
    const refresh=()=>{
        const active=bridge.contextKeys();
        const defaults=bridge.contextDefaults?.() || new Map();
        const missing=[];
        for(const [key,label] of contextRows){
            const el=inputs.find(n=>n.dataset.ywContextKey===key);
            const autoOpt=el?.querySelector('option[value="auto"]');
            if(autoOpt){
                const defLabel=defaults.get(key);
                autoOpt.textContent=defLabel ? ('跟随预设(' + defLabel + ')') : '跟随预设';
            }
            el.value=contextMode(settings.ywContext,key);
            el.disabled=!active.has(key);
            if(el.disabled)missing.push(label);
        }
        const override=active.has('mutter') && contextMode(settings.ywContext,'mutter')!=='auto';
        if(legacy){
            legacy.disabled=override;
            legacy.checked=override ? settings.ywContext.mutter==='omit' : !!settings.mutterOmitPrompt;
        }
        const hint=box.querySelector('[data-yw-context-note]');
        const activeCustomCount=normalizeCustomContextRules(settings.ywContextCustomTags).length;
        hint.textContent=!settings.enabled?'工具箱已关闭，当前使用酒馆原规则。':
            (!active.size?'没有检测到可接管的官方规则。':
            (missing.length?'当前缺少对应官方规则，暂不可用的项目有'+missing.join('、')+'。':'仅接管已识别的官方规则。')+
            (active.has('scene') && settings.ywContext?.scene==='omit'?'场记整块不发送，天气与题记也会省略。':'')+
            (override?'碎碎念的发送由此处控制。':''))+
            (activeCustomCount?'（另有 '+activeCustomCount+' 条自定义标签裁剪全局生效）':'');
        renderCustomList();
    };
    const addCustom=()=>{
        if(!cInput)return;
        const checked=normalizeCustomContextTag(cInput.value);
        if(!checked.ok){showCustomErr(checked.error);return;}
        const rules=normalizeCustomContextRules(settings.ywContextCustomTags);
        if(rules.some(r=>r.tag.toLowerCase()===checked.tag.toLowerCase())){
            showCustomErr(`已存在 <${checked.tag}>，可直接修改下方保留轮数`);
            return;
        }
        if(rules.length>=30){showCustomErr('最多添加 30 条自定义标签');return;}
        const mode=CUSTOM_TAG_MODES.includes(cMode?.value)?cMode.value:'omit';
        settings.ywContextCustomTags=[...rules,{tag:checked.tag,mode}];
        cInput.value='';
        showCustomErr('');
        renderCustomList();
        save();
    };
    cAdd?.addEventListener('click',addCustom);
    cInput?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addCustom();}});
    cList?.addEventListener('change',e=>{
        const tag=e.target?.dataset?.ywCtagRowMode;
        if(!tag)return;
        const mode=CUSTOM_TAG_MODES.includes(e.target.value)?e.target.value:'omit';
        settings.ywContextCustomTags=normalizeCustomContextRules(settings.ywContextCustomTags).map(r=>
            r.tag.toLowerCase()===tag.toLowerCase()?{...r,mode}:r);
        save();
    });
    cList?.addEventListener('click',e=>{
        const btn=e.target?.closest?.('[data-yw-ctag-del]');
        const tag=btn?.dataset?.ywCtagDel;
        if(!tag)return;
        settings.ywContextCustomTags=normalizeCustomContextRules(settings.ywContextCustomTags).filter(r=>
            r.tag.toLowerCase()!==tag.toLowerCase());
        showCustomErr('');
        renderCustomList();
        save();
    });
    box.addEventListener('toggle',()=>{if(box.open)refresh()});
    box.addEventListener('change',e=>{
        if(!inputs.includes(e.target))return;
        const k=e.target.dataset.ywContextKey,v=e.target.value;
        if(!bridge.contextKeys().has(k)||contextMode({[k]:v},k)!==v){refresh();return;}
        const next={...settings.ywContext};
        if((k==='theater1' || k==='theater2') && next.theater!==undefined){
            const sibling=k==='theater1'?'theater2':'theater1';
            if(next[sibling]===undefined)next[sibling]=next.theater;
            delete next.theater;
        }
        if(v==='auto')delete next[k];else next[k]=v;
        settings.ywContext=next;
        refresh();save();
    });
    box.querySelector('[data-yw-context-reset]').addEventListener('click',()=>{
        settings.ywContext={};refresh();save();
    });
    refresh();
    return refresh;
}

// Project only reads made by the host executor. Settings editors, serialization,
// script lists and third-party reads always receive the unmodified originals.
function ruleOverlay(deps,compatible,busy,tt){
    const {enabled,preference,digest}=deps;
    const managers=new Map();
    let globalHook;
    function execution(){
        const frames=new Error().stack?.split('\n')||[];
        const entry=frames.findIndex(l=>/\bgetScriptsByType\b/.test(l) && /\/extensions\/regex\/engine\.js/.test(l));
        return entry>=0 && entry<=5 && /\/extensions\/regex\/engine\.js/.test(frames[entry+1]) && frames.slice(entry+1,entry+8).some(l=>
            /\bgetRegexedString(?:BatchAsync)?\b/.test(l) && /\/extensions\/regex\/engine\.js/.test(l));
    }
    function project(input){
        if(busy() || !enabled() || !Array.isArray(input) || !input.length)return input;
        let hasOfficial=false;
        const plan=input.map(r=>{
            if(!r || typeof r.disabled!=='boolean')return;
            const type=identify(r,digest,true);
            if(!type)return;
            hasOfficial=true;
            const key=styleKeys.get(r.scriptName);
            if(!key || !['style','bang'].includes(type))return {type};
            return {key,type};
        });
        if(!hasOfficial || !execution())return input;
        const pref=preference(),flags=pref.ywCleaning||{};
        // A custom/reordered or partial marker chain must never be completed by
        // forcing only some of its steps on. A user's OFF always wins.
        const complete=new Set();
        for(const [key,chain] of Object.entries(chains)){
            if(flags[key]!=='on')continue;
            const slots=plan.flatMap((x,i)=>x?.key===key?[i]:[]);
            if(slots.length && slots.every((i,j)=>input[i].scriptName===chain[j%chain.length] &&
                (!j || j%chain.length===0 || i===slots[j-1]+1)) && slots.length%chain.length===0)complete.add(key);
        }
        const out=[];
        for(let i=0;i<input.length;i++){
            const r=input[i],meta=plan[i];
            if(!meta){out.push(r);continue;}
            if(meta.type==='context' && pref.ywContext){
                const slot=contextKey(r);
                if(slot){
                    const copy=contextRule(r,slot,pref.ywContext,tt);
                    if(copy!==undefined){
                        if(Array.isArray(copy))out.push(...copy);
                        else if(copy)out.push(copy);
                        continue;
                    }
                }
            }
            const {key}=meta;
            const mode=key && flags[key];
            if(key && (pref.ywCleanEnabled===false || mode==='off' ||
                (key==='shortShi' && mode!=='on' && pref.preserveShortShi===true)))continue;
            const on=mode==='on' && (!chains[key] || complete.has(key) || r.scriptName==='杀破折号（排除引号内）');
            if(r.disabled && !on)continue;
            out.push({...r,disabled:false,placement:r.placement.slice(),trimStrings:r.trimStrings.slice()});
        }
        return out;
    }
    function apply(input){
        try{return project(input);}catch{return input;}
    }
    function attach(pm){
        const key='readPresetExtensionField';
        if(!pm || managers.has(pm) || typeof pm[key]!=='function')return;
        const prev=pm[key],own=Object.getOwnPropertyDescriptor(pm,key);
        if(own && (!own.writable || own.get))return;
        function read(options){
            const original=prev.apply(this,arguments);
            if(options?.path!=='regex_scripts' || options.name!=null || managers.get(pm)?.read!==read)return original;
            return apply(original);
        }
        if(Reflect.defineProperty(pm,key,{value:read,writable:true,configurable:true,enumerable:own?.enumerable??false}))
            managers.set(pm,{read,own});
    }
    function sync(){
        const active=compatible && enabled();
        if(active){
            try{attach(deps.manager());}catch{}
        }else{
            for(const [pm,{read,own}] of managers){
                const key='readPresetExtensionField';
                if(pm[key]===read)own?Reflect.defineProperty(pm,key,own):Reflect.deleteProperty(pm,key);
            }
            managers.clear();
        }
        // Global imports live outside the preset manager. Install a reversible
        // view only when an explicit preference requires filtering global rules.
        const target=deps.hostSettings;
        const needed=active;
        const desc=Object.getOwnPropertyDescriptor(target,'regex');
        if(globalHook && desc?.get!==globalHook.get)globalHook=undefined;
        if(!needed && globalHook){
            Reflect.defineProperty(target,'regex',{...globalHook.desc,value:globalHook.value});
            globalHook=undefined;
        }
        if(needed && !globalHook && desc?.configurable && desc.writable && Array.isArray(desc.value)){
            const slot={desc,value:desc.value,get(){return globalHook===slot?apply(slot.value):slot.value;}};
            if(Reflect.defineProperty(target,'regex',{enumerable:desc.enumerable,configurable:true,
                get:slot.get,set(v){slot.value=v;}}))globalHook=slot;
        }
    }
    return {sync};
}

export function createRegexBridge(deps) {
    const {engine,digest,enabled}=deps,provider=engine.RegexProvider?.instance;
    const tt=typeof engine.getRegexedStringBatchAsync==='function';
    // Fingerprint the actual executor too. A future change to macro expansion,
    // callback syntax, TT gating or pause keys must fall back until re-audited.
    const hostTag=tt?'acfb8ba439f8cb741f59ee46dd1b4bd613fb574c9c7883773d525b0b95da627f':
        '9168a8781a25e9a08b25f7ee8786a74af67d49c64f5523dd14402ccc64954b43';
    let compatible=false;
    try{compatible=digest(Function.prototype.toString.call(engine.runRegexScript).replaceAll('\r\n','\n'))===hostTag;}catch{}
    const prefs=deps.preference;
    const overlay=ruleOverlay(deps,compatible,()=>reading,tt);
    const policies=compatible && !tt;
    const enabledHere=enabled;
    const allowed={allowedOnly:true};
    const list=k=>engine.getScriptsByType(engine.SCRIPT_TYPES[k],allowed);
    const read=()=>({rules:[...list('GLOBAL'),...list('PRESET')],scoped:list('SCOPED')});
    let frame,installed,prior,reading=false;
    const clear=()=>{frame=undefined;};
    const expectedBySource=new Map();
    let own,hook;

    function contextDefaults(){
        const map=new Map();
        const counts=new Map();
        if(!compatible || !installed || !enabled() || provider?.get!==hook || reading)return map;
        try{
            reading=true;
            const record=(k,short)=>{
                const nextCount=(counts.get(k)||0)+1;
                counts.set(k,nextCount);
                if(nextCount>1)map.set(k,'多条规则');
                else map.set(k,short);
            };
            for(const rule of [...list('GLOBAL'),...list('PRESET')]){
                const key=contextKey(rule);
                if(!key || identify(rule,digest,true)!=='context')continue;
                const short=contextDefaultShort(rule);
                if(key==='combined')combinedKeys.forEach(k=>record(k,short));
                else record(key,short);
            }
        }catch{return new Map();}
        finally{reading=false;}
        return map;
    }
    function contextKeys(){
        return new Set(contextDefaults().keys());
    }
    function before(text,ctx){
        clear();
        if(!installed||provider.get!==hook||!enabled()||ctx.isSystem||ctx.isReasoning||ctx.isUser)return text;
        try{
            reading=true;
            const {rules,scoped}=read();
            reading=false;
            const view=eligibleDisplay(ctx,deps,rules,scoped,text);
            const current=frame={ctx,view};
            queueMicrotask(()=>{if(frame===current)clear();});
        }catch{reading=false;clear();}
        return text;
    }
    function bind(formatter){
        if(!formatter.stage.BEFORE_REGEX)return;
        formatter.addHook(before,{stage:formatter.stage.BEFORE_REGEX,order:101});
        formatter.addHook(text=>{clear();return text;},{stage:formatter.stage.AFTER_REGEX,order:-1});
    }
    function safeContextMatcher(original) {
        const temp = new RegExp(original.source, original.flags);
        let lastText = null, ranges = [];
        temp.exec = function(text) {
            if (typeof text !== 'string') return RegExp.prototype.exec.call(this, text);
            if (text !== lastText) {
                lastText = text;
                ranges = scanLexicalProtected(text);
            }
            if (!ranges.length) return RegExp.prototype.exec.call(this, text);
            while (true) {
                const m = RegExp.prototype.exec.call(this, text);
                if (!m) return null;
                const s = m.index;
                let blocked = false;
                for (let i = 0; i < ranges.length; i++) {
                    if (ranges[i][1] <= s) continue;
                    if (ranges[i][0] > s) break;
                    // Allow combined's top-level HTML-comment branch while still protecting
                    // comments nested inside fenced code blocks / <pre> / <code>.
                    if (m[0].startsWith('<!--') && ranges[i][0] === s && text.startsWith('<!--', ranges[i][0])) {
                        break;
                    }
                    blocked = true;
                    this.lastIndex = Math.max(this.lastIndex, ranges[i][1]);
                    break;
                }
                if (!blocked) return m;
                if (!this.global && !this.sticky) return null;
            }
        };
        return temp;
    }
    function wrap(previous){
        return function get(pattern){
            const original=previous.apply(this,arguments);
            if(get!==hook || reading || !installed || !enabledHere() || !(original instanceof RegExp))return original;
            if(safeContextSources.has(pattern)){
                const stack=new Error().stack?.split('\n');
                if(stack && /\brunRegexScript\b/.test(stack[2]) && /\/extensions\/regex\/engine\.js/.test(stack[2])){
                    return safeContextMatcher(original);
                }
                return original;
            }
            if(!candidates.has(pattern))return original;
            const derived=deps.isBoundary(original);
            if(!derived && (Object.getPrototypeOf(original)!==RegExp.prototype ||
                Object.hasOwn(original,'exec') || Object.hasOwn(original,Symbol.replace)))return original;
            if(tt && !frame?.view?.has(pattern) && !pattern.startsWith('/(?<=<content>') && !pattern.startsWith('<mutter'))return original;
            reading=true;
            try{
                // Provider.get has no rule parameter. Require the actual synchronous
                // runRegexScript -> getRegexedString chain. Direct tests, timers,
                // formatter helpers, workers and opaque/minified stacks fall through.
                const stack=new Error().stack?.split('\n');
                if(!stack || !/\brunRegexScript\b/.test(stack[2]) ||
                   !/\/extensions\/regex\/engine\.js/.test(stack[2]) ||
                   !/\bgetRegexedString\b/.test(stack[tt?4:5]))return original;
                const source=read();
                const {rules,scoped}=source;
                let match,kind;
                for(const group of [rules,scoped])for(const rule of group){
                    if(!rule||rule.disabled)continue;
                    if(rule.substituteRegex!==0 && /[{}]|<(?:USER|BOT|CHAR|CHARIFNOTGROUP|GROUP)>/i.test(rule.findRegex))return original;
                    if(rule.findRegex!==pattern)continue;
                    if(group===scoped)return original;
                    const tag=identify(rule,digest);
                    if(!tag || (match && (tag!==kind || (tag!=='view' && rule.replaceString!==match.replaceString))))return original;
                    match=rule;kind=tag;
                }
                if(!match || kind==='context'||kind==='guard'||kind==='hide' || kind==='keep'||kind==='qyl')return original;
                let expected=expectedBySource.get(pattern);
                if(!expected){
                    expected=deps.compile(pattern);
                    if(expected)expectedBySource.set(pattern,expected);
                }
                if(!expected || (!derived && (expected.source!==original.source || expected.flags!==original.flags)))return original;
                if(derived && kind!=='view')return original;
                if(kind==='view'||kind==='mutter'){
                    
                    if(provider.get!==hook || !frame || !(kind==='mutter'?deps.mutter(frame.ctx):deps.active(frame.ctx)&&frame.view?.has(pattern)))return original;
                    const skip=new RegExp(expected.source,expected.flags);
                    skip.exec=()=>null;
                    return skip;
                }
                if(policies && kind==='style'){
                    const preserve=prefs().ywCleaning?.shortShi!=='on' && prefs().preserveShortShi && match.scriptName==="杀“是X…”单字";
                    const revise=prefs().reviseTone && pattern===toneSource;
                    if(preserve || revise){
                        const temp=new RegExp(original.source,original.flags);
                        temp[Symbol.replace]=text=>preserve?text:ywReviseTone(text);
                        return temp;
                    }
                }
                if(pattern===toneSource)return original;
                if(tt){
                    // gatedReplace iterates exec() and checks source/flags against
                    // paused script keys. Keep both stable and let TT expand captures.
                    if(kind!=='bang')return original;
                    const temp=new RegExp(original.source,original.flags);
                    const inner=/((“[^”]*”|「[^」]*」|『[^』]*』|（[^（）]*）|"[^"]*")|(?<![！？])(?=！(?![！？])))/gm;
                    let lastText,start,body;
                    temp.exec=function(text){
                        if(text!==lastText){
                            lastText=text;
                            const at=text.indexOf('<content>'),end=text.indexOf('</content>');
                            start=at+9;
                            body=at<0 || end<0 ? '' :
                                end<start || text.indexOf('<content>',start)>=0 || text.indexOf('</content>',end+10)>=0
                                ? null : text.slice(start,end);
                        }
                        if(body===null)return RegExp.prototype.exec.call(this,text);
                        inner.lastIndex=Math.max(0,this.lastIndex-start);
                        const m=inner.exec(body);
                        if(!m){this.lastIndex=0;return null;}
                        m.input=text;
                        m.index+=start;
                        this.lastIndex=start+inner.lastIndex;
                        return m;
                    };
                    return temp;
                }
                return styleMatcher(original,match,kind);
            }catch{return original;}
            finally{reading=false;}
        };
    }
    function sync(){
        clear();
        overlay.sync();
        if(!compatible || !provider || typeof provider.get!=='function' || !engine.getScriptsByType ||
            !['GLOBAL','PRESET','SCOPED'].every(k=>engine.SCRIPT_TYPES?.[k]!=null))return;
        if(enabledHere()){
            if(installed)return;
            // If a later plugin wraps our bridge, leave that chain intact.
            if(hook){installed=true;return;}
            prior=provider.get;
            own=Object.getOwnPropertyDescriptor(provider,'get');
            if(own && (!own.writable||own.get||own.set))return;
            hook=wrap(prior);
            try{installed=Reflect.set(provider,'get',hook)&&provider.get===hook;}
            catch{installed=false;}
            if(!installed)hook=undefined;
        }else{
            installed=false;
            if(hook && provider.get===hook){
                const ok=own?Reflect.defineProperty(provider,'get',own):Reflect.deleteProperty(provider,'get');
                if(ok)hook=prior=own=undefined;
            }
        }
    }
    return {bind,sync,contextKeys,contextDefaults,policies,compatible,state:()=>!enabled()?'off':!installed||provider.get!==hook?'fallback':tt?'sync':'active'};
}


export { ywReviseTone as cleanTone };
