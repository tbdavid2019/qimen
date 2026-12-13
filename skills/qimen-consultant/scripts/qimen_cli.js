#!/usr/bin/env node
/**
 * 奇門遁甲標準排盤 CLI 工具 (純 Node.js 零依賴實作)
 * 輸出完整 mainline-cn-v1 JSON 格式，全面對齊 FANzR-arch/Numerologist_skills
 */

const _rt = (() => { const _fs = require('node:fs'), _path = require('node:path'), _os = require('node:os'); const _eh = process.env.QIMEN_FORTUNE_HOME || process.env.FORTUNE_HOME; const _c = [_path.join(__dirname, '../../_shared/runtime.js'), ...(_eh ? [_path.join(_eh, 'engine', 'skills/_shared/runtime.js'), _path.join(_eh, 'skills/_shared/runtime.js')] : []), _path.join(_os.homedir(), '.888qi-fortune', 'engine', 'skills/_shared/runtime.js')].find((p) => _fs.existsSync(p)); if (!_c) throw new Error('888qi-fortune runtime not found. Run: npx -y 888qi-fortune@latest install'); return require(_c); })();
const fs = require('fs');
const path = require('path');
const { Lunar, Solar } = _rt.requireLunar();
const qimen = _rt.requireLib('qimen.js');
const { parseCivilTime, resolveEffectiveTimezone } = _rt.requireLib('civil-time.js');

const GENERATE = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const CONTROL = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };

const STAR_ELEMENTS = {
    天蓬: '水', 天芮: '土', 天衝: '木', 天輔: '木',
    天禽: '土', 天心: '金', 天柱: '金', 天任: '土', 天英: '火'
};

const DOOR_ELEMENTS = {
    休門: '水', 生門: '土', 傷門: '木', 杜門: '木',
    景門: '火', 死門: '土', 驚門: '金', 開門: '金'
};

const XUN_YI = {
    甲子: '戊',
    甲戌: '己',
    甲申: '庚',
    甲午: '辛',
    甲辰: '壬',
    甲寅: '癸'
};

const YIMA_MAP = {
    申: { branch: '寅', palace: 8 }, 子: { branch: '寅', palace: 8 }, 辰: { branch: '寅', palace: 8 },
    寅: { branch: '申', palace: 2 }, 午: { branch: '申', palace: 2 }, 戌: { branch: '申', palace: 2 },
    巳: { branch: '亥', palace: 6 }, 酉: { branch: '亥', palace: 6 }, 丑: { branch: '亥', palace: 6 },
    亥: { branch: '巳', palace: 4 }, 卯: { branch: '巳', palace: 4 }, 未: { branch: '巳', palace: 4 }
};

function getXun(ganzhi) {
    if (!ganzhi || ganzhi.length < 2) return '甲子';
    const stems = '甲乙丙丁戊己庚辛壬癸';
    const branches = '子丑寅卯辰巳午未申酉戌亥';
    const sIdx = stems.indexOf(ganzhi[0]);
    const bIdx = branches.indexOf(ganzhi[1]);
    if (sIdx === -1 || bIdx === -1) return '甲子';
    const diff = (bIdx - sIdx + 12) % 12;
    const xunBranches = { 0: '甲子', 10: '甲戌', 8: '甲申', 6: '甲午', 4: '甲辰', 2: '甲寅' };
    return xunBranches[diff] || '甲子';
}

function getElementRelation(elA, elB) {
    if (!elA || !elB) return '—';
    if (elA === elB) return '比和';
    if (GENERATE[elA] === elB) return '我生他';
    if (GENERATE[elB] === elA) return '他生我';
    if (CONTROL[elA] === elB) return '我克他';
    if (CONTROL[elB] === elA) return '他克我';
    return '相生';
}

function requireFlagValue(args, index, flagName) {
    const next = args[index + 1];
    if (!next || next.startsWith('--')) {
        throw new Error(`參數 ${flagName} 缺少有效的值`);
    }
    return next;
}

function parseArgs() {
    const args = process.argv.slice(2);
    let inputFile = null;
    let outputFile = null;
    let rawInline = null;
    const cliOverrides = {};

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--input') {
            inputFile = requireFlagValue(args, i, arg);
            i++;
        } else if (arg === '--output') {
            outputFile = requireFlagValue(args, i, arg);
            i++;
        } else if (arg === '--time-input' || arg === '--datetime' || arg === '--date') {
            cliOverrides.time_input = requireFlagValue(args, i, arg);
            i++;
        } else if (arg === '--timezone') {
            cliOverrides.timezone = requireFlagValue(args, i, arg);
            i++;
        } else if (arg === '--timezoneOffset' || arg === '--timezone-offset') {
            cliOverrides.timezoneOffset = Number(requireFlagValue(args, i, arg));
            i++;
        } else if (arg === '--calendar') {
            cliOverrides.calendar_type = requireFlagValue(args, i, arg);
            i++;
        } else if (arg === '--purpose') {
            cliOverrides.question_type = requireFlagValue(args, i, arg);
            i++;
        } else if (arg === '--question') {
            cliOverrides.question = requireFlagValue(args, i, arg);
            i++;
        } else if (arg === '--mode') {
            cliOverrides.mode = requireFlagValue(args, i, arg);
            i++;
        } else if (arg === '--method') {
            cliOverrides.method = requireFlagValue(args, i, arg);
            i++;
        } else if (!arg.startsWith('--')) {
            rawInline = arg;
        }
    }

    return { inputFile, outputFile, rawInline, cliOverrides };
}

function readInput(inputFile, rawInline, cliOverrides = {}) {
    const defaultData = {
        question: '綜合運勢分析',
        question_type: '綜合',
        time_input: null,
        calendar_type: 'solar',
        mode: 'traditional',
        method: '時家',
        ruleset: 'mainline-cn-v1'
    };

    if (inputFile) {
        if (fs.existsSync(inputFile)) {
            try {
                return Object.assign(defaultData, JSON.parse(fs.readFileSync(inputFile, 'utf-8')), cliOverrides);
            } catch {}
        }
        try {
            return Object.assign(defaultData, JSON.parse(inputFile), cliOverrides);
        } catch {}
    }

    if (rawInline) {
        try {
            return Object.assign(defaultData, JSON.parse(rawInline), cliOverrides);
        } catch {}
    }

    // 僅在未提供命令列旗標且 stdin 非 TTY 時才嘗試讀取 stdin JSON，避免在代理／子行程環境無限阻塞
    if (!process.stdin.isTTY && Object.keys(cliOverrides).length === 0) {
        try {
            const stdinBuf = fs.readFileSync(0, 'utf-8');
            if (stdinBuf && stdinBuf.trim().startsWith('{')) {
                return Object.assign(defaultData, JSON.parse(stdinBuf.trim()), cliOverrides);
            }
        } catch {}
    }

    return Object.assign(defaultData, cliOverrides);
}

function parseTargetDate(inputData) {
    const timeStr = inputData.time_input || inputData.datetime || inputData.date;
    const timezone = inputData.timezone;
    const timezoneOffset = inputData.timezoneOffset;

    if (!timeStr) {
        return parseCivilTime({
            timezone: timezone || (timezoneOffset === undefined ? '+08:00' : undefined),
            timezoneOffset
        });
    }

    if (inputData.calendar_type === 'lunar' && typeof timeStr === 'string') {
        const parts = timeStr.split(/[- :T]/).map(Number);
        if (parts.length >= 3) {
            const lunar = Lunar.fromYmd(parts[0], parts[1], parts[2]);
            const solar = lunar.getSolar();
            return new Date(solar.getYear(), solar.getMonth() - 1, solar.getDay(), parts[3] || 12, parts[4] || 0);
        }
    }

    if (typeof timeStr === 'string') {
        const trimmed = timeStr.trim();
        // 處理純日期 YYYY-MM-DD，預設正午 12:00，防止 JS UTC 午夜跨日漂移問題
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            return parseCivilTime({ datetime: `${trimmed}T12:00:00`, timezone, timezoneOffset });
        }
        return parseCivilTime({ datetime: trimmed, timezone, timezoneOffset });
    }

    return parseCivilTime({ datetime: timeStr, timezone, timezoneOffset });
}

function run() {
    try {
        const { inputFile, outputFile, rawInline, cliOverrides } = parseArgs();
        const inputData = readInput(inputFile, rawInline, cliOverrides);
        const targetDate = parseTargetDate(inputData);

        // 呼叫本地完整奇門排盤核心
        const resolvedMode = inputData.mode === undefined || inputData.mode === null || inputData.mode === ''
            ? 'traditional'
            : String(inputData.mode).trim();
        const panResult = qimen.calculate(targetDate, {
            method: inputData.method || '時家',
            timePrecisionMode: resolvedMode,
            purpose: inputData.question_type || '綜合'
        });

        const doorIndex = {};
        const starIndex = {};
        const palaces = [];

        const gongNames = { '1': '坎', '2': '坤', '3': '震', '4': '巽', '5': '中', '6': '乾', '7': '兌', '8': '艮', '9': '離' };
        const gongDirections = { '1': '正北', '2': '西南', '3': '正東', '4': '東南', '5': '中央', '6': '西北', '7': '正西', '8': '東北', '9': '正南' };
        const gongElements = { '1': '水', '2': '土', '3': '木', '4': '木', '5': '土', '6': '金', '7': '金', '8': '土', '9': '火' };

        // 整理九宮
        for (let i = 1; i <= 9; i++) {
            const k = String(i);
            const door = panResult.baMen?.[k] || null;
            const star = panResult.jiuXing?.[k] || (i === 5 ? '天禽' : null);
            const god = panResult.baShen?.[k] || null;
            const earthStem = panResult.diPan?.[k] || '';
            const skyStem = panResult.sanQiLiuYi?.[k] || '';
            const palElement = gongElements[k] || '土';
            const starEl = star ? (STAR_ELEMENTS[star] || '土') : '';
            const doorEl = door ? (DOOR_ELEMENTS[door] || '木') : '';

            if (door && i !== 5) doorIndex[door] = i;
            if (star) starIndex[star] = i;

            palaces.push({
                palace: i,
                name: gongNames[k] || `${i}宮`,
                direction: gongDirections[k] || '',
                trigram: gongNames[k] || '',
                element: palElement,
                earth_stem: earthStem,
                sky_stem: skyStem,
                stem_relation: skyStem && earthStem ? (skyStem === earthStem ? '比和' : '克應') : '常態',
                star: star,
                star_element: starEl,
                star_palace_relation: getElementRelation(starEl, palElement),
                door: i === 5 ? null : door,
                door_element: doorEl,
                door_palace_relation: i === 5 ? null : getElementRelation(doorEl, palElement),
                god: i === 5 ? null : god,
                is_center: i === 5,
                hosts_center: i === 2,
                hosting_note: i === 2 ? '天禽星隨天芮星落坤二宮' : null
            });
        }

        function findStemPalace(stem) {
            if (!stem) return 1;
            for (let i = 1; i <= 9; i++) {
                if (panResult.sanQiLiuYi?.[String(i)] === stem) return i;
            }
            for (let i = 1; i <= 9; i++) {
                if (panResult.diPan?.[String(i)] === stem) return i;
            }
            return 1;
        }

        const dayStemChar = panResult.siZhu?.day?.[0] || '';
        const dayBranchChar = panResult.siZhu?.day?.[1] || '子';
        const yearStemChar = panResult.siZhu?.year?.[0] || '';
        const monthStemChar = panResult.siZhu?.month?.[0] || '';
        const timeStemChar = panResult.siZhu?.time?.[0] || '';

        const dayXun = getXun(panResult.siZhu?.day);
        const timeXun = getXun(panResult.siZhu?.time);
        const hiddenYi = XUN_YI[timeXun] || XUN_YI[panResult.xunShou] || '戊';

        // 時干為甲時改用旬首隱儀定位落宮
        const effectiveTimeStem = timeStemChar === '甲' ? hiddenYi : timeStemChar;

        // 依日支三合查驛馬
        const yima = YIMA_MAP[dayBranchChar] || { branch: '寅', palace: 8 };

        const warnings = [];
        if (!inputData.time_input) {
            warnings.push('使用執行當前時間自動起盤');
        }

        const pad2 = (n) => String(n).padStart(2, '0');
        const civilSolarTime = `${targetDate.getFullYear()}-${pad2(targetDate.getMonth() + 1)}-${pad2(targetDate.getDate())} ${pad2(targetDate.getHours())}:${pad2(targetDate.getMinutes())}:${pad2(targetDate.getSeconds())}`;
        const resolvedTz = resolveEffectiveTimezone({
            datetime: inputData.time_input || inputData.datetime,
            timezone: inputData.timezone,
            timezoneOffset: inputData.timezoneOffset
        }, '+08:00');

        const standardOutput = {
            schema_version: 'mainline-cn-v1',
            normalized_input: {
                question: inputData.question || '綜合運勢分析',
                question_type: inputData.question_type || '綜合',
                calendar_type: inputData.calendar_type || 'solar',
                solar_time: civilSolarTime,
                lunar_time: panResult.solarTerm?.name || '',
                location: inputData.location || { province: '標準', city: '標準', timezone: resolvedTz },
                ruleset: inputData.ruleset || 'mainline-cn-v1'
            },
            ganzhi: {
                year: panResult.siZhu?.year || '',
                month: panResult.siZhu?.month || '',
                day: panResult.siZhu?.day || '',
                time: panResult.siZhu?.time || '',
                day_xun: dayXun,
                time_xun: timeXun,
                jieqi: panResult.solarTerm?.name || '',
                ju: panResult.ju || '陽遁一局'
            },
            chart: {
                palaces,
                zhifu: {
                    star: panResult.zhiFu || '天禽',
                    original_palace: 5,
                    current_palace: starIndex[panResult.zhiFu] || 2
                },
                zhishi: {
                    door: panResult.zhiShi || '死門',
                    original_palace: 2,
                    current_palace: doorIndex[panResult.zhiShi] || 2
                },
                xunshou: panResult.xunShou || '甲子',
                hidden_yi: hiddenYi,
                yima: yima,
                day_stem: {
                    stem: dayStemChar,
                    palace: findStemPalace(dayStemChar)
                },
                hour_stem: {
                    stem: timeStemChar,
                    effective_stem: effectiveTimeStem,
                    palace: findStemPalace(effectiveTimeStem)
                },
                year_stem: {
                    stem: yearStemChar,
                    palace: findStemPalace(yearStemChar)
                },
                month_stem: {
                    stem: monthStemChar,
                    palace: findStemPalace(monthStemChar)
                },
                yongshen: panResult.yongshen || {}
            },
            warnings
        };

        const jsonStr = JSON.stringify(standardOutput, null, 2);
        if (outputFile) {
            fs.writeFileSync(outputFile, jsonStr, 'utf-8');
        } else {
            console.log(jsonStr);
        }
    } catch (err) {
        console.error(JSON.stringify({ success: false, error: err.message }));
        process.exit(1);
    }
}

run();
