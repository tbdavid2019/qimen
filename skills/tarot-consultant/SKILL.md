---
name: tarot-consultant
description: >
  韋特塔羅 78 張牌陣與西元生日生命靈數顧問。僅在用戶明確提到「塔羅／抽牌／牌陣／每日一牌／生命靈數／生日九宮格」時觸發。
  若用戶未指定塔羅而問傳統東方占卜、命理或重大決策交叉驗證，請交由 `fortune-router` 分派。
---

# 韋特塔羅與生命靈數顧問技能 (Tarot & Numerology Consultant)

> Canonical URL: `https://qi.david888.com/skills/tarot-consultant/SKILL.md`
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

- **適用**：韋特塔羅 78 張牌（6 大牌陣、四維透鏡、可重現 `seed`、時間因子加權）與西元出生日期生命靈數（1～9 生命數、生日數、九宮格與 12 連線、大阿爾克那靈魂象徵牌）。
- **不適用時請轉交**：
  - 東方單事預測或重大決策三術同參 → `fortune-router`（三卜合參／奇門／六爻／梅花）。
  - 東方命盤大運流年 → `bazi2-consultant` / `ziwei-consultant`。

## 必讀參考文檔

- `references/cards.md` — 78 張牌義、關鍵詞、正逆位與四維透鏡解讀
- `references/spreads.md` — 6 大牌陣（`single`、`three`、`diamond`、`moon`、`horseshoe`、`celtic`）位置定義
- `references/card-relations.md` — 牌間關係、元素分佈、大阿卡納佔比分析原則
- `references/combinations.md` — 經典雙牌組合共振與解讀技巧

---

## 必守規則
0. **呼叫前反問規則（禁止空算）**：抽塔羅牌前若使用者未說明具體困惑（`question`），請先簡短反問想聚焦的主題（感情／事業／抉擇／現況）與偏好牌陣；生命靈數模式若缺少出生日期（`birthDate`），必須先問西曆生日，切勿套用範例日期。
1. **必須先執行抽牌腳本**：嚴禁模型憑空選牌；輸出必附 `seed` 與 `time_factor`。
2. **主權歸用戶**：不用「你一定會」；強調牌面反映當下能量，選擇權在當事人手上。
3. **反巴納姆效應**：行動建議具體到時間與動作，杜絕空泛套話。
4. **生命靈數反思定位**：九宮格屬文化反思工具而非心理測評，缺數不代表能力缺陷。
5. **安全邊界**：不做醫療、法律、投資買賣指令；遇自傷訊號暫停占卜並溫和引導專業協助。

---

## CLI 與 HTTP API 調用

```bash
# 線上純抽牌 JSON（POST /api/tarot/reading）
node skills/tarot-consultant/scripts/ask_tarot.js --chart-only --spread three --question "我該如何突破當前工作瓶頸？"
node skills/tarot-consultant/scripts/ask_tarot.js --chart-only --spread three --seed 12345 --time-factor night

# 生命靈數免 AI 直出（POST /api/tarot/numerology）
node skills/tarot-consultant/scripts/ask_tarot.js --mode numerology --birth-date 1981-08-11

# 線上抽牌＋AI 解讀（POST /api/tarot-question）
node skills/tarot-consultant/scripts/ask_tarot.js --question "感情下一步怎麼走？" --spread three --variant relationship
```

- **HTTP API**：
  - `POST /api/tarot-question`（抽牌＋AI 解讀）
  - `POST /api/tarot/reading`（純抽牌 JSON）
  - `POST /api/tarot/numerology` / `GET /api/tarot/numerology?birthDate=YYYY-MM-DD`（生命靈數免 AI 直出）
  - `GET /api/tarot/cards`（78 張牌庫資料）
- **`ask_tarot.js`（線上薄型 HTTP CLI）參數**：`--chart-only`、`--mode reading|numerology`、`--question`、`--spread single|three|diamond|moon|horseshoe|celtic`、`--variant timeline|situation|relationship|decision`、`--seed`、`--time-factor morning|afternoon|night`、`--birth-date YYYY-MM-DD`、`--lang`、`--conversationHistory`。API base URL 可用 `QIMEN_API_BASE_URL` 覆寫。

---

## 結構化解讀輸出
1. **整體能量概覽**：時間因子、大牌佔比、元素分佈與 `seed`。
2. **牌陣展示與逐牌解讀**：位置、牌名、正逆位，搭配四維透鏡（鏡子＝現狀、窗戶＝盲點、門＝行動、錨＝核心信念）。
3. **牌間關係與綜合行動**：起點 → 張力 → 轉折 → 本週可執行動作，最後以開放式問題把主權交還用戶。
