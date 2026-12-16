#!/usr/bin/env node

/**
 * ask_meihua.js
 * Online API-first CLI script for Meihua Yishu Consultant Skill
 * Usage:
 *   node ask_meihua.js --chart-only --method time --datetime "2026-12-13 07:46"
 *   node ask_meihua.js --question "明天面試順利嗎？" --method time --purpose "事業"
 *   node ask_meihua.js --question "投資計畫如何？" --method text --text "吉祥如意"
 */

const _rt = (() => { const _fs = require('node:fs'), _path = require('node:path'), _os = require('node:os'); const _eh = process.env.QIMEN_FORTUNE_HOME || process.env.FORTUNE_HOME; const _c = [_path.join(__dirname, '../../_shared/runtime.js'), ...(_eh ? [_path.join(_eh, 'engine', 'skills/_shared/runtime.js'), _path.join(_eh, 'skills/_shared/runtime.js')] : []), _path.join(_os.homedir(), '.888qi-fortune', 'engine', 'skills/_shared/runtime.js')].find((p) => _fs.existsSync(p)); if (!_c) throw new Error('888qi-fortune runtime not found. Run: npx -y 888qi-fortune@latest install'); return require(_c); })();
const { readJsonOrStdin } = _rt;

async function readInput() {
    return readJsonOrStdin(process.argv.slice(2), ['question', 'method', 'purpose'], { method: 'time', purpose: '綜合' });
}

async function main() {
    const input = await readInput();
    const baseUrl = (process.env.QIMEN_API_BASE_URL || 'https://qi.david888.com').replace(/\/$/, '');
    const isChartOnly = input.chartOnly === true || input.mode === 'chart' || !input.question;
    const endpoint = isChartOnly ? '/api/meihua/qigua' : '/api/meihua-question';

    const payload = { ...input };
    delete payload.chartOnly;
    if (isChartOnly) delete payload.question;

    const response = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const body = await response.json();
    process.stdout.write(`${JSON.stringify(body, null, 2)}\n`);
    if (!response.ok || body.success === false) process.exitCode = 1;
}

main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
});
