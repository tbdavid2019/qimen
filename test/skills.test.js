const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const http = require('node:http');
const os = require('node:os');
const { execFile, execSync } = require('node:child_process');
const { promisify } = require('node:util');

const run = promisify(execFile);
const root = path.join(__dirname, '..');
const skills = [
    ['qimen-consultant', 'ask_qimen.js'],
    ['meihua-consultant', 'ask_meihua.js'],
    ['tarot-consultant', 'ask_tarot.js'],
    ['fengshui-consultant', 'ask_fengshui.js'],
    ['bazi2-consultant', 'ask_bazi2.js'],
    ['ziwei-consultant', 'ask_ziwei.js'],
    ['yinyuan-consultant', 'ask_yinyuan.js'],
    ['answerbook-consultant', 'ask_answerbook.js'],
    ['liuyao-consultant', 'ask_liuyao.js'],
    ['name-analysis-consultant', 'ask_name_analysis.js']
];

test('所有服務都有 JavaScript Skill 與純線上薄型 HTTP 腳本（無離線計算腳本）', () => {
    for (const [skillName, scriptName] of skills) {
        const skillDir = path.join(root, 'skills', skillName);
        const skillPath = path.join(skillDir, 'SKILL.md');
        const scriptPath = path.join(skillDir, 'scripts', scriptName);
        assert.equal(fs.existsSync(skillPath), true, `${skillName} 缺少 SKILL.md`);
        assert.equal(fs.existsSync(scriptPath), true, `${skillName} 缺少 ${scriptName}`);

        const scriptFiles = fs.readdirSync(path.join(skillDir, 'scripts')).filter(f => f.endsWith('.js'));
        assert.deepEqual(scriptFiles, [scriptName], `${skillName} 應僅保留薄型 HTTP 腳本 ${scriptName}，不得殘留離線腳本`);

        const content = fs.readFileSync(skillPath, 'utf8');
        assert.match(content, new RegExp(`name:\\s*${skillName}`));
        assert.match(content, /description:\s*.+/);
        assert.match(content, /POST\s+\/api\//);
        assert.match(content, /npx -y 888qi-fortune@latest update --if-stale/, `${skillName} SKILL.md 缺少 update --if-stale 指引`);
    }
});

test('Skill 腳本皆為零依賴 Node.js 薄型 HTTP 轉發器（不使用 Python 或本地離線 lib/）', () => {
    for (const [skillName, scriptName] of skills) {
        const scriptPath = path.join(root, 'skills', skillName, 'scripts', scriptName);
        const content = fs.readFileSync(scriptPath, 'utf8');
        assert.doesNotMatch(content, /python|\.py\b/i, skillName);
        assert.doesNotMatch(content, /requireLib|lunar-javascript/i, `${skillName} 不得直接依賴本地離線計算核心`);
        assert.match(content, /fetch\(/, skillName);
    }
});

test('共用 Skill CLI 輸入解析器支援 JSON、旗標與位置參數', async () => {
    const { readCliInput } = require('../skills/_shared/cli-input');
    assert.deepEqual(
        await readCliInput(['{"question":"測試","date":"1990-05-15"}'], [], {}),
        { question: '測試', date: '1990-05-15' }
    );
    assert.deepEqual(
        await readCliInput(['--mode', 'zeri', '--zeri-year', '2026', '--allow-unknown-hour'], [], {}),
        { mode: 'zeri', zeriYear: '2026', allowUnknownHour: true }
    );
    assert.deepEqual(
        await readCliInput(['問題', 'number', '事業'], ['question', 'method', 'purpose'], {}),
        { question: '問題', method: 'number', purpose: '事業' }
    );
});

test('各薄型 HTTP 腳本正確路由至線上 API 端點（含 --chart-only 與專題模式）', async () => {
    const requests = [];
    const server = http.createServer((req, res) => {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            requests.push({ method: req.method, url: req.url, body: body ? JSON.parse(body) : null });
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ success: true, ok: true }));
        });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const env = { ...process.env, QIMEN_API_BASE_URL: baseUrl };

    try {
        await run(process.execPath, [
            path.join(root, 'skills/fengshui-consultant/scripts/ask_fengshui.js'),
            JSON.stringify({ mode: 'evaluate-layout', layoutObjects: { '南': ['door.main'] } })
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/liuyao-consultant/scripts/ask_liuyao.js'),
            '--method', 'combo', '--question', '轉職是否順利', '--category', '事業'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/liuyao-consultant/scripts/ask_liuyao.js'),
            '--mode', 'toss-coin'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/qimen-consultant/scripts/ask_qimen.js'),
            '--chart-only', '--mode', 'traditional', '--datetime', '2026-08-28 15:00:00', '--purpose', '事業'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/ziwei-consultant/scripts/ask_ziwei.js'),
            '--chart-only', '--date', '1990-05-15', '--time', '12:00', '--sex', '男'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/ziwei-consultant/scripts/ask_ziwei.js'),
            '--mode', 'domain', '--chart-only', '--date', '1990-05-15', '--topic', 'career', '--question', '問事業'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/bazi2-consultant/scripts/ask_bazi2.js'),
            '--mode', 'saju', '--chart-only', '--date', '1990-05-15', '--time', '12:00', '--sex', '男'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/tarot-consultant/scripts/ask_tarot.js'),
            '--mode', 'reading', '--spread', 'three', '--birth-date', '1981-08-11'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/name-analysis-consultant/scripts/ask_name_analysis.js'),
            '--generate', '--surname', '歐陽', '--given-name-length', '3', '--desired-elements', '["木","水"]', '--birth-sex', '女'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/meihua-consultant/scripts/ask_meihua.js'),
            '--chart-only', '--method', 'time', '--datetime', '2026-12-13 07:46'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/yinyuan-consultant/scripts/ask_yinyuan.js'),
            '--mode', 'zodiac', '--chart-only', '--first-year', '1990', '--second-year', '1991'
        ], { env });

        await run(process.execPath, [
            path.join(root, 'skills/fengshui-consultant/scripts/ask_fengshui.js'),
            '--mode', 'zeri', '--move-in', '2004', '--zeri-year', '2026', '--zeri-month', '9'
        ], { env });
    } finally {
        server.closeAllConnections?.();
        await new Promise(resolve => server.close(resolve));
    }

    assert.equal(requests[0].url, '/api/fengshui/evaluate-layout');
    assert.equal(requests[0].body.question, undefined);
    assert.equal(requests[1].url, '/api/combo/decision');
    assert.equal(requests[2].url, '/api/liuyao/toss-coin');
    assert.equal(requests[3].method, 'GET');
    assert.match(requests[3].url, /timePrecisionMode=traditional/);
    assert.equal(requests[4].url, '/api/ziwei/chart');
    assert.equal(requests[4].body.skipRecord, true);
    assert.equal(requests[5].url, '/api/ziwei/domain');
    assert.equal(requests[5].body.ai, false);
    assert.equal(requests[5].body.question, undefined);
    assert.equal(requests[6].url, '/api/saju/chart');
    assert.equal(requests[7].url, '/api/tarot/reading');
    assert.equal(requests[8].url, '/api/name-analysis/generate');
    assert.deepEqual(requests[8].body.desiredElements, ['木', '水']);
    assert.equal(requests[8].body.sex, '女');
    assert.equal(requests[8].body.givenNameLength, 3);
    assert.equal(requests[9].url, '/api/meihua/qigua');
    assert.equal(requests[10].url, '/api/yinyuan/reading');
    assert.equal(requests[11].url, '/api/fengshui/report');
    assert.equal(requests[11].body.moveInYear, '2004');
    assert.equal(requests[11].body.year, '2026');
    assert.equal(requests[11].body.month, '9');
});

test('888qi-fortune CLI 僅打包輕量線上 Skills（不打包離線 lib/data/lunar），安裝後可從外部目錄呼叫線上 API', async () => {
    const { syncBundle } = require('../scripts/sync-fortune-package');

    const bundleDir = syncBundle();
    assert.equal(fs.existsSync(path.join(bundleDir, 'lib')), false, '不應打包離線 lib/');
    assert.equal(fs.existsSync(path.join(bundleDir, 'data')), false, '不應打包離線 data/');
    assert.equal(fs.existsSync(path.join(bundleDir, 'skills/_shared/runtime.js')), true);

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), '888qi-fortune-test-'));
    const fortuneHome = path.join(tmpRoot, '.888qi-fortune');
    const agentSkillsDir = path.join(tmpRoot, 'agent-skills');
    const cliBin = path.join(root, 'packages/888qi-fortune/bin/888qi-fortune.js');

    const seenUrls = [];
    const server = http.createServer((req, res) => {
        seenUrls.push(req.url);
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ success: true, source: 'mock-online-api' }));
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const env = {
        ...process.env,
        QIMEN_FORTUNE_HOME: fortuneHome,
        QIMEN_API_BASE_URL: `http://127.0.0.1:${server.address().port}`
    };

    try {
        const installOut = execSync(
            `node "${cliBin}" install --dir "${agentSkillsDir}" --yes`,
            { encoding: 'utf-8', env, cwd: os.tmpdir() }
        );
        assert.match(installOut, /安裝完成/);
        assert.equal(fs.existsSync(path.join(agentSkillsDir, '_shared')), false, 'Agent skills 目錄不應污染 _shared 資料夾');
        assert.equal(fs.existsSync(path.join(agentSkillsDir, 'qimen-consultant/SKILL.md')), true);
        assert.equal(fs.existsSync(path.join(fortuneHome, 'engine/lib')), false, '不應安裝離線計算核心');

        // 脫離 repo 工作目錄執行安裝後的薄型 HTTP 腳本
        const { stdout: liuyaoOut } = await run(
            process.execPath,
            [path.join(agentSkillsDir, 'liuyao-consultant/scripts/ask_liuyao.js'), '--chart-only', '--lines', '789687'],
            { encoding: 'utf-8', env, cwd: os.tmpdir() }
        );
        assert.equal(JSON.parse(liuyaoOut).source, 'mock-online-api');
        assert.equal(seenUrls.includes('/api/liuyao'), true);

        const staleOut = execSync(
            `node "${cliBin}" update --if-stale`,
            { encoding: 'utf-8', env, cwd: os.tmpdir() }
        );
        assert.match(staleOut, /已為最新狀態/);

        const statusOut = execSync(`node "${cliBin}" status`, { encoding: 'utf-8', env, cwd: os.tmpdir() });
        assert.match(statusOut, /online API-first/);

        const statusJson = JSON.parse(execSync(`node "${cliBin}" ls --json`, { encoding: 'utf-8', env, cwd: os.tmpdir() }));
        assert.equal(statusJson.mode, 'online-api-first');
        assert.equal(statusJson.engineReady, true);
        assert.equal(statusJson.targets.length, 1);
        assert.equal(statusJson.targets[0].skillCount, 11);
        assert.ok(statusJson.skills.includes('fortune-router'));

        const removeJson = JSON.parse(execSync(`node "${cliBin}" remove --json`, { encoding: 'utf-8', env, cwd: os.tmpdir() }));
        assert.equal(removeJson.ok, true);
        assert.equal(fs.existsSync(path.join(agentSkillsDir, 'qimen-consultant')), false);
        assert.equal(fs.existsSync(fortuneHome), false);

        // P1 回歸：模擬 v1 離線安裝後以 --only 局部升級 v2，必須拒絕以免破壞其餘未升級之 v1 技能
        fs.mkdirSync(path.join(fortuneHome, 'engine', 'lib'), { recursive: true });
        fs.writeFileSync(path.join(fortuneHome, 'engine', 'lib', 'qimen.js'), '// v1 stub\n');
        fs.writeFileSync(path.join(fortuneHome, 'engine', 'VERSION'), '1.1.3\n');
        fs.writeFileSync(path.join(fortuneHome, 'install-manifest.json'), JSON.stringify({
            name: '888qi-fortune',
            version: '1.1.3',
            skills: ['qimen-consultant', 'ziwei-consultant'],
            targets: [agentSkillsDir]
        }));
        assert.throws(
            () => execSync(`node "${cliBin}" update --only qimen-consultant`, { encoding: 'utf-8', env, cwd: os.tmpdir(), stdio: 'pipe' }),
            /不可使用 --only 僅更新部分技能/
        );
    } finally {
        server.closeAllConnections?.();
        await new Promise(resolve => server.close(resolve));
        fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
});
