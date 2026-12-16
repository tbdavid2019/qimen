#!/usr/bin/env node

/**
 * ask_liuyao.js
 * Online API-first CLI script for Liu Yao Divination (六爻神卦 / 京房納甲) & Decision Combo Skill
 * Usage:
 *   node ask_liuyao.js --question "今年投資運勢" --method coins --category "財運"
 *   node ask_liuyao.js --question "何時有轉機" --lines 789687 --chart-only
 *   node ask_liuyao.js --method combo --question "下個月轉職是否順利？" --category "事業" --datetime "2026-12-13 07:46"
 *   node ask_liuyao.js --mode toss-coin
 */

const _rt = (() => { const _fs = require('node:fs'), _path = require('node:path'), _os = require('node:os'); const _eh = process.env.QIMEN_FORTUNE_HOME || process.env.FORTUNE_HOME; const _c = [_path.join(__dirname, '../../_shared/runtime.js'), ...(_eh ? [_path.join(_eh, 'engine', 'skills/_shared/runtime.js'), _path.join(_eh, 'skills/_shared/runtime.js')] : []), _path.join(_os.homedir(), '.888qi-fortune', 'engine', 'skills/_shared/runtime.js')].find((p) => _fs.existsSync(p)); if (!_c) throw new Error('888qi-fortune runtime not found. Run: npx -y 888qi-fortune@latest install'); return require(_c); })();
const { readJsonOrStdin } = _rt;

async function readInput() {
    const parsed = await readJsonOrStdin(
        process.argv.slice(2),
        ['question', 'method', 'category'],
        { method: 'coins', category: '綜合運勢' }
    );
    if (parsed.sex && !parsed.gender) parsed.gender = parsed.sex;
    return parsed;
}

async function main() {
    const input = await readInput();
    const baseUrl = (process.env.QIMEN_API_BASE_URL || 'https://qi.david888.com').replace(/\/$/, '');

    let endpoint = '/api/liuyao-question';
    if (input.mode === 'toss-coin' || input.method === 'toss-coin') {
        endpoint = '/api/liuyao/toss-coin';
    } else if (input.mode === 'cast-dayan' || input.method === 'cast-dayan') {
        endpoint = '/api/liuyao/cast-dayan';
    } else if (input.mode === 'combo' || input.method === 'combo' || input.combo === true) {
        endpoint = '/api/combo/decision';
    } else if (input.chartOnly === true || input.mode === 'chart' || !input.question) {
        if (!input.question && !input.lines && input.method === 'manual') {
            process.stderr.write('Error: question or lines is required\nUsage: node ask_liuyao.js <question|json>\n');
            process.exitCode = 1;
            return;
        }
        endpoint = '/api/liuyao';
    }

    const response = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input)
    });
    const body = await response.json();
    process.stdout.write(`${JSON.stringify(body, null, 2)}\n`);
    if (!response.ok || body.success === false) process.exitCode = 1;
}

main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
});
