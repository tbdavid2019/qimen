---
name: answerbook-consultant
description: >
  解答之書直覺啟示顧問。僅在用戶明確要求「解答之書／抽一句話／默念解答」時觸發。
  若需要系統性命理排盤、事件吉凶推演或決策分析，請交由 `fortune-router` 路由至對應術數技能。
---

# 解答之書顧問技能 (Answerbook Consultant)

> Canonical URL: `https://qi.david888.com/skills/answerbook-consultant/SKILL.md`
> 總路由表：`https://qi.david888.com/skills/SKILL.md` ｜ 共用契約：`https://qi.david888.com/skills/_shared/CONTRACT.md`

## 使用前版本更新檢查 (Update Before Running)

每次調用本技能前，請先檢查並同步 `888qi-fortune` 最新版本（內建 24 小時快取節流，未逾期會於毫秒內跳過）：

```bash
npx -y 888qi-fortune@latest update --if-stale
```

- 若需立即強制比對最新遠端版本，可改執行 `npx -y 888qi-fortune@latest update`。
- **更新檢查容錯**：若 npm 更新檢查失敗，直接忽略更新錯誤並繼續呼叫線上 API（`https://qi.david888.com`），切勿中斷使用者流程。

---

## 適用範圍與路由邊界

- **適用**：直接默念抽一句原版解答之書啟示（`direct`），或附帶問題請顧問結合原文進行反思解讀（`question`）。
- **不適用時請轉交**：需要完整數術排盤推演（奇門／六爻／梅花／八字／紫微／塔羅／風水）→ `fortune-router`。

---

## CLI 與 HTTP API 調用

```bash
# 直接默念抽一句
node skills/answerbook-consultant/scripts/ask_answerbook.js --mode direct

# 針對具體問題抽答並解讀
node skills/answerbook-consultant/scripts/ask_answerbook.js --mode question --question "我現在該主動聯繫他嗎？"
```

- **HTTP API**：`POST /api/answerbook-question`
- **參數說明（`ask_answerbook.js` 支援 inline JSON、stdin JSON 與旗標）**：
  - `--mode`：`direct`（預設）| `question`
  - `--question`：欲詢問之問題（`question` 模式使用）
  - `--lang`：`zh-tw`（預設）| `zh-cn`
  - `--conversationHistory`：JSON 對話歷史陣列。API base URL 可用 `QIMEN_API_BASE_URL` 覆寫。

---

## 輸出原則
1. **原文與解讀分離**：清楚引用抽出的原始答案句，再分開呈現反思引導。
2. **理性邊界**：將解答視為當下自我對話的鏡子，不做命運保證；涉及醫療、法律、重大財務或安全危機時引導尋求專業協助。
