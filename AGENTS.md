# Antigravity Agent Guidelines for 333 Divination Suite

This repository is a production-grade Traditional Chinese metaphysics & reflection suite ("333 一句提醒·照見當下", live at `https://qi.david888.com`), encompassing **12 core modules + cross-system engines**:
Qimen Dunjia (奇門遁甲), Ziwei Doushu (紫微斗數), Liuyao (六爻神卦), Meihua Yishu (梅花易數), Bazi & Korean Saju (八字命理 / 韓式四柱), Yinyuan (月老姻緣), Fengshui & Zeri (易經風水 / 擇日吉時), Waite Tarot & Numerology (韋特塔羅 / 生命靈數), Answerbook (解答之書), Chinese Name Analysis (姓名分析), Cezi (漢字測字), TCM Wellness (中醫五運六氣養生), and Three-System Decision Combo (奇門 × 六爻 × 梅花三卜合參).

---

## 🚨 Mandatory Directives (嚴格執行準則)

1. **嚴禁敷衍與閹割 (Zero Castrated Versions)**:
   - All divination modules must implement complete, authentic classical algorithms and full datasets (100 sticks for Yinyuan, 78 cards for Tarot, 24 mountains & 9 periods for Fengshui, 34 patterns & 3×12 shensha for Ziwei, complete Shensha & Geju for Bazi, 64 Najia hexagrams & Zhu Xi 7 rules for Liuyao, 5-hexagram holographic system & 384 Yao for Meihua, complete 18 Dun & Sanqi Liuyi & Geju for Qimen).
   - No mock/placeholders in production calculation paths. No `.sync-conflict-*` junk files committed or left inside `skills/` or `lib/`.

2. **時間與時區鐵律 (Time & Timezone Iron Law — Server UTC Isolation)**:
   - Production runs on **UTC servers** (e.g. Vercel).
   - **NEVER** parse user `datetime` with raw `new Date(input)` or read `new Date().getHours()` / `new Date().getFullYear()` directly for chart casting.
   - **ALWAYS** use `parseCivilTime`, `resolveEffectiveTimezone`, and `formatCivilIso` from `lib/civil-time.js`:
     - Accept `YYYY-MM-DD HH:MM`, `YYYY-MM-DDTHH:MM:SS`, `YYYY-MM-DDTHH:MM:SS+08:00` (preserve local wall-clock fields; NEVER shift `±HH:MM` to UTC), and UTC `Z` + `timezone`/`timezoneOffset` conversion.
     - Default omitted `datetime` + omitted `timezone`/`timezoneOffset` to **`+08:00` (Asia/Taipei)** on all casting endpoints & CLIs.
     - **NEVER swallow `CivilTimeValidationError`**: invalid explicit dates (e.g. `2026-02-30`) or invalid offsets (e.g. `+15:00`) MUST return HTTP `400`, never silently fall back to current time or roll over to March 2.
     - Return truthful wall-clock timestamps + explicit `timezone` field (NEVER `.toISOString()` fake `Z` on a civil-field `Date`).
   - Always test time-dependent changes under **`TZ=UTC`**!

3. **新增工具／模組必過 8 層核對清單 (Mandatory 8-Layer New Tool Onboarding SOP)**:
   Whenever you **add a new divination module, tool, or parameter**, or upgrade an existing one, you **MUST** update ALL 8 layers synchronously without exception:
   1. **Core Engine (`lib/*.js`)**:
      - Pure Node.js, zero Python dependencies.
      - Uses `lib/civil-time.js` for all time parsing and strict 400 validation.
      - Aligns `category` / `purpose` normalization with `skills/_shared/CONTRACT.md` (short & full aliases must resolve identically across engines).
   2. **HTTP API & Docs (`app.js`, `lib/api-docs.js`)**:
      - Register deterministic endpoint + optional LLM question endpoint in `app.js`.
      - Document complete schema, parameter enums, defaults, and timezone behavior in `lib/api-docs.js` (`/api/docs`).
   3. **Web UI (`views/*.html`, `public/js/*.js`, `public/css/*.css`)**:
      - Complete input fields (including `gender`, `timezoneOffset` where applicable), radio pill groups, active state highlights, form validation, and localized UX.
   4. **WebMCP Standard (`public/js/webmcp.js`)**:
      - Register tool definition with identical JSON Schema properties, enums, and defaults as `lib/api-docs.js`. Never send raw `new Date().toISOString()` without `timezoneOffset`.
   5. **MCP Bridge & TypeScript Server (`mcp-bridge.js`, `mcp/src/tools/*.ts`)**:
      - Expose the tool and ALL parameters (`datetime`, `timezone`, `category`/`purpose`, `gender`, etc.) in both `mcp-bridge.js` and `mcp/src/tools/divination.ts`.
   6. **Unified Skill System (`skills/`) & Installer (`packages/888qi-fortune/`)**:
      - Add/update `skills/<tool>-consultant/SKILL.md` following the unified template:
        - Strictly **mutually exclusive `description`** (state when to trigger AND when to defer to `fortune-router` or another skill).
        - Canonical self-hosted URL header (`https://qi.david888.com/skills/<name>/SKILL.md`), router link (`/skills/SKILL.md`), and shared contract link (`/skills/_shared/CONTRACT.md`).
        - Update-check block (`npx -y 888qi-fortune@latest update --if-stale`).
        - 100%-verified CLI flags & HTTP API endpoints (ZERO phantom flags; every documented script must implement every documented flag).
      - **MANDATORY**: Register the new tool in the Intent Routing Matrix inside **`skills/fortune-router/SKILL.md`** so LLMs always know unambiguously which single tool to choose!
      - If adding new shared time/category rules, update **`skills/_shared/CONTRACT.md`** (Single Source of Truth).
      - **MANDATORY Package Sync & Version Bump**: Whenever `skills/`, `packages/888qi-fortune/`, `llms.txt`, `lib/api-docs.js`, or any API / CLI contract changes (internal `lib/`/`data/`/`lang/` algorithm-only changes do NOT require a bump per §4), bump `packages/888qi-fortune/package.json` version, run `node scripts/sync-fortune-package.js` to sync lightweight `skills/` to `packages/888qi-fortune/bundle/`, bump `Spec Version` / `skillsPackageVersion` in both `llms.txt` and `lib/api-docs.js`, and remind the user to run `cd packages/888qi-fortune && npm publish` if npm auth is required.
   7. **Self-Hosted `qi.david888.com` Agent Index (`llms.txt` & `app.js` `/skills/*`)**:
      - Update **`llms.txt`** (Quick Router + Modules + APIs and Agent Tools).
      - **IRON RULE**: All Skill, Contract, API Docs, and WebMCP links in `llms.txt` MUST point to **`https://qi.david888.com/...`** (served as raw Markdown/JSON/JS by `app.js`), NEVER to `github.com/.../blob/main/...` HTML pages! (GitHub repo link belongs in `## Optional` only.)
   8. **Tests & Docs (`test/*.test.js`, `README.md`, `CHANGELOG.md`)**:
      - Add unit & HTTP route tests including `TZ=UTC` verification and invalid-input HTTP 400 checks.
      - Update `README.md` parameter alignment table and add a dated (`YYYY-MM-DD`) entry in `CHANGELOG.md`.
      - Run `npm test` and `npm run lint` to confirm zero regressions.

4. **純線上單一真相來源與 `888qi-fortune` 套件發布鐵律 (Online API-First & Pre-Release Sync Iron Law)**:
   - **禁止離線計算打包**：所有占算演算法（`lib/`、`data/`、`lang/`）一律集中於線上伺服器 `https://qi.david888.com` 執行，**嚴禁**新增或打包本機離線計算腳本（`*_cli.js`）進 `888qi-fortune`，以確保每次演算法修復推上 Vercel 後立即對所有客戶端生效，絕不讓舊版客戶端繼續算錯。
   - **觸發條件**：
     - 單純修改 `lib/`、`data/`、`lang/` 內部演算法（未異動 API 契約或 `skills/`）：直接推上 Vercel 即全體生效，**無需升版或重發 `888qi-fortune`**。
     - 只要異動到 `skills/`、`packages/888qi-fortune/`、`llms.txt`、`lib/api-docs.js`、或任何 API / CLI 契約，**在 `git push` 之前（不等使用者提醒）必須主動走完下列 5 步**：
       1. **升版**：調升 `packages/888qi-fortune/package.json` 的 `version`（SemVer：修復 +patch、新增參數/功能 +minor、破壞性變更 +major）。
       2. **同步打包**：執行 `node scripts/sync-fortune-package.js` 同步輕量 `skills/` 至 `packages/888qi-fortune/bundle/`（不含 `lib/`/`data/`/`lang/`），並執行 `TZ=UTC node --test test/skills.test.js` 驗證。
       3. **同步線上版本標記**：同步更新 `llms.txt` 頂部 `Spec Version` / `Skills Package` 與 `lib/api-docs.js` 的 `specVersion` / `skillsPackageVersion` / `updatedAt`。
       4. **檢查 npm 登入狀態並主動發布或提醒**：執行 `npm whoami` 與 `npm view 888qi-fortune version`；若未登入（`E401`/`ENEEDAUTH`），**必須在回覆最顯眼處主動提醒使用者**執行 `npm login` 與 `cd packages/888qi-fortune && npm publish`。
       5. **同步記錄**：於 `CHANGELOG.md` 註明本次版本號與套件同步紀錄。

5. **文化素養與正向引導 (Professional Metaphysics Persona)**:
   - Adhere to the core motto: "傳統智慧，理性解讀；照見當下，指引行動".
   - Do not make absolute supernatural predictions or create fear/anxiety; empower the user with concrete, constructive next actions.

6. **極致視覺轉換率與高質感 UI 設計規範 (High-Converting & Aesthetic UI Design System - "Punchy & Prominent")**:
   - **全面貫徹「精簡吸睛、高對比底色、放大字重、微光暈懸浮」設計風格**：所有跨模組導流卡片、特色功能橫幅（Banners）、推薦標籤與重點互動元件均須嚴格採用此標準，杜絕平淡灰白底與微型小字。
   - **文案原則 (Punchy & Concise Copy)**：
     - 主標題精煉直擊好奇心（如「💍 看出你未來另一半」、「⚡ 男生真實尺寸速測」），杜絕長篇生硬的術語標題。
     - 必備高對比彩色膠囊小標籤（Badges，如「🔥 夫妻宮直斷」、「🔥 隱私雙核」），放置於主標題旁。
     - 副標題直擊用戶核心關切（如「大你幾歲？長相、性格與相遇時機全揭秘」），字數精煉、口語流暢。
     - 行動呼籲（CTA）按鈕必須具備指向箭頭與強烈動詞（如「立即揭秘 ➔」、「立即測算 ➔」），嚴禁平淡的「送出」或「確定」。
   - **字體層次與視覺呼吸感 (Typography & Hierarchy)**：
     - 主標題：`17px - 18px`，`font-weight: 800`，微縮字距（`-0.2px`），醒目不突兀。
     - 副標題：`13.5px`，`font-weight: 500`，舒適行高（`1.4 - 1.5`），文字清晰易讀。
     - 圖標容器：`46px - 48px` 圓角（`border-radius: 12px`）半透明懸浮玻璃容器，內嵌 `28px - 34px` 大圖標。
     - 按鈕規格：`14px` 粗體（`font-weight: 700`），`padding: 8px 18px`，精緻圓角膠囊（`border-radius: 20px`）。
     - 表單呼吸感：表單輸入框與送出按鈕間必須保持 `24px - 26px` 呼吸間距（使用 `.suite-submit-container`），嚴禁擠壓緊貼。
   - **底色、漸層與微光暈陰影 (Vibrant Gradients & Ambient Glow)**：
     - 杜絕與米白/淺灰背景融為一體的平淡白底或細灰邊框。
     - 必須採用「高對比雙色/三色亮麗漸層」＋「1.5px~2px 飽和色邊框」＋「同色系環境光暈陰影（Ambient Glow Box-Shadow）」：
       - **感情/姻緣/桃花**：浪漫玫瑰粉漸層（`#fff0f3` ~ `#ffd1dc`）＋粉紅邊框（`#fda4af`）＋玫瑰光暈（`rgba(244, 63, 94, 0.16)`）＋珊瑚粉漸層按鈕。
       - **活力/尺寸/實戰/神速**：暖金琥珀漸層（`#fffbeb` ~ `#fde68a`）＋金琥珀邊框（`#fcd34d`）＋琥珀光暈（`rgba(245, 158, 11, 0.16)`）＋琥珀金漸層按鈕。
       - **智慧/事業/財運**：翡翠綠或群青藍漸層＋飽和邊框＋微光陰影。
     - Hover 動態回饋：微幅浮起（`transform: translateY(-2px)`）搭配光暈加深擴散，強化可點擊暗示。
     - 暗黑模式（Dark Mode）嚴格適配：採用半透明深色微光玻璃漸層（如 `rgba(..., 0.24)`）搭配彩色發光邊框，杜絕反白刺眼或失去對比度。
   - **響應式適配 (Mobile First)**：
     - 採用 `repeat(auto-fit, minmax(320px, 1fr))` 彈性網格，在手機螢幕（`< 768px`）自動轉為優雅單欄堆疊，觸控標靶清晰（按鈕高度與間距適中），杜絕橫向破版溢出。
