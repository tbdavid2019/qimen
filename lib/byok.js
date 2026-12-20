/**
 * BYOK (Bring Your Own Key) 自備金鑰模組
 * 支援動態模型清單拉取、零知識連線轉發與請求層生命週期管理
 */

const dns = require('node:dns');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const axios = require('axios');
const LLMAnalysisService = require('./llm-analysis');

// 供應商預設模型（使用者留空時使用，防止污染伺服器環境變數 LLM_MODEL）
const PROVIDER_DEFAULT_MODELS = {
    'openai': 'gpt-4o-mini',
    'groq': 'llama-3.3-70b-versatile',
    'gemini': 'gemini-2.0-flash',
    'xai': 'grok-2',
    'anthropic': 'claude-3-5-haiku-20241022',
    'custom': 'default',
    'ollama': 'default',
    'qwen': 'qwen-max'
};

// BYOK 推論預設官方 Base URL（絕不回落至伺服器環境變數 LLM_BASE_URL）
const PROVIDER_INFERENCE_BASE_URLS = {
    'openai': 'https://api.openai.com/v1',
    'groq': 'https://api.groq.com/openai/v1',
    'gemini': 'https://generativelanguage.googleapis.com/v1beta/openai',
    'xai': 'https://api.x.ai/v1',
    'anthropic': 'https://api.anthropic.com/v1',
    'qwen': 'https://dashscope.aliyuncs.com/api/v1'
};

function expandIPv6ToGroups(ip) {
    if (!ip || typeof ip !== 'string') return null;
    let addr = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');
    const zoneIndex = addr.indexOf('%');
    if (zoneIndex !== -1) addr = addr.slice(0, zoneIndex);
    if (!net.isIPv6(addr)) return null;

    // 將結尾嵌入的 IPv4 (如 ::ffff:127.0.0.1 或 ::127.0.0.1) 轉為兩組 16-bit hex
    const lastColon = addr.lastIndexOf(':');
    const tail = addr.slice(lastColon + 1);
    if (tail.includes('.') && net.isIPv4(tail)) {
        const octets = tail.split('.').map(Number);
        const h1 = ((octets[0] << 8) | octets[1]).toString(16);
        const h2 = ((octets[2] << 8) | octets[3]).toString(16);
        addr = `${addr.slice(0, lastColon + 1)}${h1}:${h2}`;
    }

    const halves = addr.split('::');
    if (halves.length > 2) return null;
    const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
    const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
    const missing = 8 - left.length - right.length;
    if (halves.length === 1 && left.length !== 8) return null;
    if (halves.length === 2 && missing < 0) return null;
    const full = halves.length === 2 ? [...left, ...Array(missing).fill('0'), ...right] : left;
    if (full.length !== 8) return null;
    const groups = full.map((g) => Number.parseInt(g, 16));
    if (groups.some((n) => Number.isNaN(n) || n < 0 || n > 0xffff)) return null;
    return groups;
}

function groupsToIPv4(high, low) {
    return `${(high >> 8) & 0xff}.${high & 0xff}.${(low >> 8) & 0xff}.${low & 0xff}`;
}

function isPrivateOrReservedIPv4(ip) {
    const octets = ip.split('.').map(Number);
    if (octets.length !== 4 || octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
        return true;
    }
    const [a, b, c] = octets;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
    if (a === 169 && b === 254) return true; // Link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF / TEST-NET-1
    if (a === 198 && (b === 18 || b === 19)) return true; // Benchmark
    if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
    if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
    if (a >= 224) return true; // Multicast / reserved
    return false;
}

function isPrivateOrReservedIP(rawIp) {
    if (!rawIp) return true;
    let ip = String(rawIp).trim().toLowerCase().replace(/^\[|\]$/g, '');
    const zoneIndex = ip.indexOf('%');
    if (zoneIndex !== -1) ip = ip.slice(0, zoneIndex);

    if (net.isIPv4(ip)) {
        return isPrivateOrReservedIPv4(ip);
    }

    if (net.isIPv6(ip)) {
        const g = expandIPv6ToGroups(ip);
        if (!g) return true;

        const isAllZeroPrefix = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0;
        // Unspecified :: / Loopback ::1
        if (isAllZeroPrefix && g[5] === 0 && g[6] === 0 && (g[7] === 0 || g[7] === 1)) return true;
        // IPv4-compatible IPv6 ::a.b.c.d (RFC 4291 deprecated, SSRF risk)
        if (isAllZeroPrefix && g[5] === 0) return true;
        // IPv4-mapped IPv6 ::ffff:a.b.c.d
        if (isAllZeroPrefix && g[5] === 0xffff) {
            return isPrivateOrReservedIPv4(groupsToIPv4(g[6], g[7]));
        }
        // IPv4-translated ::ffff:0:a.b.c.d
        if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0xffff && g[5] === 0) {
            return isPrivateOrReservedIPv4(groupsToIPv4(g[6], g[7]));
        }
        // NAT64 64:ff9b::/96 與 64:ff9b:1::/48
        if (g[0] === 0x0064 && g[1] === 0xff9b && (g[2] === 0 || g[2] === 1)) return true;
        // Discard prefix 100::/64
        if (g[0] === 0x0100 && g[1] === 0 && g[2] === 0 && g[3] === 0) return true;
        // Teredo 2001:0000::/32
        if (g[0] === 0x2001 && g[1] === 0x0000) return true;
        // Benchmarking 2001:0002::/48
        if (g[0] === 0x2001 && g[1] === 0x0002 && g[2] === 0) return true;
        // Documentation 2001:db8::/32
        if (g[0] === 0x2001 && g[1] === 0x0db8) return true;
        // 6to4 2002::/16
        if (g[0] === 0x2002) return true;
        // ULA fc00::/7
        if ((g[0] & 0xfe00) === 0xfc00) return true;
        // Link-local fe80::/10
        if ((g[0] & 0xffc0) === 0xfe80) return true;
        // Site-local deprecated fec0::/10
        if ((g[0] & 0xffc0) === 0xfec0) return true;
        // Multicast ff00::/8
        if ((g[0] & 0xff00) === 0xff00) return true;
        return false;
    }

    return true;
}

function createSafeLookup(resolver = dns.lookup) {
    return function safeLookup(hostname, options, callback) {
        let cb = callback;
        let opts = options;
        if (typeof opts === 'function') {
            cb = opts;
            opts = {};
        }

        const lookupOptions = typeof opts === 'object' && opts !== null
            ? { ...opts, all: true }
            : { all: true };

        resolver(hostname, lookupOptions, (err, results) => {
            if (err) return cb(err);
            const addresses = Array.isArray(results) ? results : [{ address: results, family: net.isIP(results) || 4 }];
            if (addresses.length === 0) {
                const emptyErr = new Error(`找不到主機位址: ${hostname}`);
                emptyErr.code = 'ENOTFOUND';
                return cb(emptyErr);
            }

            for (const entry of addresses) {
                const addr = typeof entry === 'string' ? entry : entry?.address;
                if (isPrivateOrReservedIP(addr)) {
                    const ssrfErr = new Error(`禁止將端點解析至私有或保留內部網路位址 (${addr || hostname})`);
                    ssrfErr.code = 'BYOK_SSRF_BLOCKED';
                    ssrfErr.statusCode = 400;
                    return cb(ssrfErr);
                }
            }

            if (typeof opts === 'object' && opts !== null && opts.all) {
                return cb(null, addresses);
            }
            const first = addresses[0];
            return cb(null, first.address, first.family);
        });
    };
}

function createSafeHttpAgents(resolver = dns.lookup) {
    const lookup = createSafeLookup(resolver);
    return {
        httpAgent: new http.Agent({ keepAlive: false, lookup }),
        httpsAgent: new https.Agent({ keepAlive: false, lookup })
    };
}

/**
 * 嚴格 SSRF 網址防護驗證器
 * 阻擋私有網段、localhost、內網保留位址、IPv6 環回與雲端元數據服務
 */
function validateBaseURL(rawUrl) {
    if (!rawUrl || !String(rawUrl).trim()) return null;
    let parsed;
    try {
        parsed = new URL(String(rawUrl).trim());
    } catch {
        throw new Error('自訂端點網址格式不正確');
    }

    const allowHttp = process.env.ALLOW_BYOK_HTTP === 'true' && process.env.NODE_ENV !== 'production';
    if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('端點網址協議僅支援 https');
    }
    if (parsed.protocol !== 'https:' && !allowHttp) {
        throw new Error('禁止使用非加密 http 協議，端點網址僅支援 https');
    }

    // 正規化 hostname: 移除 IPv6 中括號與 FQDN 結尾點
    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');

    // 阻擋 localhost、*.localhost 與雲端 metadata 主機名稱
    if (
        hostname === 'localhost' ||
        hostname.endsWith('.localhost') ||
        hostname === 'metadata.google.internal' ||
        hostname.includes('127.0.0.1')
    ) {
        throw new Error('禁止將端點指向本地主機 (localhost / 127.0.0.1)');
    }

    // 阻擋十進位整數 IP
    if (/^\d+$/.test(hostname)) {
        throw new Error('禁止使用純數字 IP 位址格式');
    }

    // Node.js 對 IP literal 會跳過 options.lookup，必須在此直接以完整 IPv4/IPv6 規則驗證
    if (net.isIP(hostname) !== 0 && isPrivateOrReservedIP(hostname)) {
        throw new Error('禁止將端點指向私有或保留內部網路位址');
    }

    // 阻擋縮寫 IPv4 形式 (例如 127.1、10.1)
    if (/^(\d+\.){1,2}\d+$/.test(hostname)) {
        throw new Error('禁止使用非標準縮寫 IPv4 位址格式');
    }

    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
}

/**
 * 依據使用者傳入的 BYOK 憑證動態拉取可用模型清單
 */
async function fetchProviderModels({ provider, apiKey, baseURL }) {
    const trimmedKey = (apiKey || '').trim();
    if (!trimmedKey) {
        throw new Error('請提供 API Key');
    }

    const providerKey = (provider || '').trim().toLowerCase();
    const safeBaseURL = validateBaseURL(baseURL);
    let url = '';
    const headers = {};

    switch (providerKey) {
        case 'openai':
            url = `${(safeBaseURL || 'https://api.openai.com/v1')}/models`;
            headers['Authorization'] = `Bearer ${trimmedKey}`;
            break;
        case 'groq':
            url = `${(safeBaseURL || 'https://api.groq.com/openai/v1')}/models`;
            headers['Authorization'] = `Bearer ${trimmedKey}`;
            break;
        case 'xai':
            url = `${(safeBaseURL || 'https://api.x.ai/v1')}/models`;
            headers['Authorization'] = `Bearer ${trimmedKey}`;
            break;
        case 'gemini':
            url = safeBaseURL
                ? `${safeBaseURL}/models`
                : 'https://generativelanguage.googleapis.com/v1beta/models';
            headers['x-goog-api-key'] = trimmedKey;
            break;
        case 'anthropic':
            url = `${(safeBaseURL || 'https://api.anthropic.com/v1')}/models`;
            headers['x-api-key'] = trimmedKey;
            headers['anthropic-version'] = '2023-06-01';
            break;
        case 'qwen':
            url = `${(safeBaseURL || 'https://dashscope.aliyuncs.com/compatible-mode/v1')}/models`;
            headers['Authorization'] = `Bearer ${trimmedKey}`;
            break;
        case 'custom':
        case 'ollama':
            if (!safeBaseURL) {
                throw new Error('使用自訂或 Ollama 供應商時，請提供公開可達的 Base URL');
            }
            url = `${safeBaseURL}/models`;
            headers['Authorization'] = `Bearer ${trimmedKey}`;
            break;
        default:
            throw new Error(`不支援的供應商: ${provider}`);
    }

    try {
        const safeAgents = createSafeHttpAgents();
        const response = await axios.get(url, {
            headers,
            timeout: 15000,
            maxRedirects: 0,
            ...safeAgents
        });
        const data = response.data;
        let modelList = [];

        if (providerKey === 'gemini') {
            if (Array.isArray(data.models)) {
                modelList = data.models
                    .map(m => (m.name || '').replace(/^models\//, ''))
                    .filter(name => !name.includes('embedding') && !name.includes('aqa'));
            }
        } else if (Array.isArray(data.data)) {
            modelList = data.data.map(m => m.id).filter(Boolean);
        } else if (Array.isArray(data.models)) {
            modelList = data.models.map(m => m.id || m.name).filter(Boolean);
        }

        const uniqueModels = [...new Set(modelList)].sort();
        return uniqueModels;
    } catch (err) {
        const errorMsg = err.response?.data?.error?.message
            || err.response?.data?.message
            || err.message;
        throw new Error(`取得模型清單失敗 (${err.response?.status || 'Network Error'}): ${errorMsg}`);
    }
}

function createByokLlmService({ provider = 'openai', apiKey, model, baseURL } = {}) {
    const trimmedKey = String(apiKey || '').trim();
    if (!trimmedKey) {
        const err = new Error('請提供 API Key');
        err.statusCode = 400;
        throw err;
    }

    const providerKey = String(provider || 'openai').trim().toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(PROVIDER_DEFAULT_MODELS, providerKey)) {
        const err = new Error(`不支援的供應商: ${provider}`);
        err.statusCode = 400;
        throw err;
    }

    let safeBaseURL;
    try {
        safeBaseURL = validateBaseURL(baseURL);
    } catch (validationErr) {
        validationErr.statusCode = 400;
        throw validationErr;
    }

    if ((providerKey === 'custom' || providerKey === 'ollama') && !safeBaseURL) {
        const err = new Error('使用自訂或 Ollama 供應商時，請提供公開可達的 Base URL');
        err.statusCode = 400;
        throw err;
    }

    const resolvedBaseURL = safeBaseURL || PROVIDER_INFERENCE_BASE_URLS[providerKey];
    // 未指定模型時使用該供應商之獨立預設模型，不污染伺服器環境變數
    const chosenModel = String(model || '').trim() || PROVIDER_DEFAULT_MODELS[providerKey] || 'gpt-4o-mini';
    const safeAgents = createSafeHttpAgents();

    return new LLMAnalysisService({
        provider: providerKey,
        apiKey: trimmedKey,
        model: chosenModel,
        models: [chosenModel],
        baseURL: resolvedBaseURL,
        ...safeAgents
    });
}

/**
 * 從請求中解析 BYOK 設定，若有則建立單次運算之 LLM 實例
 * 實施嚴格無痕轉發規範：完整提取各項參數後立即從 req.body 刪除敏感欄位，避免流入 Webhook 與日誌
 */
function resolveLlmService(req, defaultService) {
    if (!req) return defaultService;

    // 順序修正：先完整解析 Header 與 Body 欄位
    const strOrEmpty = (v) => (typeof v === 'string' ? v.trim() : '');
    const bodyByok = (req.body && typeof req.body.byok === 'object' && req.body.byok !== null) ? req.body.byok : {};
    const byokKey = strOrEmpty(req.headers?.['x-byok-key']) || strOrEmpty(bodyByok.apiKey);

    const byokProvider = (strOrEmpty(req.headers?.['x-byok-provider']) || strOrEmpty(bodyByok.provider) || 'openai').toLowerCase();
    const rawModel = strOrEmpty(req.headers?.['x-byok-model']) || strOrEmpty(bodyByok.model);
    const rawBaseURL = strOrEmpty(req.headers?.['x-byok-baseurl']) || strOrEmpty(bodyByok.baseURL);

    // 無痕轉發防護：從 req.body 刪除敏感 byok 物件，防止後續 Discord 紀錄或錯誤傾印捕捉
    if (req.body && req.body.byok) {
        delete req.body.byok;
    }

    if (!byokKey) {
        return defaultService;
    }

    return createByokLlmService({
        provider: byokProvider,
        apiKey: byokKey,
        model: rawModel,
        baseURL: rawBaseURL
    });
}

// 記憶體輕量級 Rate Limiter：防止公開 BYOK 端點被惡意輪詢或充當開放代理
const byokRateLimitMap = new Map();
function byokRateLimiter(req, res, next) {
    const ip = req.headers['cf-connecting-ip'] ||
               req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
               req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const windowMs = 60 * 1000;
    const maxRequests = 20;

    let record = byokRateLimitMap.get(ip);
    if (!record || (now - record.resetTime) > windowMs) {
        record = { count: 1, resetTime: now };
        byokRateLimitMap.set(ip, record);
    } else {
        record.count++;
        if (record.count > maxRequests) {
            return res.status(429).json({
                success: false,
                error: '請求過於頻繁，請於一分鐘後再試 (Too Many Requests)'
            });
        }
    }

    if (byokRateLimitMap.size > 2000) {
        for (const [key, value] of byokRateLimitMap.entries()) {
            if (now - value.resetTime > windowMs) {
                byokRateLimitMap.delete(key);
            }
        }
    }

    next();
}

module.exports = {
    fetchProviderModels,
    createByokLlmService,
    resolveLlmService,
    validateBaseURL,
    isPrivateOrReservedIP,
    createSafeLookup,
    createSafeHttpAgents,
    PROVIDER_DEFAULT_MODELS,
    PROVIDER_INFERENCE_BASE_URLS,
    byokRateLimiter
};
