// 余温工具箱 · ST Vertex support. Installed locally as a SillyTavern server plugin.
'use strict';

const http = require('node:http');
const path = require('node:path');
const { createHash, randomBytes } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { pipeline } = require('node:stream/promises');

const info = { id: 'yuwen-vertex', name: '余温 Vertex 支持', description: 'Vertex service account routing and Gemini 4 thinking levels' };
const protocol = 1;
const componentVersion = 5;
const textToolName = 'yuwen_reply_text';
const modelPattern = /^gemini-[a-z0-9._-]+$/i;
const excludedModelPattern = /(?:^|[-_/])(?:image|tts|live|native-audio|embedding)(?:$|[-_/])|^gemini-(?:1\.\d+|2\.0)(?:-|$)/i;
const regionPattern = /^(?:global|us|eu|[a-z]+(?:-[a-z]+)+[0-9]+)$/;

function readTarget(body) {
    if (body?.chat_completion_source !== 'vertexai' || body.vertexai_auth_mode !== 'full' || body.reverse_proxy) return null;
    const model = String(body.model ?? '').trim();
    const region = String(body.vertexai_region || 'us-central1');
    if (!modelPattern.test(model) || model.includes('..') || excludedModelPattern.test(model) || !regionPattern.test(region)) return null;
    const level = String(body.yw_gemini_thinking_level ?? '');
    return {
        model, region, stream: body.stream === true,
        level: ['MINIMAL', 'LOW', 'MEDIUM', 'HIGH', 'XHIGH'].includes(level) ? level : '',
        includeThoughts: body.include_reasoning === true,
        streamTextTool: body.yw_tool_text_stream === true,
    };
}

function googleUrl(target, project) {
    const region = target.region;
    const host = region === 'global' ? 'aiplatform.googleapis.com'
        : ['us', 'eu'].includes(region) ? 'aiplatform.' + region + '.rep.googleapis.com'
            : region + '-aiplatform.googleapis.com';
    const endpoint = target.stream ? 'streamGenerateContent?alt=sse' : 'generateContent';
    return 'https://' + host + '/v1/projects/' + encodeURIComponent(project)
        + '/locations/' + region + '/publishers/google/models/' + target.model + ':' + endpoint;
}

function isOnlyTextTool(tools) {
    if (!Array.isArray(tools) || tools.length !== 1 || !tools[0] || Object.keys(tools[0]).length !== 1) return false;
    const declarations = tools[0].function_declarations ?? tools[0].functionDeclarations;
    return Array.isArray(declarations) && declarations.length === 1 && declarations[0]?.name === textToolName;
}

function configureThinking(body, target) {
    const calling = body.toolConfig?.functionCallingConfig;
    if (target.stream && target.streamTextTool && calling?.mode === 'ANY'
        && Array.isArray(calling.allowedFunctionNames) && calling.allowedFunctionNames.length === 1
        && calling.allowedFunctionNames[0] === textToolName && isOnlyTextTool(body.tools)) {
        calling.streamFunctionCallArguments = true;
    }
    if (!body.generationConfig || typeof body.generationConfig !== 'object') body.generationConfig = {};
    const previous = body.generationConfig.thinkingConfig;
    const config = { ...previous, includeThoughts: target.includeThoughts };
    if (target.level) {
        delete config.thinkingBudget;
        config.thinkingLevel = target.level;
    } else if (!previous && !target.includeThoughts) return body;
    body.generationConfig.thinkingConfig = config;
    return body;
}

async function readNativeBody(request) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > 128 * 1024 * 1024) throw new Error('Request too large');
        chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function createRelay({ nativeRouter, fetch, readCredentials, clearCredentials, agent }) {
    const pending = new Map();
    const active = new Set();
    const relay = http.createServer(async (req, res) => {
        const token = String(req.url ?? '').split('/')[1];
        const job = /^[a-f0-9]{64}$/.test(token) ? pending.get(token) : undefined;
        const endpoint = job?.target.stream ? 'streamGenerateContent?alt=sse' : 'generateContent';
        if (req.method !== 'POST' || !job || req.headers.authorization !== 'Bearer ' + token
            || req.url !== '/' + token + '/v1/publishers/google/models/' + job.target.model + ':' + endpoint) {
            res.writeHead(404).end();
            return;
        }
        pending.delete(token);
        const { signal } = job.controller;
        res.once('close', () => job.controller.abort());
        try {
            const body = JSON.stringify(configureThinking(await readNativeBody(req), job.target));
            const getCredentials = () => readCredentials(job.directories, job.secretId, signal);
            const send = credentials => fetch(googleUrl(job.target, credentials.project), {
                method: 'POST', redirect: 'error', signal, agent,
                headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + credentials.accessToken },
                body,
            });
            let credentials = await getCredentials();
            if (signal.aborted) return;
            let upstream = await send(credentials);
            if (upstream.status === 401) {
                credentials.invalidate?.();
                if (credentials.cached && !signal.aborted) {
                    upstream.body?.destroy();
                    credentials = await getCredentials();
                    if (signal.aborted) return;
                    upstream = await send(credentials);
                    if (upstream.status === 401) credentials.invalidate?.();
                }
            }
            const type = upstream.headers.get('content-type') || 'application/json';
            res.writeHead(upstream.status, { 'Content-Type': type, 'Cache-Control': 'no-cache, no-transform' });
            await pipeline(upstream.body, res);
        } catch {
            if (signal.aborted) return;
            if (res.headersSent) res.destroy();
            else res.writeHead(502, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: { message: '余温 Vertex 连接失败，请检查酒馆里的服务账号和网络。' } }));
        } finally {
            job.release(false);
        }
    });

    async function start() {
        await new Promise((resolve, reject) => {
            relay.once('error', reject);
            relay.listen(0, '127.0.0.1', () => {
                relay.off('error', reject);
                resolve();
            });
        });
    }
    function register(router) {
        router.get('/health', (req, res) => {
            if (!req.user?.directories) return res.sendStatus(401);
            res.set('Cache-Control', 'no-store').json({ ok: true, component: info.id, protocol, multiRegion: true, componentVersion });
        });
        router.post('/generate', (req, res, next) => {
            if (!req.user?.directories) return res.sendStatus(401);
            const target = readTarget(req.body);
            if (!target) return res.status(400).json({ error: { message: '此连接无法使用余温 Vertex 支持。' } });
            if (active.size >= 64) return res.sendStatus(503);
            const token = randomBytes(32).toString('hex');
            const controller = new AbortController();
            let released = false;
            const release = (abortUpstream = false) => {
                if (!released) {
                    released = true;
                    pending.delete(token);
                    active.delete(controller);
                }
                if (abortUpstream) controller.abort();
            };
            active.add(controller);
            pending.set(token, { target, controller, release, directories: req.user.directories, secretId: req.body.secret_id ?? null });
            res.once('finish', () => release(false));
            res.once('error', () => release(true));
            res.once('close', () => release(!res.writableEnded));
            req.once('aborted', () => release(true));
            res.set('X-Yuwen-Vertex-Multiregion', '1');
            req.body = { ...req.body,
                reverse_proxy: 'http://127.0.0.1:' + relay.address().port + '/' + token,
                proxy_password: token,
            };
            try {
                const out = nativeRouter(req, res, next);
                if (out && typeof out.catch === 'function') out.catch(() => release(true));
                return out;
            } catch (error) {
                release(true);
                throw error;
            }
        });
    }
    function stop() {
        for (const controller of active) controller.abort();
        active.clear();
        pending.clear();
        clearCredentials?.();
        relay.closeAllConnections();
        return new Promise(resolve => relay.close(resolve));
    }
    return { start, stop, register };
}

async function createVertexProxy(url) {
    const parsed = new URL(url);
    if (!['http:', 'https:', 'socks:', 'socks4:', 'socks4a:', 'socks5:', 'socks5h:'].includes(parsed.protocol)) {
        throw new Error('Unsupported Vertex proxy protocol');
    }
    const { ProxyAgent } = await import('proxy-agent');
    return new ProxyAgent({ getProxyForUrl: () => url });
}

async function exchangeVertexToken(fetch, assertion, agent, signal) {
    const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST', redirect: 'error', agent, signal,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    });
    if (!response.ok) throw new Error('Google OAuth rejected the service account');
    const { access_token: accessToken, expires_in: expiresIn } = await response.json();
    if (typeof accessToken !== 'string' || !accessToken) throw new Error('Google OAuth returned no token');
    return { accessToken, expiresIn };
}

function createCredentialReader({ secrets, google, fetch, agent }) {
    const cache = new Map();
    const remove = (key, entry) => {
        if (cache.get(key) !== entry) return;
        clearTimeout(entry.timer);
        cache.delete(key);
    };
    const result = (key, entry, cached) => ({
        project: entry.project, accessToken: entry.accessToken, cached,
        invalidate: () => { if (key) remove(key, entry); },
    });
    async function readCredentials(directories, secretId, signal) {
        // Check the currently selected secret even on a hit. Removed and rotated keys cannot reuse the old entry.
        const json = secrets.readSecret(directories, secrets.SECRET_KEYS.VERTEXAI_SERVICE_ACCOUNT, secretId);
        if (typeof json !== 'string' || !json) throw new Error('Missing Vertex service account');
        const key = directories?.root ? createHash('sha256')
            .update(JSON.stringify([directories.root, secretId, json])).digest('hex') : '';
        const previous = cache.get(key);
        if (previous?.expiresAt > Date.now()) return result(key, previous, true);
        if (previous) remove(key, previous);

        const account = JSON.parse(json);
        const project = google.getProjectIdFromServiceAccount(account);
        const assertion = await google.generateJWTToken(account);
        const { accessToken, expiresIn } = await exchangeVertexToken(fetch, assertion, agent, signal);
        const lifetime = Number(expiresIn);
        const ttl = Math.min(lifetime, 3600) * 1000 - 60_000;
        const entry = { project, accessToken, expiresAt: Date.now() + ttl, timer: null };
        if (key && Number.isFinite(lifetime) && ttl > 0 && !signal.aborted) {
            const replaced = cache.get(key);
            if (replaced) remove(key, replaced);
            if (cache.size >= 128) {
                const [oldKey, oldEntry] = cache.entries().next().value;
                remove(oldKey, oldEntry);
            }
            entry.timer = setTimeout(() => remove(key, entry), ttl);
            entry.timer.unref();
            cache.set(key, entry);
        }
        return result(key, entry, false);
    }
    return {
        readCredentials,
        clearCredentials: () => { for (const [key, entry] of cache) remove(key, entry); },
    };
}

let component;
async function init(router) {
    const root = path.resolve(__dirname, '../..');
    const fromHost = relative => import(pathToFileURL(path.join(root, relative)).href);
    const [native, secrets, google, util, transport] = await Promise.all([
        fromHost('src/endpoints/backends/chat-completions.js'),
        fromHost('src/endpoints/secrets.js'),
        fromHost('src/endpoints/google.js'),
        fromHost('src/util.js'),
        import('node-fetch'),
    ]);
    if (typeof native.router !== 'function' || typeof secrets.readSecret !== 'function'
        || typeof google.generateJWTToken !== 'function' || typeof google.getProjectIdFromServiceAccount !== 'function'
        || !secrets.SECRET_KEYS?.VERTEXAI_SERVICE_ACCOUNT) throw new Error('This ST version cannot load 余温 Vertex support.');
    // Respect the host's existing Vertex-only proxy without changing its other routes.
    const proxy = util.getConfigValue('gemini.vertexProxyUrl', '', 'string');
    const agent = proxy ? await createVertexProxy(proxy) : undefined;
    const credentials = createCredentialReader({ secrets, google, fetch: transport.default, agent });
    component = createRelay({ nativeRouter: native.router, fetch: transport.default, agent, ...credentials });
    await component.start();
    component.register(router);
}
async function exit() { await component?.stop(); }

module.exports = { info, init, exit, createRelay };
