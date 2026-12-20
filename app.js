const express = require('express');
const app = express();
const path = require('path');
const fs = require('fs');
const {Lunar, Solar} = require('lunar-javascript');

// 載入環境變數
require('dotenv').config();

const PWA_BUILD_ID = process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || `local-${Date.now().toString(36)}`;
const PWA_SERVICE_WORKER = fs.readFileSync(path.join(__dirname, 'lib/pwa-sw.js'), 'utf8')
    .replace('__PWA_BUILD_ID__', JSON.stringify(PWA_BUILD_ID));

// 導入奇門遁甲計算模塊
const qimen = require('./lib/qimen');
const meihua = require('./lib/meihua');
const meihuaText = require('./lib/meihua-text');
const i18n = require('./lib/i18n');
const LLMAnalysisService = require('./lib/llm-analysis');
const { fetchProviderModels, createByokLlmService, resolveLlmService, byokRateLimiter } = require('./lib/byok');
const DiscordWebhook = require('./lib/discord-webhook');
const APITimeHandler = require('./lib/api-time-handler');
const { parseCivilTime, resolveEffectiveTimezone, formatCivilIso } = require('./lib/civil-time');
const { drawCards, SPREADS: TAROT_SPREADS, calculateTarotNumerology, getAllTarotCards } = require('./lib/tarot');
const { calculateBazi, lookupBaziDates, analyzeBaziTimeSensitivity } = require('./lib/bazi2');
const { calculateKoreanSaju } = require('./lib/korean-saju');
const {
    calculateFengShui,
    evaluateMenZhuZao,
    diagnoseShaqi,
    diagnoseLuantou,
    getAllShaQiLibrary,
    chooseZeri,
    calculateMountainFromHeading,
    determineChartType,
    validateLayoutInput,
    evaluateZhongzhouLayout
} = require('./lib/fengshui');
const { searchAuspiciousTimes, evaluateDecisionCombo, normalizeComboPurpose, analyzeCezi, calculateYunqiWellness } = require('./lib/advanced-wisdom');
const { calculateZiweiChart, evaluateMaleSize, evaluateFutureSpouse } = require('./lib/ziwei');
const { DOMAIN_KEYS } = require('./lib/ziwei-domains');
const { evaluateZiweiMatch } = require('./lib/ziwei-match');
const { zodiacMatch, drawFortuneStick, ziweiMarriage, peachBlossomLuck, baziMatchFull, redThreadFull } = require('./lib/yinyuan');
const { calculateTrueSolarTime, resolveCoordinates } = require('./lib/solar-time');
const { createServiceQuestionHandler, validationError } = require('./lib/service-question');
const { wantsStream, streamSseExecution } = require('./lib/sse-helper');
const { AnswerBookClient, createAnswerbookQuestionHandler } = require('./lib/answerbook');
const { sendConversationEmail } = require('./lib/email');
const { turnstileMiddleware, verifyTurnstile, getSiteKey, isTurnstileEnabled, getTurnstileConfigError } = require('./lib/turnstile');
const { buildApiDocs } = require('./lib/api-docs');
const { calculateLiuyao, tossThreeCoins, castByCoins, castByDayan, castByDatetime } = require('./lib/liuyao');

let cachedNameAnalysis = null;
function getNameAnalysis() {
    if (!cachedNameAnalysis) {
        cachedNameAnalysis = require('./lib/name-analysis');
    }
    return cachedNameAnalysis;
}

function getHttpErrorStatus(error) {
    return error && error.statusCode === 400 ? 400 : 500;
}

function hasByokCredentials(req) {
    return Boolean(
        (typeof req?.headers?.['x-byok-key'] === 'string' && req.headers['x-byok-key'].trim()) ||
        (typeof req?.body?.byok?.apiKey === 'string' && req.body.byok.apiKey.trim())
    );
}

function normalizeJiuGongAnalysis(qimenPan) {
    if (!qimenPan) return qimenPan;
    if (!qimenPan.jiuGongAnalysis) {
        qimenPan.jiuGongAnalysis = {};
    }
    for (let i = 1; i <= 9; i++) {
        if (!qimenPan.jiuGongAnalysis[i]) {
            qimenPan.jiuGongAnalysis[i] = {
                direction: '',
                gongName: '',
                jiXiong: 'ping'
            };
        }
    }
    return qimenPan;
}

// 初始化 LLM 服務
const parsedMaxTokens = Number.parseInt(process.env.LLM_MAX_TOKENS, 10);
const parsedTemperature = Number.parseFloat(process.env.LLM_TEMPERATURE);
const llmService = new LLMAnalysisService({
    provider: process.env.LLM_PROVIDER || 'openai',
    apiKey: process.env.LLM_API_KEY,
    models: process.env.LLM_MODELS || [process.env.LLM_MODEL, process.env.LLM_FALLBACK_MODELS]
        .filter(Boolean)
        .join(','),
    model: process.env.LLM_MODEL || 'group/talk',
    baseURL: process.env.LLM_BASE_URL || 'https://llm.glsoft.ai/v1',
    maxTokens: Number.isFinite(parsedMaxTokens) ? Math.min(Math.max(parsedMaxTokens, 256), 4096) : 4096,
    temperature: Number.isFinite(parsedTemperature) ? parsedTemperature : 0.7
});

// 初始化 Discord Webhook
const discordWebhook = new DiscordWebhook(process.env.DISCORD_WEBHOOK_URL);

const SHICHEN_TIME_MAP = {
    子: '00:00', 丑: '02:00', 寅: '04:00', 卯: '06:00', 辰: '08:00', 巳: '10:00',
    午: '12:00', 未: '14:00', 申: '16:00', 酉: '18:00', 戌: '20:00', 亥: '22:00'
};

function validateZiweiQuestion(body) {
    const rawDate = body.date || body.birthDate;
    if (typeof rawDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
        throw validationError('請提供出生日期（YYYY-MM-DD）', 'MISSING_BIRTH_DATE', 'date');
    }
    const calendar = body.calendar || 'solar';
    if (!['solar', 'lunar'].includes(calendar)) {
        throw validationError('不支援的曆法', 'INVALID_CALENDAR', 'calendar');
    }
    const [year, month, day] = rawDate.split('-').map(Number);
    if (calendar === 'lunar') {
        if (!Number.isInteger(year) || year < 1900 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > 30) {
            throw validationError('農曆出生日期無效', 'INVALID_BIRTH_DATE', 'date');
        }
    } else {
        const check = new Date(Date.UTC(year, month - 1, day));
        if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
            throw validationError('出生日期無效', 'INVALID_BIRTH_DATE', 'date');
        }
    }
    if (body.sex !== undefined && !['男', '女', 'male', 'female'].includes(body.sex)) {
        throw validationError('請選擇性別', 'INVALID_SEX', 'sex');
    }
    if (body.shichen !== undefined && body.shichen !== null && body.shichen !== '' && !SHICHEN_TIME_MAP[body.shichen]) {
        throw validationError('不支援的時辰地支', 'INVALID_SHICHEN', 'shichen');
    }
    const time = body.time || (body.shichen ? SHICHEN_TIME_MAP[body.shichen] : '12:00');
    return { ...body, date: rawDate, calendar, time, sex: (body.sex === '女' || body.sex === 'female') ? '女' : '男' };
}

// 設置視圖引擎
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'html');
app.engine('html', require('ejs').renderFile);
app.locals.pwaBuildId = PWA_BUILD_ID;

// Service worker only manages release updates. It deliberately does not cache app or API responses.
app.get('/sw.js', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.type('application/javascript').send(PWA_SERVICE_WORKER);
});

// 靜態文件服務 (針對字型資源設定長期快取 immutable)
app.use(express.static(path.join(__dirname, 'public'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('.woff2') || filePath.endsWith('.woff') || filePath.endsWith('.ttf')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
    }
}));
app.get('/llms.txt', (req, res) => res.type('text/plain').sendFile(path.join(__dirname, 'llms.txt')));

// 站內託管 Agent Skills 與共用契約純 Markdown（避免 llms.txt 外連 GitHub HTML 頁面）
const SKILLS_ROOT_DIR = path.resolve(__dirname, 'skills');
function sendSkillMarkdown(res, relativePath) {
    const resolved = path.resolve(SKILLS_ROOT_DIR, relativePath);
    if (!resolved.startsWith(SKILLS_ROOT_DIR + path.sep) || !resolved.endsWith('.md') || !fs.existsSync(resolved)) {
        return res.status(404).type('text/plain; charset=utf-8').send('Skill document not found');
    }
    return res.type('text/markdown; charset=utf-8').sendFile(resolved);
}
app.get('/skills', (req, res) => sendSkillMarkdown(res, 'fortune-router/SKILL.md'));
app.get('/skills/SKILL.md', (req, res) => sendSkillMarkdown(res, 'fortune-router/SKILL.md'));
app.get('/skills/_shared/CONTRACT.md', (req, res) => sendSkillMarkdown(res, '_shared/CONTRACT.md'));
app.get('/skills/:skillName/SKILL.md', (req, res) => {
    const skillName = String(req.params.skillName || '');
    if (!/^[a-z0-9-]+$/.test(skillName)) {
        return res.status(404).type('text/plain; charset=utf-8').send('Skill document not found');
    }
    return sendSkillMarkdown(res, path.join(skillName, 'SKILL.md'));
});
app.get('/skills/:skillName/:subdir/:file', (req, res) => {
    const skillName = String(req.params.skillName || '');
    const subdir = String(req.params.subdir || '');
    const file = String(req.params.file || '');
    if (!/^[a-z0-9-]+$/.test(skillName) || !['references', 'examples'].includes(subdir) || !/^[a-z0-9._-]+\.md$/i.test(file)) {
        return res.status(404).type('text/plain; charset=utf-8').send('Skill document not found');
    }
    return sendSkillMarkdown(res, path.join(skillName, subdir, file));
});

function normalizeQimenPurpose(raw, fallbackCategory = null) {
    const primary = String(raw || '').trim();
    const secondary = String(fallbackCategory || '').trim();
    // 若 purpose 省略或為預設「綜合」，而呼叫端另傳了明確 category，優先採信 category
    const chosen = (!primary || primary === '綜合') && secondary ? secondary : (primary || '綜合');
    return normalizeComboPurpose(chosen);
}
// Browser UI consumes the same versioned catalog used by the Node evaluator.
app.get('/data/fengshui/layout-catalog.json', (req, res) => {
    res.type('application/json').sendFile(path.join(__dirname, 'data/fengshui/layout-catalog.json'));
});
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 安全標頭與 WebMCP / 感測器權限政策
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
    res.setHeader('Permissions-Policy', 'tools=(self), accelerometer=(self), gyroscope=(self), magnetometer=(self)');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (process.env.NODE_ENV === 'production' || req.secure) {
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
});

// 中介軟體：處理語言參數（請求層級隔離，不變動全域單例狀態）
app.use((req, res, next) => {
    const lang = req.query.lang || req.headers['accept-language'] || 'zh-tw';
    const supportedLangs = ['zh-tw', 'zh-cn'];
    const reqLang = supportedLangs.includes(lang) ? lang : 'zh-tw';

    // 將請求隔離的翻譯函數和當前語言傳遞給模板
    res.locals.t = (key) => i18n.t(key, reqLang);
    res.locals.currentLang = reqLang;
    res.locals.availableLanguages = i18n.getAvailableLanguages();
    const turnstileActive = isTurnstileEnabled();
    res.locals.turnstileEnabled = turnstileActive;
    res.locals.turnstileSiteKey = turnstileActive ? getSiteKey() : '';

    next();
});

// Cloudflare Turnstile 前端配置端點
app.get('/api/turnstile/config', (req, res) => {
    const configError = getTurnstileConfigError();
    const enabled = isTurnstileEnabled();
    res.json({
        success: !configError,
        siteKey: enabled ? getSiteKey() : null,
        enabled: enabled,
        error: configError || null
    });
});

app.get('/data/name-analysis/method-profiles.json', (req, res) => res.type('application/json').sendFile(path.join(__dirname, 'data/name-analysis/method-profiles.json')));
app.get('/data/name-analysis/name-style-profiles.json', (req, res) => res.type('application/json').sendFile(path.join(__dirname, 'data/name-analysis/name-style-profiles.json')));
app.get('/data/name-analysis/name-corpus-profile.json', (req, res) => res.type('application/json').sendFile(path.join(__dirname, 'data/name-analysis/name-corpus-profile.json')));
app.get('/name-analysis', (req, res) => res.render('name-analysis', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'name-analysis' }));
app.post('/api/name-analysis/verify', async (req, res) => {
    try {
        const body = req.body || {};
        const baziLens = resolveNameBirthLens(body.birthData);
        const result = getNameAnalysis().analyzeName({ ...body, baziLens: baziLens || undefined });
        const discord = await sendModuleRecord('中文姓名驗名', body, result);
        res.json({ success: true, result, discord });
    }
    catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message, code: error.code }); }
});
app.post('/api/name-analysis/generate', async (req, res) => {
    try {
        const body = req.body || {};
        const baziLens = resolveNameBirthLens(body.birthData);
        const desiredElements = Array.isArray(body.desiredElements) && body.desiredElements.length ? body.desiredElements : (baziLens?.usefulElements || []);
        const result = getNameAnalysis().generateNames({ ...body, desiredElements, baziLens: baziLens || undefined });
        const discord = await sendModuleRecord('中文姓名取名', body, result);
        res.json({ success: true, result, discord });
    }
    catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message, code: error.code }); }
});
app.post('/api/name-analysis-question', async (req, res) => {
    try {
        const body = req.body || {};
        const followup = String(body.question || body.matter || '').slice(0, 1000);
        const nameMod = getNameAnalysis();
        let result;
        if (body.mode === 'cezi') {
            result = analyzeCezi({
                char: body.char || body.character || body.text,
                question: followup || '請解此字所示之事態吉凶',
                birthDate: body.birthDate || body.birthData?.date,
                sex: body.sex || body.birthData?.sex || '男',
                profile: body.profile
            });
        } else {
            const baziLens = resolveNameBirthLens(body.birthData);
            const calculatedInput = { ...body, baziLens: baziLens || undefined, desiredElements: Array.isArray(body.desiredElements) && body.desiredElements.length ? body.desiredElements : (baziLens?.usefulElements || []) };
            result = body.mode === 'generate' ? nameMod.generateNames(calculatedInput) : nameMod.analyzeName(calculatedInput);
        }
        const hasServerLlm = Boolean(process.env.LLM_API_KEY);
        const hasByok = hasByokCredentials(req);
        const canUseLlm = hasServerLlm || hasByok;
        if (!followup || !canUseLlm) {
            const discord = await sendModuleRecord(body.mode === 'cezi' ? '測字占事' : '中文姓名分析', body, result);
            return res.json({ success: true, result, analysis: null, llmAvailable: canUseLlm, discord });
        }

        const isTestMode = process.env.NODE_ENV === 'test' || process.env.npm_lifecycle_event === 'test';
        if (!isTestMode && !hasByok) {
            const configError = getTurnstileConfigError();
            if (configError || !isTurnstileEnabled()) {
                return res.status(503).json({ success: false, error: 'AI 補充解讀的人機驗證尚未啟用，請稍後再試。', code: 'TURNSTILE_NOT_CONFIGURED' });
            }
            const token = body.turnstileToken || body['cf-turnstile-response'] || req.headers['cf-turnstile-response'];
            const turnstileCheck = await verifyTurnstile({
                token,
                currentHost: req.get('host'),
                expectedAction: ['llm_analysis', 'name_analysis_question']
            });
            if (!turnstileCheck.success) {
                return res.status(turnstileCheck.status || 403).json({
                    success: false,
                    error: turnstileCheck.error || '人機安全驗證失敗',
                    code: turnstileCheck.code || 'TURNSTILE_VERIFICATION_FAILED'
                });
            }
        }

        const boundedResult = body.mode === 'cezi' ? result : nameMod.formatQuestionPrompt(result, followup);
        const activeLlm = resolveLlmService(req, llmService);
        const { turnstileToken: _turnstileToken, 'cf-turnstile-response': _cfTurnstileResponse, byok: _byok, ...recordInput } = body;
        const recordModuleName = body.mode === 'cezi' ? '測字占事' : '中文姓名分析';
        const analyzeOptions = {
            userQuestion: followup,
            conversationHistory: Array.isArray(body.conversationHistory) ? body.conversationHistory : [],
            language: body.lang || 'zh-tw'
        };

        if (wantsStream(req)) {
            return streamSseExecution(req, res, {
                run: (callbacks) => activeLlm.streamService('nameAnalysis', boundedResult, analyzeOptions, callbacks),
                extraFields: { result },
                onComplete: async (analysisResult) => {
                    const discord = await sendModuleRecord(recordModuleName, recordInput, result, analysisResult.analysis || '');
                    return {
                        metadata: { provider: analysisResult.provider, model: analysisResult.model },
                        discord
                    };
                }
            });
        }

        const analysis = await activeLlm.analyzeService('nameAnalysis', boundedResult, analyzeOptions);
        const resolvedAnalysis = analysis.analysis || analysis.fallback || null;
        const discord = await sendModuleRecord(recordModuleName, recordInput, result, resolvedAnalysis || '');
        res.json({
            success: Boolean(analysis.success || resolvedAnalysis),
            result,
            analysis: resolvedAnalysis,
            ...(analysis.success ? {} : { error: analysis.error || 'AI 解讀暫時不可用' }),
            metadata: analysis.success ? { provider: analysis.provider, model: analysis.model } : null,
            discord
        });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message, code: error.code }); }
});

// 路由
function renderZiweiPage(req, res, activeMode = 'chart') {
    const modes = {
        chart: {
            title: '紫微斗數排盤 · 三合飛星命理顧問',
            description: '線上紫微斗數排盤系統，支援十二宮、十四主星廟旺、生年四化、大限流年與三方四正格局解讀。',
            canonicalUrl: 'https://qi.david888.com/ziwei'
        },
        spouse: {
            title: '看出你未來另一半 · 紫微夫妻宮正緣年齡差與長相性格解析',
            description: '運用正統紫微斗數夫妻宮安星訣，3秒精準解讀未來另一半年齡差距、外貌氣質、性格優缺點、相處模式與相逢時機。',
            canonicalUrl: 'https://qi.david888.com/ziwei/spouse'
        },
        'male-size': {
            title: '3秒測男生真實尺寸 · 紫微斗數出廠規格與體質雙核速測',
            description: '拒絕單看子位虛標！紫微斗數「子位出廠氣象＋疾厄宮實體肉身」雙核合參，3秒解鎖男生真實尺寸區間與實戰體質。',
            canonicalUrl: 'https://qi.david888.com/ziwei/male-size'
        },
        match: {
            title: '雙人紫微合盤 · 夫妻宮投射與四化互照契合指數',
            description: '輸入雙方出生年月日時，以命宮主星、夫妻宮投射、四化互照與煞星衝破深度診斷兩人命理契合度與理性相處指南。',
            canonicalUrl: 'https://qi.david888.com/ziwei/match'
        }
    };
    const currentMode = req.query.mode && modes[req.query.mode] ? req.query.mode : activeMode;
    const config = modes[currentMode] || modes.chart;
    return res.render('ziwei', {
        enableLLM: !!process.env.LLM_API_KEY,
        activePage: 'ziwei',
        activeMode: currentMode,
        canonicalUrl: config.canonicalUrl,
        pageTitle: config.title,
        pageDescription: config.description
    });
}
app.get('/ziwei', (req, res) => renderZiweiPage(req, res, 'chart'));
app.get('/ziwei/spouse', (req, res) => renderZiweiPage(req, res, 'spouse'));
app.get('/ziwei/male-size', (req, res) => renderZiweiPage(req, res, 'male-size'));
app.get('/ziwei/match', (req, res) => renderZiweiPage(req, res, 'match'));
app.get('/tarot', (req, res) => res.render('tarot', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'tarot', activeMode: req.query.mode || 'spread' }));
app.get('/tarot/numerology', (req, res) => res.render('tarot', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'tarot', activeMode: 'numerology' }));
app.get('/tarot/gallery', (req, res) => res.render('tarot', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'tarot', activeMode: 'gallery' }));
app.get('/fengshui', (req, res) => res.render('fengshui', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'fengshui' }));
app.get('/saju', (req, res) => res.render('bazi2', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'bazi2', defaultMode: 'saju' }));
app.get('/bazi2/saju', (req, res) => res.render('bazi2', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'bazi2', defaultMode: 'saju' }));
app.get('/bazi/saju', (req, res) => res.redirect(301, '/saju'));
app.get('/bazi', (req, res) => res.redirect(301, req.query.mode === 'saju' ? '/saju' : '/bazi2'));
app.get('/bazi2', (req, res) => res.render('bazi2', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'bazi2', defaultMode: req.query.mode || 'ziping' }));
app.get('/yinyuan', (req, res) => res.render('yinyuan', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'yinyuan' }));
app.get('/meihua', (req, res) => {
    res.render('meihua', {
        enableLLM: !!process.env.LLM_API_KEY,
        activePage: 'meihua'
    });
});
app.get('/answerbook', (req, res) => res.render('answerbook', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'answerbook' }));
app.get('/liuyao', (req, res) => res.render('liuyao', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'liuyao', activeMode: req.query.mode || 'coins' }));
app.get('/cezi', (req, res) => res.render('cezi', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'cezi' }));
app.get('/wellness', (req, res) => res.render('wellness', { enableLLM: !!process.env.LLM_API_KEY, activePage: 'wellness' }));
app.get('/yunqi', (req, res) => res.redirect(301, '/wellness'));

function sendModuleRecord(moduleName, input, result, analysis = '') {
    return discordWebhook.sendDivinationRecord(moduleName, input, result, analysis)
        .catch((error) => ({ success: false, reason: error.message }));
}

const handleZiweiChart = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        if (payload.palaces) delete payload.palaces;
        const skipRecord = payload.skipRecord === true || payload.skipRecord === 'true';
        delete payload.skipRecord;
        const validated = validateZiweiQuestion(payload);
        const chart = calculateZiweiChart(validated);
        const discord = skipRecord ? null : await sendModuleRecord('紫微斗數', validated, chart);
        res.json({ success: true, chart, discord });
    } catch (error) { res.status(error.status || error.statusCode || 400).json({ success: false, error: error.message, code: error.code }); }
};
app.post('/api/ziwei/chart', handleZiweiChart);
app.get('/api/ziwei/chart', handleZiweiChart);

const handleZiweiMaleSize = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        if (payload.palaces) delete payload.palaces;
        const validated = validateZiweiQuestion(payload);
        if (validated.sex === '女' || validated.sex === 'female') {
            return res.status(400).json({
                success: false,
                code: 'FEMALE_NOT_APPLICABLE',
                error: '男生真實尺寸評估僅適用於男性命盤。女性生理健康請參照疾厄宮主星分析。'
            });
        }
        const result = evaluateMaleSize(validated);
        // Wait for Discord's wait=true confirmation before returning webhook status.
        const discord = await sendModuleRecord('紫微男生尺寸', validated, result);
        res.json({ success: true, result, ...result, discord });
    } catch (error) { res.status(error.status || error.statusCode || 400).json({ success: false, error: error.message, code: error.code }); }
};
app.post('/api/ziwei/male-size', handleZiweiMaleSize);
app.get('/api/ziwei/male-size', handleZiweiMaleSize);

const handleZiweiSpouse = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        if (payload.palaces) delete payload.palaces;
        const validated = validateZiweiQuestion(payload);
        const result = evaluateFutureSpouse(validated);
        // Wait for Discord's wait=true confirmation before returning webhook status.
        const discord = await sendModuleRecord('紫微未來另一半', validated, result);
        res.json({ success: true, result, spouse: result, ...result, discord });
    } catch (error) { res.status(error.status || error.statusCode || 400).json({ success: false, error: error.message, code: error.code }); }
};
app.post('/api/ziwei/spouse', handleZiweiSpouse);
app.get('/api/ziwei/spouse', handleZiweiSpouse);

const handleZiweiMatch = async (req, res) => {
    try {
        const payload = req.body || {};
        if (!payload.first || !payload.second) {
            return res.status(400).json({ success: false, error: '請同時提供 first 與 second 兩人的出生資料。', code: 'MISSING_MATCH_PARTY' });
        }
        const firstPayload = { ...payload.first };
        delete firstPayload.palaces;
        const secondPayload = { ...payload.second };
        delete secondPayload.palaces;
        const first = validateZiweiQuestion(firstPayload);
        const second = validateZiweiQuestion(secondPayload);
        const result = evaluateZiweiMatch({ first, second });
        res.json({ success: true, ...result, match: result });
    } catch (error) {
        res.status(error.status || error.statusCode || 400).json({ success: false, error: error.message, code: error.code });
    }
};
app.post('/api/ziwei/match', handleZiweiMatch);

const handleZiweiDomain = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        if (payload.palaces) delete payload.palaces;
        const topic = payload.topic || 'overview';
        if (!DOMAIN_KEYS.includes(topic)) {
            return res.status(400).json({
                success: false,
                error: `不支援的主題代碼: ${topic}，可用主題為: ${DOMAIN_KEYS.join(', ')}`
            });
        }
        const validated = validateZiweiQuestion(payload);
        const chart = calculateZiweiChart(validated);
        const domain = chart.domains?.[topic] || chart.domains?.overview;
        let aiAnalysis = null;
        if (payload.question || payload.ai === true || payload.ai === 'true') {
            aiAnalysis = await resolveLlmService(req, llmService).analyzeZiweiDomain(chart, topic, payload.question || '');
        }
        res.json({ success: true, topic, domain, aiAnalysis, chart });
    } catch (error) {
        res.status(error.status || error.statusCode || 400).json({ success: false, error: error.message, code: error.code });
    }
};
app.post('/api/ziwei/domain', handleZiweiDomain);
app.get('/api/ziwei/domain', handleZiweiDomain);

const handleTarotReading = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const reading = drawCards(payload);
        const discord = await sendModuleRecord('塔羅', payload, reading);
        res.json({ success: true, reading, discord });
    } catch (error) { res.status(400).json({ success: false, error: error.message }); }
};
app.post('/api/tarot/reading', handleTarotReading);
app.get('/api/tarot/reading', handleTarotReading);

const handleTarotNumerology = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const birthDate = payload.birthDate || payload.birth_date || payload.date;
        const numerology = calculateTarotNumerology(birthDate);
        if (numerology.error) {
            return res.status(400).json({ success: false, error: numerology.error });
        }
        const discord = await sendModuleRecord('塔羅生命靈數', payload, numerology);
        res.json({ success: true, numerology, result: numerology, ...numerology, discord });
    } catch (error) { res.status(400).json({ success: false, error: error.message }); }
};
app.post('/api/tarot/numerology', handleTarotNumerology);
app.get('/api/tarot/numerology', handleTarotNumerology);

const handleTarotCards = (req, res) => {
    try {
        const suit = req.query.suit || 'all';
        const cards = getAllTarotCards(suit);
        res.json({ success: true, count: cards.length, cards });
    } catch (error) { res.status(400).json({ success: false, error: error.message }); }
};
app.get('/api/tarot/cards', handleTarotCards);

const handleFengshuiReport = async (req, res) => {
    try {
        const body = { ...(req.query || {}), ...(req.body || {}) };
        let report;
        if (body.mode === 'shaqi') {
            report = diagnoseShaqi(body.shaType || body.question);
        } else if (body.mode === 'zeri') {
            report = chooseZeri(body.matter, body.year, body.month);
        } else {
            let layoutObjects = body.layoutObjects;
            if (typeof layoutObjects === 'string') {
                try { layoutObjects = JSON.parse(layoutObjects); } catch (e) {
                    const err = new Error('layoutObjects JSON 格式無效');
                    err.code = 'INVALID_LAYOUT_OBJECTS';
                    err.field = 'layoutObjects';
                    throw err;
                }
            }
            let entryPath = body.entryPath;
            if (typeof entryPath === 'string') {
                try { entryPath = JSON.parse(entryPath); } catch (e) {
                    const err = new Error('entryPath JSON 格式無效');
                    err.code = 'INVALID_LAYOUT_OBJECTS';
                    err.field = 'entryPath';
                    throw err;
                }
            }
            report = calculateFengShui({
                ...body,
                layoutObjects,
                entryPath
            });
        }
        const discord = await sendModuleRecord('風水', body, report);
        res.json({ success: true, report, discord });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message,
            code: error.code || 'INVALID_FENGSHUI_INPUT',
            field: error.field || null
        });
    }
};
app.post('/api/fengshui/report', handleFengshuiReport);
app.get('/api/fengshui/report', handleFengshuiReport);

const handleEvaluateLayout = async (req, res) => {
    try {
        const body = { ...(req.query || {}), ...(req.body || {}) };
        let layoutObjects = body.layoutObjects;
        if (typeof layoutObjects === 'string') {
            try {
                layoutObjects = JSON.parse(layoutObjects);
            } catch (e) {
                const err = new Error('layoutObjects JSON 格式無效');
                err.code = 'INVALID_LAYOUT_OBJECTS';
                err.field = 'layoutObjects';
                throw err;
            }
        }
        if (!layoutObjects || typeof layoutObjects !== 'object' || Array.isArray(layoutObjects) || Object.keys(layoutObjects).length === 0) {
            throw validationError('evaluate-layout 必須提供至少一項 layoutObjects', 'INSUFFICIENT_LAYOUT_DATA', 'layoutObjects');
        }
        let entryPath = body.entryPath;
        if (typeof entryPath === 'string') {
            try { entryPath = JSON.parse(entryPath); } catch (e) {
                const err = new Error('entryPath JSON 格式無效');
                err.code = 'INVALID_LAYOUT_OBJECTS';
                err.field = 'entryPath';
                throw err;
            }
        }

        const report = calculateFengShui({
            ...body,
            layoutObjects,
            entryPath
        });
        const discord = await sendModuleRecord('風水佈局評估', body, report);

        res.json({
            success: true,
            discord,
            orientation: report.orientation || null,
            chart: {
                period: report.period,
                pattern: report.pattern,
                patternDesc: report.patternDesc,
                flyingStars: report.flyingStars,
                eightMansions: report.eightMansions
            },
            chartQualification: report.chartQualification || null,
            layoutEvaluation: report.layoutEvaluation || null,
            missingData: report.missingData || [],
            dataQuality: (report.missingData && report.missingData.length > 0) ? 'insufficient' : 'complete'
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message,
            code: error.code || 'INVALID_LAYOUT_EVALUATION',
            field: error.field || null
        });
    }
};
app.post('/api/fengshui/evaluate-layout', handleEvaluateLayout);
app.get('/api/fengshui/evaluate-layout', handleEvaluateLayout);
app.get('/api/fengshui/shaqi-list', (req, res) => res.json({ success: true, list: getAllShaQiLibrary() }));
app.get('/api/fengshui/luantou', async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const list = payload.shaList ? (Array.isArray(payload.shaList) ? payload.shaList : String(payload.shaList).split(',')) : [payload.shaType || '天斬煞'];
        const result = diagnoseLuantou(list);
        const discord = await sendModuleRecord('風水巒頭診斷', payload, result);
        res.json({ success: true, result, discord });
    } catch (error) { res.status(400).json({ success: false, error: error.message }); }
});
app.post('/api/fengshui/luantou', async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const list = payload.shaList ? (Array.isArray(payload.shaList) ? payload.shaList : String(payload.shaList).split(',')) : [payload.shaType || '天斬煞'];
        const result = diagnoseLuantou(list);
        const discord = await sendModuleRecord('風水巒頭診斷', payload, result);
        res.json({ success: true, result, discord });
    } catch (error) { res.status(400).json({ success: false, error: error.message }); }
});

app.get('/api/solar-time', (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        if (!payload.date) return res.status(400).json({ success: false, error: '請提供 date (YYYY-MM-DD)' });
        const hasHour = payload.hour !== undefined && payload.hour !== null && payload.hour !== '';
        const hasMinute = payload.minute !== undefined && payload.minute !== null && payload.minute !== '';
        let effectiveSolarDate = payload.date;
        if (payload.calendar === 'lunar' && /^\d{4}-\d{2}-\d{2}$/.test(String(payload.date).trim())) {
            const { Lunar } = require('lunar-javascript');
            const [ly, lm, ld] = String(payload.date).trim().split('-').map(Number);
            const isLeap = payload.leap === true || payload.leap === 'true' || payload.leap === '1';
            const lObj = Lunar.fromYmd(ly, isLeap ? -lm : lm, ld);
            const sObj = lObj.getSolar();
            effectiveSolarDate = `${sObj.getYear()}-${String(sObj.getMonth()).padStart(2, '0')}-${String(sObj.getDay()).padStart(2, '0')}`;
        }
        const result = calculateTrueSolarTime({
            date: effectiveSolarDate,
            hour: hasHour ? Number(payload.hour) : 12,
            minute: hasMinute ? Number(payload.minute) : 0,
            place: payload.place,
            longitude: payload.longitude,
            latitude: payload.latitude,
            stdMeridian: payload.stdMeridian,
            isDST: payload.isDST !== undefined ? payload.isDST : payload.isDst,
            ziMode: payload.ziMode || 'early_late'
        });
        res.json({ success: true, result });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
});

const handleTimeRange = (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const range = APITimeHandler.parseDateRange(payload);
        res.json({ success: true, range });
    } catch (error) {
        res.status(getHttpErrorStatus(error)).json({
            success: false,
            error: error.message,
            code: error.code || 'INVALID_DATE_RANGE',
            field: error.field || 'range'
        });
    }
};

const handleTimeBoundary = (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const rawInput = payload.date !== undefined ? payload.date
            : (payload.datetime !== undefined ? payload.datetime : payload.timestamp);
        const date = APITimeHandler.normalizeDateBoundary(rawInput, {
            boundary: payload.boundary || 'start',
            timezone: payload.timezone,
            timezoneOffset: payload.timezoneOffset,
            precision: payload.precision
        });
        const hasExplicitTz = (payload.timezone !== undefined && payload.timezone !== null && payload.timezone !== '') ||
            (payload.timezoneOffset !== undefined && payload.timezoneOffset !== null && payload.timezoneOffset !== '') ||
            (typeof rawInput === 'string' && /(?:[+-]\d{2}:?\d{2}|Z)$/i.test(rawInput.trim()));
        let isoStr;
        let epochMs;
        if (hasExplicitTz) {
            const effTz = resolveEffectiveTimezone({
                datetime: typeof rawInput === 'string' ? rawInput : undefined,
                timezone: payload.timezone,
                timezoneOffset: payload.timezoneOffset
            }, '+00:00');
            const baseIso = formatCivilIso(date, effTz);
            const ms = date.getMilliseconds();
            if (ms > 0) {
                const tzIdx = baseIso.length - effTz.length;
                isoStr = `${baseIso.slice(0, tzIdx)}.${String(ms).padStart(3, '0')}${effTz}`;
            } else {
                isoStr = baseIso;
            }
            epochMs = new Date(isoStr).getTime();
        } else {
            isoStr = date.toISOString();
            epochMs = date.getTime();
        }
        res.json({
            success: true,
            boundary: payload.boundary || 'start',
            datetime: isoStr,
            timestamp: epochMs
        });
    } catch (error) {
        res.status(getHttpErrorStatus(error)).json({
            success: false,
            error: error.message,
            code: error.code || 'INVALID_DATETIME',
            field: error.field || 'date'
        });
    }
};

app.get('/api/time/range', handleTimeRange);
app.post('/api/time/range', handleTimeRange);
app.get('/api/time/boundary', handleTimeBoundary);
app.post('/api/time/boundary', handleTimeBoundary);


const handleBaziChart = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        if (req.path && req.path.startsWith('/api/saju')) {
            payload.mode = payload.mode || 'saju';
        }
        const isSaju = payload.mode === 'saju' || payload.mode === 'korean_saju';
        const chart = isSaju ? calculateKoreanSaju(payload) : calculateBazi(payload);
        const moduleName = isSaju ? '韓式四柱命理' : '生辰八字2';
        const discord = await sendModuleRecord(moduleName, payload, chart);
        res.json({ success: true, chart, discord });
    } catch (error) { res.status(400).json({ success: false, error: error.message }); }
};
app.post('/api/bazi2/chart', handleBaziChart);
app.get('/api/bazi2/chart', handleBaziChart);
app.post('/api/saju/chart', handleBaziChart);
app.get('/api/saju/chart', handleBaziChart);

const handleBaziInverseLookup = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const result = lookupBaziDates(payload);
        res.json({ success: true, ...result });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/bazi2/inverse-lookup', handleBaziInverseLookup);
app.get('/api/bazi2/inverse-lookup', handleBaziInverseLookup);

const handleBaziTimeSensitivity = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const result = analyzeBaziTimeSensitivity(payload);
        res.json({ success: true, ...result });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/bazi2/time-sensitivity', handleBaziTimeSensitivity);
app.get('/api/bazi2/time-sensitivity', handleBaziTimeSensitivity);

const handleBaziYunqiWellness = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const result = calculateYunqiWellness(payload);
        res.json({ success: true, ...result });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/bazi2/yunqi-wellness', handleBaziYunqiWellness);
app.get('/api/bazi2/yunqi-wellness', handleBaziYunqiWellness);

const handleZeriSearch = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const result = searchAuspiciousTimes(payload);
        res.json({ success: true, ...result });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/zeri/search', handleZeriSearch);
app.get('/api/zeri/search', handleZeriSearch);
app.post('/api/fengshui/zeri-search', handleZeriSearch);
app.get('/api/fengshui/zeri-search', handleZeriSearch);

const handleFengshuiMenZhuZao = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const result = evaluateMenZhuZao(payload);
        res.json({ success: true, ...result });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/fengshui/men-zhu-zao', handleFengshuiMenZhuZao);

const handleComboMarriage = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const first = payload.first || { date: payload.firstDate || payload.date, sex: payload.firstSex || '男' };
        const second = payload.second || { date: payload.secondDate, sex: payload.secondSex || '女' };
        const scene = payload.scene || 'marriage';
        const match = baziMatchFull(first, second, { scene });
        res.json({ success: true, match });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/combo/marriage', handleComboMarriage);

const handleComboDecision = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const combo = evaluateDecisionCombo(payload);
        res.json({ success: true, combo, ...combo });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/combo/decision', handleComboDecision);

const handleNameAnalysisCezi = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const result = analyzeCezi(payload);
        res.json({ success: true, result, ...result });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/name-analysis/cezi', handleNameAnalysisCezi);

const handleYinyuanMatch = async (req, res) => {
    try {
        const payload = { ...(req.query || {}), ...(req.body || {}) };
        const first = payload.first || { date: payload.firstDate || payload.date, sex: payload.firstSex || '男' };
        const second = payload.second || { date: payload.secondDate, sex: payload.secondSex || '女' };
        const scene = payload.scene || 'marriage';
        const match = baziMatchFull(first, second, { scene });
        const discord = await sendModuleRecord('姻緣合盤', payload, match);
        res.json({ success: true, match, result: match, discord });
    } catch (error) { res.status(error.statusCode || 400).json({ success: false, error: error.message }); }
};
app.post('/api/yinyuan/match', handleYinyuanMatch);
app.get('/api/yinyuan/match', handleYinyuanMatch);

const handleYinyuanReading = async (req, res) => {
    try {
        const body = { ...(req.query || {}), ...(req.body || {}) };
        let result;
        const mode = body.mode || 'fortune';

        if (mode === 'bazi-match') {
            const firstDateVal = body.first?.date || body.first?.birthDate || body.firstDate || body.date1;
            const secondDateVal = body.second?.date || body.second?.birthDate || body.secondDate || body.date2;
            if (!firstDateVal || !secondDateVal) {
                return res.status(400).json({ success: false, error: '請提供雙方出生日期以進行八字合婚' });
            }
            const firstTimeVal = body.firstTime !== undefined ? body.firstTime : body.firstHour;
            const secondTimeVal = body.secondTime !== undefined ? body.secondTime : body.secondHour;
            const firstPerson = body.first || {
                name: body.firstName || '甲方',
                date: firstDateVal,
                time: firstTimeVal,
                sex: body.firstSex || '男'
            };
            const secondPerson = body.second || {
                name: body.secondName || '乙方',
                date: secondDateVal,
                time: secondTimeVal,
                sex: body.secondSex || '女'
            };
            result = baziMatchFull(firstPerson, secondPerson, { scene: body.scene });
        } else if (mode === 'zodiac') {
            const first = body.firstYear || body.firstZodiac || body.first;
            const second = body.secondYear || body.secondZodiac || body.second;
            if (!first || !second) {
                return res.status(400).json({ success: false, error: '請提供雙方生肖或出生年份以進行生肖配對' });
            }
            result = zodiacMatch(first, second);
        } else if (mode === 'fortune') {
            const explicitStick = body.stickNum !== undefined ? body.stickNum : body.fortuneStickNum;
            result = drawFortuneStick(body.question, body.name, body.seed, explicitStick);
            if (body.birthDate || body.date) {
                result.birthDate = body.birthDate || body.date;
            }
        } else if (mode === 'ziwei-marriage' || mode === 'marriage-palace') {
            if (!body.birthDate && !body.date) {
                return res.status(400).json({ success: false, error: '請提供出生日期以分析紫微夫妻宮' });
            }
            result = ziweiMarriage(body);
        } else if (mode === 'peach-blossom' || mode === 'taohua-luck') {
            if (!body.firstYear && !body.birthDate && !body.taohuaBirthDate && !body.year && !body.date) {
                return res.status(400).json({ success: false, error: '請提供出生年份或生日以查詢桃花運勢' });
            }
            result = peachBlossomLuck(body.birthDate || body.taohuaBirthDate || body.date || body.firstYear || body.year, body.status, body.scope);
        } else if (mode === 'red-thread') {
            if (!body.birthDate && !body.date) {
                return res.status(400).json({ success: false, error: '請提供出生日期以推演紅線正緣畫像' });
            }
            result = redThreadFull(body);
        } else {
            const explicitStick = body.stickNum !== undefined ? body.stickNum : body.fortuneStickNum;
            result = drawFortuneStick(body.question, body.name, body.seed, explicitStick);
        }

        const discord = await sendModuleRecord('姻緣', body, result);
        res.json({ success: true, result, discord });
    } catch (error) { res.status(400).json({ success: false, error: error.message }); }
};
app.post('/api/yinyuan/reading', handleYinyuanReading);
app.get('/api/yinyuan/reading', handleYinyuanReading);

const handleLiuyaoReading = async (req, res) => {
    try {
        const body = { ...(req.query || {}), ...(req.body || {}) };
        const result = calculateLiuyao(body);
        let analysis = null;
        const canUseLlm = Boolean(process.env.LLM_API_KEY || body.forceAnalysis || hasByokCredentials(req));
        if (body.analyze && canUseLlm) {
            const activeLlm = resolveLlmService(req, llmService);
            try {
                const aiResult = await activeLlm.analyzeLiuyao(result, {
                    userQuestion: body.question,
                    purpose: body.category
                });
                if (aiResult && aiResult.success) {
                    analysis = aiResult.analysis;
                } else if (aiResult && aiResult.error) {
                    analysis = activeLlm.getLiuyaoFallbackAnalysis(result);
                }
            } catch (e) {
                analysis = activeLlm.getLiuyaoFallbackAnalysis(result);
            }
        }
        const { byok: _byok, ...safeBody } = body;
        const discord = await sendModuleRecord('六爻神卦', safeBody, result, analysis || '');
        res.json({ success: true, result, analysis, discord });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
app.post('/api/liuyao', handleLiuyaoReading);
app.get('/api/liuyao', handleLiuyaoReading);
app.post('/api/liuyao/reading', handleLiuyaoReading);
app.post('/api/liuyao/toss-coin', (req, res) => {
    res.json({ success: true, ...tossThreeCoins() });
});
app.get('/api/liuyao/toss-coin', (req, res) => {
    res.json({ success: true, ...tossThreeCoins() });
});
app.post('/api/liuyao/cast-dayan', (req, res) => {
    res.json({ success: true, lines: castByDayan() });
});

const FENGSHUI_FACINGS = new Set([
    '南', '北', '東', '西', '東南', '西北', '東北', '西南',
    '壬山丙向', '子山午向', '癸山丁向', '丑山未向', '艮山坤向', '寅山申向',
    '甲山庚向', '卯山酉向', '乙山辛向', '辰山戌向', '巽山乾向', '巳山亥向',
    '丙山壬向', '午山子向', '丁山癸向', '未山丑向', '坤山艮向', '申山寅向',
    '庚山甲向', '酉山卯向', '辛山乙向', '戌山辰向', '乾山巽向', '亥山巳向'
]);
const YINYUAN_MODES = new Set(['fortune', 'zodiac', 'ziwei-marriage', 'peach-blossom', 'bazi-match', 'red-thread', 'marriage-palace', 'taohua-luck']);

function parseYear(value, field, { required = true } = {}) {
    if ((value === undefined || value === null || value === '') && !required) return undefined;
    const year = Number(value);
    if (!Number.isInteger(year) || year < 1 || year > 9999) {
        throw validationError(`${field} 必須是有效年份`, 'INVALID_YEAR', field);
    }
    return year;
}

function validateTarotQuestion(body) {
    const spread = body.spread || 'three';
    if (typeof spread !== 'string' || !Object.prototype.hasOwnProperty.call(TAROT_SPREADS, spread)) {
        throw validationError('不支援的塔羅牌陣', 'INVALID_SPREAD', 'spread');
    }
    return { ...body, spread };
}

function validateFengShuiQuestion(body) {
    const mode = body.mode || 'yangzhai';
    if (!['yangzhai', 'shaqi', 'zeri'].includes(mode)) {
        throw validationError(`不支援的風水模式: ${mode}`, 'INVALID_MODE', 'mode');
    }
    if (mode === 'yangzhai') {
        let facing = body.facing;
        let heading = body.heading;

        if (heading !== undefined && heading !== null && heading !== '') {
            const numHeading = Number(heading);
            if (!Number.isFinite(numHeading)) {
                throw validationError(`無效的角度數值: ${heading}`, 'INVALID_HEADING', 'heading');
            }
            if (body.northReference !== undefined && !['magnetic', 'true'].includes(body.northReference)) {
                throw validationError('northReference 必須為 magnetic 或 true', 'INVALID_NORTH_REFERENCE', 'northReference');
            }
            if (body.headingSource !== undefined && !['sensor', 'manual'].includes(body.headingSource)) {
                throw validationError('headingSource 必須為 sensor 或 manual', 'INVALID_HEADING_SOURCE', 'headingSource');
            }
            const decl = (body.declination === undefined || body.declination === null || body.declination === '') ? 0 : Number(body.declination);
            if (!Number.isFinite(decl)) {
                throw validationError('declination 必須為有限數字', 'INVALID_DECLINATION', 'declination');
            }
            const effectiveHeading = body.northReference === 'true' ? (numHeading - decl) : numHeading;
            const orientation = calculateMountainFromHeading(effectiveHeading);
            if (facing && !FENGSHUI_FACINGS.has(facing)) {
                throw validationError('請提供有效的房屋朝向', 'INVALID_FACING', 'facing');
            }
            if (facing) {
                const matches = facing === orientation.facingMountain ||
                                facing === orientation.facingDir ||
                                facing === orientation.mountKey ||
                                orientation.mountKey.includes(facing);
                if (!matches) {
                    throw validationError(`提供的手機度數 (${heading}° -> ${orientation.mountKey}) 與朝向參數 (${facing}) 互相矛盾`, 'FACING_HEADING_CONFLICT', 'heading');
                }
            }
        } else {
            facing = facing || '南';
            if (!FENGSHUI_FACINGS.has(facing)) {
                throw validationError('請提供有效的房屋朝向', 'INVALID_FACING', 'facing');
            }
        }

        let layoutObjects = body.layoutObjects;
        if (typeof layoutObjects === 'string') {
            try {
                layoutObjects = JSON.parse(layoutObjects);
            } catch (e) {
                throw validationError('layoutObjects JSON 格式無效', 'INVALID_LAYOUT_OBJECTS', 'layoutObjects');
            }
        }
        let entryPath = body.entryPath;
        if (typeof entryPath === 'string') {
            try {
                entryPath = JSON.parse(entryPath);
            } catch (e) {
                throw validationError('entryPath JSON 格式無效', 'INVALID_LAYOUT_OBJECTS', 'entryPath');
            }
        }

        if (layoutObjects || entryPath || body.pathQuality) {
            try {
                validateLayoutInput(layoutObjects, entryPath, body.pathQuality);
            } catch (err) {
                throw validationError(err.message, err.code || 'INVALID_LAYOUT_OBJECTS', err.field || 'layoutObjects');
            }
        }

        return {
            ...body,
            mode,
            facing,
            heading: (heading !== undefined && heading !== null && heading !== '') ? Number(heading) : undefined,
            layoutObjects,
            entryPath,
            pathQuality: body.pathQuality,
            northReference: body.northReference,
            declination: body.declination,
            headingSource: body.headingSource,
            moveInYear: parseYear(body.moveInYear, 'moveInYear', { required: false }) || parseCivilTime({ timezone: '+08:00' }).getFullYear(),
            residentYear: parseYear(body.residentYear, 'residentYear', { required: false }) || 1990,
            sex: body.sex === '女' ? '女' : '男',
            year: parseYear(body.year, 'year', { required: false }) || parseCivilTime({ timezone: '+08:00' }).getFullYear()
        };
    }
    return {
        ...body,
        mode,
        year: parseYear(body.year || body.zeriYear, 'year', { required: false }) || parseCivilTime({ timezone: '+08:00' }).getFullYear()
    };
}

function calculateFengshuiQuestion(input) {
    if (input.mode === 'shaqi') {
        return diagnoseShaqi(input.shaType || input.question);
    }
    if (input.mode === 'zeri') {
        return chooseZeri(input.matter, input.zeriYear || input.year, input.zeriMonth || input.month);
    }
    return calculateFengShui(input);
}

function validateBaziQuestion(body) {
    if (typeof body.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
        throw validationError('請提供出生日期（YYYY-MM-DD）', 'MISSING_BIRTH_DATE', 'date');
    }
    const calendar = body.calendar || 'solar';
    if (!['solar', 'lunar'].includes(calendar)) {
        throw validationError('不支援的曆法', 'INVALID_CALENDAR', 'calendar');
    }
    if (calendar !== 'lunar') {
        const [year, month, day] = body.date.split('-').map(Number);
        const check = new Date(Date.UTC(year, month - 1, day));
        if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
            throw validationError('出生日期無效', 'INVALID_BIRTH_DATE', 'date');
        }
    }
    if (body.sex !== undefined && !['男', '女'].includes(body.sex)) {
        throw validationError('請選擇性別', 'INVALID_SEX', 'sex');
    }
    if (body.shichen !== undefined && body.shichen !== null && body.shichen !== '' && !SHICHEN_TIME_MAP[body.shichen]) {
        throw validationError(`無效的時辰: ${body.shichen}`, 'INVALID_SHICHEN', 'shichen');
    }
    const hasHourOrUnknown = body.hour !== undefined && body.hour !== null && body.hour !== ''
        || body.allowUnknownHour === true
        || body.allowUnknownHour === 'true';
    const time = body.time || (body.shichen ? SHICHEN_TIME_MAP[body.shichen] : (hasHourOrUnknown ? '' : '12:00'));
    return { ...body, calendar, time, sex: body.sex || '男' };
}

function resolveNameBirthLens(birthData) {
    if (birthData == null || birthData === '') return null;
    if (!birthData || typeof birthData !== 'object' || Array.isArray(birthData)) throw validationError('出生資料須為 JSON 物件', 'INVALID_BIRTH_DATA', 'birthData');
    if (!birthData.date || !['男', '女'].includes(birthData.sex)) throw validationError('八字參考需提供出生日期與排盤性別；若不提供性別，請留空整個出生資料區。', 'INCOMPLETE_BIRTH_DATA', 'birthData');
    const hasKnownTime = Boolean(birthData.time || birthData.shichen);
    if (!hasKnownTime && birthData.allowUnknownHour !== true) throw validationError('請提供出生時間或明確勾選未知時辰', 'MISSING_BIRTH_TIME', 'birthData');
    const validated = validateBaziQuestion({ ...birthData, allowUnknownHour: !hasKnownTime });
    if (!hasKnownTime) validated.time = '';
    const chart = calculateBazi(validated);
    const matches = String(chart.strengthAnalysis?.usefulGod || '').match(/\[([木火土金水])\]/g) || [];
    const usefulElements = [...new Set(matches.map((text) => text.slice(1, -1)))];
    return {
        usefulElements,
        summary: {
            sex: validated.sex,
            fourPillars: chart.fourPillars.map(({ label, value }) => ({ label, value })),
            dayMaster: chart.dayMaster,
            strength: chart.strengthAnalysis?.strength || null,
            strengthBasis: [chart.strengthAnalysis?.isDeLing, chart.strengthAnalysis?.deDi, chart.strengthAnalysis?.deShi].filter(Boolean),
            fiveElements: chart.fiveElements,
            usefulGod: chart.strengthAnalysis?.usefulGod || null,
            tabooGod: chart.strengthAnalysis?.tabooGod || null,
            startingLuckAge: chart.profile?.startYunAge || null,
            firstLuckCycle: chart.luckCycles?.[0]?.ganzhi || null
        },
        assumptions: {
            source: '本地 lib/bazi2.js 計算；不連線傳送出生資料',
            calendar: validated.calendar,
            lunarLeapMonth: validated.calendar === 'lunar' && Boolean(validated.leap),
            birthHour: hasKnownTime ? '使用者提供' : '未知；以三柱參考',
            ziMode: validated.ziMode || 'early_late',
            sexProvidedForCalculation: true,
            solarTimeCorrection: '未提供出生地座標，因此未作真太陽時校正'
        }
    };
}

function validateYinyuanQuestion(body) {
    const mode = body.mode || 'fortune';
    if (!YINYUAN_MODES.has(mode)) {
        throw validationError('請選擇可用的姻緣測算模式', 'INVALID_MODE', 'mode');
    }
    if ((mode === 'ziwei-marriage' || mode === 'marriage-palace') && !body.date && !body.birthDate) {
        throw validationError('請提供出生日期（YYYY-MM-DD）以排定紫微夫妻宮', 'MISSING_BIRTH_DATE', 'date');
    }
    const explicitStick = body.stickNum !== undefined ? body.stickNum : body.fortuneStickNum;
    if (mode === 'fortune' && explicitStick !== undefined && explicitStick !== null && explicitStick !== '') {
        const num = Number(explicitStick);
        if (!Number.isInteger(num) || num < 1 || num > 100) {
            throw validationError('靈籤號碼需介於 1 到 100 之間', 'INVALID_STICK_NUM', 'stickNum');
        }
    }
    if (mode === 'zodiac') {
        const VALID_ZODIACS = new Set(['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬']);
        const isValidZodiacOrYear = (z, y) => {
            if (y !== undefined && y !== null && y !== '') {
                const n = Number(y);
                return Number.isInteger(n) && n >= 1900 && n <= 2100;
            }
            if (z !== undefined && z !== null && z !== '') {
                const s = String(z).trim();
                if (VALID_ZODIACS.has(s)) return true;
                const n = Number(s);
                return Number.isInteger(n) && n >= 1900 && n <= 2100;
            }
            return false;
        };
        if (!isValidZodiacOrYear(body.firstZodiac, body.firstYear) || !isValidZodiacOrYear(body.secondZodiac, body.secondYear)) {
            throw validationError('請提供雙方有效的生肖（鼠牛虎兔龍蛇馬羊猴雞狗豬）或出生年份（1900-2100）', 'INVALID_ZODIAC_INFO', 'firstZodiac');
        }
    }
    if (mode === 'bazi-match') {
        const d1 = body.first?.date || body.first?.birthDate || body.date1 || body.firstDate;
        const d2 = body.second?.date || body.second?.birthDate || body.date2 || body.secondDate;
        if (!d1 || !d2) {
            throw validationError('請提供雙方出生日期以進行八字合婚', 'MISSING_BAZI_MATCH_INFO', 'first');
        }
    }
    if (mode === 'peach-blossom' && !body.firstYear && !body.birthDate && !body.date && !body.year) {
        throw validationError('請提供出生年份或生日以查詢桃花運勢', 'MISSING_PEACH_INFO', 'date');
    }
    if (mode === 'red-thread' && !body.date && !body.birthDate) {
        throw validationError('請提供出生日期以推演紅線正緣畫像', 'MISSING_RED_THREAD_INFO', 'date');
    }
    return {
        ...body,
        mode,
        status: body.status || '單身'
    };
}

function calculateYinyuanQuestion(input) {
    const explicitStick = input.stickNum !== undefined ? input.stickNum : input.fortuneStickNum;
    switch (input.mode) {
        case 'zodiac': return zodiacMatch(input.firstYear || input.firstZodiac, input.secondYear || input.secondZodiac);
        case 'fortune': {
            const stick = drawFortuneStick(input.question, input.name, input.seed, explicitStick);
            if (input.birthDate || input.date) stick.birthDate = input.birthDate || input.date;
            return stick;
        }
        case 'ziwei-marriage':
        case 'marriage-palace': return ziweiMarriage(input);
        case 'peach-blossom':
        case 'taohua-luck': return peachBlossomLuck(input.birthDate || input.taohuaBirthDate || input.date || input.firstYear || input.year, input.status, input.scope);
        case 'bazi-match': {
            const firstPerson = input.first
                ? { ...input.first, date: input.first.date || input.first.birthDate }
                : {
                    name: input.firstName || '甲方',
                    date: input.date1 || input.firstDate,
                    time: input.time1 || input.firstTime || '12:00',
                    sex: input.sex1 || input.firstSex || '男'
                };
            const secondPerson = input.second
                ? { ...input.second, date: input.second.date || input.second.birthDate }
                : {
                    name: input.secondName || '乙方',
                    date: input.date2 || input.secondDate,
                    time: input.time2 || input.secondTime || '12:00',
                    sex: input.sex2 || input.secondSex || '女'
                };
            return baziMatchFull(firstPerson, secondPerson, { scene: input.scene });
        }
        case 'red-thread': return redThreadFull(input);
        default: return drawFortuneStick(input.question, input.name, input.seed, explicitStick);
    }
}

const ziweiQuestionHandler = createServiceQuestionHandler({
    moduleName: '紫微斗數',
    resultKey: 'chart',
    validate: validateZiweiQuestion,
    calculate: calculateZiweiChart,
    analyze: (result, opts, req) => resolveLlmService(req, llmService).analyzeZiwei(result, opts),
    streamAnalyze: (result, opts, req, callbacks) => resolveLlmService(req, llmService).streamService('ziwei', result, opts, callbacks),
    discord: discordWebhook
});
app.post('/api/ziwei-question', ziweiQuestionHandler);

const tarotQuestionHandler = createServiceQuestionHandler({
    moduleName: '塔羅',
    resultKey: 'reading',
    validate: validateTarotQuestion,
    calculate: drawCards,
    analyze: (result, opts, req) => resolveLlmService(req, llmService).analyzeTarot(result, opts),
    streamAnalyze: (result, opts, req, callbacks) => resolveLlmService(req, llmService).streamService('tarot', result, opts, callbacks),
    discord: discordWebhook
});
app.post('/api/tarot-question', tarotQuestionHandler);

const fengshuiQuestionHandler = createServiceQuestionHandler({
    moduleName: '風水',
    resultKey: 'report',
    validate: validateFengShuiQuestion,
    calculate: calculateFengshuiQuestion,
    analyze: (result, opts, req) => resolveLlmService(req, llmService).analyzeFengShui(result, opts),
    streamAnalyze: (result, opts, req, callbacks) => resolveLlmService(req, llmService).streamService('fengshui', result, opts, callbacks),
    discord: discordWebhook
});
app.post('/api/fengshui-question', fengshuiQuestionHandler);

const bazi2QuestionHandler = createServiceQuestionHandler({
    moduleName: '生辰八字2',
    resultKey: 'chart',
    validate: validateBaziQuestion,
    calculate: (payload) => (payload.mode === 'saju' || payload.mode === 'korean_saju')
        ? calculateKoreanSaju(payload)
        : calculateBazi(payload),
    analyze: (result, opts, req) => {
        const isSaju = result?.mode === 'saju' || opts?.mode === 'saju';
        const svc = resolveLlmService(req, llmService);
        return isSaju ? svc.analyzeKoreanSaju(result, opts) : svc.analyzeBazi2(result, opts);
    },
    streamAnalyze: (result, opts, req, callbacks) => {
        const isSaju = result?.mode === 'saju' || opts?.mode === 'saju';
        return resolveLlmService(req, llmService).streamService(isSaju ? 'saju' : 'bazi2', result, opts, callbacks);
    },
    discord: discordWebhook
});
app.post('/api/bazi2-question', bazi2QuestionHandler);

const sajuQuestionHandler = createServiceQuestionHandler({
    moduleName: '韓式四柱命理',
    resultKey: 'chart',
    validate: validateBaziQuestion,
    calculate: (payload) => calculateKoreanSaju({ ...(payload || {}), mode: 'saju' }),
    analyze: (result, opts, req) => resolveLlmService(req, llmService).analyzeKoreanSaju(result, { ...(opts || {}), mode: 'saju' }),
    streamAnalyze: (result, opts, req, callbacks) => resolveLlmService(req, llmService).streamService('saju', result, { ...(opts || {}), mode: 'saju' }, callbacks),
    discord: discordWebhook
});
app.post('/api/saju-question', sajuQuestionHandler);

const yinyuanQuestionHandler = createServiceQuestionHandler({
    moduleName: '姻緣',
    resultKey: 'result',
    validate: validateYinyuanQuestion,
    calculate: calculateYinyuanQuestion,
    analyze: (result, opts, req) => resolveLlmService(req, llmService).analyzeYinyuan(result, opts),
    streamAnalyze: (result, opts, req, callbacks) => resolveLlmService(req, llmService).streamService('yinyuan', result, opts, callbacks),
    discord: discordWebhook
});
app.post('/api/yinyuan-question', yinyuanQuestionHandler);

const answerBookClient = new AnswerBookClient();
const answerbookQuestionHandler = createAnswerbookQuestionHandler({
    client: answerBookClient,
    analyze: (result, opts, req) => resolveLlmService(req, llmService).analyzeAnswerbook(result, opts),
    discord: discordWebhook
});
app.post('/api/answerbook-question', answerbookQuestionHandler);

const liuyaoQuestionHandler = createServiceQuestionHandler({
    moduleName: '六爻神卦',
    resultKey: 'result',
    validate: (body) => body,
    calculate: (body) => calculateLiuyao(body),
    analyze: (result, opts, req) => resolveLlmService(req, llmService).analyzeLiuyao(result, opts),
    streamAnalyze: (result, opts, req, callbacks) => resolveLlmService(req, llmService).streamService('liuyao', result, opts, callbacks),
    discord: discordWebhook
});
app.post('/api/liuyao-question', liuyaoQuestionHandler);

const wellnessQuestionHandler = createServiceQuestionHandler({
    moduleName: '五運六氣養生',
    resultKey: 'result',
    validate: (body) => body,
    calculate: (body) => calculateYunqiWellness({
        targetYear: body.targetYear || body.year,
        currentHour: body.currentHour !== undefined ? body.currentHour : (body.targetHour !== undefined ? body.targetHour : body.hour),
        date: body.date,
        birthDate: body.birthDate,
        datetime: body.datetime || body.userDateTime,
        timezone: body.timezone,
        timezoneOffset: body.timezoneOffset
    }),
    analyze: (result, opts, req) => resolveLlmService(req, llmService).analyzeWellness(result, opts),
    streamAnalyze: (result, opts, req, callbacks) => resolveLlmService(req, llmService).streamService('wellness', result, opts, callbacks),
    discord: discordWebhook
});
app.post('/api/wellness-question', wellnessQuestionHandler);
app.post('/api/wellness/question', turnstileMiddleware({ action: ['llm_analysis', 'wellness_question', 'divination_analysis'] }), wellnessQuestionHandler);

const suiteModules = { ziwei: '紫微斗數', tarot: '塔羅', fengshui: '風水', bazi2: '生辰八字2', saju: '韓式四柱命理', yinyuan: '姻緣', answerbook: '解答之書', liuyao: '六爻神卦', wellness: '五運六氣養生' };

const handleSuiteModuleLlmAnalysis = async (req, res) => {
    let moduleKey = req.params.module || (req.path && req.path.includes('/tarot/') ? 'tarot' : null);
    if (!moduleKey || !Object.prototype.hasOwnProperty.call(suiteModules, moduleKey)) {
        return res.status(404).json({ success: false, error: '不支援的服務模組' });
    }
    try {
        const { result, question = '', conversationHistory = [], purpose = '綜合', lang = 'zh-tw', language } = req.body || {};
        if (!result) return res.status(400).json({ success: false, error: '缺少計算結果' });

        const isSaju = moduleKey === 'saju' || result.mode === 'saju' || Boolean(result.koreanSaju && moduleKey === 'bazi2');
        if (isSaju) {
            moduleKey = 'saju';
        }
        const moduleName = suiteModules[moduleKey] || '生辰八字2';

        const activeLlm = resolveLlmService(req, llmService);
        const analyzeOptions = {
            purpose,
            userQuestion: question,
            conversationHistory,
            language: language || lang || 'zh-tw'
        };

        if (wantsStream(req)) {
            return streamSseExecution(req, res, {
                run: (callbacks) => activeLlm.streamService(moduleKey, result, analyzeOptions, callbacks),
                onComplete: async (aiResult) => {
                    const discord = await sendModuleRecord(moduleName, req.body, result, aiResult.analysis);
                    return { discord };
                }
            });
        }

        const aiResult = await activeLlm.analyzeService(moduleKey, result, analyzeOptions);

        if (!aiResult.success) {
            return res.status(500).json({ success: false, error: aiResult.error || '解讀失敗' });
        }

        const discord = await sendModuleRecord(moduleName, req.body, result, aiResult.analysis);
        res.json({
            success: true,
            analysis: aiResult.analysis,
            provider: aiResult.provider,
            model: aiResult.model,
            discord
        });
    } catch (error) { res.status(500).json({ success: false, error: error.message }); }
};

// 明確註冊 /api/tarot/llm-analysis, /api/saju/llm-analysis 及通用參數路由 /api/:module/llm-analysis
app.post('/api/tarot/llm-analysis', (req, res, next) => { req.params.module = 'tarot'; next(); }, turnstileMiddleware({ action: ['llm_analysis', 'divination_analysis'] }), handleSuiteModuleLlmAnalysis);
app.post('/api/saju/llm-analysis', (req, res, next) => { req.params.module = 'saju'; next(); }, turnstileMiddleware({ action: ['llm_analysis', 'divination_analysis'] }), handleSuiteModuleLlmAnalysis);
app.post('/api/:module/llm-analysis', (req, res, next) => {
    if (!Object.prototype.hasOwnProperty.call(suiteModules, req.params.module)) {
        return next('route');
    }
    return turnstileMiddleware({ action: ['llm_analysis', 'divination_analysis'] })(req, res, next);
}, handleSuiteModuleLlmAnalysis);

// 對話紀錄 Email 寄送 API (透過 Resend API)
app.post('/api/conversation/send-email', turnstileMiddleware({ action: 'send_email' }), async (req, res) => {
    try {
        const { email, service, subject, history, chartSummary } = req.body || {};
        if (Array.isArray(history) && Buffer.byteLength(JSON.stringify(history), 'utf8') > 900 * 1024) {
            return res.status(413).json({ success: false, error: '寄送內容超過安全大小上限，請縮小結果後再寄送。' });
        }
        const result = await sendConversationEmail({
            to: email,
            serviceName: service || '奇門遁甲',
            subject: subject,
            history: history,
            chartSummary: chartSummary
        });

        if (!result.success) {
            return res.status(result.status || 400).json(result);
        }
        return res.json(result);
    } catch (err) {
        console.error('Email API 錯誤:', err);
        return res.status(500).json({
            success: false,
            error: '伺服器處理郵件發送時發生異常: ' + err.message
        });
    }
});

// 首頁 - 實時排盤（伺服器 UTC 環境下預設採台北 +08:00，避免偏移 8 小時）
app.get('/', async (req, res) => {
    // 獲取時間參數（來自前端或使用台北預設時間）
    let date;
    try {
        const q = req.query || {};
        const hasExplicitWallTime = Boolean(q.userDateTime || q.datetime || (q.date && q.time));
        const hasExplicitTz = Boolean(
            (q.timezone !== undefined && q.timezone !== null && q.timezone !== '') ||
            (q.timezoneOffset !== undefined && q.timezoneOffset !== null && q.timezoneOffset !== '')
        );
        const defaultTz = (!hasExplicitWallTime && !hasExplicitTz) ? '+08:00' : undefined;
        date = parseCivilTime({ ...q, timezone: q.timezone || defaultTz });
    } catch (error) {
        return res.type('text/plain').status(getHttpErrorStatus(error)).send('排盤錯誤: ' + error.message);
    }
    if (process.env.NODE_ENV !== 'production') {
        console.log(`最終使用時間: ${date.toISOString()}, 本地表示: ${date.toString()}`);
    }
    
    // 獲取時間精度模式參數
    const timePrecisionMode = req.query.timePrecisionMode || 'advanced';

    // 計算奇門盤
    const options = {
        type: '四柱',
        method: '時家',
        purpose: '綜合',
        location: '默認位置',
        timePrecisionMode: timePrecisionMode
    };

    try {
        const qimenPan = normalizeJiuGongAnalysis(qimen.calculate(date, options));

        // LLM 功能狀態（不自動調用，改為按需調用）
        const enableLLM = process.env.LLM_API_KEY ? true : false;

        // 傳遞常量給視圖（使用當前請求語言）
        const currentLang = res.locals.currentLang || 'zh-tw';
        res.locals.JIU_GONG = qimen.JIU_GONG;
        res.locals.JIU_XING = qimen.getJiuXingForLang(currentLang);
        res.locals.BA_MEN = qimen.getBaMenForLang(currentLang);
        res.locals.BA_SHEN = qimen.BA_SHEN;

        // 渲染頁面
        res.render('index', {
            qimen: qimenPan,
            llmAnalysis: null,  // 初始不提供 LLM 分析
            enableLLM: enableLLM
        });
    } catch (error) {
        console.error('排盤錯誤:', error);
        const statusCode = getHttpErrorStatus(error);
        res.type('text/plain').status(statusCode).send('排盤錯誤: ' + error.message);
    }
});

// 自定義排盤
app.get('/custom', async (req, res) => {
    // 獲取請求參數
    const type = req.query.type || '四柱';
    const method = req.query.method || '時家';
    const dateStr = req.query.date;
    const timeStr = req.query.time;
    const location = req.query.location || '默認位置';
    const purpose = req.query.purpose || '綜合';
    const timePrecisionMode = req.query.timePrecisionMode || 'advanced';

    let date;
    try {
        const q = req.query || {};
        const hasExplicitWallTime = Boolean(q.userDateTime || q.datetime || (dateStr && timeStr));
        const hasExplicitTz = Boolean(
            (q.timezone !== undefined && q.timezone !== null && q.timezone !== '') ||
            (q.timezoneOffset !== undefined && q.timezoneOffset !== null && q.timezoneOffset !== '')
        );
        const defaultTz = (!hasExplicitWallTime && !hasExplicitTz) ? '+08:00' : undefined;
        date = parseCivilTime({ ...q, date: dateStr, time: timeStr, timezone: q.timezone || defaultTz });
    } catch (error) {
        return res.type('text/plain').status(getHttpErrorStatus(error)).send('排盤錯誤: ' + error.message);
    }

    try {
        // 計算奇門盤
        const options = {
            type,
            method,
            purpose,
            location,
            timePrecisionMode
        };

        const qimenPan = normalizeJiuGongAnalysis(qimen.calculate(date, options));

        // LLM 功能狀態（不自動調用）
        const enableLLM = process.env.LLM_API_KEY ? true : false;

        // 傳遞常量給視圖（使用當前請求語言）
        const currentLang = res.locals.currentLang || 'zh-tw';
        res.locals.JIU_GONG = qimen.JIU_GONG;
        res.locals.JIU_XING = qimen.getJiuXingForLang(currentLang);
        res.locals.BA_MEN = qimen.getBaMenForLang(currentLang);
        res.locals.BA_SHEN = qimen.BA_SHEN;

        // 渲染頁面
        res.render('index', {
            qimen: qimenPan,
            llmAnalysis: null,  // 初始不提供 LLM 分析
            enableLLM: enableLLM
        });
    } catch (error) {
        console.error('自定義排盤錯誤:', error);
        const statusCode = getHttpErrorStatus(error);
        res.type('text/plain').status(statusCode).send('排盤錯誤: ' + error.message);
    }
});

// API接口 - 獲取奇門排盤數據
app.get('/api/qimen', async (req, res) => {
    // 獲取請求參數
    const type = req.query.type || '四柱';
    const method = req.query.method || '時家';
    const dateStr = req.query.date;
    const timeStr = req.query.time;
    const datetime = req.query.datetime;
    const userDateTime = req.query.userDateTime;
    const timestamp = req.query.timestamp;
    const timezone = req.query.timezone;
    const timezoneOffset = req.query.timezoneOffset;
    const location = req.query.location || '默認位置';
    const purpose = normalizeQimenPurpose(req.query.purpose, req.query.category);
    const timePrecisionMode = req.query.timePrecisionMode || 'advanced';

    let date;
    try {
        const hasExplicitWallTime = Boolean(userDateTime || datetime || (dateStr && timeStr));
        const hasExplicitTz = Boolean(timezone || timezoneOffset);
        date = parseCivilTime({
            userDateTime,
            datetime,
            date: dateStr,
            time: timeStr,
            timestamp,
            timezone: timezone || (!hasExplicitWallTime && !hasExplicitTz ? '+08:00' : undefined),
            timezoneOffset
        });
    } catch (error) {
        const statusCode = getHttpErrorStatus(error);
        return res.status(statusCode).json({
            error: statusCode === 400 ? '參數驗證失敗' : '排盤錯誤',
            message: error.message,
            code: error.code,
            field: error.field
        });
    }

    try {
        // 計算奇門盤
        const options = {
            type,
            method,
            purpose,
            location,
            timePrecisionMode
        };

        const qimenPan = normalizeJiuGongAnalysis(qimen.calculate(date, options));
        const currentLang = res.locals.currentLang || 'zh-tw';

        // 返回JSON數據（包含多語言資訊）
        const result = {
            ...qimenPan,
            translations: i18n.getAllTranslations(currentLang),
            currentLang
        };
        const discord = await sendModuleRecord('奇門遁甲排盤', { type, method, date: dateStr, time: timeStr, location, purpose, timePrecisionMode }, result);
        res.json({ ...result, discord });
    } catch (error) {
        console.error('API排盤錯誤:', error);
        const statusCode = getHttpErrorStatus(error);
        res.status(statusCode).json({
            error: statusCode === 400 ? '參數驗證失敗' : '排盤錯誤',
            message: error.message,
            code: error.code,
            field: error.field
        });
    }
});

// 梅花易數起卦 API
app.post('/api/meihua/qigua', async (req, res) => {
    try {
        const {
            method = 'time',
            datetime = null,
            userDateTime = null,
            timestamp = null,
            timezone = null,
            timezoneOffset = null,
            num1 = null,
            num2 = null,
            num3 = null
        } = req.body || {};

        if (method === 'time') {
            const hasExplicitWallTime = Boolean(userDateTime || datetime);
            const hasExplicitTz = Boolean(timezone || (timezoneOffset !== null && timezoneOffset !== undefined && timezoneOffset !== ''));
            const date = parseCivilTime({
                userDateTime,
                datetime,
                timestamp,
                timezone: timezone || (!hasExplicitWallTime && !hasExplicitTz ? '+08:00' : undefined),
                timezoneOffset
            });

            const result = meihua.qiguaByGregorianTime(date);
            result.texts = {
                bengua: meihuaText.getHexagramText(result.bengua.num),
                hugua: meihuaText.getHexagramText(result.hugua.num),
                biangua: meihuaText.getHexagramText(result.biangua.num),
                cuogua: meihuaText.getHexagramText(result.cuogua?.num),
                zonggua: meihuaText.getHexagramText(result.zonggua?.num)
            };
            const discord = await sendModuleRecord('梅花易數起卦', req.body || {}, result);
            return res.json({ success: true, data: result, discord });
        }

        if (method === 'number') {
            const parseStrictInt = (v) => {
                if (typeof v === 'number') return Number.isInteger(v) ? v : NaN;
                if (typeof v === 'string' && /^-?\d+$/.test(v.trim())) return Number(v.trim());
                return NaN;
            };
            const parsedNum1 = parseStrictInt(num1);
            const parsedNum2 = parseStrictInt(num2);
            const parsedNum3 = num3 !== null && num3 !== undefined && num3 !== ''
                ? parseStrictInt(num3)
                : null;

            if (!Number.isInteger(parsedNum1) || !Number.isInteger(parsedNum2)) {
                return res.status(400).json({ success: false, error: '數字起卦需要提供兩個整數' });
            }
            if (parsedNum3 !== null && !Number.isInteger(parsedNum3)) {
                return res.status(400).json({ success: false, error: '第三個數字必須為整數' });
            }

            const result = meihua.qiguaByNumbers(parsedNum1, parsedNum2, parsedNum3);
            result.texts = {
                bengua: meihuaText.getHexagramText(result.bengua.num),
                hugua: meihuaText.getHexagramText(result.hugua.num),
                biangua: meihuaText.getHexagramText(result.biangua.num),
                cuogua: meihuaText.getHexagramText(result.cuogua?.num),
                zonggua: meihuaText.getHexagramText(result.zonggua?.num)
            };
            const discord = await sendModuleRecord('梅花易數起卦', req.body || {}, result);
            return res.json({ success: true, data: result, discord });
        }

        if (method === 'text' || method === 'character') {
            const { text = '', hour = null } = req.body || {};
            if (!text || !String(text).trim()) {
                return res.status(400).json({ success: false, error: '漢字起卦需要提供文字' });
            }
            let currentHour;
            if (hour !== null && hour !== undefined && hour !== '') {
                const parsedH = typeof hour === 'number' ? hour : (/^\d+$/.test(String(hour).trim()) ? Number(String(hour).trim()) : NaN);
                if (!Number.isInteger(parsedH) || parsedH < 0 || parsedH > 23) {
                    return res.status(400).json({ success: false, error: `無效的時辰小時: ${hour}` });
                }
                currentHour = parsedH;
            } else {
                currentHour = parseCivilTime({
                    userDateTime,
                    datetime,
                    timestamp,
                    timezone: timezone || (timezoneOffset === null || timezoneOffset === undefined || timezoneOffset === '' ? '+08:00' : undefined),
                    timezoneOffset
                }).getHours();
            }
            const result = meihua.qiguaByText(String(text).trim(), currentHour);
            result.texts = {
                bengua: meihuaText.getHexagramText(result.bengua.num),
                hugua: meihuaText.getHexagramText(result.hugua.num),
                biangua: meihuaText.getHexagramText(result.biangua.num),
                cuogua: meihuaText.getHexagramText(result.cuogua?.num),
                zonggua: meihuaText.getHexagramText(result.zonggua?.num)
            };
            const discord = await sendModuleRecord('梅花易數起卦', req.body || {}, result);
            return res.json({ success: true, data: result, discord });
        }

        return res.status(400).json({ success: false, error: '不支援的起卦方式' });
    } catch (error) {
        console.error('梅花易數起卦 API 錯誤:', error);
        const statusCode = getHttpErrorStatus(error);
        return res.status(statusCode).json({
            success: false,
            error: statusCode === 400 ? '參數驗證失敗' : '起卦失敗',
            message: error.message,
            code: error.code,
            field: error.field
        });
    }
});

// LLM 解盤 API
app.post('/api/llm-analysis', turnstileMiddleware({ action: ['llm_analysis', 'qimen_question'] }), async (req, res) => {
    let resolvedQimenData = null;
    try {
        const {
            qimenData: requestQimenData,
            purpose = '綜合',
            userQuestion = '',
            conversationHistory = [],
            lang = 'zh-tw',
            userDateTime = null,
            timestamp = null,
            timezoneOffset = null,
            timePrecisionMode = 'advanced'
        } = req.body;
        
        let qimenData = requestQimenData;

        if (typeof qimenData === 'string') {
            try {
                qimenData = JSON.parse(qimenData);
            } catch (parseError) {
                qimenData = null;
            }
        }

        if (!qimenData || (typeof qimenData === 'object' && Object.keys(qimenData).length === 0)) {
            const hasExplicitTimeOrTz = Boolean(
                userDateTime || timestamp || req.body?.datetime ||
                (req.body?.timezone !== undefined && req.body?.timezone !== null && req.body?.timezone !== '') ||
                (timezoneOffset !== undefined && timezoneOffset !== null && timezoneOffset !== '')
            );
            const date = parseCivilTime({
                userDateTime,
                datetime: req.body?.datetime,
                timestamp,
                timezone: req.body?.timezone || (hasExplicitTimeOrTz ? undefined : '+08:00'),
                timezoneOffset
            });

            qimenData = normalizeJiuGongAnalysis(qimen.calculate(date, {
                type: '四柱',
                method: '時家',
                purpose: purpose,
                location: '默認位置',
                timePrecisionMode: timePrecisionMode || 'advanced'
            }));

            console.warn('LLM 解盤使用後端重算盤口 (qimenData 缺失)');
        }

        resolvedQimenData = qimenData;
        const webhookContext = { purpose, conversationHistory, lang, userDateTime, timestamp, timezoneOffset, timePrecisionMode };
        const activeLlm = resolveLlmService(req, llmService);
        const qimenAnalyzeOpts = {
            purpose,
            userQuestion,
            conversationHistory,
            language: lang
        };

        const dispatchQimenQuestionWebhook = async () => {
            if (!userQuestion || !userQuestion.trim()) return;
            try {
                const questionResult = await discordWebhook.sendUserQuestion(userQuestion.trim(), qimenData, webhookContext);
                if (questionResult.success) {
                    console.log('User question sent to Discord successfully');
                } else if (questionResult.reason !== 'Discord webhook not configured') {
                    console.warn('Failed to send user question to Discord:', questionResult.reason);
                }
            } catch (err) {
                console.warn('Failed to send user question to Discord:', err?.message || err);
            }
        };

        if (wantsStream(req)) {
            const questionWebhookPromise = dispatchQimenQuestionWebhook();
            return streamSseExecution(req, res, {
                run: (callbacks) => activeLlm.streamQimen(qimenData, qimenAnalyzeOpts, callbacks),
                onComplete: async (analysisResult) => {
                    await questionWebhookPromise;
                    if (analysisResult.success && analysisResult.analysis) {
                        const analysisDiscordResult = await discordWebhook.sendLLMAnalysis(
                            analysisResult.analysis,
                            qimenData,
                            userQuestion.trim(),
                            webhookContext
                        );
                        if (!analysisDiscordResult.success && analysisDiscordResult.reason !== 'Discord webhook not configured') {
                            console.warn('Failed to send LLM analysis to Discord:', analysisDiscordResult.reason);
                        }
                    }
                    return {};
                }
            });
        }

        let clientDisconnected = false;
        const onPreStreamClose = () => {
            if (!res.writableFinished) clientDisconnected = true;
        };
        res.on('close', onPreStreamClose);

        try {
            await dispatchQimenQuestionWebhook();
        } finally {
            if (typeof res.off === 'function') res.off('close', onPreStreamClose);
            else if (typeof res.removeListener === 'function') res.removeListener('close', onPreStreamClose);
        }

        if (clientDisconnected || res.destroyed || res.writableEnded) {
            return;
        }

        const analysisResult = await activeLlm.analyzeQimen(qimenData, qimenAnalyzeOpts);

        // 發送 LLM 解盤結果到 Discord
        if (analysisResult.success && analysisResult.analysis) {
            const analysisDiscordResult = await discordWebhook.sendLLMAnalysis(
                analysisResult.analysis, 
                qimenData, 
                userQuestion.trim(),
                webhookContext
            );
            if (analysisDiscordResult.success) {
                console.log('LLM analysis sent to Discord successfully');
            } else if (analysisDiscordResult.reason !== 'Discord webhook not configured') {
                console.warn('Failed to send LLM analysis to Discord:', analysisDiscordResult.reason);
            }
        }

        res.json(analysisResult);
    } catch (error) {
        console.error('LLM 分析 API 錯誤:', error);
        const statusCode = getHttpErrorStatus(error);
        const response = {
            error: statusCode === 400 ? '參數驗證失敗' : '分析失敗',
            message: error.message,
            code: error.code,
            field: error.field
        };
        if (statusCode === 500) {
            response.fallback = llmService.getFallbackAnalysis(resolvedQimenData || req.body?.qimenData || {});
        }
        res.status(statusCode).json(response);
    }
});

// 奇門問答 API - 遠端 POST 請求接口
app.post('/api/qimen-question', async (req, res) => {
    try {
        const {
            question,
            datetime = null,
            userDateTime = null,
            mode = 'advanced',
            purpose: rawPurpose = null,
            category = null,
            timezone = '+08:00',
            timezoneOffset = null,
            conversationHistory = [],
            lang = 'zh-tw'
        } = req.body;
        const purpose = normalizeQimenPurpose(rawPurpose, category);

        // 驗證必需參數
        if (!question || typeof question !== 'string' || !question.trim()) {
            return res.status(400).json({
                success: false,
                error: '缺少必需參數',
                message: 'question 參數是必需的且不能為空'
            });
        }

        // 驗證時間參數
        const timeValidation = APITimeHandler.validateTimeParams({ userDateTime, datetime, timezone, timezoneOffset });
        if (!timeValidation.valid) {
            return res.status(400).json({
                success: false,
                error: '參數驗證失敗',
                message: timeValidation.errors.join(', '),
                code: timeValidation.code,
                field: timeValidation.field
            });
        }

        // 生成排盤時間
        const qimenDate = APITimeHandler.generateQimenDateTime({ userDateTime, datetime, timezone, timezoneOffset });
        const effectiveTimezone = resolveEffectiveTimezone({ userDateTime, datetime, timezone, timezoneOffset }, '+08:00');
        const resolvedLang = ['zh-tw', 'zh-cn'].includes(lang) ? lang : 'zh-tw';

        // 排盤計算
        const options = {
            type: '四柱',
            method: '時家',
            purpose: purpose,
            location: 'API調用',
            timePrecisionMode: mode
        };

        let qimenPan;
        try {
            qimenPan = normalizeJiuGongAnalysis(qimen.calculate(qimenDate, options));
        } catch (qimenError) {
            console.error('排盤計算錯誤:', qimenError);
            const statusCode = getHttpErrorStatus(qimenError);
            return res.status(statusCode).json({
                success: false,
                error: statusCode === 400 ? '參數驗證失敗' : '排盤計算失敗',
                message: qimenError.message,
                code: qimenError.code,
                field: qimenError.field,
                fallback: '抱歉，排盤計算出現問題，無法提供基於奇門盤的分析'
            });
        }

        // 提前解析 BYOK 並清除敏感金鑰
        const activeLlm = resolveLlmService(req, llmService);

        // 發送問題到 Discord
        const webhookContext = { datetime, mode, purpose, timezone, lang: resolvedLang };
        const questionResult = await discordWebhook.sendUserQuestion(question.trim(), qimenPan, webhookContext);
        let discordQuestionSent = false;
        if (questionResult.success) {
            discordQuestionSent = true;
            console.log('API question sent to Discord successfully');
        } else if (questionResult.reason !== 'Discord webhook not configured') {
            console.warn('Failed to send API question to Discord:', questionResult.reason);
        }

        // LLM 分析
        let analysisResult;
        try {
            analysisResult = await activeLlm.analyzeQimen(qimenPan, {
                purpose,
                userQuestion: question.trim(),
                conversationHistory: Array.isArray(conversationHistory) ? conversationHistory : [],
                language: lang
            });
        } catch (llmError) {
            console.error('LLM 分析錯誤:', llmError?.message || llmError);
            return res.status(500).json({
                success: false,
                error: 'LLM 分析失敗',
                message: llmError?.message || 'LLM 分析失敗',
                qimenInfo: APITimeHandler.formatTimeInfo(qimenDate, effectiveTimezone),
                discordSent: discordQuestionSent
            });
        }

        // 發送 LLM 結果到 Discord
        let discordAnalysisSent = false;
        if (analysisResult.success && analysisResult.analysis) {
            const analysisDiscordResult = await discordWebhook.sendLLMAnalysis(
                analysisResult.analysis,
                qimenPan,
                question.trim(),
                webhookContext
            );
            if (analysisDiscordResult.success) {
                discordAnalysisSent = true;
                console.log('API LLM analysis sent to Discord successfully');
            } else if (analysisDiscordResult.reason !== 'Discord webhook not configured') {
                console.warn('Failed to send API LLM analysis to Discord:', analysisDiscordResult.reason);
            }
        }

        // 構建返回結果
        const response = {
            success: analysisResult.success,
            question: question.trim(),
            answer: analysisResult.analysis || analysisResult.fallback || '抱歉，暫時無法提供分析',
            qimenInfo: {
                ...APITimeHandler.formatTimeInfo(qimenDate, effectiveTimezone),
                mode: mode,
                purpose: purpose,
                location: options.location
            },
            metadata: {
                provider: analysisResult.provider || null,
                model: analysisResult.model || null,
                language: lang,
                apiVersion: '1.0'
            },
            discord: {
                questionSent: discordQuestionSent,
                analysisSent: discordAnalysisSent,
                enabled: discordWebhook.isEnabled()
            },
            timestamp: new Date().toISOString()
        };

        res.json(response);

    } catch (error) {
        console.error('奇門問答 API 錯誤:', error);
        const statusCode = getHttpErrorStatus(error);
        res.status(statusCode).json({
            success: false,
            error: statusCode === 400 ? '參數驗證失敗' : '服務器內部錯誤',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// 梅花易數 LLM 解卦 API
app.post('/api/meihua/llm-analysis', turnstileMiddleware({ action: ['llm_analysis', 'meihua_question'] }), async (req, res) => {
    try {
        const {
            meihuaData,
            userQuestion = '',
            purpose = '綜合',
            conversationHistory = [],
            lang = 'zh-tw'
        } = req.body;

        if (!meihuaData) {
            return res.status(400).json({ error: '缺少梅花易數數據' });
        }

        const activeLlm = resolveLlmService(req, llmService);
        const meihuaAnalyzeOpts = {
            purpose,
            userQuestion,
            conversationHistory,
            language: lang
        };

        const dispatchMeihuaQuestionWebhook = async () => {
            if (!userQuestion || !userQuestion.trim()) return;
            try {
                const questionResult = await discordWebhook.sendUserQuestion(userQuestion.trim(), meihuaData, req.body || {});
                if (questionResult.success) {
                    console.log('Meihua question sent to Discord successfully');
                } else if (questionResult.reason !== 'Discord webhook not configured') {
                    console.warn('Failed to send Meihua question to Discord:', questionResult.reason);
                }
            } catch (err) {
                console.warn('Failed to send Meihua question to Discord:', err?.message || err);
            }
        };

        if (wantsStream(req)) {
            const questionWebhookPromise = dispatchMeihuaQuestionWebhook();
            return streamSseExecution(req, res, {
                run: (callbacks) => activeLlm.streamMeihua(meihuaData, meihuaAnalyzeOpts, callbacks),
                onComplete: async (analysisResult) => {
                    await questionWebhookPromise;
                    if (analysisResult.success && analysisResult.analysis) {
                        const analysisDiscordResult = await discordWebhook.sendLLMAnalysis(
                            analysisResult.analysis,
                            meihuaData,
                            userQuestion.trim(),
                            req.body || {}
                        );
                        if (!analysisDiscordResult.success && analysisDiscordResult.reason !== 'Discord webhook not configured') {
                            console.warn('Failed to send Meihua analysis to Discord:', analysisDiscordResult.reason);
                        }
                    }
                    return {};
                }
            });
        }

        let clientDisconnected = false;
        const onPreStreamClose = () => {
            if (!res.writableFinished) clientDisconnected = true;
        };
        res.on('close', onPreStreamClose);

        try {
            await dispatchMeihuaQuestionWebhook();
        } finally {
            if (typeof res.off === 'function') res.off('close', onPreStreamClose);
            else if (typeof res.removeListener === 'function') res.removeListener('close', onPreStreamClose);
        }

        if (clientDisconnected || res.destroyed || res.writableEnded) {
            return;
        }

        const analysisResult = await activeLlm.analyzeMeihua(meihuaData, meihuaAnalyzeOpts);

        if (analysisResult.success && analysisResult.analysis) {
            const analysisDiscordResult = await discordWebhook.sendLLMAnalysis(
                analysisResult.analysis,
                meihuaData,
                userQuestion.trim(),
                req.body || {}
            );
            if (analysisDiscordResult.success) {
                console.log('Meihua analysis sent to Discord successfully');
            } else if (analysisDiscordResult.reason !== 'Discord webhook not configured') {
                console.warn('Failed to send Meihua analysis to Discord:', analysisDiscordResult.reason);
            }
        }

        res.json(analysisResult);
    } catch (error) {
        console.error('梅花易數 LLM 分析錯誤:', error);
        res.status(500).json({
            error: '分析失敗',
            message: error.message
        });
    }
});

// 梅花易數問答 API - 遠端 POST 請求接口
app.post('/api/meihua-question', async (req, res) => {
    try {
        const {
            question,
            method = 'time',
            datetime = null,
            userDateTime = null,
            num1 = null,
            num2 = null,
            num3 = null,
            purpose = '綜合',
            timezone = '+08:00',
            timezoneOffset = null,
            conversationHistory = [],
            lang = 'zh-tw'
        } = req.body;

        if (!question || typeof question !== 'string' || !question.trim()) {
            return res.status(400).json({
                success: false,
                error: '缺少必需參數',
                message: 'question 參數是必需的且不能為空'
            });
        }

        const timeValidation = APITimeHandler.validateTimeParams({ userDateTime, datetime, timezone, timezoneOffset });
        if (!timeValidation.valid) {
            return res.status(400).json({
                success: false,
                error: '參數驗證失敗',
                message: timeValidation.errors.join(', '),
                code: timeValidation.code,
                field: timeValidation.field
            });
        }

        const effectiveTimezone = resolveEffectiveTimezone({ userDateTime, datetime, timezone, timezoneOffset }, '+08:00');
        let meihuaData;
        let resolvedMeihuaDate = null;
        if (method === 'time') {
            const meihuaDate = APITimeHandler.generateQimenDateTime({ userDateTime, datetime, timezone, timezoneOffset });
            resolvedMeihuaDate = meihuaDate;
            meihuaData = meihua.qiguaByGregorianTime(meihuaDate);
        } else if (method === 'number') {
            const parseStrictInt = (v) => {
                if (typeof v === 'number') return Number.isInteger(v) ? v : NaN;
                if (typeof v === 'string' && /^-?\d+$/.test(v.trim())) return Number(v.trim());
                return NaN;
            };
            const parsedNum1 = parseStrictInt(num1);
            const parsedNum2 = parseStrictInt(num2);
            const parsedNum3 = num3 !== null && num3 !== undefined && num3 !== ''
                ? parseStrictInt(num3)
                : null;

            if (!Number.isInteger(parsedNum1) || !Number.isInteger(parsedNum2)) {
                return res.status(400).json({
                    success: false,
                    error: '數字起卦需要提供兩個整數'
                });
            }

            if (parsedNum3 !== null && !Number.isInteger(parsedNum3)) {
                return res.status(400).json({
                    success: false,
                    error: '第三個數字必須為整數'
                });
            }

            meihuaData = meihua.qiguaByNumbers(parsedNum1, parsedNum2, parsedNum3);
        } else if (method === 'text' || method === 'character') {
            const text = req.body.text || req.body.char || req.body.word;
            if (!text || !String(text).trim()) {
                return res.status(400).json({
                    success: false,
                    error: '漢字起卦需要提供文字'
                });
            }
            let currentHour;
            if (req.body.hour !== null && req.body.hour !== undefined && req.body.hour !== '') {
                const rawH = req.body.hour;
                const parsedH = typeof rawH === 'number' ? rawH : (/^\d+$/.test(String(rawH).trim()) ? Number(String(rawH).trim()) : NaN);
                if (!Number.isInteger(parsedH) || parsedH < 0 || parsedH > 23) {
                    return res.status(400).json({
                        success: false,
                        error: `無效的時辰小時: ${rawH}`
                    });
                }
                currentHour = parsedH;
            } else {
                currentHour = APITimeHandler.generateQimenDateTime({ userDateTime, datetime, timezone, timezoneOffset }).getHours();
            }
            meihuaData = meihua.qiguaByText(String(text).trim(), currentHour);
        } else {
            return res.status(400).json({
                success: false,
                error: '無效的起卦方式'
            });
        }

        meihuaData.texts = {
            bengua: meihuaText.getHexagramText(meihuaData.bengua.num),
            hugua: meihuaText.getHexagramText(meihuaData.hugua.num),
            biangua: meihuaText.getHexagramText(meihuaData.biangua.num),
            cuogua: meihuaText.getHexagramText(meihuaData.cuogua?.num),
            zonggua: meihuaText.getHexagramText(meihuaData.zonggua?.num)
        };

        // 提前解析 BYOK 並在發送 Discord 紀錄前清除敏感金鑰
        const activeLlm = resolveLlmService(req, llmService);

        const questionResult = await discordWebhook.sendUserQuestion(question.trim(), meihuaData, req.body || {});
        let discordQuestionSent = false;
        if (questionResult.success) {
            discordQuestionSent = true;
            console.log('Meihua API question sent to Discord successfully');
        } else if (questionResult.reason !== 'Discord webhook not configured') {
            console.warn('Failed to send Meihua API question to Discord:', questionResult.reason);
        }

        const analysisResult = await activeLlm.analyzeMeihua(meihuaData, {
            purpose,
            userQuestion: question.trim(),
            conversationHistory: Array.isArray(conversationHistory) ? conversationHistory : [],
            language: lang
        });

        let discordAnalysisSent = false;
        if (analysisResult.success && analysisResult.analysis) {
            const analysisDiscordResult = await discordWebhook.sendLLMAnalysis(
                analysisResult.analysis,
                meihuaData,
                question.trim(),
                req.body || {}
            );
            if (analysisDiscordResult.success) {
                discordAnalysisSent = true;
                console.log('Meihua API analysis sent to Discord successfully');
            } else if (analysisDiscordResult.reason !== 'Discord webhook not configured') {
                console.warn('Failed to send Meihua API analysis to Discord:', analysisDiscordResult.reason);
            }
        }

        return res.json({
            success: analysisResult.success,
            question: question.trim(),
            answer: analysisResult.analysis || analysisResult.fallback || '抱歉，暫時無法提供分析',
            meihuaInfo: {
                ...APITimeHandler.formatTimeInfo(resolvedMeihuaDate || (meihuaData.solar ? new Date(
                    meihuaData.solar.year,
                    meihuaData.solar.month - 1,
                    meihuaData.solar.day,
                    meihuaData.solar.hour
                ) : APITimeHandler.generateQimenDateTime({ userDateTime, datetime, timezone, timezoneOffset })), effectiveTimezone),
                method,
                purpose
            },
            metadata: {
                provider: analysisResult.provider || null,
                model: analysisResult.model || null,
                language: lang,
                apiVersion: '1.0'
            },
            discord: {
                questionSent: discordQuestionSent,
                analysisSent: discordAnalysisSent,
                enabled: discordWebhook.isEnabled()
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('梅花易數問答 API 錯誤:', error);
        const statusCode = getHttpErrorStatus(error);
        return res.status(statusCode).json({
            success: false,
            error: statusCode === 400 ? '參數驗證失敗' : '服務器內部錯誤',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// 獲取 LLM 配置 API
app.get('/api/llm-config', (req, res) => {
    res.json({
        enabled: !!process.env.LLM_API_KEY,
        provider: llmService.provider,
        model: llmService.model,
        models: llmService.models,
        supportedProviders: ['openai', 'anthropic', 'ollama', 'groq', 'gemini', 'xai', 'custom', 'qwen'],
        discord: {
            enabled: discordWebhook.isEnabled(),
            configured: !!process.env.DISCORD_WEBHOOK_URL
        }
    });
});

// BYOK: 動態取得可用模型清單 API
app.post('/api/byok/models', byokRateLimiter, async (req, res) => {
    try {
        const { provider, apiKey, baseURL } = req.body || {};
        if (!apiKey || !String(apiKey).trim()) {
            return res.status(400).json({ success: false, error: '請提供 API Key' });
        }
        const models = await fetchProviderModels({ provider, apiKey, baseURL });
        res.json({ success: true, provider, models });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// BYOK: 連線與模型測試 API
app.post('/api/byok/test', byokRateLimiter, async (req, res) => {
    try {
        const { provider, apiKey, model, baseURL } = req.body || {};
        const testService = createByokLlmService({ provider, apiKey, model, baseURL });
        const result = await testService.callLLM('請用簡短一句話回覆：連線測試成功');
        res.json({
            success: true,
            provider: testService.provider,
            model: testService.model,
            reply: result?.content || result
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error?.message || '測試失敗' });
    }
});

// 測試 Discord webhook（僅限非生產環境）
app.get('/api/discord-test', async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
        return res.status(404).json({ success: false, message: 'Not found' });
    }
    try {
        if (!discordWebhook.isEnabled()) {
            return res.json({ 
                success: false, 
                message: '未配置 Discord Webhook URL' 
            });
        }

        const result = await discordWebhook.sendTestMessage();
        res.json(result);
    } catch (error) {
        res.json({ 
            success: false, 
            message: 'Discord webhook 測試失敗', 
            error: error.message 
        });
    }
});

// 測試 LLM 連接（僅限非生產環境）
app.get('/api/llm-test', async (req, res) => {
    if (process.env.NODE_ENV === 'production') {
        return res.status(404).json({ success: false, message: 'Not found' });
    }
    try {
        if (!process.env.LLM_API_KEY) {
            return res.json({ 
                success: false, 
                message: '未配置 LLM API Key' 
            });
        }

        // 使用簡單的測試提示詞
        const testPrompt = '請回答：你好，請簡單介紹奇門遁甲';
        const response = await llmService.callLLM(testPrompt);
        const responsePreview = response?.content || '';
        
        res.json({ 
            success: true, 
            message: 'LLM 連接正常',
            provider: llmService.provider,
            finishReason: response?.finishReason || null,
            response: responsePreview.substring(0, 100) + '...'
        });
    } catch (error) {
        res.json({ 
            success: false, 
            message: 'LLM 連接失敗', 
            error: error.message 
        });
    }
});

// API 文檔端點
app.get('/api/docs', (req, res) => {
    const apiDocs = buildApiDocs({
        baseUrl: `${req.protocol}://${req.get('host')}`,
        tarotSpreads: TAROT_SPREADS,
        fengshuiFacings: FENGSHUI_FACINGS,
        yinyuanModes: YINYUAN_MODES,
        shaQiLibrary: getAllShaQiLibrary()
    });
    res.json(apiDocs);
});

// 時區調試 API（僅限非生產環境）
app.get('/api/timezone-debug', (req, res) => {
    if (process.env.NODE_ENV === 'production') {
        return res.status(404).json({ success: false, message: 'Not found' });
    }
    const serverTime = new Date();
    const userTimestamp = req.query.timestamp ? new Date(parseInt(req.query.timestamp)) : null;
    const userTimezoneOffset = req.query.timezoneOffset ? parseInt(req.query.timezoneOffset) : null;
    
    const debugInfo = {
        server: {
            time: serverTime.toString(),
            utc: serverTime.toUTCString(),
            iso: serverTime.toISOString(),
            timestamp: serverTime.getTime(),
            timezoneOffset: serverTime.getTimezoneOffset(),
            timezone: process.env.TZ || 'system default'
        },
        user: {
            timestamp: req.query.timestamp,
            timezoneOffset: req.query.timezoneOffset,
            calculatedTime: userTimestamp ? userTimestamp.toString() : null,
            calculatedUTC: userTimestamp ? userTimestamp.toUTCString() : null
        },
        environment: {
            nodeEnv: process.env.NODE_ENV,
            platform: process.platform,
            isVercel: !!process.env.VERCEL,
            timezone: process.env.TZ
        }
    };
    
    res.json(debugInfo);
});

// API JSON 404 與全域 JSON 錯誤處理（防止畸形 JSON 回傳 HTML/堆疊追蹤）
app.use('/api', (req, res) => {
    res.status(404).json({ success: false, code: 'NOT_FOUND', error: `找不到 API 端點：${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err && err.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, code: 'INVALID_JSON', error: '請求 JSON 格式錯誤' });
    }
    if (err && err.type === 'entity.too.large') {
        return res.status(413).json({ success: false, code: 'PAYLOAD_TOO_LARGE', error: '請求資料超過上限' });
    }
    const status = getHttpErrorStatus(err);
    if (status >= 500) {
        console.error('Unhandled server error:', err?.message || err);
    }
    if (req.originalUrl && req.originalUrl.startsWith('/api/')) {
        return res.status(status).json({
            success: false,
            code: status >= 500 ? 'INTERNAL_ERROR' : (err?.code || 'REQUEST_ERROR'),
            error: status >= 500 ? '伺服器內部錯誤，請稍後再試' : (err?.message || '請求處理失敗')
        });
    }
    return res.status(status).type('text/plain; charset=utf-8').send(status >= 500 ? '伺服器內部錯誤，請稍後再試' : (err?.message || '請求處理失敗'));
});

// 啟動服務器
const port = process.env.PORT || 3000;
if (require.main === module) {
    app.listen(port, () => {
        console.log(`奇門遁甲在運行中 http://localhost:${port}`);
    });
}

module.exports = app;
