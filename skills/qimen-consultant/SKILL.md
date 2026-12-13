---
name: qimen-consultant
description: >
  奇門遁甲專業排盤與解盤技能（mainline-cn-v1 時家拆補法）。僅在用戶明確要求「奇門遁甲／奇門排盤」，
  或需判斷時空方位佈局、出行擇時、主客進退談判策略時觸發。若用戶僅問一般人生決策且未指定流派，
  或需要多術交叉驗證，請交由 `fortune-router`（重大決策改用三卜合參 `POST /api/combo/decision`）。
---

# 奇門遁甲顧問技能 (Qimen Consultant · Mainline-CN-V1)

> Canonical URL: `https://qi.david888.com/skills/qimen-consultant/SKILL.md`
> 總路由表：`https://qi.david888.com/skills/SKILL.md` ｜ 共用時間與類別契約：`https://qi.david888.com/skills/_shared/CONTRACT.md`

## 使用前版本更新檢查 (Update Before Running)

每次調用本技能前，請先檢查並同步 `888qi-fortune` 最新版本（內建 24 小時快取節流，未逾期會於毫秒內跳過）：

```bash
npx -y 888qi-fortune@latest update --if-stale
```

- 若需立即強制比對最新遠端版本，可改執行 `npx -y 888qi-fortune@latest update`。
- **離線與受限環境容錯**：若當前環境無網路、npm 受限或更新失敗，請直接忽略更新錯誤並繼續使用本機已安裝腳本完成占算，切勿中斷使用者流程。

---

## 適用範圍與路由邊界

- **適用**：奇門遁甲排盤、時空局勢分析、有利方位選擇、主客動靜與談判策略、單事擇時進退。
- **不適用時請轉交**：
  - 重大決策需要「奇門 × 六爻 × 梅花」交叉驗證 → `liuyao-consultant` 的 `--method combo` 或 `POST /api/combo/decision`。
  - 單事看六親用神、動爻變化與應期 → `liuyao-consultant`。
  - 報數字或極速起卦 → `meihua-consultant`。
  - 看一生格局與大運流年（提供生辰）→ `bazi2-consultant` / `ziwei-consultant`。

## 必讀參考文檔

- `references/ruleset-mainline.md` — 預設規則說明與主流口徑
- `references/interview.md` — 訪談問題庫與兩輪追問條件
- `references/yongshen.md` — 取用神順序與事項映射表
- `references/geju.md` — 十干克應、三遁吉格與凶格判定
- `references/examples.md` — 實戰解盤範例

---

## 核心工作流程

### 第 1 步：確認起局參數（遵從 `_shared/CONTRACT.md`；缺資料先反問、禁止瞎猜）
1. **所測何事 (`question`)**：具體單一問題。若使用者只說「幫我算奇門／看看運勢」未說明主題，請先簡短反問想問哪件事（工作、財運、感情、學業、健康、出行等），切勿直接留空或猜測。
2. **事項類別 (`purpose`)**：支援 `事業`、`財運`、`婚姻`、`健康`、`學業`、`綜合`（亦相容 `求財`、`感情`、`考試`、`出行`、`官司` 及全詞別名如 `事業升遷` → 自動正規化為 `事業`）。**問工作必傳 `事業`，勿留預設 `綜合`**。
3. **起局牆上時間 (`datetime` / `timezone`)**：
   - 支援 `YYYY-MM-DD HH:MM`、`YYYY-MM-DDTHH:MM:SS` 或帶偏移 ISO（如 `2026-12-13T07:46:00+08:00`，保留本地牆上時間，**不轉 UTC**）。
   - 傳入 UTC `Z` 時須搭配 `timezone: "+08:00"`；省略 `datetime` 時預設台北時間（`+08:00`）。

### 第 2 步：執行確定性排盤（禁止模型心算）

```bash
# 本機純 Node.js 離線排盤
node skills/qimen-consultant/scripts/qimen_cli.js --input '{"question_type":"career","question_goal":"求職結果","datetime":"2026-12-13 07:46"}'

# HTTP API 問答腳本（呼叫 POST /api/qimen-question）
node skills/qimen-consultant/scripts/ask_qimen.js --question "近期轉職談判是否有利？" --purpose "事業" --datetime "2026-12-13 07:46" --timezone "+08:00"
```

### CLI 與 HTTP API 參數對照
- **HTTP API**：
  - `POST /api/qimen-question`（排盤＋AI 解讀）：`question`（必填）、`datetime`、`timezone`（預設 `+08:00`）、`purpose`（相容 `category`）、`mode`（`advanced` | `traditional`）、`lang`（`zh-tw` | `zh-cn`）、`conversationHistory`。
  - `GET /api/qimen`（純排盤 JSON）：`datetime` / `date`+`time`、`timezone`、`purpose`（相容 `category`）、`timePrecisionMode`。
- **`ask_qimen.js`**：支援 inline JSON、stdin JSON、位置參數 `question datetime purpose mode` 與旗標 `--question`、`--datetime`、`--timezone`、`--purpose`、`--mode advanced|traditional`、`--lang`、`--conversationHistory`。可用 `QIMEN_API_BASE_URL` 覆寫 API 站址。
- **`qimen_cli.js`**：支援 `--input JSON`、`--time-input` / `--datetime`、`--timezone`、`--purpose`、`--mode advanced|traditional`。

### 第 3 步：結構化解盤輸出
1. **已確認資訊**：復述事項、牆上時間、時區與 `purpose`。
2. **盤面摘要**：陰陽遁、局數、旬首、旬空、值符落宮與星、值使落宮與門。
3. **用神與依據**：主用神與次用神落宮、星門神克應關係與吉凶格局。
4. **核心判斷**：正面回答成敗趨勢、時機與主客動靜利弊。
5. **行動策略與方位建議**：吉利方位、行動節奏與避忌提醒。
6. **理性提醒**：傳統智慧僅供參考，重大抉擇請結合現實專業評估。
