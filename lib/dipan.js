/**
 * 奇門遁甲地盤干設置模組
 * 依正統陰陽遁局數飛布九宮地盤三奇六儀（戊己庚辛壬癸丁丙乙）
 */

const SAN_QI_LIU_YI_ORDER = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];

/**
 * 獲取基準地盤干分布（陽遁一局標準排列：1戊、2己、3庚、4辛、5壬、6癸、7丁、8丙、9乙）
 * @returns {Object} 基準地盤干分布
 */
function getBasicDiPan() {
    return getFeiGongDiPan('yang', 1);
}

/**
 * 獲取飛宮地盤干
 * 依據陰陽遁和局數飛布地盤三奇六儀（陽順飛 1→9，陰逆飛 9→1，戊落局數本宮）
 * @param {String} type 陰遁('yin')或陽遁('yang')
 * @param {Number|String} num 局數 (1-9)
 * @returns {Object} 九宮地盤干分布
 */
function getFeiGongDiPan(type = 'yang', num = 1) {
    const parsedNum = parseInt(num, 10);
    const startGong = Number.isInteger(parsedNum) && parsedNum >= 1 && parsedNum <= 9 ? parsedNum : 1;
    const isYin = type === 'yin' || type === '陰遁';
    const result = {};

    for (let k = 0; k < 9; k++) {
        const gongNum = isYin
            ? (((startGong - 1 - k) % 9) + 9) % 9 + 1
            : ((startGong - 1 + k) % 9) + 1;
        result[String(gongNum)] = SAN_QI_LIU_YI_ORDER[k];
    }

    return result;
}

module.exports = {
    getBasicDiPan,
    getFeiGongDiPan
};
