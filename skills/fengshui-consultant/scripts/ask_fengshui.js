#!/usr/bin/env node

const _rt = (() => { const _fs = require('node:fs'), _path = require('node:path'), _os = require('node:os'); const _eh = process.env.QIMEN_FORTUNE_HOME || process.env.FORTUNE_HOME; const _c = [_path.join(__dirname, '../../_shared/runtime.js'), ...(_eh ? [_path.join(_eh, 'engine', 'skills/_shared/runtime.js'), _path.join(_eh, 'skills/_shared/runtime.js')] : []), _path.join(_os.homedir(), '.888qi-fortune', 'engine', 'skills/_shared/runtime.js')].find((p) => _fs.existsSync(p)); if (!_c) throw new Error('888qi-fortune runtime not found. Run: npx -y 888qi-fortune@latest install'); return require(_c); })();
const { readJsonOrStdin } = _rt;

async function readInput() {
    return readJsonOrStdin(process.argv.slice(2), [], {});
}

async function main() {
    const input = await readInput();
    if (input.moveIn !== undefined && input.moveInYear === undefined) {
        input.moveInYear = input.moveIn;
        delete input.moveIn;
    }
    if (input.sha !== undefined && input.shaType === undefined) {
        input.shaType = input.sha;
        delete input.sha;
    }
    if (input.zeriYear !== undefined && input.year === undefined) {
        input.year = input.zeriYear;
    }
    if (input.zeriMonth !== undefined && input.month === undefined) {
        input.month = input.zeriMonth;
    }
    if (typeof input.layout === 'string' && input.layoutObjects === undefined) {
        try { input.layoutObjects = JSON.parse(input.layout); } catch { input.layoutObjects = input.layout; }
        delete input.layout;
    }
    if (typeof input.layoutObjects === 'string') {
        try { input.layoutObjects = JSON.parse(input.layoutObjects); } catch {}
    }
    if (typeof input.entryPath === 'string') {
        try { input.entryPath = JSON.parse(input.entryPath); } catch { input.entryPath = input.entryPath.split(',').map(value => value.trim()).filter(Boolean); }
    }

    const baseUrl = (process.env.QIMEN_API_BASE_URL || 'https://qi.david888.com').replace(/\/$/, '');
    let endpoint = '/api/fengshui-question';
    if (input.mode === 'evaluate-layout') {
        endpoint = '/api/fengshui/evaluate-layout';
        delete input.question;
    } else if (input.mode === 'luantou') {
        endpoint = '/api/fengshui/luantou';
    } else if (input.mode === 'men-zhu-zao') {
        endpoint = '/api/fengshui/men-zhu-zao';
    } else if (input.mode === 'qimen-zeri' || input.mode === 'zeri-search') {
        endpoint = '/api/zeri/search';
    } else if (input.chartOnly === true || !input.question) {
        endpoint = '/api/fengshui/report';
    }

    const payload = { ...input };
    delete payload.chartOnly;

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
