/**
 * 八神分布计算模块
 */

/**
 * 排布八神（正統轉盤時家奇門：小值符隨大值符，陽順陰逆）
 * @param {String} zhiFuGong 值符宮
 * @param {String} [juType='yang'] 'yang' 順排 / 'yin' 逆排
 * @returns {Object} 八神分布
 */
function distributeBaShen(zhiFuGong, juType = 'yang') {
    const shenOrder = ['值符', '騰蛇', '太陰', '六合', '白虎', '玄武', '九地', '九天'];
    const clockwiseGongOrder = ['1', '8', '3', '4', '9', '2', '7', '6'];
    const counterClockwiseGongOrder = ['1', '6', '7', '2', '9', '4', '3', '8'];
    const ring = juType === 'yin' ? counterClockwiseGongOrder : clockwiseGongOrder;

    const baShen = {
        '1': '', '2': '', '3': '', '4': '',
        '5': '', // 中宮無神
        '6': '', '7': '', '8': '', '9': ''
    };

    const startGong = (!zhiFuGong || String(zhiFuGong) === '5') ? '2' : String(zhiFuGong);
    const startIndex = ring.indexOf(startGong);
    if (startIndex !== -1) {
        for (let i = 0; i < ring.length; i++) {
            baShen[ring[(startIndex + i) % ring.length]] = shenOrder[i];
        }
    }

    return baShen;
}

module.exports = {
    distributeBaShen
};
