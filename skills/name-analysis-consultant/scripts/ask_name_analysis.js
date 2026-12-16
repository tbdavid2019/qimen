#!/usr/bin/env node

const _rt = (() => { const _fs = require('node:fs'), _path = require('node:path'), _os = require('node:os'); const _eh = process.env.QIMEN_FORTUNE_HOME || process.env.FORTUNE_HOME; const _c = [_path.join(__dirname, '../../_shared/runtime.js'), ...(_eh ? [_path.join(_eh, 'engine', 'skills/_shared/runtime.js'), _path.join(_eh, 'skills/_shared/runtime.js')] : []), _path.join(_os.homedir(), '.888qi-fortune', 'engine', 'skills/_shared/runtime.js')].find((p) => _fs.existsSync(p)); if (!_c) throw new Error('888qi-fortune runtime not found. Run: npx -y 888qi-fortune@latest install'); return require(_c); })();
const { readJsonOrStdin } = _rt;

function parseArrayFlag(value) {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
        try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) return parsed;
        } catch {}
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
}

async function readInput() {
    return readJsonOrStdin(process.argv.slice(2), [], {});
}

async function main() {
    const input = await readInput();
    const payload = { ...input };

    if (payload.desiredElements !== undefined) payload.desiredElements = parseArrayFlag(payload.desiredElements);
    if (payload.includeChars !== undefined) payload.includeChars = parseArrayFlag(payload.includeChars);
    if (payload.excludeChars !== undefined) payload.excludeChars = parseArrayFlag(payload.excludeChars);
    if (payload.birthSex && !payload.sex) payload.sex = payload.birthSex;
    if (payload.givenNameLength !== undefined) {
        const n = Number(payload.givenNameLength);
        if (Number.isFinite(n)) payload.givenNameLength = n;
    }
    if (payload.limit !== undefined) {
        const n = Number(payload.limit);
        if (Number.isFinite(n)) payload.limit = n;
    }

    const baseUrl = (process.env.QIMEN_API_BASE_URL || 'https://qi.david888.com').replace(/\/$/, '');
    let endpoint = payload.endpoint || '/api/name-analysis-question';
    if (!payload.endpoint) {
        if (payload.cezi === true || payload.mode === 'cezi') {
            endpoint = payload.ai === true ? '/api/name-analysis-question' : '/api/name-analysis/cezi';
            payload.mode = 'cezi';
        } else if (payload.verify === true || (payload.mode === 'verify' && (payload.chartOnly === true || !payload.question))) {
            endpoint = '/api/name-analysis/verify';
        } else if (payload.generate === true || (payload.mode === 'generate' && (payload.chartOnly === true || !payload.question))) {
            endpoint = '/api/name-analysis/generate';
        }
    }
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
