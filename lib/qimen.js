/**
 * 奇門遁甲核心計算庫
 * 實現完整的奇門遁甲排盤系統
 */

const {Lunar, Solar, JieQi} = require('lunar-javascript');
const jiuXingModule = require('./jiuxing');
const baMenModule = require('./bamen');
const baShenModule = require('./bashen');
const diPanModule = require('./dipan');
const constants = require('./constants');
const { analyzeQimenGeju, locateYongshen } = require('./qimen-geju');
const i18n = constants.i18n;

const SUPPORTED_METHODS = ['時家', '日家', '月家', '年家'];
const SUPPORTED_TIME_PRECISION_MODES = ['traditional', 'advanced'];

class QimenValidationError extends Error {
    constructor(message, { code, field }) {
        super(message);
        this.name = 'QimenValidationError';
        this.statusCode = 400;
        this.code = code;
        this.field = field;
    }
}

function getQimenErrorStatus(error) {
    return error instanceof QimenValidationError ? 400 : 500;
}

function validateCalculationInput(date, options) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
        throw new QimenValidationError('無效的日期時間', {
            code: 'INVALID_DATE',
            field: 'date'
        });
    }

    if (!SUPPORTED_METHODS.includes(options.method)) {
        throw new QimenValidationError(`不支援的排盤方法: ${options.method}`, {
            code: 'INVALID_METHOD',
            field: 'method'
        });
    }

    if (!SUPPORTED_TIME_PRECISION_MODES.includes(options.timePrecisionMode)) {
        throw new QimenValidationError(`不支援的時間精度模式: ${options.timePrecisionMode}`, {
            code: 'INVALID_TIME_PRECISION_MODE',
            field: 'timePrecisionMode'
        });
    }
}

/**
 * 天幹地支對應
 */
const TIAN_GAN = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const DI_ZHI = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];

/**
 * 三奇六儀
 */
const SAN_QI = ["乙", "丙", "丁"];
const LIU_YI = ["戊", "己", "庚", "辛", "壬", "癸"];

/**
 * 節氣簡繁與拼音鍵名標準化（對齊 lunar-javascript 輸出）
 */
const JIE_QI_ALIAS_MAP = {
    '惊蛰': '驚蟄',
    '小满': '小滿',
    '芒种': '芒種',
    '处暑': '處暑',
    '穀雨': '谷雨',
    'DONG_ZHI': '冬至',
    'XIAO_HAN': '小寒',
    'DA_HAN': '大寒',
    'LI_CHUN': '立春',
    'YU_SHUI': '雨水',
    'JING_ZHE': '驚蟄',
    'DA_XUE': '大雪'
};

function normalizeJieQiName(name) {
    if (!name) return '';
    const trimmed = String(name).trim();
    return JIE_QI_ALIAS_MAP[trimmed] || trimmed;
}

/**
 * 九星本宮對照（供計算天盤干：九星攜帶其本宮地盤干旋轉）
 */
const STAR_HOME_PALACE = {
    '天蓬': '1',
    '天芮': '2',
    '天沖': '3',
    '天輔': '4',
    '天禽': '5',
    '天心': '6',
    '天柱': '7',
    '天任': '8',
    '天英': '9'
};

function computeTianPan(diPan, jiuXing) {
    const tianPan = {};
    for (let i = 1; i <= 9; i++) {
        const key = String(i);
        const star = jiuXing && jiuXing[key];
        const homePalace = STAR_HOME_PALACE[star] || key;
        tianPan[key] = (diPan && diPan[homePalace]) || (diPan && diPan[key]) || '';
    }
    return tianPan;
}

/**
 * 九宮位置信息 (根據語言動態產生)
 */
function getJiuGong(langCode = null) {
    const diPan = constants.getDiPan(langCode);
    return {
        '1': { name: diPan['1'].name, direction: diPan['1'].direction, element: 'shui', color: '#03A9F4', yinyang: '陰' },
        '2': { name: diPan['2'].name, direction: diPan['2'].direction, element: 'tu', color: '#795548', yinyang: '陰' },
        '3': { name: diPan['3'].name, direction: diPan['3'].direction, element: 'mu', color: '#4CAF50', yinyang: '陽' },
        '4': { name: diPan['4'].name, direction: diPan['4'].direction, element: 'mu', color: '#4CAF50', yinyang: '陽' },
        '5': { name: diPan['5'].name, direction: diPan['5'].direction, element: 'tu', color: '#795548', yinyang: '陰陽' },
        '6': { name: diPan['6'].name, direction: diPan['6'].direction, element: 'jin', color: '#FF9800', yinyang: '陽' },
        '7': { name: diPan['7'].name, direction: diPan['7'].direction, element: 'jin', color: '#FF9800', yinyang: '陰' },
        '8': { name: diPan['8'].name, direction: diPan['8'].direction, element: 'tu', color: '#795548', yinyang: '陽' },
        '9': { name: diPan['9'].name, direction: diPan['9'].direction, element: 'huo', color: '#F44336', yinyang: '陽' }
    };
}

// 為了向後兼容，保留原始的 JIU_GONG 物件
const JIU_GONG = getJiuGong();

/**
 * 九星信息 (根據語言動態產生)
 */
function getJiuXing(langCode = null) {
    const jiuxing = constants.getXing(langCode);
    const jiuxingAlias = constants.getXingAlias(langCode);
    
    return {
        [jiuxing['1']]: { alias: jiuxingAlias[jiuxing['1']], element: 'shui', color: '#03A9F4', feature: '主智慧、口才、機變' },
        [jiuxing['2']]: { alias: jiuxingAlias[jiuxing['2']], element: 'tu', color: '#795548', feature: '主穩重、忠厚、堅韌' },
        [jiuxing['3']]: { alias: jiuxingAlias[jiuxing['3']], element: 'mu', color: '#4CAF50', feature: '主衝擊、變化、快速' },
        [jiuxing['4']]: { alias: jiuxingAlias[jiuxing['4']], element: 'mu', color: '#4CAF50', feature: '主扶助、支持、輔佐' },
        [jiuxing['5']]: { alias: jiuxingAlias[jiuxing['5']], element: 'tu', color: '#795548', feature: '為中宮之神，主樞紐、核心' },
        [jiuxing['6']]: { alias: jiuxingAlias[jiuxing['6']], element: 'jin', color: '#FF9800', feature: '主決斷、判斷、果決' },
        [jiuxing['7']]: { alias: jiuxingAlias[jiuxing['7']], element: 'jin', color: '#FF9800', feature: '主堅固、支撐、頂天立地' },
        [jiuxing['8']]: { alias: jiuxingAlias[jiuxing['8']], element: 'tu', color: '#795548', feature: '主責任、重擔、實際' },
        [jiuxing['9']]: { alias: jiuxingAlias[jiuxing['9']], element: 'huo', color: '#F44336', feature: '主文采、明亮、智慧' }
    };
}

// 為了向後兼容，保留原始的 JIU_XING 物件
const JIU_XING = getJiuXing();

/**
 * 八門信息
 */
const BA_MEN = {
    '休門': { feature: '為吉門，主休養、安寧、平和。適合休息與調養。', type: 'ji', element: 'shui', color: '#03A9F4' },
    '生門': { feature: '為吉門，主生發、成長、喜慶。適合開始新事物。', type: 'ji', element: 'mu', color: '#4CAF50' },
    '傷門': { feature: '為兇門，主傷害、損失、疾病。需避免沖突與傷害。', type: 'xiong', element: 'mu', color: '#4CAF50' },
    '杜門': { feature: '為兇門，主阻塞、停滯、困難。事情易受阻礙。', type: 'xiong', element: 'tu', color: '#795548' },
    '景門': { feature: '為吉門，主光明、展示、明亮。適合公開場合與展示。', type: 'ji', element: 'huo', color: '#F44336' },
    '死門': { feature: '為兇門，主衰敗、結束、死亡。不宜開始重要事情。', type: 'xiong', element: 'tu', color: '#795548' },
    '驚門': { feature: '為兇門，主驚嚇、變故、突發狀況。需註意意外變化。', type: 'xiong', element: 'jin', color: '#FF9800' },
    '開門': { feature: '為吉門，主通達、順暢、開始。萬事順利，有好的開端。', type: 'ji', element: 'jin', color: '#FF9800' }
};

/**
 * 八神信息
 */
const BA_SHEN = {
    '值符': { feature: '為貴神，主吉慶、貴人、福星。', type: 'ji' },
    '騰蛇': { feature: '為兇神，主口舌是非、波動起伏。', type: 'xiong' },
    '太陰': { feature: '為吉神，主柔和、隱藏、內斂。', type: 'ji' },
    '六合': { feature: '為吉神，主和諧、團結、合作。', type: 'ji' },
    '白虎': { feature: '為兇神，主兇猛、傷害、災禍。', type: 'xiong' },
    '玄武': { feature: '為兇神，主隱秘、盜竊、欺詐。', type: 'xiong' },
    '九地': { feature: '為吉神，主地利、豐收、穩固。', type: 'ji' },
    '九天': { feature: '為吉神，主高升、貴人、成功。', type: 'ji' }
};

/**
 * 節氣與局數的映射關系
 */
const JIE_QI_JU_SUAN = [
    { jieqi: '冬至', type: 'yang', numbers: '174' },
    { jieqi: '驚蟄', type: 'yang', numbers: '174' },
    { jieqi: '小寒', type: 'yang', numbers: '285' },
    { jieqi: '大寒', type: 'yang', numbers: '396' },
    { jieqi: '春分', type: 'yang', numbers: '396' },
    { jieqi: '雨水', type: 'yang', numbers: '963' },
    { jieqi: '清明', type: 'yang', numbers: '417' },
    { jieqi: '立夏', type: 'yang', numbers: '417' },
    { jieqi: '立春', type: 'yang', numbers: '852' },
    { jieqi: '谷雨', type: 'yang', numbers: '528' },
    { jieqi: '小滿', type: 'yang', numbers: '528' },
    { jieqi: '芒種', type: 'yang', numbers: '639' },
    { jieqi: '夏至', type: 'yin', numbers: '936' },
    { jieqi: '白露', type: 'yin', numbers: '936' },
    { jieqi: '小暑', type: 'yin', numbers: '825' },
    { jieqi: '大暑', type: 'yin', numbers: '714' },
    { jieqi: '秋分', type: 'yin', numbers: '714' },
    { jieqi: '立秋', type: 'yin', numbers: '258' },
    { jieqi: '寒露', type: 'yin', numbers: '693' },
    { jieqi: '立冬', type: 'yin', numbers: '693' },
    { jieqi: '處暑', type: 'yin', numbers: '147' },
    { jieqi: '霜降', type: 'yin', numbers: '582' },
    { jieqi: '小雪', type: 'yin', numbers: '582' },
    { jieqi: '大雪', type: 'yin', numbers: '471' }
];

/**
 * 計算陰陽遁局數
 * @param {Date} date 日期時間
 * @param {String} method 排盤方法：'時家', '日家', '月家', '年家'
 * @returns {Object} 局數信息
 */
function calculateJuShu(date, method = '時家') {
    // 使用lunar-javascript獲取當前節氣信息
    const lunar = Lunar.fromDate(date);
    const solar = Solar.fromDate(date);
    
    // 根據排盤方法選擇不同的時間單位並標準化節氣名稱（修正簡繁不匹配與月家閏月崩潰）
    let jieQiName;
    if (method === '時家' || method === '日家') {
        jieQiName = normalizeJieQiName(lunar.getPrevJieQi(true).getName());
    } else if (method === '月家') {
        const prevJie = typeof lunar.getPrevJie === 'function' ? lunar.getPrevJie(true) : lunar.getPrevJieQi(true);
        jieQiName = normalizeJieQiName(prevJie ? prevJie.getName() : '');
    } else if (method === '年家') {
        jieQiName = '立春';
    }
    
    // 確定上中下元：時家/日家依「日干支符頭」（往回推至最近甲/己日之地支），月家依月干支符頭，年家依立春年干支符頭
    let ganZhi = '';
    if (method === '時家' || method === '日家') {
        ganZhi = lunar.getDayInGanZhi();
    } else if (method === '月家') {
        ganZhi = typeof lunar.getMonthInGanZhiExact === 'function' ? lunar.getMonthInGanZhiExact() : lunar.getMonthInGanZhi();
    } else if (method === '年家') {
        ganZhi = typeof lunar.getYearInGanZhiExact === 'function' ? lunar.getYearInGanZhiExact() : lunar.getYearInGanZhi();
    }
    
    const ganChar = ganZhi.charAt(0);
    const zhiChar = ganZhi.charAt(1) === '醜' ? '丑' : ganZhi.charAt(1);
    const ganIdx = TIAN_GAN.indexOf(ganChar);
    const zhiIdx = DI_ZHI.indexOf(zhiChar);
    const fuTouZhi = (ganIdx >= 0 && zhiIdx >= 0)
        ? DI_ZHI[((zhiIdx - (ganIdx % 5)) % 12 + 12) % 12]
        : zhiChar;
    
    // 根據符頭地支確定上中下元
    let yuan;
    // 子、午、卯、酉為上元
    if (['子', '午', '卯', '酉'].includes(fuTouZhi)) {
        yuan = 0; // 上元
    } 
    // 寅、申、巳、亥為中元
    else if (['寅', '申', '巳', '亥'].includes(fuTouZhi)) {
        yuan = 1; // 中元
    } 
    // 辰、戌、丑、未為下元
    else {
        yuan = 2; // 下元
    }
    
    // 查找當前節氣對應的陰陽遁與局數
    let yinYangType = 'yang';
    let juNumber = '1';
    
    // 在映射中查找當前節氣
    for (const item of JIE_QI_JU_SUAN) {
        if (item.jieqi === jieQiName) {
            yinYangType = item.type;
            juNumber = item.numbers.charAt(yuan);
            break;
        }
    }
    
    return {
        jieQiName: jieQiName,
        type: yinYangType,
        number: juNumber,
        yuan: ['上元', '中元', '下元'][yuan],
        fullName: `${yinYangType === 'yin' ? '陰遁' : '陽遁'}${juNumber}局 (${['上元', '中元', '下元'][yuan]})`,
        formatCode: `${yinYangType}-${juNumber}`
    };
}

/**
 * 根據陰陽遁和局數排布三奇六儀
 * @param {Object} juShuInfo 局數信息對象
 * @returns {Object} 三奇六儀分布
 */
function distributeSanQiLiuYi(juShuInfo) {
    const type = juShuInfo.type; // 陰遁或陽遁
    const num = parseInt(juShuInfo.number, 10); // 局數 (1..9)
    const result = {};

    // 正統奇門遁甲地盤三奇六儀飛布順序：戊己庚辛壬癸丁丙乙（陽遁順飛 1→9，陰遁逆飛 9→1，戊落局數本宮）
    const sanQiLiuYi = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];
    const startGong = Number.isInteger(num) && num >= 1 && num <= 9 ? num : 1;

    for (let k = 0; k < 9; k++) {
        const gongNum = type === 'yin'
            ? (((startGong - 1 - k) % 9) + 9) % 9 + 1
            : ((startGong - 1 + k) % 9) + 1;
        result[String(gongNum)] = sanQiLiuYi[k];
    }

    return result;
}

/**
 * 獲取旬首
 * @param {Lunar} lunar 農歷對象
 * @param {String} method 排盤方法
 * @returns {String} 旬首
 */
/**
 * 獲取空亡地支
 * @param {Lunar} lunar 農歷對象
 * @param {String} method 排盤方法
 * @returns {Array} 空亡地支數組
 */
function getKongWang(lunar, method) {
    try {
        let xunKongStr = '';
        let gan = '';
        let zhi = '';
        if (method === '時家') {
            xunKongStr = typeof lunar.getTimeXunKong === 'function' ? lunar.getTimeXunKong() : '';
            gan = lunar.getTimeGan();
            zhi = lunar.getTimeZhi();
        } else if (method === '日家') {
            xunKongStr = typeof lunar.getDayXunKong === 'function' ? lunar.getDayXunKong() : '';
            gan = lunar.getDayGan();
            zhi = lunar.getDayZhi();
        } else if (method === '月家') {
            xunKongStr = typeof lunar.getMonthXunKongExact === 'function' ? lunar.getMonthXunKongExact() : (typeof lunar.getMonthXunKong === 'function' ? lunar.getMonthXunKong() : '');
            gan = typeof lunar.getMonthGanExact === 'function' ? lunar.getMonthGanExact() : lunar.getMonthGan();
            zhi = typeof lunar.getMonthZhiExact === 'function' ? lunar.getMonthZhiExact() : lunar.getMonthZhi();
        } else if (method === '年家') {
            xunKongStr = typeof lunar.getYearXunKongExact === 'function' ? lunar.getYearXunKongExact() : (typeof lunar.getYearXunKong === 'function' ? lunar.getYearXunKong() : '');
            gan = typeof lunar.getYearGanExact === 'function' ? lunar.getYearGanExact() : lunar.getYearGan();
            zhi = typeof lunar.getYearZhiExact === 'function' ? lunar.getYearZhiExact() : lunar.getYearZhi();
        }

        if (xunKongStr && xunKongStr.length >= 2) {
            return [xunKongStr.charAt(0), xunKongStr.charAt(1)];
        }

        // 正統六十甲子旬空公式：旬首地支 = (zhiIdx - ganIdx + 12) % 12，旬空為其後第 10、11 地支
        const ganIdx = TIAN_GAN.indexOf(gan);
        const zhiIdx = DI_ZHI.indexOf(zhi === '醜' ? '丑' : zhi);
        if (ganIdx === -1 || zhiIdx === -1) {
            return [];
        }
        const xunStartZhiIdx = (zhiIdx - ganIdx + 12) % 12;
        return [
            DI_ZHI[(xunStartZhiIdx + 10) % 12],
            DI_ZHI[(xunStartZhiIdx + 11) % 12]
        ];
    } catch (e) {
        console.error('獲取空亡地支出錯:', e);
        return [];
    }
}

/**
 * 獲取空亡宮位（依正統後天八卦十二地支宮位對應）
 * @param {Array} kongWangZhi 空亡地支數組
 * @returns {Array} 空亡宮位數組（去重）
 */
function getKongWangGong(kongWangZhi) {
    const zhiToGong = {
        '子': '1', // 坎宮
        '丑': '8', // 艮宮
        '醜': '8', // 兼容舊字形
        '寅': '8', // 艮宮
        '卯': '3', // 震宮
        '辰': '4', // 巽宮
        '巳': '4', // 巽宮
        '午': '9', // 離宮
        '未': '2', // 坤宮
        '申': '2', // 坤宮
        '酉': '7', // 兌宮
        '戌': '6', // 乾宮
        '亥': '6'  // 乾宮
    };
    
    const gongs = (kongWangZhi || []).map(zhi => zhiToGong[zhi]).filter(Boolean);
    return [...new Set(gongs)];
}

/**
 * 獲取旬首
 * @param {Lunar} lunar 農歷對象
 * @param {String} method 排盤方法
 * @returns {String} 旬首
 */
function getXunShou(lunar, method) {
    let xun = '';
    let ganZhi = '';
    
    try {
        if (method === '時家') {
            ganZhi = lunar.getTimeInGanZhi();
            xun = lunar.getTimeXun();
        } else if (method === '日家') {
            ganZhi = lunar.getDayInGanZhi();
            xun = lunar.getDayXun();
        } else if (method === '月家') {
            ganZhi = typeof lunar.getMonthInGanZhiExact === 'function' ? lunar.getMonthInGanZhiExact() : lunar.getMonthInGanZhi();
            xun = typeof lunar.getMonthXunExact === 'function' ? lunar.getMonthXunExact() : lunar.getMonthXun();
        } else if (method === '年家') {
            ganZhi = typeof lunar.getYearInGanZhiExact === 'function' ? lunar.getYearInGanZhiExact() : lunar.getYearInGanZhi();
            xun = typeof lunar.getYearXunExact === 'function' ? lunar.getYearXunExact() : lunar.getYearXun();
        }
        
        // 六甲旬首對應六儀（奇門遁甲：甲遁於六儀戊己庚辛壬癸）
        const sixJiaToLiuYi = {
            '甲子': '戊',
            '甲戌': '己',
            '甲申': '庚',
            '甲午': '辛',
            '甲辰': '壬',
            '甲寅': '癸'
        };
        if (xun && sixJiaToLiuYi[xun]) {
            return sixJiaToLiuYi[xun];
        }

        // 若 lunar 物件未返回六甲旬首，則由干支反查所屬六儀
        const xunShouMap = {
            '甲子': '戊', '乙丑': '戊', '丙寅': '戊', '丁卯': '戊', '戊辰': '戊', '己巳': '戊', '庚午': '戊', '辛未': '戊', '壬申': '戊', '癸酉': '戊',
            '甲戌': '己', '乙亥': '己', '丙子': '己', '丁丑': '己', '戊寅': '己', '己卯': '己', '庚辰': '己', '辛巳': '己', '壬午': '己', '癸未': '己',
            '甲申': '庚', '乙酉': '庚', '丙戌': '庚', '丁亥': '庚', '戊子': '庚', '己丑': '庚', '庚寅': '庚', '辛卯': '庚', '壬辰': '庚', '癸巳': '庚',
            '甲午': '辛', '乙未': '辛', '丙申': '辛', '丁酉': '辛', '戊戌': '辛', '己亥': '辛', '庚子': '辛', '辛丑': '辛', '壬寅': '辛', '癸卯': '辛',
            '甲辰': '壬', '乙巳': '壬', '丙午': '壬', '丁未': '壬', '戊申': '壬', '己酉': '壬', '庚戌': '壬', '辛亥': '壬', '壬子': '壬', '癸丑': '壬',
            '甲寅': '癸', '乙卯': '癸', '丙辰': '癸', '丁巳': '癸', '戊午': '癸', '己未': '癸', '庚申': '癸', '辛酉': '癸', '壬戌': '癸', '癸亥': '癸'
        };

        return xunShouMap[ganZhi] || '戊';
    } catch (e) {
        console.error('獲取旬首出錯:', e);
    }
    
    // 默認返回戊
    return '戊';
}

/**
 * 獲取落宮幹支
 * @param {Lunar} lunar 農歷對象
 * @param {String} method 排盤方法
 * @returns {String} 幹支
 */
function getLuoGongGanZhi(lunar, method) {
    try {
        if (method === '時家') {
            return lunar.getTimeInGanZhi().substring(0, 1); // 只取時幹
        } else if (method === '日家') {
            return lunar.getDayInGanZhi().substring(0, 1); // 只取日幹
        } else if (method === '月家') {
            const mGz = typeof lunar.getMonthInGanZhiExact === 'function' ? lunar.getMonthInGanZhiExact() : lunar.getMonthInGanZhi();
            return mGz.substring(0, 1); // 只取月幹
        } else if (method === '年家') {
            const yGz = typeof lunar.getYearInGanZhiExact === 'function' ? lunar.getYearInGanZhiExact() : lunar.getYearInGanZhi();
            return yGz.substring(0, 1); // 只取年幹（立春界限）
        }
    } catch (e) {
        console.error('獲取幹支出錯:', e);
    }
    
    // 默認返回甲
    return '甲';
}

/**
 * 分析宮位吉兇
 * @param {Number} gongNumber 宮位數字
 * @param {Object} jiuXing 九星分布
 * @param {Object} baMen 八門分布
 * @param {Object} baShen 八神分布
 * @returns {Object} 宮位分析結果
 */
function analyzeGong(gongNumber, jiuXing, baMen, baShen) {
    const gongStr = gongNumber.toString();
    const xing = jiuXing[gongStr] || '';
    const men = baMen[gongStr] || '';
    const shen = baShen[gongStr] || '';
    
    // 基本宮位信息
    const gongInfo = JIU_GONG[gongStr] || {};
    
    // 九星信息
    const xingInfo = xing ? JIU_XING[xing] || {} : {};
    
    // 八門信息
    const menInfo = men ? BA_MEN[men] || {} : {};
    
    // 八神信息
    const shenInfo = shen ? BA_SHEN[shen] || {} : {};
    
    // 判斷宮位吉兇
    let jiXiong = 'ping'; // 默認平
    let jiXiongScore = 0;
    
    // 根據九星判斷
    if (xingInfo.element === 'jin' || xingInfo.element === 'huo') {
        jiXiongScore += 1; // 金火為吉
    } else if (xingInfo.element === 'tu') {
        jiXiongScore += 0; // 土為平
    } else {
        jiXiongScore -= 1; // 水木為兇
    }
    
    // 根據八門判斷
    if (men && menInfo.type === 'ji') {
        jiXiongScore += 1; // 吉門
    } else if (men && menInfo.type === 'xiong') {
        jiXiongScore -= 1; // 兇門
    }
    
    // 根據八神判斷
    if (shen && shenInfo.type === 'ji') {
        jiXiongScore += 1; // 吉神
    } else if (shen && shenInfo.type === 'xiong') {
        jiXiongScore -= 1; // 兇神
    }
    
    // 最終吉兇判斷
    if (jiXiongScore >= 2) {
        jiXiong = 'da_ji'; // 大吉
    } else if (jiXiongScore === 1) {
        jiXiong = 'xiao_ji'; // 小吉
    } else if (jiXiongScore === 0) {
        jiXiong = 'ping'; // 平
    } else if (jiXiongScore === -1) {
        jiXiong = 'xiao_xiong'; // 小兇
    } else {
        jiXiong = 'da_xiong'; // 大兇
    }
    
    // 宮位分析
    const analysis = {
        gongNumber: gongStr,
        gongName: gongInfo.name || '',
        direction: gongInfo.direction || '',
        element: gongInfo.element || '',
        xing: xing,
        xingAlias: xingInfo.alias || '',
        xingFeature: xingInfo.feature || '',
        men: men,
        menFeature: menInfo.feature || '',
        shen: shen,
        shenFeature: shenInfo.feature || '',
        jiXiong: jiXiong,
        jiXiongText: ['大兇', '小兇', '平', '小吉', '大吉'][Math.max(0, Math.min(4, jiXiongScore + 2))],
        explain: generateGongExplanation(gongStr, gongInfo, xing, xingInfo, men, menInfo, shen, shenInfo, jiXiong)
    };
    
    return analysis;
}

/**
 * 生成宮位解釋文字
 * @param {String} gongStr 宮位數字字符串
 * @param {Object} gongInfo 宮位信息
 * @param {String} xing 九星名
 * @param {Object} xingInfo 九星信息
 * @param {String} men 八門名
 * @param {Object} menInfo 八門信息
 * @param {String} shen 八神名
 * @param {Object} shenInfo 八神信息
 * @param {String} jiXiong 吉兇等級
 * @returns {String} 解釋文字
 */
function generateGongExplanation(gongStr, gongInfo, xing, xingInfo, men, menInfo, shen, shenInfo, jiXiong) {
    const gongExplain = {
        '1': "坎宮主水，與事業、財運、流動資金有關。",
        '2': "坤宮主土，與婚姻、母親、女性長輩有關。",
        '3': "震宮主木，與創業、開始、長子有關。",
        '4': "巽宮主木，與女性、柔和、文書有關。",
        '5': "中宮為核心，統領八方，與自身狀態有關。",
        '6': "乾宮主金，與父親、權威、領導有關。",
        '7': "兌宮主金，與口舌、溝通、少女有關。",
        '8': "艮宮主土，與停止、障礙、少男有關。",
        '9': "離宮主火，與名聲、眼睛、光明有關。"
    };
    
    // 基本宮位解釋
    let explanation = gongExplain[gongStr] || "此宮位信息缺失。";
    
    // 添加九星解釋
    if (xing) {
        explanation += ` ${xing}${xingInfo.alias ? '(' + xingInfo.alias + ')' : ''}入${gongStr}宮，${xingInfo.feature || ''}`;
    }
    
    // 添加八門解釋
    if (men) {
        explanation += ` ${men}入${gongStr}宮，${menInfo.feature || ''}`;
    }
    
    // 添加八神解釋
    if (shen) {
        explanation += ` ${shen}入${gongStr}宮，${shenInfo.feature || ''}`;
    }
    
    // 根據吉兇添加解釋
    switch (jiXiong) {
        case 'da_ji':
            explanation += " 此宮大吉，事情進展順利，可主動出擊。";
            break;
        case 'xiao_ji':
            explanation += " 此宮小吉，事情有貴人相助，穩步推進為宜。";
            break;
        case 'ping':
            explanation += " 此宮平常，事情進展一般，需謹慎行事。";
            break;
        case 'xiao_xiong':
            explanation += " 此宮小兇，事情多有阻礙，宜守不宜進。";
            break;
        case 'da_xiong':
            explanation += " 此宮大兇，事情多有險阻，最好避開此方位活動。";
            break;
    }
    
    return explanation;
}

/**
 * 評估單一宮位的格局、門迫、宮迫、空亡與天盤三奇加權
 */
function evaluatePalaceContextDelta(gongNum, ctx = {}) {
    const key = String(gongNum);
    let delta = 0;
    const gongGeju = ctx.geju?.gongResults?.[key];
    if (gongGeju) {
        if (gongGeju.menPo) delta -= 2;
        if (gongGeju.gongPo) delta -= 1;
        for (const p of (gongGeju.patterns || [])) {
            if (p.name === '門迫' || p.name === '宮迫') continue;
            if (p.type === '大吉') delta += 2;
            else if (p.type === '吉') delta += 1;
            else if (p.type === '大凶') delta -= 2;
            else if (p.type === '凶') delta -= 1;
        }
    }
    if (Array.isArray(ctx.kongWangGong) && ctx.kongWangGong.map(String).includes(key)) {
        delta -= 1.5;
    }
    if (['乙', '丙', '丁'].includes(ctx.tianPan?.[key])) {
        delta += 1;
    }
    if (['乙', '丙', '丁'].includes(ctx.diPan?.[key])) {
        delta += 0.5;
    }
    return delta;
}

/**
 * 綜合分析奇門盤
 * @param {Object} jiuGongAnalysis 九宮分析結果
 * @param {String} zhiFuGong 值符宮
 * @param {String} zhiShiGong 值使宮
 * @param {String} purpose 排盤目的
 * @param {Object} ctx 額外盤面脈絡（geju, kongWangGong, yongshen, tianPan, diPan）
 * @returns {Object} 綜合分析結果
 */
function overallAnalysis(jiuGongAnalysis, zhiFuGong, zhiShiGong, purpose, ctx = {}) {
    const JIXIONG_POINTS = { da_ji: 2, xiao_ji: 1, ping: 0, xiao_xiong: -1, da_xiong: -2 };
    const DOOR_POINTS = {
        '開門': 3, '休門': 3, '生門': 3,
        '景門': 1,
        '杜門': -2.5, '傷門': -2.5, '驚門': -2.5, '死門': -3.5
    };

    // 值符、值使宮的吉兇
    const zhiFuJiXiong = jiuGongAnalysis[zhiFuGong] ? jiuGongAnalysis[zhiFuGong].jiXiong : 'ping';
    const zhiShiJiXiong = jiuGongAnalysis[zhiShiGong] ? jiuGongAnalysis[zhiShiGong].jiXiong : 'ping';

    // 結合值符宮、值使宮與專題用神宮的格局／門迫／空亡／三奇計算連續總評分
    const yongShenGong = ctx.yongshen?.targetGong ? String(ctx.yongshen.targetGong) : null;
    const yongShenJiXiong = (yongShenGong && jiuGongAnalysis[yongShenGong])
        ? jiuGongAnalysis[yongShenGong].jiXiong
        : 'ping';

    const zhiFuScore = (JIXIONG_POINTS[zhiFuJiXiong] ?? 0) * 6 + evaluatePalaceContextDelta(zhiFuGong, ctx) * 2;
    const zhiShiScore = (JIXIONG_POINTS[zhiShiJiXiong] ?? 0) * 5 + evaluatePalaceContextDelta(zhiShiGong, ctx) * 1.5;
    const yongShenScore = yongShenGong
        ? ((JIXIONG_POINTS[yongShenJiXiong] ?? 0) * 4 + evaluatePalaceContextDelta(yongShenGong, ctx) * 2)
        : 0;

    // 計算全局連續評分（25-95，以 56 為中位平衡點）
    const overallScore = Math.max(25, Math.min(95, Math.round(56 + zhiFuScore + zhiShiScore + yongShenScore)));

    // 判斷總體吉兇（有格局脈絡時以綜合分數反映真實落宮與用神變化；無脈絡時保留經典值符/值使判定）
    let overallJiXiong;
    if (ctx.geju) {
        if (overallScore >= 72) overallJiXiong = 'da_ji';
        else if (overallScore >= 62) overallJiXiong = 'xiao_ji';
        else if (overallScore >= 50) overallJiXiong = 'ping';
        else if (overallScore >= 38) overallJiXiong = 'xiao_xiong';
        else overallJiXiong = 'da_xiong';
    } else if (zhiFuJiXiong === 'da_ji' && zhiShiJiXiong === 'da_ji') {
        overallJiXiong = 'da_ji';
    } else if (zhiFuJiXiong.includes('ji') && zhiShiJiXiong.includes('ji')) {
        overallJiXiong = 'xiao_ji';
    } else if (zhiFuJiXiong.includes('xiong') && zhiShiJiXiong.includes('xiong')) {
        overallJiXiong = 'da_xiong';
    } else if (zhiFuJiXiong.includes('xiong') || zhiShiJiXiong.includes('xiong')) {
        overallJiXiong = 'xiao_xiong';
    } else {
        overallJiXiong = 'ping';
    }

    // 根據目的找出最有利的方位宮位（排除中五宮，重視三吉門、格局與非空亡，杜絕死門／傷門當最佳吉方）
    let bestGong = '';
    let bestScore = -Infinity;

    for (const gong in jiuGongAnalysis) {
        if (String(gong) === '5') continue;
        const analysis = jiuGongAnalysis[gong];
        let score = (JIXIONG_POINTS[analysis.jiXiong] ?? 0) + (DOOR_POINTS[analysis.men] ?? 0);
        score += evaluatePalaceContextDelta(gong, ctx);

        // 根據目的加分
        if (purpose === '事業' && ['1', '6', '9'].includes(gong)) {
            score += 1;
        } else if (purpose === '財運' && ['1', '7', '6'].includes(gong)) {
            score += 1;
        } else if (purpose === '婚姻' && ['2', '7', '9'].includes(gong)) {
            score += 1;
        } else if (purpose === '健康' && ['3', '9', '4'].includes(gong)) {
            score += 1;
        } else if (purpose === '學業' && ['4', '9', '3'].includes(gong)) {
            score += 1;
        }

        if (yongShenGong && String(gong) === yongShenGong) {
            score += 1.5;
        }

        // 更新最佳宮位
        if (score > bestScore) {
            bestScore = score;
            bestGong = gong;
        }
    }
    
    // 生成建議
    let suggestions = [];
    
    switch (overallJiXiong) {
        case 'da_ji':
            suggestions.push("當前時運極佳，可大膽行事，推進重要計劃。");
            suggestions.push("貴人運強，適合社交活動和尋求支持。");
            suggestions.push("財運亨通，可考慮投資或財務規劃。");
            break;
        case 'xiao_ji':
            suggestions.push("時運較好，可穩步推進計劃，但需謹慎。");
            suggestions.push("有貴人相助，但也需自身努力。");
            suggestions.push("財運平穩，宜守不宜進。");
            break;
        case 'ping':
            suggestions.push("時運平平，宜按部就班行事，不宜冒險。");
            suggestions.push("人際關系一般，需多加維護。");
            suggestions.push("財運一般，宜節製開支。");
            break;
        case 'xiao_xiong':
            suggestions.push("時運不佳，宜守不宜進，避免冒險。");
            suggestions.push("謹防小人，保持低調。");
            suggestions.push("財務宜節約，避免大額支出。");
            break;
        case 'da_xiong':
            suggestions.push("當前時運不佳，宜避開重要活動，保持低調。");
            suggestions.push("謹防小人和突發事件，避免沖突。");
            suggestions.push("財務宜嚴格控製，避免任何投資和大額支出。");
            break;
    }
    
    // 根據最佳宮位添加具體建議
    if (bestGong) {
        const bestGongInfo = jiuGongAnalysis[bestGong];
        suggestions.push(`最有利方位在${bestGongInfo.direction}方(${bestGongInfo.gongName}宮)，可多往此方位活動。`);
        
        if (purpose === '事業') {
            suggestions.push("事業方面，註重穩紮穩打，積累經驗和人脈，時機成熟再大展拳腳。");
        } else if (purpose === '財運') {
            suggestions.push("財運方面，建議穩健理財，避免投機，重視積累和長期規劃。");
        } else if (purpose === '婚姻') {
            suggestions.push("婚姻方面，註重溝通和理解，創造和諧的家庭氛圍。");
        } else if (purpose === '健康') {
            suggestions.push("健康方面，註意作息規律，適當運動，保持心情愉快。");
        } else if (purpose === '學業') {
            suggestions.push("學業方面，製定合理計劃，堅持不懈，善於利用資源和請教他人。");
        }
    }
    
    return {
        overallJiXiong,
        overallScore,
        overallJiXiongText: {
            'da_ji': '大吉',
            'xiao_ji': '小吉',
            'ping': '平',
            'xiao_xiong': '小兇',
            'da_xiong': '大兇'
        }[overallJiXiong],
        bestGong,
        suggestions
    };
}

/**
 * 計算進階模式的時間精度調整（13分鐘法）
 * @param {Date} date 原始日期時間
 * @param {String} method 排盤方法
 * @returns {Object} 調整後的時間信息
 */
function calculateAdvancedTimePrecision(date, method = '時家') {
    const lunar = Lunar.fromDate(date);
    
    // 獲取當前時辰的開始時間
    const currentHour = date.getHours();
    const currentMinute = date.getMinutes();
    
    // 計算時辰內的分鐘偏移（每個時辰2小時=120分鐘：奇數小時為時辰前半 0..59，偶數小時為時辰後半 60..119，如 23:00-00:59 為子時、01:00-02:59 為丑時）
    let minutesInTimeSlot;
    if (currentHour % 2 === 1) {
        minutesInTimeSlot = currentMinute;
    } else {
        minutesInTimeSlot = 60 + currentMinute;
    }
    
    // 九宮拆補：120分鐘 ÷ 9 = 13.33分鐘每段
    const segmentDuration = 120 / 9; // 約13.33分鐘
    const currentSegment = Math.min(9, Math.floor(minutesInTimeSlot / segmentDuration) + 1);
    
    // 計算段的開始和結束時間
    const segmentStart = Math.floor((currentSegment - 1) * segmentDuration);
    const segmentEnd = Math.floor(currentSegment * segmentDuration);
    
    // 格式化時間顯示 - 需要基於時辰基準時間
    const formatTime = (minutesOffset, baseHour) => {
        const totalMinutes = baseHour * 60 + minutesOffset;
        const hours = Math.floor(totalMinutes / 60) % 24; // 處理跨日
        const mins = totalMinutes % 60;
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    };
    
    // 計算時辰的基準開始小時（奇數小時：23, 1, 3, 5, ..., 21）
    const baseHour = currentHour % 2 === 1 ? currentHour : (currentHour + 23) % 24;
    
    return {
        segment: currentSegment,
        totalSegments: 9,
        segmentDuration: Math.round(segmentDuration * 100) / 100, // 保留兩位小數
        segmentTime: `${formatTime(segmentStart, baseHour)}-${formatTime(segmentEnd, baseHour)}`,
        timeSlotBase: baseHour,
        originalTime: `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')}`,
        shichen: lunar.getTimeZhi(),
        shiGan: lunar.getTimeGan()
    };
}

/**
 * 根據九宮段數調整排盤元素
 * @param {Object} timePrecision 時間精度信息
 * @param {Object} originalResult 原始排盤結果
 * @returns {Object} 調整後的排盤結果
 */
function adjustByAdvancedPrecision(timePrecision, originalResult) {
    if (!timePrecision) return originalResult;
    
    // 根據段數調整值符宮位 (段數1-9對應宮位調整)
    const segmentAdjustment = {
        1: 0,  // 第1段: 不調整
        2: 1,  // 第2段: 順轉1宮
        3: 2,  // 第3段: 順轉2宮
        4: 3,  // 第4段: 順轉3宮
        5: 4,  // 第5段: 順轉4宮 (中宮)
        6: 5,  // 第6段: 順轉5宮
        7: 6,  // 第7段: 順轉6宮
        8: 7,  // 第8段: 順轉7宮
        9: 8   // 第9段: 順轉8宮
    };
    
    const adjustment = segmentAdjustment[timePrecision.segment] || 0;
    
    // 如果沒有調整，直接返回原結果
    if (adjustment === 0) {
        return {
            ...originalResult,
            isAdvancedMode: true,
            segmentAdjustment: adjustment
        };
    }
    
    // 調整值符宮（保持字串宮位格式與 traditional 模式一致）
    let newZhiFuGongNum = ((Number(originalResult.zhiFuGong) - 1 + adjustment) % 9) + 1;
    if (newZhiFuGongNum === 5) {
        // 如果調整後落在中宮，根據陰陽遁決定去向
        newZhiFuGongNum = originalResult.juShu.type === 'yang' ? 2 : 8;
    }
    let newZhiFuGong = String(newZhiFuGongNum);
    
    // 宮位旋轉映射 (排除中宮5)
    const gongSequence = [1, 2, 3, 4, 6, 7, 8, 9];
    
    // 重新分配九星 - 資料結構是 {宮位: 星}
    const adjustedJiuXing = { 5: originalResult.jiuXing[5] || '' }; // 中宮保持不變
    for (let i = 0; i < gongSequence.length; i++) {
        const originalGong = gongSequence[i];
        const newGongIndex = (i + adjustment) % gongSequence.length;
        const newGong = gongSequence[newGongIndex];
        
        adjustedJiuXing[newGong] = originalResult.jiuXing[originalGong] || '';
    }
    
    // 重新分配八門 - 資料結構是 {宮位: 門}
    const adjustedBaMen = { 5: originalResult.baMen[5] || '' }; // 中宮保持不變
    for (let i = 0; i < gongSequence.length; i++) {
        const originalGong = gongSequence[i];
        const newGongIndex = (i + adjustment) % gongSequence.length;
        const newGong = gongSequence[newGongIndex];
        
        adjustedBaMen[newGong] = originalResult.baMen[originalGong] || '';
    }
    
    // 重新分配八神 - 資料結構是 {宮位: 神}
    const adjustedBaShen = { 5: originalResult.baShen[5] || '' }; // 中宮保持不變
    for (let i = 0; i < gongSequence.length; i++) {
        const originalGong = gongSequence[i];
        const newGongIndex = (i + adjustment) % gongSequence.length;
        const newGong = gongSequence[newGongIndex];
        
        adjustedBaShen[newGong] = originalResult.baShen[originalGong] || '';
    }
    
    // 追蹤原本的值符星與值使門旋轉後的新落宮，並同步天盤干（若值符為天禽，寄坤二宮隨天芮同行，不可落中宮5）
    let newZhiFuXing = originalResult.zhiFuXing || adjustedJiuXing[newZhiFuGong];
    const trackedStar = originalResult.zhiFuXing === '天禽' ? '天芮' : originalResult.zhiFuXing;
    if (trackedStar) {
        for (const [gong, xing] of Object.entries(adjustedJiuXing)) {
            if (xing === trackedStar && gong !== '5') {
                newZhiFuGong = String(gong);
                break;
            }
        }
    }
    let newZhiShiMen = originalResult.zhiShiMen || null;
    let newZhiShiGong = originalResult.zhiShiGong || null;

    if (newZhiShiMen) {
        for (const [gong, men] of Object.entries(adjustedBaMen)) {
            if (men === newZhiShiMen) {
                newZhiShiGong = String(gong);
                break;
            }
        }
    }

    const adjustedTianPan = computeTianPan(originalResult.diPan || originalResult.sanQiLiuYi, adjustedJiuXing);
    
    return {
        ...originalResult,
        zhiFuGong: newZhiFuGong,
        zhiFuXing: newZhiFuXing,
        zhiShiGong: newZhiShiGong,
        zhiShiMen: newZhiShiMen,
        jiuXing: adjustedJiuXing,
        baMen: adjustedBaMen,
        baShen: adjustedBaShen,
        tianPan: adjustedTianPan,
        isAdvancedMode: true,
        segmentAdjustment: adjustment
    };
}

/**
 * 計算奇門遁甲盤
 * @param {Date} date 日期時間
 * @param {Object} options 選項
 * @returns {Object} 排盤結果
 */
function calculate(date, options = {}) {
    const defaultOptions = {
        type: '四柱', // 三元或四柱
        method: '時家', // 時家, 日家, 月家, 年家
        purpose: '綜合', // 事業, 財運, 婚姻, 健康, 學業, 綜合
        location: '默認位置',
        timePrecisionMode: 'advanced' // traditional 或 advanced
    };
    
    const opts = { ...defaultOptions, ...options };
    validateCalculationInput(date, opts);
    
    try {
        // 計算時間精度信息
        let timePrecision = null;
        let adjustedDate = date;
        
        if (opts.timePrecisionMode === 'advanced') {
            timePrecision = calculateAdvancedTimePrecision(date, opts.method);
            // 進階模式下可以根據段數對時間進行微調
            // 這裡暫時保持原始時間，主要是提供額外的時間精度信息
        }
        
        // 獲取農歷信息
        const lunar = Lunar.fromDate(adjustedDate);
        const solar = Solar.fromDate(adjustedDate);
        
        // 獲取四柱（正統奇門年柱以立春為界）
        const siZhu = {
            year: typeof lunar.getYearInGanZhiExact === 'function' ? lunar.getYearInGanZhiExact() : lunar.getYearInGanZhi(),
            month: typeof lunar.getMonthInGanZhiExact === 'function' ? lunar.getMonthInGanZhiExact() : lunar.getMonthInGanZhi(),
            day: lunar.getDayInGanZhi(),
            time: lunar.getTimeInGanZhi()
        };
        
        // 計算局數
        const juShu = calculateJuShu(date, opts.method);
        
        // 獲取旬首
        const xunShou = getXunShou(lunar, opts.method);
        
        // 獲取落宮幹
        const luoGongGan = getLuoGongGanZhi(lunar, opts.method);
        
        // 獲取空亡信息
        const kongWangZhi = getKongWang(lunar, opts.method);
        const kongWangGong = getKongWangGong(kongWangZhi);
        
        // 計算距離旬首經過的時辰步數（0..9）
        const tianGanOrder = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
        const xunSteps = Math.max(0, tianGanOrder.indexOf(luoGongGan));

        // 排布三奇六儀
        const sanQiLiuYi = distributeSanQiLiuYi(juShu);
        
        // 排布九星（正統值符隨時干轉盤）
        const jiuXingResult = jiuXingModule.distributeJiuXing(sanQiLiuYi, xunShou, luoGongGan);
        
        // 排布八門（正統值使隨時宮轉盤）
        const baMenResult = baMenModule.distributeBaMen(jiuXingResult.xunShouGong, luoGongGan, sanQiLiuYi, {
            juType: juShu.type,
            steps: xunSteps
        });
        
        // 排布八神（小值符隨大值符，陽順陰逆）
        const baShen = baShenModule.distributeBaShen(jiuXingResult.zhiFuGong, juShu.type);
        
        // 分析九宮吉兇
        const jiuGongAnalysis = {};
        for (let i = 1; i <= 9; i++) {
            jiuGongAnalysis[i] = analyzeGong(i, jiuXingResult.jiuXing, baMenResult.baMen, baShen);
        }
        
        // 綜合分析
        const analysis = overallAnalysis(jiuGongAnalysis, jiuXingResult.zhiFuGong, baMenResult.zhiShiGong, opts.purpose);
        
        // 正統地盤干即為本局飛布之三奇六儀；天盤干由旋轉後之九星攜帶其本宮地盤干落宮
        const diPan = { ...sanQiLiuYi };
        const tianPan = computeTianPan(diPan, jiuXingResult.jiuXing);
        
        // 整合結果
        let result = {
            basicInfo: {
                date: solar.toFullString(),
                lunarDate: lunar.toString(),
                type: opts.type,
                method: opts.method,
                purpose: opts.purpose,
                location: opts.location,
                timePrecisionMode: opts.timePrecisionMode
            },
            siZhu,
            juShu,
            xunShou,
            luoGongGan,
            sanQiLiuYi,
            tianPan, // 天盤干（隨九星轉動）
            jiuXing: jiuXingResult.jiuXing,
            baMen: baMenResult.baMen,
            baShen,
            diPan, // 地盤干（依陰陽遁局數飛布）
            zhiFuGong: jiuXingResult.zhiFuGong,
            zhiFuXing: jiuXingResult.zhiFuXing,
            zhiShiGong: baMenResult.zhiShiGong,
            zhiShiMen: baMenResult.zhiShiMen,
            kongWangZhi, // 空亡地支
            kongWangGong, // 空亡宮位
            jiuGongAnalysis,
            analysis
        };
        
        // 如果是進階模式，應用時間精度調整
        if (timePrecision) {
            result.timePrecision = timePrecision;
            result = adjustByAdvancedPrecision(timePrecision, result);
            
            // 重新計算九宮分析（基於調整後的結果）
            const adjustedJiuGongAnalysis = {};
            for (let i = 1; i <= 9; i++) {
                adjustedJiuGongAnalysis[i] = analyzeGong(i, result.jiuXing, result.baMen, result.baShen);
            }
            result.jiuGongAnalysis = adjustedJiuGongAnalysis;
        }

        // 計算十干克應、三遁吉凶格局與專題用神定位
        result.geju = analyzeQimenGeju(result);
        result.yongshen = locateYongshen(result, opts.purpose);

        // 結合格局、門迫、空亡與專題用神重新定調綜合分析與最佳吉方
        result.analysis = overallAnalysis(
            result.jiuGongAnalysis,
            result.zhiFuGong,
            result.zhiShiGong,
            opts.purpose,
            {
                geju: result.geju,
                kongWangGong: result.kongWangGong,
                yongshen: result.yongshen,
                tianPan: result.tianPan,
                diPan: result.diPan
            }
        );
        
        return result;
    } catch (e) {
        console.error('奇門遁甲計算出錯:', e);
        throw e;
    }
}

/**
 * 根據語言代碼獲取九宮信息
 * @param {string} langCode 語言代碼
 * @returns {Object} 九宮信息
 */
function getJiuGongForLang(langCode) {
    return getJiuGong(langCode);
}

/**
 * 根據語言代碼獲取九星信息
 * @param {string} langCode 語言代碼
 * @returns {Object} 九星信息
 */
function getJiuXingForLang(langCode) {
    return getJiuXing(langCode);
}

/**
 * 根據語言代碼獲取八門信息
 * @param {string} langCode 語言代碼
 * @returns {Object} 八門信息
 */
function getBaMenForLang(langCode) {
    // 這裡可以根據需要擴展八門的多語言支援
    return BA_MEN;
}

// 導出模塊
module.exports = {
    calculate,
    QimenValidationError,
    getQimenErrorStatus,
    validateCalculationInput,
    getKongWang,
    getKongWangGong,
    JIU_GONG,
    JIU_XING,
    BA_MEN,
    BA_SHEN,
    distributeSanQiLiuYi,
    jiuXingModule,
    baMenModule,
    baShenModule,
    diPanModule,
    getJiuGongForLang,
    getJiuXingForLang,
    getBaMenForLang,
    getJiuGong,
    getJiuXing,
    analyzeQimenGeju,
    locateYongshen
};
