// This template is bundled into the local installer downloaded from 余温工具箱.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');
const { randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { createInterface } = require('node:readline/promises');
const encodedServer = /*YUWEN_SERVER_SOURCE*/null;
const pagePort = /*YUWEN_ST_PAGE_PORT*/null;

function hostExists(dir) {
    try {
        if (!fs.existsSync(path.join(dir, 'src/plugin-loader.js'))
            || !fs.existsSync(path.join(dir, 'src/endpoints/backends/chat-completions.js'))) return false;
        const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
        return pkg.name === 'sillytavern';
    } catch { return false; }
}

function readWindowsHostClues(port) {
    const lines = [
        '[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)',
        "$drives = @([IO.DriveInfo]::GetDrives() | Where-Object { $_.DriveType -eq 'Fixed' -and $_.IsReady } | ForEach-Object { $_.RootDirectory.FullName })",
        '$commands = @()',
    ];
    if (Number.isInteger(port) && port > 0 && port <= 65535) lines.push(
        '$ports = @(' + port + ')',
        "$owners = @(Get-NetTCPConnection -LocalPort $ports -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique -First 4)",
        'foreach ($owner in $owners) {',
        '  $processId = $owner',
        '  for ($i = 0; $i -lt 4 -and $processId; $i++) {',
        '    $entry = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction SilentlyContinue',
        '    if (!$entry) { break }',
        "    if ($i -eq 0 -and $entry.Name -notmatch '^node(?:\\.exe)?$') { break }",
        '    if ($entry.CommandLine) { $commands += [string]$entry.CommandLine }',
        '    $processId = $entry.ParentProcessId',
        '  }',
        '}',
    );
    lines.push('@{ drives = $drives; commands = $commands } | ConvertTo-Json -Compress');
    const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', lines.join('\n')], {
        encoding: 'utf8', windowsHide: true, timeout: 6000, maxBuffer: 256 * 1024,
    });
    try {
        const clues = JSON.parse(result.stdout || '{}');
        return { drives: Array.isArray(clues.drives) ? clues.drives : [], commands: Array.isArray(clues.commands) ? clues.commands : [] };
    } catch { return { drives: [], commands: [] }; }
}

function pathsFromStartCommands(commands) {
    const scriptPath = /([A-Z]:[\\/][^"\r\n]*?[\\/](?:Start\.bat|server\.js))(?=["'\s]|$)/gi;
    return commands.flatMap(command => [...command.matchAll(scriptPath)].map(match => path.dirname(match[1])));
}

function uniqueStHosts(dirs) {
    const hosts = new Map();
    for (const dir of dirs) {
        if (!hostExists(dir)) continue;
        try {
            const real = fs.realpathSync(dir);
            hosts.set(process.platform === 'win32' ? real.toLowerCase() : real, real);
        } catch { /* An inaccessible directory cannot be used. */ }
    }
    return [...hosts.values()];
}

function namedStFolders(dir) {
    const nameLooksLikeSt = /silly[\s_-]*tavern|酒馆|^(?:st|tavern)(?:[-_\d]|$)/i;
    try {
        return fs.readdirSync(dir, { withFileTypes: true })
            .filter(entry => entry.isDirectory() && nameLooksLikeSt.test(entry.name))
            .map(entry => path.join(dir, entry.name));
    } catch { return []; }
}

function configuredPort(dir) {
    try {
        const config = fs.readFileSync(path.join(dir, 'config.yaml'), 'utf8');
        return Number(/^port:[ \t]*["']?(\d+)["']?(?:[ \t]|$)/m.exec(config)?.[1]) || null;
    } catch { return null; }
}

function launchOption(args, name) {
    const option = '--' + name;
    const i = args.findIndex(arg => arg === option || arg.startsWith(option + '='));
    if (i === -1) return '';
    return args[i] === option ? args[i + 1] || '' : args[i].slice(option.length + 1);
}

function unixHostInfo(root, config = path.join(root, 'config.yaml'), launchPort = '') {
    if (!fs.existsSync(config)) return null;
    let port = Number(launchPort);
    if (!port) {
        try {
            const yaml = createRequire(path.join(root, 'package.json'))('yaml');
            port = Number(yaml.parse(fs.readFileSync(config, 'utf8'))?.port ?? 8000);
        } catch { port = 0; }
    }
    return { root, config, port };
}

function runningUnixHosts() {
    const hosts = new Map();
    let entries;
    try { entries = fs.readdirSync('/proc'); } catch { return hosts; }
    for (const pid of entries.filter(name => /^\d+$/.test(name))) {
        const proc = '/proc/' + pid;
        try {
            if (fs.statSync(proc).uid !== process.getuid()) continue;
            const [exe, ...args] = fs.readFileSync(proc + '/cmdline', 'utf8').split('\0');
            if (!/^node(?:js)?$/.test(path.basename(exe))) continue;
            const server = args.find(arg => path.basename(arg) === 'server.js');
            if (!server) continue;
            const cwd = fs.readlinkSync(proc + '/cwd');
            const found = [path.dirname(path.resolve(cwd, server)), cwd].find(hostExists);
            if (!found) continue;
            const root = fs.realpathSync(found);
            const config = path.resolve(cwd, launchOption(args, 'configPath') || path.join(root, 'config.yaml'));
            const host = unixHostInfo(root, config, launchOption(args, 'port'));
            if (host) hosts.set(config, host);
        } catch { /* Android may restrict access to procfs, or a process may have exited. */ }
    }
    return hosts;
}

function findUnixFolders() {
    const home = os.homedir();
    // Check the standard path even when the parent directory cannot be listed.
    const roots = [path.join(home, 'SillyTavern')];
    for (let dir = process.cwd(); dir !== path.dirname(dir); dir = path.dirname(dir)) roots.push(dir);
    const queue = [{ dir: home, depth: 0 }];
    for (let i = 0; i < queue.length; i++) {
        const { dir, depth } = queue[i];
        if (hostExists(dir)) { roots.push(dir); continue; }
        if (depth >= 5) continue;
        try {
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                if (queue.length >= 1600) break;
                if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
                queue.push({ dir: path.join(dir, entry.name), depth: depth + 1 });
            }
        } catch { /* Leave inaccessible folders alone. */ }
    }
    return uniqueStHosts(roots);
}

function unixHostFromAnswer(answer) {
    let folder = answer.replace(/^.*?\bServer directory:\s*/i, '').trim()
        .replace(/^(['"])(.*)\1$/, '$2');
    if (folder.startsWith('~/')) folder = path.join(os.homedir(), folder.slice(2));
    if (!path.isAbsolute(folder)) return null;
    const [root] = uniqueStHosts([folder]);
    return root ? unixHostInfo(root) : null;
}

async function chooseUnixHost(hosts, reason) {
    if (!process.stdin.isTTY) throw new Error(reason + ' 请在 Termux 的输入界面粘贴命令重试。');
    console.log(reason);
    hosts.forEach(({ root, config, port }, index) => {
        const label = config === path.join(root, 'config.yaml') ? root : config;
        console.log(`  ${index + 1}. ${label}${port ? '（端口 ' + port + '）' : ''}`);
    });
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    try {
        const prompt = hosts.length
            ? '输入编号或粘贴酒馆的实际目录，按回车。直接回车取消：'
            : '粘贴酒馆启动日志里 Server directory: 后面的路径，按回车。直接回车取消：';
        const answer = (await terminal.question(prompt)).trim();
        if (!answer) throw new Error('安装已取消。');
        if (hosts.length && /^\d+$/.test(answer)) {
            if (hosts[Number(answer) - 1]) return hosts[Number(answer) - 1];
            throw new Error('编号不在列表里，请重新粘贴安装命令再选一次。');
        }
        const host = unixHostFromAnswer(answer);
        if (host) return host;
        throw new Error('这个目录没有找到可安装的 ST。请先用平常的方式启动酒馆，再复制启动日志中的目录。');
    } finally { terminal.close(); }
}

async function pickUnixHost() {
    const active = runningUnixHosts();
    const matchesPage = host => pagePort === null || host.port === pagePort;
    const direct = [...active.values()].filter(matchesPage);
    if (direct.length === 1) return direct[0];
    if (direct.length > 1) return chooseUnixHost(direct, '找到多个正在运行的 ST，请选你正在用的那个。');
    const runningRoots = new Set([...active.values()].map(host => host.root));
    for (const root of findUnixFolders()) {
        // A running copy may use an explicit port or config.
        if (runningRoots.has(root)) continue;
        const host = unixHostInfo(root);
        if (host) active.set(host.config, host);
    }
    const all = [...active.values()];
    const matching = all.filter(matchesPage);
    if (matching.length === 1) return matching[0];
    if (matching.length > 1) return chooseUnixHost(matching, '找到多份 ST，请选你正在用的那份。');
    if (all.length) return chooseUnixHost(all, '找到 ST，但端口和浏览器不一样。请确认要安装哪份。');
    return chooseUnixHost([], '找不到本机 ST。如果酒馆还没开，请先启动，再新开一个 Termux 会话粘贴安装命令。');
}

async function pickHost() {
    const explicit = process.env.YUWEN_ST_FOLDER;
    if (explicit) return { root: path.resolve(explicit) };
    if (process.platform !== 'win32') return pickUnixHost();

    const clues = readWindowsHostClues(pagePort);
    const active = uniqueStHosts(pathsFromStartCommands(clues.commands));
    if (active.length === 1) return { root: active[0] };

    for (let dir = process.cwd(); ; dir = path.dirname(dir)) {
        if (hostExists(dir)) return { root: dir };
        if (path.dirname(dir) === dir) break;
    }
    const home = os.homedir();
    const usual = [home, path.join(home, 'Downloads'), path.join(home, 'Desktop')];
    const driveRoots = clues.drives.length ? clues.drives : [path.parse(process.cwd()).root];
    const candidates = uniqueStHosts([...usual, ...driveRoots].flatMap(namedStFolders));
    if (pagePort !== null) {
        const matching = candidates.filter(dir => configuredPort(dir) === pagePort);
        if (matching.length === 1) return { root: matching[0] };
    } else if (candidates.length === 1) return { root: candidates[0] };
    const dialog = spawnSync('powershell.exe', ['-NoProfile', '-STA', '-Command',
        '[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); Add-Type -AssemblyName System.Windows.Forms; $d=New-Object System.Windows.Forms.FolderBrowserDialog; $d.Description="Select the SillyTavern folder (where Start.bat is)"; $d.ShowNewFolderButton=$false; if($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK){[Console]::WriteLine($d.SelectedPath)}',
    ], { encoding: 'utf8' });
    return { root: dialog.stdout?.trim() || '' };
}

function writeAtomic(file, bytes) {
    const temporary = file + '.' + randomUUID() + '.tmp';
    try {
        fs.writeFileSync(temporary, bytes, { flag: 'wx', mode: 0o600 });
        fs.renameSync(temporary, file);
    } finally {
        if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    }
}

function checkPath(file, description) {
    try {
        if (fs.lstatSync(file).isSymbolicLink()) throw new Error(description + '是链接，请选择实际的 ST 文件夹。');
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
}

function showRestartGuide(root, config) {
    if (process.platform === 'android' || process.env.TERMUX_VERSION) {
        console.log('切回原本运行酒馆的 Termux 会话。按 Ctrl+C 停止（可按住音量减键再按 C），再用原来的启动命令打开酒馆（通常按 ↑、回车）。');
        if (config === path.join(root, 'config.yaml') && fs.existsSync(path.join(root, 'start.sh'))) {
            const quoted = "'" + root.replaceAll("'", "'\\''") + "'";
            console.log('也可以复制下面这行来启动：\ncd ' + quoted + ' && bash start.sh');
        }
        console.log('酒馆启动后，回到浏览器刷新页面。');
    } else {
        console.log('重启 ST、刷新酒馆，再打开余温工具箱。原有 Vertex JSON 可以继续用。');
    }
}

function install({ root, config }) {
    if (!root || !hostExists(root)) throw new Error('没有找到 ST。请选有 Start.bat 或 start.sh 的酒馆文件夹。');
    root = fs.realpathSync(root);
    const yaml = createRequire(path.join(root, 'package.json'))('yaml');
    const configPath = config || path.join(root, 'config.yaml');
    const plugins = path.join(root, 'plugins');
    const folder = path.join(plugins, 'yuwen-vertex');
    const destination = path.join(folder, 'index.cjs');
    for (const file of [configPath, plugins, folder, destination]) checkPath(file, file === configPath ? '酒馆配置' : '插件目录');
    const source = Buffer.from(encodedServer || '', 'base64');
    const marker = '// 余温工具箱 · ST Vertex support.';
    if (!source.toString('utf8').startsWith(marker)) throw new Error('安装文件不完整，请从余温工具箱重新下载。');
    const existing = fs.existsSync(destination) ? fs.readFileSync(destination) : null;
    if (existing && !existing.toString('utf8').startsWith(marker)) throw new Error('发现同名文件，请保留现有文件并联系服主。');
    if (fs.existsSync(folder) && fs.readdirSync(folder).some(name => name !== 'index.cjs')) throw new Error('发现同名组件，请联系服主检查。');
    if (!fs.existsSync(configPath)) throw new Error('请先正常启动过一次这份 ST，再安装余温 Vertex 支持。');

    const current = fs.readFileSync(configPath, 'utf8');
    const document = yaml.parseDocument(current);
    if (document.errors.length || !yaml.isMap(document.contents)) throw new Error('酒馆配置无法读取，安装已停止。');
    const enabled = document.get('enableServerPlugins') === true;
    if (enabled && existing?.equals(source)) {
        console.log('余温 Vertex 支持已经安装。如果酒馆仍显示待安装，请按下面的步骤重启。');
        showRestartGuide(root, configPath);
        return;
    }
    if (!enabled) document.set('enableServerPlugins', true);
    const next = current.includes('\r\n') ? document.toString().replace(/\n/g, '\r\n') : document.toString();
    const backup = fs.mkdtempSync(path.join(root, '.yuwen-vertex-backup-'));
    fs.copyFileSync(configPath, path.join(backup, 'config.yaml'));
    if (existing) fs.writeFileSync(path.join(backup, 'index.cjs'), existing);
    fs.mkdirSync(folder, { recursive: true });
    let installed = false;
    try {
        writeAtomic(destination, source);
        installed = true;
        if (!enabled) writeAtomic(configPath, next);
    } catch (error) {
        if (installed && existing) writeAtomic(destination, existing);
        else if (installed) fs.unlinkSync(destination);
        throw error;
    }
    console.log((existing ? '已更新到 ' : '已安装到 ') + root);
    showRestartGuide(root, configPath);
}

async function main() {
    try {
        if (Number(process.versions.node.split('.')[0]) < 18) throw new Error('这里需要 ST 正在使用的 Node.js 环境。');
        install(await pickHost());
    } catch (error) {
        console.error('余温 Vertex 未安装：' + error.message);
        process.exitCode = 1;
    }
}
void main();
