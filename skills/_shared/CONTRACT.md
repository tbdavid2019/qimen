# 333 Divination Suite 共用技術契約 (Shared Agent Contract)

> Canonical URL: `https://qi.david888.com/skills/_shared/CONTRACT.md`
> 總路由表：`https://qi.david888.com/skills/SKILL.md`
> 全站總索引：`https://qi.david888.com/llms.txt`
> REST API Schema：`https://qi.david888.com/api/docs`

本文件為 `333 一句提醒·照見當下` 全站 12 大模組與跨系統引擎的**唯一參數與時間基準**。所有 `SKILL.md`、CLI 腳本、HTTP API、WebMCP 與 MCP 工具一律遵從本契約。

---

## 一、時間與時區鐵律（伺服器 UTC vs. 本地牆上時間）

1. **生產環境伺服器以 UTC 運行**（如 Vercel）。所有排盤與起卦引擎均透過共用模組 `lib/civil-time.js` 解析**本地民用牆上時間（Wall-Clock Time）**，與主機時區完全脫鉤。
2. **合法的 `datetime` 格式**：
   - 空格分隔牆上時間：`2026-12-13 07:46` 或 `2026-12-13 07:46:00`
   - ISO 本地牆上時間：`2026-12-13T07:46:00`
   - 帶非 Z 時區偏移的 ISO：`2026-12-13T07:46:00+08:00`（系統直接保留 `2026-12-13 07:46` 牆上欄位，**絕不轉成 UTC**）
   - UTC `Z` 時間戳：`2026-12-12T23:46:00Z` **必須**搭配 `timezone: "+08:00"`（或瀏覽器 `timezoneOffset: -480`），系統會自動換算為目標時區的牆上時間（`2026-12-13 07:46`）
3. **省略 `datetime` 時的預設行為**：
   - `/api/combo/decision`、`/api/liuyao`、`/api/liuyao-question`、`/api/qimen`、`/api/qimen-question`、`/api/meihua/qigua`、`/api/meihua-question`、`/api/zeri/search`、`/api/bazi2/yunqi-wellness` 與本機 CLI：省略 `datetime` 與 `timezone` 時，一律預設為**台北時間（`+08:00`）**。
   - 若使用者不在東八區，請明確傳入 `timezone: "±HH:MM"`（例如 `"-05:00"`、`"+09:00"`）或直接傳本地牆上 `datetime`。
4. **非法日期與時區嚴格拒收（HTTP 400）**：
   - 不存在的日期（如 `2026-02-30T15:00`）或超出範圍的時區（如 `+15:00`）一律拋出 `CivilTimeValidationError` 並回傳 HTTP `400`，**絕不靜默改用當前時間或順延至 3 月 2 日**。

---

## 二、問事領域 `category` / `purpose` 統一對照表

針對單事占問（`/api/combo/decision`、`/api/liuyao`、`/api/liuyao-question`、`/api/qimen`、`/api/qimen-question`），**務必依使用者問題明確指定領域，切勿直接留預設 `綜合運勢` / `綜合`**。

| 問事主題 | 推薦標準值（短詞 / 全詞完全等效） | 奇門正規化 `purpose` | 六爻鎖定用神 | 備註 |
|---|---|---|---|---|
| **工作 / 轉職 / 升遷 / 面試** | `事業`、`事業升遷` | `事業` | `官鬼` | 問工作務必用這兩個，**勿用 `綜合運勢`** |
| **求財 / 投資 / 生意 / 股票** | `財運`、`求財投資` | `財運` | `妻財` | |
| **感情 / 戀愛 / 婚姻 / 復合** | `感情`、`婚姻`、`戀愛婚姻` | `婚姻` | 男看 `妻財` / 女看 `官鬼` | 務必一併傳 `gender: "男" \| "女"` |
| **考試 / 學業 / 證照 / 合約** | `學業`、`考試學業` | `學業` | `父母` | |
| **健康 / 疾病 / 平安 / 養生** | `健康`、`身體健康` | `健康` | `子孫`（兼看官鬼病灶） | |
| **求子 / 懷孕 / 生產** | `求子生產` | `綜合` | `子孫` | |
| **合夥創業 / 出行尋物 / 重大抉擇 / 綜合** | `合夥創業`、`出行尋物`、`重大抉擇`、`綜合運勢` | `綜合` | `世應`（含世爻月令旺衰） | 兩方合作／一般事態看世應主客 |

> 端點欄位名提醒：`/api/combo/decision` 與 `/api/liuyao*` 主欄位為 `category`；`/api/qimen` 與 `/api/qimen-question` 主欄位為 `purpose`（同時相容別名 `category`，並自動正規化短／全詞）。

---

## 三、海外出生經緯度、夏令時間（DST）與南半球真太陽時（八字／韓式四柱／紫微）

針對需要出生時間的命理端點（`/api/bazi2-question`、`/api/bazi2/chart`、`/api/saju-question`、`/api/saju/chart`、`/api/ziwei-question`、`/api/ziwei/chart`、`/api/solar-time` 與對應 MCP／CLI）：
1. **全球任意經緯度**：除內建城市名 `place` 外，海外／特殊地點請直接傳入 `longitude`（`-180`～`180`，東經正／西經負）與 `latitude`（`-90`～`90`，北緯正／南緯負），系統自動計算經度時差與天文均時差（EOT）並以真太陽時排盤。
2. **夏令時間（DST）**：若出生當地當時處於日光節約時間，傳入 `isDST: true`（CLI 旗標 `--is-dst`），系統自動回調 `-60` 分鐘後再算真太陽時。
3. **南半球自動偵測**：當 `latitude < 0` 時，回傳 `solarTimeInfo.hemisphere = "south"` 與 `southernHemisphereNote` 提醒季節差異。
4. **農曆閏月**：使用 `calendar: "lunar"` 時，閏月出生請額外傳入 `leap: true`（CLI 旗標 `--leap`）。

---

## 四、CLI 與 API 執行規範

1. **零心算原則**：所有排盤、起卦、干支、五行、納甲、飛星、稱骨、測字計算一律交由本機 Node.js 腳本或 `https://qi.david888.com/api/*` 執行，嚴禁由 LLM 憑記憶推算。
2. **離線與遠端切換**：
   - 本機腳本預設零相依純 Node.js 計算（或透過 `QIMEN_API_BASE_URL` 指向遠端站台，例如 `https://qi.david888.com`）。
   - 所有腳本均支援 inline JSON、stdin JSON 與 `--flag value` 旗標。
3. **理性與安全邊界**：
   - 核心精神：「傳統智慧，理性解讀；照見當下，指引行動」。
   - 不做絕對宿命論斷、不製造恐慌；醫療、法律、財務重大決策與危機情境應明確引導尋求專業協助。
   - 切勿在請求中夾帶任何密鑰或敏感個資憑證。
