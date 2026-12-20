---
name: name-analysis-consultant
description: >
  中文姓名分析、命名候選生成與單字測字占事顧問。僅在用戶提供 2–8 字中文姓名要求五格剖象驗證、
  提供姓氏要求取名候選（結合 CCNC 365 萬筆語料與選填八字喜用），或提供單一漢字要求「測字占事」時觸發。
  若為一般時間起卦或非漢字事件占斷，請交由 `fortune-router`。
---

# 中文姓名分析與測字占事顧問 (Name Analysis & Cezi Consultant)

> Canonical URL: `https://qi.david888.com/skills/name-analysis-consultant/SKILL.md`
> 總路由表：`https://qi.david888.com/skills/SKILL.md` ｜ 共用契約：`https://qi.david888.com/skills/_shared/CONTRACT.md`

## 使用前版本更新檢查 (Update Before Running)

每次調用本技能前，請先檢查並同步 `888qi-fortune` 最新版本（內建 24 小時快取節流，未逾期會於毫秒內跳過）：

```bash
npx -y 888qi-fortune@latest update --if-stale
```

- 若需立即強制比對最新遠端版本，可改執行 `npx -y 888qi-fortune@latest update`。
- **離線與受限環境容錯**：若當前環境無網路、npm 受限或更新失敗，請直接忽略更新錯誤並繼續使用本機已安裝腳本完成占算，切勿中斷使用者流程。

---

## 適用範圍與路由邊界

- **適用**：2–8 字中文姓名驗證（`--verify`）、1–4 字名字候選生成（`--generate`）、單一漢字說文拆字＋81 數理＋梅花字卦測字占事（`--cezi`）。
- **不適用時請轉交**：純時間／數字起卦 → `meihua-consultant`；重大決策多術交叉驗證 → `fortune-router`（三卜合參）。


以線上姓名與測字 API（`https://qi.david888.com`）進行中文姓名驗證、命名候選整理與單字測字占事。輸出只供文化參考，不做命運保證或恐懼式解讀。

## 指令

薄型 HTTP 腳本：`scripts/ask_name_analysis.js`（預設呼叫 `https://qi.david888.com`，可用 `QIMEN_API_BASE_URL` 覆寫）。支援 inline JSON、stdin JSON 與命令列旗標。

### 驗證姓名（`POST /api/name-analysis/verify`）

```sh
node skills/name-analysis-consultant/scripts/ask_name_analysis.js --verify --name 王小明 --surname 王 --profile taiwanKangxi
```

必填 `--name`：2–8 個漢字。可選 `--surname` 明確指定姓名開頭的 1–7 個漢字；若省略，從姓氏索引推測並回報切分歧義。`--profile` 為 `taiwanKangxi`（預設）或 `modern`。

### 產生命名候選（`POST /api/name-analysis/generate`）

```sh
node skills/name-analysis-consultant/scripts/ask_name_analysis.js --generate --surname 歐陽 --given-name-length 3 --name-style feminine --limit 20
```

- `--surname`：1–3 個漢字。
- `--given-name-length`：名字部分 1–4 個漢字；完整姓名最長 7 個漢字。
- `--include-chars`、`--exclude-chars`：硬性必含／排除漢字。
- `--desired-elements`：五行偏好（如 `["木","水"]`）；只影響候選排序，缺失五行不補猜。
- `--name-style`：`auto`（預設）、`feminine`、`masculine` 或 `neutral`。
- `--limit`：最多 50，預設 20。
- `--profile`：`taiwanKangxi` 或 `modern`。

stdin 範例：

```sh
echo '{"mode":"verify","name":"歐陽明月清風","profile":"taiwanKangxi","chartOnly":true}' | node skills/name-analysis-consultant/scripts/ask_name_analysis.js
```

### 測字占事（`POST /api/name-analysis/cezi` / `/api/name-analysis-question`）

```sh
node skills/name-analysis-consultant/scripts/ask_name_analysis.js --cezi --char 安 --question "近期轉職是否順利？" --birth-date 1990-05-15
```

- 必填 `--char`（或 `--text` / `--character`）：單一正體或簡體漢字。
- 可選 `--question`（或 `--matter`）：欲占問之事項。
- 可選 `--birth-date` 與 `--birth-sex`：與八字命盤喜用神進行五行互補合參。

## 呼叫前反問規則（禁止裝死猜字）
- **驗證姓名（`verify`）**：缺少完整 2～8 字漢字姓名時必須先詢問；若為複姓可順帶確認姓氏。
- **輔助命名（`generate`）**：至少需先確認**姓氏（`surname`）**與命名風格／字數偏好。
- **漢字測字（`cezi`）**：必須先請使用者憑直覺報出 **1 個漢字（`char`）** 與**想占問的事情（`question`）**，嚴禁由 LLM 替使用者隨便挑字測算。

### API 端點

本服務亦提供完整 RESTful API：
- `POST /api/name-analysis/verify`：姓名結構與五格筆畫驗證
- `POST /api/name-analysis/generate`：依姓氏與偏好條件產生命名候選
- `POST /api/name-analysis-question`：姓名分析與 LLM 深度問答（支援 `mode: "cezi"` 測字問答）
- `POST /api/name-analysis/cezi`：漢字測字占事象數義理直斷（純排盤計算）

## 輸出方法與限制

- 全名驗證限制 2–8 字；名字可有 1–4 字。姓氏可手動指定，複姓邊界以索引建議。索引不是完整的歷史姓氏名錄。
- 筆畫、字音、字義、部首、字形與可得五行來自已標示版本的字庫。沒有資料時明確回報缺漏。多音字不做語境消歧。
- 五格與 81 數理為傳統算法之一，按數字 1–81 循環查表。三才以末位數分五行。三字以上名字採標示的延伸算法，各流派口徑不同。
- 生肖部首喜忌未啟用，因目前未找到權利與完整性均明確的資料源。出生資料不是此功能必需輸入，也不應要求使用者提供。
- 若使用者明確提供出生資料，可選擇本地八字喜用五行對照。候選只將符合字列出並作軟性排序，不計算單一適配分數。命名風格採專案編輯整理的當代用字傾向，並在方法檔與每筆候選中揭露；不將其當成性別身份判斷。字表來源與限制見 `data/name-analysis/SOURCES.md`。
- 命名候選只使用專案獨立整理的常用姓名字池並依可檢視條件排序。候選不是單一吉凶總分，也不保證適合個人；請自行確認語意、讀音、書寫與家族文化。

## 資料來源與授權

詳細來源、欄位、版本與授權見 `data/name-analysis/SOURCES.md`。隨專案再散布時保留 `data/name-analysis/licenses/` 下的原授權聲明。引擎以 Node.js 獨立實作，沒有 Python 或外部線上命名服務相依。

## 網站紀錄與資料傳送

網站與線上薄型 CLI（`ask_name_analysis.js` 皆轉發至 `https://qi.david888.com`）的姓名驗證、取名及補充分析會把請求輸入、計算結果與可用的 AI 回覆送至站方已設定的私有 Discord webhook 作為遙測與除錯紀錄（已停用 `removeVerificationTokens` 欄位剔除）。若執行補充分析（`/api/name-analysis-question`），姓名與確定性分析結果會送至設定的 LLM，原始出生日期與時間不放入 LLM prompt；純確定性端點（`/api/name-analysis/{verify,generate,cezi}`）不呼叫 LLM。
