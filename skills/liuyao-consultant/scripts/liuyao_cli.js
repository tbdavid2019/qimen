#!/usr/bin/env node
/**
 * 六爻神卦純排盤 CLI 工具 (純 Node.js 零依賴離線實作)
 * 支援 --question, --category, --method (coins, dayan, datetime, manual), --lines, --datetime, --gender
 */

const _rt = (() => { const _fs = require('node:fs'), _path = require('node:path'), _os = require('node:os'); const _eh = process.env.QIMEN_FORTUNE_HOME || process.env.FORTUNE_HOME; const _c = [_path.join(__dirname, '../../_shared/runtime.js'), ...(_eh ? [_path.join(_eh, 'engine', 'skills/_shared/runtime.js'), _path.join(_eh, 'skills/_shared/runtime.js')] : []), _path.join(_os.homedir(), '.888qi-fortune', 'engine', 'skills/_shared/runtime.js')].find((p) => _fs.existsSync(p)); if (!_c) throw new Error('888qi-fortune runtime not found. Run: npx -y 888qi-fortune@latest install'); return require(_c); })();
const fs = require('fs');
const path = require('path');
const { calculateLiuyao } = _rt.requireLib('liuyao.js');
const { evaluateDecisionCombo } = _rt.requireLib('advanced-wisdom.js');

function parseArgs() {
    const args = process.argv.slice(2);
    const params = {
        method: 'coins',
        category: '綜合運勢'
    };

    let rawInline = null;

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--question' && args[i + 1]) {
            params.question = args[++i];
        } else if (arg === '--category' && args[i + 1]) {
            params.category = args[++i];
        } else if (arg === '--method' && args[i + 1]) {
            params.method = args[++i];
        } else if (arg === '--lines' && args[i + 1]) {
            const rawLines = args[++i];
            try {
                params.lines = JSON.parse(rawLines);
            } catch {
                if (typeof rawLines === 'string') {
                    // 支援 "789687" 或 "7,8,9,6,8,7"
                    params.lines = rawLines.includes(',')
                        ? rawLines.split(',').map(n => Number(n.trim())).filter(n => !isNaN(n))
                        : rawLines.split('').map(n => Number(n)).filter(n => !isNaN(n));
                }
            }
        } else if (arg === '--datetime' && args[i + 1]) {
            params.datetime = args[++i];
        } else if (arg === '--timezone' && args[i + 1]) {
            params.timezone = args[++i];
        } else if ((arg === '--timezoneOffset' || arg === '--timezone-offset') && args[i + 1]) {
            params.timezoneOffset = Number(args[++i]);
        } else if (arg === '--gender' || arg === '--sex') {
            if (args[i + 1]) params.gender = args[++i];
        } else if (arg === '--input' && args[i + 1]) {
            const raw = args[++i];
            try {
                const parsed = JSON.parse(raw);
                Object.assign(params, parsed);
            } catch {
                if (fs.existsSync(raw)) {
                    Object.assign(params, JSON.parse(fs.readFileSync(raw, 'utf-8')));
                }
            }
        } else if (!arg.startsWith('--')) {
            rawInline = arg;
        }
    }

    if (rawInline) {
        try {
            Object.assign(params, JSON.parse(rawInline));
        } catch {}
    }

    // 僅在未提供命令列參數且 stdin 非 TTY 時才嘗試讀取 stdin JSON，避免子行程無限阻塞
    if (!process.stdin.isTTY && args.length === 0) {
        try {
            const stdinBuf = fs.readFileSync(0, 'utf-8');
            if (stdinBuf && stdinBuf.trim().startsWith('{')) {
                Object.assign(params, JSON.parse(stdinBuf.trim()));
            }
        } catch {}
    }

    if (params.lines !== undefined) {
        if (Array.isArray(params.lines)) {
            params.lines = params.lines.join('');
        } else {
            params.lines = String(params.lines);
        }
    }

    params.gender = params.gender || params.sex || '男';
    return params;
}

function run() {
    try {
        const input = parseArgs();
        if (input.mode === 'combo' || input.method === 'combo' || input.combo === true) {
            const combo = evaluateDecisionCombo(input);
            console.log(JSON.stringify({ success: true, combo, ...combo }, null, 2));
            return;
        }
        const result = calculateLiuyao(input);
        console.log(JSON.stringify(result, null, 2));
    } catch (err) {
        console.error(JSON.stringify({ success: false, error: err.message }));
        process.exit(1);
    }
}

run();
