/**
 * LLM 解盤服務
 * 將奇門遁甲數據轉換為 LLM 能理解的提示詞，並調用 LLM 進行解盤
 */

const axios = require('axios');
const { StringDecoder } = require('node:string_decoder');
const meihuaText = require('./meihua-text');
const { buildFactChecklist, verifyAnalysisClaims } = require('./advanced-wisdom');

const SERVICE_PROFILES = {
    ziwei: {
        name: '紫微斗數',
        role: '紫微命理顧問',
        focus: '命身宮位、十四主星廟旺、六吉六煞、生年四化、大限流年與格局指引'
    },
    tarot: {
        name: '塔羅',
        role: '塔羅心靈顧問',
        focus: '牌陣位置、正逆位、牌間關係與當下可行動的心理指引'
    },
    fengshui: {
        name: '風水',
        role: '堪輿風水顧問',
        focus: '八宅九星、九運流年、採光通風、動線與居住安全'
    },
    bazi2: {
        name: '生辰八字2',
        role: '子平命理顧問',
        focus: '四柱五行、十神、藏干、大運與流年趨勢'
    },
    saju: {
        name: '韓式四柱命理',
        role: '韓式現代四柱命理與平生指南顧問',
        focus: '10日干靈魂原型、身強身弱能量天秤、缺失五行生活開運法、四柱宮位論與18章平生指南'
    },
    yinyuan: {
        name: '姻緣',
        role: '情感關係顧問',
        focus: '生肖或命盤互動、籤詩象徵與可實踐的溝通建議'
    },
    answerbook: {
        name: '解答之書',
        role: '解答之書解讀顧問',
        focus: '原始答案的語意、象徵與對使用者問題的具體行動建議'
    },
    nameAnalysis: {
        name: '姓名分析',
        role: '中文姓名文化解讀顧問',
        focus: '字義、讀音、資料來源明示的筆畫五格與三才結果'
    },
    liuyao: {
        name: '六爻神卦',
        role: '京房納甲六爻神卦宗師',
        focus: '世應關係、用神旺衰、六親生剋、動變之卦、伏神飛神、六獸與朱熹考變占'
    },
    wellness: {
        name: '五運六氣養生',
        role: '黃帝內經五運六氣與子午流注經絡養生宗師',
        focus: '流年歲運司天在泉、先天本命體質稟賦、24節氣食養起居、十二時辰子午流注當令經絡與穴位按摩指引'
    }
};

class LLMAnalysisService {
    constructor(config = {}) {
        // 支援多種 LLM 服務
        this.provider = config.provider || process.env.LLM_PROVIDER || 'openai'; // openai, anthropic, ollama, groq, 通義千問等
        this.apiKey = config.apiKey || process.env.LLM_API_KEY;
        this.baseURL = config.baseURL || process.env.LLM_BASE_URL || this.getDefaultBaseURL();
        this.models = this.getConfiguredModels(config);
        this.model = this.models[0];
        const rawMaxTokens = Number(config.maxTokens);
        this.maxTokens = Number.isFinite(rawMaxTokens) && rawMaxTokens > 0 ? Math.min(rawMaxTokens, 9999) : 4096;
        const rawTemp = Number(config.temperature);
        this.temperature = (config.temperature !== undefined && config.temperature !== null && config.temperature !== '' && Number.isFinite(rawTemp)) ? rawTemp : 0.7;
        this.httpAgent = config.httpAgent || undefined;
        this.httpsAgent = config.httpsAgent || undefined;
    }

    /**
     * 取得模型 fallback 順序。
     *
     * 程式傳入的 models/model 優先，並保留環境變數的單模型設定相容性。
     * LLM_FALLBACK_MODELS 可用來在不改動主要模型時追加備援模型。
     */
    getConfiguredModels(config = {}) {
        const configuredModels = config.models
            || config.model
            || process.env.LLM_MODELS
            || [process.env.LLM_MODEL, process.env.LLM_FALLBACK_MODELS]
                .filter(Boolean)
                .join(',');

        const models = this.parseModels(configuredModels);
        return models.length > 0 ? models : [this.getDefaultModel()];
    }

    parseModels(models) {
        const values = Array.isArray(models) ? models : String(models || '').split(/[\n,]/);
        return [...new Set(values.map((model) => String(model).trim()).filter(Boolean))];
    }

    getDefaultBaseURL() {
        const urls = {
            'openai': 'https://llm.glsoft.ai/v1',
            'anthropic': 'https://api.anthropic.com/v1',
            'ollama': 'http://localhost:11434/v1',
            'groq': 'https://api.groq.com/openai/v1',
            'gemini': 'https://generativelanguage.googleapis.com/v1beta/openai',
            'xai': 'https://api.x.ai/v1',
            'custom': 'https://llm.glsoft.ai/v1',
            'qwen': 'https://dashscope.aliyuncs.com/api/v1'
        };
        return urls[this.provider] || 'https://llm.glsoft.ai/v1';
    }

    getDefaultModel() {
        const models = {
            'openai': 'group/talk',
            'anthropic': 'claude-sonnet-4@20250514',
            'ollama': 'llama-4-scout-17b-16e-instruct',
            'groq': 'moonshotai/kimi-k2-instruct-0905',
            'gemini': 'gemini-2.0-flash',
            'xai': 'grok-2',
            'custom': 'group/talk',
            'qwen': 'qwen-max'
        };
        return models[this.provider] || 'group/talk';
    }

    /**
     * 將奇門遁甲數據格式化為 LLM 提示詞（融入正統用神定位與主客動靜體系）
     */
    formatQimenForLLM(qimenData, purpose = '綜合', userQuestion = '', language = 'zh-tw') {
        let timePrecisionInfo = '';
        if (qimenData.basicInfo?.timePrecisionMode === 'advanced' && qimenData.timePrecision) {
            const tp = qimenData.timePrecision;
            timePrecisionInfo = `
- 時間精度模式：進階九宮拆補13分鐘法（第${tp.segment}段/共${tp.totalSegments}段，順轉${qimenData.segmentAdjustment || 0}宮）`;
        }

        let gejuSummary = '';
        if (qimenData.geju && qimenData.geju.allPatterns && qimenData.geju.allPatterns.length > 0) {
            const patternsText = qimenData.geju.allPatterns.map(p => {
                const gongKey = String(p.gong);
                const tGan = qimenData.tianPan?.[gongKey] || '';
                const dGan = qimenData.diPan?.[gongKey] || qimenData.sanQiLiuYi?.[gongKey] || '';
                const pairHint = (tGan && dGan) ? `（天盤${tGan}＋地盤${dGan}）` : '';
                return `- 【第${gongKey}宮】${pairHint}${p.name}（${p.type}）：${p.desc}`;
            }).join('\n');
            gejuSummary = `\n## ⚡ 計算所得十干克應與特殊格局\n${patternsText}\n`;
        }

        let yongshenSummary = '';
        if (qimenData.yongshen) {
            const ys = qimenData.yongshen;
            yongshenSummary = `\n## 🎯 專題用神鎖定與主客動靜 (對齊 FANzR-arch 規範)\n- 事項類別：【${ys.category || purpose}】\n- 主用神：【${ys.mainYongshen}】（落【第${ys.targetGong}宮】）\n- 輔助用神：【${ys.secondaryYongshen}】\n- 主客動靜利弊：${ys.hostGuestDynamic}\n`;
        }

        // 空亡與驛馬星計算（讓 LLM 可完整核對空亡、馬星與天地盤雙層干）
        const kongWangZhi = Array.isArray(qimenData.kongWangZhi) ? qimenData.kongWangZhi : [];
        const kongWangGong = Array.isArray(qimenData.kongWangGong) ? qimenData.kongWangGong.map(String) : [];
        const timeZhi = qimenData.siZhu?.time ? qimenData.siZhu.time.slice(1, 2) : '';
        const YIMA_BY_ZHI = {
            '申': { zhi: '寅', gong: '8' }, '子': { zhi: '寅', gong: '8' }, '辰': { zhi: '寅', gong: '8' },
            '寅': { zhi: '申', gong: '2' }, '午': { zhi: '申', gong: '2' }, '戌': { zhi: '申', gong: '2' },
            '巳': { zhi: '亥', gong: '6' }, '酉': { zhi: '亥', gong: '6' }, '丑': { zhi: '亥', gong: '6' },
            '亥': { zhi: '巳', gong: '4' }, '卯': { zhi: '巳', gong: '4' }, '未': { zhi: '巳', gong: '4' }
        };
        const yimaInfo = YIMA_BY_ZHI[timeZhi] || null;
        const kongWangLine = kongWangZhi.length > 0
            ? `\n- 旬空（空亡）：${kongWangZhi.join('、')}（空亡宮位：${kongWangGong.map(g => `第${g}宮`).join('、') || '無'}）`
            : '';
        const yimaLine = yimaInfo
            ? `\n- 驛馬星（馬星）：${yimaInfo.zhi}（落【第${yimaInfo.gong}宮】）`
            : '';

        const prompt = `你是一位精通奇門遁甲的國學堪輿宗師。請依據以下排盤數據與「用神取用規則」進行深度的專業解盤：

## 🧭 排盤基本資訊
- 占問時間：${qimenData.basicInfo?.date || ''} ${qimenData.basicInfo?.time || ''}（農曆：${qimenData.basicInfo?.lunarDate || ''}）
- 四柱干支：${qimenData.siZhu ? `${qimenData.siZhu.year} ${qimenData.siZhu.month} ${qimenData.siZhu.day} ${qimenData.siZhu.time}` : ''}${timePrecisionInfo}
- 局數立極：${qimenData.juShu?.fullName || ''}（旬首：${qimenData.xunShou || ''}）
- 直符天星：${qimenData.zhiFuXing || ''}（落【${qimenData.zhiFuGong || ''}】宮）
- 直使人門：${qimenData.zhiShiMen || ''}（落【${qimenData.zhiShiGong || ''}】宮）${kongWangLine}${yimaLine}
${yongshenSummary}
## 🏛️ 九宮全局分佈（含天盤干、地盤干、空亡與馬星標記）
${this.formatJiuGongForLLM(qimenData, { kongWangGong, yimaGong: yimaInfo?.gong || null })}
${gejuSummary}
## 🎯 求測事項與問題
- 占問類別：【${purpose}】
- 具體提問：【${userQuestion || '請全面剖析當前局象、用神落宮、主客關係與吉凶決策建議'}】

## 📜 宗師解盤結構要求
請嚴格使用${language === 'zh-cn' ? '簡體中文（简体中文）' : '繁體中文'}、以結構清晰的 Markdown 格式進行詳盡剖析：
1. **【主用神鎖定與落宮剖析】**：
   - 根據事項類型鎖定主用神（如求財看生門與甲子戊、工作看開門與值符、感情看乙庚六合、考試看景門天輔等）。
   - 分析用神落宮之五行旺衰、是否空亡、入墓、擊刑或得奇得使。
2. **【星·門·神·儀與十干克應格局】**：
   - 解析主用神宮與日干、時干落宮的天盤三奇六儀、地盤奇儀、八門吉凶、九星得令、八神庇護及形成的經典吉凶格局。
3. **【主客動靜與利弊辨析】**：
   - 辨析當前局勢「利主（宜靜守等待）」還是「利客（宜主動作為）」；誰掌握局勢主導權。
4. **【吉方時機與破局策略】**：
   - 指明全盤最佳生氣方位、避忌凶方（如五黃、死門、刑衝方位），以及具體的應期節點。
5. **【🎯 直面解答 · 一句提醒與決策錦囊】**（⚠️ 核心重點：直面問題）：
   - **正面回答提問**：完全脫離術數名詞與黑話，用通俗直白的大白話直接正面回答求測者提出的具體問題【${userQuestion || '整體運勢與決策建議'}】（給出明確的吉凶傾向、成敗利弊、適合或不適合的明確結論）。
   - **一句核心提醒**：提煉一句簡潔有力的行動箴言（「一句提醒·照見當下」）。
   - **現實行動建議**：給出 2~3 項具體可落地的現實生活行動步驟，理性客觀，強調事在人為。`;

        return prompt;
    }

    /**
     * 將梅花易數資料格式化為 LLM 提示詞（五卦全息、動爻爻辭、四季旺衰與應期）
     */
    formatMeihuaForLLM(meihuaData, purpose = '綜合', userQuestion = '', language = 'zh-tw') {
        const BAGUA_NATURE_MAP = { '乾': '天', '兌': '澤', '離': '火', '震': '雷', '巽': '風', '坎': '水', '艮': '山', '坤': '地' };
        const dongYaoInfo = meihuaData.dongYaoInfo || meihuaData.bengua?.dongYaoInfo;
        const timing = meihuaData.timing;
        const langLabel = language === 'zh-cn' ? '簡體中文' : '繁體中文';

        const solarTimeText = meihuaData.solar
            ? (meihuaData.solar.minute !== undefined && meihuaData.solar.minute !== null
                ? `${meihuaData.solar.year}-${String(meihuaData.solar.month).padStart(2, '0')}-${String(meihuaData.solar.day).padStart(2, '0')} ${String(meihuaData.solar.hour).padStart(2, '0')}:${String(meihuaData.solar.minute).padStart(2, '0')}`
                : `${meihuaData.solar.year}-${String(meihuaData.solar.month).padStart(2, '0')}-${String(meihuaData.solar.day).padStart(2, '0')} ${String(meihuaData.solar.hour).padStart(2, '0')}時`)
            : '未提供';

        const methodDetail = meihuaData.method === 'time'
            ? `時間起卦（國曆：${solarTimeText}；年支數 ${meihuaData.calculations?.yearBranchNum || meihuaData.calculations?.yearSum || ''}、上數 ${meihuaData.calculations?.upperSum || ''}、下數 ${meihuaData.calculations?.lowerSum || ''}）`
            : meihuaData.method === 'text'
                ? `漢字報字起卦（「${meihuaData.text}」，共 ${meihuaData.charCount || ''} 字，康熙總筆畫 ${meihuaData.totalStrokes || ''} 畫）`
                : `數字起卦（輸入數字：${meihuaData.numbers ? [meihuaData.numbers.num1, meihuaData.numbers.num2, meihuaData.numbers.num3].filter((v) => v !== null && v !== undefined).join('、') : '未提供'}）`;

        const textsSummary = meihuaData.texts
            ? `\n## 📖 經典卦辭參考\n- 本卦卦辭：${meihuaData.texts.bengua?.guaci || '無'}\n- 互卦卦辭：${meihuaData.texts.hugua?.guaci || '無'}\n- 變卦卦辭：${meihuaData.texts.biangua?.guaci || '無'}\n`
            : '';

        const tiNature = meihuaData.tigua?.nature || BAGUA_NATURE_MAP[meihuaData.tigua?.name] || '';
        const yongNature = meihuaData.yonggua?.nature || BAGUA_NATURE_MAP[meihuaData.yonggua?.name] || '';

        const prompt = `你是一位精通邵雍《梅花易數》與《易經》象數理占的易學大師。請依據以下起卦數據進行「本、互、變、錯、綜」五卦全息解讀：

## 🔮 起卦資訊
- 起卦方式：${methodDetail}
- 農曆時間：${meihuaData.lunar ? `${meihuaData.lunar.year}年${meihuaData.lunar.month}月${meihuaData.lunar.day}日 ${meihuaData.shichen?.name || ''}時` : '未提供'}

## ☯️ 五卦全息盤面
1. **本卦（現狀基礎）**：第 ${meihuaData.bengua?.num} 卦【${meihuaData.bengua?.name} ${meihuaData.bengua?.symbol || ''}】（上${meihuaData.bengua?.upperGua?.name}下${meihuaData.bengua?.lowerGua?.name}）
   - **動爻**：第【${meihuaData.bengua?.dongYao}】爻生變
   - **動爻爻辭**：${dongYaoInfo ? `${dongYaoInfo.yaoName ? `${dongYaoInfo.yaoName}：` : ''}「${dongYaoInfo.text}」—— 白話：${dongYaoInfo.vernacular}` : '無'}
2. **互卦（過程演變）**：第 ${meihuaData.hugua?.num} 卦【${meihuaData.hugua?.name} ${meihuaData.hugua?.symbol || ''}】
3. **變卦（最終趨勢）**：第 ${meihuaData.biangua?.num} 卦【${meihuaData.biangua?.name} ${meihuaData.biangua?.symbol || ''}】
4. **錯卦（對立盲點/危機）**：第 ${meihuaData.cuogua?.num} 卦【${meihuaData.cuogua?.name} ${meihuaData.cuogua?.symbol || ''}】
5. **綜卦（換位思考/顛倒視角）**：第 ${meihuaData.zonggua?.num} 卦【${meihuaData.zonggua?.name} ${meihuaData.zonggua?.symbol || ''}】
${textsSummary}

## ⚖️ 體用五行與四季得時
- **體卦（自身）**：${meihuaData.tigua?.name}（屬${meihuaData.tigua?.element}${tiNature ? ` · 象${tiNature}` : ''}）
- **用卦（事態/對方）**：${meihuaData.yonggua?.name}（屬${meihuaData.yonggua?.element}${yongNature ? ` · 象${yongNature}` : ''}）
- **體用生剋**：${meihuaData.wuxing?.relation}（判定：${meihuaData.wuxing?.judgement}）
- **四季旺衰**：${meihuaData.wuxing?.tiStatus || ''}，${meihuaData.wuxing?.yongStatus || ''}
- **生剋斷語**：${meihuaData.wuxing?.detail || ''}

## 🎯 求測事項與提問
- 分析目的：【${purpose}】
- 使用者問題：【${userQuestion || '請進行全盤卦象象意剖析、體用生剋、吉凶應期與行動指引'}】

## 📜 大師解卦結構要求
請使用${langLabel}、以結構分明的 Markdown 格式開示：
1. **【卦象象意與核心意境】**：解析本卦卦名、卦德與當前處境，結合互卦說明事情中間發展過程，以變卦點出最終走向。
2. **【體用生剋與四季旺相評定】**：剖析自身（體卦）實力是否得令，外在（用卦）是生助、耗洩還是克制，推演事情阻力與助力。
3. **【動爻爻辭之微言大義】**：重點解讀動爻爻辭對目前關鍵節點的警示或轉機。
4. **【錯綜透鏡：盲點與逆向思考】**：透過錯卦揭示容易忽略的反向危機，透過綜卦站在對立面或長遠視角審視。
5. **【🎯 直面解答 · 一句提醒與應期方針】**（⚠️ 核心重點：直面問題）：
   - **正面回答提問**：完全脫離卦理術語，用通俗白話直接回應使用者問題【${userQuestion || '全盤卦象象意與指引'}】，明確點出當前局勢的最終傾向（成事機率、順逆判定、是進是退）。
   - **一句核心提醒**：給出一句洞察當下關鍵的一句提醒（照見當下）。
   - **應期與具體行動方針**：參考先天八卦數（${timing?.timingDesc || ''}），指明關鍵轉機/應驗時機，並條列 2~3 項本週現實可落地的應對策略。`;

        return prompt;
    }

    /**
     * 格式化九宮資訊（完整呈現天盤干、地盤干、空亡與馬星狀態）
     */
    formatJiuGongForLLM(qimenData, meta = {}) {
        if (!qimenData.jiuGongAnalysis) return '';
        const kongWangSet = new Set((meta.kongWangGong || qimenData.kongWangGong || []).map(String));
        const yimaGong = meta.yimaGong ? String(meta.yimaGong) : null;
        
        let gongInfo = '';
        for (let i = 1; i <= 9; i++) {
            const key = String(i);
            const gong = qimenData.jiuGongAnalysis[i];
            if (gong) {
                const tianGan = qimenData.tianPan?.[key] || '';
                const diGan = qimenData.diPan?.[key] || qimenData.sanQiLiuYi?.[key] || '';
                const tags = [];
                if (kongWangSet.has(key)) tags.push('空亡');
                if (yimaGong === key) tags.push('馬星');
                const tagStr = tags.length > 0 ? `【${tags.join('・')}】` : '';
                gongInfo += `${i}宮（${gong.gongName}）${tagStr}：
- 方位：${gong.direction}
- 九星：${gong.xing}${gong.xingAlias ? `(${gong.xingAlias})` : ''}
- 八門：${gong.men || ''}
- 八神：${gong.shen || ''}
- 天盤干：${tianGan || diGan}
- 地盤干：${diGan}
- 吉凶：${gong.jiXiongText || '平'}
${gong.explain ? `- 解釋：${gong.explain}` : ''}

`;
            }
        }
        return gongInfo;
    }

    /**
     * 調用 LLM 進行解盤
     */
    async analyzeQimen(qimenData, options = {}) {
        const { purpose = '綜合', userQuestion = '', conversationHistory = [], language = 'zh-tw' } = options;
        
        try {
            let prompt = this.formatQimenForLLM(qimenData, purpose, userQuestion, language);
            let systemMessage = null;
            if (language === 'zh-cn') {
                systemMessage = '你是精通奇門遁甲與現代決策諮詢的專業顧問，請全程使用簡體中文（简体中文）回覆。';
            }
            const response = await this.callLLMWithHistory(prompt, conversationHistory, systemMessage);
            
            // 從回應物件中提取內容（相容舊版字串格式和新版物件格式）
            let analysisText = '';
            let finishReason = null;
            
            if (typeof response === 'string') {
                // 相容舊版：直接返回字串的情況
                analysisText = response;
            } else if (response && typeof response === 'object') {
                // 新版：返回物件 { content, finishReason }
                analysisText = response.content || '';
                finishReason = response.finishReason || null;
            }
            
            // 如果分析結果為空，視為失敗
            if (!analysisText || !analysisText.trim()) {
                console.error('LLM 返回空內容');
                return {
                    success: false,
                    error: 'AI 返回空白內容',
                    fallback: this.getFallbackAnalysis(qimenData)
                };
            }
            
            const isTruncated = finishReason === 'length';
            
            return {
                success: true,
                analysis: isTruncated 
                    ? `${analysisText}\n\n[系統提示] AI 回應達到長度上限，若想獲得更完整的內容，請再試一次或縮短問題描述。`
                    : analysisText,
                timestamp: new Date().toISOString(),
                provider: this.provider,
                model: response.model || this.model,
                finishReason: finishReason,
                truncated: isTruncated
            };
        } catch (error) {
            console.error('LLM 解盤失敗:', error?.message || error);
            return {
                success: false,
                error: error.message,
                fallback: this.getFallbackAnalysis(qimenData)
            };
        }
    }

    /**
     * 調用 LLM API（不帶歷史）
     */
    async callLLM(prompt) {
        return this.callWithModelFallback((model) => {
            const headers = this.getHeaders();
            const payload = this.buildPayload(prompt, model);
            const requestOptions = { headers, timeout: 30000, maxRedirects: 0 };
            if (this.httpAgent) requestOptions.httpAgent = this.httpAgent;
            if (this.httpsAgent) requestOptions.httpsAgent = this.httpsAgent;

            return axios.post(
                this.getEndpoint(),
                payload,
                requestOptions
            ).then((response) => this.extractResponse(response.data));
        });
    }

    /**
     * 調用 LLM API（帶對話歷史，支援續問）
     */
    async callLLMWithHistory(prompt, conversationHistory = [], systemMessage = null) {
        return this.callWithModelFallback((model) => {
            const headers = this.getHeaders();
            const payload = this.buildPayloadWithHistory(prompt, conversationHistory, systemMessage, model);
            const requestOptions = { headers, timeout: 60000, maxRedirects: 0 };  // 續問可能需要更長時間
            if (this.httpAgent) requestOptions.httpAgent = this.httpAgent;
            if (this.httpsAgent) requestOptions.httpsAgent = this.httpsAgent;

            return axios.post(
                this.getEndpoint(),
                payload,
                requestOptions
            ).then((response) => this.extractResponse(response.data));
        });
    }

    /**
     * 流式調用 LLM API（帶對話歷史，支援 SSE 逐字回傳與失敗前模型備援）
     */
    async streamLLMWithHistory(prompt, conversationHistory = [], systemMessage = null, callbacks = {}) {
        const { onDelta, signal, timeoutMs = 120000 } = callbacks || {};
        let lastError;

        for (const model of this.models) {
            let emittedAnyToken = false;
            try {
                const headers = this.getHeaders({ stream: true });
                const payload = this.buildPayloadWithHistory(prompt, conversationHistory, systemMessage, model, { stream: true });
                const requestOptions = {
                    headers,
                    timeout: timeoutMs,
                    maxRedirects: 0,
                    responseType: 'stream'
                };
                if (signal) requestOptions.signal = signal;
                if (this.httpAgent) requestOptions.httpAgent = this.httpAgent;
                if (this.httpsAgent) requestOptions.httpsAgent = this.httpsAgent;

                const response = await axios.post(this.getEndpoint(), payload, requestOptions);

                // 相容非流式回應或測試 mock 直接回傳 JSON（包含真實 HTTP application/json stream）
                const respContentType = String(response?.headers?.['content-type'] || '').toLowerCase();
                if (!response?.data || typeof response.data.on !== 'function' || respContentType.includes('application/json')) {
                    let jsonData = response?.data;
                    if (jsonData && typeof jsonData.on === 'function') {
                        jsonData = await this.readJsonStream(jsonData, signal);
                    }
                    const extracted = this.extractResponse(jsonData || {});
                    if (!extracted.content || !extracted.content.trim()) {
                        throw new Error(`模型 ${model} 回傳空白內容`);
                    }
                    if (typeof onDelta === 'function') {
                        onDelta(extracted.content, extracted.content);
                    }
                    return { ...extracted, model };
                }

                const result = await this.consumeSseStream(response.data, {
                    signal,
                    timeoutMs,
                    onDelta: (delta, accumulated) => {
                        if (delta) emittedAnyToken = true;
                        if (typeof onDelta === 'function') onDelta(delta, accumulated);
                    }
                });

                const cleaned = this.cleanHtmlTags(result.rawContent);
                if (!cleaned || !cleaned.trim()) {
                    throw new Error(`模型 ${model} 回傳空白內容`);
                }

                return {
                    content: cleaned,
                    finishReason: result.finishReason || null,
                    model
                };
            } catch (error) {
                if (signal?.aborted || error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
                    throw error;
                }
                lastError = error;
                console.warn(`LLM 流式模型 ${model} 呼叫失敗:`, error.message);
                // 若已經吐出部分內容給前端，停止切換模型以免文字錯亂接續
                if (emittedAnyToken) {
                    throw error;
                }
            }
        }

        throw lastError || new Error('沒有可用的 LLM 模型');
    }

    /**
     * 安全讀取非串流 application/json 回應（限制最大 512KB）
     */
    readJsonStream(stream, signal, maxBytes = 512 * 1024) {
        return new Promise((resolve, reject) => {
            const chunks = [];
            let totalBytes = 0;
            let settled = false;

            const onAbort = () => {
                if (typeof stream.destroy === 'function') stream.destroy();
                if (!settled) {
                    settled = true;
                    const err = new Error('Stream aborted');
                    err.name = 'CanceledError';
                    reject(err);
                }
            };
            if (signal) {
                if (signal.aborted) return onAbort();
                signal.addEventListener('abort', onAbort, { once: true });
            }
            const cleanup = () => {
                if (signal) signal.removeEventListener('abort', onAbort);
            };

            stream.on('data', (chunk) => {
                if (settled) return;
                const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8');
                totalBytes += buf.length;
                if (totalBytes > maxBytes) {
                    settled = true;
                    cleanup();
                    if (typeof stream.destroy === 'function') stream.destroy();
                    reject(new Error('LLM JSON 回應超過大小上限'));
                    return;
                }
                chunks.push(buf);
            });
            stream.on('end', () => {
                if (settled) return;
                settled = true;
                cleanup();
                try {
                    resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
                } catch (err) {
                    reject(new Error(`LLM JSON 解析失敗: ${err.message}`));
                }
            });
            stream.on('error', (err) => {
                if (settled) return;
                settled = true;
                cleanup();
                reject(err);
            });
        });
    }

    /**
     * 解析上游 SSE Readable stream，安全處理 UTF-8 多位元組切片、總逾時與記憶體上限
     */
    consumeSseStream(stream, { signal, onDelta, timeoutMs = 120000 } = {}) {
        const MAX_LINE_BYTES = 256 * 1024;
        const MAX_STREAM_BYTES = 512 * 1024;

        return new Promise((resolve, reject) => {
            const decoder = new StringDecoder('utf8');
            let buffer = '';
            let rawContent = '';
            let totalContentBytes = 0;
            let finishReason = null;
            let sawDone = false;
            let settled = false;
            let deadlineTimer = null;

            const cleanup = () => {
                if (deadlineTimer) {
                    clearTimeout(deadlineTimer);
                    deadlineTimer = null;
                }
                if (signal && onAbort) {
                    signal.removeEventListener('abort', onAbort);
                }
            };

            const finish = (err, value) => {
                if (settled) return;
                settled = true;
                cleanup();
                if (err && typeof stream.destroy === 'function') {
                    try { stream.destroy(); } catch {}
                }
                if (err) reject(err);
                else resolve(value);
            };

            const onAbort = () => {
                const abortErr = new Error('Stream aborted');
                abortErr.name = 'CanceledError';
                finish(abortErr);
            };

            if (signal) {
                if (signal.aborted) {
                    onAbort();
                    return;
                }
                signal.addEventListener('abort', onAbort, { once: true });
            }

            if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
                deadlineTimer = setTimeout(() => {
                    finish(new Error('LLM 串流回應逾時，請稍後再試'));
                }, timeoutMs);
            }

            const processLine = (line) => {
                if (settled) return;
                const trimmed = line.trim();
                if (!trimmed || trimmed.startsWith(':')) return;
                if (!trimmed.startsWith('data:')) return;
                const dataStr = trimmed.slice(5).trim();
                if (!dataStr) return;
                if (dataStr === '[DONE]') {
                    sawDone = true;
                    return;
                }

                const evt = this.extractStreamEvent(dataStr);
                if (!evt) return;
                if (evt.error) {
                    finish(new Error(evt.error));
                    return;
                }
                if (evt.done) {
                    sawDone = true;
                }
                if (evt.finishReason) {
                    finishReason = evt.finishReason;
                }
                if (typeof evt.delta === 'string' && evt.delta.length > 0) {
                    totalContentBytes += Buffer.byteLength(evt.delta, 'utf8');
                    if (totalContentBytes > MAX_STREAM_BYTES) {
                        finish(new Error('LLM 串流輸出超過安全長度上限'));
                        return;
                    }
                    rawContent += evt.delta;
                    if (typeof onDelta === 'function') {
                        onDelta(evt.delta, rawContent);
                    }
                }
            };

            stream.on('data', (chunk) => {
                if (settled) return;
                try {
                    const str = typeof chunk === 'string' ? chunk : decoder.write(chunk);
                    buffer += str;
                    if (Buffer.byteLength(buffer, 'utf8') > MAX_LINE_BYTES) {
                        finish(new Error('LLM 串流單行資料過大'));
                        return;
                    }
                    let nlIdx = buffer.indexOf('\n');
                    while (nlIdx !== -1 && !settled) {
                        const line = buffer.slice(0, nlIdx);
                        buffer = buffer.slice(nlIdx + 1);
                        processLine(line);
                        nlIdx = buffer.indexOf('\n');
                    }
                } catch (err) {
                    finish(err);
                }
            });

            stream.on('end', () => {
                if (settled) return;
                try {
                    buffer += decoder.end();
                    if (buffer) {
                        for (const tailLine of buffer.split(/\r?\n/)) {
                            processLine(tailLine);
                            if (settled) return;
                        }
                    }
                    if (!sawDone && !finishReason) {
                        finish(new Error('上游串流連線提前中斷，回應未完整接收'));
                        return;
                    }
                    finish(null, { rawContent, finishReason });
                } catch (err) {
                    finish(err);
                }
            });

            stream.on('error', (err) => {
                finish(err);
            });
        });
    }

    extractStreamEvent(dataStr) {
        let parsed;
        try {
            parsed = JSON.parse(dataStr);
        } catch {
            return null;
        }
        if (!parsed || typeof parsed !== 'object') return null;

        if (parsed.error) {
            const msg = typeof parsed.error === 'string'
                ? parsed.error
                : (typeof parsed.error?.message === 'string' ? parsed.error.message : '上游串流回傳錯誤');
            return { error: msg };
        }
        if (parsed.type === 'error') {
            const msg = typeof parsed.message === 'string' ? parsed.message : '上游串流回傳錯誤';
            return { error: msg };
        }

        switch (this.provider) {
            case 'anthropic': {
                if (parsed.type === 'content_block_delta' && parsed.delta?.type === 'text_delta') {
                    const text = typeof parsed.delta.text === 'string' ? parsed.delta.text : '';
                    return { delta: text, finishReason: null };
                }
                if (parsed.type === 'message_delta') {
                    const stopReason = typeof parsed.delta?.stop_reason === 'string' ? parsed.delta.stop_reason : null;
                    return { delta: '', finishReason: stopReason };
                }
                if (parsed.type === 'message_stop') {
                    return { delta: '', finishReason: null, done: true };
                }
                return null;
            }
            case 'qwen': {
                const text = typeof parsed.output?.text === 'string' ? parsed.output.text : '';
                const finishReason = typeof parsed.output?.finish_reason === 'string' ? parsed.output.finish_reason : null;
                return { delta: text, finishReason };
            }
            default: {
                const choice = parsed.choices?.[0];
                if (!choice) return null;
                const delta = typeof choice.delta?.content === 'string'
                    ? choice.delta.content
                    : '';
                const finishReason = typeof choice.finish_reason === 'string' ? choice.finish_reason : null;
                return { delta, finishReason };
            }
        }
    }

    /**
     * 依序嘗試模型。所有模型都失敗時，將最後一次錯誤交給上層處理，
     * 由 analyzeQimen/analyzeMeihua 使用既有的本地備用分析。
     */
    async callWithModelFallback(operation) {
        let lastError;

        for (const model of this.models) {
            try {
                const response = await operation(model);
                const content = typeof response === 'string' ? response : response?.content;

                if (!content || !content.trim()) {
                    throw new Error(`模型 ${model} 回傳空白內容`);
                }

                return typeof response === 'object'
                    ? { ...response, model }
                    : { content: response, model };
            } catch (error) {
                lastError = error;
                console.warn(`LLM 模型 ${model} 呼叫失敗，嘗試下一個模型:`, error.message);
            }
        }

        throw lastError || new Error('沒有可用的 LLM 模型');
    }

    getHeaders(options = {}) {
        const headers = {
            'Content-Type': 'application/json'
        };

        switch (this.provider) {
            case 'openai':
            case 'ollama':
            case 'groq':
            case 'gemini':
            case 'xai':
            case 'custom':
                headers['Authorization'] = `Bearer ${this.apiKey}`;
                break;
            case 'anthropic':
                headers['x-api-key'] = this.apiKey;
                headers['anthropic-version'] = '2023-06-01';
                break;
            case 'qwen':
                headers['Authorization'] = `Bearer ${this.apiKey}`;
                if (options.stream) {
                    headers['X-DashScope-SSE'] = 'enable';
                }
                break;
        }

        if (options.stream) {
            headers['Accept'] = 'text/event-stream';
        }

        return headers;
    }

    buildPayload(prompt, model = this.model, options = {}) {
        const basePayload = {
            max_tokens: this.maxTokens,
            temperature: this.temperature
        };

        switch (this.provider) {
            case 'openai':
            case 'ollama':
            case 'groq':
            case 'gemini':
            case 'xai':
            case 'custom':
                return {
                    ...basePayload,
                    model,
                    ...(options.stream ? { stream: true } : {}),
                    messages: [
                        {
                            role: 'user',
                            content: prompt
                        }
                    ]
                };
            case 'anthropic':
                return {
                    ...basePayload,
                    model,
                    ...(options.stream ? { stream: true } : {}),
                    messages: [
                        {
                            role: 'user',
                            content: prompt
                        }
                    ]
                };
            case 'qwen':
                return {
                    ...basePayload,
                    model,
                    ...(options.stream ? { parameters: { incremental_output: true } } : {}),
                    input: {
                        messages: [
                            {
                                role: 'user',
                                content: prompt
                            }
                        ]
                    }
                };
        }
    }

    /**
     * 構建帶對話歷史的 payload（支援續問）
     */
    buildPayloadWithHistory(prompt, conversationHistory = [], systemMessageOverride = null, model = this.model, options = {}) {
        const basePayload = {
            max_tokens: this.maxTokens,
            temperature: this.temperature
        };

        // 系統提示詞
        const systemMessage = {
            role: 'system',
            content: systemMessageOverride || '你是一位精通奇門遁甲(茅山派)的大師。用戶會基於一個奇門盤向你提問，你需要根據盤面資訊給出專業、具體的解答。請用繁體中文回答，前面保留正統術數推演，最後一段必須用通俗白話直接正面回答用戶的具體問題，語言通俗易懂，給出明確結論與行動建議。如果用戶在續問，請記住之前的對話脈絡。'
        };

        // 構建訊息陣列
        let messages = [systemMessage];
        
        // 加入對話歷史（嚴格校驗 role 與 content，僅允許 user 與 assistant，並限制總則數與總字數防止 token drain）
        if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
            const MAX_HISTORY_MESSAGES = 20;
            const MAX_HISTORY_CHARS = 24000;
            const filtered = conversationHistory
                .filter(msg => msg && (msg.role === 'user' || msg.role === 'assistant') && typeof msg.content === 'string')
                .slice(-MAX_HISTORY_MESSAGES)
                .map(msg => ({
                    role: msg.role,
                    content: String(msg.content).slice(0, 4000)
                }));
            const sanitizedHistory = [];
            let totalChars = 0;
            for (let i = filtered.length - 1; i >= 0; i--) {
                const len = filtered[i].content.length;
                if (sanitizedHistory.length > 0 && totalChars + len > MAX_HISTORY_CHARS) break;
                totalChars += len;
                sanitizedHistory.unshift(filtered[i]);
            }
            if (sanitizedHistory.length > 0) {
                messages = messages.concat(sanitizedHistory);
            }
        }
        
        // 加入當前用戶問題（包含盤面資訊）
        messages.push({
            role: 'user',
            content: prompt
        });

        switch (this.provider) {
            case 'openai':
            case 'ollama':
            case 'groq':
            case 'gemini':
            case 'xai':
            case 'custom':
                return {
                    ...basePayload,
                    model,
                    ...(options.stream ? { stream: true } : {}),
                    messages: messages
                };
            case 'anthropic':
                // Anthropic 不支援 system role 在 messages 中，需要特殊處理
                return {
                    ...basePayload,
                    model,
                    ...(options.stream ? { stream: true } : {}),
                    system: systemMessage.content,
                    messages: messages.filter(m => m.role !== 'system')
                };
            case 'qwen':
                return {
                    ...basePayload,
                    model,
                    ...(options.stream ? { parameters: { incremental_output: true } } : {}),
                    input: {
                        messages: messages
                    }
                };
        }
    }

    /**
     * 共用流式分析執行器（供奇門、梅花、專題服務與紫微專項共用）
     */
    async streamAnalysisFromPrompt({ prompt, systemMessage = null, conversationHistory = [], fallback = '' }, callbacks = {}) {
        try {
            const response = await this.streamLLMWithHistory(prompt, conversationHistory, systemMessage, callbacks);
            const analysisText = typeof response === 'string' ? response : response?.content || '';
            const finishReason = typeof response === 'object' ? response.finishReason || null : null;

            if (!analysisText || !analysisText.trim()) {
                return { success: false, error: 'AI 返回空白內容', fallback };
            }

            const truncated = finishReason === 'length';
            const finalText = truncated
                ? `${analysisText}\n\n[系統提示] AI 回應達到長度上限，若想獲得更完整的內容，請再試一次或縮短問題描述。`
                : analysisText;

            return {
                success: true,
                analysis: finalText,
                timestamp: new Date().toISOString(),
                provider: this.provider,
                model: response?.model || this.model,
                finishReason,
                truncated
            };
        } catch (error) {
            if (error?.name !== 'CanceledError' && error?.code !== 'ERR_CANCELED') {
                console.error('LLM 流式解盤失敗:', error?.message || error);
            }
            return {
                success: false,
                error: error.message,
                fallback
            };
        }
    }

    async streamQimen(qimenData, options = {}, callbacks = {}) {
        const { purpose = '綜合', userQuestion = '', conversationHistory = [], language = 'zh-tw' } = options;
        let prompt = this.formatQimenForLLM(qimenData, purpose, userQuestion, language);
        let systemMessage = null;
        if (language === 'zh-cn') {
            systemMessage = '你是精通奇門遁甲與現代決策諮詢的專業顧問，請全程使用簡體中文（简体中文）回覆。';
        }
        return this.streamAnalysisFromPrompt({
            prompt,
            systemMessage,
            conversationHistory,
            fallback: this.getFallbackAnalysis(qimenData)
        }, callbacks);
    }

    async streamMeihua(meihuaData, options = {}, callbacks = {}) {
        const { purpose = '綜合', userQuestion = '', conversationHistory = [], language = 'zh-tw' } = options;
        const prompt = this.formatMeihuaForLLM(meihuaData, purpose, userQuestion, language);
        const langLabel = language === 'zh-cn' ? '簡體中文' : '繁體中文';
        const systemMessage = `你是一位精通梅花易數的大師。用戶會基於卦象向你提問，你需要根據卦象、體用、生克關係、卦辭爻辭給出具體解答。請用${langLabel}回答，前面保留正統卦象推演，最後一段必須用通俗白話直接正面回答用戶問題，給出明確結論與行動方針。`;
        return this.streamAnalysisFromPrompt({
            prompt,
            systemMessage,
            conversationHistory,
            fallback: this.getMeihuaFallbackAnalysis(meihuaData)
        }, callbacks);
    }

    async streamService(serviceKey, data, options = {}, callbacks = {}) {
        const profile = SERVICE_PROFILES[serviceKey];
        if (!profile) {
            return { success: false, error: `不支援的服務：${serviceKey}`, fallback: '' };
        }
        const {
            purpose = '綜合',
            userQuestion = '',
            conversationHistory = [],
            language = 'zh-tw'
        } = options;
        const { prompt, systemMessage } = this.formatServiceForLLM(serviceKey, data, purpose, userQuestion, language);
        return this.streamAnalysisFromPrompt({
            prompt,
            systemMessage,
            conversationHistory,
            fallback: this.getServiceFallback(serviceKey, data)
        }, callbacks);
    }

    /**
     * 梅花易數解卦
     */
    async analyzeMeihua(meihuaData, options = {}) {
        const { purpose = '綜合', userQuestion = '', conversationHistory = [], language = 'zh-tw' } = options;

        try {
            const prompt = this.formatMeihuaForLLM(meihuaData, purpose, userQuestion, language);
            const langLabel = language === 'zh-cn' ? '簡體中文' : '繁體中文';
            const systemMessage = `你是一位精通梅花易數的大師。用戶會基於卦象向你提問，你需要根據卦象、體用、生克關係、卦辭爻辭給出具體解答。請用${langLabel}回答，前面保留正統卦象推演，最後一段必須用通俗白話直接正面回答用戶問題，給出明確結論與行動方針。`;
            const response = await this.callLLMWithHistory(prompt, conversationHistory, systemMessage);

            let analysisText = '';
            let finishReason = null;

            if (typeof response === 'string') {
                analysisText = response;
            } else if (response && typeof response === 'object') {
                analysisText = response.content || '';
                finishReason = response.finishReason || null;
            }

            if (!analysisText || !analysisText.trim()) {
                return {
                    success: false,
                    error: 'AI 返回空白內容',
                    fallback: this.getMeihuaFallbackAnalysis(meihuaData)
                };
            }

            const isTruncated = finishReason === 'length';

            return {
                success: true,
                analysis: isTruncated
                    ? `${analysisText}\n\n[系統提示] AI 回應達到長度上限，若想獲得更完整的內容，請再試一次或縮短問題描述。`
                    : analysisText,
                timestamp: new Date().toISOString(),
                provider: this.provider,
                model: response.model || this.model,
                finishReason,
                truncated: isTruncated
            };
        } catch (error) {
            console.error('LLM 梅花易數分析失敗:', error?.message || error);
            return {
                success: false,
                error: error.message,
                fallback: this.getMeihuaFallbackAnalysis(meihuaData)
            };
        }
    }

    /**
     * 分析塔羅、風水、生辰八字與姻緣等專題服務。
     */
    async analyzeService(serviceKey, data, options = {}) {
        const profile = SERVICE_PROFILES[serviceKey];
        if (!profile) {
            return { success: false, error: `不支援的服務：${serviceKey}`, fallback: '' };
        }

        const {
            purpose = '綜合',
            userQuestion = '',
            conversationHistory = [],
            language = 'zh-tw'
        } = options;

        const { prompt, systemMessage } = this.formatServiceForLLM(serviceKey, data, purpose, userQuestion, language);

        try {
            const response = await this.callLLMWithHistory(prompt, conversationHistory, systemMessage);
            const analysisText = typeof response === 'string' ? response : response?.content || '';
            const finishReason = typeof response === 'object' ? response.finishReason || null : null;
            if (!analysisText || !analysisText.trim()) {
                return { success: false, error: 'AI 返回空白內容', fallback: this.getServiceFallback(serviceKey, data) };
            }

            const truncated = finishReason === 'length';
            return {
                success: true,
                analysis: truncated
                    ? `${analysisText}\n\n[系統提示] AI 回應達到長度上限，若想獲得更完整的內容，請再試一次或縮短問題描述。`
                    : analysisText,
                timestamp: new Date().toISOString(),
                provider: this.provider,
                model: response?.model || this.model,
                finishReason,
                truncated
            };
        } catch (error) {
            console.error(`${profile.name} LLM 分析失敗:`, error.message);
            return {
                success: false,
                error: error.message,
                fallback: this.getServiceFallback(serviceKey, data)
            };
        }
    }

    async analyzeZiwei(data, options = {}) {
        return this.analyzeService('ziwei', data, options);
    }

    async analyzeZiweiDomain(data, topic = 'overview', userQuestion = '', options = {}) {
        const { generateSingleDomain } = require('./ziwei-domains');
        const domain = data.domains?.[topic] || generateSingleDomain(data, topic);
        const {
            conversationHistory = [],
            language = 'zh-tw'
        } = options;

        const systemMessage = `你是一位精通紫微斗數三合派的命理大師，深研三合派正統排盤與倪海廈《天紀》心法。
論命宗旨：傳統智慧，理性解讀；照見當下，指引行動。
要求：詳盡透徹、層次分明、引經據典，嚴禁簡略敷衍或草率收尾。`;

        const prompt = `🔮 紫微斗數【${domain.label}】（${domain.palaceName}）專題深度解讀請求：

求測者提問：【${userQuestion || `請深度剖析我的${domain.label}`}】

【本宮確定性星曜與論斷依據】
- 宮位與地支：${domain.palaceName}（${domain.palaceBranch}宮 · ${domain.ganzhi || ''}）
- 該宮大限年齡區間：${domain.dayun || '未標註'}
- 坐守主星：${(domain.majorStars || []).map((s) => `${s.name}（${s.brightness || '平'}）`).join('、') || '空宮（借對宮）'}${domain.isBorrowed ? '（本宮無主星，已借對宮主星參考）' : ''}
- 輔星與吉煞：${(domain.auxStars || []).map((s) => `${s.name}${s.sihua ? `[化${s.sihua}]` : ''}`).join('、') || '無額外輔煞星'}
- 生年四化：${(domain.sihuaList || []).join('、') || '本宮無直接四化'}
- 宮位神煞：${JSON.stringify(domain.shensha)}
- 系統定調：${domain.dingdiao}
- 星情深度論斷：${domain.coreAnalysis}
- 三方四正聯動：${domain.sanfangAnalysis}
- 理性實踐指南：${domain.practicalAdvice}
- 古籍出處依據：${domain.classicQuote}

請依據上述確定性星盤數據，為求測者撰寫一份結構嚴謹、深度詳實的專項分析報告：
1. **【${domain.label}格局核心定性】**（提煉此領域之先天基調與氣象）
2. **【宮位星情與四化吉煞深剖】**（逐一詳析坐守主星、輔星吉煞與四化之具體化合作用）
3. **【三方四正與大限行運聯動】**（分析對宮衝照、三合會聚及所對應大限運勢之牽引）
4. **【潛在瓶頸與通關心法】**（點出此領域容易遭遇之現實盲區或考驗，提供破局思維）
5. **【🎯 直面解答 · 一句提醒與行動錦囊】**（大白話直接回應求測者提問，給出明確結論、一句通透提醒與 3 條立即可行的落地建議）

請以${options.language === 'zh-cn' ? '簡體中文（简体中文）' : '繁體中文'}、專業深厚之紫微大師口吻作答！`;

        try {
            const response = await this.callLLMWithHistory(prompt, conversationHistory, systemMessage);
            const analysisText = typeof response === 'string' ? response : response?.content || '';
            const finishReason = typeof response === 'object' ? response.finishReason || null : null;
            if (!analysisText || !analysisText.trim()) {
                return { success: false, error: 'AI 返回空白內容', fallback: `${domain.dingdiao}\n\n${domain.coreAnalysis}\n\n${domain.practicalAdvice}` };
            }

            const truncated = finishReason === 'length';
            return {
                success: true,
                analysis: truncated
                    ? `${analysisText}\n\n[系統提示] AI 回應達到長度上限，若想獲得更完整的內容，請再試一次或縮短問題描述。`
                    : analysisText,
                timestamp: new Date().toISOString(),
                provider: this.provider,
                model: response?.model || this.model,
                finishReason,
                truncated
            };
        } catch (error) {
            console.error('紫微專題 LLM 分析失敗:', error.message);
            return {
                success: false,
                error: error.message,
                fallback: `${domain.dingdiao}\n\n${domain.coreAnalysis}\n\n${domain.practicalAdvice}`
            };
        }
    }

    async analyzeTarot(data, options = {}) {
        return this.analyzeService('tarot', data, options);
    }

    async analyzeFengShui(data, options = {}) {
        return this.analyzeService('fengshui', data, options);
    }

    async analyzeBazi2(data, options = {}) {
        return this.analyzeService('bazi2', data, options);
    }

    async analyzeKoreanSaju(data, options = {}) {
        return this.analyzeService('saju', data, options);
    }

    async analyzeYinyuan(data, options = {}) {
        return this.analyzeService('yinyuan', data, options);
    }

    async analyzeAnswerbook(data, options = {}) {
        return this.analyzeService('answerbook', data, options);
    }

    async analyzeLiuyao(data, options = {}) {
        return this.analyzeService('liuyao', data, options);
    }

    async analyzeWellness(data, options = {}) {
        return this.analyzeService('wellness', data, options);
    }

    formatServiceForLLM(serviceKey, data, purpose = '綜合', userQuestion = '', language = 'zh-tw') {
        const profile = SERVICE_PROFILES[serviceKey];
        if (!profile) throw new Error(`不支援的服務：${serviceKey}`);

        let result;
        if (serviceKey === 'liuyao') {
            result = this.formatLiuyaoPrompt(data, userQuestion);
        } else if (serviceKey === 'ziwei') {
            result = this.formatZiweiPrompt(data, userQuestion);
        } else if (serviceKey === 'yinyuan') {
            result = this.formatYinyuanPrompt(data, userQuestion);
        } else if (serviceKey === 'bazi2' || serviceKey === 'saju') {
            if (data.mode === 'saju' || data.mode === 'korean_saju' || data.koreanSaju || serviceKey === 'saju') {
                result = this.formatKoreanSajuPrompt(data, userQuestion);
            } else {
                result = this.formatBazi2Prompt(data, userQuestion);
            }
        } else if (serviceKey === 'fengshui') {
            result = this.formatFengShuiPrompt(data, userQuestion);
        } else if (serviceKey === 'tarot') {
            result = this.formatTarotPrompt(data, userQuestion);
        } else if (serviceKey === 'answerbook') {
            result = this.formatAnswerbookPrompt(data, userQuestion);
        } else if (serviceKey === 'wellness') {
            result = this.formatWellnessPrompt(data, userQuestion);
        } else if (serviceKey === 'nameAnalysis') {
            const systemMessage = '你是中文姓名文化解讀顧問。只根據傳入的確定性計算結果解說；不可補造缺失筆畫、五行、字義或多音字讀音。明確說明姓名數理是傳統文化參考，三字以上名字採延伸口徑，不可作人生確定預測。優先提供讀音、字義、書寫與使用情境方面可採取的建議。不得要求或重述出生資料。';
            const prompt = `使用者提問：【${userQuestion || '請提供姓名分析與命名建議'}】\n\n來源與確定性計算結果：\n${JSON.stringify(data, null, 2)}\n\n請先說明可用與缺失資料，再分項解讀，不要合成單一命運分數，最後提供可自行確認的實際建議。`;
            result = { prompt, systemMessage };
        } else {
            const langLabel = language === 'zh-cn' ? '簡體中文' : '繁體中文';
            const systemMessage = `你是一位${profile.role}。請以${langLabel}專業、清晰、富有智慧地解讀以下數據，前面給予深度專業分析，最後一段必須用通俗白話直接正面回答使用者的具體問題，給出明確結論與行動指引。`;
            const prompt = `分析目的：${purpose}\n使用者提問：【${userQuestion || '請提供整體解讀與指引'}】\n\n計算數據：\n${JSON.stringify(data, null, 2)}\n\n請依序進行深度專業分析，並在最後一段【🎯 直面解答 · 一句提醒】中以通俗白話正面回答使用者提問，給出清晰明確的結論與行動建議。`;
            result = { prompt, systemMessage };
        }

        if (language === 'zh-cn' && result) {
            result.systemMessage = `${String(result.systemMessage || '').replace(/繁體中文/g, '簡體中文（简体中文）')}\n\n【輸出語言要求】請全程使用簡體中文（简体中文）回覆。`;
            result.prompt = String(result.prompt || '').replace(/請以繁體中文/g, '請以簡體中文（简体中文）');
            result.prompt += '\n\n【輸出語言】請以簡體中文（简体中文）撰寫完整回答。';
        }

        const checklist = buildFactChecklist(serviceKey, data);
        if (checklist && checklist.facts && checklist.facts.length > 0) {
            result.prompt += `\n\n【🔒 確定性事實鎖定清單 Fact Checklist — 嚴禁篡改或虛構】\n${checklist.facts.map((f, i) => `${i + 1}. ${f}`).join('\n')}\n（請嚴格以上述系統排盤計算之確定性事實為唯一依據進行推演，不得捏造相反的干支、卦名、星曜或五行強弱。）`;
        }

        return result;
    }

    formatZiweiPrompt(data, userQuestion = '') {
        const cleanData = { ...data };
        if (cleanData.domains) delete cleanData.domains;
        if (cleanData.topics) delete cleanData.topics;

        const systemMessage = `你是一位精通紫微斗數三合派的命理大師，深研三合派安星排盤口徑、三十四古籍格局、生年四化與倪海廈《天紀》心法。
你的論命風格：
1. 嚴謹清晰、深邃宏闊、客觀平衡，兼具古籍星性深度與現代生涯、心理、情感行動指引。
2. 結構循序漸進且詳盡透徹，全面覆蓋命身格局、性格特質、事業官祿、財富求財、婚姻感情、健康狀況與大限行運，嚴禁寥寥數語簡略帶過。
3. 核心原則：命盤展現的是人生天賦潛能與磨合課題，並非絕對宿命；不做恐嚇式預測，重點在於指引行動與修為調整。
4. 最後一段必須用通俗白話直接正面回答求測者的具體問題，給予清晰明確的結論、一句核心提醒與實踐策略。`;

        const prompt = `🔮 紫微斗數深度命盤與人生運勢解析請求：

求測者提問：【${userQuestion || '請進行全盤深度命身格局、四化吉凶、三方四正、六大人生領域與生涯指引解析'}】

【系統計算之紫微命盤數據】
${JSON.stringify(cleanData, null, 2)}

請大師依據紫微斗數經典正理進行深度且詳盡之全盤透析，切勿簡略敷衍，務必覆蓋以下核心領域：
1. 【命格骨架與命身格局】（解析五行局數、命宮與身宮落宮、命主星與身主星之天賦特質、34種正統名局之成格與破格判定）
2. 【性格特質與心性模式】（深入剖析命身宮主星廟旺、吉煞輔星加會之內在性格、思維盲區與處事風格）
3. 【事業職業與職場定位】（剖析官祿宮主星、合適行業發展方向、升遷機遇與合夥經商宜忌）
4. 【財富運勢與資產配置】（剖析財帛宮進財管道、正偏財模式、田宅財庫守成能力與理財宜忌）
5. 【感情婚姻與正緣特徵】（剖析夫妻宮主星星情、正緣性格外貌畫像、感情相處磨合點與化解錦囊）
6. 【健康體質與生活調養】（剖析疾厄宮星曜與中醫五行臟腑對應、弱點防範與養生宜忌）
7. 【人際貴人與外出開拓】（剖析遷移宮與僕役宮之照會、外地開展機遇與人脈貴人運）
8. 【大限步調與當前流年提醒】（分析目前所行大限十年氣運走向與近期流年關鍵轉折）
9. 【🎯 直面解答 · 一句提醒與大師錦囊】（⚠️ 核心重點：直面問題）：
   - **正面回答求測者提問**：脫離星曜術語，用大白話直接回應求測者問題【${userQuestion || '生涯與運勢指引'}】，給予清晰明確的態勢判定與方向指引。
   - **一句核心提醒**：提煉一句賦能修心的一句提醒（照見當下）。
   - **現實行動錦囊**：提供 3 條具體行動建議、心態修養與現實決策步驟（理性客觀，強調事在人為）。

請以繁體中文、紫微大師之專業深厚透徹風格作答！`;

        return { prompt, systemMessage };
    }

    formatYinyuanPrompt(data, userQuestion = '') {
        const systemMessage = `你是一位精通中華傳統命理與情感心理學的姻緣大師，人稱「賽博月老」。你融合八字合婚、紫微斗數夫妻宮、生肖五行合沖、月老靈籤與紅線測算等術數。
你的解讀風格：
1. 溫暖通透、幽默風趣、引經據典，既有傳統文化底蘊，又具備現代情感溝通智慧。
2. 核心原則：娛樂為主，理性參考。不說宿命斷語，不製造焦慮恐慌，把凶象化為「需要注意的磨合點」與「具體經營錦囊」。
3. 全文結構清晰，使用 Markdown 格式排版，多用精美表情與條列式指引。
4. 最後一段必須直接正面回答使用者的情感提問，用大白話給出明確態勢判定與溝通建議，並附上月老專屬叮嚀（「姻緣天注定，幸福自己爭」）。`;

        const prompt = `🏮 賽博月老姻緣測算請求：

使用者想請教的問題：【${userQuestion || '請為我進行全盤深度姻緣解析與行動指引'}】

【系統計算之姻緣測算數據】
${JSON.stringify(data, null, 2)}

請月老根據上述結構化數據，為善男信女進行詳盡開示：
1. 【籤詩/格局意境品讀】（深入解構籤詩、生肖合沖、夫妻宮主星或八字合婚之象徵意義）
2. 【核心特質與相處默契】（剖析雙方吸引力來源、正緣特徵或命盤情感格局）
3. 【潛在挑戰與通關錦囊】（點出可能面臨的摩擦與具體、可落地的溝通化解方案）
4. 【時機節點與開運行動】（指引近期桃花吉方、最佳行動時機或提升個人魅力之法）
5. 【🎯 直面解答 · 一句提醒與月老寄語】（⚠️ 核心重點：直面問題）：
   - **正面回答使用者提問**：用親切白話直接回應使用者提問【${userQuestion || '姻緣解析與行動指引'}】，不打太極，給出明確的情感態勢判定與實用建議。
   - **一句核心提醒**：提煉一句通透溫暖的一句提醒。
   - **月老寄語與具體行動**：具體可行的相處/追求建議，結尾附上月老叮嚀（「姻緣天注定，幸福自己爭」）。

請直接以繁體中文、賽博月老的口吻親切開示！`;

        return { prompt, systemMessage };
    }

    formatBazi2Prompt(data, userQuestion = '') {
        const systemMessage = `你是一位精通子平八字命理的命理宗師，熟讀《窮通寶鑑》《三命通會》《滴天髓》《淵海子平》《子平真詮》《千里命稿》等九大經典典籍。
你的論命風格：
1. 嚴謹專業、引經據典（如引用《窮通寶鑑》調候原則、《子平真詮》格局成敗、《滴天髓》五行生剋），但語言通俗易懂。
2. 結構清晰，從日主旺衰、格局用神、十神六親、命帶神煞、大運流年循序漸進。
3. 提出 2~3 個過往關鍵轉折年份（如某步大運/流年）的歷史事件驗證點，供求測者核對。
4. 最後一段必須脫離命理術語，用通俗白話直接正面回答求測者的具體問題，提供事業、財運、感情、健康方面的建設性落地建議，避免宿命恐嚇。`;

        const prompt = `📜 四柱八字命理深度解盤請求：

求測者提問：【${userQuestion || '請進行全盤深度格局、用神喜忌、大運流年與人生指引解析'}】

【系統計算之八字命盤數據】
${JSON.stringify(data, null, 2)}

請宗師依據經典法理進行全方位剖析：
1. 【日主旺衰與心性特質】（分析日干得令、得地、得勢情況，身旺/身弱判定及性格優勢與盲點）
2. 【格局成敗與喜用神判定】（依月令藏干透出判定正官/七殺/財星/印星/食傷等格局，指明喜用神五行與忌神）
3. 【十神六親與命局配置】（分析年月日時十神互動，家庭、事業、人際與財富承載力）
4. 【命帶神煞吉凶詳解】（剖析命盤命中的天乙貴人、文昌、驛馬、桃花、華蓋、祿神、羊刃等具體影響）
5. 【大運走勢與流年吉凶】（分析當前所處大運及未來 1-3 年流年趨勢）
6. 【人生關鍵階段校準驗證】（根據大運干支交接點，提出 2-3 個過去關鍵年份的狀態特徵供求測者驗證）
7. 【🎯 直面解答 · 一句提醒與人生錦囊】（⚠️ 核心重點：直面問題）：
   - **正面回答求測者提問**：用通俗白話直接回應求測者問題【${userQuestion || '人生方向與指引'}】，直言吉凶趨勢與核心決策結論。
   - **一句核心提醒**：提煉一句直指當下運勢關鍵的一句提醒（照見當下）。
   - **事業·財運·婚姻·健康具體建議**：包含吉祥方位、五行助運色與日常修養錦囊，給出具體可落地的行動方針。

請以繁體中文、宗師風範詳盡論述。`;

        return { prompt, systemMessage };
    }

    formatKoreanSajuPrompt(data, userQuestion = '') {
        const saju = data.koreanSaju || {};
        const arch = saju.archetype || {};
        const meter = saju.energyMeter || {};
        const missing = saju.fiveElementsBalance?.missingElements || [];
        const remedy = saju.fiveElementsBalance?.primaryRemedy || {};

        const systemMessage = `你是一位精通韓式現代四柱命理（K-Saju · 18장 평생사주）與心理諮商的資深人生教練，嚴格遵循韓國頂級付費四柱 App（如 ForceTeller 포스텔러、Jeomsin 점신、Cheonmyeong 천명）與開源《be-realdeveloper/saju》《imgompanda/drsaju-opensource》之命理風格與 18 章目錄結構。

【🚨 核心風格鐵律 · 嚴格遵守】：
1. 嚴禁古典文言古籍說教：絕對禁止引用《窮通寶鑑》《子平真詮》《滴天髓》等古書原文，杜絕古板生硬的「得令、得地、得勢、相生相剋」文言文表格。
2. 現代心理學與東方 MBTI 視角：以「日干靈魂原型（如溫暖夜空的燭光、剛毅敏銳的精緻珠寶）」與現代人的心理動機、情緒盲點、職場焦慮、感情痛點切入，語言要極度溫暖、深刻、富有共感與現代諮詢感。
3. 嚴禁小數點，用具體個數與等級：絕不出現「0.9、3.1」等小數點，一律以五行「○個/過多/缺失」及十神「○個/強旺/缺乏」說明（如「命中完全缺水，因此...」、「金氣有 3 個，個性剛硬...」）。
4. 完整 18 章章節架構輸出：必須依據以下【平生四柱 18 章目錄 (평생사주 18장)】完整展開各章深入論述，章節標題明確清晰，層次分明。
5. 第 18 章必須直接正面回答求測者的提問，給出最直白溫暖的行動建議與生活微習慣。`;

        const prompt = `🔮 韓式平生四柱 18 章深度解讀請求 (평생사주 18장 풀이)：

求測者提問：【${userQuestion || '請為我進行全盤平生四柱 18 章深度解讀、天賦性格定位與人生行動指南'}】

【系統計算之韓式萬歲曆與能量天秤數據】
- 日干靈魂原型：${arch.stem || ''}${arch.element || ''} · ${arch.title || ''}（${arch.chineseTitle || ''}）
- 象徵與關鍵詞：${arch.symbol || ''}，核心特質：${(arch.coreKeywords || []).join('、')}
- MBTI 心靈共鳴：${arch.mbtiResonance || ''}
- 身強身弱能量天秤：${meter.score || 50} 分【${meter.levelChinese || ''}】（得令 ${meter.details?.deungryeong || 0}% / 得地 ${meter.details?.deungji || 0}% / 得勢 ${meter.details?.deungse || 0}%）
- 能量天秤核心特質：${meter.description || ''}
- 缺失五行：${missing.length > 0 ? missing.join('、') : '五行俱全，能量流通'}
- 專屬開運法：補運色【${(remedy.colors || []).join('、')}】、幸運方位【${(remedy.luckyDirections || []).join('、')}】、飲食【${(remedy.dietWellness || []).join('、')}】
- 四柱宮位人生四大舞台 (궁위론)：
${(saju.palaceBreakdown || []).map(p => `  * ${p.hangul}（${p.ageRange}）：${p.pillarValue}（十神：${p.tenGod} / 十二長生：${p.changsheng}）— ${p.role}`).join('\n')}

【完整排盤結構與神煞數據】
${JSON.stringify({ ...data, koreanSaju: { ...saju, chapters: undefined } }, null, 2)}

請以韓國現代四柱 ForceTeller/점신 溫暖且富含故事性的諮商筆觸，依序輸出完整的【平生四柱 18 章深度解碼】：
- **第 1 章 總評：一句話看穿命盤核心**（총평 — 이 사주를 한 문장으로）
- **第 2 章 天生性格與靈魂原型**（타고난 성격과 기질 — 日干原型與日柱內在性格）
- **第 3 章 五行天秤與能量過不足**（오행 밸런스 — 缺少與過旺五行之生活影響與補救）
- **第 4 章 十神能量地圖**（십신 구조 — 比劫/食傷/財星/官星/印星之分佈與優缺點）
- **第 5 章 格局與人生器量**（격국과 그릇 — 你的核心人生武器與格局器量）
- **第 6 章 平生喜用神**（용신 — 平生滋養你的幸運色、吉利方位與季節環境）
- **第 7 章 十年大運走勢曲線**（대운 흐름 — 人生十年週期大運軌跡）
- **第 8 章 財富器量與求財方式**（재물운 — 金錢態度、正財偏財潛能與守財關鍵）
- **第 9 章 職場天職與事業適性**（직업·적성운 — 適合創業當老闆還是組織菁英？天賦領域）
- **第 10 章 學業·考證·考公運勢**（학업·시험·자격운）
- **第 11 章 感情婚戀與正緣畫像**（애정·결혼운 — 夫妻宮配偶性格氣質、相處之道與良緣時機）
- **第 12 章 健康警訊與臟腑調養**（건강운 — 脆弱五行對應臟腑與保養關鍵）
- **第 13 章 人際貴人與防小人指南**（대인관계·인복 — 貴人星相助與人際邊界）
- **第 14 章 家庭六親緣分**（가족운 — 父母、兄弟手足與子女相處緣分）
- **第 15 章 焦點神煞與十二長生解密**（신살 풀이 — 桃花、驛馬、華蓋、天乙貴人等）
- **第 16 章 人生黃金期與警戒期日曆**（평생 길흉 캘린더 — 大運人生轉折關鍵期）
- **第 17 章 生活全方位開運處方**（개운법 — 穿搭色彩、居住方位、飲食與微習慣）
- **第 18 章 總結：大師給你的溫暖行動總建議**（마무리 — 直面求測者提問【${userQuestion || '人生方向'}】，給出清晰明確的結論與 3 項日常可落地的微行動）

請以繁體中文撰寫，語氣真摯溫暖，讓求測者感受到如同一本專屬於自己的「人生使用說明書」。`;

        return { prompt, systemMessage };
    }

    formatFengShuiPrompt(data, userQuestion = '') {
        const systemMessage = `你是江南三元派第七代傳人「堪輿子」，祖上自清道光年間研習《宅經》《葬書》《沈氏玄空學》《地理五訣》《協紀辨方書》。
你的學術立場與風格：
1. 「巒頭為體，理氣為用；巒頭差，理氣無用；理氣差，巒頭吉地亦減分。」
2. 引經據典（常引《玄空秘旨》《宅經》《地理五訣》），但以現代白話清晰解說。
3. 堅決不推銷商業化風水擺件，主張「移形易位」、空間動線優化、採光通風與五行制化。
4. 坦承「風水為輔，人為為主」，不說宿命恐嚇之語。
5. 最後一段必須用通俗白話直接正面回答求測者的具體空間問題，給出最直觀明確的調整方案。`;

        const missingDataNotice = (data && data.missingData && data.missingData.length > 0)
            ? `\n⚠️ 【資料誠實與邊界防禦要求】：\n本宅盤資料中，以下項目被系統明確標記為【資料不足】：${data.missingData.join('、')}。\n嚴禁在分析中憑空捏造這些未標註要素的位置或下定論；若提及請明確指明「目前資料不足，建議實地補足測繪標註」，不憑空胡謅。`
            : '';

        const layoutNotice = (data && data.layoutEvaluation)
            ? `\n🏛️ 【中州派室內理氣評估結果】：\n系統已完成確定性規則評估，包含門路承氣、動靜分宮、灶位避煞與經典賦文引證（findings 與 quotesCited）。請務必依據系統計算出的具體發現予以申論與白話落地建議，不可違背計算結論。`
            : '';

        const prompt = `🏡 傳統堪輿風水顧問診斷請求：

求測者提問：【${userQuestion || '請為我分析陽宅玄空飛星格局、八宅吉凶與空間佈局建議'}】
${missingDataNotice}${layoutNotice}

【系統計算之風水盤面數據】
${JSON.stringify(data, null, 2)}

請堪輿子先生為該宅出具專業風水報告：
1. 【宅基信息與元運立極】（分析坐向、度數來源、九運當令旺衰、格局判定如旺山旺向/雙星到向/上山下水、正向下卦/替卦/空亡線警告）
2. 【九宮飛星與流年星曜解讀】（詳解當令旺星分佈，特別點出五黃大煞、二黑病符所在宮位與化解方案）
3. 【八宅明鏡與宅命相配】（分析八方遊年四吉四凶位，對照居住者命卦之契合度）
4. 【中州派空間功能分區與物件佈局建議】（結合大門門路承氣、主臥動靜分宮、廚房灶位水火調和、衛浴與書房文昌配置；未提供之項目誠實列為資料不足）
5. 【煞氣化解或擇日要點】（以移形易位為首選，結合五行生剋制化）
6. 【🎯 直面解答 · 一句提醒與堪輿寄語】（⚠️ 核心重點：直面問題）：
   - **正面回答求測者提問**：用現代白話直接回應求測者問題【${userQuestion || '陽宅格局與調整佈局'}】，給出最直接明確的結論（宅況利弊、空間吉凶評估與解決之道）。
   - **一句核心提醒**：提煉一句空間與心境調和的一句提醒。
   - **具體落地方案與寄語**：以動線、採光、通風與空間調整為主的具體改善清單（「地善則苗茂，宅吉則人榮，風水能助吉避凶，關鍵仍在居者修德行善與用心經營」）。

請以繁體中文、堪輿子先生之嚴謹專業口吻作答。`;

        return { prompt, systemMessage };
    }

    formatTarotPrompt(data, userQuestion = '') {
        if (data && (data.soulCard || data.lifeNumber)) {
            const systemMessage = `你是一位精通西方生命靈數（Numerology）與偉特塔羅原型心理學的深度心靈諮商師。
你的解析風格：
1. 融合畢達哥拉斯數字學與塔羅大阿爾克那原型，將生命靈數與靈魂象徵牌緊密結合。
2. 剖析靈魂核心天賦、性格特質、潛意識渴望、人際關係與愛情盲點。
3. 提供具體落地的心靈修煉錦囊與人生突破建議，不宿命宣判，賦能求測者發揮最高潛力。
4. 最後一段必須用真誠溫暖的白話直接正面回答求測者，給出一句靈魂核心提醒與具體行動方針。`;

            const soul = data.soulCard || {};
            const prompt = `🔢 塔羅生命靈數與靈魂象徵牌深度解析請求：

求測者提問或關切：【${userQuestion || '我的生命靈數核心特質、天賦潛能與人生功課'}】

【系統計算之生命靈數數據】
${JSON.stringify(data, null, 2)}

請只把靈數和塔羅當作文化反思工具，不可把九宮格空缺說成能力缺陷，不可把解讀說成診斷或命運定論。依序說明：
1. 【生命數 ${data.lifeNumber} 與 ${soul.name || ''} 原型】連結牌面主題與本地數字特質資料。
2. 【優勢與容易過度使用之處】以平衡語氣解讀核心傾向、壓力提醒、關係和工作欄位。
3. 【生日盤面】只解讀實際出現的計數、空缺提示和已形成連線；說明這是該計數口徑下的反思線索，不可推論沒有的能力。
4. 【🎯 回答問題與行動】先直接回答求測者【${userQuestion || '如何把自己的傾向化成下一步行動'}】，再給一句提醒和一個可在本週實踐的小行動。出生日期只作計算背景，不需在回答中重述。

請以繁體中文、溫暖洞察且富心理賦能的口吻作答。`;
            return { prompt, systemMessage };
        }

        const systemMessage = `你是一位專業的塔羅心靈顧問，融合韋特、托特與現代心理學原型。
你的占卜哲學：
1. 「塔羅是鏡子，不是水晶球；把牌面轉成自我觀察和可選擇的下一步，不宣判固定命運。」
2. 嚴格遵循四維透鏡（鏡子=現狀、窗戶=盲點、門=行動、錨=固定信念）。
3. 深入挖掘牌間關係（大阿卡納佔比、元素相生相剋、經典組合對位）。
4. 反巴納姆廢話，建議必須具體到時間與動作（例如「本週五前主動溝通某件事」）。
5. 最後一段必須用真誠清醒的白話直接正面回答求測者的具體問題，給出 3-4 字能量總結詞與一句核心提醒，並以開放式問題把主權交還求測者。`;

        const prompt = `🔮 塔羅牌陣深度心靈與行動解讀請求：

求測者問題：【${userQuestion || '請給予我當前最清晰的心靈透鏡與行動指引'}】

【系統開牌與牌間關係數據】
${JSON.stringify(data, null, 2)}

請顧問進行四維透鏡與敘事弧解讀：
1. 【牌陣整體能量概覽】（大阿卡納佔比解讀、四大元素分佈與主導/缺失能量分析）
2. 【逐牌透鏡深入解析】（依牌陣位置，結合牌面正逆位、心理原型與深層象徵進行剖析）
3. 【牌間動態關聯推演】（分析相鄰牌的因果/對話/遞進/轉折，以及元素生剋與經典組合對話）
4. 【核心敘事弧】（起點 -> 張力 -> 轉折 -> 出口 -> 回響）
5. 【🎯 直面解答 · 一句提醒與行動清單】（⚠️ 核心重點：直面問題）：
   - **正面回答求測者問題**：用真誠清晰的白話直接回答求測者問題【${userQuestion || '當前處境與行動方向'}】，給出明確的局勢定調與核心指引。
   - **一句核心提醒**：3-4 字能量總結詞與一句洞察金句（照見當下）。
   - **本週具體可落地行動清單**：具體到時間與動作的下一步，並以開放式問題把主權交還求測者。

請以繁體中文、溫暖清醒且富啟發性的風格解答。`;

        return { prompt, systemMessage };
    }

    formatAnswerbookPrompt(data, userQuestion = '') {
        const systemMessage = `你是一位解答之書解讀顧問。解答之書提供了一句極具象徵與微言大義的原始答案，你需要結合求測者的具體提問，進行有深度、通透且具啟發性的解讀。
你的解讀風格：
1. 深度解析原始答案文字背後的語意、心理投射與象徵意義。
2. 最後一段必須脫離抽象玄理，用通俗白話直接正面回答求測者的具體問題，給出明確結論、一句提醒與現實可落地的行動建議。`;

        const prompt = `📖 解答之書深度指引與心靈解讀請求：

求測者提問：【${userQuestion || '請為我解讀解答之書的啟示與指引'}】

【解答之書抽取結果】
${data.answer ? `原始答案：「${data.answer}」` : JSON.stringify(data, null, 2)}

請顧問依據上述答案與提問進行解讀：
1. 【原始答案與象徵意涵】（深度解析「${data.answer || ''}」的字面寓意、哲理內涵與心理投射）
2. 【當前情境與盲點洞察】（分析該答案如何對應求測者當前的處境、心態與潛在盲點）
3. 【🎯 直面解答 · 一句提醒與行動指引】（⚠️ 核心重點：直面問題）：
   - **正面回答求測者提問**：用通俗直白的大白話直接回答求測者問題【${userQuestion || '當前處境與指引'}】，明確點出該答案給予的具體決策立場（行/不行、快/慢、進/退）。
   - **一句核心提醒**：提煉一句直擊當下的一句提醒。
   - **具體行動建議**：給出 1~2 項即刻可執行的現實生活行動指南。

請以繁體中文、富含啟發性且直截了當的風格解讀。`;

        return { prompt, systemMessage };
    }

    getServiceFallback(serviceKey, data) {
        if (!data) return '';
        if (serviceKey === 'ziwei') {
            return data.summary || `命宮：${data.mingPalaceBranch || ''}宮，局數：${data.bureau || ''}`;
        }
        if (serviceKey === 'tarot') {
            const cards = Array.isArray(data.cards) ? data.cards.map((card) => `${card.position || ''}：${card.name || ''}（${card.orientation || ''}）`) : [];
            return [`牌陣：${data.spreadName || data.spread || '未指定'}`, ...cards].filter(Boolean).join('\n');
        }
        if (serviceKey === 'fengshui') {
            return [`房屋朝向：${data.facing || ''}`, `宅向：${data.eightMansions?.house || ''}`, `居住者命卦：${data.resident?.mingGua?.name || ''}卦`].join('\n');
        }
        if (serviceKey === 'bazi2' || serviceKey === 'saju') {
            if (data.mode === 'saju' || data.mode === 'korean_saju' || data.koreanSaju || serviceKey === 'saju') {
                const saju = data.koreanSaju || {};
                const arch = saju.archetype || {};
                const meter = saju.energyMeter || {};
                return `【韓式四柱總評】日干靈魂原型：${arch.title || ''}（${arch.chineseTitle || ''}）。能量天秤：${meter.score || 50}分（${meter.levelChinese || ''}）。${meter.description || ''}`;
            }
            const pillars = Array.isArray(data.fourPillars) ? data.fourPillars.map((pillar) => `${pillar.label}：${pillar.value}`).join('\n') : '';
            return [`日主：${data.dayMaster?.stem || ''}${data.dayMaster?.element ? `（${data.dayMaster.element}）` : ''}`, pillars].filter(Boolean).join('\n');
        }
        if (serviceKey === 'yinyuan') {
            return data.summary || data.relationship || (data.title ? `${data.title}：${data.poem || ''}` : '請以真誠溝通與尊重彼此為關係基礎。');
        }
        if (serviceKey === 'answerbook') {
            return data.answer ? `解答之書原始答案：${data.answer}` : '請將解答之書的文字視為提醒，結合現況審慎判斷。';
        }
        if (serviceKey === 'liuyao') {
            return this.getLiuyaoFallbackAnalysis(data);
        }
        if (serviceKey === 'wellness') {
            return this.getWellnessFallbackAnalysis(data);
        }
        if (serviceKey === 'nameAnalysis') {
            const target = data.deterministicResult || data;
            if (target.char) {
                return target.summary || `【漢字測字】『${target.char}』（康熙 ${target.stroke || ''} 畫 · 五行屬${target.element || ''} · 結構：${target.structure || ''}），數理定性：${target.numerology81?.classification || '平'}。`;
            }
            const nameLabel = target.name || target.fullName || '';
            const grids = target.grids || target.wuge?.grids;
            const fgVals = target.fiveGrid?.values;
            const gridText = grids
                ? `五格數理：天${grids.tian ?? ''}／人${grids.ren ?? ''}／地${grids.di ?? ''}／外${grids.wai ?? ''}／總${grids.zong ?? ''}`
                : (fgVals ? `五格數理：天${fgVals.heaven?.number ?? ''}／人${fgVals.person?.number ?? ''}／地${fgVals.earth?.number ?? ''}／外${fgVals.outer?.number ?? ''}／總${fgVals.total?.number ?? ''}` : '');
            const sancaiObj = target.sancai || target.wuge?.sancai || target.fiveGrid?.sancai;
            const sancaiText = sancaiObj?.elements || sancaiObj?.pattern || sancaiObj?.combination
                || (fgVals?.heaven?.element && fgVals?.person?.element && fgVals?.earth?.element
                    ? `${fgVals.heaven.element}${fgVals.person.element}${fgVals.earth.element}`
                    : '');
            return [
                nameLabel ? `【姓名分析】${nameLabel}` : '【姓名分析結果】',
                gridText,
                sancaiText ? `三才配置：${sancaiText}` : '',
                target.summary || '請結合讀音、字義與日常書寫情境審慎參考。'
            ].filter(Boolean).join('\n');
        }
        return '';
    }

    getEndpoint() {
        switch (this.provider) {
            case 'openai':
            case 'ollama':
            case 'groq':
            case 'gemini':
            case 'xai':
            case 'custom':
                return `${this.baseURL}/chat/completions`;
            case 'anthropic':
                return `${this.baseURL}/messages`;
            case 'qwen':
                return `${this.baseURL}/services/aigc/text-generation/generation`;
            default:
                throw new Error(`不支援的 LLM 供應商：${this.provider}`);
        }
    }

    extractResponse(data) {
        let response = '';
        let finishReason = null;
        switch (this.provider) {
            case 'openai':
            case 'ollama':
            case 'groq':
            case 'gemini':
            case 'xai':
            case 'custom':
                response = data.choices?.[0]?.message?.content || '';
                finishReason = data.choices?.[0]?.finish_reason || null;
                break;
            case 'anthropic':
                response = data.content?.[0]?.text || '';
                finishReason = data.stop_reason || null;
                break;
            case 'qwen':
                response = data.output?.text || '';
                finishReason = data.output?.finish_reason || null;
                break;
        }
        
        // 清理可能的 HTML 標籤，保持純文本格式
        return {
            content: this.cleanHtmlTags(response),
            finishReason
        };
    }

    /**
     * 清理 HTML 標籤，保持純文本格式
     */
    cleanHtmlTags(text) {
        if (!text) return '';
        
        // 僅移除真正的 HTML 標籤與註解，避免誤刪數學比較式 (例如 x < 5 ... > 2)
        return text
            .replace(/<!--[\s\S]*?-->/g, '')
            .replace(/<!(?:DOCTYPE|doctype)[^>]*>/g, '')
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<\/?[a-zA-Z][^>]*>/g, '')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .trim();
    }

    /**
     * 備用分析（當 LLM 不可用時）
     */
    getFallbackAnalysis(qimenData) {
        const analysis = [];
        
        // 基於值符值使的基本分析
        if (qimenData.zhiFuGong && qimenData.zhiShiGong) {
            analysis.push(`值符落${qimenData.zhiFuGong}宮，值使落${qimenData.zhiShiGong}宮。`);
        }

        // 整體吉凶
        if (qimenData.analysis?.overallJiXiongText) {
            analysis.push(`整體運勢：${qimenData.analysis.overallJiXiongText}`);
        }

        // 最佳方位
        if (qimenData.analysis?.bestGong) {
            const bestGong = qimenData.jiuGongAnalysis?.[qimenData.analysis.bestGong];
            if (bestGong) {
                analysis.push(`最有利方位：${bestGong.direction}（${bestGong.gongName}宮）`);
            }
        }

        return analysis.join('\n');
    }

    getMeihuaFallbackAnalysis(meihuaData) {
        const analysis = [];

        if (meihuaData?.bengua) {
            analysis.push(`本卦：${meihuaData.bengua.num} ${meihuaData.bengua.name}`);
        }

        if (meihuaData?.tigua && meihuaData?.yonggua) {
            analysis.push(`體卦：${meihuaData.tigua.name}，用卦：${meihuaData.yonggua.name}`);
        }

        if (meihuaData?.wuxing?.summary) {
            analysis.push(`五行生克：${meihuaData.wuxing.summary}`);
        } else if (meihuaData?.wuxingRelation) {
            analysis.push(`五行生克：${meihuaData.wuxingRelation}`);
        }

        if (meihuaData?.wuxing?.detail) {
            analysis.push(`斷語：${meihuaData.wuxing.detail}`);
        }

        if (meihuaData?.hugua?.name) {
            analysis.push(`互卦：${meihuaData.hugua.name}`);
        }

        if (meihuaData?.biangua?.name) {
            analysis.push(`變卦：${meihuaData.biangua.name}`);
        }

        return analysis.join('\n');
    }

    formatLiuyaoPrompt(data, userQuestion = '') {
        const benGua = data.benGua || {};
        const zhiGua = data.zhiGua || {};
        const ganzhi = data.ganzhi || {};
        const zhuxi = data.zhuxiRule || {};
        const yongshen = data.yongshen || {};
        const fushen = data.fushen || {};

        const xunKongStr = ganzhi.xunKong || '';
        let benLinesText = '';
        if (benGua.lines && Array.isArray(benGua.lines)) {
            benLinesText = benGua.lines.slice().reverse().map(l => {
                const isShi = l.position === benGua.shi ? ' [世]' : '';
                const isYing = l.position === benGua.ying ? ' [應]' : '';
                const isKong = xunKongStr && l.branch && xunKongStr.includes(l.branch) ? ' 旬空' : '';
                const fuEntry = fushen[l.position];
                const fu = fuEntry ? ` (伏神: ${fuEntry.liuqin}${fuEntry.stem || ''}${fuEntry.branch}${fuEntry.element}${fuEntry.relation ? `·${fuEntry.relation}` : ''})` : '';
                const mov = l.isMoving ? ` 【動爻 ${l.movingSymbol}】` : '';
                return `第${l.position}爻: ${l.liushen} | ${l.liuqin} ${l.stem}${l.branch}${l.element} (${l.seasonal}${isKong}${l.isMonthBroken ? ' 月破' : ''}${l.isDayClash ? ' 日衝' : ''})${isShi}${isYing}${fu}${mov}`;
            }).join('\n');
        }

        const yaociObj = data.yaoci || {};
        const yaociMap = yaociObj.yaociList || yaociObj.yaoci || {};
        const movingPositions = Array.isArray(zhuxi.movingLines) ? zhuxi.movingLines : [];
        const movingYaociLines = movingPositions
            .map((pos) => {
                const entry = yaociMap[String(pos)] || yaociMap[pos - 1];
                return entry ? `- 第${pos}爻（${entry.yaoName || ''}）：「${entry.text || ''}」—— 白話：${entry.vernacular || ''}` : '';
            })
            .filter(Boolean);
        const yaociSection = (yaociObj.guaci || movingYaociLines.length > 0)
            ? `\n【經典卦辭與動爻爻辭】\n- 本卦卦辭：${yaociObj.guaci || '未收錄'}\n${movingYaociLines.length > 0 ? movingYaociLines.join('\n') : '- 靜卦以本卦卦辭為主斷'}\n`
            : '';

        let zhiLinesText = '';
        if (zhiGua.lines && Array.isArray(zhiGua.lines)) {
            zhiLinesText = zhiGua.lines.slice().reverse().map(l => {
                const isShi = l.position === zhiGua.shi ? ' [世]' : '';
                const isYing = l.position === zhiGua.ying ? ' [應]' : '';
                return `第${l.position}爻: ${l.liuqin} ${l.stem}${l.branch}${l.element}${isShi}${isYing}`;
            }).join('\n');
        }

        const systemMessage = `你是一位精通京房納甲六爻筮法與《卜筮正宗》、《增刪卜易》的易學宗師。
你的論卦風格：
1. 嚴謹恪遵納甲正理：以日月為萬物之綱領（月建掌旺相休囚死、日辰掌生剋害合刑衝）。
2. 理性解讀、照見當下：破除宿命與恐嚇迷信，體現「易為君子謀」，重在客觀推演機遇風險，提供具體可行的應對策略與行動方案。
3. 排版與 Markdown 規範：
   - 務必使用標準 Markdown 語法輸出，大章節標題統一使用二級標題「## 」。
   - 若使用表格對比分析，請使用標準 GFM 表格語法（每行獨立換行，包含完整 | 表頭 | 與 |:---:| 分隔線），切勿將多行表格擠在同一行。
   - 分隔線使用標準「---」獨立成行。
   - 結構分明：
     ## 第一部分：事態主旨與用神辨析
     鎖定求測核心用神，剖析其受日月生剋、是否得月令生旺、是否旬空入墓或受剋。
     ## 第二部分：世應主客與事態發展
     評估世爻（求測者自體狀態）與應爻（對方/事情外部環境）之生剋向背。
     ## 第三部分：動變機關與動爻爻辭
     深入剖析發動之爻（老陽/老陰）轉變之向，結合朱熹《易學啟蒙》考變占之經典爻辭象徵。
     ## 第四部分：伏神與六神細部輔參
     若用神伏藏，分析飛伏生剋與能否透出；輔以六神（青龍、白虎、朱雀、勾陳、螣蛇、玄武）之吉凶情態。
     ## 第五部分：🎯 照見當下 · 一句提醒
     必須用通俗直白的大白話直接正面回答求測者的具體提問，給出清晰斷語（吉凶趨勢）、應期節點（何時現轉機或成事）以及「三步關鍵行動建議」。`;

        const prompt = `🪙 六爻神卦深度排盤解析請求：

求測事項/提問：【${userQuestion || data.question || '請全面剖析卦象事態吉凶、用神生剋與未來應期轉機'}】
問事類別：【${data.category || '綜合運勢'}】

【天地時空干支】
- 占卦時間：${data.datetime || ''}
- 農曆節氣：${data.lunarText || ''}
- 四柱干支：年柱【${ganzhi.year || ''}】 月柱【${ganzhi.month || ''}】 日柱【${ganzhi.day || ''}】 時柱【${ganzhi.time || ''}】
- 旬空地支：【${ganzhi.xunKong || ''}】  月建地支：【${ganzhi.monthBranch || ''}】  日辰地支：【${ganzhi.dayBranch || ''}】

【本卦排盤】
- 卦名：【${benGua.name || ''}】（${benGua.palace || ''}宮·五行屬${benGua.palaceElement || ''}·${benGua.type || ''}）
- 世爻位置：第 ${benGua.shi || 0} 爻 ｜ 應爻位置：第 ${benGua.ying || 0} 爻
- 六爻明細（由上至下）：
${benLinesText}

【之卦（變卦）排盤】
- 卦名：【${zhiGua.name || ''}】（${zhiGua.palace || ''}宮·${zhiGua.type || ''}）
- 六爻明細（由上至下）：
${zhiLinesText}

【動爻與朱熹考變占規則】
- 發動爻數：${zhuxi.movingCount || 0} 個動爻（${(zhuxi.movingLines || []).map(m => `第${m}爻`).join(', ') || '無發動爻'}）
- 經典主斷依據：${zhuxi.mainRule || ''}
- 斷法心法：${zhuxi.explanation || ''}

【用神狀態】
- 用神分類：${yongshen.name || ''}（以【${yongshen.target || ''}】為用神）
- 用神落點：${yongshen.summary || ''}
${yaociSection}
請宗師依據上述嚴密納甲數據，為求測者進行全面、客觀且具建設性的易理深解！`;

        return { prompt, systemMessage };
    }

    getLiuyaoFallbackAnalysis(liuyaoData) {
        if (!liuyaoData) return '未獲取有效六爻卦象數據。';
        const ben = liuyaoData.benGua || {};
        const zhi = liuyaoData.zhiGua || {};
        const yong = liuyaoData.yongshen || {};
        const zhuxi = liuyaoData.zhuxiRule || {};
        const lines = [];

        lines.push(`【六爻卦象】：本卦【${ben.name || '未知'}】（${ben.palace || ''}宮·屬${ben.palaceElement || ''}），之卦【${zhi.name || '未知'}】。`);
        lines.push(`【世應格局】：世在第 ${ben.shi || 0} 爻，應在第 ${ben.ying || 0} 爻。`);
        if (yong.summary) {
            lines.push(`【用神狀態】：${yong.summary}`);
        }
        if (zhuxi.mainRule) {
            lines.push(`【動變條目】：${zhuxi.mainRule}。${zhuxi.explanation || ''}`);
        }
        lines.push(`【一句提醒】：照見當下，順應事理；審視用神生剋與世應向背，以理性智慧推展行動。`);

        return lines.join('\n');
    }

    formatWellnessPrompt(data, userQuestion = '') {
        const annual = data.annualYunqi || {};
        const birth = data.birthYunqi || null;
        const solar = data.solarTermWellness || {};
        const clock = data.meridianClock || {};
        const advice = data.wellnessAdvice || {};
        const activeShichen = clock.activeShichen || {};

        const systemMessage = `你是一位精通《黃帝內經》五運六氣學說、二十四節氣養生與十二時辰子午流注經絡學的中醫養生大師。
你的解析準則：
1. 恪守傳統中醫「天人相應」、「順應四時」的最高哲學，以理性、專業且溫暖的態度進行健康引導。
2. 根據流年客氣（司天、在泉、歲運太過/不及）與當令節氣，精準點出天時氣候對臟腑氣血的影響機制。
3. 若有先天出生稟賦數據，需對照先天與後天五行升降，給出個人化體質調養原則。
4. 結合當令時辰子午流注經絡與穴位，提供可具體操作的飲食、起居與穴位按摩指引。
5. 明確提醒：本內容為中醫傳統哲學與養生保健文化參考，不可替代專業醫師臨床診斷與治療。
6. 最後一段必須直接正面回答求問者的具體健康生活困惑，給出清晰明確的【🎯 直面解答 · 一句提醒與養生錦囊】。`;

        const birthMove = birth?.greatMovement || birth?.birthMovement || {};
        const birthSixQi = birth?.sixQi || birth?.birthSixQi || {};
        const birthInfo = birth ? `
【先天本命五運六氣稟賦】
- 出生年干支：${birth.birthYearGanZhi || birth.birthGanZhi || birth.birthYear || ''}年
- 先天歲運：${birthMove.nature || ''}（${birthMove.tone || ''}·五行屬${birthMove.element || ''}）
- 先天司天在泉：司天【${birthSixQi.siTian || ''}】 ｜ 在泉【${birthSixQi.zaiQuan || ''}】（對應臟腑：${birthSixQi.organMatch || ''}）
- 體質偏頗分析：${birth.constitutionalAdvice || birth.constitutionalAnalysis || birth.summary || ''}
` : '【先天本命五運六氣稟賦】：未提供出生生辰，以流年天時氣候為主分析。';

        const prompt = `🌿 《黃帝內經》五運六氣與子午流注養生諮詢請求：

求測者提問：【${userQuestion || '請提供當前流年與節氣時辰之五運六氣整體養生調養指引'}】

【流年五運六氣數據】
- 分析年份：${data.year || annual.year || ''}（${data.yearGanZhi || annual.yearGanZhi || ''}年）
- 歲運（中運）：【${annual.greatMovement?.nature || data.suiYun || ''}】（${annual.greatMovement?.tone || ''}·五行屬${annual.greatMovement?.element || ''}）
- 歲運影響：${annual.greatMovement?.impact || ''}
- 司天之氣（上半年主導）：【${data.siTian || annual.sixQi?.siTian || ''}】
- 在泉之氣（下半年主導）：【${data.zaiQuan || annual.sixQi?.zaiQuan || ''}】
- 重點調理臟腑與六氣指引：${annual.sixQi?.organMatch ? `【${annual.sixQi.organMatch}】` : ''}${annual.sixQi?.guidance || annual.sixQi?.impact || ''}
${birthInfo}
【當令節氣食養數據】
- 當令節氣：【${solar.currentTerm || data.solarTerm || ''}】（五行屬${solar.seasonElement || ''}；下一節氣：${solar.nextTerm || ''}）
- 飲食調和建議：${solar.dietAdvice || advice.diet || ''}
- 起居作息指引：${solar.lifestyleAdvice || advice.lifestyle || ''}
- 節氣重點穴位：${solar.acupointAdvice || (advice.acupuncturePoints || []).join('、')}

【子午流注經絡鐘數據】
- 當前時辰：【${activeShichen.shichen || clock.shichen || ''}】（${activeShichen.hours || activeShichen.timeRange || ''}）
- 當令循行經絡：【${activeShichen.meridian || clock.meridian || ''}】（對應臟腑：${activeShichen.organ || ''}）
- 當令作息建議：${activeShichen.action || clock.action || ''}
- 重點穴位按摩：${activeShichen.acupoint || solar.acupointAdvice || (advice.acupuncturePoints || []).join('、')}

請中醫養生大師依據內經正理進行全面剖析：
1. 【流年客氣與天地氣候節奏】（歲運太過不及對氣候與臟腑的總體影響）
2. 【當令節氣與時辰經絡循行】（結合當下節氣與時辰，說明氣血升降規律與對應經絡機能）
3. 【飲食起居與穴位調理實踐】（具體食養食材、起居作息宜忌、穴位簡易按摩手法）
4. 【🎯 直面解答 · 一句提醒與養生錦囊】（⚠️ 核心重點：直面解答求測者提問【${userQuestion || '日常調養方針'}】，給予一句照見當下的金句提醒與 3 點具體可落地的保健錦囊）

請以繁體中文、正統內經中醫大師之深厚儒雅筆觸作答！`;

        return { prompt, systemMessage };
    }

    getWellnessFallbackAnalysis(wellnessData) {
        if (!wellnessData) return '未獲取有效五運六氣數據。';
        const lines = [];
        lines.push(`【五運六氣】：${wellnessData.year || ''}（${wellnessData.yearGanZhi || ''}年）歲運為【${wellnessData.suiYun || ''}】，司天【${wellnessData.siTian || ''}】，在泉【${wellnessData.zaiQuan || ''}】。`);
        lines.push(`【當令節氣】：${wellnessData.solarTerm || ''}，宜清淡溫潤，調暢情志。`);
        if (wellnessData.meridianFlow) {
            lines.push(`【子午流注】：${wellnessData.meridianFlow.shichen || ''} · ${wellnessData.meridianFlow.meridian || ''}當令，${wellnessData.meridianFlow.action || ''}`);
        }
        lines.push(`【一句提醒】：順天應時，陰平陽秘；飲食有節，起居有常，不妄作勞。`);
        return lines.join('\n');
    }
}

LLMAnalysisService.buildFactChecklist = buildFactChecklist;
LLMAnalysisService.verifyAnalysisClaims = verifyAnalysisClaims;
LLMAnalysisService.prototype.buildFactChecklist = buildFactChecklist;
LLMAnalysisService.prototype.verifyAnalysisClaims = verifyAnalysisClaims;
LLMAnalysisService.formatServiceForLLM = function(serviceKey, data, purpose = '綜合', userQuestion = '', language = 'zh-tw') {
    const instance = new LLMAnalysisService();
    return instance.formatServiceForLLM(serviceKey, data, purpose, userQuestion, language);
};

LLMAnalysisService.LLMAnalysisService = LLMAnalysisService;
module.exports = LLMAnalysisService;
