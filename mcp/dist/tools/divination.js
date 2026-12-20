import { z } from "zod";
import { makeApiRequest } from "../services/api.js";
const ConversationHistorySchema = z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string()
})).optional().default([]);
const PalaceSchema = z.enum(["東南", "南", "西南", "東", "中", "西", "東北", "北", "西北"]);
const LayoutObjectIdSchema = z.string().regex(/^(space|door|window|opening|furniture|appliance|circulation|exterior|form)\.[a-z_]+$/);
const FacingSchema = z.enum(["南", "北", "東", "西", "東南", "西北", "東北", "西南", "壬山丙向", "子山午向", "癸山丁向", "丑山未向", "艮山坤向", "寅山申向", "甲山庚向", "卯山酉向", "乙山辛向", "辰山戌向", "巽山乾向", "巳山亥向", "丙山壬向", "午山子向", "丁山癸向", "未山丑向", "坤山艮向", "申山寅向", "庚山甲向", "酉山卯向", "辛山乙向", "戌山辰向", "乾山巽向", "亥山巳向"]);
// 1. 奇門遁甲
export const QimenInputSchema = z.object({
    question: z.string().describe("The user's question or situation requiring divination."),
    datetime: z.string().optional().describe("Optional local wall-clock datetime (YYYY-MM-DD HH:MM, YYYY-MM-DDTHH:MM:SS, or offset ISO e.g. 2026-12-13T07:46:00+08:00). Not shifted to UTC."),
    timezone: z.string().optional().default("+08:00").describe("Timezone offset (±HH:MM, e.g. +08:00). Used when datetime is omitted or ends with Z."),
    purpose: z.string().optional().default("綜合").describe("The specific life area: '事業', '財運', '婚姻', '健康', '學業', '綜合' (short/full aliases accepted). Defaults to '綜合'."),
    category: z.string().optional().describe("Alias for purpose (short/full aliases accepted)."),
    mode: z.enum(["advanced", "traditional"]).optional().default("advanced").describe("Time precision mode: 'advanced' (13-minute segments) or 'traditional' (2-hour shichen)."),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
// 2. 梅花易數
export const MeihuaInputSchema = z.object({
    question: z.string().describe("The user's question or situation requiring divination."),
    method: z.enum(["time", "number", "text"]).optional().default("time").describe("The method to generate hexagrams: 'time', 'number', or 'text'."),
    text: z.string().optional().describe("Chinese characters for text-based hexagram generation when method is 'text'."),
    num1: z.number().int().min(1).max(100).optional().describe("First number (1-100) when method is 'number'."),
    num2: z.number().int().min(1).max(100).optional().describe("Second number (1-100) when method is 'number'."),
    num3: z.number().int().min(1).max(100).optional().describe("Optional third number (1-100) when method is 'number'."),
    datetime: z.string().optional().describe("Optional local wall-clock datetime when method is 'time' (YYYY-MM-DD HH:MM or 2026-12-13T07:46:00+08:00)."),
    timezone: z.string().optional().default("+08:00").describe("Timezone offset (±HH:MM, e.g. +08:00). Used when datetime is omitted or ends with Z."),
    purpose: z.string().optional().default("綜合").describe("The specific life area."),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
// 2B. 六爻神卦 & 三卜合參
const ComboCategoryEnum = z.enum(["事業", "事業升遷", "財運", "求財投資", "感情", "婚姻", "戀愛婚姻", "學業", "考試學業", "健康", "身體健康", "求子生產", "合夥創業", "出行尋物", "重大抉擇", "綜合運勢"]);
export const LiuyaoInputSchema = z.object({
    question: z.string().describe("Specific single-event question."),
    category: ComboCategoryEnum.optional().default("綜合運勢").describe("Query category (locks Yong Shen). Use '事業' or '事業升遷' for work/career."),
    method: z.enum(["coins", "dayan", "datetime", "manual"]).optional().default("coins"),
    lines: z.union([
        z.string(),
        z.array(z.number().int().min(6).max(9)).length(6)
    ]).optional().describe("Manual 6-line string (e.g. '789687') or 6-element integer array (6-9)."),
    gender: z.enum(["男", "女"]).optional().default("男"),
    datetime: z.string().optional().describe("Local wall-clock datetime (YYYY-MM-DD HH:MM or 2026-12-13T07:46:00+08:00)."),
    timezone: z.string().optional().default("+08:00"),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
export const ComboDecisionInputSchema = z.object({
    question: z.string().describe("Major decision question."),
    category: ComboCategoryEnum.optional().default("事業").describe("Decision domain. Use '事業' or '事業升遷' for career/work; avoid default '綜合運勢'."),
    datetime: z.string().optional().describe("Local wall-clock datetime (YYYY-MM-DD HH:MM or 2026-12-13T07:46:00+08:00). Not shifted to UTC."),
    timezone: z.string().optional().default("+08:00").describe("Timezone offset (±HH:MM). Defaults to +08:00 when datetime is omitted."),
    gender: z.enum(["男", "女"]).optional().default("男")
}).strict();
// 3. 韋特塔羅
export const TarotInputSchema = z.object({
    question: z.string().describe("The user's Tarot question."),
    spread: z.enum(["single", "three", "diamond", "moon", "horseshoe", "celtic"]).optional().default("three").describe("Tarot spread."),
    variant: z.enum(["timeline", "relationship", "decision", "situation"]).optional().describe("Spread variant for three-card spread."),
    time_factor: z.enum(["morning", "afternoon", "night"]).optional().describe("Time factor element weighting."),
    timeFactor: z.enum(["morning", "afternoon", "night"]).optional(),
    seed: z.string().optional().describe("Optional deterministic draw seed."),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
// 4. 易經風水 (24 山玄空飛星 / 煞氣化解 / 協紀辨方擇日)
export const FengShuiInputSchema = z.object({
    question: z.string().describe("The user's Feng Shui question."),
    mode: z.enum(["yangzhai", "shaqi", "zeri"]).optional().default("yangzhai").describe("Analysis mode."),
    facing: z.enum([
        "南", "北", "東", "西", "東南", "西北", "東北", "西南",
        "壬山丙向", "子山午向", "癸山丁向", "丑山未向", "艮山坤向", "寅山申向",
        "甲山庚向", "卯山酉向", "乙山辛向", "辰山戌向", "巽山乾向", "巳山亥向",
        "丙山壬向", "午山子向", "丁山癸向", "未山丑向", "坤山艮向", "申山寅向",
        "庚山甲向", "酉山卯向", "辛山乙向", "戌山辰向", "乾山巽向", "亥山巳向"
    ]).optional().describe("24 mountains or 8 main directions facing. Omit when supplying compass heading to avoid conflict."),
    moveInYear: z.number().int().min(1).max(9999).optional(),
    residentYear: z.number().int().min(1).max(9999).optional(),
    sex: z.enum(["男", "女"]).optional(),
    year: z.number().int().min(1).max(9999).optional(),
    shaType: z.string().optional().describe("Specific sha type for shaqi mode (e.g., 天斬煞, 路衝煞, 穿堂煞)."),
    matter: z.string().optional().describe("Matter for zeri mode (e.g., 入宅/喬遷, 開市/開業, 動土修造)."),
    zeriYear: z.number().int().optional(),
    zeriMonth: z.number().int().min(1).max(12).optional(),
    heading: z.number().finite().optional().describe("Compass heading in degrees; normalized circularly to [0, 360)."),
    northReference: z.enum(["magnetic", "true"]).optional().describe("North reference: magnetic or true."),
    declination: z.number().optional().describe("Magnetic declination in degrees."),
    headingSource: z.enum(["sensor", "manual"]).optional().describe("Heading source."),
    layoutObjects: z.record(PalaceSchema, z.array(LayoutObjectIdSchema).max(63)).optional().describe("9-grid canonical object IDs mapped by direction palace."),
    entryPath: z.array(PalaceSchema).max(9).optional().describe("Sequential entry path direction palaces (最後入路)."),
    pathQuality: z.enum(["open", "obstructed", "unknown"]).optional().describe("Circulation path quality."),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
export const FengShuiLayoutEvaluationSchema = z.object({
    layoutObjects: z.record(PalaceSchema, z.array(LayoutObjectIdSchema).max(63)).refine(value => Object.keys(value).length > 0, "layoutObjects must not be empty"),
    heading: z.number().finite().optional(),
    northReference: z.enum(["magnetic", "true"]).optional(),
    declination: z.number().finite().optional(),
    headingSource: z.enum(["sensor", "manual"]).optional(),
    facing: FacingSchema.optional(),
    entryPath: z.array(PalaceSchema).max(9).optional(),
    pathQuality: z.enum(["open", "obstructed", "unknown"]).optional(),
    moveInYear: z.number().int().min(1).max(9999).optional(),
    year: z.number().int().min(1).max(9999).optional()
}).strict();
// 5. 生辰八字2 (完整神煞、精確起運歲月、未知時辰、支援韓式四柱 K-Saju)
export const Bazi2InputSchema = z.object({
    question: z.string().describe("The user's 八字命理 / 韓式四柱 question."),
    mode: z.enum(["ziping", "saju"]).optional().default("ziping").describe("Analysis mode: 'ziping' (traditional) or 'saju' (Korean K-Saju)."),
    date: z.string().describe("Birth date in YYYY-MM-DD format."),
    time: z.string().optional().describe("Birth time in HH:mm format. Omit if supplying shichen, hour, or allowUnknownHour."),
    shichen: z.enum(["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]).optional().describe("Traditional Chinese birth shichen (時辰)."),
    hour: z.number().int().min(0).max(23).optional(),
    sex: z.enum(["男", "女"]).optional().default("男"),
    calendar: z.enum(["solar", "lunar"]).optional().default("solar"),
    leap: z.boolean().optional().default(false).describe("Whether the lunar month is a leap month."),
    deceasedYear: z.number().int().optional().describe("Optional filter year limit for deceased profiles."),
    allowUnknownHour: z.boolean().optional(),
    name: z.string().optional(),
    place: z.string().optional(),
    longitude: z.number().min(-180).max(180).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    stdMeridian: z.number().min(-180).max(180).optional(),
    isDST: z.boolean().optional().default(false),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
// 6. 紫微斗數 (12宮命盤、18經典格局、生年四化、大限流年)
export const ZiweiInputSchema = z.object({
    question: z.string().describe("The user's 紫微斗數 question."),
    date: z.string().describe("Birth date in YYYY-MM-DD format."),
    time: z.string().optional().describe("Birth time in HH:mm format. Omit if supplying shichen."),
    shichen: z.enum(["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]).optional().describe("Traditional birth shichen."),
    sex: z.enum(["男", "女"]).optional().default("男"),
    calendar: z.enum(["solar", "lunar"]).optional().default("solar"),
    leap: z.boolean().optional().default(false),
    place: z.string().optional(),
    longitude: z.number().min(-180).max(180).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    stdMeridian: z.number().min(-180).max(180).optional(),
    isDST: z.boolean().optional().default(false),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
export const ZiweiMaleSizeInputSchema = z.object({
    date: z.string().describe("Birth date in YYYY-MM-DD format."),
    time: z.string().optional().describe("Birth time in HH:mm format. Omit if supplying shichen."),
    shichen: z.enum(["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"]).optional().describe("Traditional birth shichen."),
    sex: z.enum(["男"]).optional().default("男").describe("性別（此功能僅限男生命盤）"),
    calendar: z.enum(["solar", "lunar"]).optional().default("solar"),
    leap: z.boolean().optional().default(false).describe("Whether the lunar month is a leap month.")
}).strict();
// 7. 月老姻緣 (6大正統模式)
export const YinyuanInputSchema = z.object({
    question: z.string().describe("The user's relationship question."),
    mode: z.enum(["fortune", "zodiac", "red-thread", "bazi-match", "ziwei-marriage", "marriage-palace", "peach-blossom", "taohua-luck"]).optional().default("fortune"),
    name: z.string().optional(),
    sex: z.enum(["男", "女"]).optional(),
    calendar: z.enum(["solar", "lunar"]).optional(),
    time: z.string().optional(),
    scene: z.enum(["marriage", "partnership", "colleague"]).optional(),
    firstZodiac: z.string().optional(),
    secondZodiac: z.string().optional(),
    firstYear: z.number().int().min(1900).max(2100).optional(),
    secondYear: z.number().int().min(1900).max(2100).optional(),
    firstDate: z.string().optional(),
    secondDate: z.string().optional(),
    stickNum: z.number().int().min(1).max(100).optional().describe("1-100 fortune stick number."),
    date: z.string().optional(),
    birthDate: z.string().optional(),
    first: z.record(z.string(), z.any()).optional().describe("First person's birth info for bazi-match."),
    second: z.record(z.string(), z.any()).optional().describe("Second person's birth info for bazi-match."),
    status: z.string().optional().default("單身"),
    stage: z.string().optional(),
    seekingSex: z.string().optional(),
    preference: z.string().optional(),
    scope: z.string().optional(),
    seed: z.string().optional(),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
// 9. 中醫五運六氣養生
export const WellnessInputSchema = z.object({
    question: z.string().describe("The user's TCM wellness / constitutional question."),
    targetYear: z.number().int().min(1900).max(2100).optional(),
    currentHour: z.number().int().min(0).max(23).optional(),
    datetime: z.string().optional().describe("Optional wall-clock datetime (YYYY-MM-DD HH:MM) for solar term and meridian hour."),
    birthDate: z.string().optional().describe("Optional birth date YYYY-MM-DD for innate constitution."),
    timezone: z.string().optional().default("+08:00"),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
// 10. 姓名分析
export const NameAnalysisInputSchema = z.object({
    question: z.string().describe("Question about name analysis or naming."),
    mode: z.enum(["verify", "generate"]).optional().default("verify").describe("'verify' to analyze an existing name; 'generate' to assist naming."),
    name: z.string().optional().describe("Full Chinese name (2-8 Han characters; required for verify mode unless surname+givenName are both provided)."),
    surname: z.string().optional().describe("Chinese surname (optional for verify; required for generate mode)."),
    givenName: z.string().optional().describe("Chinese given name (optional; concatenated with surname when name is omitted)."),
    profile: z.enum(["taiwanKangxi", "modern"]).optional().default("taiwanKangxi"),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
// 11. 漢字測字
export const CeziInputSchema = z.object({
    character: z.string().min(1).max(2).describe("Single Chinese character to divine."),
    question: z.string().describe("Specific question for character divination."),
    birthDate: z.string().optional().describe("Optional birth date YYYY-MM-DD."),
    sex: z.enum(["男", "女"]).optional().default("男"),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
// 8. 解答之書
export const AnswerbookInputSchema = z.object({
    mode: z.enum(["direct", "question"]).optional().default("direct").describe("direct 直接默念；question 輸入問題由 AI 解讀"),
    question: z.string().optional().describe("問題模式使用的具體問題；直接模式可省略"),
    lang: z.enum(["zh-tw", "zh-cn"]).optional().default("zh-tw"),
    conversationHistory: ConversationHistorySchema
}).strict();
export function registerDivinationTools(server) {
    // 1. Qimen
    server.registerTool("qimen_divination", {
        title: "Qimen Dunjia Professional Divination",
        description: "Get professional Qimen Dunjia (奇門遁甲) chart calculation and analysis.",
        inputSchema: QimenInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const resolvedPurpose = (!params.purpose || params.purpose === "綜合") && params.category
            ? params.category
            : params.purpose;
        const response = await makeApiRequest("qimen-question", {
            question: params.question,
            datetime: params.datetime,
            timezone: params.timezone,
            purpose: resolvedPurpose,
            category: params.category,
            mode: params.mode,
            lang: params.lang,
            conversationHistory: params.conversationHistory
        });
        return {
            content: [{ type: "text", text: response.answer || response.fallback || response.error || "No response received." }]
        };
    });
    server.registerTool("fengshui_layout_evaluation", {
        title: "Deterministic Feng Shui Layout Evaluation",
        description: "Evaluate a canonical nine-palace layout using the deterministic HTTP contract; no LLM interpretation.",
        inputSchema: FengShuiLayoutEvaluationSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("fengshui/evaluate-layout", params);
        return { content: [{ type: "text", text: JSON.stringify(response, null, 2) }] };
    });
    // 2. Meihua
    server.registerTool("meihua_divination", {
        title: "Meihua Yishu Divination",
        description: "Get Meihua Yishu (梅花易數) calculation and analysis.",
        inputSchema: MeihuaInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("meihua-question", {
            question: params.question,
            method: params.method,
            text: params.text,
            num1: params.num1,
            num2: params.num2,
            num3: params.num3,
            datetime: params.datetime,
            timezone: params.timezone,
            purpose: params.purpose,
            lang: params.lang,
            conversationHistory: params.conversationHistory
        });
        return {
            content: [{ type: "text", text: response.answer || response.error || "No response received." }]
        };
    });
    // 3. Tarot
    server.registerTool("tarot_divination", {
        title: "Tarot Professional Reading",
        description: "Draw authentic 78-card Tarot spread with weighted position mechanics.",
        inputSchema: TarotInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("tarot-question", params);
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({
                        analysis: response.answer || response.analysis || null,
                        reading: response.reading || response.result || null,
                        error: response.error || null
                    }, null, 2)
                }]
        };
    });
    // 4. Fengshui
    server.registerTool("fengshui_consultation", {
        title: "Feng Shui Professional Analysis",
        description: "San-Yuan Xuan-Kong 24-mountain flying stars, shaqi remedies, and zeri.",
        inputSchema: FengShuiInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("fengshui-question", params);
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({
                        analysis: response.answer || response.analysis || null,
                        report: response.report || response.result || null,
                        error: response.error || null
                    }, null, 2)
                }]
        };
    });
    // 5. Bazi2
    server.registerTool("bazi2_analysis", {
        title: "Bazi Professional Analysis",
        description: "Authentic Four Pillars of Destiny calculation with complete 20+ shensha and luck cycles.",
        inputSchema: Bazi2InputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("bazi2-question", params);
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({
                        analysis: response.answer || response.analysis || null,
                        chart: response.chart || response.result || null,
                        error: response.error || null
                    }, null, 2)
                }]
        };
    });
    // 6. Ziwei
    server.registerTool("ziwei_analysis", {
        title: "Ziwei Doushu Professional Analysis",
        description: "Authentic Ziwei Doushu 12-palace astrological chart with 18 classical patterns and sihua.",
        inputSchema: ZiweiInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("ziwei-question", params);
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({
                        analysis: response.answer || response.analysis || null,
                        chart: response.chart || response.result || null,
                        error: response.error || null
                    }, null, 2)
                }]
        };
    });
    // 6b. Ziwei Male Size
    server.registerTool("ziwei_male_size", {
        title: "Ziwei Male Size Fast-Pass Evaluation",
        description: "Authentic Ziwei dual-core evaluation for male physical attributes, size range, and combat endurance.",
        inputSchema: ZiweiMaleSizeInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("ziwei/male-size", params);
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify(response, null, 2)
                }]
        };
    });
    // 7. Yinyuan
    server.registerTool("yinyuan_reading", {
        title: "Yinyuan Relationship Analysis",
        description: "Authentic Moon Old relationship divination with 6 specialized modes.",
        inputSchema: YinyuanInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("yinyuan-question", params);
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({
                        analysis: response.answer || response.analysis || null,
                        result: response.result || null,
                        error: response.error || null
                    }, null, 2)
                }]
        };
    });
    // 8. Answerbook
    server.registerTool("answerbook_reading", {
        title: "Book of Answers Oracle",
        description: "333 classic answers book oracle for instant intuitive clarity.",
        inputSchema: AnswerbookInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("answerbook-question", params);
        return {
            content: [{
                    type: "text",
                    text: JSON.stringify({
                        analysis: response.analysis || response.answer || null,
                        rawAnswer: response.rawAnswer || response.answer || response.result || null,
                        error: response.error || null
                    }, null, 2)
                }]
        };
    });
    // 9. Liuyao Divination
    server.registerTool("liuyao_divination", {
        title: "Liuyao Jing Fang Najia Divination",
        description: "Targeted single-event predictive divination using Liu Yao (六爻神卦). Specify explicit category ('事業'/'事業升遷' for work).",
        inputSchema: LiuyaoInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("liuyao-question", params);
        return {
            content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
            ...(response.success === false ? { isError: true } : {})
        };
    });
    // 10. Three-System Decision Combo
    server.registerTool("combo_decision", {
        title: "Three-System Decision Synthesis (Qimen × Liuyao × Meihua)",
        description: "Deterministic three-system cross-validation for major decisions. Always set explicit category ('事業'/'事業升遷' for work).",
        inputSchema: ComboDecisionInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("combo/decision", params);
        return {
            content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
            ...(response.success === false ? { isError: true } : {})
        };
    });
    // 11. TCM Wellness
    server.registerTool("wellness_analysis", {
        title: "TCM Five-Movements Six-Qi Wellness Analysis",
        description: "Calculate annual/birth Yunqi constitution, 24 solar terms, and meridian clock guidance.",
        inputSchema: WellnessInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("wellness-question", params);
        return {
            content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
            ...(response.success === false ? { isError: true } : {})
        };
    });
    // 12. Chinese Name Analysis
    server.registerTool("name_analysis", {
        title: "Chinese Name Five-Grids & Sancai Analysis",
        description: "Analyze or generate Chinese names using Kangxi strokes, Five Grids, and Sancai.",
        inputSchema: NameAnalysisInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const payload = {
            ...params,
            name: params.name || (params.surname && params.givenName ? `${params.surname}${params.givenName}` : undefined)
        };
        const response = await makeApiRequest("name-analysis-question", payload);
        return {
            content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
            ...(response.success === false ? { isError: true } : {})
        };
    });
    // 13. Chinese Character Divination (Cezi)
    server.registerTool("cezi_divination", {
        title: "Chinese Character Divination (Cezi)",
        description: "Divine a single Chinese character using Kangxi strokes, 81 numerology, Meihua hexagram, and optional Bazi complement.",
        inputSchema: CeziInputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true }
    }, async (params) => {
        const response = await makeApiRequest("name-analysis-question", { ...params, mode: "cezi" });
        return {
            content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
            ...(response.success === false ? { isError: true } : {})
        };
    });
}
//# sourceMappingURL=divination.js.map