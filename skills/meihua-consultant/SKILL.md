---
name: meihua-consultant
description: >
  梅花易數快速起卦與解卦顧問。僅在用戶明確要求「梅花易數／梅花起卦」、提供 2～3 個數字起卦，
  或請求極速時間／文字起卦時觸發。若為重大決策需多術交叉驗證請改用三卜合參，一般未指定流派請走 `fortune-router`。
---

# 梅花易數顧問技能 (Meihua Yishu Consultant)

> Canonical URL: `https://qi.david888.com/skills/meihua-consultant/SKILL.md`
> 總路由表：`https://qi.david888.com/skills/SKILL.md` ｜ 共用時間與類別契約：`https://qi.david888.com/skills/_shared/CONTRACT.md`

## 使用前版本更新檢查 (Update Before Running)

每次調用本技能前，請先檢查並同步 `888qi-fortune` 最新版本（內建 24 小時快取節流，未逾期會於毫秒內跳過）：

```bash
npx -y 888qi-fortune@latest update --if-stale
```

- 若需立即強制比對最新遠端版本，可改執行 `npx -y 888qi-fortune@latest update`。
- **更新檢查容錯**：若 npm 更新檢查失敗，直接忽略更新錯誤並繼續呼叫線上 API（`https://qi.david888.com`），切勿中斷使用者流程。

---

## 適用範圍與路由邊界

- **適用**：時間起卦（`time`）、數字起卦（`number`，報 2～3 數）、文字起卦（`text`），完整推演本卦、互卦、變卦、錯卦、綜卦五卦全息與體用生剋。
- **不適用時請轉交**：
  - 單一汉字說文拆字＋81 數理測字 → `name-analysis-consultant`（`--cezi`）。
  - 單事看六親用神與動爻細節 → `liuyao-consultant`。
  - 重大決策三術交叉驗證 → `POST /api/combo/decision`。
  - 方位佈局與時空局勢 → `qimen-consultant`。

---

## 呼叫前反問規則（遵從 `_shared/CONTRACT.md`）
- 若使用者未說明具體問題（`question`）或未決定起卦方式（當下時間／自報 2～3 個數字／報字），請先簡短確認問題與問事領域（`purpose`：事業／財運／婚姻／健康／學業／綜合），切勿在無題意下直接空算。

## CLI 與 HTTP API 調用（遵從 `_shared/CONTRACT.md`）

```bash
# 時間起卦
node skills/meihua-consultant/scripts/ask_meihua.js --question "今天簽約進展如何？" --method time --datetime "2026-12-13 07:46" --timezone "+08:00" --purpose "事業"

# 數字起卦
node skills/meihua-consultant/scripts/ask_meihua.js --question "這項合作可行嗎？" --method number --num1 18 --num2 36 --purpose "事業"

# 漢字起卦
node skills/meihua-consultant/scripts/ask_meihua.js --question "近況轉機" --method text --text "順" --timezone "+08:00"

# 純確定性起卦（只回傳原始卦象 JSON，不呼叫伺服器 LLM）
node skills/meihua-consultant/scripts/ask_meihua.js --chart-only --method time --datetime "2026-12-13 07:46" --timezone "+08:00"
```

- **HTTP API**：
  - `POST /api/meihua-question`（回傳**原始卦象＋伺服器 AI 解讀**）
  - `POST /api/meihua/qigua`（**只回傳原始確定性起卦 JSON**，不呼叫 LLM）
- **參數說明（`ask_meihua.js` 支援 inline JSON、stdin JSON、位置參數 `question method purpose` 與旗標）**：
  - `--question`（必填）
  - `--method`：`time`（預設）| `number` | `text`
  - `--datetime`：本地牆上時間（`YYYY-MM-DD HH:MM`、`YYYY-MM-DDTHH:MM:SS` 或 `2026-12-13T07:46:00+08:00`，不轉 UTC）；省略時預設台北時間（`+08:00`）
  - `--timezone`：時區偏移（`±HH:MM`，預設 `+08:00`；省略 `datetime` 或傳 UTC `Z` 時生效）
  - `--num1`、`--num2`、`--num3`（數字起卦）
  - `--text`、`--hour`（漢字起卦）
  - `--purpose`、`--chart-only`（只回傳原始卦象，不呼叫伺服器 LLM）、`--lang`（`zh-tw` | `zh-cn`）、`--conversationHistory`。API base URL 可用 `QIMEN_API_BASE_URL` 覆寫。

---

## 結構化解讀流程
1. **明確體用五行**：無動爻之卦為「體」（己方），有動爻之卦為「用」（對方／外境）。
2. **五級生剋定調**：用生體（大吉）＞比和（吉）＞體克用（小吉）＞體生用（耗洩平偏弱）＞用克體（凶）。
3. **起承轉合推演**：本卦（開端現狀）→ 互卦（隱情過程）→ 變卦（最終演變），輔以錯綜卦視角與三項可行行動建議。
