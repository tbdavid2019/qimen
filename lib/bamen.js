/**
 * 八門分布計算模塊
 */

/**
 * 排布八門（正統轉盤時家奇門：值使隨時宮）
 * @param {String} xunShouGong 旬首原宮（值使門所出之宮）
 * @param {String} shiGan 時干
 * @param {Object} sanQiLiuYi 三奇六儀分布
 * @param {Object} [options] { juType: 'yang'|'yin', steps: 0..9 }
 * @returns {Object} 八門分布和值使信息
 */
function distributeBaMen(xunShouGong, shiGan, sanQiLiuYi, options = {}) {
    // 基本八門本宮分布
    const basicGongToMen = {
        '1': '休門',
        '8': '生門',
        '3': '傷門',
        '4': '杜門',
        '9': '景門',
        '2': '死門',
        '7': '驚門',
        '6': '開門',
        '5': '' // 中宮無門（寄坤二宮死門）
    };

    // 宮位順序（順時針，不含中宮）
    const clockwiseGongOrder = ['1', '8', '3', '4', '9', '2', '7', '6'];
    // 八門順序（順時針）
    const menOrder = ['休門', '生門', '傷門', '杜門', '景門', '死門', '驚門', '開門'];

    const baMen = { '5': '' };
    let zhiShiMen = '';
    let zhiShiGong = '';

    if (options && (options.juType === 'yang' || options.juType === 'yin') && Number.isInteger(options.steps)) {
        // 正統值使門：取旬首原宮之本門（中宮寄坤二宮死門）
        const startGongNum = Number(xunShouGong) || 5;
        const originDoorGong = startGongNum === 5 ? '2' : String(startGongNum);
        zhiShiMen = basicGongToMen[originDoorGong] || '死門';

        // 值使隨時宮：陽遁順數、陰遁逆數 steps 步（落中宮寄坤二宮）
        const rawTarget = options.juType === 'yang'
            ? ((startGongNum - 1 + options.steps) % 9) + 1
            : (((startGongNum - 1 - options.steps) % 9) + 9) % 9 + 1;
        zhiShiGong = rawTarget === 5 ? '2' : String(rawTarget);
    } else {
        // 相容舊簽名（未傳 juType/steps 時依時干落宮定位）
        let luoGong = '';
        for (const gong in sanQiLiuYi) {
            if (sanQiLiuYi[gong] === shiGan) {
                luoGong = gong;
                break;
            }
        }
        if (!luoGong) {
            const jiShengMap = {
                '甲': '戊', '己': '戊',
                '乙': '己', '庚': '己',
                '丙': '庚', '辛': '庚',
                '丁': '辛', '壬': '辛',
                '戊': '壬', '癸': '壬'
            };
            const jiGan = jiShengMap[shiGan];
            for (const gong in sanQiLiuYi) {
                if (sanQiLiuYi[gong] === jiGan) {
                    luoGong = gong;
                    break;
                }
            }
        }
        zhiShiGong = luoGong === '5' ? '2' : luoGong;
        const originDoorGong = xunShouGong && xunShouGong !== '5' ? String(xunShouGong) : (zhiShiGong || '2');
        zhiShiMen = basicGongToMen[originDoorGong] || basicGongToMen[zhiShiGong] || '死門';
    }

    const zhiShiMenIndex = menOrder.indexOf(zhiShiMen);
    const targetGongIndex = clockwiseGongOrder.indexOf(zhiShiGong);

    if (zhiShiMenIndex !== -1 && targetGongIndex !== -1) {
        for (let i = 0; i < clockwiseGongOrder.length; i++) {
            const currentGong = clockwiseGongOrder[(targetGongIndex + i) % clockwiseGongOrder.length];
            const currentMen = menOrder[(zhiShiMenIndex + i) % menOrder.length];
            baMen[currentGong] = currentMen;
        }
    } else {
        for (const gong in basicGongToMen) {
            baMen[gong] = basicGongToMen[gong];
        }
    }

    return {
        zhiShiGong,
        zhiShiMen,
        baMen
    };
}

module.exports = {
    distributeBaMen
};
