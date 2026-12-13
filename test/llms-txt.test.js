const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = require('../app');

test('llms.txt follows the required Markdown structure and indexes all service groups', async (t) => {
  const file = fs.readFileSync(path.join(__dirname, '..', 'llms.txt'), 'utf8');
  assert.match(file, /^# .+\n\n> .+\n/s);
  assert.match(file, /^## Modules$/m);
  assert.match(file, /^## APIs and Agent Tools$/m);
  assert.match(file, /^## Optional$/m);
  assert.match(file, /llmstxt\.org/);
  for (const name of [
    'Qimen Dunjia',
    'Ziwei Doushu',
    'Liuyao Divination',
    'Meihua Yishu',
    'Bazi',
    'Korean Saju',
    'Yinyuan',
    'Fengshui',
    'Waite Tarot',
    'Answerbook',
    'Chinese name analysis',
    'Cezi Divination',
    'Traditional Chinese Medicine Wellness',
    'Time range',
    'liuyao-consultant',
    'BYOK Hub'
  ]) {
    assert.ok(file.includes(name), `llms.txt should list ${name}`);
  }

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/llms.txt`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/plain/);
  assert.equal(await response.text(), file);

  // 確認主要區段不再外連 github.com/blob HTML，改由站內 qi.david888.com 直出純 Markdown
  const mainBody = file.split(/^## Optional$/m)[0];
  assert.doesNotMatch(mainBody, /github\.com\/[^)\s]+\/blob\//, 'llms.txt 主區段不應指向 GitHub HTML blob 頁面');
  assert.match(mainBody, /https:\/\/qi\.david888\.com\/skills\/SKILL\.md/);
  assert.match(mainBody, /https:\/\/qi\.david888\.com\/skills\/_shared\/CONTRACT\.md/);

  const base = `http://127.0.0.1:${server.address().port}`;
  const routerRes = await fetch(`${base}/skills/SKILL.md`);
  assert.equal(routerRes.status, 200);
  assert.match(routerRes.headers.get('content-type'), /text\/markdown/);
  assert.match(await routerRes.text(), /fortune-router/);

  const contractRes = await fetch(`${base}/skills/_shared/CONTRACT.md`);
  assert.equal(contractRes.status, 200);
  assert.match(contractRes.headers.get('content-type'), /text\/markdown/);
  assert.match(await contractRes.text(), /時間與時區鐵律/);

  const qimenSkillRes = await fetch(`${base}/skills/qimen-consultant/SKILL.md`);
  assert.equal(qimenSkillRes.status, 200);
  assert.match(await qimenSkillRes.text(), /qimen-consultant/);

  const blockedRes = await fetch(`${base}/skills/qimen-consultant/scripts/ask_qimen.js`);
  assert.equal(blockedRes.status, 404);
});
