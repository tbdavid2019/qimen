const fs = require('fs');
const path = require('path');
const { Lunar, Solar } = require('lunar-javascript');

const DIRECTIONS_8 = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
const PALACES_9 = ['中', '西北', '西', '東北', '南', '北', '西南', '東', '東南'];
const LUOSHU_PALACE_ORDER = ['中', '西北', '西', '東北', '南', '北', '西南', '東', '東南'];

// 八宅明鏡：各宅坐向對應宅卦
const HOUSE_BY_FACING = {
    南: '坎宅 (坐北朝南)',
    北: '離宅 (坐南朝北)',
    西: '震宅 (坐東朝西)',
    東: '兌宅 (坐西朝東)',
    東南: '乾宅 (坐西北朝東南)',
    西北: '巽宅 (坐東南朝西北)',
    東北: '坤宅 (坐西南朝東北)',
    西南: '艮宅 (坐東北朝西南)'
};

// 24山三元龍與陰陽配置 (九運五黃寄艮八宮：天元艮陽，地元丑陰，人元寅陽)
const PALACE_DRAGONS = {
    1: { 地: { stem: '壬', polarity: '陽' }, 天: { stem: '子', polarity: '陰' }, 人: { stem: '癸', polarity: '陰' } },
    2: { 地: { stem: '未', polarity: '陰' }, 天: { stem: '坤', polarity: '陽' }, 人: { stem: '申', polarity: '陽' } },
    3: { 地: { stem: '甲', polarity: '陽' }, 天: { stem: '卯', polarity: '陰' }, 人: { stem: '乙', polarity: '陰' } },
    4: { 地: { stem: '辰', polarity: '陰' }, 天: { stem: '巽', polarity: '陽' }, 人: { stem: '巳', polarity: '陽' } },
    5: { 地: { stem: '丑', polarity: '陰' }, 天: { stem: '艮', polarity: '陽' }, 人: { stem: '寅', polarity: '陽' } },
    6: { 地: { stem: '戌', polarity: '陰' }, 天: { stem: '乾', polarity: '陽' }, 人: { stem: '亥', polarity: '陽' } },
    7: { 地: { stem: '庚', polarity: '陽' }, 天: { stem: '酉', polarity: '陰' }, 人: { stem: '辛', polarity: '陰' } },
    8: { 地: { stem: '丑', polarity: '陰' }, 天: { stem: '艮', polarity: '陽' }, 人: { stem: '寅', polarity: '陽' } },
    9: { 地: { stem: '丙', polarity: '陽' }, 天: { stem: '午', polarity: '陰' }, 人: { stem: '丁', polarity: '陰' } }
};

// 24山坐向詳細定義
const TWENTY_FOUR_MOUNTAINS = {
    '壬山丙向': { house: '坎宅 (坐北朝南)', facingDir: '南', sittingDir: '北', sittingPalace: 1, facingPalace: 9, dragon: '地' },
    '子山午向': { house: '坎宅 (坐北朝南)', facingDir: '南', sittingDir: '北', sittingPalace: 1, facingPalace: 9, dragon: '天' },
    '癸山丁向': { house: '坎宅 (坐北朝南)', facingDir: '南', sittingDir: '北', sittingPalace: 1, facingPalace: 9, dragon: '人' },
    '丑山未向': { house: '艮宅 (坐東北朝西南)', facingDir: '西南', sittingDir: '東北', sittingPalace: 8, facingPalace: 2, dragon: '地' },
    '艮山坤向': { house: '艮宅 (坐東北朝西南)', facingDir: '西南', sittingDir: '東北', sittingPalace: 8, facingPalace: 2, dragon: '天' },
    '寅山申向': { house: '艮宅 (坐東北朝西南)', facingDir: '西南', sittingDir: '東北', sittingPalace: 8, facingPalace: 2, dragon: '人' },
    '甲山庚向': { house: '震宅 (坐東朝西)', facingDir: '西', sittingDir: '東', sittingPalace: 3, facingPalace: 7, dragon: '地' },
    '卯山酉向': { house: '震宅 (坐東朝西)', facingDir: '西', sittingDir: '東', sittingPalace: 3, facingPalace: 7, dragon: '天' },
    '乙山辛向': { house: '震宅 (坐東朝西)', facingDir: '西', sittingDir: '東', sittingPalace: 3, facingPalace: 7, dragon: '人' },
    '辰山戌向': { house: '巽宅 (坐東南朝西北)', facingDir: '西北', sittingDir: '東南', sittingPalace: 4, facingPalace: 6, dragon: '地' },
    '巽山乾向': { house: '巽宅 (坐東南朝西北)', facingDir: '西北', sittingDir: '東南', sittingPalace: 4, facingPalace: 6, dragon: '天' },
    '巳山亥向': { house: '巽宅 (坐東南朝西北)', facingDir: '西北', sittingDir: '東南', sittingPalace: 4, facingPalace: 6, dragon: '人' },
    '丙山壬向': { house: '離宅 (坐南朝北)', facingDir: '北', sittingDir: '南', sittingPalace: 9, facingPalace: 1, dragon: '地' },
    '午山子向': { house: '離宅 (坐南朝北)', facingDir: '北', sittingDir: '南', sittingPalace: 9, facingPalace: 1, dragon: '天' },
    '丁山癸向': { house: '離宅 (坐南朝北)', facingDir: '北', sittingDir: '南', sittingPalace: 9, facingPalace: 1, dragon: '人' },
    '未山丑向': { house: '坤宅 (坐西南朝東北)', facingDir: '東北', sittingDir: '西南', sittingPalace: 2, facingPalace: 8, dragon: '地' },
    '坤山艮向': { house: '坤宅 (坐西南朝東北)', facingDir: '東北', sittingDir: '西南', sittingPalace: 2, facingPalace: 8, dragon: '天' },
    '申山寅向': { house: '坤宅 (坐西南朝東北)', facingDir: '東北', sittingDir: '西南', sittingPalace: 2, facingPalace: 8, dragon: '人' },
    '庚山甲向': { house: '兌宅 (坐西朝東)', facingDir: '東', sittingDir: '西', sittingPalace: 7, facingPalace: 3, dragon: '地' },
    '酉山卯向': { house: '兌宅 (坐西朝東)', facingDir: '東', sittingDir: '西', sittingPalace: 7, facingPalace: 3, dragon: '天' },
    '辛山乙向': { house: '兌宅 (坐西朝東)', facingDir: '東', sittingDir: '西', sittingPalace: 7, facingPalace: 3, dragon: '人' },
    '戌山辰向': { house: '乾宅 (坐西北朝東南)', facingDir: '東南', sittingDir: '西北', sittingPalace: 6, facingPalace: 4, dragon: '地' },
    '乾山巽向': { house: '乾宅 (坐西北朝東南)', facingDir: '東南', sittingDir: '西北', sittingPalace: 6, facingPalace: 4, dragon: '天' },
    '亥山巳向': { house: '乾宅 (坐西北朝東南)', facingDir: '東南', sittingDir: '西北', sittingPalace: 6, facingPalace: 4, dragon: '人' }
};

const MING_GUA = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兌', 8: '艮', 9: '離' };

const EIGHT_MANSIONS = {
    '坎宅': { 北: '伏位', 東北: '五鬼', 東: '天醫', 東南: '生氣', 南: '延年', 西南: '絕命', 西: '禍害', 西北: '六煞' },
    '坤宅': { 北: '絕命', 東北: '生氣', 東: '禍害', 東南: '五鬼', 南: '六煞', 西南: '伏位', 西: '天醫', 西北: '延年' },
    '震宅': { 北: '天醫', 東北: '六煞', 東: '伏位', 東南: '延年', 南: '生氣', 西南: '禍害', 西: '絕命', 西北: '五鬼' },
    '巽宅': { 北: '生氣', 東北: '絕命', 東: '延年', 東南: '伏位', 南: '天醫', 西南: '五鬼', 西: '六煞', 西北: '禍害' },
    '乾宅': { 北: '六煞', 東北: '天醫', 東: '五鬼', 東南: '禍害', 南: '絕命', 西南: '延年', 西: '生氣', 西北: '伏位' },
    '兌宅': { 北: '禍害', 東北: '延年', 東: '絕命', 東南: '六煞', 南: '五鬼', 西南: '天醫', 西: '伏位', 西北: '生氣' },
    '艮宅': { 北: '五鬼', 東北: '伏位', 東: '六煞', 東南: '絕命', 南: '禍害', 西南: '生氣', 西: '延年', 西北: '天醫' },
    '離宅': { 北: '延年', 東北: '禍害', 東: '生氣', 東南: '天醫', 南: '伏位', 西南: '六煞', 西: '五鬼', 西北: '絕命' }
};

let layoutCatalog = null;
let zhongzhouRules = null;
let classicalQuotes = null;

function getLayoutCatalog() {
    if (!layoutCatalog) {
        try {
            const p = path.join(__dirname, '../data/fengshui/layout-catalog.json');
            layoutCatalog = JSON.parse(fs.readFileSync(p, 'utf8'));
        } catch (e) {
            layoutCatalog = { version: '1.0.0', items: [], categories: [] };
        }
    }
    return layoutCatalog;
}

function getZhongzhouRules() {
    if (!zhongzhouRules) {
        try {
            const p = path.join(__dirname, '../data/fengshui/zhongzhou-rules.json');
            zhongzhouRules = JSON.parse(fs.readFileSync(p, 'utf8'));
        } catch (e) {
            zhongzhouRules = { version: 'zhongzhou-v1', substituteStars: {}, rules: [] };
        }
    }
    return zhongzhouRules;
}

function getClassicalQuotes() {
    if (!classicalQuotes) {
        try {
            const p = path.join(__dirname, '../data/fengshui/classical-quotes.json');
            classicalQuotes = JSON.parse(fs.readFileSync(p, 'utf8'));
        } catch (e) {
            classicalQuotes = { version: '1.0.0', quotes: [] };
        }
    }
    return classicalQuotes;
}

// 角度正規化 [0, 360)
function normalizeHeading(heading) {
    if (heading === null || heading === undefined || heading === '') {
        const err = new Error('角度 (heading) 不能為空');
        err.code = 'INVALID_HEADING';
        err.field = 'heading';
        throw err;
    }
    const num = Number(heading);
    if (!Number.isFinite(num)) {
        const err = new Error(`無效的角度數值: ${heading}`);
        err.code = 'INVALID_HEADING';
        err.field = 'heading';
        throw err;
    }
    return ((num % 360) + 360) % 360;
}

// 圓周最短角差 (0° ~ 180°)
function circularDistance(a, b) {
    const diff = Math.abs(a - b) % 360;
    return diff > 180 ? 360 - diff : diff;
}

// 24 山中心角度定義 (每山 15°)
const MOUNTAIN_CENTERS = [
    { name: '子', center: 0, trigram: '坎', palace: '北', order: 1 },
    { name: '癸', center: 15, trigram: '坎', palace: '北', order: 2 },
    { name: '丑', center: 30, trigram: '艮', palace: '東北', order: 3 },
    { name: '艮', center: 45, trigram: '艮', palace: '東北', order: 4 },
    { name: '寅', center: 60, trigram: '艮', palace: '東北', order: 5 },
    { name: '甲', center: 75, trigram: '震', palace: '東', order: 6 },
    { name: '卯', center: 90, trigram: '震', palace: '東', order: 7 },
    { name: '乙', center: 105, trigram: '震', palace: '東', order: 8 },
    { name: '辰', center: 120, trigram: '巽', palace: '東南', order: 9 },
    { name: '巽', center: 135, trigram: '巽', palace: '東南', order: 10 },
    { name: '巳', center: 150, trigram: '巽', palace: '東南', order: 11 },
    { name: '丙', center: 165, trigram: '離', palace: '南', order: 12 },
    { name: '午', center: 180, trigram: '離', palace: '南', order: 13 },
    { name: '丁', center: 195, trigram: '離', palace: '南', order: 14 },
    { name: '未', center: 210, trigram: '坤', palace: '西南', order: 15 },
    { name: '坤', center: 225, trigram: '坤', palace: '西南', order: 16 },
    { name: '申', center: 240, trigram: '坤', palace: '西南', order: 17 },
    { name: '庚', center: 255, trigram: '兌', palace: '西', order: 18 },
    { name: '酉', center: 270, trigram: '兌', palace: '西', order: 19 },
    { name: '辛', center: 285, trigram: '兌', palace: '西', order: 20 },
    { name: '戌', center: 300, trigram: '乾', palace: '西北', order: 21 },
    { name: '乾', center: 315, trigram: '乾', palace: '西北', order: 22 },
    { name: '亥', center: 330, trigram: '乾', palace: '西北', order: 23 },
    { name: '壬', center: 345, trigram: '坎', palace: '北', order: 24 }
];

const TRIGRAM_BOUNDARIES = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];
const MOUNTAIN_BOUNDARIES = [
    7.5, 22.5, 37.5, 52.5, 67.5, 82.5, 97.5, 112.5,
    127.5, 142.5, 157.5, 172.5, 187.5, 202.5, 217.5, 232.5,
    247.5, 262.5, 277.5, 292.5, 307.5, 322.5, 337.5, 352.5
];

// 由度數推算 24 山、向首與坐山（坐山嚴格取向首 180° 對沖山，避免 352.5° 等交界點配對錯位）
function calculateMountainFromHeading(heading) {
    const normalized = normalizeHeading(heading);
    let nearestFacingIdx = 0;
    let minFacingDist = 999;

    for (let i = 0; i < MOUNTAIN_CENTERS.length; i++) {
        const m = MOUNTAIN_CENTERS[i];
        const dist = circularDistance(normalized, m.center);
        if (dist < minFacingDist) {
            minFacingDist = dist;
            nearestFacingIdx = i;
        }
    }

    const nearestFacing = MOUNTAIN_CENTERS[nearestFacingIdx];
    const nearestSitting = MOUNTAIN_CENTERS[(nearestFacingIdx + 12) % MOUNTAIN_CENTERS.length];

    const mountKey = `${nearestSitting.name}山${nearestFacing.name}向`;
    const deviation = Math.round(minFacingDist * 100) / 100;

    return {
        heading: normalized,
        facingMountain: nearestFacing.name,
        sittingMountain: nearestSitting.name,
        mountKey,
        facingDir: nearestFacing.palace,
        sittingDir: nearestSitting.palace,
        facingTrigram: nearestFacing.trigram,
        sittingTrigram: nearestSitting.trigram,
        deviationFromCenter: deviation,
        nearestCenter: nearestFacing.center
    };
}

// 判定格局類型：先判空亡線（小空亡/大空亡），再判正向（下卦）與兼向（替卦/候選）
function determineChartType(heading, mountainInfo) {
    const norm = normalizeHeading(heading);
    const mInfo = mountainInfo || calculateMountainFromHeading(norm);

    // 1. 優先檢測空亡線 (距離任一山界 <= 1.5°)
    let minBoundaryDist = 999;
    let nearestBoundary = null;
    for (const b of MOUNTAIN_BOUNDARIES) {
        const dist = circularDistance(norm, b);
        if (dist < minBoundaryDist) {
            minBoundaryDist = dist;
            nearestBoundary = b;
        }
    }

    if (minBoundaryDist <= 1.5) {
        const isTrigramBoundary = TRIGRAM_BOUNDARIES.some(tb => Math.abs(tb - nearestBoundary) < 0.001);
        const voidType = isTrigramBoundary ? 'large' : 'small';
        return {
            chartType: 'void',
            voidType,
            chartDesc: isTrigramBoundary ? '大空亡（出卦界線）' : '小空亡（差錯山界）',
            isSubstitute: false,
            boundary: nearestBoundary,
            deviationFromBoundary: Math.round(minBoundaryDist * 100) / 100,
            warning: isTrigramBoundary
                ? '大空亡線：處於兩卦交界線（±1.5° 內），氣場出卦駁雜混亂，不宜立向。'
                : '小空亡線：處於同卦兩山交界線（±1.5° 內），陰陽差錯，氣不純清，宜謹慎校準。'
        };
    }

    // 2. 正向下卦 (距山中心 <= 4.5°)
    const distFromCenter = mInfo.deviationFromCenter;
    if (distFromCenter <= 4.5) {
        return {
            chartType: 'pure',
            chartDesc: '正向下卦',
            isSubstitute: false,
            deviationFromCenter: distFromCenter
        };
    }

    // 3. 兼向替卦 (中心 4.5° ~ < 6.0°)
    const rules = getZhongzhouRules();
    const subInfo = rules.substituteStars?.[mInfo.facingMountain];
    return {
        chartType: 'candidate',
        chartDesc: subInfo ? '兼向候選（替星資料待完整排盤）' : '兼向候選（需人工確認）',
        isSubstitute: false,
        missingData: ['substituteChart'],
        replacementRuleId: subInfo ? `substitute-${mInfo.facingMountain}-v1` : undefined,
        substituteStar: subInfo?.substitute,
        rulesetVersion: rules.version,
        source: subInfo?.source,
        deviationFromCenter: distFromCenter
    };
}

// 住宅物件與入路輸入格式驗證
function validateLayoutInput(layoutObjects, entryPath, pathQuality) {
    if (layoutObjects && typeof layoutObjects === 'object' && !Array.isArray(layoutObjects)) {
        if ('layoutObjects' in layoutObjects || 'entryPath' in layoutObjects || 'pathQuality' in layoutObjects) {
            entryPath = layoutObjects.entryPath;
            pathQuality = layoutObjects.pathQuality;
            layoutObjects = layoutObjects.layoutObjects;
        }
    }

    const catalog = getLayoutCatalog();
    const catalogMap = new Map(catalog.items.map(it => [it.id, it]));

    if (layoutObjects !== undefined && layoutObjects !== null) {
        if (typeof layoutObjects !== 'object' || Array.isArray(layoutObjects)) {
            const err = new Error('layoutObjects 必須為以九宮方位為鍵的物件');
            err.code = 'INVALID_LAYOUT_OBJECTS';
            err.field = 'layoutObjects';
            throw err;
        }

        const validPalaces = ['東南', '南', '西南', '東', '中', '西', '東北', '北', '西北'];
        const singleItemLocations = new Map();

        for (const [palace, items] of Object.entries(layoutObjects)) {
            if (!validPalaces.includes(palace)) {
                const err = new Error(`未知的九宮宮位: ${palace}`);
                err.code = 'INVALID_LAYOUT_OBJECTS';
                err.field = 'layoutObjects';
                throw err;
            }

            if (!Array.isArray(items)) {
                const err = new Error(`宮位 ${palace} 的物件清單必須為陣列`);
                err.code = 'INVALID_LAYOUT_OBJECTS';
                err.field = 'layoutObjects';
                throw err;
            }

            if (items.length > 30) {
                const err = new Error(`宮位 ${palace} 的物件數量超過上限 (30)`);
                err.code = 'INVALID_LAYOUT_OBJECTS';
                err.field = 'layoutObjects';
                throw err;
            }

            for (const id of items) {
                if (typeof id !== 'string') {
                    const err = new Error(`無效的物件識別碼類型: ${typeof id}`);
                    err.code = 'INVALID_LAYOUT_OBJECTS';
                    err.field = 'layoutObjects';
                    throw err;
                }
                const itemDef = catalogMap.get(id);
                if (!itemDef) {
                    const err = new Error(`未知的住宅物件 ID: ${id}`);
                    err.code = 'INVALID_LAYOUT_OBJECTS';
                    err.field = 'layoutObjects';
                    throw err;
                }

                if (itemDef.placementMode === 'single') {
                    if (singleItemLocations.has(id)) {
                        const prevPalace = singleItemLocations.get(id);
                        const err = new Error(`單一物件 ${itemDef.label} (${id}) 不可同時出現在多個宮位 (${prevPalace}, ${palace})`);
                        err.code = 'INVALID_LAYOUT_OBJECTS';
                        err.field = 'layoutObjects';
                        throw err;
                    }
                    singleItemLocations.set(id, palace);
                }
            }
        }
    }

    if (entryPath !== undefined && entryPath !== null) {
        if (!Array.isArray(entryPath)) {
            const err = new Error('entryPath 必須為宮位字串陣列');
            err.code = 'INVALID_LAYOUT_OBJECTS';
            err.field = 'entryPath';
            throw err;
        }
        const validPalaces = ['東南', '南', '西南', '東', '中', '西', '東北', '北', '西北'];
        for (const p of entryPath) {
            if (!validPalaces.includes(p)) {
                const err = new Error(`entryPath 包含無效宮位: ${p}`);
                err.code = 'INVALID_LAYOUT_OBJECTS';
                err.field = 'entryPath';
                throw err;
            }
        }
        if (entryPath.length > 9) {
            const err = new Error('entryPath 長度不得超過 9');
            err.code = 'INVALID_LAYOUT_OBJECTS';
            err.field = 'entryPath';
            throw err;
        }

        if (entryPath.length > 0 && layoutObjects && typeof layoutObjects === 'object' && !Array.isArray(layoutObjects)) {
            const doorPalace = Object.entries(layoutObjects).find(([, items]) => Array.isArray(items) && items.includes('door.main'))?.[0];
            if (doorPalace && entryPath[0] !== doorPalace) {
                const err = new Error('entryPath 第一宮位必須與大門宮位一致');
                err.code = 'ENTRY_PATH_DOOR_MISMATCH';
                err.field = 'entryPath';
                throw err;
            }
        }
    }

    if (pathQuality !== undefined && pathQuality !== null) {
        const validQualities = ['open', 'obstructed', 'unknown'];
        if (!validQualities.includes(pathQuality)) {
            const err = new Error(`pathQuality 必須為 ${validQualities.join(', ')} 之一`);
            err.code = 'INVALID_LAYOUT_OBJECTS';
            err.field = 'pathQuality';
            throw err;
        }
    }

    return { valid: true };
}

// 中州派陽宅室內理氣評估引擎
function evaluateZhongzhouLayout(params = {}) {
    const { chart, layoutObjects, entryPath, pathQuality, period = 9, mountKey, heading } = params;
    validateLayoutInput(layoutObjects, entryPath, pathQuality);

    const catalog = getLayoutCatalog();
    const rules = getZhongzhouRules();
    const quotes = getClassicalQuotes();

    const findings = [];
    const missingData = [];
    const actions = [];
    const quotesCited = [];

    const itemToPalaces = new Map();
    const palaceToItems = new Map();
    if (layoutObjects) {
        for (const [palace, items] of Object.entries(layoutObjects)) {
            palaceToItems.set(palace, items);
            for (const id of items) {
                if (!itemToPalaces.has(id)) itemToPalaces.set(id, []);
                itemToPalaces.get(id).push(palace);
            }
        }
    }

    const charts = chart?.charts || {};
    const mountainChart = charts.mountain || {};
    const facingChart = charts.facing || {};

    // 1. 缺漏檢查（資料不足誠實原則）
    const doorPalaces = itemToPalaces.get('door.main') || [];
    if (doorPalaces.length === 0) {
        missingData.push('door.main');
    }

    const stovePalaces = itemToPalaces.get('appliance.stove') || [];
    const kitchenPalaces = itemToPalaces.get('space.kitchen') || [];
    if (stovePalaces.length === 0) {
        missingData.push('appliance.stove');
    }

    const masterBedrooms = itemToPalaces.get('space.master_bedroom') || [];
    const beds = itemToPalaces.get('furniture.bed') || [];
    if (masterBedrooms.length === 0 && beds.length === 0) {
        missingData.push('space.master_bedroom');
    }

    if (!entryPath || entryPath.length === 0 || pathQuality === 'unknown') {
        missingData.push('entryPath');
    }
    if (entryPath && entryPath.length > 0 && (!pathQuality || pathQuality === 'unknown')) {
        missingData.push('pathQuality');
    }

    // 2. 門路承氣分析
    const currentPeriod = Number(period) || 9;
    const STAR_NAMES = {
        1: '一白水星', 2: '二黑土星', 3: '三碧木星', 4: '四綠木星',
        5: '五黃廉貞星', 6: '六白金星', 7: '七赤金星', 8: '八白土星', 9: '九紫火星'
    };
    const wangStar = currentPeriod;
    const shengStar = (currentPeriod % 9) + 1;
    const jinStar = ((currentPeriod + 1) % 9) + 1;

    const ruleMap = new Map((rules.rules || []).map(r => [r.ruleId, r]));
    const getRule = (id) => ruleMap.get(id) || {};

    if (doorPalaces.length > 0) {
        const doorPalace = doorPalaces[0];
        const fStar = facingChart[doorPalace];

        if (fStar === wangStar || fStar === shengStar) {
            const r = getRule('door-qi-prosperous-v1');
            findings.push({
                ruleId: 'door-qi-prosperous-v1',
                category: r.category || 'door',
                palace: doorPalace,
                severity: r.severity || 'positive',
                title: `大門納${fStar === wangStar ? `當令${STAR_NAMES[wangStar]}當旺` : `${STAR_NAMES[shengStar]}生氣`}之水氣`,
                evidence: [`大門位於【${doorPalace}】`, `向星為【${STAR_NAMES[fStar]}】${fStar === wangStar ? '當運當旺' : '次運生氣'}`],
                action: r.practicalAction || '大門玄關宜保持開闊整潔、採光充足，使生旺之氣順暢入宅。',
                reference: r.reference || ''
            });
            actions.push('大門納當運旺氣：玄關維持光亮整潔，避免雜物阻氣。');
        } else if (fStar === 2 || fStar === 5) {
            const r = getRule('door-qi-hostile-v1');
            findings.push({
                ruleId: 'door-qi-hostile-v1',
                category: r.category || 'door',
                palace: doorPalace,
                severity: r.severity || 'warning',
                title: `大門逢【${fStar === 2 ? '二黑' : '五黃廉貞'}】星`,
                evidence: [`大門位於【${doorPalace}】`, `向星為【${fStar}】煞星`],
                action: r.practicalAction || '大門處加裝柔和照明與玄關隔屏，並維持入口通風、乾爽與動線清楚。',
                reference: r.reference || ''
            });
            actions.push('大門逢煞：設置玄關屏風或門簾緩衝，保持入口通風、乾爽與整潔。');
        }

        if (entryPath && entryPath.length > 0 && pathQuality === 'open') {
            const terminal = entryPath[entryPath.length - 1];
            const r = getRule('door-entry-path-v1');
            findings.push({
                ruleId: 'door-entry-path-v1',
                category: r.category || 'circulation',
                palace: terminal,
                severity: r.severity || 'positive',
                title: `入路循跡通暢（${entryPath.join(' → ')}）`,
                evidence: [`進門入路為 ${entryPath.join(' → ')}`, `路況通暢 (${pathQuality})`],
                action: r.practicalAction || '走道動線通暢無阻，旺氣能順利導引至全宅核心。',
                reference: r.reference || ''
            });
        } else if (pathQuality === 'obstructed') {
            const r = getRule('door-entry-path-obstructed-v1');
            findings.push({
                ruleId: 'door-entry-path-obstructed-v1',
                category: r.category || 'circulation',
                severity: r.severity || 'warning',
                title: '進門動線受阻',
                evidence: [`入路標註為受阻 (${pathQuality})`],
                action: r.practicalAction || '建議整理進門長廊或玄關動線，移除大型阻擋物，確保氣機順暢流動。',
                reference: r.reference || ''
            });
            actions.push('動線受阻：清理入路雜物與鞋櫃阻塞，保持走道動線通暢。');
        }
    }

    // 3. 臥室睡床安放 (動靜分宮)
    const allBedPalaces = [...new Set([...masterBedrooms, ...beds])];
    for (const bPalace of allBedPalaces) {
        const mStar = mountainChart[bPalace];

        if (mStar === wangStar || mStar === shengStar || mStar === 8 || mStar === 1) {
            const r = getRule('bedroom-mountain-prosperous-v1');
            findings.push({
                ruleId: 'bedroom-mountain-prosperous-v1',
                category: r.category || 'bedroom',
                palace: bPalace,
                severity: r.severity || 'positive',
                title: `臥室/睡床收【山星 ${mStar} (${STAR_NAMES[mStar] || ''})】旺氣`,
                evidence: [`位於【${bPalace}】`, `山星為【${STAR_NAMES[mStar] || mStar}】${mStar === wangStar ? '當旺吉星' : '吉星'}`],
                action: r.practicalAction || '此方可作安靜休息區，床頭靠實牆，並維持採光、通風與作息空間的穩定。',
                reference: r.reference || ''
            });
        } else if (mStar === 2 || mStar === 5) {
            const r = getRule('bedroom-mountain-hostile-v1');
            findings.push({
                ruleId: 'bedroom-mountain-hostile-v1',
                category: r.category || 'bedroom',
                palace: bPalace,
                severity: r.severity || 'warning',
                title: `臥室/睡床逢【山星 ${mStar} (${mStar === 2 ? '二黑' : '五黃廉貞'})】`,
                evidence: [`位於【${bPalace}】`, `山星為【${mStar}】`],
                action: r.practicalAction || '床位宜常保通風乾爽、定期整理寢具；床頭可微調朝向，避免濕氣、熱源與雜物堆積。',
                reference: r.reference || ''
            });
            actions.push(`臥室逢煞星：${bPalace}方保持通風除濕，並維持安靜、整潔的休息環境。`);
        }
    }

    // 4. 廚房灶位避煞
    for (const sPalace of stovePalaces) {
        const mStar = mountainChart[sPalace];
        const fStar = facingChart[sPalace];

        if (sPalace === '西北') {
            const r = getRule('stove-fire-heaven-gate-v1');
            findings.push({
                ruleId: 'stove-fire-heaven-gate-v1',
                category: r.category || 'stove',
                palace: '西北',
                severity: r.severity || 'warning',
                title: '火燒天門（西北乾宮安灶）',
                evidence: ['瓦斯爐/廚房位於【西北】乾宮', '乾宮五行屬金，灶火克金'],
                action: r.practicalAction || '加強排油煙機抽風效能與隔熱防護，裝潢搭配黃色或米色土系元素，以火生土、土生金通關調和。',
                reference: r.reference || ''
            });
            actions.push('火燒天門：廚房增強抽風散熱，採用米黃色壁貼或陶石器皿五行化解。');
        } else if (sPalace === '西') {
            const r = getRule('stove-fire-metal-v1');
            findings.push({
                ruleId: 'stove-fire-metal-v1',
                category: r.category || 'stove',
                palace: '西',
                severity: r.severity || 'warning',
                title: '烈火焚金（正西兌宮安灶）',
                evidence: ['瓦斯爐/廚房位於【西】兌宮', '兌宮五行屬金，受灶火相逼'],
                action: r.practicalAction || '檯面加裝隔熱檔板，維持爐灶清潔乾淨，多用水與陶石器皿潤化燥氣。',
                reference: r.reference || ''
            });
            actions.push('烈火焚金：兌宮灶台注意防火隔熱，維持通風涼爽。');
        }

        if (mStar === 2 || mStar === 5 || fStar === 2 || fStar === 5) {
            const r = getRule('stove-pathogen-v1');
            findings.push({
                ruleId: 'stove-pathogen-v1',
                category: r.category || 'stove',
                palace: sPalace,
                severity: r.severity || 'warning',
                title: `灶座逢【${(mStar === 2 || fStar === 2) ? '二黑' : '五黃土煞'}】`,
                evidence: [`位於【${sPalace}】`, `山星 ${mStar} / 向星 ${fStar}`],
                action: r.practicalAction || '瓦斯爐周邊嚴禁油垢雜物堆積，廚具餐具加強高溫烘乾消毒，確保食材冷藏衛生。',
                reference: r.reference || ''
            });
        }
    }

    // 5. 衛浴廁所檢驗
    const toiletPalaces = [...new Set([...(itemToPalaces.get('space.toilet') || []), ...(itemToPalaces.get('space.bathroom') || [])])];
    for (const tPalace of toiletPalaces) {
        if (tPalace === '中') {
            const r = getRule('toilet-center-v1');
            findings.push({
                ruleId: 'toilet-center-v1',
                category: r.category || 'toilet',
                palace: '中',
                severity: r.severity || 'warning',
                title: '中宮受污（廁所居中）',
                evidence: ['衛浴廁所位於【中宮】太極立極點'],
                action: r.practicalAction || '中宮為全宅心臟，衛浴居中易生濕穢。宜常開抽風排氣、定期除濕，常態隨手關門並加設暖光照明。',
                reference: r.reference || ''
            });
            actions.push('中宮衛浴：常態開啟抽風除濕，門口加裝單向門簾阻隔濕濁之氣。');
        } else if (facingChart[tPalace] === wangStar) {
            const r = getRule('toilet-prosperous-clash-v1');
            findings.push({
                ruleId: 'toilet-prosperous-clash-v1',
                category: r.category || 'toilet',
                palace: tPalace,
                severity: r.severity || 'warning',
                title: `衛浴壓【${tPalace}】當運${STAR_NAMES[wangStar]}旺氣向星`,
                evidence: [`衛浴位於【${tPalace}】`, `向星為 ${STAR_NAMES[wangStar]} 當令`],
                action: r.practicalAction || '廁所宜常保乾燥清爽，門口加掛門簾，可放置闊葉水耕綠植吸收濕氣生旺木氣。',
                reference: r.reference || ''
            });
        }
    }

    // 6. 書房文昌檢驗
    const studyPalaces = [...new Set([...(itemToPalaces.get('space.study') || []), ...(itemToPalaces.get('furniture.desk') || []), ...(itemToPalaces.get('space.studio') || [])])];
    for (const stPalace of studyPalaces) {
        const mStar = mountainChart[stPalace];
        const fStar = facingChart[stPalace];
        const pair = [mStar, fStar].sort().join('-');

        if (pair === '1-4') {
            const r = getRule('study-wenchang-14-v1');
            findings.push({
                ruleId: 'study-wenchang-14-v1',
                category: r.category || 'study',
                palace: stPalace,
                severity: r.severity || 'positive',
                title: `書房逢【一四同宮】文昌大吉`,
                evidence: [`位於【${stPalace}】`, `山向星組合為 ${mStar}-${fStar}`],
                action: r.practicalAction || '一白水生四綠木，文曲星高照。極宜閱讀寫作、備考研發，座後有靠牆更佳。',
                reference: r.reference || ''
            });
            const q = quotes.quotes?.find(it => it.quoteId === 'quote.1-4.wenchang');
            if (q && !quotesCited.some(x => x.quoteId === q.quoteId)) quotesCited.push(q);
        } else if (pair === '1-6') {
            const r = getRule('study-wenchang-16-v1');
            findings.push({
                ruleId: 'study-wenchang-16-v1',
                category: r.category || 'study',
                palace: stPalace,
                severity: r.severity || 'positive',
                title: `書房逢【一六共宗】官祿科名`,
                evidence: [`位於【${stPalace}】`, `山向星組合為 ${mStar}-${fStar}`],
                action: r.practicalAction || '一六先天水，利公職升遷、商業決策與事業拓展。',
                reference: r.reference || ''
            });
            const q = quotes.quotes?.find(it => it.quoteId === 'quote.1-6.wenwu');
            if (q && !quotesCited.some(x => x.quoteId === q.quoteId)) quotesCited.push(q);
        }
    }

    // 7. 全盤經典賦文引證檢索
    for (const [palace, mStar] of Object.entries(mountainChart)) {
        const fStar = facingChart[palace];
        if (!fStar) continue;
        const pair = [mStar, fStar].sort().join('-');

        if (pair === '2-5') {
            const q = quotes.quotes?.find(it => it.quoteId === 'quote.2-5.bingfu');
            if (q && !quotesCited.some(x => x.quoteId === q.quoteId)) quotesCited.push(q);
        } else if (pair === '6-7') {
            const q = quotes.quotes?.find(it => it.quoteId === 'quote.6-7.jiaojian');
            if (q && !quotesCited.some(x => x.quoteId === q.quoteId)) quotesCited.push(q);
        } else if (pair === '3-7') {
            const q = quotes.quotes?.find(it => it.quoteId === 'quote.3-7.chuanxin');
            if (q && !quotesCited.some(x => x.quoteId === q.quoteId)) quotesCited.push(q);
        } else if (pair === '7-9') {
            const q = quotes.quotes?.find(it => it.quoteId === 'quote.9-7.fenjin');
            if (q && !quotesCited.some(x => x.quoteId === q.quoteId)) quotesCited.push(q);
        } else if (pair === '8-9') {
            const q = quotes.quotes?.find(it => it.quoteId === 'quote.8-9.qing');
            if (q && !quotesCited.some(x => x.quoteId === q.quoteId)) quotesCited.push(q);
        }
    }

    return {
        findings,
        missingData,
        actions: [...new Set(actions)],
        rulesetVersion: rules.version,
        quotesCited
    };
}

// 洛書九星飛布
function flyLuoshu(centerStar, isForward = true) {
    const res = {};
    LUOSHU_PALACE_ORDER.forEach((palace, step) => {
        const star = isForward
            ? (centerStar - 1 + step) % 9 + 1
            : (centerStar - 1 - step + 18) % 9 + 1;
        res[palace] = star;
    });
    return res;
}

// 命卦計算（通用跨世紀公式；依《八宅明鏡》正統「男五寄坤(2)、女五寄艮(8)」）
function calculateMingGua(year, sex) {
    const numYear = Number(year);
    if (!Number.isInteger(numYear)) return { number: 9, name: '離', type: '東四命' };

    let guaNum = sex === '女'
        ? (((numYear - 1900 + 4) % 9) + 9) % 9 + 1
        : (((1900 - numYear) % 9) + 9) % 9 + 1;
    if (guaNum === 5) guaNum = sex === '女' ? 8 : 2;

    const isEast = [1, 3, 4, 9].includes(guaNum);
    return {
        number: guaNum,
        name: MING_GUA[guaNum] || '離',
        type: isEast ? '東四命' : '西四命'
    };
}

function getTaipeiCurrentYear() {
    const { parseCivilTime } = require('./civil-time');
    return parseCivilTime({ timezone: '+08:00' }).getFullYear();
}

// 流年中宮星計算
function getAnnualCenterStar(year) {
    const y = Number(year) || getTaipeiCurrentYear();
    const star = ((11 - (y % 9)) % 9) || 9;
    return star;
}

// 玄空三元九運計算（涵蓋一至九運與 180 年大三元循環）
function getPeriod(moveInYear) {
    const y = Number(moveInYear) || getTaipeiCurrentYear();
    if (y >= 2024 && y <= 2043) return 9;
    if (y >= 2004 && y <= 2023) return 8;
    if (y >= 1984 && y <= 2003) return 7;
    if (y >= 1964 && y <= 1983) return 6;
    if (y >= 1944 && y <= 1963) return 5;
    if (y >= 1924 && y <= 1943) return 4;
    if (y >= 1904 && y <= 1923) return 3;
    if (y >= 1884 && y <= 1903) return 2;
    if (y >= 1864 && y <= 1883) return 1;
    const diff = y - 1864;
    const cyclePos = ((diff % 180) + 180) % 180;
    return Math.floor(cyclePos / 20) + 1;
}

function getPeriodRange(moveInYear) {
    const y = Number(moveInYear) || getTaipeiCurrentYear();
    const cycleStart = y - (((y - 1864) % 180) + 180) % 180;
    const period = getPeriod(y);
    const start = cycleStart + (period - 1) * 20;
    return `${start}-${start + 19}`;
}

// 24山動態玄空飛星排盤（嚴格依向首匹配，避免傳入「子」誤中「子山午向」導致坐向顛倒）
function calculateXuanKong24(facingInput, moveInYear, year) {
    const rawFacing = String(facingInput || '').trim();
    const map8 = { 南: '子山午向', 北: '午山子向', 東: '酉山卯向', 西: '卯山酉向', 東南: '乾山巽向', 西北: '巽山乾向', 東北: '坤山艮向', 西南: '艮山坤向' };
    let mountKey = TWENTY_FOUR_MOUNTAINS[rawFacing]
        ? rawFacing
        : (map8[rawFacing] || Object.keys(TWENTY_FOUR_MOUNTAINS).find(k => k.endsWith(`${rawFacing}向`)));
    if (!mountKey) {
        mountKey = '子山午向';
    }

    const mountInfo = TWENTY_FOUR_MOUNTAINS[mountKey];
    const period = getPeriod(moveInYear);
    const periodChart = flyLuoshu(period, true);

    const sittingDir = mountInfo.sittingDir;
    const facingDir = mountInfo.facingDir;
    const dragonType = mountInfo.dragon;

    // 山星入中與順逆
    const sittingBaseStar = periodChart[sittingDir];
    const sittingDragon = PALACE_DRAGONS[sittingBaseStar]?.[dragonType] || { polarity: '陽' };
    const isMountainForward = sittingDragon.polarity === '陽';
    const mountainChart = flyLuoshu(sittingBaseStar, isMountainForward);

    // 向星入中與順逆
    const facingBaseStar = periodChart[facingDir];
    const facingDragon = PALACE_DRAGONS[facingBaseStar]?.[dragonType] || { polarity: '陽' };
    const isFacingForward = facingDragon.polarity === '陽';
    const facingChart = flyLuoshu(facingBaseStar, isFacingForward);

    // 流年飛星
    const annualCenter = getAnnualCenterStar(year);
    const annualChart = flyLuoshu(annualCenter, true);

    // 格局判定 (旺山旺向 / 雙星到向 / 雙星到坐 / 上山下水)
    const sittingMountainStar = mountainChart[sittingDir];
    const sittingFacingStar = facingChart[sittingDir];
    const facingMountainStar = mountainChart[facingDir];
    const facingFacingStar = facingChart[facingDir];

    let pattern = '常規格局';
    let patternDesc = '各宮星氣流通，依吉凶配置佈局';

    if (sittingMountainStar === period && facingFacingStar === period) {
        pattern = '旺山旺向';
        patternDesc = '丁財兩旺（坐山見山利人丁健康，向首見水利財源廣進）';
    } else if (facingMountainStar === period && facingFacingStar === period) {
        pattern = '雙星到向';
        patternDesc = '旺財不旺丁（向首丁財二星交會，最宜開闊明堂或水景聚財）';
    } else if (sittingMountainStar === period && sittingFacingStar === period) {
        pattern = '雙星到坐';
        patternDesc = '旺丁不旺財（坐山丁財二星齊聚，利人丁興旺，財運宜在坐方補氣）';
    } else if (facingMountainStar === period && sittingFacingStar === period) {
        pattern = '上山下水';
        patternDesc = '損丁破財之局（坐向顛倒，宜用轉向、屏風或五行吉祥物化解）';
    }

    return {
        mountKey,
        house: mountInfo.house,
        facingDir,
        sittingDir,
        period,
        pattern,
        patternDesc,
        charts: {
            period: periodChart,
            mountain: mountainChart,
            facing: facingChart,
            annual: annualChart
        }
    };
}

// 《陽宅三要》門・主・灶配星評估演算法 (Men-Zhu-Zao Engine)
function evaluateMenZhuZao(input = {}) {
    const rawGate = input.gateDir || input.gate || '';
    const rawMaster = input.masterDir || input.master || '';
    const rawStove = input.stoveDir || input.stove || '';

    const normalizeDir = (d) => {
        if (!d) return '';
        const str = String(d).trim();
        const BAGUA_DIR = { '坎': '北', '坤': '西南', '震': '東', '巽': '東南', '乾': '西北', '兌': '西', '艮': '東北', '離': '南' };
        for (const [gua, dir] of Object.entries(BAGUA_DIR)) {
            if (str.includes(gua)) return dir;
        }
        for (const dir of ['東南', '東北', '西南', '西北', '東', '南', '西', '北']) {
            if (str.includes(dir)) return dir;
        }
        return str;
    };

    const gateDir = normalizeDir(rawGate);
    const masterDir = normalizeDir(rawMaster);
    const stoveDir = normalizeDir(rawStove);
    const provided = Boolean(gateDir || masterDir || stoveDir);

    const EAST_GROUP = ['東', '東南', '南', '北']; // 震 巽 離 坎
    const WEST_GROUP = ['西', '西北', '東北', '西南']; // 兌 乾 艮 坤

    const getGroup = (dir) => {
        if (!dir) return '未知';
        if (EAST_GROUP.includes(dir)) return '東四命/東四宅';
        if (WEST_GROUP.includes(dir)) return '西四命/西四宅';
        return '未知';
    };

    const gateGroup = getGroup(gateDir);
    const masterGroup = getGroup(masterDir);

    const warnings = [];
    const remedies = [];

    // 檢查火燒天門大煞 (灶在西北乾宮)
    const isFireHeavenGate = stoveDir === '西北';
    if (isFireHeavenGate) {
        warnings.push('【火燒天門】大忌：灶台安於西北乾宮（乾為天、為金、為男主人），火剋乾金，主傷老父或家中頂樑柱心腦血管健康，家運不聚財。');
        remedies.push('灶位強烈建議移出西北乾位；若格局受限難以更移，宜在瓦斯爐旁安放天然黃色陶瓷或黃水晶球（土性），以土通關「火生土、土生金」化解剋性。');
    }

    // 檢查門沖灶 (門灶同向相衝)
    const isGateStoveClash = gateDir && stoveDir && gateDir === stoveDir;
    if (isGateStoveClash) {
        warnings.push('【開門見灶】大忌：大門與廚灶同向相衝（水火相交或氣流直衝灶火），主財氣多耗、家人脾氣躁進、多口舌是非。');
        remedies.push('在大門與廚房間設立不透光玄關屏風或加裝及膝門簾遮擋直衝氣流，保持廚房隨手關門。');
    }

    // 門主配合關係
    let groupConsistency = '待定';
    let patternName = '陽宅三要待評';
    let grade = '平';

    if (gateDir && masterDir) {
        if (gateGroup === masterGroup && gateGroup !== '未知') {
            groupConsistency = '純清相生（同一宅系）';
            if (!isFireHeavenGate && !isGateStoveClash) {
                patternName = `門主配合·${gateGroup.slice(0, 3)}純清大吉`;
                grade = '大吉上格';
            } else {
                patternName = isFireHeavenGate ? '火燒天門·破財損身' : '門沖火灶·口舌是非';
                grade = '吉中帶凶';
            }
        } else if (gateGroup !== masterGroup && gateGroup !== '未知' && masterGroup !== '未知') {
            groupConsistency = '東西混雜（跨系相剋）';
            patternName = '門主相剋·東西混雜';
            grade = '凶';
            warnings.push(`大門屬【${gateGroup}】，主臥屬【${masterGroup}】，門主東西混雜，氣場互剋不協調，主宅內成員意見分歧、聚財不易。`);
            remedies.push('可依大門吉凶位擇取中和方位安設客廳太極焦點，並於主臥門口懸掛五行平安飾物或開光五帝錢調和氣息。');
        }
    } else {
        groupConsistency = provided ? '部分資料' : '未指定門主灶';
        patternName = provided ? (isFireHeavenGate ? '火燒天門·破財損身' : isGateStoveClash ? '門沖火灶·口舌是非' : '門主灶常規配置') : '未提供空間位置';
        grade = isFireHeavenGate || isGateStoveClash ? '凶' : '平';
    }

    if (!provided) {
        remedies.push('尚未提供大門、主臥或灶台方位；補充實際空間方位後即可進行《陽宅三要》門主灶吉凶診斷。');
    } else if (remedies.length === 0) {
        remedies.push(
            gateDir && masterDir
                ? '門主灶符合《陽宅三要》吉格準則，保持日常環境整潔通風、動線明亮開朗即為最佳風水維護。'
                : '目前僅提供部分門主灶方位且未見明顯禁忌；建議補齊大門、主臥與灶台三者方位以完成完整三要檢核。'
        );
    }

    return {
        provided,
        gateDir,
        masterDir,
        stoveDir,
        groupConsistency,
        patternName,
        grade,
        warnings,
        remedies,
        classicQuote: '《陽宅三要》：「陽宅三要門房灶，門乃由之路，主乃居之所，灶乃食之方。門生主，主生灶，灶生門，三者互生互旺，富貴綿長。」'
    };
}

// 綜合陽宅風水分析
function calculateFengShui(input = {}) {
    let facing = input.facing || '南';
    const currentTaipeiYear = getTaipeiCurrentYear();
    const moveInYear = Number(input.moveInYear) || currentTaipeiYear;
    const residentYear = Number(input.residentYear) || 1990;
    const sex = input.sex || '男';
    const year = Number(input.year) || currentTaipeiYear;

    if (input.northReference !== undefined && !['magnetic', 'true'].includes(input.northReference)) {
        const e = new Error('northReference 必須為 magnetic 或 true'); e.code = 'INVALID_NORTH_REFERENCE'; e.field = 'northReference'; throw e;
    }
    if (input.headingSource !== undefined && !['sensor', 'manual'].includes(input.headingSource)) {
        const e = new Error('headingSource 必須為 sensor 或 manual'); e.code = 'INVALID_HEADING_SOURCE'; e.field = 'headingSource'; throw e;
    }
    if (input.declination !== undefined && input.declination !== '' && !Number.isFinite(Number(input.declination))) {
        const e = new Error('declination 必須為有限數字'); e.code = 'INVALID_DECLINATION'; e.field = 'declination'; throw e;
    }

    let orientation = null;
    let chartQualification = null;

    if (input.heading !== undefined && input.heading !== null && input.heading !== '') {
        const northReference = input.northReference || 'magnetic';
        const headingSource = input.headingSource || 'manual';
        const declination = input.declination === undefined || input.declination === '' ? 0 : Number(input.declination);
        if (!['magnetic', 'true'].includes(northReference)) { const e = new Error('northReference 必須為 magnetic 或 true'); e.code = 'INVALID_NORTH_REFERENCE'; e.field = 'northReference'; throw e; }
        if (!['sensor', 'manual'].includes(headingSource)) { const e = new Error('headingSource 必須為 sensor 或 manual'); e.code = 'INVALID_HEADING_SOURCE'; e.field = 'headingSource'; throw e; }
        if (!Number.isFinite(declination)) { const e = new Error('declination 必須為有限數字'); e.code = 'INVALID_DECLINATION'; e.field = 'declination'; throw e; }
        const rawHeading = normalizeHeading(input.heading);
        const normHeading = normalizeHeading(northReference === 'true' ? rawHeading - declination : rawHeading);
        orientation = calculateMountainFromHeading(normHeading);
        orientation.rawHeading = rawHeading;
        orientation.northReference = northReference;
        orientation.declination = declination;
        orientation.headingSource = headingSource;

        chartQualification = determineChartType(normHeading, orientation);

        // 檢查 heading 與 facing 衝突
        if (input.facing) {
            const matchesFacing = input.facing === orientation.facingMountain ||
                                  input.facing === orientation.facingDir ||
                                  input.facing === orientation.mountKey ||
                                  orientation.mountKey.includes(input.facing);
            if (!matchesFacing) {
                const err = new Error(`提供的手機度數 (${input.heading}° -> ${orientation.mountKey}) 與朝向參數 (${input.facing}) 互相矛盾`);
                err.code = 'FACING_HEADING_CONFLICT';
                err.field = 'heading';
                throw err;
            }
        }
        facing = orientation.mountKey;
    }

    const xk = calculateXuanKong24(facing, moveInYear, year);
    const houseName = xk.house.split(' ')[0];
    const eightMansions = EIGHT_MANSIONS[houseName] || EIGHT_MANSIONS['坎宅'];
    const residentGua = calculateMingGua(residentYear, sex);

    let layoutEvaluation = null;
    let gateDir = input.gateDir || '';
    let masterDir = input.masterDir || '';
    let stoveDir = input.stoveDir || '';

    // 若從 9 宮 layoutObjects 輸入，精準推斷門主灶方位（嚴格區分 door.main/door.secondary 與 appliance.stove/space.kitchen）
    if (input.layoutObjects && typeof input.layoutObjects === 'object') {
        const entries = Object.entries(input.layoutObjects).filter(([, objs]) => Array.isArray(objs));
        if (!gateDir) {
            const exact = entries.find(([, objs]) => objs.includes('door.main'));
            const fallback = exact || entries.find(([, objs]) => objs.some(o => o !== 'door.secondary' && (o === 'entry' || o.includes('大門'))));
            if (fallback) gateDir = fallback[0];
        }
        if (!masterDir) {
            const exact = entries.find(([, objs]) => objs.includes('space.master_bedroom'));
            const fallback = exact || entries.find(([, objs]) => objs.some(o => o === 'furniture.bed' || o.includes('主臥')));
            if (fallback) masterDir = fallback[0];
        }
        if (!stoveDir) {
            const exact = entries.find(([, objs]) => objs.includes('appliance.stove'));
            const fallback = exact || entries.find(([, objs]) => objs.some(o => o !== 'space.kitchen' && (o.includes('stove') || o.includes('灶'))));
            if (fallback) stoveDir = fallback[0];
        }
    }

    const menZhuZao = evaluateMenZhuZao({
        gateDir,
        masterDir,
        stoveDir,
        facing,
        residentGua: residentGua.name
    });

    if (input.layoutObjects) {
        layoutEvaluation = evaluateZhongzhouLayout({
            chart: xk,
            layoutObjects: input.layoutObjects,
            entryPath: input.entryPath,
            pathQuality: input.pathQuality,
            period: xk.period,
            mountKey: xk.mountKey,
            heading: input.heading,
            orientation
        });
        if (layoutEvaluation && input.entryPath?.length) {
            const doorPalace = Object.entries(input.layoutObjects || {}).find(([, items]) => items.includes('door.main'))?.[0];
            if (doorPalace && input.entryPath[0] !== doorPalace) {
                const e = new Error('entryPath 第一宮位必須與大門宮位一致'); e.code = 'ENTRY_PATH_DOOR_MISMATCH'; e.field = 'entryPath'; throw e;
            }
        }
    }

    const palaceDetails = PALACES_9.map((palace) => {
        if (palace === '中') {
            return {
                direction: '中宮',
                type: '太極立極',
                periodStar: xk.charts.period['中'],
                mountainStar: xk.charts.mountain['中'],
                facingStar: xk.charts.facing['中'],
                annualStar: xk.charts.annual['中'],
                mansions: '立極核心',
                nature: '樞紐',
                layoutObjects: input.layoutObjects?.[palace] || []
            };
        }

        const mStar = xk.charts.mountain[palace];
        const fStar = xk.charts.facing[palace];
        const aStar = xk.charts.annual[palace];
        const pStar = xk.charts.period[palace];
        const mansion = eightMansions[palace] || '平';

        const isGoodMansion = ['生氣', '天醫', '延年', '伏位'].includes(mansion);
        const isGoodFacing = [8, 9, 1].includes(fStar);

        const PERIOD_STAR_LABELS = { 1: '一白', 2: '二黑', 3: '三碧', 4: '四綠', 5: '五黃', 6: '六白', 7: '七赤', 8: '八白', 9: '九紫' };
        let advice = '平穩氣場，宜保持通風明亮';
        if (aStar === 5) advice = '【五黃大煞】宜靜不宜動，避免動土，可掛六帝錢或金屬風鈴化解';
        else if (aStar === 2) advice = '【二黑病符】注意腸胃健康，忌見紅黃，宜用銅葫蘆化解';
        else if (fStar === xk.period) advice = `【${PERIOD_STAR_LABELS[xk.period] || xk.period}當令旺氣】當運財星，最宜作客廳、大門、主臥或開窗納氣`;
        else if (mansion === '生氣') advice = '【生氣大吉】八宅第一吉位，生氣勃發，利事業升遷與學業';
        else if (mansion === '絕命') advice = '【絕命凶位】八宅破財耗損位，忌作大門或臥房，宜作衛浴或儲藏室壓煞';

        return {
            direction: palace,
            periodStar: pStar,
            mountainStar: mStar,
            facingStar: fStar,
            annualStar: aStar,
            mansions: mansion,
            nature: (isGoodMansion || isGoodFacing) ? '吉' : '凶',
            advice,
            layoutObjects: input.layoutObjects?.[palace] || []
        };
    });

    const result = {
        period: xk.period,
        pattern: xk.pattern,
        patternDesc: xk.patternDesc,
        profile: {
            facing: xk.mountKey,
            house: xk.house,
            period: `${xk.period}運 (${getPeriodRange(moveInYear)})`,
            pattern: xk.pattern,
            patternDesc: xk.patternDesc,
            residentYear,
            residentGua: `${residentGua.name}卦 (${residentGua.type})`,
            annualYear: `${year}年`
        },
        flyingStars: {
            base: xk.charts.period,
            mountain: xk.charts.mountain,
            facing: xk.charts.facing,
            annual: xk.charts.annual
        },
        eightMansions: {
            house: houseName,
            directions: eightMansions
        },
        resident: {
            mingGua: residentGua
        },
        menZhuZao,
        palaceDetails,
        summary: `【${xk.mountKey} · ${xk.house}】處於三元玄空${xk.period}運。格局為【${xk.pattern}】（${xk.patternDesc}）。宅主命卦為【${residentGua.name}卦】（${residentGua.type}）。`
    };

    if (orientation) {
        result.orientation = orientation;
    }
    if (chartQualification) {
        result.chartQualification = chartQualification;
    }
    if (layoutEvaluation) {
        result.layoutEvaluation = layoutEvaluation;
        result.missingData = layoutEvaluation.missingData;
    }

    return result;
}

// 形勢巒頭與空間六事煞氣完整資料庫 (24種外局形煞與內局空間格局)
const SHA_DATABASE = {
    // 外局形煞 (External Landform & Sha Qi)
    '天斬煞': { category: '外局形煞', desc: '兩座高樓之間狹窄空隙如刀劈下，風切氣流劇烈衝擊', effect: '易引發血光之災、手術意外或財運突發大破耗', remedy: '受煞方位懸掛開光山海鎮、太極八卦凸鏡，陽台種植厚葉常綠灌木阻隔風刀。' },
    '路沖煞': { category: '外局形煞', desc: '道路、走廊或巷弄筆直正對大門、客廳陽台或臥房窗戶', effect: '車流人流動能直沖家宅，主家宅不寧、多口舌官非、破財與健康受損', remedy: '大門內設玄關屏風轉折氣流，窗臺安放泰山石敢當、開光山海鎮或闊葉盆栽化煞生權。' },
    '槍煞': { category: '外局形煞', desc: '筆直走廊或大路正對房門，如長槍直刺', effect: '主血光意外、事業突遭阻礙與胸口心肺不適', remedy: '門前掛過膝珠簾、安放金屬五帝錢或設置隔屏緩衝。' },
    '壁刀煞': { category: '外局形煞', desc: '對面或鄰近建築物的外牆邊角如刀刃切向自家房舍', effect: '氣流順牆切入，主家人易生意外挫傷、人際是非及呼吸道疾患', remedy: '切入方位安裝八卦凸鏡反射煞氣，或懸掛山海鎮、常關百葉窗簾阻隔。' },
    '反弓煞': { category: '外局形煞', desc: '道路、高架橋或河流呈弧形反弓背對大門或窗戶', effect: '氣場離散不聚，形如鐮刀割腿，主財氣難聚、家道起伏、子孫叛逆', remedy: '受煞方安置泰山石敢當、五帝錢，沿邊種植圓弧狀綠籬以柔克剛。' },
    '反弓水': { category: '外局形煞', desc: '河道、水渠呈弧形反弓割宅', effect: '水隨弓走，主退財破敗、事業挫折與泌尿系統欠安', remedy: '設置凸面八卦鏡，面向水流方擺設聚寶盆或泰山石鎮住地氣。' },
    '鐮刀煞': { category: '外局形煞', desc: '高架橋或陸橋之弧形彎道橫切住宅中低樓層', effect: '車速風切動能割裂氣場，主事業波折、運程受阻與神經耗損', remedy: '窗臺懸掛山海鎮，加裝雙層隔音氣密窗，室內擺設黑曜石或白水晶七星陣。' },
    '穿心煞': { category: '外局形煞', desc: '大樓底部有捷運、地下道、車道穿過，或門前直對路燈柱/大樹幹', effect: '地氣懸空不穩，主宅基動盪、心臟疾病與投資失利', remedy: '室內安放白水晶柱或黃玉球引土氣鎮基，門口鋪設黃色地毯加五帝錢。' },
    '白虎煞': { category: '外局形煞', desc: '住宅右側（白虎方）動土施工，或右側建物明顯高於左側（青龍方）', effect: '白虎抬頭欺青龍，主易遭小人暗算、是非官司、女性健康欠安', remedy: '青龍方增置高大綠植、懸掛青龍圖騰增旺龍邊氣勢，白虎方安放銅麒麟制煞。' },
    '孤陽煞': { category: '外局形煞', desc: '緊鄰廟宇、教堂、加油站、變電所或大型發射台', effect: '陽火之氣過於燥烈，主脾氣暴躁、家庭口角不睦、難聚正財', remedy: '室內擺設陶土/陶瓷容器或太極八卦鎮洩去燥火，增添水景滋潤氣場。' },
    '獨陰煞': { category: '外局形煞', desc: '緊鄰醫院、殯儀館、公墓、公廁或老舊廢墟', effect: '陰煞穢氣凝聚，主精神萎靡、睡眠多夢、陰虛體弱', remedy: '室內增強暖色調柔和照明，門窗處懸掛天然開光銅葫蘆吸納穢氣。' },
    '探頭煞': { category: '外局形煞', desc: '屋前建築物後方露出更高建築的一角，形如小人探頭窺伺', effect: '主易遭偷盜竊賊、小人暗中中傷或名譽受損', remedy: '面對探頭方向懸掛凸面八卦鏡或銅製八卦桃木劍。' },
    '頂心煞': { category: '外局形煞', desc: '大門或窗前正對路燈桿、電線桿、廣告柱或大樹', effect: '視線與氣流受阻，主眼疾、頭痛、脾氣暴躁與事業卡關', remedy: '門口設屏風玄關，懸掛獅咬劍或山海鎮化解阻礙。' },
    '火形煞': { category: '外局形煞', desc: '屋外正對高壓電塔、尖銳屋頂、變壓器或三角尖狀建築', effect: '火形尖角衝射，主心血管疾病、火氣過盛與突發破財', remedy: '懸掛銅葫蘆或黑曜石神獸化火為土，調和五行。' },

    // 內局空間六事 (Internal Layout & Form)
    '穿堂煞': { category: '內局空間六事', desc: '大門一開正對客廳落地窗、陽台或後門，前後一眼望穿', effect: '氣流直進直出無法藏風聚氣，為第一大破財格局，主財來財去守不住', remedy: '在大門與落地窗之間設置不透光玄關櫃、屏風、厚重門簾或大葉闊葉盆栽阻隔。' },
    '門沖床': { category: '內局空間六事', desc: '臥房房門直沖床頭或床身', effect: '氣流擾動睡眠磁場，主失眠多夢、神經衰弱及對應沖射部位病痛', remedy: '移動床位避開直線衝射，房門加掛長過膝蓋之門簾並在門檻安放五帝錢。' },
    '樑壓床': { category: '內局空間六事', desc: '臥房床頭上方有橫樑橫跨壓過', effect: '氣流順橫樑下沈壓迫，主偏頭痛、焦慮緊張、胸悶與運勢受壓', remedy: '做平頂天花板包覆橫樑，或使用厚床頭櫃將床頭移出樑下，橫樑兩側懸掛天然葫蘆。' },
    '橫樑壓頂': { category: '內局空間六事', desc: '客廳沙發、書房書桌或辦公椅正上方有橫樑壓過', effect: '主思緒受阻、工作壓力沉重、升遷受制與頸椎不適', remedy: '調整沙發或書桌位置避開樑下，或樑下兩端懸掛開光銅葫蘆或五帝錢化解。' },
    '樑壓灶': { category: '內局空間六事', desc: '廚房瓦斯爐上方有橫樑壓過', effect: '灶君受壓，主女主人婦科腸胃健康欠佳、家庭財庫受損', remedy: '以廚櫃包覆橫樑，或橫樑下方懸掛銅葫蘆、五帝錢化解重壓。' },
    '門沖灶': { category: '內局空間六事', desc: '廚房門或大門正對瓦斯爐灶', effect: '門風吹動爐火，主火氣直沖、家庭爭吵、女主人健康受損與開銷無度', remedy: '廚房門加裝不透光長門簾，或調整瓦斯爐位置使其不與門直沖。' },
    '水火相沖': { category: '內局空間六事', desc: '廚房瓦斯爐與水槽緊鄰（小於45公分）或正對冰箱', effect: '水火不容，氣場激盪，主家庭成員口舌紛爭不斷、腸胃消化不良', remedy: '瓦斯爐與水槽間放置綠色木質隔板或隔水砧板（水生木、木生火通關）。' },
    '廁居中宮': { category: '內局空間六事', desc: '衛生間浴廁位於整個房屋九宮的正中心位置', effect: '中央為全宅心臟腹地，穢氣濕氣散發全宅，主心臟腸胃疾、全家運勢低迷', remedy: '保持浴廁常開抽風機、門常閉，內放黃金葛加植物生長燈，擺放天然粗鹽碗或白水晶球淨化。' },
    '開門見灶': { category: '內局空間六事', desc: '一進大門視線直接看見廚房瓦斯爐', effect: '開門見灶、錢財多耗，主收入難聚、意外開銷大', remedy: '玄關處設屏風阻擋視線，或廚房加裝不透光拉門常關。' },
    '開門見廁': { category: '內局空間六事', desc: '一進大門正對衛生間洗手間門', effect: '進門穢氣迎客，主貴人退避、財運受阻、人際運勢低迷', remedy: '廁所門常關閉並掛上長門簾，玄關處設立隔斷屏風，擺放綠色開運植栽。' }
};

// 煞氣診斷核心（未收錄煞氣明確回報 found: false，不強行偽造天斬煞）
function diagnoseShaqi(shaType = '天斬煞') {
    const raw = (shaType === undefined || shaType === null || String(shaType).trim() === '')
        ? '天斬煞'
        : String(shaType).trim();
    const foundKey = Object.keys(SHA_DATABASE).find(k => raw.includes(k) || k.includes(raw));
    if (!foundKey) {
        return {
            found: false,
            shaType: raw,
            category: '未收錄煞氣',
            description: `煞氣庫中尚未收錄「${raw}」之對應條目。`,
            influence: '建議提供具體外局環境或室內格局特徵（如路沖煞、天斬煞、穿堂煞、樑壓床等），以獲得準確診斷。',
            remedy: '可查詢 getAllShaQiLibrary() 確認支援之 24 種形煞與內局六事名稱。',
            summary: `【未收錄煞氣 · ${raw}】煞氣庫未找到對應項目，請改用標準煞氣名稱或補充實景描述。`,
            supportedTypes: Object.keys(SHA_DATABASE)
        };
    }
    const info = SHA_DATABASE[foundKey];

    return {
        found: true,
        shaType: foundKey,
        category: info.category,
        description: info.desc,
        influence: info.effect,
        remedy: info.remedy,
        summary: `【${info.category} · ${foundKey}】${info.desc}。影響：${info.effect}。化解之策：${info.remedy}`
    };
}

// 巒頭形勢多重診斷
function diagnoseLuantou(shaList = []) {
    const list = Array.isArray(shaList) ? shaList : [shaList];
    const results = list.map(item => diagnoseShaqi(item));
    return {
        totalIssues: results.length,
        items: results,
        summary: results.map(r => r.summary).join('\n\n')
    };
}

function getAllShaQiLibrary() {
    return Object.entries(SHA_DATABASE).map(([name, val]) => ({
        name,
        category: val.category,
        desc: val.desc,
        effect: val.effect,
        remedy: val.remedy
    }));
}

// 協紀辨方黃道吉時與五鼠遁推算
function getAuspiciousHours(dayGan, dayZhi) {
    const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
    const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    const HOURS_RANGE = [
        '23:00-01:00', '01:00-03:00', '03:00-05:00', '05:00-07:00',
        '07:00-09:00', '09:00-11:00', '11:00-13:00', '13:00-15:00',
        '15:00-17:00', '17:00-19:00', '19:00-21:00', '21:00-23:00'
    ];

    // 黃道十二神：0青龍(吉), 1明堂(吉), 2天刑(凶), 3朱雀(凶), 4金匱(吉), 5寶光(吉), 6白虎(凶), 7玉堂(吉), 8天牢(凶), 9玄武(凶), 10司命(吉), 11勾陳(凶)
    const SPIRIT_NAMES = ['青龍', '明堂', '天刑', '朱雀', '金匱', '寶光', '白虎', '玉堂', '天牢', '玄武', '司命', '勾陳'];
    const LUCKY_OFFSETS = [
        { offset: 0, spirit: '青龍' },
        { offset: 1, spirit: '明堂' },
        { offset: 4, spirit: '金匱' },
        { offset: 5, spirit: '寶光' },
        { offset: 7, spirit: '玉堂' },
        { offset: 10, spirit: '司命' }
    ];

    // 子午日申起青龍，卯酉日在寅，寅申日居子，巳亥日居午，辰戌日居辰，丑未日居戌
    const QINGLONG_START = {
        子: 8, 午: 8,
        卯: 2, 酉: 2,
        寅: 0, 申: 0,
        巳: 6, 亥: 6,
        辰: 4, 戌: 4,
        丑: 10, 未: 10
    };

    const startZhiIdx = QINGLONG_START[dayZhi] !== undefined ? QINGLONG_START[dayZhi] : 8;

    // 五鼠遁起時干 (甲己起甲子0, 乙庚起丙子2, 丙辛起戊子4, 丁壬起庚子6, 戊癸起壬子8)
    const WUSHUDUN_MAP = { 甲: 0, 己: 0, 乙: 2, 庚: 2, 丙: 4, 辛: 4, 丁: 6, 壬: 6, 戊: 8, 癸: 8 };
    const baseGanIdx = WUSHUDUN_MAP[dayGan] !== undefined ? WUSHUDUN_MAP[dayGan] : 0;

    const luckyHours = LUCKY_OFFSETS.map(({ offset, spirit }) => {
        const zhiIdx = (startZhiIdx + offset) % 12;
        const ganIdx = (baseGanIdx + zhiIdx) % 10;
        const stem = STEMS[ganIdx];
        const branch = BRANCHES[zhiIdx];
        const range = HOURS_RANGE[zhiIdx];
        return `${stem}${branch}時 (${range} ${spirit})`;
    });

    // 取前 3 個最利時辰
    return luckyHours.slice(0, 3).join('、');
}

// 動態協紀辨方擇日
function chooseZeri(matter = '入宅/喬遷', year = 2026, month = 5) {
    const y = Number(year);
    const m = Number(month);
    if (!Number.isInteger(y) || y < 1900 || y > 2100) {
        const err = new Error(`擇日年份須為 1900 到 2100 的整數，收到：${year}`);
        err.statusCode = 400;
        throw err;
    }
    if (!Number.isInteger(m) || m < 1 || m > 12) {
        const err = new Error(`擇日月份須為 1 到 12 的整數，收到：${month}`);
        err.statusCode = 400;
        throw err;
    }

    const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    const yearZhiIdx = ((Math.trunc(y) - 4) % 12 + 12) % 12;
    const yearZhi = branches[yearZhiIdx];

    const suiPoZhi = branches[(yearZhiIdx + 6) % 12];
    const suiPoDir = { 子: '正北 (子位)', 丑: '東北 (丑位)', 寅: '東北 (寅位)', 卯: '正東 (卯位)', 辰: '東南 (辰位)', 巳: '東南 (巳位)', 午: '正南 (午位)', 未: '西南 (未位)', 申: '西南 (申位)', 酉: '正西 (酉位)', 戌: '西北 (戌位)', 亥: '西北 (亥位)' }[suiPoZhi];

    const sanShaBranchesMap = {
        申: ['巳', '午', '未'], 子: ['巳', '午', '未'], 辰: ['巳', '午', '未'],
        寅: ['亥', '子', '丑'], 午: ['亥', '子', '丑'], 戌: ['亥', '子', '丑'],
        巳: ['寅', '卯', '辰'], 酉: ['寅', '卯', '辰'], 丑: ['寅', '卯', '辰'],
        亥: ['申', '酉', '戌'], 卯: ['申', '酉', '戌'], 未: ['申', '酉', '戌']
    };
    const sanShaZhis = sanShaBranchesMap[yearZhi] || [];
    const sanShaDirMap = { 申: '南方 (巳午未)', 子: '南方 (巳午未)', 辰: '南方 (巳午未)', 寅: '北方 (亥子丑)', 午: '北方 (亥子丑)', 戌: '北方 (亥子丑)', 巳: '東方 (寅卯辰)', 酉: '東方 (寅卯辰)', 丑: '東方 (寅卯辰)', 亥: '西方 (申酉戌)', 卯: '西方 (申酉戌)', 未: '西方 (申酉戌)' };
    const sanShaDir = sanShaDirMap[yearZhi] || '北方 (亥子丑)';

    // 依 matter 事項過濾吉神與建除神
    let suitableJianXing = ['開', '成', '定', '滿'];
    if (matter.includes('開業') || matter.includes('開市') || matter === 'open') {
        suitableJianXing = ['開', '成', '滿', '執'];
    } else if (matter.includes('修造') || matter.includes('動土') || matter === 'renovate') {
        suitableJianXing = ['除', '定', '成', '滿'];
    } else if (matter.includes('嫁娶') || matter.includes('結婚') || matter === 'marry') {
        suitableJianXing = ['成', '定', '開', '執'];
    }

    const auspiciousDates = [];
    const daysInMonth = new Date(y, m, 0).getDate();

    for (let d = 1; d <= daysInMonth; d++) {
        try {
            const solar = Solar.fromYmd(y, m, d);
            const lunar = solar.getLunar();
            const rawJianXing = lunar.getZhiXing();
            const jianXing = ({ '开': '開', '满': '滿', '执': '執', '闭': '閉' })[rawJianXing] || rawJianXing;
            const ganzhi = lunar.getDayInGanZhi();
            const dayGan = ganzhi[0];
            const dayZhi = ganzhi[1];

            // 嚴格排除歲破日與流年三煞日
            if (dayZhi === suiPoZhi) continue;
            if (sanShaZhis.includes(dayZhi)) continue;

            if (suitableJianXing.includes(jianXing)) {
                const bestHours = getAuspiciousHours(dayGan, dayZhi);
                const gods = lunar.getDayJiShen().slice(0, 3).join('、') || '天德、天恩、三合';

                auspiciousDates.push({
                    day: `${y}年${String(m).padStart(2, '0')}月${String(d).padStart(2, '0')}日`,
                    stemBranch: `${ganzhi}日`,
                    jianXing: `${jianXing}日 (大吉)`,
                    gods,
                    bestHours
                });
            }
        } catch {}
    }

    const selectedDates = auspiciousDates.slice(0, 3);

    let qimenGoldenSlots = [];
    try {
        const { searchAuspiciousTimes } = require('./advanced-wisdom');
        const qmZeri = searchAuspiciousTimes({
            purpose: typeof matter === 'string' ? matter : '入宅',
            year: y,
            month: m,
            days: 5
        });
        qimenGoldenSlots = qmZeri.topSlots || [];
    } catch {
        qimenGoldenSlots = [];
    }

    return {
        mode: 'zeri',
        matter,
        year: y,
        month: m,
        suiPoWarning: `歲破方位：【${suiPoDir}】，重大事項避免朝此方位大動干戈。`,
        sanShaWarning: `流年三煞方位：【${sanShaDir}】，修造動土切忌在此方起工。`,
        auspiciousDates: selectedDates,
        qimenGoldenSlots,
        summary: `【${matter} · ${y}年${m}月協紀辨方擇日】依建除十二神與神煞精選吉期，避開歲破【${suiPoDir}】與三煞【${sanShaDir}】。宜從宅主命卦生氣方入門最吉。`
    };
}

module.exports = {
    DIRECTIONS_8,
    PALACES_9,
    TWENTY_FOUR_MOUNTAINS,
    HOUSE_BY_FACING,
    EIGHT_MANSIONS,
    calculateMingGua,
    getAnnualCenterStar,
    getPeriod,
    getPeriodRange,
    flyLuoshu,
    calculateXuanKong24,
    calculateFengShui,
    evaluateMenZhuZao,
    diagnoseShaqi,
    diagnoseLuantou,
    getAllShaQiLibrary,
    SHA_DATABASE,
    chooseZeri,
    normalizeHeading,
    circularDistance,
    calculateMountainFromHeading,
    determineChartType,
    validateLayoutInput,
    evaluateZhongzhouLayout,
    getLayoutCatalog,
    getZhongzhouRules,
    getClassicalQuotes,
    MOUNTAIN_CENTERS,
    TRIGRAM_BOUNDARIES,
    MOUNTAIN_BOUNDARIES
};
