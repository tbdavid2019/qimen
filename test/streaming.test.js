const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const axios = require('axios');
const LLMAnalysisService = require('../lib/llm-analysis');
const LLMStreamClient = require('../public/js/llm-stream');

test('streamLLMWithHistory 可正確重組跨 chunk 的多位元組中文 UTF-8 SSE 資料並觸發模型備援', async () => {
    const originalPost = axios.post;
    const calls = [];

    axios.post = async (url, payload, options) => {
        calls.push({ url, payload, options });
        if (payload.model === 'bad-model') {
            throw new Error('upstream 503');
        }

        const stream = new PassThrough();
        process.nextTick(() => {
            const cjkText = '吉凶';
            const part1 = Buffer.from(`: keepalive\n\ndata: {"choices":[{"delta":{"content":"`);
            const fullCharBuf = Buffer.from(cjkText, 'utf8');
            // 故意從 3-byte 中文字中間切斷
            const splitA = fullCharBuf.subarray(0, 2);
            const splitB = fullCharBuf.subarray(2);
            const part2 = Buffer.from(`"},"finish_reason":null}]}\n\ndata: {"choices":[{"delta":{"content":"已定"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n`);

            stream.write(Buffer.concat([part1, splitA]));
            setTimeout(() => {
                stream.write(Buffer.concat([splitB, part2]));
                stream.end();
            }, 10);
        });
        return { status: 200, data: stream };
    };

    try {
        const svc = new LLMAnalysisService({
            provider: 'openai',
            apiKey: 'sk-test',
            models: ['bad-model', 'good-model']
        });

        const deltas = [];
        const result = await svc.streamLLMWithHistory('測試問題', [], '系統提示', {
            onDelta: (delta) => deltas.push(delta)
        });

        assert.equal(calls.length, 2);
        assert.equal(calls[1].payload.stream, true);
        assert.equal(calls[1].options.responseType, 'stream');
        assert.equal(result.model, 'good-model');
        assert.equal(result.content, '吉凶已定');
        assert.equal(result.finishReason, 'stop');
        assert.deepEqual(deltas, ['吉凶', '已定']);
    } finally {
        axios.post = originalPost;
    }
});

test('streamLLMWithHistory 支援 Anthropic SSE 事件格式', async () => {
    const originalPost = axios.post;
    axios.post = async (_url, payload) => {
        assert.equal(payload.stream, true);
        const stream = new PassThrough();
        process.nextTick(() => {
            stream.write('event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"紫微"}}\n\n');
            stream.write('event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"照命"}}\n\n');
            stream.write('event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn"}}\n\n');
            stream.write('event: message_stop\ndata: {"type":"message_stop"}\n\n');
            stream.end();
        });
        return { status: 200, data: stream };
    };

    try {
        const svc = new LLMAnalysisService({
            provider: 'anthropic',
            apiKey: 'sk-ant-test',
            model: 'claude-sonnet-4@20250514'
        });
        const deltas = [];
        const result = await svc.streamLLMWithHistory('測試', [], null, {
            onDelta: (delta) => deltas.push(delta)
        });
        assert.equal(result.content, '紫微照命');
        assert.equal(result.finishReason, 'end_turn');
        assert.deepEqual(deltas, ['紫微', '照命']);
    } finally {
        axios.post = originalPost;
    }
});

test('後端路由在 stream=true 時回傳 text/event-stream 並保留非流式 JSON 相容性', async () => {
    const originalPost = axios.post;
    const prevDiscordWebhook = process.env.DISCORD_WEBHOOK_URL;
    const prevNodeEnv = process.env.NODE_ENV;
    delete process.env.DISCORD_WEBHOOK_URL;
    process.env.NODE_ENV = 'test';

    axios.post = async (url, payload, options) => {
        if (options?.responseType === 'stream' || payload?.stream) {
            const stream = new PassThrough();
            process.nextTick(() => {
                stream.write('data: {"choices":[{"delta":{"content":"流式"},"finish_reason":null}]}\n\n');
                stream.write('data: {"choices":[{"delta":{"content":"解讀完成"},"finish_reason":"stop"}]}\n\n');
                stream.write('data: [DONE]\n\n');
                stream.end();
            });
            return { status: 200, data: stream };
        }
        return {
            data: {
                choices: [{ message: { content: '傳統JSON解讀' }, finish_reason: 'stop' }]
            }
        };
    };

    const app = require('../app');
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const base = `http://127.0.0.1:${server.address().port}`;

    try {
        // 1. 串流模式（奇門 + 塔羅）
        for (const [endpoint, body] of [
            ['/api/llm-analysis', {
                userQuestion: '今天適合開工嗎？',
                datetime: '2026-10-10T10:00:00',
                stream: true,
                byok: { provider: 'openai', apiKey: 'sk-test', model: 'gpt-4o-mini' }
            }],
            ['/api/tarot/llm-analysis', {
                result: { spread: 'three', spreadName: '三牌陣', cards: [] },
                question: '近期工作運勢？',
                stream: true,
                byok: { provider: 'openai', apiKey: 'sk-test', model: 'gpt-4o-mini' }
            }]
        ]) {
            const res = await fetch(`${base}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            assert.equal(res.status, 200);
            assert.match(res.headers.get('content-type') || '', /text\/event-stream/);
            assert.equal(res.headers.get('x-accel-buffering'), 'no');
            const raw = await res.text();
            assert.match(raw, /event: start/);
            assert.match(raw, /event: delta/);
            assert.match(raw, /"delta":"流式"/);
            assert.match(raw, /event: done/);
            assert.match(raw, /"analysis":"流式解讀完成"/);
        }

        // 2. 非串流 JSON 相容模式
        const jsonRes = await fetch(`${base}/api/tarot/llm-analysis`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                result: { spread: 'three', spreadName: '三牌陣', cards: [] },
                question: '近期工作運勢？',
                byok: { provider: 'openai', apiKey: 'sk-test', model: 'gpt-4o-mini' }
            })
        });
        assert.equal(jsonRes.status, 200);
        assert.match(jsonRes.headers.get('content-type') || '', /application\/json/);
        const jsonBody = await jsonRes.json();
        assert.equal(jsonBody.success, true);
        assert.equal(jsonBody.analysis, '傳統JSON解讀');
    } finally {
        axios.post = originalPost;
        if (prevDiscordWebhook !== undefined) {
            process.env.DISCORD_WEBHOOK_URL = prevDiscordWebhook;
        }
        if (prevNodeEnv !== undefined) {
            process.env.NODE_ENV = prevNodeEnv;
        } else {
            delete process.env.NODE_ENV;
        }
        await new Promise((resolve) => server.close(resolve));
    }
});

test('前端 LLMStreamClient 正確解析分段 SSE frame 並支援全站頁面載入', async () => {
    const frames = [];
    const parser = LLMStreamClient.createSseFrameParser((event, data) => frames.push({ event, data }));
    parser.push(': keepalive\n\nevent: start\ndata: {"type":"start"}\n\nevent: delta\ndata: {"type":"delta","delta":"一');
    parser.push('句提醒"}\n\nevent: done\ndata: {"type":"done","success":true,"analysis":"一句提醒"}\n\n');
    parser.end();

    assert.equal(frames.length, 3);
    assert.equal(frames[0].event, 'start');
    assert.equal(frames[1].data.delta, '一句提醒');
    assert.equal(frames[2].data.analysis, '一句提醒');

    const footerHtml = fs.readFileSync(path.join(__dirname, '..', 'views', 'partials', 'site-footer.html'), 'utf8');
    assert.match(footerHtml, /src="\/js\/llm-stream\.js(\?v=[^"]+)?"/);

    for (const jsFile of ['app.js', 'divination-suite.js', 'meihua.js', 'liuyao.js', 'answerbook.js', 'cezi.js', 'name-analysis.js', 'wellness.js']) {
        const code = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', jsFile), 'utf8');
        assert.match(code, /LLMStreamClient\.postStream\(/, `${jsFile} 應接入 LLMStreamClient.postStream`);
    }
});

test('全站所有對話頁面均遵循「輸出/對話流在上、輸入框在下」一致性 UX 順序', () => {
    const pairs = [
        ['views/index.html', 'id="conversationHistory"', 'id="qimenQuestionForm"'],
        ['views/index.html', 'id="llmResultPanel"', 'id="userQuestion"'],
        ['views/meihua.html', 'id="meihuaConversation"', 'id="meihuaQuestionForm"'],
        ['views/liuyao.html', 'id="liuyaoAIAnalysis"', 'id="followupQuestionInput"'],
        ['views/liuyao.html', 'id="followupHistory"', 'id="followupQuestionInput"'],
        ['views/cezi.html', 'id="ceziFollowUpHistory"', 'id="ceziFollowUpForm"'],
        ['views/wellness.html', 'id="wellnessFollowUpHistory"', 'id="wellnessFollowUpForm"'],
        ['views/name-analysis.html', 'id="nameQuestionAnswer"', 'id="nameQuestion"'],
        ['views/answerbook.html', 'id="answerbookFollowUpHistory"', 'id="answerbookFollowUpForm"'],
        ['views/ziwei.html', 'id="suiteConversation"', 'id="suiteFollowUpForm"'],
        ['views/bazi2.html', 'id="suiteConversation"', 'id="suiteFollowUpForm"'],
        ['views/tarot.html', 'id="suiteConversation"', 'id="suiteFollowUpForm"'],
        ['views/fengshui.html', 'id="suiteConversation"', 'id="suiteFollowUpForm"'],
        ['views/yinyuan.html', 'id="suiteConversation"', 'id="suiteFollowUpForm"']
    ];

    for (const [viewPath, outputMarker, inputMarker] of pairs) {
        const html = fs.readFileSync(path.join(__dirname, '..', viewPath), 'utf8');
        const outIdx = html.indexOf(outputMarker);
        const inIdx = html.indexOf(inputMarker);
        assert.ok(outIdx >= 0, `${viewPath} 缺少 ${outputMarker}`);
        assert.ok(inIdx >= 0, `${viewPath} 缺少 ${inputMarker}`);
        assert.ok(outIdx < inIdx, `${viewPath} 的輸出區 (${outputMarker}) 必須位於輸入區 (${inputMarker}) 上方`);
    }
});

test('extractStreamEvent 會嚴格驗證字串 delta 並識別上游 error 事件', () => {
    const anthropicSvc = new LLMAnalysisService({ provider: 'anthropic', apiKey: 'sk-test' });
    const badAnthropic = anthropicSvc.extractStreamEvent(JSON.stringify({
        type: 'content_block_delta',
        delta: { type: 'text_delta', text: { nested: 'oops' } }
    }));
    assert.equal(badAnthropic.delta, '');

    const goodAnthropic = anthropicSvc.extractStreamEvent(JSON.stringify({
        type: 'content_block_delta',
        delta: { type: 'text_delta', text: '上吉' }
    }));
    assert.equal(goodAnthropic.delta, '上吉');

    const qwenSvc = new LLMAnalysisService({ provider: 'qwen', apiKey: 'sk-test' });
    const badQwen = qwenSvc.extractStreamEvent(JSON.stringify({
        output: { text: ['not-a-string'] }
    }));
    assert.equal(badQwen.delta, '');

    const errEvt = anthropicSvc.extractStreamEvent(JSON.stringify({
        type: 'error',
        error: { message: 'rate limit exceeded' }
    }));
    assert.equal(errEvt.error, 'rate limit exceeded');
});

test('consumeSseStream 在未收到 [DONE] 或 finishReason 前中斷應拋錯，且 streamLLMWithHistory 支援 JSON 串流降級', async () => {
    const svc = new LLMAnalysisService({ provider: 'openai', apiKey: 'sk-test', models: ['test-model'] });
    const brokenStream = new PassThrough();
    process.nextTick(() => {
        brokenStream.write('data: {"choices":[{"delta":{"content":"半截"}}]}\n\n');
        brokenStream.end();
    });

    await assert.rejects(
        () => svc.consumeSseStream(brokenStream),
        /提前中斷/
    );

    const originalPost = axios.post;
    axios.post = async () => {
        const jsonStream = new PassThrough();
        process.nextTick(() => {
            jsonStream.write(JSON.stringify({
                choices: [{ message: { content: '非串流JSON降級成功' }, finish_reason: 'stop' }]
            }));
            jsonStream.end();
        });
        return {
            status: 200,
            headers: { 'content-type': 'application/json; charset=utf-8' },
            data: jsonStream
        };
    };

    try {
        const deltas = [];
        const result = await svc.streamLLMWithHistory('測試問題', [], '系統提示', {
            onDelta: (d) => deltas.push(d)
        });
        assert.equal(result.content, '非串流JSON降級成功');
        assert.deepEqual(deltas, ['非串流JSON降級成功']);
    } finally {
        axios.post = originalPost;
    }
});

test('wantsStream 僅限 POST 請求，且 LLMStreamClient 在未完整結束時拒絕並支援 cancel()', async () => {
    const { wantsStream } = require('../lib/sse-helper');

    assert.equal(wantsStream({ method: 'GET', query: { stream: 'true' }, headers: { accept: 'text/event-stream' } }), false);
    assert.equal(wantsStream({ method: 'POST', body: { stream: true }, headers: {} }), true);

    let renderCount = 0;
    const updater = LLMStreamClient.createThrottledUpdater(() => {
        renderCount += 1;
    });
    updater.schedule('待取消內容');
    updater.cancel();
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(renderCount, 0);

    const server = http.createServer((_req, res) => {
        res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8' });
        res.write(`event: start\ndata: ${JSON.stringify({ type: 'start' })}\n\n`);
        res.write(`event: delta\ndata: ${JSON.stringify({ type: 'delta', delta: '斷線前內容' })}\n\n`);
        res.end(); // 故意不送 event: done / event: error
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;

    try {
        await assert.rejects(
            () => LLMStreamClient.postStream(`http://127.0.0.1:${port}/api/mock`, {}),
            (err) => err && /未完整接收/.test(err.message) && err.partialAnalysis === '斷線前內容'
        );
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
});

test('cezi.js 與 wellness.js 語法正確且 LLM 對話函式不在內層區塊作用域', () => {
    const vm = require('node:vm');
    for (const file of ['cezi.js', 'wellness.js', 'answerbook.js', 'name-analysis.js', 'llm-stream.js']) {
        const filePath = path.join(__dirname, '..', 'public', 'js', file);
        const code = fs.readFileSync(filePath, 'utf8');
        assert.doesNotThrow(() => new vm.Script(code, { filename: file }), `${file} 語法應可編譯`);
    }

    const ceziCode = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'cezi.js'), 'utf8');
    const ceziFnIdx = ceziCode.indexOf('async function runCeziLlmTurn');
    const ceziClickIdx = ceziCode.indexOf('askFollowupBtn?.addEventListener');
    assert.ok(ceziFnIdx >= 0 && ceziClickIdx > ceziFnIdx);

    const wellnessCode = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'wellness.js'), 'utf8');
    const wellnessFnIdx = wellnessCode.indexOf('async function runWellnessLlmTurn');
    const wellnessClickIdx = wellnessCode.indexOf('askFollowupBtn?.addEventListener');
    assert.ok(wellnessFnIdx >= 0 && wellnessClickIdx > wellnessFnIdx);
});
