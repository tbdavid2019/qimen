#!/usr/bin/env node

/**
 * Qimen suite MCP Bridge
 * Zero-dependency bridge for qi.david888.com
 * Supports JSON-RPC 2.0 over stdio
 */

const https = require('https');
const readline = require('readline');

// The production API endpoint
const API_BASE = `${(process.env.QIMEN_API_BASE_URL || 'https://qi.david888.com').replace(/\/$/, '')}/api`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

/**
 * Sends a JSON-RPC 2.0 response to stdout
 */
function sendResponse(id, result = null, error = null) {
  const response = {
    jsonrpc: '2.0',
    id
  };
  if (error) {
    response.error = error;
  } else {
    response.result = result;
  }
  process.stdout.write(JSON.stringify(response) + '\n');
}

/**
 * Sends a JSON-RPC 2.0 error
 */
function sendError(id, code, message) {
  sendResponse(id, null, { code, message });
}

/**
 * Makes a POST request to the remote API using built-in https module
 */
async function makeApiRequest(endpoint, payload) {
  return new Promise((resolve, reject) => {
    const url = `${API_BASE}/${endpoint}`;
    const data = JSON.stringify(payload);

    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
      },
      timeout: 30000, // 30s timeout
    };

    const req = https.request(url, options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          let parsed = null;
          try {
            parsed = body ? JSON.parse(body) : null;
          } catch (_) {
            parsed = null;
          }
          if (res.statusCode >= 400) {
            const detail = parsed?.message || parsed?.error || `Server returned status ${res.statusCode}`;
            resolve({
              ...(parsed && typeof parsed === 'object' ? parsed : {}),
              success: false,
              statusCode: res.statusCode,
              message: detail
            });
            return;
          }
          if (parsed === null) {
            reject(new Error('Invalid JSON response from server'));
            return;
          }
          resolve(parsed);
        } catch (e) {
          reject(new Error('Invalid JSON response from server'));
        }
      });
    });

    req.on('error', (e) => reject(new Error(`Network error: ${e.message}`)));
    req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timed out'));
    });
    
    req.write(data);
    req.end();
  });
}

// Tool definitions conforming to MCP standard
const FENGSHUI_PALACES = ["東南", "南", "西南", "東", "中", "西", "東北", "北", "西北"];
const FENGSHUI_FACINGS = ["南", "北", "東", "西", "東南", "西北", "東北", "西南", "壬山丙向", "子山午向", "癸山丁向", "丑山未向", "艮山坤向", "寅山申向", "甲山庚向", "卯山酉向", "乙山辛向", "辰山戌向", "巽山乾向", "巳山亥向", "丙山壬向", "午山子向", "丁山癸向", "未山丑向", "坤山艮向", "申山寅向", "庚山甲向", "酉山卯向", "辛山乙向", "戌山辰向", "乾山巽向", "亥山巳向"];
const FENGSHUI_LAYOUT_PROPERTIES = Object.fromEntries(FENGSHUI_PALACES.map((palace) => [palace, {
  type: "array", maxItems: 63,
  items: { type: "string", pattern: "^(space|door|window|opening|furniture|appliance|circulation|exterior|form)\\.[a-z_]+$" }
}]));
const tools = [
  {
    name: "fengshui_layout_evaluation",
    description: "純計算中州派九宮住宅格局評估，不呼叫 LLM。",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        layoutObjects: { type: "object", additionalProperties: false, properties: FENGSHUI_LAYOUT_PROPERTIES, minProperties: 1 },
        facing: { type: "string", enum: FENGSHUI_FACINGS },
        heading: { type: "number" },
        northReference: { type: "string", enum: ["magnetic", "true"] },
        declination: { type: "number" },
        headingSource: { type: "string", enum: ["sensor", "manual"] },
        entryPath: { type: "array", maxItems: 9, items: { type: "string", enum: FENGSHUI_PALACES } },
        pathQuality: { type: "string", enum: ["open", "obstructed", "unknown"] },
        moveInYear: { type: "integer", minimum: 1, maximum: 9999 },
        year: { type: "integer", minimum: 1, maximum: 9999 }
      },
      required: ["layoutObjects"]
    }
  },
  {
    name: "qimen_divination",
    description: "奇門遁甲專業排盤與大師分析。提供十干克應、三遁吉格、專題用神與主客動靜深度解讀。建議提供具體問題與占問事項。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "您的具體問題或當前狀況描述" },
        datetime: { type: "string", description: "本地牆上日期時間（YYYY-MM-DD HH:MM、YYYY-MM-DDTHH:MM:SS 或帶偏移 ISO 如 2026-12-13T07:46:00+08:00），不轉 UTC；省略時預設台北時間" },
        timezone: { type: "string", default: "+08:00", description: "時區偏移（±HH:MM 格式，如 +08:00；省略 datetime 或傳入 UTC Z 時間時生效）" },
        purpose: { type: "string", description: "分析目的，如：事業、財運、婚姻、健康、學業、綜合（問工作請用「事業」）", default: "綜合" },
        category: { type: "string", description: "purpose 的相容別名（例如「事業」、「財運」、「婚姻」）" },
        mode: { type: "string", enum: ["advanced", "traditional"], default: "advanced", description: "時間精度模式" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question"]
    }
  },
  {
    name: "meihua_divination",
    description: "梅花易數大師解卦。支援時間起卦、數字起卦與漢字起卦，計算本互變錯綜五卦全息盤面與爻辭。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "您的具體問題" },
        method: { type: "string", enum: ["time", "number", "text"], default: "time", description: "起卦方式" },
        text: { type: "string", description: "漢字起卦字串" },
        num1: { type: "integer", description: "第一個數字 (1-100)" },
        num2: { type: "integer", description: "第二個數字 (1-100)" },
        num3: { type: "integer", description: "第三個數字 (1-100)" },
        datetime: { type: "string", description: "時間起卦使用的本地牆上日期時間（支援 YYYY-MM-DD HH:MM 或 2026-12-13T07:46:00+08:00，不轉 UTC）" },
        timezone: { type: "string", default: "+08:00", description: "時區偏移（±HH:MM 格式，如 +08:00；省略 datetime 或傳入 UTC Z 時間時生效）" },
        purpose: { type: "string", description: "分析目的，預設為 '綜合'" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question"]
    }
  },
  {
    name: "liuyao_divination",
    description: "六爻神卦（京房納甲）單事細斷與 AI 解讀。問工作請傳 category='事業' 或 '事業升遷'，切勿留空用 '綜合運勢'。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "欲占問之具體事項" },
        category: { type: "string", enum: ["事業", "事業升遷", "財運", "求財投資", "學業", "考試學業", "感情", "婚姻", "戀愛婚姻", "健康", "身體健康", "求子生產", "出行尋物", "合夥創業", "重大抉擇", "綜合運勢"], default: "綜合運勢", description: "占問分類（自動鎖定用神）" },
        method: { type: "string", enum: ["coins", "dayan", "datetime", "manual"], default: "coins", description: "起卦方式" },
        lines: {
          oneOf: [
            { type: "string", description: "手動 6 爻數值字串（6/7/8/9，如 789687）" },
            { type: "array", items: { type: "integer", enum: [6, 7, 8, 9] }, minItems: 6, maxItems: 6, description: "手動 6 爻數值陣列（初爻至上爻）" }
          ]
        },
        gender: { type: "string", enum: ["男", "女"], default: "男", description: "問事者性別" },
        datetime: { type: "string", description: "本地牆上起卦時間（如 2026-12-13 07:46 或 2026-12-13T07:46:00+08:00）" },
        timezone: { type: "string", default: "+08:00", description: "時區偏移（±HH:MM）" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question"]
    }
  },
  {
    name: "combo_decision",
    description: "重大決策「奇門 × 六爻 × 梅花」三卜合參（確定性時間起卦）。跨體系共識度、三術比對與行動指引；問工作請傳 category='事業' 或 '事業升遷'。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "重大決策事項" },
        category: { type: "string", enum: ["事業", "事業升遷", "財運", "求財投資", "感情", "婚姻", "戀愛婚姻", "學業", "考試學業", "健康", "身體健康", "求子生產", "合夥創業", "出行尋物", "重大抉擇", "綜合運勢"], default: "事業", description: "決策領域（問工作請用「事業」或「事業升遷」）" },
        datetime: { type: "string", description: "本地牆上起局時間（如 2026-12-13 07:46 或 2026-12-13T07:46:00+08:00，不轉 UTC）" },
        timezone: { type: "string", default: "+08:00", description: "時區偏移（±HH:MM，省略 datetime 或傳入 UTC Z 時間時生效）" },
        gender: { type: "string", enum: ["男", "女"], default: "男", description: "問事者性別" }
      },
      required: ["question"]
    }
  },
  {
    name: "tarot_divination",
    description: "韋特塔羅 78 張牌、6 大牌陣抽牌與四維透鏡 AI 深度解讀。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "您的塔羅問題" },
        spread: { type: "string", enum: ["single", "three", "diamond", "moon", "horseshoe", "celtic"], default: "three", description: "牌陣" },
        variant: { type: "string", enum: ["timeline", "situation", "relationship", "decision"], description: "三牌陣變體解讀維度" },
        time_factor: { type: "string", enum: ["morning", "afternoon", "night"], description: "時間能量因子加權" },
        timeFactor: { type: "string", enum: ["morning", "afternoon", "night"] },
        seed: { type: "string", description: "可選的可重現抽牌種子" },
        cards: { type: "array", description: "可選的指定牌組陣列" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question"]
    }
  },
  {
    name: "fengshui_consultation",
    description: "三元玄空飛星、八宅明鏡、形煞化解及協紀辨方擇日風水報告及生活化建議。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "您的空間或擇日問題" },
        mode: { type: "string", enum: ["yangzhai", "shaqi", "zeri"], default: "yangzhai", description: "風水模式" },
        facing: {
          type: "string",
          enum: [
            "南", "北", "東", "西", "東南", "西北", "東北", "西南",
            "壬山丙向", "子山午向", "癸山丁向", "丑山未向", "艮山坤向", "寅山申向",
            "甲山庚向", "卯山酉向", "乙山辛向", "辰山戌向", "巽山乾向", "巳山亥向",
            "丙山壬向", "午山子向", "丁山癸向", "未山丑向", "坤山艮向", "申山寅向",
            "庚山甲向", "酉山卯向", "辛山乙向", "戌山辰向", "乾山巽向", "亥山巳向"
          ],
          description: "24山或8方位朝向（若提供 heading 羅盤度數請勿同時填寫衝突的 facing）"
        },
        moveInYear: { type: "integer", minimum: 1, maximum: 9999 },
        residentYear: { type: "integer", minimum: 1, maximum: 9999 },
        sex: { type: "string", enum: ["男", "女"] },
        year: { type: "integer", minimum: 1, maximum: 9999 },
        shaType: { type: "string" },
        matter: { type: "string" },
        zeriYear: { type: "integer" },
        zeriMonth: { type: "integer", minimum: 1, maximum: 12 },
        heading: { type: "number", description: "電子羅盤向首度數；服務端循環正規化至 [0, 360)" },
        northReference: { type: "string", enum: ["magnetic", "true"] },
        declination: { type: "number" },
        headingSource: { type: "string", enum: ["sensor", "manual"] },
        layoutObjects: { type: "object", additionalProperties: false, properties: Object.fromEntries(["東南", "南", "西南", "東", "中", "西", "東北", "北", "西北"].map(p => [p, { type: "array", maxItems: 63, items: { type: "string", pattern: "^(space|door|window|opening|furniture|appliance|circulation|exterior|form)\\.[a-z_]+$" } }])), description: "九宮住宅物件落位；僅接受方向宮位與 canonical ID" },
        entryPath: { type: "array", maxItems: 9, items: { type: "string", enum: ["東南", "南", "西南", "東", "中", "西", "東北", "北", "西北"] }, description: "最後入路循跡宮位" },
        pathQuality: { type: "string", enum: ["open", "obstructed", "unknown"] },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question"]
    }
  },
  {
    name: "bazi2_analysis",
    description: "子平生辰八字四柱、十神藏干、神煞、五行旺衰格局與大運流年 AI 命理解讀。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "您的命理問題" },
        mode: { type: "string", enum: ["ziping", "saju"], default: "ziping", description: "分析模式：ziping（子平正統）或 saju（韓式現代四柱 K-Saju）" },
        date: { type: "string", description: "出生日期 YYYY-MM-DD" },
        time: { type: "string", description: "出生時間 HH:mm（省略時依 shichen / hour / allowUnknownHour 判定）" },
        shichen: { type: "string", enum: ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] },
        hour: { type: "integer", minimum: 0, maximum: 23 },
        sex: { type: "string", enum: ["男", "女"], default: "男" },
        calendar: { type: "string", enum: ["solar", "lunar"], default: "solar" },
        leap: { type: "boolean", default: false, description: "農曆是否閏月" },
        deceasedYear: { type: "integer" },
        allowUnknownHour: { type: "boolean" },
        name: { type: "string", description: "姓名（可選）" },
        formerName: { type: "string", description: "曾用名（可選）" },
        place: { type: "string", description: "出生地（可選）" },
        longitude: { type: "number", minimum: -180, maximum: 180, description: "出生經度（-180 至 180）" },
        latitude: { type: "number", minimum: -90, maximum: 90, description: "出生緯度（-90 至 90）" },
        stdMeridian: { type: "number", minimum: -180, maximum: 180, description: "標準時區經線（選填，如巴黎 15、印度 82.5）" },
        isDST: { type: "boolean", default: false, description: "是否實施夏令時間（回調 1 小時）" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question", "date"]
    }
  },
  {
    name: "yinyuan_reading",
    description: "月老靈籤（100籤）、生肖配對、紫微夫妻宮、桃花運勢、八字合婚與紅線測算 AI 指引。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "您的感情問題" },
        mode: { type: "string", enum: ["fortune", "zodiac", "ziwei-marriage", "peach-blossom", "bazi-match", "red-thread", "marriage-palace", "taohua-luck"], default: "fortune" },
        firstYear: { type: "integer", minimum: 1900, maximum: 2100 },
        secondYear: { type: "integer", minimum: 1900, maximum: 2100 },
        firstZodiac: { type: "string" },
        secondZodiac: { type: "string" },
        name: { type: "string" },
        sex: { type: "string", enum: ["男", "女"] },
        stickNum: { type: "integer", minimum: 1, maximum: 100 },
        calendar: { type: "string", enum: ["solar", "lunar"] },
        date: { type: "string" },
        time: { type: "string" },
        first: { type: "object" },
        second: { type: "object" },
        stage: { type: "string" },
        seekingSex: { type: "string", enum: ["男", "女"] },
        preference: { type: "string" },
        status: { type: "string", default: "單身" },
        scope: { type: "string" },
        seed: { type: "string" },
        chart: { type: "object" },
        firstChart: { type: "object" },
        secondChart: { type: "object" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question"]
    }
  },
  {
    name: "ziwei_analysis",
    description: "紫微斗數安星排盤、十二宮位、十四主星廟旺、生年四化、大限流年與 AI 命理解讀。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "使用者的命理諮詢問題" },
        date: { type: "string", description: "出生日期 YYYY-MM-DD" },
        time: { type: "string", description: "出生時間 HH:mm" },
        shichen: { type: "string", enum: ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"], description: "出生時辰地支" },
        sex: { type: "string", enum: ["男", "女"], default: "男", description: "性別" },
        calendar: { type: "string", enum: ["solar", "lunar"], default: "solar", description: "曆法" },
        leap: { type: "boolean", default: false, description: "農曆是否閏月" },
        name: { type: "string", description: "姓名或稱謂（可選）" },
        place: { type: "string", description: "出生地（可選）" },
        longitude: { type: "number", minimum: -180, maximum: 180, description: "出生經度（-180 至 180）" },
        latitude: { type: "number", minimum: -90, maximum: 90, description: "出生緯度（-90 至 90）" },
        stdMeridian: { type: "number", minimum: -180, maximum: 180, description: "標準時區經線（選填，如巴黎 15、印度 82.5）" },
        isDST: { type: "boolean", default: false, description: "是否實施夏令時間（回調 1 小時）" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question", "date"]
    }
  },
  {
    name: "ziwei_male_size",
    description: "紫微斗數男生真實尺寸與體質雙核速測（子位出廠氣象＋疾厄宮實體肉身合參，解鎖公分區間與戰力封號）。",
    inputSchema: {
      type: "object",
      properties: {
        date: { type: "string", description: "出生日期 YYYY-MM-DD" },
        time: { type: "string", description: "出生時間 HH:mm" },
        shichen: { type: "string", enum: ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"], description: "出生時辰地支" },
        sex: { type: "string", enum: ["男"], default: "男", description: "性別（此功能僅限男生命盤）" },
        calendar: { type: "string", enum: ["solar", "lunar"], default: "solar", description: "曆法" },
        leap: { type: "boolean", default: false, description: "農曆是否閏月" }
      },
      required: ["date"]
    }
  },
  {
    name: "answerbook_reading",
    description: "解答之書直接默念取得提醒，或輸入問題後取得答案並由 AI 解讀。",
    inputSchema: {
      type: "object",
      properties: {
        mode: { type: "string", enum: ["direct", "question"], default: "direct", description: "direct 直接默念；question 輸入問題並由 AI 解讀" },
        question: { type: "string", description: "問題模式使用的具體問題；直接模式可省略" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "問題模式的續問對話歷史" }
      },
      required: []
    }
  },
  {
    name: "wellness_analysis",
    description: "中醫五運六氣、二十四節氣與十二時辰子午流注養生排盤與 AI 調理建議。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "您的養生調理問題" },
        targetYear: { type: "integer", description: "欲分析之流年年份（如 2026）" },
        currentHour: { type: "integer", minimum: 0, maximum: 23, description: "當前小時（0-23）用於子午流注經絡" },
        datetime: { type: "string", description: "可選指定牆上日期時間（YYYY-MM-DD HH:MM），用於鎖定當令節氣與時辰" },
        birthDate: { type: "string", description: "出生公曆日期 YYYY-MM-DD（選填，用於先天體質稟賦）" },
        timezone: { type: "string", default: "+08:00", description: "時區偏移（±HH:MM）" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question"]
    }
  },
  {
    name: "name_analysis",
    description: "中文姓名五格數理、三才配置、康熙筆畫與命名建議分析（支援 verify 分析與 generate 命名模式）。",
    inputSchema: {
      type: "object",
      properties: {
        question: { type: "string", description: "姓名解讀或命名提問" },
        mode: { type: "string", enum: ["verify", "generate"], default: "verify", description: "verify 分析現有姓名；generate 輔助命名" },
        name: { type: "string", description: "完整中文姓名（2至8個漢字，verify 模式必填）" },
        surname: { type: "string", description: "姓氏（可選；複姓或 generate 命名模式必填）" },
        givenName: { type: "string", description: "名字（可選；若未傳 name 會自動與 surname 合併）" },
        profile: { type: "string", enum: ["taiwanKangxi", "modern"], default: "taiwanKangxi", description: "筆畫口徑：taiwanKangxi（康熙）或 modern（現代筆畫）" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["question"]
    }
  },
  {
    name: "cezi_divination",
    description: "漢字測字占事：輸入單一漢字與占問事項，結合說文拆形、康熙筆畫、81數理、梅花字卦與可選八字互參進行 AI 解斷。",
    inputSchema: {
      type: "object",
      properties: {
        character: { type: "string", description: "欲測單一漢字（1字）" },
        question: { type: "string", description: "占問具體事項" },
        birthDate: { type: "string", description: "問事者出生日期 YYYY-MM-DD（選填）" },
        sex: { type: "string", enum: ["男", "女"], default: "男", description: "性別（提供 birthDate 時適用）" },
        lang: { type: "string", enum: ["zh-tw", "zh-cn"], default: "zh-tw" },
        conversationHistory: { type: "array", description: "可選的續問對話歷史" }
      },
      required: ["character", "question"]
    }
  }
];

// Handle JSON-RPC messages from stdin
rl.on('line', async (line) => {
  if (!line.trim()) return;
  
  let request;
  try {
    request = JSON.parse(line);
  } catch (err) {
    return sendError(null, -32700, `Parse error: ${err.message}`);
  }
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    return sendError(null, -32600, 'Invalid Request: expected JSON-RPC object');
  }
  try {
    const { method, params, id } = request;

    // MCP Lifecycle: initialize
    if (method === 'initialize') {
      return sendResponse(id, {
        protocolVersion: "2024-11-05",
        capabilities: {
           tools: {}
        },
        serverInfo: { name: "qimen-mcp-bridge", version: "1.0.0" }
      });
    }

    // MCP Discovery: listTools
    if (method === 'tools/list' || method === 'listTools') {
      return sendResponse(id, { tools });
    }

    // MCP Execution: callTool
    if (method === 'tools/call' || method === 'callTool') {
      if (!params || typeof params !== 'object') {
        return sendError(id, -32602, 'Invalid params: expected object');
      }
      const toolName = params.name || '';
      const args = params.arguments || {};

      if (toolName === 'qimen_divination') {
        const payload = {
          question: args.question,
          datetime: args.datetime || null,
          timezone: args.timezone || '+08:00',
          purpose: (!args.purpose || args.purpose === '綜合') && args.category ? args.category : (args.purpose || '綜合'),
          ...(args.category !== undefined ? { category: args.category } : {}),
          mode: args.mode || 'advanced',
          lang: args.lang || 'zh-tw'
        };
        if (Array.isArray(args.conversationHistory)) {
          payload.conversationHistory = args.conversationHistory;
        }
        try {
          const result = await makeApiRequest('qimen-question', payload);
          const responseText = result.success ? result.answer : `Error: ${result.message || result.error || 'Unknown error'}`;
          return sendResponse(id, { content: [{ type: 'text', text: responseText }], isError: !result.success });
        } catch (err) {
          return sendResponse(id, { content: [{ type: 'text', text: `Failed to connect to divination service: ${err.message}` }], isError: true });
        }
      }

      if (toolName === 'meihua_divination') {
        const normalizedMethod = args.method === 'numbers' ? 'number' : (args.method || 'time');
        const payload = {
          question: args.question,
          method: normalizedMethod,
          purpose: args.purpose || '綜合',
          lang: args.lang || 'zh-tw'
        };
        if (args.text !== undefined) payload.text = args.text;
        if (args.num1 !== undefined) payload.num1 = args.num1;
        if (args.num2 !== undefined) payload.num2 = args.num2;
        if (args.num3 !== undefined) payload.num3 = args.num3;
        if (args.datetime !== undefined) payload.datetime = args.datetime;
        if (args.timezone !== undefined) payload.timezone = args.timezone;
        if (Array.isArray(args.conversationHistory)) {
          payload.conversationHistory = args.conversationHistory;
        }
        try {
          const result = await makeApiRequest('meihua-question', payload);
          const responseText = result.success ? result.answer : `Error: ${result.message || result.error || 'Unknown error'}`;
          return sendResponse(id, { content: [{ type: 'text', text: responseText }], isError: !result.success });
        } catch (err) {
          return sendResponse(id, { content: [{ type: 'text', text: `Failed to connect to divination service: ${err.message}` }], isError: true });
        }
      }

      if (toolName === 'fengshui_layout_evaluation') {
        try {
          const result = await makeApiRequest('fengshui/evaluate-layout', args);
          return sendResponse(id, { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }], isError: !result.success });
        } catch (err) {
          return sendResponse(id, { content: [{ type: 'text', text: `Failed to connect to divination service: ${err.message}` }], isError: true });
        }
      }

      if (toolName === 'ziwei_male_size') {
        try {
          const result = await makeApiRequest('ziwei/male-size', args);
          return sendResponse(id, { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }], isError: !result.success });
        } catch (err) {
          return sendResponse(id, { content: [{ type: 'text', text: `Failed to connect to divination service: ${err.message}` }], isError: true });
        }
      }

      if (toolName === 'combo_decision') {
        try {
          const result = await makeApiRequest('combo/decision', args);
          return sendResponse(id, { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }], isError: !result.success });
        } catch (err) {
          return sendResponse(id, { content: [{ type: 'text', text: `Failed to connect to divination service: ${err.message}` }], isError: true });
        }
      }

      if (toolName === 'cezi_divination') {
        try {
          const result = await makeApiRequest('name-analysis-question', { ...args, mode: 'cezi' });
          const responseText = result.success
            ? `${result.analysis || result.answer || 'No reading generated.'}\n\n${JSON.stringify(result.result || null, null, 2)}`
            : `Error: ${result.message || result.error || 'Unknown error'}`;
          return sendResponse(id, { content: [{ type: 'text', text: responseText }], isError: !result.success });
        } catch (err) {
          return sendResponse(id, { content: [{ type: 'text', text: `Failed to connect to divination service: ${err.message}` }], isError: true });
        }
      }

      if (toolName === 'name_analysis') {
        try {
          const payload = { ...args };
          if (payload.mode === 'analyze') payload.mode = 'verify';
          if (!payload.name && payload.surname && payload.givenName) {
            payload.name = `${payload.surname}${payload.givenName}`;
          }
          const result = await makeApiRequest('name-analysis-question', payload);
          const responseText = result.success
            ? `${result.analysis || result.answer || 'No reading generated.'}\n\n${JSON.stringify(result.result || null, null, 2)}`
            : `Error: ${result.message || result.error || 'Unknown error'}`;
          return sendResponse(id, { content: [{ type: 'text', text: responseText }], isError: !result.success });
        } catch (err) {
          return sendResponse(id, { content: [{ type: 'text', text: `Failed to connect to divination service: ${err.message}` }], isError: true });
        }
      }

      const suiteEndpoints = {
        ziwei_analysis: 'ziwei-question',
        liuyao_divination: 'liuyao-question',
        tarot_divination: 'tarot-question',
        fengshui_consultation: 'fengshui-question',
        bazi2_analysis: 'bazi2-question',
        yinyuan_reading: 'yinyuan-question',
        answerbook_reading: 'answerbook-question',
        wellness_analysis: 'wellness-question'
      };
      if (suiteEndpoints[toolName]) {
        try {
          const result = await makeApiRequest(suiteEndpoints[toolName], args);
          const responseText = result.success
            ? `${result.answer || 'No reading generated.'}${result.analysis ? `\n\nAI 解讀：\n${result.analysis}` : ''}\n\n${JSON.stringify(result.result || result.reading || result.report || result.chart || null, null, 2)}`
            : `Error: ${result.message || result.error || 'Unknown error'}`;
          return sendResponse(id, { content: [{ type: 'text', text: responseText }], isError: !result.success });
        } catch (err) {
          return sendResponse(id, { content: [{ type: 'text', text: `Failed to connect to divination service: ${err.message}` }], isError: true });
        }
      }

      return sendError(id, -32601, `Tool not found: ${toolName}`);
    }
    
    // Notifications (no id; note id === 0 is valid JSON-RPC!)
    if (id === undefined || id === null) return;

    // Handle other required MCP methods or send error
    if (method === 'notifications/initialized') return;

    sendError(id, -32601, `Method not found: ${method}`);

  } catch (err) {
    sendError(null, -32700, `Protocol error: ${err.message}`);
  }
});

// Explicitly handle stream close
rl.on('close', () => {
    process.exit(0);
});

// Basic signal handling
process.on('SIGINT', () => {
    rl.close();
});
