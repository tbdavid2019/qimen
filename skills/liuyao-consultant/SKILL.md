---
name: liuyao-consultant
description: >
  六爻神卦（京房納甲）與「奇門 × 六爻 × 梅花」三卜合參顧問。僅在用戶明確要求「六爻／納甲／文王卦」、
  提供 6 爻數值（6/7/8/9）、要求三枚銅錢／大衍筮法起卦，或進行重大決策「三卜合參 (`--method combo`)」時觸發。
  一般未指定流派之人生提問請先走 `fortune-router`。
---

# 六爻神卦與三卜合參顧問技能 (Liuyao & Decision Combo Consultant)

> Canonical URL: `https://qi.david888.com/skills/liuyao-consultant/SKILL.md`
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

- **適用**：
  - 京房納甲六爻單事細斷（銅錢 `coins`、大衍 49 策 `dayan`、時間 `datetime`、手動 6 爻 `manual`）。
  - **重大決策三卜合參（`--method combo` / `POST /api/combo/decision`）**：以確定性時間起卦同步整合奇門遁甲、六爻神卦與梅花易數。
- **不適用時請轉交**：
  - 單純需要方位佈局／談判主客局勢 → `qimen-consultant`。
  - 報數字極速問事 → `meihua-consultant`。
  - 一生命格與大運流年 → `bazi2-consultant` / `ziwei-consultant`。

---

## 關鍵參數規範（遵從 `_shared/CONTRACT.md`）

### 0. 呼叫前反問規則（禁止裝死亂填預設值）
- 若使用者未說明**具體單一問題**或**問事領域**（工作／財運／感情／學業／健康等），請先簡短反問確認，**切勿直接留預設 `綜合運勢`**（會導致用神錯鎖世應而非官鬼／妻財）。
- 若占問**感情／婚姻／復合**且未告知性別，**必須先問性別（`gender: "男" | "女"`）**，因男看妻財、女看官鬼，不可靜默預設男性。

### 1. 時間與時區（伺服器 UTC vs. 本地牆上時間）
- 遠端伺服器以 UTC 運行。`datetime` 支援 `YYYY-MM-DD HH:MM`、`YYYY-MM-DDTHH:MM:SS` 或帶偏移 ISO（如 `2026-12-13T07:46:00+08:00`，**直接保留本地牆上時間，絕不轉 UTC**）。
- 傳入 UTC `Z` 字串（如 `2026-12-12T23:46:00Z`）時必須搭配 `timezone: "+08:00"`（或 `timezoneOffset`）。
- 省略 `datetime` 時預設台北時間（`+08:00`）。非法日期（如 `2026-02-30`）一律嚴格報錯（HTTP 400），絕不靜默改為當前時間。

### 2. `category` 領域對照（切勿留預設 `綜合運勢`）
| 問事主題 | 合法值（短／全詞完全等效） | 六爻鎖定用神 | 三卜合參奇門對應 |
|---|---|---|---|
| 工作／轉職／升遷 | `事業`、`事業升遷` | 官鬼 | 事業 |
| 求財／投資／生意 | `財運`、`求財投資` | 妻財 | 財運 |
| 感情／婚姻／復合 | `感情`、`婚姻`、`戀愛婚姻`（必附 `gender`） | 男：妻財／女：官鬼 | 婚姻 |
| 考試／學業／合約 | `學業`、`考試學業` | 父母 | 學業 |
| 健康／平安 | `健康`、`身體健康` | 子孫 | 健康 |
| 求子／生產 | `求子生產` | 子孫 | 綜合 |
| 合夥／出行／重大抉擇／綜合 | `合夥創業`、`出行尋物`、`重大抉擇`、`綜合運勢` | 世應（含世爻月令旺衰） | 綜合 |

---

## CLI 與 HTTP API 調用

```bash
# 1. 線上純排盤 JSON（POST /api/liuyao，支援 coins / dayan / datetime / manual）
node skills/liuyao-consultant/scripts/ask_liuyao.js --chart-only --question "今年投資運勢" --category "財運" --method coins
node skills/liuyao-consultant/scripts/ask_liuyao.js --chart-only --question "轉換工作跑道" --category "事業" --lines 789687

# 2. 重大決策三卜合參（POST /api/combo/decision，確定性時間起卦）
node skills/liuyao-consultant/scripts/ask_liuyao.js --method combo --question "下個月轉職是否順利？" --category "事業" --datetime "2026-12-13 07:46"

# 3. 線上排盤＋AI 解讀（POST /api/liuyao-question）
node skills/liuyao-consultant/scripts/ask_liuyao.js --question "下個月轉職是否順利？" --category "事業升遷" --method datetime --datetime "2026-12-13 07:46"
```

### 支援端點與旗標（全走 `https://qi.david888.com` 線上 API）
- **HTTP API**：
  - `POST /api/liuyao`（純排盤 JSON；支援 `method: "coins" | "dayan" | "datetime" | "manual"`）
  - `POST /api/liuyao-question`（排盤＋AI 解讀）
  - `GET / POST /api/liuyao/toss-coin`（單次模擬三枚銅錢搖卦，回傳 `coins: [2|3, 2|3, 2|3]`、`value: 6|7|8|9` 與 `description`；可連搖 6 次收集初爻至上爻後，以 `method: "manual"` + `lines` 送入 `/api/liuyao` 或 `/api/liuyao-question`）
  - `POST /api/liuyao/cast-dayan`（大衍之數 49 策三變成爻，回傳 6 位爻值字串 `lines`）
  - `POST /api/combo/decision`（三卜合參確定性計算：`question`、`category`、`datetime`、`timezone`、`gender`）
- **`ask_liuyao.js`（線上薄型 HTTP CLI）**：支援 inline JSON、stdin JSON 與旗標 `--chart-only`、`--question`、`--method coins|dayan|datetime|manual|combo|toss-coin|cast-dayan`、`--lines`（6 位 6/7/8/9）、`--category`（上述完整對照表所有值）、`--gender` / `--sex`（`男` | `女`）、`--datetime`、`--timezone`（預設 `+08:00`）、`--timezoneOffset`。可用 `QIMEN_API_BASE_URL` 覆寫站址。

---

## 結構化解讀流程
1. **鎖定用神與伏神**：明確說明主用神在盤中位置、月令旺相休囚死、日辰沖合、旬空、月破；若本卦不現則依飛神與伏神生剋論斷。
2. **審視世應與動爻**：世為己、應為彼；結合朱熹《易學啟蒙》七條動變占法判讀轉折點與應期。
3. **三卜合參對照（combo 模式）**：務必標明三體系各自衡量的維度——**大勢格局（奇門）｜推進時機（六爻）｜互動磁場（梅花）**，如實呈現各維度分數與分歧點（不硬平均掩蓋矛盾，亦不讓用戶誤以為三術互相打架），給出方位、節奏與風險防線三項具體行動。
