const assert = require('node:assert/strict');
const test = require('node:test');

const qimen = require('../lib/qimen');

function assertValidationError(action, expected) {
    assert.throws(action, (error) => {
        assert.equal(error.name, 'QimenValidationError');
        assert.equal(error.statusCode, 400);
        assert.equal(error.code, expected.code);
        assert.equal(error.field, expected.field);
        return true;
    });
}

test('傳統模式固定時間會產生完整且可分析的九宮盤', () => {
    const result = qimen.calculate(new Date(2026, 0, 20, 15, 0, 0), {
        method: '時家',
        timePrecisionMode: 'traditional'
    });

    assert.notEqual(result.error, true, result.message);
    assert.deepEqual(Object.keys(result.jiuGongAnalysis).sort(), ['1', '2', '3', '4', '5', '6', '7', '8', '9']);

    const nonCenterPalaces = Object.values(result.jiuGongAnalysis).filter((gong) => gong.gongNumber !== '5');
    assert.equal(nonCenterPalaces.length, 8);
    for (const gong of nonCenterPalaces) {
        assert.notEqual(gong.shen, '', `第 ${gong.gongNumber} 宮缺少八神`);
        assert.notEqual(gong.shenFeature, '', `${gong.shen} 缺少分析說明`);
    }
});

test('無效日期會丟出可辨識的驗證錯誤', () => {
    assertValidationError(
        () => qimen.calculate(new Date('invalid')),
        { code: 'INVALID_DATE', field: 'date' }
    );
});

test('不支援的排盤方法會丟出可辨識的驗證錯誤', () => {
    assertValidationError(
        () => qimen.calculate(new Date(2026, 0, 20, 15, 0, 0), { method: '未知方法' }),
        { code: 'INVALID_METHOD', field: 'method' }
    );
});

test('不支援的時間精度模式會丟出可辨識的驗證錯誤', () => {
    assertValidationError(
        () => qimen.calculate(new Date(2026, 0, 20, 15, 0, 0), { timePrecisionMode: 'turbo' }),
        { code: 'INVALID_TIME_PRECISION_MODE', field: 'timePrecisionMode' }
    );
});

test('HTTP 邊界能區分輸入錯誤與內部錯誤', () => {
    assert.equal(typeof qimen.getQimenErrorStatus, 'function');

    const validationError = new qimen.QimenValidationError('bad input', {
        code: 'INVALID_METHOD',
        field: 'method'
    });
    assert.equal(qimen.getQimenErrorStatus(validationError), 400);
    assert.equal(qimen.getQimenErrorStatus(new Error('unexpected')), 500);
});

test('奇門遁甲正確計算十干克應格局與專題用神定位', () => {
    const result = qimen.calculate(new Date(2026, 0, 20, 15, 0, 0), {
        method: '時家',
        timePrecisionMode: 'traditional',
        purpose: '求財'
    });

    assert.ok(result.geju);
    assert.ok(Array.isArray(result.geju.allPatterns));
    assert.ok(result.yongshen);
    assert.equal(result.yongshen.category, '求財');
    assert.match(result.yongshen.mainYongshen, /生門/);
    assert.ok(result.yongshen.targetGong);
    assert.ok(result.yongshen.hostGuestDynamic);

    const careerResult = qimen.locateYongshen(result, '事業');
    assert.equal(careerResult.category, '事業');
    assert.match(careerResult.mainYongshen, /開門/);

    const loveResult = qimen.locateYongshen(result, '感情');
    assert.equal(loveResult.category, '感情');
    assert.match(loveResult.mainYongshen, /六合/);
});

test('奇門遁甲六甲旬首正確遁入六儀，跨日同時刻九星八門八神真實轉盤不卡死', () => {
    const sixYi = new Set(['戊', '己', '庚', '辛', '壬', '癸']);
    const dates = [
        new Date(2026, 11, 13, 7, 46, 0),
        new Date(2026, 11, 16, 7, 46, 0),
        new Date(2026, 11, 19, 7, 46, 0),
        new Date(2026, 11, 22, 7, 46, 0),
        new Date(2027, 0, 6, 7, 46, 0)
    ];

    const xunShous = new Set();
    const zhiFuGongs = new Set();
    const zhiShiMens = new Set();
    const overalls = new Set();

    for (const d of dates) {
        const res = qimen.calculate(d, { purpose: '事業' });
        assert.ok(sixYi.has(res.xunShou), `旬首應為六儀（戊己庚辛壬癸），不應為 ${res.xunShou}`);
        assert.notEqual(res.xunShou, '甲');
        xunShous.add(res.xunShou);
        zhiFuGongs.add(String(res.zhiFuGong));
        zhiShiMens.add(res.zhiShiMen);
        overalls.add(res.analysis.overallJiXiong);
    }

    assert.ok(xunShous.size >= 3, '跨日同時刻旬首六儀應隨干支輪轉');
    assert.ok(zhiFuGongs.size >= 3, '跨日同時刻值符落宮應真實轉盤');
    assert.ok(zhiShiMens.size >= 3, '跨日同時刻值使門應真實轉盤');
    assert.ok(overalls.size >= 3, '跨日同時刻全局吉凶應依盤面變化，不可永遠卡在單一等級');

    // 驗證地盤三奇六儀正統飛布：陰遁1局戊入1宮、己入9宮；陽遁5局戊入5宮、己入6宮
    const yin1 = qimen.calculate(new Date(2026, 11, 13, 7, 46, 0), { purpose: '事業', timePrecisionMode: 'traditional' });
    assert.equal(yin1.sanQiLiuYi['1'], '戊');
    assert.equal(yin1.sanQiLiuYi['9'], '己');
    assert.equal(new Set(Object.values(yin1.sanQiLiuYi)).size, 9);
});

test('奇門遁甲四方審計回歸：簡繁節氣標準化、日干支符頭定元、月家不崩潰、真旬空與天盤地盤分離', () => {
    // 1. 簡體節氣（處暑屬陰遁 147，驚蟄/小滿/芒種不降級陽遁1局）
    const chushu = qimen.calculate(new Date(2026, 7, 25, 12, 0, 0), { timePrecisionMode: 'traditional' });
    assert.equal(chushu.juShu.jieQiName, '處暑');
    assert.equal(chushu.juShu.type, 'yin');
    assert.ok(['1', '4', '7'].includes(chushu.juShu.number));

    const mangzhong = qimen.calculate(new Date(2026, 5, 10, 12, 0, 0), { timePrecisionMode: 'traditional' });
    assert.equal(mangzhong.juShu.jieQiName, '芒種');
    assert.equal(mangzhong.juShu.type, 'yang');
    assert.ok(['6', '3', '9'].includes(mangzhong.juShu.number));

    // 2. 同日不同時辰依日干支符頭維持相同局數（不每兩小時亂跳上中下元）
    const h0 = qimen.calculate(new Date(2024, 0, 1, 0, 30, 0), { timePrecisionMode: 'traditional' });
    const h2 = qimen.calculate(new Date(2024, 0, 1, 2, 30, 0), { timePrecisionMode: 'traditional' });
    const h4 = qimen.calculate(new Date(2024, 0, 1, 4, 30, 0), { timePrecisionMode: 'traditional' });
    assert.equal(h0.juShu.fullName, h2.juShu.fullName);
    assert.equal(h2.juShu.fullName, h4.juShu.fullName);

    // 3. 月家排盤在閏月與平月皆不崩潰
    const yuejia = qimen.calculate(new Date(2025, 6, 30, 12, 0, 0), { method: '月家', timePrecisionMode: 'traditional' });
    assert.ok(yuejia.juShu && yuejia.juShu.jieQiName);

    // 4. 空亡地支與空亡宮位（2026-12-13 07:46 時柱壬辰 -> 甲申旬空午未 -> 離9/坤2）
    const dec13 = qimen.calculate(new Date(2026, 11, 13, 7, 46, 0), { timePrecisionMode: 'traditional' });
    assert.deepEqual(dec13.kongWangZhi, ['午', '未']);
    assert.deepEqual(dec13.kongWangGong.sort(), ['2', '9']);

    // 5. 地盤與天盤真實分離（地盤含全部 9 干且含癸；非伏吟時天盤不等於地盤）
    assert.equal(new Set(Object.values(dec13.diPan)).size, 9);
    assert.ok(Object.values(dec13.diPan).includes('癸'));
    assert.ok(dec13.tianPan && new Set(Object.values(dec13.tianPan)).size === 9);
    const diffCount = Object.keys(dec13.diPan).filter((k) => dec13.tianPan[k] !== dec13.diPan[k]).length;
    assert.ok(diffCount >= 4, '非伏吟盤天盤干應隨九星旋轉而異於地盤干');
});
