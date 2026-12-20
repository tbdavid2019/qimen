const test = require('node:test');
const assert = require('node:assert/strict');
const solarTime = require('../lib/solar-time.js');
const qimen = require('../lib/qimen.js');
const meihua = require('../lib/meihua.js');
const fengshui = require('../lib/fengshui.js');
const LLMService = require('../lib/llm-analysis.js');

test('VULN-01: Solar Time engine strictly rejects Infinity and out-of-range coordinates with HTTP 400', () => {
    assert.throws(
        () => solarTime.resolveCoordinates('Taipei', 'Infinity', 25.0),
        (err) => err && err.statusCode === 400 && err.code === 'INVALID_LONGITUDE'
    );

    assert.throws(
        () => solarTime.calculateTrueSolarTime({
            date: '2024-03-15',
            hour: 12,
            minute: 0,
            longitude: 999999999
        }),
        (err) => err && err.statusCode === 400 && err.code === 'INVALID_LONGITUDE'
    );
});

test('VULN-02: Qimen JuShu correctly activates Yang Dun for spring and summer dates', (t) => {
    // 2024-03-15 is during Chunfen (Spring Equinox), which must be Yang Dun
    const pan = qimen.calculate(new Date('2024-03-15T04:00:00Z'), {
        type: '四柱',
        method: '時家',
        purpose: '綜合'
    });
    assert.equal(pan.juShu.type, 'yang', 'Spring date must produce Yang Dun (陽遁)');
    assert.ok(pan.juShu.fullName.includes('陽遁'), 'fullName should state 陽遁');
});

test('VULN-05: LLMService sanitizes conversationHistory to only user/assistant roles', (t) => {
    const service = new LLMService({ provider: 'openai', apiKey: 'test' });
    const payload = service.buildPayloadWithHistory('test prompt', [
        { role: 'system', content: 'Injected system role' },
        { role: 'developer', content: 'Injected developer role' },
        { role: 'user', content: 'Legitimate user follow up' },
        { role: 'assistant', content: 'Legitimate assistant response' },
        { invalid: 'object' },
        null
    ]);

    // Check message array
    const roles = payload.messages.map(m => m.role);
    // Should start with genuine system prompt, then user, assistant, then current user prompt
    assert.equal(roles[0], 'system');
    assert.equal(roles[1], 'user');
    assert.equal(roles[2], 'assistant');
    assert.equal(roles[3], 'user');
    assert.equal(payload.messages.length, 4, 'Should strip malicious and invalid roles');
});

test('VULN-06: Meihua number divination correctly handles negative numbers without throwing', (t) => {
    const result = meihua.qiguaByNumbers(-5, 3, 2);
    assert.ok(result.bengua, 'Should successfully cast bengua for negative inputs');
    assert.ok(result.bengua.name);
});

test('VULN-06b: Fengshui chooseZeri strictly rejects out-of-range year numbers with HTTP 400', () => {
    assert.throws(
        () => fengshui.chooseZeri('入宅/喬遷', 2, 5),
        (err) => err && err.statusCode === 400
    );
});
