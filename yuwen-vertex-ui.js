export const vertexSupportHealth = '/api/plugins/yuwen-vertex/health';
export const vertexSupportGenerate = '/api/plugins/yuwen-vertex/generate';

const LEGACY_VERTEX_MODEL_RE = /^gemini-4-(?:carbon|argon|hydrogen|neon)(?:-cyber-permissive)?$/i;
const SAFE_GEMINI_MODEL_RE = /^gemini-[a-z0-9._-]+$/i;
const NON_TEXT_OR_OLD_GEMINI_RE = /(?:^|[-_/])(?:image|tts|live|native-audio|embedding)(?:$|[-_/])|^gemini-(?:1\.\d+|2\.0)(?:-|$)/i;

export function isLegacyVertexSupportModel(model) {
    return LEGACY_VERTEX_MODEL_RE.test(String(model ?? '').trim());
}

export function isVertexSupportModel(model) {
    const s = String(model ?? '').trim();
    return SAFE_GEMINI_MODEL_RE.test(s) && !s.includes('..') && !NON_TEXT_OR_OLD_GEMINI_RE.test(s);
}

export function canUseVertexSupportRequest(request) {
    return request?.chat_completion_source === 'vertexai' && request.vertexai_auth_mode === 'full'
        && !request.reverse_proxy && isVertexSupportModel(request.model);
}

function encodeBase64(bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 4096) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 4096));
    }
    return btoa(binary);
}

export async function buildVertexInstallers(template, server, pagePort = null) {
    const marker = '/*YUWEN_SERVER_SOURCE*/null';
    if (template.split(marker).length !== 2 || !server.startsWith('// 余温工具箱 · ST Vertex support.')) {
        throw new Error('Incomplete Vertex support package');
    }
    const portMarker = '/*YUWEN_ST_PAGE_PORT*/null';
    if (template.split(portMarker).length !== 2) throw new Error('Incomplete Vertex installer');
    const port = Number.isInteger(pagePort) && pagePort > 0 && pagePort <= 65535 ? pagePort : null;
    const script = template.replace(marker, JSON.stringify(encodeBase64(new TextEncoder().encode(server))))
        .replace(portMarker, JSON.stringify(port));
    const delimiter = ':YUWEN_VERTEX_PAYLOAD';
    const payload = encodeBase64(new TextEncoder().encode(script));
    const windows = [
        '@echo off',
        'setlocal',
        'chcp 65001 >nul',
        'set "YUWEN_INSTALLER_FILE=%~f0"',
        'pushd "%~dp0"',
        'where node >nul 2>nul',
        'if errorlevel 1 (',
        '  echo Cannot find Node.js. Open this file on the computer running SillyTavern.',
        '  pause',
        '  exit /b 1',
        ')',
        'node -e "const p=require(\x27node:fs\x27).readFileSync(process.env.YUWEN_INSTALLER_FILE,\x27utf8\x27); const raw=p.split(/\\r?\\n:YUWEN_VERTEX_PAYLOAD\\r?\\n/)[1]; new Function(\x27require\x27,\x27process\x27,Buffer.from(raw.trim(),\x27base64\x27).toString(\x27utf8\x27))(require,process)"',
        'set "RESULT=%ERRORLEVEL%"',
        'popd',
        'if not defined YUWEN_INSTALLER_NO_PAUSE pause',
        'exit /b %RESULT%',
        delimiter,
        payload,
    ].join('\r\n');
    // Keep the one-line paste short on mobile. The installer stays entirely local.
    const gzip = typeof CompressionStream === 'function';
    const unpack = gzip ? 'require("node:zlib").gunzipSync(Buffer.from(process.argv[1],"base64"))'
        : 'Buffer.from(process.argv[1],"base64")';
    const launch = `new Function("require","process",${unpack}.toString("utf8"))(require,process)`;
    const stream = gzip ? new Blob([script]).stream().pipeThrough(new CompressionStream('gzip')) : null;
    const commandPayload = stream ? encodeBase64(new Uint8Array(await new Response(stream).arrayBuffer())) : payload;
    const terminal = `node -e '${launch}' '${commandPayload}'`;
    return { windows, terminal };
}

export async function loadVertexInstallers(fetchAsset = fetch) {
    const read = async name => {
        const url = new URL(name, import.meta.url);
        url.search = new URL(import.meta.url).search;
        const response = await fetchAsset(url);
        if (!response.ok) throw new Error('Could not load Vertex support package');
        return response.text();
    };
    const [template, server] = await Promise.all([read('yuwen-vertex-install.cjs'), read('yuwen-vertex-server.cjs')]);
    return buildVertexInstallers(template, server, Number(globalThis.location?.port) || null);
}
