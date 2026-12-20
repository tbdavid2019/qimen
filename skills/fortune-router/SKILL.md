---
name: fortune-router
description: >
  333 術數套件總路由（Master Router）。當使用者提出一般運勢、人生抉擇、感情、工作、財務、擇日、風水、起名、養生等諮詢，
  且尚未明確指定單一特定術數流派時，優先使用本技能查閱互斥路由表，再精準分派到唯一最適合的子技能或 API。
  若使用者已明確點名特定術數（例如「幫我排奇門」「抽塔羅」「算紫微」），可直接交給對應子技能。
---

# 333 術數總路由技能 (Fortune Master Router)

> Canonical URL: `https://qi.david888.com/skills/SKILL.md`
> 共用時間與類別契約：`https://qi.david888.com/skills/_shared/CONTRACT.md`
> 全站 API 文件：`https://qi.david888.com/api/docs`

## 使用前版本更新檢查 (Update Before Running)

```bash
npx -y 888qi-fortune@latest update --if-stale
```

若 npm 更新檢查失敗，直接忽略更新錯誤並繼續呼叫線上 API（`https://qi.david888.com`）。

---

## 意圖路由決策表（嚴格互斥，一次只選最適主工具）

面對使用者提問時，依「問題類型 × 已知資訊」直接鎖定**唯一主工具**，不要讓多個術數技能同時搶觸發：

| 編號 | 使用者核心意圖與已知條件 | 首選工具 / Skill | 對應 API 端點 | 站內 Skill 文件 |
|---|---|---|---|---|
| **1** | **重大人生／商業決策需要多術交叉驗證**（轉職、投資、簽約、重大取捨，無需生辰） | **三卜合參 (`combo`)**（奇門×六爻×梅花） | `POST /api/combo/decision` | `/skills/liuyao-consultant/SKILL.md` |
| **2** | **看時空局勢、有利方位、主客動靜、談判／出行策略** | `qimen-consultant`（奇門遁甲） | `POST /api/qimen-question` / `GET /api/qimen` | `/skills/qimen-consultant/SKILL.md` |
| **3** | **單一具體事件細斷成敗、用神旺衰、動爻轉折與應期**（或提供 6 爻數字） | `liuyao-consultant`（六爻神卦） | `POST /api/liuyao-question` / `POST /api/liuyao` | `/skills/liuyao-consultant/SKILL.md` |
| **4** | **快速靈感決斷、報 2～3 個數字、或報字起卦** | `meihua-consultant`（梅花易數） | `POST /api/meihua-question` / `POST /api/meihua/qigua` | `/skills/meihua-consultant/SKILL.md` |
| **5** | **看一生命格、五行喜用、大運流年、稱骨、韓式四柱（K-Saju）**（需出生年月日時） | `bazi2-consultant`（八字／K-Saju） | `POST /api/bazi2/chart` / `POST /api/saju/chart` | `/skills/bazi2-consultant/SKILL.md` |
| **6** | **看紫微十二宮、十四主星、四化格局、13 大專題、未來另一半、雙人紫微合盤**（需出生年月日時） | `ziwei-consultant`（紫微斗數） | `POST /api/ziwei/chart` / `/api/ziwei/spouse` / `/api/ziwei/match` | `/skills/ziwei-consultant/SKILL.md` |
| **7** | **感情合婚、生肖配對、桃花運勢、月老靈籤 100 首、紅線測算** | `yinyuan-consultant`（月老姻緣） | `POST /api/yinyuan/reading` / `POST /api/yinyuan/match` | `/skills/yinyuan-consultant/SKILL.md` |
| **8** | **陽宅／辦公室風水、九宮飛星、羅盤 24 山、門主灶、煞氣化解、搬家開業擇日吉時** | `fengshui-consultant`（易經風水與擇日） | `POST /api/fengshui/report` / `/api/fengshui/evaluate-layout` / `POST /api/zeri/search` | `/skills/fengshui-consultant/SKILL.md` |
| **9** | **西方韋特塔羅牌陣、自我覺察、或西元生日生命靈數** | `tarot-consultant`（韋特塔羅與生命靈數） | `POST /api/tarot/reading` / `POST /api/tarot/numerology` | `/skills/tarot-consultant/SKILL.md` |
| **10** | **中文姓名評分、新生兒／改名候選生成、或單一漢字測字占事** | `name-analysis-consultant`（姓名與測字） | `POST /api/name-analysis/verify` / `/generate` / `/cezi` | `/skills/name-analysis-consultant/SKILL.md` |
| **11** | **中醫五運六氣、二十四節氣養生、十二時辰子午流注調理** | `bazi2-consultant`（`--mode wellness`） | `POST /api/bazi2/yunqi-wellness` / `POST /api/wellness-question` | `/skills/bazi2-consultant/SKILL.md` |
| **12** | **只要一句直覺啟發或默念抽一句解答之書** | `answerbook-consultant`（解答之書） | `POST /api/answerbook-question` | `/skills/answerbook-consultant/SKILL.md` |

---

## 快速分流規則（3 秒決策樹）

1. **使用者點名術數了嗎？**
   - 是 → 直接進該術數對應的子技能（不重複開其他技能）。
2. **使用者給了出生年月日時嗎？**
   - 要看一生命格／喜用神／五行／大運 → `bazi2-consultant`。
   - 要看十二宮／主星格局／未來伴侶畫像／雙人紫微合盤 → `ziwei-consultant`。
   - 要看合婚／桃花／月老籤 → `yinyuan-consultant`。
   - 要看生命靈數 → `tarot-consultant`。
3. **使用者沒給生辰，在問一件具體事情？**
   - 重大決策且想交叉驗證 → **三卜合參**（`POST /api/combo/decision` 或 `ask_liuyao.js --method combo`；回覆時請標明三術維度：**大勢格局（奇門）｜推進時機（六爻）｜互動磁場（梅花）**，清楚解釋分數差異來自不同決策面向）。
   - 要問有利方位／出門／談判時機 → `qimen-consultant`。
   - 要問單事成敗細節與應期 → `liuyao-consultant`。
   - 報了數字或要超快起一卦 → `meihua-consultant`。
   - 給了一個漢字要拆字 → `name-analysis-consultant`（`--cezi`）。
   - 偏好西方心理覺察 → `tarot-consultant`。
   - 只想抽一句話 → `answerbook-consultant`。

---

## 呼叫前必檢三件事（詳見 `_shared/CONTRACT.md`）

1. **缺必填資訊先反問，禁止裝死亂填預設值**：若使用者未給具體問題、領域、生辰（日期／時辰／性別／農曆閏月）、房屋坐向、合婚雙方資料或測字漢字，**嚴禁偷填範例值（如 `1990-05-15`、`綜合運勢`、`南`、`男`）直接開算**；請先用 1 則簡短條列回覆一次問齊（八字／紫微可順帶問出生地城市並由你自行換算 `longitude`/`latitude`/`isDST`）。
2. **時間**：傳本地牆上時間（`YYYY-MM-DD HH:MM` 或 `2026-12-13T07:46:00+08:00`），或傳 UTC `Z` 並加 `timezone: "+08:00"`；省略時預設 `+08:00`。
3. **領域（`category` / `purpose`）**：問工作必傳 `事業` 或 `事業升遷`；問財必傳 `財運` 或 `求財投資`；問感情必傳 `感情`/`婚姻`/`戀愛婚姻` 並附 `gender`；切勿偷懶留預設 `綜合運勢`。
