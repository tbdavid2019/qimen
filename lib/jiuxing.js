/**
 * 九星分布計算模塊
 */

/**
 * 排布九星（正統轉盤時家奇門：值符隨時干）
 * @param {Object} sanQiLiuYi 三奇六儀分布
 * @param {String} xunShou 旬首六儀（戊己庚辛壬癸）
 * @param {String} [luoGongGan] 時干／落宮干（傳入時執行值符隨時干轉盤；省略時保留本宮定位）
 * @returns {Object} 九星分布和值符信息
 */
function distributeJiuXing(sanQiLiuYi, xunShou, luoGongGan = null) {
    // 查找旬首六儀所在原宮（xunShouGong）
    let xunShouGong = '';
    for (const gong in sanQiLiuYi) {
        if (sanQiLiuYi[gong] === xunShou) {
            xunShouGong = gong;
            break;
        }
    }
    if (!xunShouGong) {
        xunShouGong = '5';
    }

    // 宮位對應的九星 - 標準本宮布局
    const basicGongToXing = {
        '1': '天蓬', // 天蓬-貪狼
        '8': '天任', // 天任-巨門
        '3': '天沖', // 天沖-祿存
        '4': '天輔', // 天輔-文曲
        '9': '天英', // 天英-廉貞
        '2': '天芮', // 天芮-武曲
        '7': '天柱', // 天柱-破軍
        '6': '天心', // 天心-左輔
        '5': '天禽'  // 天禽在中宮（轉盤寄坤二宮隨天芮同行）
    };

    // 確定值符星（旬首原宮之星）
    const zhiFuXing = basicGongToXing[xunShouGong];

    // 確定值符落宮（值符隨時干；甲遁於旬首六儀；落中宮寄坤二宮）
    let zhiFuGong = xunShouGong;
    if (luoGongGan) {
        const effectiveGan = luoGongGan === '甲' ? xunShou : luoGongGan;
        let foundTarget = '';
        for (const gong in sanQiLiuYi) {
            if (sanQiLiuYi[gong] === effectiveGan) {
                foundTarget = gong;
                break;
            }
        }
        if (foundTarget) {
            zhiFuGong = foundTarget === '5' ? '2' : foundTarget;
        }
    }

    // 九星順序（順時針，不含天禽）
    const xingOrder = ['天蓬', '天任', '天沖', '天輔', '天英', '天芮', '天柱', '天心'];

    // 宮位順序（順時針，不含中宮）
    const gongOrder = ['1', '8', '3', '4', '9', '2', '7', '6'];

    // 九星分布結果
    const jiuXing = { '5': '天禽' };

    // 轉盤時：天禽寄坤二宮隨天芮同行
    const ringLeadXing = xunShouGong === '5' ? '天芮' : zhiFuXing;
    const targetRingGong = zhiFuGong === '5' ? '2' : zhiFuGong;
    const zhiFuXingIndex = xingOrder.indexOf(ringLeadXing);
    const zhiFuGongIndex = gongOrder.indexOf(targetRingGong);

    if (zhiFuXingIndex !== -1 && zhiFuGongIndex !== -1) {
        for (let i = 0; i < gongOrder.length; i++) {
            const currentGong = gongOrder[(zhiFuGongIndex + i) % gongOrder.length];
            const currentXing = xingOrder[(zhiFuXingIndex + i) % xingOrder.length];
            jiuXing[currentGong] = currentXing;
        }
    } else {
        for (const gong in basicGongToXing) {
            if (gong !== '5') {
                jiuXing[gong] = basicGongToXing[gong];
            }
        }
    }

    return {
        xunShouGong,
        zhiFuGong,
        zhiFuXing,
        jiuXing
    };
}

module.exports = {
    distributeJiuXing
};
