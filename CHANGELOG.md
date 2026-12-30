# 更新日誌 (Changelog)

所有本專案的重要更新都將記錄在此文件中。

## [2026-12-30]

- **Dependabot 安全更新**：`axios` 更新至 `1.23.0`（修復 `GHSA-26pv-57r2-4g6r`）；`mcp/` 以 overrides 將傳遞相依 `hono` 更新至 `4.13.28`（修復 `GHSA-fchq-xxfc-3c5m`）。

## [2026-12-20]

- **修復 `omp` / `codex` Round 3 最後 2 項發現並同步 `888qi-fortune@2.0.6`**：
  - [public/js/webmcp.js](public/js/webmcp.js)：為 `qimen_question` 與 `meihua_question` 補齊 `category` schema 與轉發優先序（`purpose` 省略或為「綜合」時採用 `category`）。
  - [skills/fortune-router/SKILL.md](skills/fortune-router/SKILL.md)：統一更新檢查容錯為純線上 API 說明；同步 `888qi-fortune@2.0.6`、`bundle/`、[llms.txt](llms.txt) 與 [lib/api-docs.js](lib/api-docs.js)。
- **修復 `omp` / `codex` Round 2 剩餘 P1/P2 並同步 `888qi-fortune@2.0.5`**：
  - [lib/turnstile.js](lib/turnstile.js)：抽離共用 `isTurnstilePlaceholder()`，讓 `isTurnstileEnabled()` 與 `getTurnstileConfigError()` 一致將 `your_turnstile_*` 佔位符視為未配置（確保 `TURNSTILE_FORCE_ENABLE=true` 嚴格 Fail-Closed）。
  - [mcp-bridge.js](mcp-bridge.js)：對齊 `qimen_divination` 的 `purpose`/`category` 優先序與 `mcp/src/tools/divination.ts`。
  - [skills/name-analysis-consultant/SKILL.md](skills/name-analysis-consultant/SKILL.md)：移除矛盾的離線腳本與「沒有外部線上命名服務相依」描述。
  - [public/js/webmcp.js](public/js/webmcp.js)：為 `meihua_question` schema 補齊 `category` 別名；同步 `888qi-fortune@2.0.5`、`bundle/`、[llms.txt](llms.txt) 與 [lib/api-docs.js](lib/api-docs.js)。
- **修復 `codex` / `omp` 審查全部 P1/P2 發現並淨化對外 `SKILL.md` / `llms.txt` / `/api/docs` 邊界（`888qi-fortune@2.0.4`）**：
  - **移除對外文件與網頁小字之內部紀錄揭露**：移除 [views/name-analysis.html](views/name-analysis.html) 與 [views/tarot.html](views/tarot.html) 網頁隱私小字、[public/js/webmcp.js](public/js/webmcp.js) `ziwei_chart_only` / `skipRecord` 中的 Discord 字眼、[skills/name-analysis-consultant/SKILL.md](skills/name-analysis-consultant/SKILL.md) `## 網站紀錄與資料傳送` 整段、[skills/ziwei-consultant/SKILL.md](skills/ziwei-consultant/SKILL.md) 與 [llms.txt](llms.txt) 中的 Discord 紀錄敘述、[skills/_shared/CONTRACT.md](skills/_shared/CONTRACT.md) 中的平台／檔名細節，以及 [lib/api-docs.js](lib/api-docs.js) 中的 Discord webhook 說明與測試端點描述。
  - **修復 `codex` 4 項 P1**：[public/js/webmcp.js](public/js/webmcp.js) `meihua_qigua_time` 缺偏移時補回瀏覽器 `timezoneOffset`（避免 UTC 伺服器誤判牆上時間）；[lib/turnstile.js](lib/turnstile.js) 將 `your_turnstile_*` 佔位符視為未配置憑證；[mcp/src/tools/divination.ts](mcp/src/tools/divination.ts) 正確轉發 `category` 別名並同步重建 `mcp/dist/`。
  - **修復 P2**：[lib/api-docs.js](lib/api-docs.js) `sajuQuestion` / `wellnessQuestion` 改標為 `"POST"` 並補齊 `qimenQuestion.category`；[public/js/webmcp.js](public/js/webmcp.js) `qimen_divination` 補齊 `category` 別名；[lib/email.js](lib/email.js) 改採 `slice(-MAX_EMAIL_HISTORY)` 保留最新 30 則對話。
- **釐清 Skill / `llms.txt` 回傳契約（「原始資料」vs「原始資料＋伺服器 AI 解讀」）並同步 `888qi-fortune@2.0.3`**：
  - 於 [llms.txt](llms.txt) 與 [skills/_shared/CONTRACT.md](skills/_shared/CONTRACT.md) 明確區分確定性端點／`--chart-only`（只回傳原始結構化資料，不呼叫伺服器 LLM）與 `POST /api/*-question`（同時回傳原始命盤＋伺服器 AI 解讀 `answer` / `analysis`）。
  - 補齊 [skills/meihua-consultant/SKILL.md](skills/meihua-consultant/SKILL.md)、[skills/yinyuan-consultant/SKILL.md](skills/yinyuan-consultant/SKILL.md) 與 [skills/fengshui-consultant/SKILL.md](skills/fengshui-consultant/SKILL.md) 的 `--chart-only` 範例與說明（含 `yinyuan` `--mode match`）。
  - 更新 [skills/name-analysis-consultant/SKILL.md](skills/name-analysis-consultant/SKILL.md) 過時的 Discord 紀錄與本機執行描述，並同步 `888qi-fortune@2.0.3`、`bundle/` 與 [lib/api-docs.js](lib/api-docs.js)。
- **補完審查收尾修復（Phase 3 高 ROI 項）並同步 `888qi-fortune@2.0.2`**：
  - **測試與設定對齊**：更新 [test/security-audit-fixes.test.js](test/security-audit-fixes.test.js)（`VULN-01` / `VULN-06b` 對齊現行 HTTP 400 嚴格校驗）；修正 [package.json](package.json) `repository` / `bugs` / `homepage` 為 `tbdavid2019/qimen`；消除 [AGENTS.md](AGENTS.md) §3.6 與 §4 升版觸發條件矛盾；更新 [DEPLOYMENT-vercel.md](DEPLOYMENT-vercel.md)（Node 26、移除 prod 404 的 `/api/llm-test` 檢查、補齊預設模型與問答端點）。
  - **導覽裁切與無障礙**：[public/css/style-new.css](public/css/style-new.css) 桌面 `.navbar-collapse.collapse` 改為 `min-width: 0` + 水平捲動避免 768px–1440px 連結遭裁切；[public/js/divination-suite.js](public/js/divination-suite.js) 為 3 處 `.tarot-card-interactive` 補齊 `role="button"`、`tabindex="0"` 與 `Enter`/`Space` 鍵盤操作；為 `liuyao.html`、`meihua.html`、`fengshui.html`、`answerbook.html`、`bazi2.html`、`cezi.html`、`tarot.html`、`wellness.html` 缺失欄位補齊 `aria-label`。
  - **跨層契約與 i18n 修復**：[lib/llm-analysis.js](lib/llm-analysis.js) 修復 `zh-cn` 提示詞簡繁指令衝突並讓 `analyzeZiweiDomain` 支援 `options.language`；[public/js/webmcp.js](public/js/webmcp.js) 修復 `meihua_qigua_time` 移除客戶端 raw `new Date()` 並註冊 `date_range_normalize`；[mcp/src/services/api.ts](mcp/src/services/api.ts) 支援 `QIMEN_API_BASE_URL`、30s timeout 與伺服器錯誤訊息保留；[mcp-bridge.js](mcp-bridge.js) 與 [mcp/src/tools/divination.ts](mcp/src/tools/divination.ts) 為 `qimen_divination` 補齊 `category` 別名；[lib/api-docs.js](lib/api-docs.js) 修正紫微 34 格局描述、民用時間範例（`+08:00`）與 `tarotNumerology` `birthDate` 別名；同步 `888qi-fortune@2.0.2` 與 [llms.txt](llms.txt)。
- **Impeccable × EGM 審查後分階段修復（Phase 0 → Phase 2）與 `888qi-fortune@2.0.1` 同步**：
  - **安全與金鑰脫敏**：移除 [README.md](README.md) 與 [.env.example](.env.example) 中的 Turnstile 字面金鑰並替換為佔位符（未改動任何 live secret）；強化 [lib/byok.js](lib/byok.js) SSRF 防護（完整展開 IPv6、封鎖 IPv4-compatible / NAT64 / 6to4 / Teredo / CGNAT / 非標準縮寫 IPv4、IP literal 直接校驗、預設強制 `https:` 並統一 `gemini` `baseURL` 行為）；收緊 [lib/email.js](lib/email.js) Email 正則與長度/控制字元/HTML 大小上限（max 30 則對話、512 KB）；修復 [public/js/app.js](public/js/app.js) 寄信回應 `.html()` DOM XSS 並改用 `.text()`；[public/js/byok.js](public/js/byok.js) 預設 `remember: false`（改存 `sessionStorage`）；[lib/turnstile.js](lib/turnstile.js) 改以 SHA-256 + `crypto.timingSafeEqual` 比對 bypass token；[lib/discord-webhook.js](lib/discord-webhook.js) 於測試訊息補 `allowed_mentions`（依擁有者需求停用 `removeVerificationTokens` 欄位剔除，保留完整遙測資料送至私有 Discord 頻道）。
  - **API 穩定性與時區鐵律**：[app.js](app.js) 移除 `GET /api/*-question` 寫入/扣費別名（保留全部 `POST` 契約）、新增 `/api/*` JSON 404 與全域 JSON 錯誤處理器、啟用 `trust proxy` 與 HSTS 標頭、收緊 `LLM_MAX_TOKENS` 預設上限至 `4096`、`GET /custom` 補齊 `+08:00` 預設時區、`validateZiweiQuestion` 驗證 `shichen`；[lib/llm-analysis.js](lib/llm-analysis.js) 限制 `conversationHistory` 最多 20 則 / 24,000 字元、保留 `temperature: 0` 並補齊 `default:` 分支；[lib/civil-time.js](lib/civil-time.js) `next_day_start` 改用 `buildLocalDate`；[public/js/email-formatter.js](public/js/email-formatter.js) 明確指定 `Asia/Taipei`；[lib/bazi2.js](lib/bazi2.js) 無效日期附帶 `statusCode = 400`；[public/js/webmcp.js](public/js/webmcp.js) 修復 `ziwei_male_size` / `ziwei_future_spouse` 硬寫 `12:00` 覆蓋 `shichen`。
  - **前端 UI、無障礙與資產衛生（維持既有混合美學，修復損壞細節）**：修復 [views/tarot.html](views/tarot.html) 與 [public/js/divination-suite.js](public/js/divination-suite.js) 隱藏 `required` 欄位靜默阻擋送出之 P0 問題；修復 [public/css/divination-suite.css](public/css/divination-suite.css) 未定義變數 `--suite-bg-card` / `--suite-card`、死選擇器 `.dark-mode .fs-cell-stars-preview`、重複 `@import fonts.css`、`.tarot-num-big` `background-clip` fallback 與輪播控制按鈕觸控區；調升 [public/css/dark-mode.css](public/css/dark-mode.css) `--claude-text-light` 對比度達 WCAG AA；恢復 [public/css/theme-atelier.css](public/css/theme-atelier.css) `.tarot-mode-btn` 模式卡一致性；補齊 [views/index.html](views/index.html) 與 [views/partials/byok-modal.html](views/partials/byok-modal.html) 缺失之 `aria-label` 與 `rel="noopener noreferrer"`；統一 12 頁 `/js/*` 絕對路徑與 `?v=20261220_r1` 快取版本；移除 8 個未引用之死檔與重複塔羅圖 `public/images/tarot/major_00.jpg`。
  - **CLI / 文件對齊與套件同步**：[skills/fengshui-consultant/scripts/ask_fengshui.js](skills/fengshui-consultant/scripts/ask_fengshui.js) 補齊 `luantou` / `men-zhu-zao` 路由與 `sha` 別名；[skills/bazi2-consultant/scripts/ask_bazi2.js](skills/bazi2-consultant/scripts/ask_bazi2.js) 補齊 `inverse` / `sensitivity` 別名；[packages/888qi-fortune/bin/888qi-fortune.js](packages/888qi-fortune/bin/888qi-fortune.js) 移除 symlink 跟隨風險並強化 `runUninstall` 路徑驗證與 `fortune-router` 清單；更新 [README.md](README.md) InsightFlare 說明與測字範例，升版 `888qi-fortune@2.0.1` 並同步 `bundle/`、[llms.txt](llms.txt) 與 [lib/api-docs.js](lib/api-docs.js)。

## [2026-12-17]

- **全面改為純線上 API-First 架構，徹底移除離線計算引擎並升版 `888qi-fortune@2.0.0` ([scripts/sync-fortune-package.js](scripts/sync-fortune-package.js)、[packages/888qi-fortune/bin/888qi-fortune.js](packages/888qi-fortune/bin/888qi-fortune.js)、[skills/_shared/runtime.js](skills/_shared/runtime.js)、[AGENTS.md](AGENTS.md))**：
  - 移除全部 11 支本機離線計算腳本（`*_cli.js`、`bazi2.js`、`fengshui.js`、`tarot_numerology.js`），所有 `ask_*.js` 統一為零依賴薄型 HTTP 轉發器並完整支援 `--chart-only` 與各專題子端點（`combo`、`toss-coin`、`saju`、`wellness`、`spouse`、`male-size`、`match`、`domain`、`numerology`、`verify`、`generate`、`cezi`、`zeri`）。
  - `888qi-fortune@2.0.0` 移除 `lunar-javascript` 依賴且不再打包 `lib/`、`data/`、`lang/`，確保日後修復演算法推上 Vercel 即全體客戶端立即生效，杜絕舊版離線客戶端算錯。
- **補齊六爻銅錢搖卦與大衍筮法子端點文件並同步 `888qi-fortune@1.1.4` ([skills/liuyao-consultant/SKILL.md](skills/liuyao-consultant/SKILL.md)、[lib/api-docs.js](lib/api-docs.js)、[llms.txt](llms.txt)、[packages/888qi-fortune/package.json](packages/888qi-fortune/package.json))**：
  - 於 `liuyao-consultant` Skill 與 `/api/docs` 補齊 `GET / POST /api/liuyao/toss-coin`（單次三枚銅錢搖卦模擬）與 `POST /api/liuyao/cast-dayan`（大衍之數 49 策起卦）之完整端點說明與回傳範例，並對齊 `package.json` `engines.node: "26.x"` 與 `888qi-fortune@1.1.4` 離線打包版本標記。

## [2026-12-16]

- **三卜合參標明三術評分維度（「大勢格局（奇門）｜推進時機（六爻）｜互動磁場（梅花）」）並同步 `888qi-fortune@1.1.3` ([lib/advanced-wisdom.js](lib/advanced-wisdom.js)、[public/js/liuyao.js](public/js/liuyao.js)、[skills/liuyao-consultant/SKILL.md](skills/liuyao-consultant/SKILL.md))**：
  - 於 `evaluateDecisionCombo` 的 `qimen` / `liuyao` / `meihua` 物件新增 `dimension` 與 `dimensionDesc`，並同步顯示於 `summary`、Web UI 三列卡片標頭與 `liuyao-consultant` Skill 輸出規範，讓使用者直覺理解三術評分落差來自不同決策維度。
- **修復三卜合參（奇門 × 六爻 × 梅花）與擇日吉時獵手跨時辰撞分與奇門死門誤選吉方問題，並同步 `888qi-fortune@1.1.1` ([lib/qimen.js](lib/qimen.js)、[lib/advanced-wisdom.js](lib/advanced-wisdom.js)、[packages/888qi-fortune/package.json](packages/888qi-fortune/package.json)、[llms.txt](llms.txt)、[lib/api-docs.js](lib/api-docs.js))**：
  - **奇門遁甲 ([lib/qimen.js](lib/qimen.js))**：改為先算 `geju`（十干克應／門迫／宮迫）與 `yongshen`（專題用神宮）再執行 `overallAnalysis`，將落宮格局、門迫、宮迫、空亡與天盤三奇納入 `overallScore` 連續評分與 `bestGong` 篩選；徹底排除中五宮與四凶門（死門／傷門／驚門／杜門）被誤選為「吉氣最佳方位」。
  - **三卜合參 ([lib/advanced-wisdom.js](lib/advanced-wisdom.js))**：
    - 奇門改採 `qm.analysis.overallScore`，消除同旬內跨時辰連續卡死在 `46` 分的現象。
    - 六爻除月令旺相休囚死外，納入日辰生剋沖合、用神持世／臨應、用神發動變爻回頭生剋與他爻原神／忌神發動，使「官鬼持世發動」與「忌神子孫旺動剋官」不再雙雙撞分 `38`。
    - 梅花除本卦體用外，疊加體卦季節旺衰、變卦（結果趨勢）與互卦（過程趨勢）生剋，並清除 `evidence`/`summary` 雙句號 `。。`。
  - **擇日吉時獵手 ([lib/advanced-wisdom.js](lib/advanced-wisdom.js))**：修復原本檢查不存在的 `overallJiXiong === 'ji'`、漏看天盤三奇、未依八門／格局／門迫／空亡加減分，導致 12 時辰全數卡在 `60` 分之問題；並新增黃曆簡繁與古詞映射（如繁體「動土／開市／簽約／搬家」對應 `lunar-javascript` 簡體「动土／开市／立券／交易／移徙」），修復跨日宜忌未命中導致不同目的挑出相同吉日之問題。
  - **套件同步與測試 ([test/tier1-4-features.test.js](test/tier1-4-features.test.js))**：新增 12 時辰與跨日評分鑑別度、凶門排除與黃曆簡繁宜忌對齊回歸測試，升版 `888qi-fortune` 至 `1.1.2` 並執行 `scripts/sync-fortune-package.js` 同步離線 bundle 及 `llms.txt` / `/api/docs` 版本標記。

## [2026-12-13]

- **同步打包 `888qi-fortune` 升版至 `1.1.0` 並加上 `llms.txt`／`/api/docs` 明確版本比對機制 ([packages/888qi-fortune/package.json](packages/888qi-fortune/package.json)、[llms.txt](llms.txt)、[lib/api-docs.js](lib/api-docs.js)、[AGENTS.md](AGENTS.md))**：
  - 執行 `scripts/sync-fortune-package.js` 將最新 `lib/`、`skills/`、`data/`、`lang/` 完整同步至 `packages/888qi-fortune/bundle/` 並將套件版本由 `1.0.1` 升版至 `1.1.0`（通過 `test/skills.test.js` 全數 6 項測試）。
  - 於 [llms.txt](llms.txt) 與 [lib/api-docs.js](lib/api-docs.js) 同步加入明確版本標記（`Spec Version: 2026.12.13-1`、`skillsPackageVersion: 1.1.0`、`updatedAt: 2026-12-13`），強制要求 LLM Agent 每次調用前比對線上版本，只要版本有變即重抓最新 `CONTRACT.md` 與 `SKILL.md`。
  - 將「變動 `lib/`/`skills/`/`data/`/`llms.txt` 時必主動升版、重跑 `sync-fortune-package.js`、同步 `llms.txt`/`api-docs.js` 版本號、檢查 `npm whoami` 並主動發布或於回覆顯眼處提醒使用者 `npm publish`」拉升為 [AGENTS.md](AGENTS.md) 頂層強制鐵律（第 4 條），杜絕日後遺漏。
- **三方交叉盤查修復（OSM 地圖選點器／DST／`stdMeridian`／Schema 對齊）與 `llms.txt` 強制版本檢查 ([llms.txt](llms.txt)、[lib/solar-time.js](lib/solar-time.js)、[lib/bazi2.js](lib/bazi2.js)、[lib/ziwei.js](lib/ziwei.js)、[app.js](app.js)、[lib/api-docs.js](lib/api-docs.js)、[public/js/location-map-picker.js](public/js/location-map-picker.js)、[public/js/webmcp.js](public/js/webmcp.js)、[mcp-bridge.js](mcp-bridge.js)、[mcp/src/tools/divination.ts](mcp/src/tools/divination.ts))**：
  - 於 [llms.txt](llms.txt) 頂部新增 `Version & Freshness Check (Run Before Calling Tools)` 強制規範，要求 LLM Agent 每次調用工具前重新抓取最新線上 `llms.txt` / `CONTRACT.md` / `/api/docs` 並執行 `npx -y 888qi-fortune@latest update --if-stale`，嚴禁沿用過期快取。
  - 修復單獨勾選 `isDST: true`（未填 `place`/`longitude`）時八字與紫微未觸發 -60 分鐘夏令時間回調之問題，並於引擎與 `/api/solar-time` 同時相容 `isDST` 與 `isDst`（對應 CLI `--is-dst` 轉 camelCase）。
  - 修復 `/api/solar-time` 與地圖即時預覽忽略農曆 (`calendar: 'lunar'` + `leap`) 換算、地圖「清除座標」殘留出生地字串、Nominatim 反向地理編碼非同步回傳亂序覆寫，以及紫微時辰下拉切換未同步觸發預覽更新。
  - 新增選填 `stdMeridian`（標準時區經線，例如巴黎 `15`、印度 `82.5`）貫穿地圖 UI、`/api/solar-time`、`/api/docs`、WebMCP、MCP TS/Dist/Bridge 與 `bazi_cli.js` / `ziwei_cli.js`（`--std-meridian`）；補齊 `/api/docs` 與 WebMCP 紫微工具群的 `place`/`longitude`/`latitude`/`stdMeridian`/`isDST` 並去除 `api-docs.js` 重複 `leap` 鍵；補齊 `bazi_cli.js --calendar` 旗標並於 `bazi2-consultant/SKILL.md` 明確區分 `ask_bazi2.js` 與 `bazi_cli.js` 專屬旗標。
- **新增全球開源地圖選點器（Leaflet + OpenStreetMap）與夏令時間／南半球真太陽時校正 ([public/js/location-map-picker.js](public/js/location-map-picker.js)、[views/partials/location-map-picker.html](views/partials/location-map-picker.html)、[views/bazi2.html](views/bazi2.html)、[views/ziwei.html](views/ziwei.html)、[lib/solar-time.js](lib/solar-time.js))**：
  - 於八字（含韓式四柱）與紫微斗數進階區嵌入免費免 API Key 的 Leaflet + OpenStreetMap 互動世界地圖（預設直接展開顯示，免二度點擊，並修復未搜尋時結果框空條顯示）；支援全球點選／拖曳座標、OpenStreetMap Nominatim 全球地名搜尋、熱門海外／南半球城市快選、GPS 目前位置定位與即時 `/api/solar-time` 真太陽時預覽。
  - 升級 [lib/solar-time.js](lib/solar-time.js)、[lib/bazi2.js](lib/bazi2.js)、[lib/ziwei.js](lib/ziwei.js) 與 `/api/solar-time` 支援夏令時間（`isDST: true` 自動回調 60 分鐘）與南半球座標偵測（`hemisphere: 'south'` 與季節提醒），並同步更新前端表單、`/api/docs`、WebMCP、MCP Bridge、MCP TypeScript/Dist、`llms.txt`、`skills/_shared/CONTRACT.md`、`bazi2-consultant`/`ziwei-consultant` 的 `SKILL.md`（含引導 LLM 主動簡短反問出生地點並自動換算經緯度／夏令時間）與 CLI `--is-dst`/`--leap` 旗標。
  - 同步全面強化全站 [skills/_shared/CONTRACT.md](skills/_shared/CONTRACT.md)、[skills/fortune-router/SKILL.md](skills/fortune-router/SKILL.md) 與所有模組 `SKILL.md` 的**「呼叫前必填反問鐵律（禁止裝死／靜默瞎猜預設值）」**，明確列出 12 模組缺問事類別、性別、生辰、出生地、房屋坐向、合婚雙方資料或測字漢字時，LLM 必須先以簡短條列向使用者問齊再排盤。
- **四輪全端（Web UI 表單／前端 JS／HTTP API／LLM Prompt／Fact Checklist／WebMCP／MCP TS+Bridge／Skill CLI）四方不分工交叉稽核（Codex × OMP × OpenCode × Antigravity，第 4 輪三方均收斂至 P0: 0、P1: 0）**：
  - **LLM Prompt 與確定性事實清單 ([lib/llm-analysis.js](lib/llm-analysis.js)、[lib/advanced-wisdom.js](lib/advanced-wisdom.js))**：修復梅花 `formatMeihuaForLLM` 錯讀 `bengua.dongYaoInfo` 導致動爻爻辭空白與 `tigua.nature`/`yonggua.nature` 印出 `象undefined`；修正奇門／梅花／共用服務的 `zh-cn` 語言控制；補齊 `nameAnalysis` 巢狀 `deterministicResult` 的 `fiveGrid.values`／三才事實清單與確定性 fallback；標註八字未知時辰稱骨估算值並區分月老靈籤與合盤等級標籤；18 條 LLM Prompt 全數零 `undefined`／`NaN`／`[object Object]`。
  - **網頁 UI 與前端追問資料鏈 ([views/bazi2.html](views/bazi2.html)、[views/ziwei.html](views/ziwei.html)、[views/yinyuan.html](views/yinyuan.html)、[public/js/divination-suite.js](public/js/divination-suite.js)、[public/js/app.js](public/js/app.js)、[public/js/cezi.js](public/js/cezi.js)、[public/js/wellness.js](public/js/wellness.js))**：補齊八字／紫微農曆閏月 (`leap`) 勾選框；修復八字時辰敏感度漏讀 `<select>` 性別／曆法與四柱反查帶入未切回公曆；修復八字追問切頁誤送錯端點、測字追問漏傳 `sex`、養生追問漏帶 `birthDate` 與奇數小時預設時辰錯選；移除姻緣生肖／桃花預填年份遮蔽使用者輸入；首頁奇門以 `autoTime=1` 區分自動當下盤（10 分鐘更新）與顯式歷史盤 URL（保留原時間）。
  - **後端路由與輸入驗證 ([app.js](app.js)、[lib/bazi2.js](lib/bazi2.js)、[lib/liuyao.js](lib/liuyao.js)、[lib/advanced-wisdom.js](lib/advanced-wisdom.js)、[lib/api-docs.js](lib/api-docs.js))**：修復 `/api/llm-analysis` 預設改走 `+08:00`、`/api/meihua-question` 保留分秒精度、`/api/wellness-question` 透傳 `datetime`/`timezone`/`birthDate`（`targetYear` 優先且 `birthDate` 不覆蓋分析年）、`/api/:module/llm-analysis` 透傳 `lang`/`purpose`、`/api/yinyuan-question` 補齊 `bazi-match` 平坦參數與 `scene`/`birthDate` 別名；非法農曆日期、六爻爻值、生肖、風水模式、時辰一律回傳 HTTP 400；擇日搜尋同時相容 `purpose`/`matter`、`birthYear`/`residentYear`、`direction`/`gateDir`。
  - **WebMCP、MCP Bridge、MCP TS/Dist 與 Skill CLI ([public/js/webmcp.js](public/js/webmcp.js)、[mcp-bridge.js](mcp-bridge.js)、[mcp/src/tools/divination.ts](mcp/src/tools/divination.ts)、[mcp/dist/tools/divination.js](mcp/dist/tools/divination.js)、[skills/ziwei-consultant/scripts/ziwei_cli.js](skills/ziwei-consultant/scripts/ziwei_cli.js)、[skills/bazi2-consultant/scripts/bazi_cli.js](skills/bazi2-consultant/scripts/bazi_cli.js)、[skills/yinyuan-consultant/scripts/yinyuan_cli.js](skills/yinyuan-consultant/scripts/yinyuan_cli.js))**：修復 WebMCP 共享包裝器丟失頂層結果鍵與梅花追問歷史；MCP 補齊 `wellness_analysis`、`name_analysis`、`cezi_divination` 與八字 `mode: "saju"`/`leap`、同步 `mcp/dist`；移除八字／紫微 `time: "12:00"` 與風水 `facing: "南"` 衝突預設；修正 MCP 解答之書回傳 `analysis`、對齊 `scene` 與年份邊界；修復 `ziwei_cli.js --hour`、`bazi_cli.js --mode wellness --birthDate`、`yinyuan_cli.js` `birthDate`/`scope` 並同步至 `packages/888qi-fortune/bundle`。
- **全面盤查並修復全站 12 模組 LLM 解盤提示詞與確定性事實清單 ([lib/llm-analysis.js](lib/llm-analysis.js)、[lib/ziwei-domains.js](lib/ziwei-domains.js)、[lib/advanced-wisdom.js](lib/advanced-wisdom.js))**：
  - **中醫五運六氣養生 (`formatWellnessPrompt`)**：修復 8 個鍵名錯配導致先天本命五運六氣、司天在泉指引、時辰區間與穴位在 LLM Prompt 中全數空白之問題（對齊 `birthYearGanZhi`、`greatMovement`、`sixQi`、`constitutionalAdvice`、`guidance`/`organMatch`、`hours`、`acupointAdvice`）。
  - **六爻神卦 (`formatLiuyaoPrompt`)**：補齊本卦卦辭與動爻爻辭（`data.yaoci`）、各爻 `旬空` 標記與伏神飛伏生剋關係（`fushen[pos].relation`）。
  - **梅花易數 (`formatMeihuaForLLM`)**：補齊公曆起卦時間、年支數／上下卦數、數字／漢字起卦依據與五卦卦辭摘要。
  - **紫微專題 (`analyzeZiweiDomain` + `generateSingleDomain`)**：補齊該宮大限年齡區間（`dayun`）、借星標註（`isBorrowed`）與輔星吉煞（`auxStars`）。
  - **確定性事實清單 (`buildFactChecklist`)**：修復紫微與風水鍵名錯配導致 Fact Checklist 幾乎空白（改正確讀取 `palaces` 命身宮與 `profile.facing`／`period`／`pattern`），並為奇門補入空亡鎖定。
- **補齊奇門遁甲 LLM 解盤提示詞之天盤干、地盤干、空亡與驛馬星完整欄位 ([lib/llm-analysis.js](lib/llm-analysis.js))**：
  - `formatQimenForLLM` 與 `formatJiuGongForLLM` 原僅傳遞單層 `sanQiLiuYi` 且漏傳 `tianPan`、`diPan`、`kongWangZhi`/`kongWangGong` 與時支驛馬星，導致網頁版 LLM 無法獨立核對天地盤十干克應與空亡馬星；現已完整注入各宮天盤干、地盤干、空亡標記、馬星落宮與格局干支對照。
- **梅花易數時間起卦升級為正統邵雍年支序數並修復 MCP 測試攔截干擾 ([lib/meihua.js](lib/meihua.js)、[test/meihua.test.js](test/meihua.test.js)、[test/mcp.test.js](test/mcp.test.js))**：
  - `qiguaByTime` 改依正統《梅花易數》地支序數（子1、丑2、…、亥12）計算年數（不再將西元年數字逐位相加），與站內六爻時間起卦口徑完全對齊；同時保留 `calculations.yearSum` 與新增 `calculations.yearBranchNum` 欄位。
  - 修復 [test/mcp.test.js](test/mcp.test.js) 在本機 `.env` 啟用 Discord Webhook 時 `axios.post` 連同錄到 Webhook 請求導致次數斷言誤報之問題。
- **三輪全專案 4 方不分工交叉大審計（Codex × OMP × OpenCode × Antigravity，共 3 輪反覆交叉比對收斂至零 P0/P1）**：
  - **紫微斗數 ([lib/ziwei.js](lib/ziwei.js)、[lib/ziwei-patterns.js](lib/ziwei-patterns.js))**：修復重大「大限順逆完全反轉」漏洞（十二宮逆時針排列下誤把 `isShun ? i : (12-i)%12` 寫反，修正為 `isShun ? (12-i)%12 : i`）；修復「日月夾命」兩星落同一側宮位誤判；農曆真太陽時改先轉公曆再校正、嚴格驗證農曆大小月／公曆日期與 `HH:MM:SS` 範圍。
  - **八字與韓式四柱 ([lib/bazi2.js](lib/bazi2.js)、[lib/korean-saju.js](lib/korean-saju.js)、[app.js](app.js))**：修復農曆八字 `Lunar.fromYmd` 丟棄出生時辰、農曆真太陽時誤拿農曆日期當公曆計算、農曆合法日期（如 `2023-02-29`、`2024-02-30`）被公曆檢驗擋掉；修復身弱忌神把「官殺」五行誤取成 `CONTROL[dayElement]`（財星）；修復韓式四柱 `STEM_ELEMENT[hs]` 對藏干物件取值導致 `trueMissingElements` 誤報缺失；修復時辰敏感度忽略 `isLeapMonth`、未知時辰稱骨補註 `isEstimated`、並嚴格驗證 `00:00-23:59` 時分秒。
  - **奇門遁甲 ([lib/qimen.js](lib/qimen.js)、[lib/qimen-geju.js](lib/qimen-geju.js))**：修復進階模式 13 分鐘段數奇偶小時反轉（修正為奇數小時起始如 23:00-00:59 子時、01:00-02:59 丑時）；修復天禽值符進階調整後 `zhiFuGong` 報成 5 宮；統一四柱、年家與月家全線採立春／節氣精確口徑（`getYearInGanZhiExact`／`getMonthInGanZhiExact`）；修復極端分數 `±3` 時 `jiXiongText` 為 `undefined`；修正用神定位先全盤搜尋主用神再降級輔用神。
  - **六爻神卦 ([lib/liuyao.js](lib/liuyao.js))**：修復 `yaoci.json` 數字鍵與卦名鍵不合導致永遠查無卦辭與爻辭（新增 `YAOCI_BY_NAME` 索引）；修復未傳 `category` 時提早塞入預設 `'綜合運勢'` 導致忽略 `question` 關鍵字自動辨識用神；修復 `Date` 傳入 `calculateLiuyao` 時區處理並避免 `evaluateDecisionCombo` 重複位移 +8h。
  - **月老姻緣 ([lib/yinyuan.js](lib/yinyuan.js)、[app.js](app.js)、[public/js/divination-suite.js](public/js/divination-suite.js))**：修復 `peachBlossomLuck` 傳入完整生日字串全數變屬鼠與寫死 2026 流月干支（改動態推算目標年份 12 月干支）；修復 `baziMatchFull` 讀取不存在的 `.element` 與地支對生肖鍵不合、相容 `birthDate`/`isLeapMonth` 並阻擋單人自我合婚與吃掉 `firstTime=0`；修復 `redThreadFull` `oracle.stickNumber`/`type` 漏值與 `timeWindows` JSON 序列化兼顧前端渲染。
  - **時間邊界、真太陽時、風水、梅花、姓名與 MCP ([lib/civil-time.js](lib/civil-time.js)、[lib/solar-time.js](lib/solar-time.js)、[lib/fengshui.js](lib/fengshui.js)、[lib/meihua.js](lib/meihua.js)、[lib/name-analysis.js](lib/name-analysis.js)、[lib/advanced-wisdom.js](lib/advanced-wisdom.js)、[mcp-bridge.js](mcp-bridge.js)、[app.js](app.js))**：清理 `lib/` 殘留 3 個 `.sync-conflict-*` 檔；修復 `parseDateRange`/`normalizeDateBoundary` 支援 `timezoneOffset`、數字字串 timestamp、epoch `0` 與 999ms 精度；首頁 `/` 與風水／八字／養生預設年份改採台北 `+08:00`；修復風水 `calculateXuanKong24` 坐向顛倒、八運硬編「九紫當令」、擇日未擋 13 月與簡體建除字；修復五運六氣 5 個簡繁節氣掉回立春與 `searchAuspiciousTimes` 誤標「死門值吉」；修復梅花 `parseInt` 寬鬆截斷、真太陽時越界經度／`stdMeridian` 400 驗證、姓名 `givenNameLength: 0` 與 MCP Bridge 錯誤碼／`isError`／`id: 0` 回應。
- **全站 12 模組四方深度審計（Codex × OMP × OpenCode × Antigravity）與 25 項真實演算法／邊界漏洞徹底修復**：
  - **奇門遁甲進階補齊 ([lib/qimen.js](lib/qimen.js)、[lib/dipan.js](lib/dipan.js)、[lib/qimen-geju.js](lib/qimen-geju.js))**：
    - 修復 `lunar-javascript` 簡體節氣（`惊蛰`、`小满`、`芒种`、`处暑`）與繁體表鍵不匹配導致全數靜默掉回「陽遁1局」（連陰遁處暑都誤判為陽遁1局）之漏洞。
    - 修復時家/日家上中下元誤用「時支」導致每兩小時跳局之問題，改依正統「日干支符頭」（往回推至最近甲/己日地支）定元；同步修復 `method === '月家'` 呼叫字串 `.getName()` 與農曆閏月負數月崩潰漏洞。
    - 修復 `DI_ZHI`「醜」錯字、`SAN_QI`/`LIU_YI` 常數顛倒、`getKongWang` 誤用歸貧公式與 `getKongWangGong` 錯宮映射，改以正統六十甲子旬空與後天八卦九宮對應計算；全面實作地盤飛布 (`diPan` 含完整九干含癸) 與隨九星旋轉之天盤干 (`tianPan`)，讓十干克應格局真實依天盤對地盤判定。
  - **風水與擇日 ([lib/fengshui.js](lib/fengshui.js)、[app.js](app.js))**：
    - 修復 `calculateMingGua` 跨 2000 年後算錯且將《八宅明鏡》五黃寄宮顛倒（原誤寫女寄坤、男寄艮）之重大公式錯誤，改為跨世紀通用公式並還原正統「男五寄坤(2)、女五寄艮(8)」。
    - 修復羅盤 352.5° 交界點獨立找坐山/向首產生無效 `丙山子向` 之錯位 Bug（改由向首索引 `+12 % 24` 嚴格取 180° 對沖山）；修復未提供門主灶時虛報「符合吉格準則」、`door.secondary`/`space.kitchen` 誤判為主門/灶台、缺 `pathQuality` 漏報於 `missingData`、未知煞氣靜默偽造「天斬煞」、以及 `/api/fengshui-question` 未先套用磁偏角即合成 `facing` 導致 HTTP 500 衝突與性別預設不一致問題。
  - **真太陽時 ([lib/solar-time.js](lib/solar-time.js)、[app.js](app.js))**：
    - 修復 `/api/solar-time` 以 `Number(hour) || 12` 吞掉子夜 `hour=0`（將 `00:30` 篡改為 `12:30`）；新增無效公曆日期（如 `2024-02-30`）與 `hour`/`minute` 越界 400 驗證；自訂經緯度自動依最近 15° 基準經線推算（不再寫死東八區 `120°E`）；補齊巴黎/法蘭克福/墨爾本/多倫多/曼谷/大阪等國際城市，未收錄城市誠實回報 `fallbackUsed: true` 與 `warning`。
  - **梅花易數與相容封裝 ([lib/meihua.js](lib/meihua.js)、[lib/advanced-wisdom.js](lib/advanced-wisdom.js))**：
    - 修復 `qiguaByText` 以假 Unicode 雜湊代替漢字筆畫（導致「一」被算成 14 畫），改接入 [lib/name-analysis.js](lib/name-analysis.js) 20,794 字康熙字典筆畫表並修正預設時辰在 UTC 伺服器之偏差；修復 `QimenDunjia` / `MeihuaYishu` 封裝類使用裸 `new Date()`，改用 `parseCivilTime`。
  - **塔羅牌 ([lib/tarot.js](lib/tarot.js))**：
    - 修復卡牌資料簡體「`风`」與統計鍵繁體「`風`」不匹配導致風元素永遠計為 `0`；修正 `getTimeFactor` 預設時間改採台北 `+08:00`；收緊生命靈數 `digits.length !== 8` 拒絕 `1981-08-111` 等 9 位數畸形日期。
  - **月老姻緣 ([lib/yinyuan.js](lib/yinyuan.js)、[app.js](app.js))**：
    - 修復 `SIX_HARM_PAIRS` 寫錯為地支鍵 `'申-亥'`/`'酉-戌'` 導致猴豬、雞狗六害永不命中（改為 `'猴-豬'`/`'雞-狗'`）；修復 `parseBaziSimple` 收到數字型 `hour`（含 `0` 點子時）呼叫 `.split` 崩潰；修復 `drawFortuneStick` 吞掉 `stickNum: 0` 與非法籤號靜默落回第 1 籤（改回傳 400 驗證錯誤）。
  - **姓名分析 ([lib/name-analysis.js](lib/name-analysis.js))**：
    - 修復超過 81 畫長姓名 `fiveGrid.values.total.number` 被提前 `wrap81` 覆蓋且五行誤取 `lookup % 10`（改保留原始總筆畫並以 `number % 10` 定五行）；修復 `generateNames` Beam Search 遺棄前綴累計分數之排序缺陷。
- **修復奇門遁甲核心排盤「旬首卡在甲、星門永不轉盤、三個月同鐘點分數卡死 48」重大演算法漏洞 ([lib/qimen.js](lib/qimen.js)、[lib/jiuxing.js](lib/jiuxing.js)、[lib/bamen.js](lib/bamen.js)、[lib/bashen.js](lib/bashen.js))**：
  - **六甲遁六儀**：修復 `getXunShou` 直接取 `xun.charAt(0)` 導致永遠回傳 `'甲'`（在三奇六儀盤中查無 `'甲'` 而強制落回中宮 `'5'`）與 `乙醜` 簡繁錯字，改為正統六甲旬首對應六儀（`甲子→戊`、`甲戌→己`、`甲申→庚`、`甲午→辛`、`甲辰→壬`、`甲寅→癸`）。
  - **正統轉盤時家奇門**：修復 [lib/jiuxing.js](lib/jiuxing.js)（值符隨時干轉盤、天禽寄坤二宮）、[lib/bamen.js](lib/bamen.js)（值使門取旬首原宮本門、陽順陰逆隨時宮轉盤）、[lib/bashen.js](lib/bashen.js)（小值符隨大值符、陽順陰逆）與 `adjustByAdvancedPrecision` 追蹤實際值使門（不再寫死改抓開門）；三個月跨日同時刻排盤不再永遠伏吟卡在 48 分，真實呈現五級吉凶分佈。
- **全面修復伺服器 UTC 時區偏移、三卜合參確定性／評分與三方 Code Review 發現之邊界漏洞 ([lib/civil-time.js](lib/civil-time.js)、[lib/advanced-wisdom.js](lib/advanced-wisdom.js)、[lib/liuyao.js](lib/liuyao.js)、[app.js](app.js))**：
  - **UTC 伺服器與 DST 隔離**：[lib/civil-time.js](lib/civil-time.js) 以 UTC 驗證日曆合法性（免受主機 DST 缺口影響）、支援空格分隔 `YYYY-MM-DD HH:MM` 與 UTC `Z` 搭 `timezone`/`timezoneOffset` 換算、新增 `resolveEffectiveTimezone` 與 `formatCivilIso`、並修正 `parseDateRange` 帶 `timezone` 時之 `startEpoch`/`mongo` 實際瞬時值。
  - **嚴格驗證（HTTP 400）與全端點補洞**：`evaluateDecisionCombo` 與 `calculateLiuyao` 不再靜默吞掉非法日期／時區（如 `2026-02-30` 一律回傳 400）；六爻回傳真實帶偏移 ISO 時間而非假 `Z`；補齊 [app.js](app.js) `/api/meihua/qigua` 漏傳 `timezone`、梅花漢字起卦與 `searchAuspiciousTimes`/`calculateYunqiWellness` 主機時鐘預設漏點，以及 `/api/qimen*` 支援 `category` 別名與短／全詞正規化；同步修復 `qimen_cli.js`、`liuyao_cli.js`（補齊 `--timezone` 與 `--method combo`）、`ask_liuyao.js`（修正 `--sex` 被覆蓋與轉發全部時間欄位）、`public/js/liuyao.js`（三卜合參補傳 `gender` 與 `timezoneOffset`）、`public/js/webmcp.js`、`mcp-bridge.js` 與 `mcp/src/tools/divination.ts`（補齊 `timezone`、`liuyao_divination` 與 `combo_decision`）。
  - **三卜合參確定性、類別對齊與伏神評分**：修復 `evaluateDecisionCombo` 誤傳 `mode: 'time'` 導致六爻隨機擲幣 Bug（改為 `method: 'datetime'`）；統一 `合夥創業` 在奇門（`綜合`）與六爻（`世應`）語義對齊；補齊奇門 `xiao_ji`、六爻伏神（`飛生伏`／`伏剋飛`／`飛剋伏`／`伏生飛`）與世爻月令旺衰 5 級量尺評分。
- **統一 Agent Skill 架構、站內自託管 `qi.david888.com/skills/*` 與 [AGENTS.md](AGENTS.md) 新增工具 8 層 SOP**：
  - **站內直出純 Markdown**：於 [app.js](app.js) 掛載 `GET /skills`、`/skills/SKILL.md`、`/skills/_shared/CONTRACT.md`、`/skills/:skillName/SKILL.md` 與 `/skills/:skillName/(references|examples)/*.md`（白名單＋路徑防穿越）；全面改寫 [llms.txt](llms.txt) 內建意圖路由表並將所有 Skill、契約與 WebMCP 連結改指 `https://qi.david888.com/...`（拔除 GitHub HTML blob 外連）。
  - **統一總路由與共用契約**：新增 [skills/fortune-router/SKILL.md](skills/fortune-router/SKILL.md)（嚴格互斥 12 類意圖路由表）與 [skills/_shared/CONTRACT.md](skills/_shared/CONTRACT.md)（唯一時間／類別契約），全面重整 10 份子 `SKILL.md` 為嚴格互斥觸發規格、清理 `.sync-conflict-*` 殘檔，並更新 [packages/888qi-fortune/bin/888qi-fortune.js](packages/888qi-fortune/bin/888qi-fortune.js) 自動收錄總路由技能。
  - **升級 [AGENTS.md](AGENTS.md)**：明文化時間鐵律與「新增任何工具必過 8 層核對清單」，避免日後新增模組再度漏層。

## [2026-12-07]

- **更新預設 LLM Base URL 網域 (`llm.aiurl.tw` → `llm.glsoft.ai`)**：
  - 將 [app.js](app.js)、[lib/llm-analysis.js](lib/llm-analysis.js)（`openai` / `custom` 預設與 fallback 端點）、[.env.example](.env.example) 及 [README.md](README.md) 中的預設 LLM 端點由 `https://llm.aiurl.tw/v1` 更新為 `https://llm.glsoft.ai/v1`。

## [2026-12-02]

- **全站 LLM 解盤全面升級為即時流式輸出 (SSE Streaming)**：
  - **後端串流引擎與模型備援 ([lib/llm-analysis.js](lib/llm-analysis.js)、[lib/sse-helper.js](lib/sse-helper.js))**：新增 `streamLLMWithHistory`、`consumeSseStream`、`streamQimen`、`streamMeihua`、`streamService` 與共用 `streamSseExecution`；支援 OpenAI 相容（含預設 `https://llm.aiurl.tw/v1`）、Anthropic 與 Qwen 串流格式，並以 `StringDecoder('utf8')` 防止中文多位元組跨 chunk 亂碼、於首個 token 吐出前保留多模型自動 fallback、支援 client 中斷連線自動 abort 上游請求，以及 `X-Accel-Buffering: no` 防代理緩衝。
  - **全 API 路由無縫擴充 ([app.js](app.js)、[lib/service-question.js](lib/service-question.js))**：`/api/llm-analysis`、`/api/meihua/llm-analysis`、`/api/:module/llm-analysis`（含 `/api/tarot/llm-analysis`、`/api/saju/llm-analysis`）、`/api/name-analysis-question` 及 `createServiceQuestionHandler`（含 `/api/wellness/question` 等）於帶入 `stream: true` 或 `Accept: text/event-stream` 時自動以 `text/event-stream` 串流輸出；未帶入時 100% 保留原有 `application/json` 回應格式。
  - **全站前端即時逐字渲染 ([public/js/llm-stream.js](public/js/llm-stream.js)、[views/partials/site-footer.html](views/partials/site-footer.html))**：新增共用 `LLMStreamClient`（支援 SSE frame 解析、`requestAnimationFrame` 節流 Markdown 渲染、首字 `flush()` 即時渲染與 `onStart` 連線回饋，並全面更新全站頁面 `?v=20261202_sse_rev2` 防舊版快取），接入奇門 ([public/js/app.js](public/js/app.js))、Suite 全系列 ([public/js/divination-suite.js](public/js/divination-suite.js))、梅花 ([public/js/meihua.js](public/js/meihua.js))、六爻 ([public/js/liuyao.js](public/js/liuyao.js))、解答之書 ([public/js/answerbook.js](public/js/answerbook.js))、測字 ([public/js/cezi.js](public/js/cezi.js))、姓名分析 ([public/js/name-analysis.js](public/js/name-analysis.js)) 與養生顧問 ([public/js/wellness.js](public/js/wellness.js))；後端串流路由並行派送 Discord 通知並附帶 2 秒 SSE `: keepalive` 心跳，確保首個 `start` 事件於百毫秒內直達前端。
  - **全站對話 UX 一致性對齊（統一「盤面結果 → 對話串流在上 → 輸入框永遠在下」）**：
    - 奇門遁甲 ([views/index.html](views/index.html)、[public/js/app.js](public/js/app.js))：將「全盤解讀快速通道」置頂、全盤解讀與對話歷史移至上方、將問題輸入表單統一固定在對話流下方。
    - 姓名分析 ([views/name-analysis.html](views/name-analysis.html)、[public/js/name-analysis.js](public/js/name-analysis.js))：修正輸出區 `#nameQuestionAnswer` 原本倒置於輸入框下方的問題，對齊標準氣泡樣式並支援 Enter 送出（含 IME 防誤觸）。
    - 測字占事 ([views/cezi.html](views/cezi.html)、[public/js/cezi.js](public/js/cezi.js)) 與五運六氣養生 ([views/wellness.html](views/wellness.html)、[public/js/wellness.js](public/js/wellness.js))：主表單排算完成後直接自動串流啟動首輪 AI 解讀，無須再另找下方追問框重問，並統一 Turnstile `action: 'llm_analysis'` 與單行追問輸入框。
    - 梅花易數 ([views/meihua.html](views/meihua.html)、[public/js/meihua.js](public/js/meihua.js))、六爻神卦 ([views/liuyao.html](views/liuyao.html)、[public/js/liuyao.js](public/js/liuyao.js)) 與解答之書 ([views/answerbook.html](views/answerbook.html)、[public/js/answerbook.js](public/js/answerbook.js))：統一 `.suite-conversation-stream` 氣泡流、支援 IME 保護的 Enter 送出、梅花起卦帶題自動接續解卦，並為解答之書補齊多輪流式追問對話區。
  - **新增單元與整合測試 ([test/streaming.test.js](test/streaming.test.js))** 與 [README.md](README.md) 說明。

## [2026-11-20]

- **新增全站右下角「功能錯誤通報」浮動按鈕 ([views/partials/bug-report.html](views/partials/bug-report.html)、[views/partials/site-footer.html](views/partials/site-footer.html)、[public/css/theme-atelier.css](public/css/theme-atelier.css))**：
  - 於全站 12 個頁面右下角新增高對比度 Saffron-Atelier 風格「功能錯誤通報」膠囊連結，點擊導向 `https://david888.com`（另開安全分頁 `rel="noopener noreferrer"`）。
  - 支援雙模式自動主題配色、鍵盤 `:focus-visible` 外框、`prefers-reduced-motion` 及列印自動隱藏；當畫面出現「寄送本次結果」浮動按鈕 (`body.has-suite-email-result`) 時自動向上避讓，杜絕遮擋重疊。
- **修復 MCP / Bridge / CLI / WebMCP 契約斷裂**：
  - [mcp/src/tools/divination.ts](mcp/src/tools/divination.ts)：修復 `qimen_divination` 呼叫不存在的 `/api/ask`（改為 `/api/qimen-question`），補齊 `mode`/`lang`/`conversationHistory` 與梅花 `method: "text"`/`text`/`num1..3` 參數，並同步重新編譯 `mcp/dist/`。
  - [mcp-bridge.js](mcp-bridge.js)：移除 `qimen_divination` 與 `meihua_divination` 寫死的 `mode`/`method`，完整轉發呼叫端參數並修正 `"numbers"` -> `"number"` 與 `yinyuan_reading` 模式列舉。
  - [skills/qimen-consultant/scripts/qimen_cli.js](skills/qimen-consultant/scripts/qimen_cli.js) 與 [skills/ziwei-consultant/scripts/ziwei_cli.js](skills/ziwei-consultant/scripts/ziwei_cli.js)：修復 `--time-input`/`--datetime`/`--purpose`/`--mode` 旗標支援及 `--gender` 別名。
  - [public/js/webmcp.js](public/js/webmcp.js)：修正 `tarot_numerology` 的 `parameters` 鍵名為標準 `inputSchema`。
- **BYOK 安全補強與架構減肥（維持下游 API 100% 相容）**：
  - 補強 [lib/byok.js](lib/byok.js)、[public/js/byok.js](public/js/byok.js)、[lib/llm-analysis.js](lib/llm-analysis.js)、[lib/service-question.js](lib/service-question.js)、[lib/answerbook.js](lib/answerbook.js) 與 [lib/discord-webhook.js](lib/discord-webhook.js)：新增連線層 DNS/IP 解析 SSRF 防護 (`createSafeHttpAgents` + `maxRedirects: 0`)、BYOK 獨立供應商預設端點隔離（絕不回落至伺服器 `LLM_BASE_URL`）、`custom`/`ollama` 推論與模型清單一致性校驗、補齊 `/api/liuyao` 等前端 `shouldInjectBYOK` 路由白名單、支援 `/api/name-analysis-question` BYOK 免 token 相容與不將 `byok` 敏感憑證傳入紀錄；同時補齊奇門/梅花問答 `conversationHistory` 轉發、`targetHour` 時辰參數與 `qimen_cli.js` 旗標嚴格驗證。
  - 將 `i18n` 改為請求層級隔離（不再跨請求修改全域 `i18n.currentLang`），並移除 `callWithModelFallback` 對共享單例 `this.model` 的副作用覆寫。
  - 抽離 [lib/api-docs.js](lib/api-docs.js)（消除 `ziweiChart`/`ziweiMatch` 重複鍵）、統一 [lib/email-formatter.js](lib/email-formatter.js) 單一 UMD 來源並修正 [public/js/result-email.js](public/js/result-email.js) fallback、刪除 [lib/qimen.js](lib/qimen.js)、`app.js` 與 [public/js/app.js](public/js/app.js) 死碼、完整延遲載入大型姓名語料（含 `lib/advanced-wisdom.js`），並補齊 `package.json` / `package-lock.json` (`form-data`、`engines`、`lint`)、[biome.json](biome.json) 與 [vercel.json](vercel.json) 靜態資源路由。

## [2026-11-18]

- **新增 `888qi-fortune` npm CLI 安裝套件與 Skill 自動更新機制 (`v1.0.1`, [packages/888qi-fortune](packages/888qi-fortune/README.md)、[skills/_shared/runtime.js](skills/_shared/runtime.js)、`skills/*/SKILL.md`)**：
  - 推出類似 `npx impeccable install` / `888wiki-skill` 的完整 CLI 工具：`npx --yes 888qi-fortune install --global -y`（亦支援 `-p/--project`、`--agent`、`--only`、`--dir`、`--json` 與 `add`/`upgrade`/`ls`/`remove` 別名）、`update`（支援 `--if-stale` 24 小時快取節流與無網路降級）、`status` 與 `uninstall`。
  - 原生自動偵測並支援 **Antigravity (`~/.gemini/config/skills` 與 `.agent/skills`)**、**Claude Code**、**Gemini CLI**、**OpenAI Codex**、**Cursor**、**OpenCode** 及通用 `.agents/skills` 目錄。
  - 採用「共用計算引擎 (`~/.888qi-fortune/engine`) + 乾淨 Agent 技能目錄 (`*-consultant/`)」雙路徑載入設計；所有離線排盤與 API 腳本同時相容 repo 內部開發與全域外部安裝執行。
  - 於全部 10 份顧問技能 `skills/*/SKILL.md` 加入 `npx -y 888qi-fortune@latest update --if-stale` 使用前更新檢查指引與離線容錯規範，並於 [test/skills.test.js](test/skills.test.js) 補齊獨立環境安裝、離線執行、`--json` 狀態與更新測試。
- **梅花易數介面時間對照與四季旺衰字樣修正 (`lib/meihua.js`、`public/js/meihua.js`)**：
  - 時間起卦結果同時標示「國曆」與「農曆」（例如 `國曆 2026/11/18 16時 · 農曆 2026年10月10日 · 申時`）並於取數公式前註明「農曆取數：」，避免使用者誤判國農曆轉換日期有誤。
  - 將四季五行旺衰狀態由原本英文拼音鍵名（`wang` / `xiang` / `xiu` / `qiu` / `si`）修正為繁體中文「旺 / 相 / 休 / 囚 / 死」。

### 🎨 前端 UX、無障礙體驗與現代 Web 標準全面升級 (`frontend-ux-a11y-modernization`)
- **Atelier 對比度與主題系統校正 (`theme-atelier.css`、`style-new.css`、`divination-suite.css`、`byok.css`、`meihua.css`、`liuyao.css`、`theme.js`、`webmcp.js`)**：
  - 分離填充色 (`--saffron` + `--deep-blue`) 與淺底文字強調色 (`--clay: #a9471d`)，全面修復淺色與深色模式下按鈕、宮位標籤、五行色、飛星標示、placeholder 與 `<summary>` 對比度至 WCAG AA/AAA 水準（>= 4.5:1 / >= 3:1 大字）。
  - 為全部 12 個頁面模板於 `<head>` 補齊 `<meta name="color-scheme" content="light dark">`、pre-paint 主題防閃爍腳本並將 `byok.css` 移入 `<head>`（移除 `site-footer.html` 尾端樣式載入）。
  - 統一 `window.applySuiteTheme` 與 WebMCP `switch_theme`，同步更新 `<meta name="color-scheme">`、分頁 `storage` 事件、OS 偏好監聽與切換鈕 `aria-pressed` 狀態。
- **語意化無障礙、XSS 防護與 DOM/JS 衛生**：
  - 修正全站 8 個主要頁面與共用 Modal (`byok-modal.html`、`result-email.html`) 的標題階層，消除 `h1 -> h3/h4` 跳階，並移除奇門 `<h1>` 內 `<i>` 的無障礙問題。
  - 全面移除非預期的 `outline: none` 覆寫並強化 `:focus-visible` 及 `forced-colors: active` 焦點外框；將 `prefers-reduced-motion: reduce` 改為精準控制過場與動畫而非強制 `0.01ms !important`；為 `.fs-palace-cell` 補強鍵盤操作守衛與焦點外框。
  - 於 `public/js/liuyao.js` 加入 `isComposing || keyCode === 229` IME 組字防誤送檢查，並為 `.toReversed()` 提供低版本相容 fallback。
  - 全站統一使用 `theme.js` 基於 `textContent` 的 XSS-safe `window.showToast` 與表單焦點錯誤引導 `window.showSuiteFieldError`，消除 33 處阻塞式原生 `alert()` 並將 8 處 `.innerHTML = ''` 改為 `.replaceChildren()`。
- **首頁精選輪播、AdSense 防護與介面視覺清潔**：
  - 升級首頁輪播 (`views/index.html`、`public/js/app.js`、`divination-suite.css`)：加入 `aria-roledescription="carousel"` / `slide`、暫停/播放切換按鈕 `#homeCarouselPause`、`role="status"` 即時播報、`overscroll-behavior-x: contain` 與左右邊緣留白，並動態偵測系統減少動態效果偏好。
  - 為 4 個 AdSense 版位 (`ads-mobile.html` 與 `ads-bottom.html`) 實作共用冪等可見性守門員 `window.__initSuiteAds` 與 `ResizeObserver`，消除隱藏版位 `availableWidth=0` 的 `TagError`。
  - 展平非促銷性質之工具嵌套卡片與多餘左側粗邊線，並保留 `AGENTS.md` 規範之高轉換率跨模組促銷卡片與橫幅；全面清理專案 CSS `transition: all`（改為明確屬性列表），並為風水 32 朝向與 24 煞氣加入單一同步 (`syncFengshuiSelectorFilters`) 的漸進式快速篩選膠囊。

## [2026-11-17]

### 📦 上游相容套件升級與安全性修補 (Dependency Upgrades & Security Patch)
- `lunar-javascript` 升級至 `^1.7.8`（納入閏月干支修正、$\Delta T$ 參數優化、八字轉公曆修正與 2026–2027 年法定假日）。
- `axios` 升級至 `^1.21.1`（包含 `follow-redirects` 最低版本安全修補）。
- `lucide` 升級至 `^1.73.0`，並同步更新前端靜態圖示庫 `public/js/lucide.min.js`。
- `dotenv` 升級至 `^17.4.2`（維持 17.x 相容線），`@biomejs/biome` 升級至 `^2.6.8`。
- 透過 `overrides` 將 `minimatch` 鎖定升級至 `^11.0.9`（修復 `GHSA-g3hv-75wg-m249` ReDoS 漏洞，同時保留 `nodemon@3.1.14`）。
- 同步修補 `mcp/package-lock.json` 中間接依賴 `hono`（`4.13.19`）與 `@hono/node-server`（`2.1.8`）之多項安全弱點，根目錄與 `mcp/` `npm audit` 均歸零。


## [2026-11-12]

### ⚡️ 容器運行環境升級 Node.js 26 (v26.13.1) 與最新 CVE 安全防護加固 (Node.js 26 Runtime & Security Hardening)
- `Dockerfile` 基礎映像檔升級為 `node:26.13.1-alpine`。
- 完整防護 Node.js 官方 2026-11-11 安全公告修復之多項 High severity 安全性漏洞。


## [2026-11-05]

### 📚 全端 5 層架構對齊：llms.txt、/api/docs 與 CLI Skills 全面補齊 (Full-Stack 5-Layer Parameter Alignment)

- **`llms.txt` AI 檢索索引全面翻新與規格對齊**：
  - **補齊四大近期新增獨立模組**：正式收錄六爻神卦 (`/liuyao`)、測字占事 (`/cezi`)、中醫五運六氣養生 (`/wellness`) 與韓式現代四柱 (`/saju`)，包含演算法架構、端點路徑與對應 Consultant Skills。
  - **補齊紫微斗數進階演算法**：收錄雙人合盤 (`/ziwei/match`)、十三大主題深度論斷 (`/api/ziwei/domain`)、34 種古籍正統格局庫與三組十二神煞。
  - **更正全模組信箱匯出描述**：將陳舊的「八大非奇門模組」精準修正為「全部 11 個非奇門模組」（紫微、六爻、梅花、八字/韓式四柱、風水、塔羅、月老姻緣、解答之書、姓名分析、測字占事、五運養生）。
  - **同步擴充 WebMCP 工具清單與 Standalone CLI Skills**：全面列入 `liuyao_cast_divination`、`cezi_divination`、`wellness_consultation`、`korean_saju_chart`、`liuyao-consultant` 及 Zero-Persistence BYOK Hub (`/api/byok/models`, `/api/byok/test`)。
- **`/api/docs` 核心 API 文件端點大擴充 (22 ➔ 44 個端點)**：
  - 在 `app.js` 的 `app.get('/api/docs')` 中補登所有已在生產環境運作但未記載的端點：
    1. 紫微斗數：`POST /api/ziwei/match`（雙人合盤）、`GET/POST /api/ziwei/chart`（純排盤確定性輸出）。
    2. 生辰八字：`GET/POST /api/bazi2/chart`（八字純排盤）、`GET/POST /api/bazi2/inverse-lookup`（四柱反查西曆）、`GET/POST /api/bazi2/time-sensitivity`（時辰敏感度分析）。
    3. 韓式四柱：`GET/POST /api/saju/chart`（K-Saju 10 日干靈魂原型與能量天秤純排盤）、`GET/POST /api/saju-question`（18 章平生指南 LLM 問答）。
    4. 測字占事：`POST /api/name-analysis/cezi`（漢字測字占事純計算）。
    5. 五運養生：`GET/POST /api/bazi2/yunqi-wellness`（五運六氣與子午流注純計算）、`GET/POST /api/wellness-question`（五運養生一站式問答）。
    6. 塔羅與靈數：`GET/POST /api/tarot/reading`（純抽牌）、`GET/POST /api/tarot/numerology`（生命靈數九宮數網格純計算）。
    7. 姻緣測算：`GET/POST /api/yinyuan/reading`（月老靈籤 100 首）、`GET/POST /api/yinyuan/match`（生肖/八字配對純計算）。
    8. 梅花易數：`POST /api/meihua/qigua`（梅花純起卦）。
    9. 綜合合參與擇日：`GET/POST /api/zeri/search`（吉時獵手反向擇日）、`POST /api/combo/decision`（奇門 × 六爻 × 梅花三卜重大決策合參）。
    10. 實用工具：`POST /api/conversation/send-email`（全模組對話寄送）、`POST /api/byok/models` 與 `POST /api/byok/test`（自備金鑰中心）。
- **Skills 離線執行與工具鏈加固**：
  - **新增 `skills/liuyao-consultant/scripts/liuyao_cli.js`**：以純 Node.js 零依賴實作六爻神卦本機離線排盤，支援銅錢搖卦、大衍筮法、指定 6 爻數值（支援字串 `"789687"` 或陣列），同步更新 `SKILL.md`。
  - **強化 `skills/bazi2-consultant/scripts/bazi_cli.js`**：新增 `--mode wellness` / `--mode yunqi` 分支，支援本機離線直接調用 `calculateYunqiWellness` 產出五運六氣與子午流注報告。
  - **補齊 `skills/name-analysis-consultant/scripts/ask_name_analysis.js`**：提供一站式 HTTP API 調用腳本，並為 `SKILL.md` 補齊標準 YAML frontmatter 與 REST API 端點說明。
- **單元與整合測試 100% 通過 (354/354 tests pass)**：
  - 更新 `test/llms-txt.test.js`，斷言所有 12 個模組與新收錄服務均存在於 `llms.txt` 中。
  - 擴充 `test/skills.test.js`，覆蓋所有 10 個 Consultant Skills 的 `SKILL.md` 與腳本完整性，並實測 `liuyao_cli.js`、`bazi_cli.js --mode wellness` 與 `name_analysis_cli.js --cezi`。

## [2026-11-01]

### 🚀 韓式四柱獨立直達路由 (`/saju`)、SPA 網址無縫同步與首頁 8 大特色高轉化輪播區 (Feature Spotlight Carousel)

- **韓式現代四柱獨立直達路由與前端 SPA 雙向同步 (Standalone Direct Routing & Bidirectional SPA URL Sync)**：
  - **直達端點全面覆蓋**：新增 `GET /saju` 與 `GET /bazi2/saju` 直達路由，伺服端渲染即預設為韓式四柱模式 (`defaultMode: 'saju'`)，並設定 `<link rel="canonical" href="https://qi.david888.com/saju">` 與對應 OpenGraph 標籤。
  - **向下相容與 SEO 規範**：新增 `/bazi/saju` 301 重定向至 `/saju`，以及 `/bazi` 301 重定向至 `/bazi2`。
  - **模式切換卡片超連結化與 SPA 雙向同步**：卡片改採 `<a href="/bazi2">` 與 `<a href="/saju">` 語意標籤，支援右鍵另開新分頁與複製網址。使用者點擊時以 `history.pushState` 無縫同步瀏覽器網址列為 `/saju` 或 `/bazi2`，無需整頁重載。
  - **查詢字串清除與深度清理**：當由 `/bazi2?mode=saju` 切換回子平模式時，強制執行 `pushState` 清除 query string，避免重新整理或加入書籤時模式被反向覆蓋。
  - **動態 Metadata 與瀏覽器歷史紀錄導覽 (`popstate`)**：前端切換模式時動態更新 `<link rel="canonical">` 與 `<meta property="og:url">`；完整監聽 `window.popstate` 事件，使用者按瀏覽器「上一頁/下一頁」時精準回溯選取之命理模式。
  - **WebMCP 工具宣告範疇補齊**：修復 `public/js/webmcp.js`，將 `/saju` 與 `/bazi2/*` 納入工具註冊白名單，確保直達路由下正確掛載 `bazi2_chart`、`korean_saju_chart` 等 AI 工具。
- **首頁精選特色功能高轉化輪播區 (Feature Spotlight Carousel)**：
  - **首頁升級 8 大精選特色輪播**：將 `views/index.html` 原有靜態雙卡片升級為全寬流暢之特色功能輪播，匯聚全站最高轉化特色模組：
    1. 🇰🇷 **韓式現代四柱** (`/saju`)：日干靈魂原型 · 能量天秤 · 缺行開運錦囊 · 東方 MBTI
    2. 💍 **看出你未來另一半** (`/ziwei/spouse`)：夫妻宮正緣畫像 · 大你幾歲 · 長相性格相遇時機
    3. ⚡ **男生真實尺寸速測** (`/ziwei/male-size`)：子位＋疾厄宮雙核合參 · 3秒秒測器質與耐力
    4. ✍️ **測字占事** (`/cezi`)：梅花象數拆字 · 單字問吉凶 · 81 數理靈動直斷
    5. 🌿 **五運六氣養生** (`/wellness`)：順應天時食養 · 先天體質稟賦 · 24 節氣客氣時鐘
    6. 🔮 **塔羅靈魂象徵牌** (`/tarot/numerology`)：西曆生日大阿爾克那 · 人生主題與靈魂原型
    7. 💖 **月老姻緣** (`/yinyuan`)：生肖三合六合契合度 · 天賜良緣紅線靈籤
    8. 📖 **解答之書** (`/answerbook`)：靈感默念指引 · 內心糾結直覺解惑
  - **極致視覺與微互動體驗**：嚴格依循「Punchy & Prominent」設計標準，包含飽和雙色漸層、立體微光暈陰影、暗黑模式半透明玻璃擬物質感。
  - **全方位輪播控制與行動端觸控適配**：
    - 配備左/右導航控制鈕與底部 8 點動態指示器（Dots），指示器同步當前卡片高亮。
    - 支援滑鼠拖曳與手機觸控滑動（Touch Swipe），並採用 CSS `scroll-snap-type: x mandatory` 平滑貼齊。
    - 針對行動端（`<= 768px`）設定卡片寬度為 `84vw`，右側露出下一張卡片局部，提供極佳的滑動探索心理暗示。
    - 內建 4.5 秒自動輪播機制，滑鼠懸停或手指觸碰時自動暫停，離開後自動恢復。
- **🛡️ Dual Code Review (OpenAI Codex CLI + OpenCode CLI) 雙 AI 審查與修復落實**：
  - 由 OpenAI Codex CLI (`gpt-5.6-luna`) 與 OpenCode CLI 雙重審查未提交變更。
  - 審查回饋所提之 WebMCP 路由註冊擴充、SPA 模式切換網址查詢參數清理、動態 Canonical 標籤同步皆已完整落地。
  - 351/351 項測試全數通過（100% 通過率），全站無任何硬編碼 API 金鑰。

### ⚖️ 韓式四柱能量天秤五分段精準映射、首頁導航清理與 Dual Code Review 雙審查

- **身強身弱能量天秤分段映射與圖例對齊 (Piecewise 5-Zone Energy Meter & Legend Alignment)**：
  - **徹底根治 74 分視覺偏差**：針對使用者反映「74 分在能量天秤上停在身強 (53~64)，而非極旺 (65~100)」的視覺痛點。核心原因在於 5 個能量級距數值非等寬（0~35 佔 35 點、36~46 佔 10 點、47~52 佔 5 點、53~64 佔 11 點、65~100 佔 35 點），若直接以百分比填滿（74%），進度條端點剛好對齊舊版 `space-between` 的第 4 個標籤「身強」，產生嚴重視覺誤導。
  - **分段視覺映射 (Piecewise Mapping)**：將 5 個不等寬級距精準線性映射至 5 等分（每區 20%）：
    - 0~35 分 (極弱) -> 0%~20%
    - 36~46 分 (身弱) -> 20%~40%
    - 47~52 分 (中和) -> 40%~60%
    - 53~64 分 (身強) -> 60%~80%
    - 65~100 分 (極旺) -> 80%~100%（74 分計算後為 85.14%，明確座落於第 5 區間「極旺」之正中位置）。
  - **軌道刻度線與動態分數指針 (Track Ticks & Dynamic Score Pin Pointer)**：
    - 在 20%、40%、60%、80% 處增設刻度分割線，明確劃分 5 大能量區。
    - 新增 `.saju-meter-pin` 分數指針（帶指向箭頭），隨分數動態滑動到對應百分比，並依據命盤等級動態變換色彩（藍、綠、黃、橘、紅）。
  - **5 等分自適應圖例與當前級別高亮徽章 (Active Tier Pill Highlight)**：
    - 圖例改採 `grid-template-columns: repeat(5, 1fr)` 嚴格與軌道 5 區塊一對一垂直對齊。
    - 當前命盤所屬級別自動賦予 `.active.active-tier-[1-5]` 醒目膠囊背景與微光暈邊框，使用戶一眼即知當前處於何種狀態。
- **導航欄殘留語系切換選單徹底移除 (Navbar Legacy Language Switcher Cleanup)**：
  - 徹底移除 `views/index.html` 導航列殘留之 `語言 v` 下拉選單，全站 11 大頁面導覽結構一致（`BYOK` | `暗黑` | `888人生K線`）。
- **🛡️ Dual Code Review (OpenAI Codex CLI + OpenCode CLI) 雙 AI 審查與修復落實**：
  - 由 OpenAI Codex CLI 與 OpenCode CLI 執行非交談式代碼審查，351/351 項單元測試全數通過（100% 通過率），零資安漏洞、零金鑰洩漏。
  - **修復 `score = 0` Falsy 邊界缺陷**：修復 `public/js/divination-suite.js` 中 `Number(em.score) || 50` 會將合法的 0 分誤轉為 50 分（中和）的問題，改以 `Number.isFinite()` 嚴格防禦。
  - **指針防溢出保護**：指針橫向位置加入 `Math.min(95, Math.max(5, visualPercent))` 邊界鉗位，避免在極端分數（0 或 100）時徽章超出容器。
  - **刻度線對比度調校**：淺色模式下刻度線採用 `rgba(0, 0, 0, 0.22)`，暗黑模式採用 `rgba(255, 255, 255, 0.5)`，在漸層與空軌道上均清晰可辨。
  - **單元測試品質升級**：在 `test/korean-saju.test.js` 加入真實 `calculateSingangScore` 引擎邊界調用與 74 分所屬極身強 (65~100) 斷言。

### 🎯 全站提問輸入窗統整重構、韓式四柱標題完全動態化與 18 章 ForceTeller 解讀對標

- **全站問題輸入框與追問機制標準化 (Universal Question & Follow-Up Input Architecture)**：
  - **根治橫向擠壓排版破版**：針對使用者反應提問輸入框在手機或窄視窗下被擠壓成極小寬度、排版混亂之痛點，徹底將 `.suite-question-input-group` 擺脫 legacy `display: table`，重構為現代高彈性 Flexbox 架構。
  - **桌面端流暢自適應**：輸入框設定 `flex: 1 1 0% !important; min-width: 0 !important; width: 0 !important;`，永遠自動吃滿剩餘空間，右側按鈕維持最佳尺寸，不再擠壓或破版。
  - **行動端 RWD 垂直堆疊 (`@media (max-width: 768px)`)**：在 `<= 768px` 之所有手機與平板螢幕，自動切換為優雅的 100% 滿版垂直堆疊，輸入框與按鈕皆為 48px 標準觸控高度，字體鎖定 16px 防 iOS Safari 聚焦放大。
  - **全站追問表單架構一致化 (`#suiteFollowUpForm`)**：統一全站（八字、紫微、奇門、六爻、梅花、風水、塔羅、姻緣、測字、五運養生）追問介面，追問輸入與按鈕在上、信箱報告匯出按鈕（`suite-btn-email-inline js-open-result-email`）在下獨立成行，告別橫向擠成一團之不良體驗。
- **韓式四柱命理標題與狀態全方位動態適配 (Dynamic Header & Titles Sync)**：
  - 新增 `/saju` 獨立直達路由，`/bazi2?mode=saju` 自動鎖定韓式模式。
  - 點選「韓式現代四柱」時，全介面即時動態連動：
    - 頂部大標題 `#baziPageTitle` 即時切換為「韓式現代四柱推命 · 18章平生指南」
    - Hero Badge 即時變更為「🇰🇷 韓式現代四柱 (K-Saju)」玫瑰紅高對比徽章
    - 瀏覽器分頁標題變更為「韓式現代四柱 (K-Saju) · 18章平生指南 | 333 一句提醒·照見當下」
    - 解讀區標題 `#suiteAiTitle` 即時切換為「🇰🇷 韓式現代四柱 (K-Saju) · 18 章平生指南」
    - 載入狀態文字 `#suiteAiLoadingText` 切換為「正在以韓式萬歲曆推演 18 章平生四柱、日干靈魂原型與能量天秤…」
    - 排盤按鈕文字動態切換為「🇰🇷 排盤並解鎖 18 章平生四柱解碼 ➔」
    - 追問框 Placeholder 切換為「向韓式四柱人生顧問進一步追問…」
- **完全杜絕古籍幻覺，嚴格對標 `be-realdeveloper/saju` 與 `drsaju-opensource`**：
  - 徹底解決韓式模式呼叫到子平 prompt 的問題：前端判斷 `isSajuMode` 自動向專屬端點 `/api/saju/llm-analysis` 與 `/api/saju/chart` 發送請求。
  - `formatKoreanSajuPrompt` 嚴厲禁止引用《窮通寶鑑》《子平真詮》《滴天髓》古籍原文與八股生硬表格，嚴禁小數點，全面採用韓國最新熱門付費 App（ForceTeller 포스텔러 / 점신）人生教練諮詢體。
  - 完整實作 18 章平生四柱目錄（第 1 章總評至第 18 章總結微行動），結合 10 日干靈魂原型與東方 MBTI 心理學。
- **全站靜態資源版本刷新 (Cache Busters Sync)**：
  - 全站 11 大頁面之 CSS 與 JS 引入版本號統一升級至 `?v=20261101_saju_rev2`，確保使用者免手動清除快取即可即時體驗全新無瑕排版。

### 🛡️ Dual Code Review (OpenAI Codex CLI + OpenCode CLI) 深度審查與全方位修復

- **雙 AI 獨立審查機制落實 (Codex & OpenCode Autonomous Review)**：
  - 由 OpenAI Codex CLI (`gpt-5.6-luna`) 與 OpenCode CLI (`Claude 3.5 Sonnet`) 對韓式四柱命理代碼進行獨立交叉審查，發現並修復 3 項 P1 關鍵缺陷與 5 項 P2/P3 體驗優化：
  - **P1 表單載荷遺漏 Mode 傳遞**：修復 `divination-suite.js` 中 `buildPayload()` 未讀取 `#baziMode` 隱藏欄位之問題，確保前端點選「韓式現代四柱」時，`mode: 'saju'` 忠實送達後端進行排盤。
  - **P1/P2 專屬 API 端點自動注入 Saju 模式**：`/api/saju/chart` 與 `/api/saju-question` 自動為缺少 `mode` 的請求注入 `mode: 'saju'`，並掛載專屬 `sajuQuestionHandler` 確保 Discord 記錄標註為「韓式四柱命理」且呼叫 `analyzeKoreanSaju`。
  - **P2 WebMCP 工具與端點契約對齊**：`korean_saju_chart` WebMCP 工具對齊專屬 `/api/saju-question` 端點，補齊 `required: ["question", "date"]` 與預設 `mode: "saju"`。
  - **P2 暗黑模式 (Dark Mode) 深度適配**：拔除 `#zipingBanner` 與 `#sajuBanner` 之行內淺色樣式，改以 `.ziping-banner` 與 `.saju-banner` CSS 類別結合 `[data-theme="dark"]` 半透明發光邊框；生活開運卡子區塊改以 `.saju-remedy-subcard` 精準適配暗黑對比度。
  - **P2 行動端 RWD 破版防護**：修正 `.bazi-mode-grid` 在小螢幕（`< 640px`）維持單欄堆疊，能量天秤說明文字 (`.saju-meter-legend`) 增加自動換行以防溢出。
  - **P2 地支藏干與真缺判定健全化**：五行缺失判定整合地支藏干掃描，精確區分「全盤真缺」與「表面缺有根」，避免誤診斷。
  - **P3 測試與健全性強化**：測試套件擴充至 349 項，新增 `POST /api/saju/chart` 端點免 mode 測試與未知時辰（`allowUnknownHour`）安全降級測試。

### 🇰🇷 韓式現代四柱命理雙模式深度整合 (Korean Saju K-Saju 18-Chapter Lifetime Divination Integration)

- **標題與導航全方位動態適配 (Dynamic Header & Title Sync)**：
  - 修復頁面靜態 `<title>`、`<meta property="og:title">` 與頂部 Hero Badge 殘留「子平命理」字樣問題，升級為 `八字命理排盤 · 子平正統與韓式四柱 (K-Saju) 顧問`。
  - 實作前端動態連動：當使用者切換至「韓式現代四柱」時，瀏覽器標籤頁動態變更為 `韓式現代四柱 (K-Saju) · 18章平生指南`，Hero Badge 即時點亮為 `🇰🇷 韓式現代四柱 (K-Saju)`。
- **對標韓國最新熱門開源生態**：
  - 深入參考韓國 GitHub 爆紅開源專案 `be-realdeveloper/saju`（基於真實萬歲曆之 Claude Code 18 章平生四柱）與 `imgompanda/drsaju-opensource`（Dr.Saju AI 四柱命理分析），為 `/bazi2` 打造全新子平正統 vs 韓式現代四柱 (K-Saju) 雙模式切換體驗。
- **5 層架構端到端無縫對齊 (Full-Stack 5-Layer Parameter Alignment)**：
  1. **前端視覺與互動 (`views/bazi2.html`, `public/js/divination-suite.js`, `public/css/divination-suite.css`)**：
     - **雙模式自由切換卡**：子平正統八字 (`mode=ziping`) 與韓式現代四柱 (`mode=saju`)，附帶韓國太極旗徽章與精緻視覺光暈。
     - **10 日干靈魂原型卡 (Ilgan Soul Archetypes)**：以日主天干精準對映東方 MBTI 心理學人格（甲木松樹、辛金珠寶等），呈現韓文稱號、象徵符號、核心特質、脆弱盲點與職涯/戀愛風格。
     - **身強身弱能量天秤儀表板 (Singang / Sinyak Score 0~100)**：視覺化動態進度條呈現得令 (30%) + 得地 (30%) + 得勢 (40%) 嚴密計算之能量刻度，輸出極身強、身強、中和、身弱、極身弱五大能量段位。
     - **缺失五行生活開運指南 (개운법 - Lifestyle Remedies)**：自動掃描四柱五行分布，針對缺失元素即時裝配開運色、吉利方位、補運食療與日常開運微習慣。
     - **四柱宮位人生四大舞台 (궁위론 - 4 Palaces)**：年柱（0-19歲 祖蔭）、月柱（20-39歲 職場舞台）、日柱（40-59歲 壯年自我/婚姻）、時柱（60歲+ 晚年人生終局）。
     - **18 章平生四柱解碼目錄 (18-Chapter Lifetime Saju)**：呈現靈魂、事業、財富、感情、十年大運等 18 大章節目錄。
  2. **核心計算引擎與 LLM 提示工程 (`lib/korean-saju.js`, `lib/llm-analysis.js`, `lib/advanced-wisdom.js`, `app.js`)**：
     - 封裝完整 `calculateKoreanSaju(input)`，相容真太陽時與首爾 (126.98°E, UTC+9) 均時差經緯度。
     - 新增 `/api/saju/chart` 與 `/api/saju-question` 端點，支援獨立排盤與 18 章教練式深度解讀。
     - LLM Prompt 注入 18 章平生四柱體系，結合溫暖同理、心理激勵與理性行動指引（嚴禁迷信宿命恐嚇）。
  3. **CLI 與 Skill 工具鏈 (`skills/bazi2-consultant/scripts/bazi_cli.js`, `SKILL.md`)**：
     - CLI 腳本新增 `--mode saju` / `--mode korean_saju` 參數，支援命令列輸出完整結構化韓系四柱 JSON。
     - `SKILL.md` 完整記錄韓式四柱架構與調用參數。
  4. **Chrome WebMCP 標準定義 (`public/js/webmcp.js`)**：
     - `bazi2_chart` 工具擴展 `mode: ["ziping", "saju"]` 參數選項。
     - 獨立宣告並註冊 `korean_saju_chart` WebMCP 工具，提供 AI Agent 快速直接調用韓式四柱排盤。
  5. **文檔與品質驗證 (`README.md`, `CHANGELOG.md`, `test/korean-saju.test.js`)**：
     - 新增獨立單元測試套件 `test/korean-saju.test.js`（8/8 通過）。
     - 全站 347 項自動化測試 100% 通過，零 API 金鑰洩漏。

### 📱 行動端 RWD 提問表單直式堆疊重構與滿版大觸控優化 (Mobile RWD Input Stacking & Punchy Touch UX)

- **行動端 RWD 提問輸入框徹底告別擠壓小窄格**：
  - **根本病因拔除**：Bootstrap 3 原生 `.input-group` 採用 `display: table` 水平排列，在手機窄螢幕（375px~430px）下，送出按鈕佔據 ~140px，導致文字輸入框被殘酷擠壓至僅剩 ~180px，提示字被截斷且無法快適閱覽輸入。
  - **全站直式滿版堆疊架構 (`.suite-question-input-group`)**：
    - 在手機端（`max-width: 767px`）全面轉為 Flexbox 直式堆疊（`flex-direction: column; width: 100% !important;`）。
    - **文字輸入框**：滿版 100% 寬度、高 48px、字級強制 16px（徹底防止 iOS Safari 聚焦時無預警自動縮放）、內距 `10px 16px`、圓角 12px。
    - **主行動按鈕 (`立即詢問 ➔`、`送出追問 ➔`、`開始全盤解讀 ➔`)**：滿版 100% 寬度、高 48px、字級 `16.5px`（字重 750），符合大拇指單手極速盲操標準。
    - **次要功能按鈕**：信箱寄送與清除對話按鈕維持 `48px x 48px` 大觸控方形按鈕並排佈局。
  - **奇門專題目標用神膠囊 (Purpose Pills) 雙欄自適應**：
    - 8 大常用問事焦點（綜合、事業、求財、感情、考試、健康、出行、官司）在手機端自動切換為優雅對稱的雙欄網格（`repeat(2, 1fr)`），每顆膠囊高 44px、滿版自適應。
    - 用神類別選單（`.qimen-purpose-row`）在手機端改為由上而下直式排布，選單與用神標籤 100% 滿版。
  - **跨模組一致性落地**：
    - 同步適配 `views/index.html`（奇門首頁問答）、`views/ziwei.html`（紫微追問）、`views/liuyao.html`（六爻追問）、`views/yinyuan.html`（月老追問）及全套件追問組件。

### 🔠 全站繁體中文排版基準徹底落實與 CDN 快取全面更新 (Whole-Site CJK Typography Standard & Cache-Buster Deployment)

- **繁體中文排版最高準則落實（嚴格對齊 Apple iOS HIG 與東亞方塊字標準，徹底消滅全站 12px~14px 擠壓小字）**：
  - 繁體中文結構繁複（多數漢字達 15~30 畫），小於 15px 在手機 Retina 螢幕或桌機上容易糊成一團；全站嚴禁在任何內文、段落、解析、指南、表單或說明中使用低於 15px 之微小字級。
  - **表單與輸入元件標準化**：
    - 全站所有文字輸入框、日期選擇、時間選擇、下拉選單、文字區域 (`input`, `select`, `textarea`, `.form-control`, `.suite-input`, `.suite-select`) 一律強制鎖定 `font-size: 16px !important;`，最小高度 `44px !important`，徹底杜絕 iOS Safari 點擊聚焦時的畫面自動放大。
    - 表單欄位標籤 (`label`, `.suite-form-label`) 提升至 `16px !important; font-weight: 700;`。
    - 預設提示字 (`::placeholder`) 提升至 `15px !important`。
    - 全站按鈕 (`.suite-btn-primary`, `.btn-primary`, `.btn`, `button`) 提升至 `16px !important; font-weight: 700;`。
  - **全站導覽與功能切換卡 (Mode Cards) 階層強化**：
    - 主標題 (`.mode-card-title`, `.tarot-mode-title`)：`18px !important; font-weight: 800;`。
    - 副標與功能說明 (`.mode-card-desc`, `.tarot-mode-desc`)：升級為 `15.5px !important; font-weight: 500; line-height: 1.55;`。
    - 膠囊小標籤 (`.mode-card-badge`, `.tarot-mode-badge`)：`13.5px !important; font-weight: 750;`。
  - **全站各術數頁面動態渲染模板深度大字化**：
    - **紫微斗數**：合盤契合指數、命宮主星、夫妻宮投射、四化流轉、煞星衝突與理性相處指南正文一律維持 `16px ~ 16.5px`（行高 `1.8 ~ 1.85`）。
    - **六爻神卦 (`public/js/liuyao.js`)**：朱熹考變占斷法說明升至 `15.5px`，排盤表頭升至 `15px`，三卜同參三列卡（奇門、六爻、梅花）斷語提升至 `16px`（行高 `1.75`），共識與微調要點提升至 `15.5px`，宗師行動指南提升至 `16px`。
    - **測字占事與姓名分析 (`public/js/name-analysis.js`, `public/css/name-analysis.css`)**：康熙筆畫、拼音、五行、字形結構說明升至 `15px`，梅花字卦與 81 數理直斷升至 `15.5px ~ 16.5px`，八字互補與行動錦囊升至 `16px`。
    - **易經風水與八字二 (`public/js/divination-suite.js`)**：佈局考據出處升至 `15px`，反查生辰與時辰敏感度表格候選按鈕升至 `15px`。
    - **奇門遁甲 (`public/css/style-new.css`)**：盤面吉凶符號與值符值使標記升至 `15px`，手機版適配優化。
- **全站靜態資源版本快取穿透機制 (Cache-Busting via `?v=20261101_cjk`)**：
  - 為全站 12 大 HTML 視圖 (`views/index.html`, `ziwei.html`, `bazi2.html`, `fengshui.html`, `liuyao.html`, `meihua.html`, `name-analysis.html`, `tarot.html`, `wellness.html`, `yinyuan.html`, `answerbook.html`, `cezi.html`) 中所有本地 CSS 樣式表與 JS 腳本引入添加 `?v=20261101_cjk` 查詢參數。
  - 徹底解決瀏覽器與 CDN 邊緣節點快取舊版樣式導致使用者看到 13px 或舊版單行合盤資料的問題。
- **品質與安全保證**：
  - 339 / 339 項單元與整合測試 100% 通過。
  - 嚴格遵守零金鑰外洩原則。

## [2026-10-31]

### 🔠 全站模式切換卡與繁體中文介面字級全面提升 (Eradicate Tiny 12px~13px Typography Across Suite)

- **模式切換導覽卡 (Mode Cards) 排版全面大字化**：
  - `.mode-card-title`, `.tarot-mode-title`：從 15px~16px 全面升級至 `18px`（`font-weight: 800`）。
  - `.mode-card-desc`, `.tarot-mode-desc`：徹底消除使用者檢測到的 12.5px/13px 小字，升級至 `15.5px`（`line-height: 1.5`、對比色深灰 `#374151`）。
  - `.mode-card-badge`, `.tarot-mode-badge`：從 10.5px~11px 升級至 `13.5px`（`font-weight: 750`、膠囊 padding `3px 9px`）。
- **特色功能橫幅 (Feature Banners) 移除 13px 行內樣式**：
  - 紫微未來另一半、男生尺寸速測、塔羅生命靈數、全牌庫圖鑑橫幅副標題全面從 13px 提升至 `16px`（行高 `1.7`），標題提升至 `18px`（`font-weight: 800`）。
- **13 大專題深度論斷區塊排版優化**：
  - 橫向主題標籤（`.ziwei-domain-tab-btn`）從 13.5px 升至 `15.5px`（高度 44px 觸控友善）。
  - 宮位定調語（`.ziwei-dingdiao-text`）提升至 `16.5px`（字重 750）。
  - 專題論斷正文（`.ziwei-domain-prose`）提升至 `16px`（行高 1.85）。
  - 古籍出處與神煞大運標籤提升至 `14px~14.5px`。
- **全站輔助文字全面升級**：
  - 六爻三卜同參、八字反查、時辰定時神器、梅花起卦、風水配星等所有副標與輔助說明全面從 13px/13.5px 拔高至 `15px~15.5px`，徹底杜絕模糊小字。

### 💍 紫微雙人合盤深度演算法重構與行動端 CJK 繁體中文字體標準落實 (Deep Synastry Engine & Mobile Typography Standard)

- **行動端繁體中文排版規範落實（遵循 Apple HIG 與 CJK 方塊字排版準則，徹底杜絕 12px~14px 擠壓模糊小字）**：
  - 繁體中文筆劃繁複（15~30 畫），小於 15px~16px 在行動端極易糊成一團；嚴格落實 CJK 最佳閱讀標準。
  - 全面拔高紫微合盤全模組字體至標準級距：
    - 正文閱讀體（Body / Descriptions / Advice / Line Items）：統一提升至 `16px`（`var(--type-reading)`），行高加大至 `1.8`，字重 `500`。
    - 卡片標題（Item & Profile Titles）：`18px`（`var(--type-panel-title)`），字重 `800`。
    - 分數指標：數字 `22px`，分母 `15px`。
    - 總分 Hero：數值 `40px`，說明文字 `16.5px`（行高 `1.75`）。
    - 說明導言與區塊標籤：提升至 `16px`，杜絕任何低於 15px 之正文閱讀字體。
- **合盤論斷深度徹底革新（告別單薄模板套話，依雙方星盤真實星曜輸出深入骨髓的專業解析）**：
  - **命宮主星深度合參 (`buildMingCompatibilityDesc`)**：列出雙方實際命宮主星（14 主星特質對照），分析心性碰撞、言辭思辨與分工互補之道。
  - **夫妻宮理想伴侶投射 vs 真實心性 (`buildFuqiProjectionDesc`)**：雙向對比各自夫妻宮潛意識所求 vs 對方實際命宮心性（如男方夫妻宮天同太陰 vs 女方真實廉貞；女方夫妻宮七殺 vs 男方真實太陽巨門），解析心理反差與投射認同。
  - **生年四化跨盤流轉交互 (`buildSihuaInteractionDesc`)**：以雙方生年天干四化，精準定位化祿、化權、化科、化忌跨盤落入對方何宮，詳析資源賦能與化忌責任考驗。
  - **煞星分佈與避雷協議 (`buildShaClashDesc`)**：盤點羊陀火鈴空劫，給出衝突模式診斷與冷靜降溫機制。
  - **夫妻宮理想正緣畫像對照卡**：直接渲染雙方夫妻宮本命所求正緣特質（坐守星曜、外貌特徵、性格氣質、相處契機）。
  - **相處實戰指引 (`buildPersonalizedAdvice`)**：溝通之道（重情勝於爭理）、權責劃分（各自擁有主場）、衝突修復（黃金和解默契）。
- **API 端點純淨化**：
  - `/api/ziwei/domain` 端點完全開放 GET / POST 雙向請求，不強制掛載 Turnstile 人機驗證，確保第三方 App 與外部服務能流暢直連調用。

### 🏛️ 紫微斗數 13 大人生主題與宮位全息深度論斷系統 (13-Domain Deep-Dive Interpretation Engine)

- **拒絕閹割與敷衍（Zero Castrated Versions）**：徹底落地正統紫微斗數 13 大人生主題與宮位全息深度論斷：
  - `overview` (命格總覽)
  - `personality` (性格特質)
  - `love` (感情婚姻)
  - `career` (事業職業)
  - `wealth` (財富運勢)
  - `health` (健康狀況)
  - `family` (兄弟合夥)
  - `children` (子女緣分)
  - `move` (遷移外出)
  - `friends` (人際貴人)
  - `home` (田宅不動產)
  - `spirit` (精神福德)
  - `parents` (父母長輩)
- **確定性多維論斷庫 (`lib/ziwei-domains.js`)**：
  - 14 主星在 12 宮之星情細緻論斷表 (`STAR_PALACE_READINGS`)、六吉六煞輔星加會影響表 (`AUX_INFLUENCES`)、生年四化催化表 (`SIHUA_IN_PALACE`)、古籍經典名句庫 (`CLASSICAL_QUOTES`，引用《紫微斗數全書》、《骨髓賦》、《太微賦》與倪海廈《天紀》心法)。
  - 包含空宮借對宮主星機制、三方四正聯動、理性行動建議與一句定調。
- **全介面端到端五層對齊 (Full-Stack 5-Layer Parameter Alignment)**：
  1. **Web UI** (`public/js/ziwei.js`, `public/js/divination-suite.js`, `public/css/divination-suite.css`)：新增 13 大主題膠囊標籤橫向滑動導覽器、點選命盤 12 宮位任一宮位即刻高亮並聯動切換該主題、點選中宮切換命格總覽、點選「請 AI 深入解讀」自動喚出追問表單並掛載 Turnstile。支援暗黑模式與標準無障礙 tab/button 鍵盤導航。
  2. **API Endpoint** (`app.js`)：新增 `POST /api/ziwei/domain` 與 `GET /api/ziwei/domain` 端點，嚴格校驗 13 大合法 topic；支援 GET/POST 雙向調用且無 Turnstile 阻擋，方便其他 App 與外部服務直接串接。
  3. **CLI & Skill** (`skills/ziwei-consultant/SKILL.md`, `skills/ziwei-consultant/scripts/ziwei_cli.js`)：支援 `--domain <topic>`（如 `--domain career`）與 `--all-domains`，並在 SKILL.md 詳列參數與溯源。
  4. **WebMCP Standard** (`public/js/webmcp.js`)：註冊 `get_ziwei_domain` 工具，支援 `date`, `time`, `shichen`, `sex`, `calendar`, `topic`, `question`, `ai`，並在序列化時完整回傳 `domain`, `topic` 與 `aiAnalysis`。
  5. **文檔與測試**：`README.md`、`CHANGELOG.md` 完整同步，單元測試維持 100% 通過（339/339 pass）。
- **演算法來源與溯源依據 (Provenance)**：
  - 溯源自開源專案 [Renhuai123/ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu) (MIT License，基於倪海廈《天紀》教學體系與《紫微斗數全書》古籍善本)。各模組路徑與典籍對照：
    - 13 大主題深度解讀庫：`lib/ziwei/db-analysis.ts` / `components/InsightPanel.tsx` → 本專案 `lib/ziwei-domains.js`
    - 34 種正統古籍格局庫：`lib/ziwei/patterns.ts` → 本專案 `lib/ziwei-patterns.js`
    - 三組十二神煞排盤：`lib/ziwei/shier-shen.ts` → 本專案 `lib/ziwei-shensha.js`
    - 夫妻宮星情與合盤權重：`lib/ziwei/heming-knowledge.ts` → 本專案 `lib/ziwei-match.js`
    - 善本星曜廟旺校正：`lib/ziwei/algorithm.ts` → 本專案 `lib/ziwei.js`
- **Dual Code Review 審查加固 (Codex & OpenCode)**：
  - 修復 `analyzeZiweiDomain` 調用 `callLLMWithHistory` 之運行時問題與 prompt token 輕量化。
  - 移除資料層之 HTML escaping，由前端呈現層統一 escape，防止雙重轉義。
  - 修正 CSS 卡片背景變數 (`--suite-card-bg`) 與行動端 Tab 42px 觸控標靶高度。

### 🎨 紫微合盤排版優化 (Impeccable Typeset: 消除字體呼大呼小與佈局失衡)

- **平穩字體階層 (Restrained Typographic Scale)**：將合盤總分由過度誇張的 48px 收斂至典雅平衡的 30px（搭配 14px 分母），說明文本與指南內文由過小的 12.5px 提升至 13.5px~14px（1.6 行高），徹底消除 48px 跳落至 12.5px 的「忽大忽小」突兀斷層。
- **對稱 2x2 Bento 網格**：四大分析維度改為對稱穩定的 2 欄網格（平板/桌面 2x2、行動端 1 欄），徹底解決原先 3+1 單張卡片孤立掉落至第二行右側留白的視覺瑕疵。
- **閱讀細節與神煞微調**：維度卡片改用 Flex 基準線對齊，數字與分母明暗分明；十二神煞晶片提升至 11px 保障漢字筆劃辨識度；相處指南加強標題與文字對比。

### 🔮 紫微斗數進階算法與五層對齊

- 依《紫微斗數全書》善本修正十四主星廟旺平陷，新增將前、歲前、博士三組十二神煞並掛載至各宮位。
- 新增 34 種古籍格局判定庫，輸出 required、bonus、breaking、source 與吉格／平格／課題格層級。
- 新增夫妻宮十四主星與四化深度畫像，以及雙人紫微合盤評分、四項契合分析與理性相處建議。
- 完成 `/api/ziwei/chart`、`/api/ziwei/match`、CLI `--patterns`／`--match`、WebMCP 工具與紫微雙人合盤 UI 五層對齊。
- 新增進階算法測試，完整測試套件維持 100% 通過。
- **演算法來源溯源依據**：參考自開源專案 [Renhuai123/ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu)（MIT License），涵蓋 34 種正統古籍格局 (`lib/ziwei/patterns.ts`)、三組十二神煞 (`lib/ziwei/shier-shen.ts`)、善本廟旺校訂 (`lib/ziwei/algorithm.ts`) 與雙盤合婚權重 (`lib/ziwei/heming-knowledge.ts`)，建立長期可追溯性。

## [2026-10-28]

### 🛡️ 修補主專案與 MCP Server 相依套件安全漏洞

- 主專案升級 `body-parser`、`qs` 與 `follow-redirects` 至已修補版本，涵蓋高嚴重度 DoS 與跨網域憑證洩漏風險。
- MCP Server 升級 `@modelcontextprotocol/sdk`、`zod`、`tsx` 及相關傳遞相依套件，涵蓋 MCP 傳輸、輸入驗證、URI 解析、IP 位址處理及開發伺服器安全修補。
- 更新 MCP 工具 schema 以相容 Zod 4，並擴大測字的漢字辨識範圍及結果寄送 API 偵測規則。
- 主專案與 MCP Server 的 `npm audit` 均回報 0 項漏洞。

## [2026-10-25]

### ⚡️ 容器運行環境升級 Node.js 26 (v26.12.1) 與最新 CVE 安全防護加固 (Node.js 26 Runtime & Security Hardening)

- **Docker 容器基底升級**：
  - `Dockerfile` 基礎映像檔升級為 `node:26.12.1-alpine`。
  - 全面啟用最新 V8 引擎，提升奇門遁甲、六爻、紫微斗數排盤運算與後端 API 響應效率。
- **最新官方安全性修補（October 2026 Security Releases）完整防禦**：
  - 完整防護 October 2026 官方安全公告 CVE（包含 CVE-2026-111497 Brotli 解碼器越界寫入 RCE 漏洞、CVE-2026-105482 DNS 截斷漏洞、CVE-2026-105483/106069 TLS 主機名檢查繞過漏洞）。

## [2026-10-23]

### 🛡️ Cloudflare Turnstile 人機防護全覆蓋（測字占事 `/cezi`、五運養生 `/wellness` 主表單與 AI 追問全面接入，修復生產環境遺漏顯式渲染與 Token 校驗）

- **全站 11 大頁面模板 100% 覆蓋 Turnstile 安全驗證**：
  - `views/cezi.html`、`views/wellness.html`、`views/name-analysis.html` 補齊 Cloudflare Turnstile API 顯式渲染腳本（`https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`）。
  - `cezi.html` 與 `wellness.html` 主起卦表單補齊 `#suiteTurnstileWrapper`（`widgetId: 'suite-turnstile'`），AI 追問表單補齊 `#suiteFollowUpTurnstileWrapper`（`widgetId: 'suite-followup-turnstile'`）。
  - 更新單元測試 `test/turnstile.test.js`，將驗證清單由 9 大頁面擴充為全站 11 大頁面模板，13 項 Turnstile 測試全數 100% 通過。
- **前端生命週期與自動重置機制貫通 (`public/js/cezi.js`, `public/js/wellness.js`)**：
  - 實作 `loadTurnstileScript`、`renderSuiteTurnstile` 與 `renderSuiteFollowUpTurnstile`，支援主題自動適配（`theme: auto`）與靈活尺寸（`size: flexible`）。
  - 於表單送出及 AI 追問時主動檢查 Turnstile 驗證狀態，自動將 `turnstileToken` 與 `cf-turnstile-response` 注入請求體，並於完成後自動調用 `turnstile.reset()` 清除暫存。
- **後端端點保護健全化 (`app.js`)**：
  - 為五運六氣 Web 端點 `POST /api/wellness/question` 掛載 `turnstileMiddleware({ action: ['llm_analysis', 'wellness_question', 'divination_analysis'] })`，杜絕爬蟲盜刷 LLM Token。
  - 同步確保外部 CLI / Bot 專屬端點（`POST /api/wellness-question`）維持 100% 純淨開放無阻。

### 🎨 前端極致視覺重構與字體階層規範化（移除廉價 Emoji、全面回歸 Lucide SVG 圖標、統一 5 級字體階層、移除冗餘廢話標題）

- **圖標系統全面淨化（Lucide SVG Icons）**：
  - 徹底移除新頁面（`/cezi`, `/wellness`）與導航列、首頁卡片中混用的廉價原始 Emoji（如 `✍️`, `🌿`, `🌟`, `🌀`, `🧬`, `🥗`, `🌅`, `📍`, `🎯`, `✉️`）。
  - 全面採用正統 `<i data-lucide="..."></i>` Lucide SVG 圖標（`feather`, `activity`, `sparkles`, `heart-pulse`, `cloud-sun`, `dna`, `sun`, `utensils`, `moon`, `clock`, `compass`, `mail`, `send`, `alert-circle` 等），並在動態渲染後自動執行 `lucide.createIcons()`。
  - 全站 12 頁頂部導航欄（`views/*.html`）統一為簡潔純粹的 4 字符中文（`測字占事`、`五運養生`），杜絕 Emoji 突兀感與視覺斷層。
- **清除冗餘贅詞與多餘副標題**：
  - 移除 `/cezi` 與 `/wellness` 中非必要的引言與副標題段落（`<p class="suite-hero-desc">`），回歸全站統一的極簡 Hero 樣式（`.suite-hero.suite-hero-compact`）。
  - 首頁特色探索卡片文案提煉為俐落單行直斷（「單字問吉凶 · 拆字機鋒與 81 數理直斷」、「先天體質稟賦 · 24 節氣食養與經絡鐘」）。
- **杜絕字體忽大忽小（5 級字體 Token 規範化）**：
  - 徹底清除 `public/js/cezi.js` 與 `public/js/wellness.js` 動態 HTML 內混雜之十數處任意行內 `font-size` 像素值（如 `11px`, `13.5px`, `14.5px`, `15px`, `16px`, `22px` 等）。
  - 於 `public/css/divination-suite.css` 建立完整獨立樣式組件（`.wellness-result-hero`, `.cezi-result-hero`, `.wellness-hero-icon`, `.cezi-glyph-box`, `.suite-kv-grid`, `.suite-kv-card`, `.suite-kv-label`, `.suite-kv-value`, `.suite-quote-box`, `.meridian-clock-grid`, `.meridian-shichen-card`），嚴格綁定全站五級 Typography Tokens（`--type-panel-title`, `--type-label`, `--type-reading`, `--type-caption`, `--type-meta`）。
  - 移除 `views/wellness.html` 內的行內重複 `<style>` 覆蓋，確保明暗模式及各解析度下文字排版平整統一。

## [2026-10-22]

### ✍️ 獨立測字占事 (`/cezi`) 與 🌿 獨立五運養生 (`/wellness`) 雙模組上線與全站導航貫通

- **獨立測字占事專頁 (`views/cezi.html`, `public/js/cezi.js`, `GET /cezi`)**：
  - 打造獨立極致直覺的測字占事互動專頁，解決先前僅隱藏於姓名分析子標籤、無法由外部直達的問題。
  - 核心功能：單個漢字輸入（超大獨立漢字預覽框）、高頻問事分類膠囊快速點選、選填八字生辰互補、4 大結果解讀卡片（字形五行筆畫考據、梅花字卦成卦、81 數理吉凶、宗師直斷與行動錦囊）。
  - 整合 AI 宗師連續深度追問對話區（`POST /api/name-analysis-question`）與 Cloudflare Turnstile 防護。
  - 整合 `js-open-result-email` 報告寄送模組，支援一鍵將測字分析發送至個人電子信箱。
- **獨立五運六氣與子午流注經絡養生專頁 (`views/wellness.html`, `public/js/wellness.js`, `GET /wellness`, `GET /yunqi`)**：
  - 打造正統《黃帝內經》五運六氣與子午流注經絡養生專屬介面，支援 `/wellness` 及 `/yunqi` 301 轉址。
  - 核心功能：指定流年歲運太過/不及推演、司天在泉客氣氣候節奏、可選輸入出生生辰解讀先天本命五運六氣體質稟賦、當令 24 節氣食養起居宜忌，以及 12 時辰子午流注互動鐘（當令經絡綠光高亮、點選即查經絡穴位保健指引）。
  - 打造專屬 AI 中醫養生顧問追問端點 (`POST /api/wellness/question`, `POST /api/wellness-question`)，支援 Discord Webhook 紀錄存檔與連續多輪對話。
  - 整合 `js-open-result-email` 報告寄送模組，支援一鍵將五運六氣養生報告發送至個人電子信箱。
- **全站 12 頁頂部導航欄貫通 (`views/*.html`)**：
  - 全數 12 個視圖（`index.html`, `ziwei.html`, `liuyao.html`, `meihua.html`, `bazi2.html`, `fengshui.html`, `tarot.html`, `yinyuan.html`, `answerbook.html`, `name-analysis.html`, `cezi.html`, `wellness.html`）導覽列同步補齊 `✍️ 測字占事` (`/cezi`) 與 `🌿 五運養生` (`/wellness`) 導航項目，保持高質感與全端一致性。
- **首頁專屬 Punchy & Prominent 導流探索區 (`views/index.html`)**：
  - 於首頁上方置頂嵌入兩大特色功能高對比雙色漸層導流卡片，支援微光懸浮動態回饋、主標粗體與強烈行動箭頭 CTA（「立即揭秘 ➔」、「立即推演 ➔」），杜絕訪客找不到獨立入口之痛點。
- **WebMCP 標準宣告對齊 (`public/js/webmcp.js`)**：
  - 擴充並註冊 `cezi_divination` 與 `wellness_consultation` WebMCP 工具定義，宣告於 `/cezi` 與 `/wellness` 獨立路由中。
- **郵件格式化模組擴充 (`public/js/email-formatter.js`, `lib/email-formatter.js`)**：
  - 前後端通用郵件格式化模組新增 `formatCeziReport` 與 `formatWellnessReport`，優雅輸出 Markdown 郵件格式，杜絕 raw JSON。

### 🔮 東方智慧全套升級 Tier 1~Tier 4 全功能落地（八字 2.0 / 陽宅三要形煞 / 月老合婚 / 奇六梅三術同參 / 測字占事 / WebMCP 擴充）

- **生辰八字 2.0 深度擴充 (`views/bazi2.html`, `public/js/divination-suite.js`, `public/css/divination-suite.css`)**：
  - **四柱干支反查公曆 (`#baziInverseBox`, `POST /api/bazi2/inverse-lookup`)**：支援輸入年柱、月柱、日柱、時柱四組天干地支，逆向推算 1900~2100 年符合之西曆與農曆日期清單，顯示真實起運歲數與交運年份，支援一鍵點擊帶入排盤。
  - **時辰不確定敏感度定時校準 (`#baziTimeSensitivityBox`, `POST /api/bazi2/time-sensitivity`)**：全天 12 個候選時辰格局、日主強弱、喜用神與關鍵神煞（羊刃、魁罡、金神）橫向矩陣對比；精煉跨時辰不變事實（定海神針）與相異關鍵點，並提供生活事實校準問卷（父母手足、性格節奏、職涯動向、歷史大運）及候選時辰一鍵套用。
  - **袁天罡稱骨算命 (`#chengguBox`)**：正統唐代袁天罡稱骨演算法，精確計算年月日時骨重幾兩幾錢（如「四兩三錢」），附帶古籍原典骨重詩歌批註與現代白話命途解析。
  - **五運六氣與子午流注臟腑養生指南 (`#yunqiBox`)**：依出生年干支大運（五運太過/不及）與司天在泉客氣，推算本命臟腑偏頗盲點與五行生剋體質；並結合十二經絡子午流注提供經絡時辰、氣血流注、養生宜忌與食療建議。
- **易經風水與擇日吉時升級 (`views/fengshui.html`, `public/js/divination-suite.js`, `public/css/divination-suite.css`)**：
  - **24 種完整形煞診斷選擇器 (`#shaType`)**：劃分「14 種外局形煞（路沖煞、天斬煞、壁刀煞、反弓煞、鐮刀煞、穿心煞、孤陽煞、獨陰煞、剪刀煞、蜈蚣煞、火形煞、探頭煞、光煞、聲煞）」與「10 種內局空間六事（穿堂風/門對門、橫梁壓頂、開門見灶、鏡對床/門、廁居中宮、開門見廁、門沖床、廚廁相鄰、背門而坐、樓梯沖門）」，提供完整化解指引。
  - **《陽宅三要》門・主・灶快速配星法 (`#fsGateDir`, `#fsMasterDir`, `#fsStoveDir`)**：大門、主臥、爐灶八宅九星（生氣、延年、天醫、伏位四吉，絕命、五鬼、六煞、禍害四凶）互配星曜推算與三者生剋吉凶格局判斷，提供精確格局化解建議。
  - **奇門 × 八字「吉時獵手」黃金時辰 Top 5 (`qimenGoldenSlots`)**：結合奇門遁甲天地盤三奇得使、吉門吉格與八字喜用神，自動推算近期 7-14 天內最吉祥之黃金時辰 Top 5 排行榜（含西曆日期、時辰、干支、吉門吉星、適宜事項與評分）。
- **月老合婚場景擴充與四柱全息掃描 (`views/yinyuan.html`, `public/js/divination-suite.js`, `public/css/divination-suite.css`)**：
  - **合婚三種場景選擇器 (`#yyMatchScene`)**：支援「婚姻家庭」、「事業合夥」、「職場同事」三大場景，依不同人際關係維度客製化配對分析。
  - **東西四命配對檢驗 (`mingGuaMatch`)**：男女雙方主命卦（坎離震巽東四命，乾坤艮兌西四命）契合度分析（同宮吉配、異宮調和方案）。
  - **四柱干支合沖刑害全掃描 (`pillarScan`)**：年月日時四柱天干五合、地支六合、三合局、六沖、三刑、六害詳細對照表。
  - **場景專屬磨合建議 (`sceneAdvice`)**：依所選關係場景，輸出針對性溝通指南、分工決策原則與情緒雷區避雷手冊。
- **六爻神卦重大決策三術同參 (`views/liuyao.html`, `public/js/liuyao.js`, `public/css/divination-suite.css`)**：
  - **「奇門 × 六爻 × 梅花」三術同參決策會診 (`#btnRunDecisionCombo`, `#decisionComboCard`, `POST /api/combo/decision`)**：面臨重大轉折決策時，一鍵同步調用奇門遁甲、六爻神卦與梅花易數，跨術數交叉比對共識論點、盲點分歧，並輸出綜合會診裁決、置信度評級、核心戰略金句與實施三步走行動方案。
- **中文姓名分析：測字占事模式 (`views/name-analysis.html`, `public/js/name-analysis.js`, `public/css/divination-suite.css`)**：
  - **測字占事 Tab 與輸入區 (`data-mode="cezi"`, `#ceziFields`, `#ceziSection`, `POST /api/name-analysis/cezi`)**：輸入漢字與占問事項，解析字形結構、部首象徵、康熙筆畫、五行屬性，自動起梅花易數字占卦（本互變錯綜五卦），連動 81 數理與八字五行補益，提供宗師斷語、字相吉凶與拆字解構玄機，完整支援多輪連續追問對話與結果郵件寄送。
- **WebMCP 標準擴充 5 大工具 (`public/js/webmcp.js`)**：
  - 新增並匯出 5 個 imperative tools：`bazi_inverse_lookup`（八字四柱反查公曆）、`bazi_time_sensitivity`（八字時辰敏感度校準）、`zeri_auspicious_search`（奇門八字擇日吉時獵手）、`combo_decision_hecan`（奇門六爻梅花三術同參會診）、`name_cezi_divination`（中文測字占事）。
  - 匯出 `getImperativeTools: () => toolDefinitions`，並強化瀏覽器與單元測試環境向下相容性。

### 🔤 全站字體與字級階層系統重構（解決字體忽大忽小問題）

- **中英數字體優先順序校準 (`public/css/fonts.css`, `public/css/style-new.css`, `public/css/divination-suite.css`, `public/css/meihua.css`)**：
  - 調整 `--font-primary` 字體宣告順序，將 `'Gen Jyuu Gothic'`（源柔黑體）及系統黑體排在 `'JetBrains Mono'` 等寬字體之前，根除中文字句中夾雜之數字、百分比、英文字元視覺體積過大的混排問題。
  - 保留 `--font-mono` 給純代碼及等寬數值情境。
  - 為數值表格與徽章（`table`, `.table`, `.badge`, `.label`, `[class*="-badge"]`, `[class*="-pill"]`, `[class*="-tag"]`, `.tabular-nums`）引入 `font-variant-numeric: tabular-nums;`，確保數字整齊對齊且字高與中文和諧一致。
- **校準 5 階字級 Token 變數 (`public/css/style-new.css`)**：
  - 桌機基準字級收斂：`--type-hero-title: 24px`、`--type-panel-title: 19px`、`--type-display: 17.5px`、`--type-body: 16px`、`--type-reading: 16px`、`--type-label: 15px`、`--type-meta: 14px`、`--type-caption: 13.5px`、`--type-micro: 12.5px`，行高收斂至 `1.65` / `1.75`。
  - 手機版（`max-width: 767px`）字級收斂：`--type-hero-title: 21px`、`--type-panel-title: 18px`、`--type-display: 17px`、`--type-body: 16px`、`--type-reading: 16px`，行高 `1.65` / `1.72`。
- **清理破壞性暴力 `!important` 覆寫與屬性攔截器 (`public/css/style-new.css`, `public/css/divination-suite.css`)**：
  - 移除 `public/css/style-new.css` 中所有 `[style*="font-size:"]` 屬性攔截器，以及 `body :where(p, li, td, th, dd, dt, summary) { font-size: max(18px/19px) !important; }` 等無差別覆寫（根除 `<p>` 19px 與相鄰容器 13.5px 忽大忽小的不協調感）。
  - 移除 `public/css/divination-suite.css` 中 `body.suite-page [style*="font-size:"]` 與長達 130 個 class 之黑白名單 `:where(...)` 覆寫區塊。
  - 替換為乾淨、語意化元件規則（`.markdown-body, .conversation-answer, .suite-message-bubble { font-size: var(--type-reading, 16px); line-height: var(--leading-reading, 1.75); }`）與手機版導覽列觸控友善高度。
- **新增單元測試 (`test/typography.test.js`)**：
  - 驗證字體優先順序、5 階字級 Token 與暴力覆寫清理成果，100% 測試覆蓋通過。

### ✉️ 全站問答寄信系統深度修復與內嵌按鈕全模組補齊

- **解答之書輕量化 (`views/answerbook.html`)**：
  - 依使用者明確指令移除「解答之書」的結果寄信視窗與腳本模組，保持單純輕量之當下隨機啟示體驗。
- **寄信核心重大修復與多輪追問完整匯出 (`public/js/result-email.js`)**：
  - **修復 AI 解讀覆寫 Bug**：升級 `publish(service, report, summary, opts)` 參數相容性，當傳入物件參數時自動識別 `opts`，並智慧保留已存在之 AI 深度解讀（`supplement` / `initialSupplement`），絕不把剛產生的宗師解讀沖刷抹除。
  - **多輪對話歷史無縫組裝 (`buildSuiteEmailExportHistory`)**：新增 `buildExportHistory()` 函式，完整自動讀取全域對話流（`window.conversationHistory` / `window.meihuaConversationHistory`），首筆保留純命盤/卦象/姓名學結構，接續依序匯出使用者之提問與宗師的各輪深度解答，支援單元測試校驗。
  - **全域內嵌按鈕事件代理 (`window.openSuiteResultEmailDialog`)**：抽離視窗開啟邏輯為具名函式，並於 `document` 層級掛載 `.js-open-result-email` 點擊事件代理，全站任何內嵌按鈕皆能一鍵召喚寄信彈窗。
  - **自動狀態提示更新**：當偵測到補充解讀或多輪對話產生時，自動將懸浮按鈕文案更新為「✉️ 寄送完整結果與問答」。
- **全站 8 大問答頁面內嵌寄信入口補齊 (`views/*.html`, `public/js/*.js`)**：
  - **六爻神卦 (`views/liuyao.html`, `public/js/liuyao.js`)**：於 AI 解讀標題列新增「寄送至信箱」複製鈕，並於追問框底部新增「✉️ 將完整卦象、宗師解讀與以上問答寄到我的信箱 ➔」快捷列；新起卦時自動重置對話歷史。
  - **梅花易數 (`views/meihua.html`, `public/js/meihua.js`)**：於解卦表單操作區新增「✉️ 寄送解卦與問答至信箱」按鈕，並於各輪 AI 解卦氣泡標題列嵌入寄信鈕；起卦時重置對話歷史並與全域同步。
  - **命理套件 5 模組 (`views/bazi2.html`, `views/ziwei.html`, `views/fengshui.html`, `views/tarot.html`, `views/yinyuan.html`, `public/js/divination-suite.js`)**：於 AI 解讀標題列與追問表單底部統一嵌入寄信入口；並於「看出未來另一半」、「男生真實尺寸速測」、「生命靈數與靈魂牌」三大確定性直斷卡片底部附帶寄信按鈕。
  - **中文姓名分析 (`views/name-analysis.html`, `public/js/name-analysis.js`)**：於排盤結果底部附帶寄信入口；支援多輪連續追問對話歷史累加呈現（不覆蓋前題），表單操作列新增彈性寄信快捷鈕。

### 📱 全站手機版 RWD 與觸控體驗優化（遵循 Impeccable 與 Mobile-Native 規範，WCAG AA/AAA）

- **頂部 10 模組導覽列橫向滾動與自動置中 (`public/js/theme.js`, `public/js/divination-suite.js`, `public/css/style-new.css`, `public/css/divination-suite.css`)**：
  - 新增輕量自動置中腳本：進入頁面時將當前啟用的導覽模組標籤自動置中於橫向可捲動視區中央（`behavior: 'auto'`），防止觸發頁面垂直跳動。
  - 加入 `scroll-snap-type: x proximity`、`touch-action: manipulation` 與 `-webkit-overflow-scrolling: touch`，手機版右側添加漸層遮罩提示橫向滑動可能。
- **三大九宮格／十二宮盤手機防擠壓與防截斷**：
  - **奇門遁甲九宮格 (`public/css/style-new.css` / `public/css/style.css`)**：在 `< 576px` 手機寬度下將 `.pan-grid` 設為 `aspect-ratio: auto` 與彈性行高，宮位 `.gong` 最小高度 112px，消除固定比例導致的內容被截斷或窄螢幕溢出問題。
  - **紫微斗數十二宮盤 (`public/css/divination-suite.css`)**：在 `< 640px` 手機直向瀏覽下，將 `.ziwei-grid` 縮減間距至 3px、字體 11.5px、單宮最小高度 92px，字詞自動折行防爆版。
  - **易經風水九宮格 (`public/css/divination-suite.css`)**：物件膠囊 `.fs-cat-pill` / `.fs-item-pill` 放大為 40px 高度觸控舒適標靶，九宮格單元格內距與間距優化。
- **全站表單防 iOS 自動強制放大與操作按鈕規格升級**：
  - 在全站 `@media (max-width: 768px)` 下，強制各類輸入框（`input`、`select`、`textarea`）為 `font-size: 16px !important;`，徹底根除 iOS Safari 點擊聚焦時的畫面自動放大體驗問題。
  - 全站追問與操作列按鈕全面達標 44px 最小觸控標靶高度。
  - 打造高質感 `.suite-followup-actions-bar` 與 `.suite-btn-email-inline`，採用暖金琥珀漸層、微光暈懸浮陰影與高對比深金/墨金字體，深淺色模式皆超越 WCAG AA/AAA 標準。
  - 優化手機版懸浮寄信按鈕避讓底部追問輸入框，並自適應 safe-area-inset-bottom。

## [2026-10-20]

### 🎨 奇門遁甲「時空起盤 · 精度校準」Atelier 深色高對比選中態修復

- **精度校準切換按鈕選中樣式補齊 (`public/css/theme-atelier.css`)**：
  - 修復「傳統模式（兩小時一盤）」與「進階模式（13分鐘拆補）」在 Saffron-Atelier 主題下因 `body.qimen-page .btn-default` 之 `!important` 規則覆蓋，導致預選或點擊「進階模式（13分鐘法）」時未呈現預期深藍/金黃選中底色的問題。
  - 補齊 `.time-mode-selector .btn-group label.active`、`:has(input[type="radio"]:checked)`、`#traditionalModeBtn.active`、`#advancedModeBtn.active` 的專屬權重覆蓋。
  - 日間模式（Light Mode）選中呈現午夜深藍底（`#17324d`）＋番紅金黃字（`#ffb010`），副標小字自動轉為高可讀性米白（`#fcf6ea`）。
  - 暗黑模式（Dark Mode）選中呈現番紅金黃底（`#ffb010`）＋午夜墨藍字（`#0e1824`），副標小字保持極致對比。
  - 補齊未選中 Hover 互動態（暖金輕微光暈反饋），兼顧觸控與滑鼠懸浮反饋體驗。

### ⚡ 紫微斗數「男生真實尺寸速測」性別防呆與 UI 雙核置灰鎖定優化

- **前端性別智能置灰與鎖定 (`views/ziwei.html`, `public/js/divination-suite.js`, `public/css/divination-suite.css`, `public/css/theme-atelier.css`)**：
  - **模式專屬性別鎖定**：切換至「3秒測男生真實尺寸」快速通關模式（`/ziwei/male-size`）時，系統強制預選「👨 男」並將「👩 女」按鈕設為置灰虛線鎖定（`disabled`），同時掛載「限男盤」醒目膠囊小標籤與「⚡ 男生尺寸速測專用」欄位提示，杜絕女性命盤私密部位誤測疑慮。
  - **即時 Toast 防呆指引**：在男生真實尺寸模式下，若使用者嘗試點擊女性按鈕，前端自動攔截並彈出輕量 Toast 溫馨提醒（「*💡 男生真實尺寸速測僅適用於男性命盤！女生若要測算另一半或心儀對象，請直接輸入男方的出生時辰並選擇「男」👨*」），同時觸發男性選項溫暖脈衝動畫（`gender-pill-pulse`），給予清晰流暢的互動指引。
  - **三模式動態無縫復原**：切換回「完整紫微排盤」或「💍 看出你未來另一半」時，立即恢復女性選項為正常可點擊狀態，消除狀態殘留。
  - **SSR 首屏與直達路由深度支援**：伺服器渲染 `GET /ziwei/male-size` 時，性別欄位即預先套用 `disabled`、`限男盤` 標籤與提示，通過自動化測試覆蓋校驗。

### 全站 10 大產品埋入 Flow Analytics 統計追蹤碼

- **全站追蹤碼部署 (`views/*.html`)**：
  - 在全站 10 大頁面（奇門遁甲、梅花易數、紫微斗數、六爻神卦、生辰八字、易經風水、韋特塔羅、月老姻緣、解答之書、姓名分析）的 `<head>` 區塊統一埋入 Flow 流量追蹤腳本 (`<script defer src="https://flow.aiurl.tw/script.js?siteId=33f0292a-7f97-47fb-8763-514b8263065e"></script>`)。
  - 使用 `defer` 非同步延遲載入，確保不阻塞頁面 DOM 解析與首屏渲染。

### 全站 10 大產品全面換裝「Saffron-Atelier」配色主題（2MD 工坊美學）

- **全模組美學換裝 (`public/css/theme-atelier.css`, `views/*.html`)**：
  - 將 2MD（Pantone 14-1064 Saffron-Atelier）五色體系全面推廣至全站 10 大產品（奇門遁甲、梅花易數、紫微斗數、六爻神卦、生辰八字、易經風水、韋特塔羅、月老姻緣、解答之書、姓名分析）。
  - 核心基調：番紅金黃（`#ffb010`）、午夜深藍（`#17324d`）、赤陶土（`#a9471d`）、宣紙米白（`#fff9e8` / `#fffcf2`）與松煙墨黑（`#2b251a`）。
  - 全站頂部導航列全面統一為午夜深藍底色，搭配金黃 Hover 懸浮光暈、旋轉太極 Logo、Saffron 圓角 Active Pill，以及右側一致掛載之 BYOK 自備金鑰按鈕與暗黑模式切換鈕。
  - 各模組表單、卡片、按鈕、用神膠囊（問事焦點、起卦選項、性別膠囊、模式切換）、紫微十二宮盤格、八字四柱排盤表、風水羅盤盤面等均無縫融入 Saffron-Atelier 高度對比與溫潤宣紙工藝。
  - 全模組完整適配 Dark Mode 暗黑模式（`#0e1824` 午夜畫布、`#142336` 暗藍卡片與金色微光）。
  - 嚴格通過 Impeccable 工藝檢查（0 警告）與全量自動化測試（296/296 測試通過）。
  - 通過 Codex Code Review 與 OpenCode Code Review 雙軌審查後發布。

### 全站視覺識別統一：全量收斂為正統陰陽太極 Logo (Taiji)

- **左上角品牌圖示 (Navbar Brand Icon)**：將原本之紅色燈籠 Emoji (`🏮`) 升級為精緻向量太極徽標 (`public/favicon.svg`)，搭配高雅微光外圈，支援 Hover 180° 滑順減速旋轉動態，展現動態平衡與正統東方玄學意境。
- **網站圖示 (Favicon & PWA App Icons)**：校正 `public/favicon.svg` 之幾何座標與圓弧同心精度，讓現代瀏覽器分頁標籤與 iOS/Android PWA 主畫面圖示 (`apple-touch-icon.png`、`android-chrome-*.png`) 保持 100% 一致。
- **社群分享預覽圖 (Open Graph & Twitter Card)**：全站 10 大頁面（奇門遁甲、六爻神卦、梅花易數、紫微斗數、生辰八字、易經風水、韋特塔羅、月老姻緣、解答之書、姓名分析）全面統整掛載 `https://qi.david888.com/og-image.png`，在 LINE、Facebook、Discord、X/Twitter 分享皆呈現清晰大器的太極品牌名片。

### 全站 10 大頁面 Hero 標題極簡瘦身、首屏空間大幅釋放

- **徹底清除冗長廢話文案**：針對全站 10 大頁面（奇門遁甲、六爻神卦、梅花易數、生辰八字、易經風水、韋特塔羅、月老姻緣、解答之書、中文姓名分析、紫微斗數），移除原本佔用 4 行的形容詞標籤與自我感動式副標長文。
- **單行水平緊湊排版 (`.suite-hero-compact`)**：將各頁 H1 標題與核心高對比小標籤整合成單行居中，容器高度縮減 150px+，使用者一進入頁面即可直接進行設問輸入、時間排盤或起卦操作，大幅提升資訊密度與操作流暢度。

### 全站字型升級：JetBrains Mono + Gen Jyuu Gothic（源柔黑體）

- **本地端託管高品質 WOFF2 字型**：在 `public/fonts/` 下載託管源柔黑體 400（Regular）、500（Medium）、700（Bold）WOFF2 檔案，附帶 SIL OFL 授權文件，伺服器設定長期快取 (`Cache-Control: public, max-age=31536000, immutable`)。
- **全域排版字型規範**：建立 `public/css/fonts.css`，以 JetBrains Mono 作為英數與等寬字型基礎，以 Gen Jyuu Gothic（源柔黑體）作為繁體中文主力字型，提供 `.jetbrains-mono` 與 `.gen-jyuu-gothic` 專屬樣式類別。

### 端到端自備金鑰中心 (BYOK Hub) 正式上線

- **純供應商架構（無過時模型硬編碼）**：全站導航列新增 `⚙️ BYOK` 入口，喚起自備金鑰中心 Modal。供應商清單涵蓋 Cloudflare (預設)、Google Gemini、Groq、OpenAI、xAI、Anthropic、阿里通義千問 (Qwen)、Custom / 自訂相容端點。
- **動態取得可用模型清單 (Get Model List)**：新增 `/api/byok/models` 端點，支援使用者填入自身 API Key 後一鍵向供應商拉取當前帳號可用模型清單填入下拉選單，並支援自訂手動指定模型。
- **無痕轉發與隱私保護 (Zero-Persistence Proxy)**：API Key 存放於使用者瀏覽器（支援 Session 暫存或本機記住），透過 HTTPS 安全傳輸，後端伺服器記憶體單次轉發即焚，絕不持久化儲存於資料庫、日誌或 Discord Webhook。
- **多層級安全防線 (Security Hardening)**：
  - 嚴格 SSRF 深度防禦：Base URL 完整過濾 IPv4/IPv6 環回 (Loopback)、私有內部網段 (RFC 1918 / RFC 4193)、雲端元數據位址 (169.254.169.254 / Google metadata)，並停用 HTTP Redirect 避免路徑逃逸。
  - 獨立 API Rate Limiter：為 `/api/byok/models` 與 `/api/byok/test` 提供滑動視窗限流防護，防止代理連線池濫用。
  - 前端同源與路徑白名單攔截：僅在同源占卜解盤端點注入憑證，杜絕跨域洩漏。
- **全模組無縫支援**：前端透過全域 fetch 與 jQuery 攔截自動攜帶 BYOK 標頭，後端 `app.js` 與 `lib/llm-analysis.js` 動態實例化，全站所有占卜解盤模組（奇門、梅花、六爻、紫微、八字、風水、塔羅、姻緣、解答之書、姓名分析）即刻生效。

### 奇門遁甲 PWA 新版提示與安全套用流程

- 在奇門遁甲主頁加入新版提示橫幅，支援「立即更新」與「稍後」操作，並適配手機、深色模式、鍵盤焦點與減少動態效果偏好。
- 新版啟用後先提示使用者重新載入，保留目前排盤與尚未送出的表單內容，避免更新動作直接清除頁面狀態。
- 新增不快取頁面與 API 的 Service Worker；以 Vercel 部署 SHA 識別版本，對 Worker 回應停用 HTTP 快取，並在頁面重新顯示時檢查更新。
- 新增 PWA 更新服務與奇門遁甲主頁提示的整合測試。

### 發布前相依套件安全更新

- 更新 Axios、Express、body-parser、proxy-addr、qs 與 brace-expansion 的 lockfile 版本，修補正式依賴中的已知漏洞。
- `npm audit --omit=dev` 結果為 0 vulnerabilities。`braces@3.0.3` 仍由開發用 nodemon 依賴帶入；上游目前未提供修補版本，該套件不屬於正式依賴。

## [2026-10-06]

### 奇門遁甲與梅花易數 AI 解盤諮詢動線重構：置頂專題用神膠囊、大幅降低非專業用戶認知摩擦力

- **奇門遁甲核心 AI 輔助中心置頂與專題用神膠囊 (`views/index.html`, `public/js/app.js`, `public/css/style-new.css`)**：
  - **核心 AI 諮詢置頂**：直面一般用戶缺乏玄學解盤專業之痛點，將「AI 宗師直斷 · 專題用神問答」與「全盤深度解讀」提至 Hero 橫幅正下方（第一階段核心入口），終結原本必須向下滾動數千像素九宮盤面才能找到諮詢服務的巨大摩擦力。
  - **8 大高頻生活焦點膠囊 (`.qimen-purpose-pills`)**：提供「🌐 綜合運勢」、「💼 工作事業」、「💰 求財投資」、「❤️ 感情婚姻」、「📚 考試學業」、「🏥 疾病健康」、「🚗 出行吉方」、「⚖️ 官司合約」單擊即選膠囊，點擊自動同步下拉選單、切換用神標籤、預填專業提問範本並觸發平滑提示。
  - **多維架構分層**：將專業排盤參數與九宮全息圖保留於下方作為權威驗證依據，兼顧新手即問即答與進階玄學愛好者的排盤需求。
- **梅花易數宗師解卦動線優化 (`views/meihua.html`)**：
  - 將「肆 宗師解卦 · 照見當下」移至「周易卦爻辭詳解」字典表格上方，使起卦後能即時無縫衔接 AI 諮詢與客觀吉凶建言，周易六爻原典下移作為深度研究典藏。
- **Impeccable 工藝與視覺清理**：
  - 淨化 `public/css/style-new.css` 中的 `side-tab` 反模式（`.llm-analysis-content` 與 `.markdown-body blockquote`），採用低飽和微邊框與微柔背景。
  - `views/index.html`、`views/meihua.html` 與 `public/css/style-new.css` 經 Impeccable 機械檢查驗證達成 0 違規（`[]`）。
- **完整性與測試保證**：
  - 完整保留 WebMCP 工具宣告（`qimen_question`, `qimen_custom_paipan`, `meihua_question`）與 Cloudflare Turnstile 防護。
  - 全站 279 項單元與端到端測試 100% 通過。

## [2026-10-05]

### 全站 Impeccable 視覺巡檢與重構：奇門遁甲、梅花易數心流修正、淘汰 Bootstrap 3 舊式泥淖與全面無障礙升級

- **梅花易數四階段儀式感心流與體驗重構 (`meihua.html`, `meihua.js`, `meihua.css`)**：
  - **修正心流顛倒**：重組為「壹 設問立心 ➔ 貳 虔心起卦 ➔ 參 五卦全息 ➔ 肆 宗師解卦」四階段理性動線，徹底消除起盤前盲目發問的認知反模式。
  - **多模式頁籤整合**：將「時間起卦」、「數字起卦」、「漢字報字起卦」收斂至流暢切換的模式頁籤中，終結原本三張卡片縱向長條堆疊。
  - **新增快捷操作列**：排盤結果下方提供一鍵「複製卦象」、「寄送結果至信箱」、「重新起卦」操作按鈕。
  - **淘汰全部 9 處原生 `alert()`**：引入專屬 `.meihua-toast-container` 浮動通知，全面改為非阻塞式 Toast 提示。
  - **淘汰殘存 Glyphicon**：全數更換為 Lucide SVG 圖標。
- **奇門遁甲心流理順與現代化重構 (`index.html`, `app.js`, `style-new.css`)**：
  - **重組核心心流**：將原先置於頁面最頂端的解卦問答移至九宮盤面下方，形成「時空起盤 · 精度校準 ➔ 九宮全息 · 盤面總攬 ➔ 宗師解盤 · 照見當下 ➔ 專題用神 · 深度問答」之自然探索流程。
  - **淘汰全部 4 處原生 `alert()`**：全面改用浮動 Toast 通知。
  - **清洗 19 處殘存 Glyphicon**：徹底移除 `glyphicon-*` 舊樣式，全站無縫接軌 Lucide 圖標庫。
  - **無障礙層級與對比度修復 (WCAG AA)**：修復標題層級跳級（skipped-heading），加深綠色與輔助文字對比度達標 4.5:1。
- **全站共用規範與 Impeccable 零違規驗證**：
  - 於 `public/css/divination-suite.css` 封裝全站通用 `.suite-toast` 浮動通知元件。
  - 清理所有 `border-left: 3px` 等 AI 模板化 side-tab 反模式。
  - 經 Impeccable 機械檢查驗證，`views/index.html` 與 `views/meihua.html` 達成 0 警告、0 違規（`[]`）。
  - 全站 279 項單元與整合測試 100% 通過。

### 六爻神卦 Impeccable 視覺工藝升級、深色模式無障礙與單爻撤銷機制

- **三步流暢儀式感體驗重構**：
  - 將原先拆散的多張卡片融合成單一連貫儀式感卡片（Step 1 設問立心 ➔ Step 2 虔心起卦 ➔ Step 3 宗師照見），徹底解決介面零碎感，降低視覺決策負荷。
  - 將 8 大繁雜問事類別重組為「事業財富」、「姻緣人際」、「身心家運」3 大情境群組，並以現代易經乾坤膠囊（`.liuyao-gender-pills`）取代原生 radio 選鈕。
- **深色模式對比度修復 (WCAG AAA)**：
  - 深色模式陰爻（`.yao-bar-yin`）由暗藍紫（對比度 2.6:1）升級為高對比冰藍紫（`#a5b4fc`，對比度 > 7.5:1）；陽爻（`.yao-bar-yang`）增強為琥珀亮金（`#fbbf24`）。
  - Hero 標題移除文本裁剪漸層反模式，改採實色大字，確保深淺色模式皆權威醒目。
- **全面移除 8 處阻塞式 `alert()` 並引入無障礙浮動 Toast 系統**：
  - 建立專用 `.liuyao-toast-container`，提供具有微光暈、狀態圖標與平滑淡入淡出動畫的非阻塞 Toast 提示，取代舊版阻斷操作之原生 `alert()`。
  - 移除殘存 Bootstrap Glyphicon 旋轉圖標，全面統一為 Lucide `loader-2` 動態圖標。
- **單爻撤銷機制 (Undo) 與鍵盤快捷鍵**：
  - 新增「撤銷上爻」按鈕（`#btnUndoToss`），手滑搖錯隨時可退回上一爻重新擲錢，無須全部重搖。
  - 支援鍵盤快捷鍵：`Space` 空白鍵擲錢起爻、`U` 鍵撤銷上一爻、`Enter` 鍵快速送出手動爻值。
- **平滑嵌入式 Turnstile 與消除視口劇烈跳動 (Viewport Whiplash)**：
  - 將 Cloudflare Turnstile 自然內嵌於 Step 2 起卦按鈕上方，消除驗證未完成時強制向下又向上滾動視窗的劇烈跳動問題。
- **移動端排盤表格防擠壓與欄位懸浮提示**：
  - 為本卦與之卦 8 欄複雜表格加入 `.gua-table-responsive` 滑動容器，杜絕手機版文字擠壓。
  - 於「爻、六神、伏神、爻象、六親、干支、旺衰、世應」表頭加入精確名詞解說懸浮提示（Tooltips）。
- **Detector Slop 零容忍清洗**：
  - 移除 Markdown 標題 4px 粗邊左側線條，改以雅緻底線與字重排版。
  - 銅錢拋擲減速曲線修正為自然物理減速（`cubic-bezier(0.16, 1, 0.3, 1)`），Impeccable detector 檢查 0 警告、0 違規。

## [2026-10-01]

### 全新上線「六爻神卦 · 納甲筮法」正統術數模組

- **正統京房納甲全息算法 (`lib/liuyao.js`)**：
  - 完整實作京房八宮六十四卦納甲體系（乾兌離震巽坎艮坤八宮，本宮、一世至五世、遊魂、歸魂宮位定位）。
  - 六十四卦世爻、應爻地支納甲排布、卦身判定與五行生剋所定六親（父母、兄弟、子孫、妻財、官鬼）。
  - 日天干起六神（青龍、朱雀、勾陳、螣蛇、白虎、玄武）初爻至上爻排布。
  - 本卦與變卦雙柱排盤，老陰（6）、老陽（9）動爻生動變生剋，少陽（7）、少陰（8）靜爻不動。
  - 伏神自動查驗（本宮首卦查索，飛神壓伏神、伏神生飛神分析）與日干支六十甲子旬空（戌亥、申酉、午未、辰巳、寅卯、子丑）防護標籤。
  - 嚴格落實朱熹《易學啟蒙》七條占斷規則（0爻動至6爻動權重定奪主爻）。
- **4 大正統起卦法**：
  - **三枚銅錢搖卦 (`coins`)**：連續 6 次搖卦互動動畫、Web Audio 銅錢清鳴音效，或一鍵「神速起卦」。
  - **大衍之數五十蓍草 (`dayan`)**：大衍筮法三變而成一爻，十八變而成卦，精準重現《周易·繫辭上》經典筮法。
  - **年月日時起卦 (`datetime`)**：傳統邵雍梅花/納甲先天數時間起卦法。
  - **手動指定爻象 (`manual`)**：自選初爻至上爻六爻老少陰陽數值（6, 7, 8, 9）。
- **專題用神自動鎖定**：
  - 自動依問題類別鎖定專屬用神：求財投資（妻財）、事業升遷（官鬼）、考試學業/合約（父母）、戀愛婚姻（妻財/官鬼/世應）、身體健康/消災（子孫/官鬼）、求子晚輩（子孫）、出行尋物/人際（世應）、綜合運勢。
- **全介面端到端一致性（5 層架構完整對齊）**：
  - **Web UI (`views/liuyao.html`, `public/js/liuyao.js`, `public/css/liuyao.css`)**：全站一致 Punchy & Prominent 設計風格、環境光暈（Ambient Glow）、三銅錢搖卦互動塔、雙欄卦盤渲染、AI 宗師解讀與追問對話、寄送結果 Email 彈窗。全站 9 大頁面導覽列同步更新。
  - **API 端點 (`app.js`, `lib/llm-analysis.js`)**：提供快速純排盤端點 `POST /api/liuyao`、搖錢端點 `POST /api/liuyao/toss-coin`、蓍草端點 `POST /api/liuyao/cast-dayan`、以及宗師深度解讀 `POST /api/liuyao-question`，並納入通用模組 `/api/:module/llm-analysis`。
  - **CLI & Agent Skill (`skills/liuyao-consultant/`)**：獨立 CLI 工具 `ask_liuyao.js` 支援命令行參數與 stdin JSON 輸入；提供完整的 `SKILL.md` 諮詢顧問行為規範。
  - **WebMCP 規範 (`public/js/webmcp.js`)**：註冊 `liuyao_cast_divination` 工具，支援完整的 JSON Schema 參數校驗、Chrome 宣告式表單自動繫結。
  - **文件與測試**：`README.md`、`CHANGELOG.md` 同步更新，全套 277 個單元與整合測試 100% 通過。
- **宗師解卦 Markdown to HTML 排版與表格渲染優化**：
  - 六爻頁面完整導入 `public/js/markdown-renderer.js` 與 `.markdown-body`，支援水平分隔線（`<hr/>`）、區塊引言（`blockquote`）與深色模式適配。
  - 增強 Markdown 渲染引擎：強化 GFM 表格解析支援（容忍單列連續表格、冒號對齊）、自動辨識「第X部分」章節標題。
  - 提示詞優化：明確要求 LLM 輸出二級標題 `##` 與規範 GFM 表格語法，徹底解決文字黏合與裸露 Markdown 語法問題。
- **六爻神卦 Impeccable 視覺升級、Turnstile 人機防護與快捷操作列 (Copy / Email / Restart)**：
  - **人機驗證全面覆蓋與顯式渲染修復**：修復六爻獨立頁面動態載入 Cloudflare Turnstile API 腳本與顯式 `window.turnstile.render()` 生命週期管理，解決先前因略過顯式渲染導致 Turnstile 驗證框在瀏覽器呈現空白未出現的問題；主起卦表單 (`#suite-turnstile`) 與追問表單 (`#suite-followup-turnstile`) 均完整綁定 Token 取得、驗證提示與自動重置，更新至全站 9 大模組 100% 驗證防護契約。
  - **全套快捷操作列**：新增「複製卦象與解盤」（一鍵拷貝卦象排盤、用神、動變及宗師解讀）、「寄送結果至信箱」（無縫喚醒共用 Email 彈窗與浮鈕）、「重新起卦」及各對話氣泡獨立複製按鈕，均具備 Lucide 打勾動態回饋。
  - **人類友善郵件報告引擎擴充**：`lib/email-formatter.js` 與 `public/js/email-formatter.js` 完整擴充 `formatLiuyaoReport`，支援主旨格式化與人類易讀排版，杜絕 raw JSON。
  - **視覺系統與排版嚴格對齊 (Impeccable & Punchy & Prominent)**：全盤導入 Lucide 圖標系統，消除不一致 emoji 與雜亂行內樣式；重構擬真 3D 浮雕金屬古錢幣與階梯構建塔；統一字體層次（Hero / Section / Form / Meta），徹底杜絕字體忽大忽小體驗問題。

## [2026-09-29]

### 命理郵件格式人類友善化與寄送彈窗成功狀態優化

- **杜絕 raw JSON 代碼塊與 `/api/...` 工程路徑**：新增專用命理郵件格式化引擎 (`lib/email-formatter.js` 與 `public/js/email-formatter.js`)，將中文姓名分析（取名候選/姓名評估）、韋特塔羅（牌陣/生命靈數）、紫微斗數、梅花易數、八字命理、易經風水、月老姻緣與解答之書全方位轉換為排版優雅、文化素養深厚、結構清晰的繁體中文 Markdown 報告。
- **修復全站 8 大模組共用寄送彈窗 (`public/js/result-email.js`) 按鈕狀態與自動關閉**：成功送出後，提示文案精準化（「✅ 分析結果已成功寄送至你的信箱！」）、按鈕切換為「已成功寄送 ✓」並鎖定防止重複發送，並於 1.8 秒後自動關閉彈窗，徹底解決寄出後依然顯示「確認寄送 ➔」之體驗困擾。
- **雙核防護機制**：`lib/email.js` 伺服端與前端雙向攔截過濾 raw JSON 與 API 路由摘要，自動轉化為高質感主旨（如「【333】江姓 · 取名候選推薦報告」）與人類友善摘要，確保跨郵件客戶端（Gmail, Apple Mail, Outlook）呈現最高水準的大師解盤郵件。

## [2026-09-25]

### 姓名命名語料補強

- 以 CCNC 365 萬筆中文姓名語料補充名字用字性別標記統計與相鄰名字字組統計，接入姓名候選排序；此訊號與編輯整理的命名風格、使用者條件共同排序，性別只作可覆寫的常見命名風格參考，不作個人性別分類或候選硬性過濾。
- 新增 Node.js 串流建置工具及可公開查閱的聚合資料檔，只保留用字／字組計數，不封裝完整姓名資料；長名字支援維持 1–4 個名字字，語料排序使用各字計數及首對字組。
- 加入 CCNC GPL-3.0 授權全文、來源雜湊、統計範圍與限制說明，並更新姓名 API、WebMCP、Skill、README 和 `llms.txt`。
- 回歸測試涵蓋性別風格排序、聚合資料不含完整姓名、三字名字候選、公開語料統計端點與電子郵件功能。

### 全站分析結果一鍵寄送

- 奇門以外的姓名分析、梅花、紫微、八字、塔羅／生命靈數、風水、月老與解答之書結果頁新增共用「寄送本次結果」入口；含紫微純排盤、姓名確定性驗名／取名與免 AI 生命靈數結果。
- 寄送內容取自本次 API 完整結果，保留計算資料及文字解讀；不包含 Discord webhook 狀態。使用共用 Resend 郵件服務、記憶收件信箱，並沿用 `send_email` Cloudflare Turnstile 驗證。
- 保留奇門原有完整排盤與對話寄送流程。新增 `public/js/result-email.js` 共用前端寄送控制及 `views/partials/result-email.html` 模態視窗。
- 全站結果寄送缺漏盤點與回歸檢查納入 README 與測試。

### 姓名與紫微頁面修正

- 紫微斗數三種模式卡改用可收縮欄寬並允許說明換行，避免文字較大時右側卡片凸出。
- 姓名頁移除和全站固定導覽列重複的上方間距，補上 AdSense 載入器與手機廣告區塊。
- 取名結果改用繁體中文說明命名風格排序，避免把資料檔內部英文方法註記直接顯示給使用者。
- 加入姓名頁廣告、留白、方法文字與紫微模式卡寬度的回歸檢查。

### 姓名生成依性別風格排序

- 修正取名生成器完全不使用性別／命名風格的問題。`nameStyle` 支援 auto、偏女性化、偏男性化與中性；auto 以已提供的排盤性別作常見風格排序，無性別資料時採中性，使用者可隨時覆寫。
- 候選逐筆回報風格相符與衝突用字，並在結果中說明這是可調整的文化命名風格傾向，不是性別判斷。資料與限制記錄於 `name-style-profiles.json`、方法檔與來源清單。
- 同步取名頁、姓名 API 文件、WebMCP schema、Node.js CLI/Skill、README 與 `llms.txt`。

### 全站術數結果字級放大

- 全部 `.suite-page` 結果區掃描並覆蓋低於 15px 的輔助文字樣式，包含姓名逐字／五格／八字卡、生命靈數九宮格、塔羅牌庫、紫微、八字、風水與解答之書。
- 手機正文提升至 19px（約 14pt），表單／操作文字至少 16px，標籤與註記至少 15px；桌面也統一正文 token 與 15px 輔助文字底線。共用頁首的手機導覽字級同步放大。

### 生命靈數內容深化與姓名頁導覽對齊

- 生命靈數頁 `/tarot/numerology` 保留獨立直達與免 AI 純計算，新增生日數、生日數字九宮格、1–9 特質敘述、缺數反思題與 12 組數字連線解讀；補充實際練習與反思問題，並明確說明這是文化反思工具，不作診斷或命運判斷。
- API、CLI、WebMCP 與文件同步提供相同計算資料；生命靈數輸入與完整結果照常送至 Discord webhook，使用 AI 補充解讀時完整計算資料會傳給 LLM。
- 全面補齊 webhook 附件：奇門／梅花問題與 AI 解讀附完整問題、脈絡、盤面及未截斷回答；姓名驗證與取名也開始記錄完整輸入、結果及補充解讀。所有 Discord webhook 請求加入 `wait=true` 確認訊息已建立，Turnstile 權杖排除於紀錄外。
- 姓名分析頁導覽列採用塔羅頁共用結構，並新增靜態回歸檢查防止導覽順序分歧。

### 姓名分析結果與跨頁排版修正

- 姓名分析頁改用全站導覽列結構，生辰性別資料在主表單可見並可選填；結果按字義、筆畫、五格三才及本地八字摘要分區呈現，明確標示缺漏資料與字典釋義限制。
- 姓名 AI 補充解讀加入可見的 Turnstile 載入與驗證狀態；未設定驗證時停用 LLM 補充解讀，純姓名／八字計算仍可使用。文件同步說明傳送至 LLM 的衍生八字欄位。
- 修正塔羅三種模式卡片在寬度受限時把右側卡片擠出父容器的問題；紫微排盤與免 AI 排盤按鈕改為等高、響應式排列。

### LLM 導覽索引

- 新增根目錄 `llms.txt`，依 llmstxt.org 提案格式列出目前所有功能模組、網頁入口、API、WebMCP、MCP Bridge、CLI Skills 與資料來源，並由 `/llms.txt` 提供純文字存取。
- 補充紫微顧問 Skill 的確定性純排盤 API 與 `skipRecord` 行為說明。

### 🃏 韋特塔羅牌 78 張原版牌庫高清視覺升級 & 🔢 塔羅生命靈數（西洋靈數 · 靈魂本命牌）模組上線

- **78 張萊德·偉特塔羅牌原創插畫全數抓取與本地化部署 (`public/images/tarot/cards/`, `data/tarot_cards.json`)**：
  - 成功自來源站抓取並無損儲存完整 78 張偉特塔羅牌高清插畫（625x1082 解析度，共 13.7MB），包含 22 張大阿爾克那（`major_00.jpg` ~ `major_21.jpg`）與 56 張小阿爾克那（權杖 `wands_01~14`、聖杯 `cups_01~14`、寶劍 `swords_01~14`、錢幣 `coins_01~14`）。
  - 建立結構化牌庫資料庫 `data/tarot_cards.json`，涵蓋中文繁體名稱、英文名、所屬牌組、大牌標記、占星對應（星座/行星/四大元素）、正逆位核心主題詞彙（`theme`）與詳細釋義（`upright` / `reversed`）。
  - 修復繁體牌名標準化：將宮廷牌 `侍從` 與 `騎士` 統一規範，徹底解決牌義對齊問題。
- **塔羅占卜介面極致視覺升級與互動體驗 (`views/tarot.html`, `public/js/divination-suite.js`, `public/css/divination-suite.css`)**：
  - **牌卡真實立體投影與正逆位翻轉**：所有抽牌結果卡片完整展示真實牌卡高清插畫。逆位（`Reversed`）牌卡自動套用 `transform: rotate(180deg)` 真實翻轉動畫，搭配琥珀與紫羅蘭漸層微光暈。
  - **卡牌資訊雙語化與關鍵字提煉**：牌卡上方清晰標示中英文牌名、位置名稱、正/逆位高對比彩色膠囊徽章，並提煉 3~4 個核心關鍵詞。
  - **全螢幕卡牌 Lightbox 燈箱預覽**：點擊任何抽出的卡牌或圖鑑卡片，即彈出高畫質原畫燈箱（Lightbox），展示占星符號、元素歸屬、正位/逆位詳解與象徵意涵。
- **塔羅生命靈數（西洋靈數 · 靈魂本命牌）全新模組 (`lib/tarot.js`, `app.js`, `lib/llm-analysis.js`)**：
  - **正統西洋靈數歸約演算法**：以使用者的西元出生年月日（YYYY-MM-DD）進行數字逐位相加連續歸約（如 1981-08-11 ➔ 1+9+8+1+0+8+1+1=29 ➔ 2+9=11 ➔ 1+1=2），精準對應大阿爾克那 1~9 號靈魂象徵牌（1 魔術師、2 女祭司、3 皇后、4 皇帝、5 教皇、6 戀人、7 戰車、8 力量、9 隱士）。
  - **確定性純算 API 端點**：新增 `POST /api/tarot/numerology` 與 `GET /api/tarot/numerology?birthDate=YYYY-MM-DD`，秒級回傳計算步驟、靈魂象徵牌卡資料、天賦核心特質、課題與盲點。
  - **AI 靈魂天賦特質解讀**：整合 `formatTarotPrompt` 針對生命靈數模式產出專屬諮詢 Prompt，由 LLM 從「靈魂本質與天賦超能力」、「感情與人際相處模式」、「人生盲點與突破建議」深度剖析。
- **78 張全牌庫圖鑑模式 (`/tarot/gallery`)**：
  - 新增全牌庫檢視介面，支援依大阿爾克那、權杖、聖杯、寶劍、錢幣分類篩選，每張卡牌均可即時點擊檢視高畫質原畫與正逆位牌義。
- **全介面 5 層標準端到端對齊 (Full-Stack 5-Layer Parameter Alignment)**：
  1. **Web UI**：`views/tarot.html` 增設「🔮 經典牌陣占卜」、「🔢 測出你的生命靈數」、「🗂️ 78張全牌庫圖鑑」3 模式切換卡片與直達路由 `/tarot`, `/tarot/numerology`, `/tarot/gallery`。
  2. **API Endpoint**：`app.js` 新增 `/api/tarot/numerology` 與 `/api/tarot/cards`。
  3. **CLI & Skill**：新增獨立腳本 `skills/tarot-consultant/scripts/tarot_numerology.js`，升級 `tarot_cli.js` 支援 `--numerology` 與 `--birth-date`，同步修訂 `skills/tarot-consultant/SKILL.md`。
  4. **WebMCP**：`public/js/webmcp.js` 註冊 `tarot_numerology` 工具至 Chrome WebMCP 標準。
  5. **文檔與測試**：更新 `README.md`、`CHANGELOG.md`，自動化測試 237 項 100% 通過。
- **Codex Code Review 全面審查與強固修正**：
  - **日曆真實性嚴格校驗 (`lib/tarot.js`)**：新增西曆真實年月日有效性檢驗（支援閏年二月、大小月天數校驗，嚴格阻擋 `1981-99-99` 或 `2023-02-29` 等無效日期）。
  - **生命靈數 AI 解讀與追問流程修復 (`public/js/divination-suite.js`)**：移除未定義之函式，改為呼叫標準 `/api/tarot/llm-analysis`，無縫串接 Turnstile 安全校驗與對話紀錄流。
  - **端點明確性強化 (`app.js`)**：明確註冊 `/api/tarot/llm-analysis` 端點別名，杜絕動態參數路由之辨識歧義。
  - **WebMCP 工具預設行為強固 (`public/js/webmcp.js`)**：升級 `createSuiteTool` 支援 `defaultPayload`，確保 `ziwei_chart_only` 在未傳入可選參數時一律嚴格執行 `skipRecord: true`。
  - **姓名分析問答防護 (`app.js`, `views/name-analysis.html`, `public/js/name-analysis.js`)**：為 `/api/name-analysis-question` 補充 Cloudflare Turnstile 人機防刷機制。
  - **審查通過**：獲 Codex review 複審通過（`I found no definite code defects in the changes reviewed`）。

### 中文姓名命名與驗證模組

- 新增支援 2–8 字姓名驗證、明確或索引建議姓氏切分、複姓與 1–4 字名字候選。
- 新增分開呈現的康熙/現代筆畫、字義、讀音、字形、可得五行、五格與 81 數理；長名字五格標示為延伸算法，缺漏欄位保留為未知。
- 加入可選的本地八字喜用五行對照，不向 LLM 傳送出生日期；未啟用來源不足的生肖部首與性別化用字評分。
- 新增 `/name-analysis`、姓名驗證/命名/補充問答 API、獨立 Node.js CLI、顧問 Skill 與 WebMCP 工具。
- 增加來源與授權清單。生肖部首喜忌未啟用；姓名問答不要求出生資料。另增紫微免 AI 排盤入口並修正紫微解讀頁載入 Markdown renderer。
- Code review 修正取名指定字位置、現代筆畫字池、WebMCP 問答必填條件與八字性別提示；補充 LLM 資料傳送範圍說明，並讓紫微純排盤略過 Discord 紀錄。

## [2026-09-22]

### 🛡️ Cloudflare Turnstile 機器人防護升級：全站 8 大模組網頁「詢問」與「解盤」Token 全面防刷防護，外部 API 維持純淨開放

- **全站 8 大服務前端「詢問」與「解盤」LLM Token 防刷防護 (`views/*.html`, `public/js/app.js`, `public/js/meihua.js`, `public/js/divination-suite.js`, `public/js/answerbook.js`, `app.js`)**：
  - **奇門遁甲問答與解盤防護**：於首頁 `#qimenQuestionForm` 獨立掛載 `#question-turnstile` 安全元件，前端點擊「💬 詢問」或「開始解盤」時主動校驗 Turnstile 狀態，將憑證注入 `/api/llm-analysis`。成功或失敗後自動調用 `turnstile.reset()`，支援流暢續問。
  - **梅花易數解卦防護**：於 `#meihuaQuestionForm` 掛載 `#meihua-turnstile`，前端點擊「🌸 梅花解卦」時強制校驗，發送至 `/api/meihua/llm-analysis`。
  - **術數套件全面防護 (紫微、八字、塔羅、風水、月老)**：於 `ziwei.html`、`bazi2.html`、`tarot.html`、`fengshui.html`、`yinyuan.html` 之主表單 (`#suiteForm`) 與追問表單 (`#suiteFollowUpForm`) 均掛載 Turnstile 安全驗證元件。前端 `public/js/divination-suite.js` 於排盤解讀與後續追問時強制校驗憑證，並自動重置元件。紫微快速測算模式（未來另一半、男生真實尺寸）因屬確定性演算法不耗費 LLM Token，智慧隱藏驗證元件以保持秒開極速體驗。
  - **解答之書解讀防護**：於 `answerbook.html` 嵌入 `#answerbook-turnstile`，`public/js/answerbook.js` 於「💬 輸入問題並解讀」模式下強制人機驗證，防護文字解讀 LLM Token。
  - **後端端點中介層保護**：針對 `/api/llm-analysis`、`/api/meihua/llm-analysis` 以及所有術數套件解讀端點 `/api/:module/llm-analysis` 施加 `turnstileMiddleware` 嚴格校驗，有效防範惡意爬蟲無節制調用消耗使用者的珍貴 LLM Token 額度。
- **外部 API 100% 開放無阻保證 (`app.js`, `test/turnstile.test.js`)**：
  - 所有供 Telegram Bot、OpenClaw、CLI 腳本（`ask_qimen.js` 等）與第三方調用的專屬 API 端點（`POST /api/qimen-question`、`POST /api/meihua-question`、`POST /api/ziwei-question`、`POST /api/tarot-question`、`POST /api/fengshui-question`、`POST /api/bazi2-question`、`POST /api/yinyuan-question`、`POST /api/answerbook-question`）**絕不掛載 Turnstile**，徹底杜絕 403 誤傷，確保自動化調用永遠暢通無阻。
- **WebMCP 跨工具對齊 (`public/js/webmcp.js`)**：
  - `qimen_question` 與 `meihua_question` WebMCP 工具擴充 `turnstileToken` 輸入參數，並支援自動從 DOM 與全域 Widget 提取安全憑證及執行後自動重置。
- **Google AdSense 全站埋設狀態確認**：
  - 確認全站 8 大服務頁面（奇門遁甲、梅花易數、紫微斗數、生辰八字、塔羅、風水、月老姻緣、解答之書）均已完整埋入 Google AdSense 代碼（發布商 ID：`ca-pub-5210017545918559`），包含 `ads-head.html` 全局 SDK 載入、`ads-mobile.html` 行動版專屬橫幅與 `ads-bottom.html` 頁底響應式廣告單元。
- **自動化測試全面覆蓋**：
  - 擴充 `test/turnstile.test.js`，包含 `/api/llm-analysis`、`/api/meihua/llm-analysis`、`/api/:module/llm-analysis` Token 阻擋測試、`*-question` 端點開放驗證，以及全站 8 大頁面模板靜態元件完整性檢驗。全套測試 220 項 100% 通過。

## [2026-09-21]

### 🏷️ 郵件品牌嚴格校正為「333 一句提醒·照見當下」& Markdown-to-HTML 郵件排版引擎深度強化

- **品牌與寄件者名稱嚴格校正 (`lib/email.js`, `test/email.test.js`)**：
  - **杜絕未經授權名稱**：徹底移除不符品牌規範的名稱，嚴格統一為官方品牌名稱 **「333 一句提醒·照見當下」**。
  - **動態寄件者名稱解析 (`getFromAddress`)**：無論是預設的 `333 一句提醒·照見當下 <onboarding@resend.dev>` 或是使用者自訂的 `RESEND_FROM_EMAIL`（支援純 Email 或帶有舊名稱之格式），均自動轉換為標準官方品牌名稱。
  - **信件標題與主頁落款一致化**：預設主旨為 `【333 一句提醒·照見當下】您的奇門遁甲諮詢對話紀錄`，信件頁首與頁尾明確標示「傳統智慧，理性解讀；照見當下，指引行動」官方文化理念。
- **Markdown-to-HTML 郵件排版與行內樣式全面強化 (`lib/email.js`, `public/js/markdown-renderer.js`, `public/css/style-new.css`, `public/js/app.js`, `views/index.html`)**：
  - **共用 Markdown 核心渲染 (`public/js/markdown-renderer.js`)**：伺服端郵件服務直接引入權威 `MarkdownRenderer`，並擴充區塊引言（`> ` blockquote）原生解析，讓「一句提醒」等重點標註在網頁與郵件中皆以高質感卡片呈現。
  - **跨 Email 客戶端行內樣式注入 (`markdownToEmailHtml`)**：解決行動版 Gmail、Apple Mail、Outlook 等郵件應用程式過濾外部 `<style>` 的問題，對表格 (`<table>`, `<th>`, `<td>`)、標題、清單、引言、程式碼區塊等自動注入高對比度的優雅行內 CSS 樣式。
  - **完整匯出脈絡包含首輪排盤解讀 (`buildExportHistory`)**：前端自動將首輪奇門大師盤面深度解讀與後續所有問答對話打包為完整脈絡發送，首頁解盤面板同步新增「✉️ 寄送解盤」專屬按鈕。
  - **自動化測試 196 項 100% 通過 (`test/email.test.js`, `test/markdown-renderer.test.js`)**。

### 🎨 Lucide Icons 全站圖標升級 & ✉️ Resend API 對話紀錄一鍵寄送信箱

- **Lucide Icons 向量圖標全面升級 (`public/js/lucide.min.js`, `views/index.html`, `public/js/app.js`, `public/css/style-new.css`)**：
  - **根除符號丟失與 `▯` 缺字框問題**：徹底解決歷史 Bootstrap 3 Glyphicons 缺少字型檔且部分圖標（如 `glyphicon-copy`、`glyphicon-trash`）未設定 fallback 導致瀏覽器渲染出缺字方框 `▯` 的問題。
  - **本地整合 Lucide 向量 SVG**：引入 `public/js/lucide.min.js`，將「複製內容 (`copy`)」、「清除對話 (`trash-2`)」、「發問 (`message-square`)」、「寄送信箱 (`mail`)」、「重新解盤 (`refresh-cw`)」、「成功已複製 (`check`)」、「載入中 (`loader-2`)」等全面升級為清晰現代的 Lucide SVG 向量圖標。
  - **雙層彈性容錯防禦**：在 `style-new.css` 中完整補齊所有 Glyphicon 的 Unicode Emoji 後備樣式（包含 `📋`、`🗑️`、`⭐`、`✅`、`📅`、`✉️`），即使未加載 JS 也絕不會出現 `▯` 框框。
- **Resend API 對話紀錄信箱寄送功能 (`lib/email.js`, `app.js`, `views/index.html`, `public/js/app.js`)**：
  - **Vercel 環境變數安全隔離**：由伺服端 Node.js 原生讀取 `process.env.RESEND_API_KEY`，在 Vercel Serverless Function 內部安全呼叫 Resend API (`https://api.resend.com/emails`)，API Key 絕對不會傳輸至前端瀏覽器。
  - **精美響應式 HTML 郵件模板 (`lib/email.js`)**：
    - 頂部品牌 Header（333 一句提醒 · 照見當下）。
    - 盤面摘要（排盤時間、遁局、值符、值使、專題用神）。
    - 對話歷史問答（氣泡對稱排版：使用者問道 👤 與大師解讀 🔮，Markdown 轉精美 Email 排版）。
    - 底部文化正向指引與品牌落款。
  - **前端互動彈窗與智慧記憶 (`views/index.html`, `public/js/app.js`)**：
    - 在輸入框旁與每一則大師解讀卡片新增「✉️ 寄送對話」按鈕。
    - 點擊開啟簡潔郵件發送彈窗，自動記憶使用者信箱至本地儲存 (`localStorage`)。
    - 即時表單驗證、按鈕防重複提交載入動態，發送成功自動提示並延遲關閉。
  - **端到端架構對齊**：
    - API 端點：`POST /api/conversation/send-email`，支援電子信箱校驗、對話歷史校驗與 Resend API 錯誤轉譯。
    - WebMCP：註冊 `send_conversation_email` 工具。
    - 自動化測試：新增 `test/email.test.js`，覆蓋 HTML 轉換、模板生成、參數保護、Resend Mock 與 HTTP 路由驗證。全站測試 194 項 100% 通過。


### 💍 紫微斗數「看出你未來另一半」正緣深度解析 & Canonical Routes 直達體系與月老跨域導流

- **紫微斗數未來另一半解析引擎 (`lib/ziwei.js`)**：
  - **破解粗糙單星年齡速查盲點**：針對社群「單靠夫妻宮單星斷年齡」無法處理雙主星同宮（如同梁、武貪、紫府等）與性別差異的缺陷，實作正統三合派夫妻宮雙主星、吉煞四化與對宮借星全維度解析。
  - **多維度正緣畫像**：包含年齡差距區間推定（同齡/上下1-3歲、大3-6歲、小2-5歲、極端差等）、心智成熟度、外貌體態風格標籤（明艷迷人、尊貴雍容、得體優雅、清秀知性等）、性格脾氣與相處地雷、相遇場合與契機，以及月老感情升溫錦囊。
  - **排盤引擎自動附帶**：`calculateZiweiChart` 全盤排盤結果同步嵌入 `futureSpouse` 物件。
- **Canonical Routes 直達體系與雙向同步 (`app.js`, `public/js/divination-suite.js`)**：
  - **伺服器端獨立 Canonical 路由**：
    - `GET /ziwei`：完整紫微排盤主頁 (Canonical: `https://qi.david888.com/ziwei`)
    - `GET /ziwei/spouse`：看出你未來另一半直達頁 (Canonical: `https://qi.david888.com/ziwei/spouse`)，具備專屬 SEO 標題與描述
    - `GET /ziwei/male-size`：男生真實尺寸直達頁 (Canonical: `https://qi.david888.com/ziwei/male-size`)，具備專屬 SEO 標題與描述
  - **前端 History API 無縫同步**：點擊模式切換藥丸（🔮完整排盤 / 💍未來另一半 / ⚡男生尺寸）時自動執行 `pushState` 更新網址列，支援瀏覽器上一頁/下一頁（`popstate`）即時切換。
  - **URL 參數預填與深度鏈接**：支援外鏈直達時自動預填 `?date=...&time=...&sex=...` 並自動切換對應模式。
- **月老姻緣 (`/yinyuan`) 跨模組導流專屬入口視覺與文案全面升級**：
  - **文案精簡吸睛**：主標題精煉為「💍 看出你未來另一半」與「⚡ 男生真實尺寸速測」，加入「🔥 夫妻宮直斷」與「🔥 隱私雙核」醒目標籤，副標題直擊用戶核心關切（「大你幾歲？長相、性格與相遇時機全揭秘」），按鈕升級為「立即揭秘 ➔」與「立即測算 ➔」。
  - **醒目高對比底色與視覺層級**：告別容易被忽視的平淡底色，未來另一半卡片注入玫瑰粉漸層（`#fff0f3` ~ `#ffd1dc`）與玫瑰光暈投影；尺寸速測卡片注入金黃暖琥珀漸層（`#fffbeb` ~ `#fde68a`）與琥珀光暈投影，適配暗黑模式玻璃霓虹質感。
  - **字體加大與排版呼吸感**：標題放大至 18px (800加粗)，描述放大至 13.5px，圖標升級為 48px 圓角半透明懸浮容器，按鈕升級為質感膠囊按鈕，行動端流暢垂直自適應。
- **紫微斗數頁面 (`/ziwei`) 模式選擇器全面升級新風格 & 頂部留白呼吸感優化**：
  - **模式選擇器卡片化升級**：將原本灰白單薄的藥丸按鈕重構為三張專屬特色卡片（`.ziwei-mode-grid`）：
    - 🔮 **完整紫微排盤**：典雅紫晶漸層（`#fbf9ff` ~ `#ddd6fe`）＋紫色亮邊框＋「全命盤」標籤。
    - 💍 **看出你未來另一半**：浪漫玫瑰粉漸層（`#fff5f7` ~ `#ffd1dc`）＋粉紅亮邊框＋「🔥 夫妻宮直斷」標籤。
    - ⚡ **3秒測男生真實尺寸**：暖金琥珀漸層（`#fffdf5` ~ `#fde68a`）＋金琥珀亮邊框＋「🔥 隱私雙核」標籤。
  - **頂部排版精簡與下移**：將佔據首屏大版位的長篇理論說明（「經典安星訣排定十二宮位...」）自頂部 Hero 移至頁尾 Footer 區域（`.ziwei-footer-note`），頂部保留精煉緊湊標題，首屏即刻呈現特色模式與表單。
- **Web UI Spacing 與版面呼吸感優化 (`views/ziwei.html`, `public/css/divination-suite.css`)**：
  - 修復 Bootstrap 3 環境下缺少 `.mt-4` / `.mb-3` 工具類別導致「問題輸入框」與「提交按鈕」黏在一起的間距問題，重構 `.suite-submit-container`，提供舒適的視覺呼吸感。
  - 新增 `.spouse-banner`、`.male-size-banner`、`.spouse-card`、`.spouse-hero`、`.spouse-age-badge`、`.spouse-tag-pill` 等自適應主題樣式。
- **API、CLI、WebMCP 與測試保障**：
  - **API 端點**：新增毫秒級確定性端點 `GET /api/ziwei/spouse` 與 `POST /api/ziwei/spouse`，同步登記至 `/api/docs`。
  - **CLI & Skill**：`ziwei_cli.js` 與 `ask_ziwei.js` 支援 `--spouse` 與 `--mode spouse`；同步更新 `skills/ziwei-consultant/SKILL.md`。
  - **WebMCP**：`public/js/webmcp.js` 新增 `ziwei_future_spouse` 工具，符合 Chrome WebMCP 協定並在 `/ziwei` 及子路徑宣告。
  - **自動化測試**：`test/ziwei.test.js`、`test/service-question-routes.test.js`、`test/webmcp.test.js` 全面覆蓋，全套 188 項測試 100% 通過。

### ⚡ 紫微斗數男生真實尺寸與親密戰鬥力雙核測算引擎 & 快速通關模式 (ziwei-male-size-fastpass)

- **紫微斗數男生真實尺寸與親密戰鬥力雙核測算引擎 (`lib/ziwei.js`)**：
  - **破解網路單宮流言**：打破社群粗糙「單看子位」流言，開創正統「子位（外觀視覺器量）」＋「疾厄宮（肉身器官與實質體能）」雙核合參演算法。
  - **精準排盤校正**：嚴格依循水二局等五行局安紫微星歌訣，排除網路推算偏誤，解決傳統單宮流言將全天 50% 時辰盲目灌水為「＞16 cm 特大杯」的失真現象。
  - **客觀區間與風格判定**：明確提供客觀公分區間（`＞16 cm 特大杯`、`11 - 15 cm 大/中杯`、`＜10 cm 小杯`）、耐力評分（50～95分）、實戰風格標籤（暴風破壞型、鋒刃精鋼型、長效永動型等）與正統合參解讀。
- **全介面 5 層架構同步對齊 (Full-Stack 5-Layer Parameter Alignment)**：
  - **1. Web UI (`views/ziwei.html`, `public/js/divination-suite.js`, `public/css/divination-suite.css`)**：
    - 頂部模式切換 Pill Group：【🔮 完整紫微排盤】與【⚡ 男生尺寸速測（快速通關）】。
    - 快速通關模式僅需出生年月日與時辰，0.1 秒純演算法即時出盤，免除等待 LLM 分析耗時。
    - 完整排盤模式分析結果同步嵌入「⚡ 趣味彩蛋：男生真實尺寸與親密戰鬥力」專屬卡片。
    - 樣式新增 `.ziwei-mode-pills`、`.male-size-card`、`.male-size-cm-badge` 等自適應深淺色主題卡片。
  - **2. API 端點 (`app.js`)**：
    - 新增確定性運算端點 `POST /api/ziwei/male-size` 與 `GET /api/ziwei/male-size`，自動紀錄至 Discord webhook。
    - `/api/docs` API Catalog 字典同步登記。
  - **3. CLI & Skill (`skills/ziwei-consultant`)**：
    - `ziwei_cli.js` 新增 `--male-size` 與 `--mode male-size` 旗標；強化非互動 TTY 輸入偵測。
    - `ask_ziwei.js` 支援 `mode: "male-size"` 路由至本地確定性端點。
    - `SKILL.md` 完整補充參數與使用範例。
  - **4. WebMCP / 官方 MCP / Bridge (`public/js/webmcp.js`, `mcp-bridge.js`, `mcp/src/tools/divination.ts`)**：
    - 新增 `ziwei_male_size` 工具，暴露完整 Schema 與 input validation。
    - 編譯並同步官方 MCP TypeScript 輸出至 `mcp/dist/tools/divination.js`。
  - **5. 文檔與 Wiki**：
    - 發布全面深度分析專文至 `david888 wiki`（Live URL: `https://wiki.david888.com/share/25nfaa`），解析 1981-08-11 十二時辰全天比對與巳時 11cm 校正實測。
    - `README.md` 與 `CHANGELOG.md` 同步更新。
  - **6. 自動化測試**：
    - `test/ziwei.test.js`、`test/service-question-routes.test.js`、`test/webmcp.test.js`、`test/mcp.test.js` 擴充，全套 175 項測試 100% 通過。

## [2026-09-17]

### 🧭 易經風水中州派規則庫考據深化 (Task 7.7) 與九宮編輯器實時飛星/無障礙宣告 (Task 7.11)

- **中州派規則庫與考據出處完整化 (Task 7.7)**：
  - `data/fengshui/zhongzhou-rules.json` 與 `data/fengshui/classical-quotes.json` 全面補充古典文獻版本、卷數、章節與確切頁碼考據（涵蓋《沈氏玄空學》、《中州派玄空陽宅室內理氣》等 24 兼向替卦與 13 項室內佈局規則）。
  - 佈局評估引擎 (`lib/fengshui.js`) 改由版本化規則庫與賦文庫動態執行，並在前端結果卡片中完整輸出「考據出處」。
- **Step 2 九宮編輯器即時飛星預覽與互動無障礙宣告 (Task 7.11)**：
  - 編輯器九宮格盤面實作確定性客戶端玄空飛星演算法，依房屋坐向與入住年份即時在九宮宮位顯示運星、山星與向星，點選宮位時可直接對照星曜吉凶擺放物件。
  - 盤面宮位、標籤刪除按鈕、分類分頁與物件選項全面落實鍵盤存取性（`Enter` / `Space` 鍵啟用）與 WAI-ARIA 屬性（`role="tab"`、`aria-selected`、`role="button"`、`aria-pressed`）。
  - 九宮標註盤面新增無障礙宣告容器（`#fsAriaStatus`，ARIA Live Announcements），在物件選取、放置、移除、清空與入路循跡操作時即時語音朗讀回饋。
- **Android 羅盤感測與測試保障**：
  - 修正 Android 瀏覽器授權後同時保留 absolute 與一般方向 listener，確保相對方向不被誤判為北向。
  - 強化 `divination-suite.js` 表單元素可選串連防呆。
  - 全套自動化測試提升至 173 項通過（173/173 PASS，100% 通過率）；OpenSpec 嚴格驗證通過。

## [2026-09-16]

### 🧭 易經風水 PWA 實時電子羅盤與中州派快速九宮住宅佈局評估 (fengshui-compass-zhongzhou-layout)

- **跨平台 PWA 實時電子羅盤 (`views/fengshui.html`, `public/js/fengshui.js`)**：
  - 提供 iOS Safari/Android Chrome 感測器介面與手動 fallback；實機 HTTPS 權限與跨平台校正仍待驗證。
  - 引入圓周平滑低通濾波演算法（Circular Low-pass Filter），消除微幅抖動。
  - 姿態防呆安全門檻：感測傾角（Pitch/Roll）超過 $\pm 15^\circ$ 時即時提示水平握持警告並鎖定禁止誤鎖定。
  - 羅盤幾何演算法：自動將向首度數精確映射至 24 山，嚴格判定**正向下卦**、**兼向候選**（完整替卦排盤待補）與**大小空亡線**。
  - 手動度數微調滑桿提供無感測器桌機備援；頁面方向選擇完整涵蓋 8 大方位與 24 山精確坐向全集合下拉選單。
- **STEP 2 快速九宮住宅物件落位標註器 (`data/fengshui/layout-catalog.json`, `public/js/fengshui.js`)**：
  - 建立 7 大類 63 項 Canonical 住宅物件標準庫（空間 15 項、門窗 5 項、家具 11 項、設備 11 項、動線 4 項、外局 6 項、形體 11 項），區分單一與多處放置模式。
  - 實作「南在頂、北在下」互動式九宮格標註盤面，支援物件點選放置、重複點選移除、標籤刪除與全盤清空。
  - 進門動線循跡（最後入路宮位序列）與通暢度設定（`open` / `obstructed` / `unknown`），並與大門宮位即時雙向連動防呆。
  - 版本化本地快照機制（`fengshui-layout:v1`），自動儲存與載入裝置本地配置。
- **中州派玄空室內佈局評估引擎 (`lib/fengshui.js`)**：
  - 門氣納氣評估（依建造/入住年份動態推導當令旺星與生氣星，不再寫死九運）。
  - 主臥床位評估（依動態元運判定山星當令吉凶、避開二黑病符與五黃大煞）。
  - 爐灶火門評估（西北乾宮火燒天門、西兌宮烈火焚金、二黑五黃煞位安灶禁忌）。
  - 衛浴廁所壓煞與書房文昌吉位評估（一四同宮、一六共宗）。
  - **資料不足誠實標註原則 (Omission Honesty)**：未標註之住宅項目（如未標註主臥、未標註瓦斯爐、未標註入路）嚴格列入 `missingData`，演算法與 LLM 提示詞全面禁止憑空臆測與幻覺。
  - 整合傳統文獻短句與文化詮釋及現代化空間調整指引；版本／頁碼 provenance 尚待補齊。
- **全介面 5 層參數同步對齊 (Full-Stack 5-Layer Parameter Alignment)**：
  - **Web UI**：`views/fengshui.html` 羅盤儀表、24 山全集合下拉選單、STEP 2 九宮標註、`public/js/fengshui.js`、`public/js/divination-suite.js`（支援 63 項住宅標籤中文本地化顯示、修正兼向 badge 樣式）與 `public/css/divination-suite.css` 完整樣式。
  - **API 端點**：新增純演算法確定性端點 `POST /api/fengshui/evaluate-layout` 與 `GET /api/fengshui/evaluate-layout`；修復 Query 字串空物件防呆漏洞；擴充 `/api/fengshui/report` 與 `/api/fengshui-question`；`Permissions-Policy` 新增感測器授權指令；坐向與度數衝突檢查（`FACING_HEADING_CONFLICT`）；`/api/docs` 同步登記住宅目錄端點。
  - **CLI / Skill**：更新 `skills/fengshui-consultant/scripts/fengshui_cli.js` 支援 `--heading`、`--layout`、`--entry-path`、`--path-quality` 等旗標與非阻塞 stdin 讀取；同步更新 `SKILL.md`。
  - **WebMCP / 官方 MCP / Bridge**：更新 `public/js/webmcp.js` `fengshui_report` 與獨立 `fengshui_layout_evaluation` 工具宣告與表單序列化；更新 `mcp/src/tools/divination.ts`、`mcp/dist/tools/divination.js` 與 `mcp-bridge.js`。
  - **文檔**：同步更新 `README.md` 與 `CHANGELOG.md`。
  - **Node 測試**：目前全專案 169 項自動化測試通過（169/169 PASS），新增 DOM 渲染回歸測試與動態元運佈局評估測試。

## [2026-09-10]

### ⏰ 午夜邊界問題徹底解決 (Midnight Boundary Problem Resolution Engine)

- **核心設計原則（「9/1 ~ 9/9 必到 9/9 23:59:59.999」）**：
  - 解決資料工程、時序統計與 API 查詢中最易被忽視的午夜邊界陷阱：使用者指定之結束日期自動完整覆蓋當日最後一毫秒（`23:59:59.999`），或以資料庫半開區間標準（`< 次日 00:00:00.000`）進行精準查詢。
- **民用時間引擎擴充 (`lib/civil-time.js`)**：
  - 新增 `normalizeDateBoundary(dateInput, { boundary: 'start' | 'end' | 'next_day_start', precision, timezone })`：標準化時間戳邊界，精準支援當日午夜（`00:00:00.000`）、當日末刻（`23:59:59.999`）與次日零點（`next_day_start`）。
  - 新增 `parseDateRange(input, options)`：支援 `startDate`/`endDate` 及 `from`/`to` 別名，自動計算涵蓋天數（9/1 ~ 9/9 為 9 天），生成 SQL `BETWEEN`、半開區間（`>= start AND < next_day_start`）及 MongoDB 查詢條件物件，並提供記憶體內 `contains(testDate)` 判斷工具。
- **API 與端點對齊 (`app.js`, `lib/api-time-handler.js`)**：
  - 擴充 `APITimeHandler.normalizeDateBoundary` 與 `APITimeHandler.parseDateRange`。
  - 新增端點 `GET /api/time/range`、`POST /api/time/range` 與 `GET /api/time/boundary`、`POST /api/time/boundary`，並完整更新 `/api/docs` API 文檔規格。
- **CLI 與 Skill 防止 UTC 午夜漂移 (`skills/qimen-consultant/scripts/qimen_cli.js`)**：
  - 修復 `parseTargetDate` 中純日期字串使用 `new Date(timeStr)` 遭 Node.js 依 UTC 午夜解析導致在西半球向後漂移一天的隱患，改採本地年月日直解並預設正午。
- **WebMCP 標準擴充 (`public/js/webmcp.js`)**：
  - 新增 `date_range_normalize` WebMCP 工具定義，使 AI Agent 可在瀏覽器端標準化處理任意日期區間查詢。
- **全套測試覆蓋 (`test/civil-time.test.js`, `test/api-time-handler.test.js`, `test/api-time-routes.test.js`)**：
  - 新增 10 項專題測試，驗證 9/1 ~ 9/9 邊界涵蓋、閏年跨月、倒置日期校驗與端點整合，全套 152 項測試 100% 通過（152/152 PASS）。

## [2026-09-02]


### 🛡️ Cloudflare Security Audit Skill 全專案安全審計與漏洞修復 (run-1)

- **遠端 DoS 無限迴圈修復 (`lib/solar-time.js`)**：
  - 修復 `resolveCoordinates` 中未校驗 `Number.isFinite()` 導致 `Infinity` 經度使 `calculateTrueSolarTime` 的 `while` 迴圈無法終止、鎖死 Node.js 單執行緒 Event Loop 的重大高危弱點。
  - 將經緯度嚴格限制於合理地理範圍（經度 `-180..180`、緯度 `-90..90`），並改以數學取模計算 `dayShift` 與 `adjustedMinutes`。
- **奇門遁甲陽遁啟用重大演算法修復 (`lib/qimen.js`)**：
  - 修復 `calculateJuShu` 中 `date >= dongZhiDate` 於 `Date` 與 `Solar` 物件比較時轉型為 `NaN` 恆為 `false` 的缺陷，改由 `JIE_QI_JU_SUAN` 節氣映射表直接提取正規陰陽遁類型，恢復春夏期間陽遁（Yang Dun）正常排盤。
- **反射型 XSS 修復 (`app.js`)**：
  - 修復 `GET /` 與 `GET /custom` 錯誤捕獲中未設定 Content-Type 導致 `error.message` 反射未跳脫 query 參數的 XSS 隱患，強制指定 `res.type('text/plain')`。
- **未授權測試端點與環境資訊防護 (`app.js`)**：
  - 將 `/api/llm-test`、`/api/discord-test` 與 `/api/timezone-debug` 診斷端點限制為僅在非生產環境（`process.env.NODE_ENV !== 'production'`）開放，避免公開消耗 LLM 額度與 Webhook 濫用。
  - 修復 `/api/:module/llm-analysis` 透過 `Object.prototype` 原型鏈解析繞過模組白名單校驗的漏洞。
- **AI 對話歷史角色注入過濾 (`lib/llm-analysis.js`)**：
  - 於 `buildPayloadWithHistory` 增加嚴格 Schema 過濾，僅允許 `role === 'user'` 或 `role === 'assistant'` 且內容為字串的訊息，防止攻擊者注入 `system` / `developer` 角色覆寫系統提示詞。
- **梅花易數與風水負數運算健全化 (`lib/meihua.js`, `lib/fengshui.js`)**：
  - `numToGua` 與 `chooseZeri` 統一採用正餘數取模 `((n % m) + m) % m`，防止負數輸入引發 `TypeError`。
- **Discord Webhook 提及防護與長度截斷 (`lib/discord-webhook.js`)**：
  - 全面配置 `allowed_mentions: { parse: [] }` 防止 `@everyone` 提及濫用，並對提問文字進行 4000 字元上限截斷。
- **容器安全現代化 (`Dockerfile`, `.dockerignore`)**：
  - 基礎映像檔升級至目前 Active LTS 之 `node:24-alpine`，改以非 root 使用者 `USER node` 運行，並配置 `.dockerignore` 避免敏感檔案打包。
- **全套測試覆蓋 (`test/security-audit-fixes.test.js`)**：
  - 新增針對上述弱點的防護測試，全套 142 項單元與整合測試 100% 通過（142/142 PASS）。

## [2026-08-29]

### 🧩 WebMCP 宣告式表單避免重複註冊

- 修正首頁 `qimen_question` 與 `qimen_custom_paipan` 同時被 HTML 宣告式表單和 JavaScript imperative API 註冊，造成 Chrome `Duplicate tool name` 的問題。
- 註冊器現在會辨識頁面上的 `form[toolname]`，交由 Chrome 處理宣告式工具，JavaScript 僅註冊沒有宣告式表單的工具；重複呼叫註冊流程也不會再次註冊已成功的工具。

### 📱 手機版導覽改為直接可滑動功能列

- 移除手機版漢堡選單的可見入口，改為品牌列下方的橫向滑動導覽列，主要模組與右側工具仍可直接觸達。
- 淺色、深色模式共用 CSS 色彩 token，維持相同的高亮、hover、邊框與滑動提示視覺；同步修正固定導覽的手機版內容頂部間距。

### 🔗 WebMCP、API 與 Skill 契約補齊

- 修正梅花時間／數字 WebMCP 對 API 的 method 值，補上目前盤面追問工具，並讓首頁註冊完整梅花工具。
- 宣告式 WebMCP 表單改為將 `FormData` 轉成 canonical payload 後實際執行對應工具，不再回傳固定成功訊息；同步統一 Qimen／Meihua 表單名稱。
- 修正風水 24 山與形煞 canonical enum、姻緣模式 enum，以及 API 文件中落後的梅花、風水、紫微、姻緣參數。
- 新增共用 Node.js Skill CLI 輸入解析器，所有 `ask_*.js` 支援 inline JSON、stdin JSON 與旗標參數；同步補齊各 Skill 的參數說明。
- 移除 WebMCP 與 Skill 操作描述中的 AI 自我強調字眼；移除未實作的塔羅 `cards` 輸入宣稱。

### 📢 Google AdSense 廣告共用 Partial 模組化與全站 8 大頁面統一佈局

- **廣告元件模組化 (`views/partials/`)**：
  - 新建 `views/partials/ads-head.html`：統一管理 Google AdSense SDK 腳本引入（`ca-pub-5210017545918559`）。
  - 新建 `views/partials/ads-mobile.html`：統一管理行動端頂部/問答區下方自適應橫幅廣告。
  - 新建 `views/partials/ads-bottom.html`：統一管理桌面端兩側浮動側邊欄（160x600）與頁尾橫幅廣告。
- **全站 8 大頁面端到端一致性佈局**：
  - 將廣告版位同步引入至全站所有 8 個術數模組頁面（奇門遁甲 `index.html`、紫微斗數 `ziwei.html`、梅花易數 `meihua.html`、生辰八字 `bazi2.html`、易經風水 `fengshui.html`、韋特塔羅 `tarot.html`、月老姻緣 `yinyuan.html`、解答之書 `answerbook.html`）。
  - 完美適配 `style-new.css` 響應式邏輯：大螢幕（>1200px）自動展示兩側浮動廣告，小螢幕（<=1200px）自動收合側欄並展示自適應頂部橫幅，底端統一展示橫幅廣告。

### 🎯 全模組 LLM 解盤「直面解答 · 一句提醒」白話決策結論升級

- **核心解讀邏輯優化（保留專業深度 + 強化白話直答）**：
  - 為解決使用者反饋「術語過於專業、看不懂、未直面核心問題」的痛點，全面重構各術數模組（奇門、梅花、紫微、八字、風水、塔羅、姻緣、解答之書）的 Prompt 與 System Message。
  - **前段保留正統推演**：維持 100% 完整古典演算法與格局推演（用神、十干克應、體用生剋、四化、神煞等），確保術數論據權威嚴謹。
  - **末段強制「直球對決」**：在 Prompt 尾端強制規範 **【🎯 直面解答 · 一句提醒】**，要求 AI 完全脫離術數黑話，用通俗白話直接正面回答求測者提出的具體問題（明確告知吉凶傾向、成敗利弊、適合或不適合），並提煉一句核心箴言（「一句提醒·照見當下」）與現實生活 2~3 點可落地的具體行動建議。
- **全模組覆蓋與測試驗證**：
  - 更新 `lib/llm-analysis.js`（奇門、梅花、紫微、八字2、風水、塔羅、姻緣、解答之書）。
  - 新增 `test/service-llm.test.js` 全模組提示詞結構與直面回答要求測試，全套 131 項測試 100% 通過（131/131 PASS）。

### 🎨 全站介面可讀性與主題切換修正

- 統一紫微頁右上角主題切換控制項，修正按鈕無法觸發共用主題腳本的問題。
- 修正性別選項 pill 在欄寬不足時斷行，並維持足夠的點擊範圍。
- 移除奇門首頁標題旁重複的「AI 智能問答」與「智能分析」標籤。
- 提升全站導覽、表單、結果盤面與輔助文字的字級與可讀性。
- 統一紫微頁主操作按鈕與右側導覽樣式。
- 收斂全站可見文案，移除「AI 大師」「AI 深度」「智能分析」「深度解析」等自我強調字眼，改用直接的功能描述。
- 預設導入 Google Fonts「LXGW WenKai Mono TC」，並保留系統中文字型作為遠端載入失敗時的 fallback。
- 再提高奇門問答正文、解讀表格、提問泡泡與操作按鈕的字級；同步放大其他排盤頁面的主要表單文字，避免 14px 內嵌樣式讓內容顯得過小。
- 將共用字級集中為語意化 typography tokens，並把奇門、梅花問答訊息改用共用元件 class；後續調整正文或輔助字級只需修改共用 token。
- **暗黑模式（Dark Mode）深度優化與高對比重構**：
  - 重構 `dark-mode.css`，注入完整 `--claude-*` 深色 Tokens，解決九宮詳解卡片文字過暗看不清的問題。
  - 修正表單控制項（`select.form-control`, `input`）與按鈕（`btn-default`, `time-mode-selector`）在暗黑模式下過亮刺眼的問題，改為沉浸式深褐灰（`#26211E` / `#2A2521`）搭配暖色焦點。
  - 優化五行屬性（`wuxing-mu`, `wuxing-huo`, `wuxing-tu`, `wuxing-jin`, `wuxing-shui`）在暗黑背景下的高對比發光感與清晰度。
  - 清除 HTML 樣板殘留的寫死色碼（`color: #555`, `color: #666`），確保全站 8 大頁面明暗主題切換體驗一致。

## [2026-08-28]

### 🌌 天文真太陽時、形勢巒頭全庫、月老全鏈路時空窗口與 100% 0-Diff Parity 升級

- **🌞 天文經緯度真太陽時與均時差 (EOT) 核心模組 (`lib/solar-time.js`, `/api/solar-time`)**：
  - 內建兩岸三地及國際主要華人城市精確經緯度字典（`CITY_COORDINATES`，涵蓋臺北、新北、臺中、臺南、高雄、香港、澳門、北京、上海、廣州、深圳、成都、新加坡、紐約、舊金山等）。
  - 實作天文均時差（Equation of Time, EOT，年內週期性軌道偏心與傾角校正）與經度時差（$\Delta t_{\text{lon}} = (\text{經度} - 120) \times 4$ 分鐘）。
  - 支援早夜子時切換（`ziMode: 'early_late'` vs `'next_day'`）與跨日校正（`dayShift`）。
  - 全面整合至八字命理（`lib/bazi2.js`）、奇門遁甲（`lib/qimen.js`）與紫微斗數（`lib/ziwei.js`），在 `normalized_input` 與排盤剖析中動態輸出真太陽時與經緯度校正摘要。

- **🏡 易經風水形勢巒頭 24 大形煞與空間六事診斷庫 (`lib/fengshui.js`, `skills/fengshui-consultant/`)**：
  - 完整收錄 14 大外局形煞（天斬煞、路沖煞/槍煞、壁刀煞、反弓煞/反弓水、鐮刀煞、穿心煞、白虎煞、孤陽煞、獨陰煞、探頭煞、頂心煞、火形煞等）與 10 大內局空間六事（穿堂煞、門沖床、樑壓床、橫樑壓頂、樑壓灶、門沖灶、水火相沖、廁居中宮、開門見灶、開門見廁）。
  - 提供多重形煞診斷（`diagnoseLuantou`）與煞氣百科（`getAllShaQiLibrary`），輸出成因、影響、移形易位與五行制化之道。
  - 新增 API 端點：`/api/fengshui/shaqi-list` 與 `/api/fengshui/luantou`。
  - 新增獨立 CLI 腳本：`skills/fengshui-consultant/scripts/fengshui_cli.js`。

- **🏮 月老姻緣 12 個月桃花流月起伏與紅線測算三大時空窗口 (`lib/yinyuan.js`, `skills/yinyuan-consultant/`)**：
  - 實作 12 個月桃花月令能量曲線（結合流年天喜、月令五行、沐浴桃花位、生肖吉凶加權評分）。
  - 升級紅線測算：深度交叉【雙方生肖合沖】+【八字日主五行互補度】+【紫微夫妻宮主星與生年四化】+【月老靈籤神諭詩】，推算三大黃金良緣時空窗口。
  - 新增獨立 CLI 腳本：`skills/yinyuan-consultant/scripts/yinyuan_cli.js`。

- **🃏 韋特塔羅 100% 對齊原作者 Python `draw.py` (`lib/tarot.js`, `skills/tarot-consultant/`)**：
  - 完整實作 Python MT19937 (`PythonRandom`) 隨機數生成器與累積權重選擇機制（`rng.choices`）。
  - 在相同 `seed=12345, time_factor=night, spread=three` 條件下，抽出的牌陣為 `權杖十 (正位) / 宝剑十 (正位) / 权杖五 (正位)`，與上游 Python `draw.py` 輸出 100% 逐字逐卡精確對齊。
  - 支援 `relationship`, `decision`, `situation`, `timeline` 變體牌陣與自選時間因子加權。

- **📜 八字命理全面對齊上游 `references/shensha-table.md` (`lib/bazi2.js`, `skills/bazi2-consultant/`)**：
  - 補齊完整神煞體系：天乙貴人、天德、月德、文昌、學堂（長生位）、詞館（臨官位）、將星、華蓋、驛馬、天醫、祿神、金輿、羊刃、劫煞、災煞、亡神、咸池桃花、孤辰、寡宿、空亡/旬空、元辰（大耗，分陰陽年男女）、血刃。
  - 支援未知時辰模式（`allowUnknownHour`，時柱保持未知只排六字）與已故年份上限過濾（`deceasedYear`）。

- **⚡ 完整 CLI 套件與 100% 測試覆蓋率**：
  - 全模組均配備純 Node.js 獨立 CLI 工具（`bazi_cli.js`, `qimen_cli.js`, `ziwei_cli.js`, `fengshui_cli.js`, `yinyuan_cli.js`, `tarot_cli.js`），全面支援 CLI 參數、Inline JSON 與 Stdin 串流輸入。
  - 130 項單元與整合測試全數通過（130/130 PASS，100% 通過率）。

- **🏛️ 純 JavaScript 正統三合派安星排盤引擎 (`lib/ziwei.js`)**：
  - **定命身宮與十二宮天干**：以生月及生時由寅宮起算定命宮與身宮地支；起寅首天干定十二宮干支。
  - **定五行局**：依命宮干支納音五行精確確定水二局、木三局、金四局、土五局、火六局。
  - **安紫微星與天府星系十四主星**：落實標準安紫微星訣（`q = ceil(d/n)`, `r = q*n - d`），安紫微六星（紫微、天機、太陽、武曲、天同、廉貞）與天府八星（天府、太陰、貪狼、巨門、天相、天梁、七殺、破軍）。
  - **安六吉六煞與輔曜**：精確安文昌、文曲、左輔、右弼、天魁、天鉞、擎羊、陀羅、火星、鈴星、地空、地劫、祿存、天馬、紅鸞、天喜。
  - **十四主星廟旺平陷**：完整十四主星在十二地支之廟旺平陷亮度矩陣。
  - **十天干生年四化（祿權科忌）**：甲廉破武陽、乙機梁紫陰、丙同機昌廉、丁陰同機巨、戊貪陰右機、己武貪梁曲、庚陽武陰同、辛巨陽曲昌、壬梁紫左武、癸破巨陰貪。
  - **大限與三方四正照會**：依陽男陰女順行、陰男陽女逆行排定各宮大限年齡；計算本宮、對宮（遷移/照會）、三合宮（財帛/官祿）與夾宮。
  - **30+ 種吉凶格局自動判定**：紫府同宮、機月同梁、殺破狼、陽梁昌祿、火貪格、鈴貪格、昌曲同宮、左右同宮、天乙拱命、祿馬交馳、巨日同宮、月朗天門、日照雷門等。

### 📜 八字命理全面對齊權威排盤體系 (`lib/bazi2.js`, `skills/bazi2-consultant/`)
- **完整神煞體系**：全面實作天乙貴人、天德貴人、月德貴人、文昌貴人、太極貴人、國印貴人、金輿、學堂（長生位）、天醫、祿神、羊刃、驛馬、桃花（咸池）、華蓋、將星、劫煞、災煞、亡神、孤辰、寡宿等。
- **精確起運年齡與月數**：依節氣精確換算起運歲數與月數（`startYunAge`）。
- **時辰交界邊界提醒**：時辰交界 ±15 分鐘精確提供跨時辰真太陽時提示。
- **獨立 CLI 排盤工具**：建置純 Node.js CLI `skills/bazi2-consultant/scripts/bazi_cli.js`，支援 `--date`, `--lunar`, `--hour`/`--time`, `--shichen`, `--sex`, `--place`, `--deceased-year`。

### ⛩️ 月老姻緣流程規範與嚴格輸入驗證升級 (`lib/yinyuan.js`, `skills/yinyuan-consultant/`)
- **嚴格輸入約束**：紫微夫妻宮模式缺少出生日期時回傳明確錯誤提示，杜絕隨意 fallback 成假命盤。
- **490 行全模式訪談指引庫**：完整納入 6 大模式（八字合婚、生肖配對、紫微夫妻宮、月老靈籤、桃花運勢、紅線測算）前置資訊收集、兩輪追問流程與月老解盤原則。

### 🧭 易經風水玄空理氣與協紀辨方擇日算法升級 (`lib/fengshui.js`, `skills/fengshui-consultant/`)
- **通用太歲、歲破與三煞動態計算**：依年支對沖與三合五行局動態計算太歲方、歲破方與流年三煞方位。
- **正統協紀辨方擇日算法**：依 `lunar-javascript` 動態遍歷該月每日，排布建除十二神（建除滿平定執破危成收開閉）與黃黑道吉神，依測算事項精選吉日。
- **24 山坐向 WebMCP 支援**：WebMCP Schema 完整支援 24 山精確坐向。

### 🃏 韋特塔羅加權抽牌與 CLI 對齊 (`lib/tarot.js`, `skills/tarot-consultant/`)
- **加權抽牌與牌位正逆位機率**：落實指定關鍵牌位 0.7、一般牌位 0.6 正位機率，依時間因子（晨間/午後/夜間）動態加權。
- **獨立 CLI 抽牌工具**：建置純 Node.js CLI `skills/tarot-consultant/scripts/tarot_cli.js`，支援 `--spread`, `--seed`, `--time-factor`, `--variant`。
- **🧹 徹底重構月老姻緣紫微夫妻宮 (`lib/yinyuan.js`)**：
  - 徹底移除過往取巧之 `% 14` 與 `% 4` mock 代碼，全面接入真實 `calculateZiweiChart` 排盤引擎，精確提取夫妻宮主星、廟旺亮度、輔煞星曜與生年四化。
- **✨ 奇門遁甲 Consultant Skill 深度整合 (`skills/qimen-consultant/`)**：
  - 導入 `references/ruleset-mainline.md`、`geju.md`、`yongshen.md`、`interview.md`、`examples.md` 規範文檔。
  - 建置純 Node.js CLI 腳本 `scripts/qimen_cli.js`，輸出標準 `mainline-cn-v1` 規範結構。
- **✨ 紫微斗數 Consultant Skill 與 CLI 工具 (`skills/ziwei-consultant/`)**：
  - 建立完整技能包，包含 `SKILL.md`、`references/` 算法文檔、CLI 排盤工具 `scripts/ziwei_cli.js` 與 API 顧問腳本 `scripts/ask_ziwei.js`。
- **✨ 易經風水 Consultant Skill 補齊 (`skills/fengshui-consultant/`)**：
  - 補齊實戰案例 `examples/yangzhai.md` 與 `examples/zeri-example.md`。
- **🌐 全介面 5 層參數端到端完全對齊**：
  - **Web UI (`views/ziwei.html`, `views/*.html`, `public/js/divination-suite.js`, `public/css/divination-suite.css`)**：建立 Claude 溫暖人文風格之紫微排盤專頁、十二宮傳統 4x4 棋盤佈局、星曜廟旺與四化發光徽章、格局展示卡片與 AI 解讀流；全站 Navbar 統一更新為 8 大模組。
  - **API 端點 (`app.js`, `lib/llm-analysis.js`)**：新增 `/ziwei` 頁面路由、`POST /api/ziwei/chart`、`POST /api/ziwei-question`、`POST /api/ziwei/llm-analysis`。
  - **WebMCP (`public/js/webmcp.js`)**：新增 `ziwei_chart` 工具與表單宣告式屬性。
  - **MCP Bridge (`mcp-bridge.js`)**：新增 `ziwei_analysis` 工具支援。
  - **測試與文件**：新增 `test/ziwei.test.js`，113 項測試全數通過（100% pass rate）；同步更新 `README.md`、`LLM-INTEGRATION.md` 與 `CHANGELOG.md`。

## [2026-08-27]

### 🎨 全站介面美感重構：導入 Claude 溫暖人文（Warm Intellectual）設計語言

- **🧭 懸浮圓角膠囊式導航列 (Floating Capsule Pill Navbar)**：
  - 導入 Claude / Anthropic 經典的懸浮膠囊導航設計，具備暖白毛玻璃模糊背景 (`backdrop-filter: blur(16px)`)、陶土橘徽章圖示、圓角切換膠囊與平滑過渡。
  - 當前選中模組採用陶土橘漸變按鈕 (`linear-gradient(135deg, #D97757 0%, #C15F3D 100%)`) 與精緻光暈陰影。
- **📜 暖色調紙感美感系統 (Claude Warm Canvas & Palette)**：
  - 替換過往冷硬的高對比藍紫/純白配色，全面改採暖燕麥紙感底色 (`#FAF7F2`)、暖砂亞麻邊框 (`#E8E0D6`) 與深焙濃縮咖啡主文字 (`#2C221E`)。
  - 對話氣泡全面升級：用戶提問採用暖燕麥色氣泡 (`#EFE9E0`)，AI 解盤採用純白微浮雕卡片 (`#FFFFFF` + 柔和擴散投影) 配搭專屬陶土橘大師徽章。
- **🌑 暖曜石暗黑模式 (Claude Obsidian Warmth)**：
  - 同步重構暗黑主題 (`#1A1816` 底色、`#26221F` 溫暖浮雕卡片、`#EDE5DC` 象牙暖白文字與 `#E08568` 陶土橘高亮)，呈現深邃且舒適的人文閱讀質感。

### 🌟 全介面 5 層參數端到端對齊與系統文檔全面重構（嚴禁掛一漏萬）

- **🌐 WebMCP 瀏覽器 AI 工具標準升級 (`public/js/webmcp.js`)**：
  - 新增 `meihua_qigua_text` 漢字報字起卦工具。
  - 全面擴充所有 14 項 WebMCP 工具的 JSON Schema 參數定義：
    - `qimen_divination`：支援 8 大專題用神目的枚舉與續問歷史。
    - `tarot_reading`：支援 6 大牌陣、`variant`（時間線/現狀/關係）變體維度與指定牌組。
    - `fengshui_report`：支援 `mode`（陽宅/形煞/擇日）、8 大朝向、8 大內外形煞類型、4 大擇日事項與目標年月。
    - `bazi2_chart`：完整支援四柱日期、時辰、性別、姓名、曾用名、出生地與雙曆法。
    - `yinyuan_reading`：支援 6 大模式、100 籤自選號碼、雙方四柱對象、相處階段、桃花查詢範圍與理想型特質偏好。
  - 頁面工具註冊同步納入 `meihua_qigua_text`。

- **⚡ 零依賴 MCP Bridge 升級 (`mcp-bridge.js`)**：
  - 同步更新 JSON-RPC stdio 工具 schema，確保所有 7 大服務的完整參數皆可透過 Claude Desktop、Cursor 與任意 MCP 客戶端直接調用。

- **🧠 CLI Skills 全量統一重構 (`skills/*-consultant/`)**：
  - 升級 `qimen-consultant` 與 `meihua-consultant` 腳本為標準原生 `fetch` 實作，全 7 大技能統一支援 JSON/stdin 與 CLI 參數。
  - 全數 `SKILL.md` 補齊 `POST /api/` 端點指南與完整參數說明。

- **🚨 Agent 行為準則與項目說明文檔重構**：
  - **`AGENTS.md`**：永久寫入「全介面 5 層參數嚴格對齊，嚴禁掛一漏萬」與「重大變更必須同步更新 README.md 及 CHANGELOG.md」約束條款。
  - **`README.md`**：全面重構為生產級技術與使用手冊，完整收錄 7 大術數算法、全參數矩陣映射表、WebMCP / MCP-Bridge / CLI Skill 調用範例。

### 🌟 術數套件全量深度升級（拒絕閹割，全面對齊開源權威標準）

- **🏮 月老 · 姻緣測算 (`/yinyuan`)**：
  - 互動體驗優化：將所有模式中的性別輸入欄位（信士性別、紫微性別、桃花性別、八字合婚雙方性別、紅線本人與尋找對象性別）全面由下拉選單升級為直覺、可直接點選切換並具備打勾/高亮狀態的 Radio Pills 膠囊按鈕組。
  - 完整實作 6 大核心模式，並全面擴充多維度輸入參數：
    1. **100 支月老靈籤**：支援自選籤號（1-100）或🎲誠心搖籤按鈕、信士生辰年月日、目前感情狀態（單身/暗戀/交往/論及婚嫁/已婚/分手挽回）與問事主題。
    2. **生肖配對**：支援 12 生肖下拉快速選擇或西元年份輸入、雙方相處階段（初識/曖昧/熱戀/備婚/已婚）。
    3. **紫微夫妻宮**：支援命主姓名、性別、公曆/農曆選擇、出生年月日、十二時辰下拉與目前感情狀態。
    4. **桃花運勢**：支援出生年月日、性別、目前感情狀態（單身尋覓/暗戀/曖昧/防爛桃花/婚姻和睦）與 2026/近期 3-6 個月查詢範圍。
    5. **八字合婚**：支援甲方與乙方完整姓名、性別、公曆/農曆雙曆法、出生年月日、十二時辰下拉與交往階段。
    6. **紅線測算**：支援命主姓名、性別、尋找對象性別、公曆/農曆、出生年月日、出生時辰、單身狀態與期望理想型特質偏好。
  - 前端與視覺盤面：全站頂部導覽列（Navbar）統一將名稱定名為「月老姻緣」，全面升級六大模式動態表單、籤詩卷軸、生肖合婚卡、夫妻宮星曜卡、桃花日曆儀表盤。
  - AI Persona：注入「賽博月老」專屬結構化 Prompt，幽默風趣、溫暖通透、理性質樸。

- **🧭 奇門遁甲全息格局與專題用神系統升級（全面對齊 FANzR-arch 權威規範）**：
  - 新增核心格局引擎 `lib/qimen-geju.js`：
    - **十天干克應格局庫**：青龍返首（戊+丙）、飛鳥跌穴（丙+戊）、玉女伏地、奇儀順遂、青龍逃走、白虎猖狂、朱雀投江、騰蛇夭矯、太白入熒、伏吟、反吟等完整格局演算。
    - **三遁神格判定**：天遁、地遁、人遁、神遁、鬼遁、風遁、雲遁、龍遁、虎遁。
    - **門迫與宮迫檢測**：精準計算八門五行與落宮五行生剋關係，評估能量耗損與阻力。
    - **專題主用神自動定位**：求財（生門/甲子戊）、事業（開門/值符）、感情（六合/乙庚）、考試（景門/天輔）、健康（天芮/死門）、出行（目標方位宮）、官司（驚門/開門/天心）。
    - **主客動靜利弊辨析**：依據天盤地盤八門八神配置，自動推演「宜主宜靜」或「宜客宜動」之攻守策略。
  - 問答前台升級 (`views/index.html` & `public/js/app.js`)：
    - 新增問事事項分類選單與即時專題用神引導標籤。
    - LLM Prompt 深度整合計算所得之克應格局、三遁吉格與主客決策錦囊。

- **📜 八字命理 / 賽博算命 (`/bazi2`)**：
  - 升級為子平命理完整正統排盤與分析引擎：
    - 六十甲子納音五行、十二長生運。
    - 十神六親、地支本氣/中氣/餘氣藏干。
    - 日主得令得地得勢旺衰判定（身旺/身弱）、五行能量百分比。
    - 格局判定（正官格、七殺格、正偏財格、食傷格、印格、建祿格、陽刃格等）。
    - 喜用神與忌神五行剖析。
    - 九大神煞（天乙貴人、文昌、驛馬、桃花咸池、華蓋、將星、祿神、羊刃、月德貴人）。
    - 十年大運時間軸與流年吉凶。
  - AI Persona：注入「子平命理宗師」Prompt，熟讀《窮通寶鑑》《滴天髓》《子平真詮》等 9 大典籍，給出關鍵轉折年份驗證與生涯指引。

- **🏡 易經風水 / 陽宅分析 (`/fengshui`)**：
  - 升級為三元玄空飛星 + 八宅明鏡 + 擇日學全息系統：
    - 支援 8 大朝向與精確 24 山坐向立極。
    - 1-9 元運運盤、山星盤、向星盤順逆飛九宮排布，判定「旺山旺向/雙星到向/雙星到坐/上山下水」。
    - 流年九星飛臨，標註五黃大煞與二黑病符方位與化解方案。
    - 八宅明鏡（四吉方：生氣/天醫/延年/伏位；四凶方：絕命/五鬼/六煞/禍害）。
    - 居住者命卦（男命/女命東四命/西四命配對）。
    - 8 大常見內外形煞（路沖/天斬/壁刀/反弓/穿堂風/橫梁/鏡對床）移形易位化解法。
    - 協紀辨方建除十二神擇日吉時，避太歲、歲破與三煞。
  - AI Persona：注入江南三元派「堪輿子」Prompt，「巒頭為體，理氣為用」，科學調和採光動線。

- **🔮 塔羅牌解讀 (`/tarot`)**：
  - 完整支援 78 張韋特塔羅（22 大阿爾克那 + 56 小阿爾克那四元素花色），支援正逆位。
  - 完整支援 6 大牌陣（單張指引牌、三牌陣時間/關係/抉擇變體、五牌鑽石陣、月亮週期陣、七星馬蹄形陣、十牌凱爾特十字陣）。
  - 深度推演：大阿卡納佔比分析、四大元素能量分佈與缺失、牌性相生相剋、經典牌對組合檢測。
  - AI Persona：注入「四維透鏡（鏡/窗/門/錨）」與敘事弧心靈塔羅顧問 Prompt，給出本週具體行動清單。

- **🌸 梅花易數 (`/meihua`)**：
  - 擴充「漢字報字起卦」模式（支援單字、雙字、多字筆畫起卦）。
  - 擴充「本卦、互卦、變卦、錯卦（陰陽全變）、綜卦（覆卦顛倒）」五卦全息象義系統。
  - 整合六十四卦卦辭與三百八十四爻動爻爻辭庫（`data/meihua/yaoci.json`）。
  - 擴充四季五行衰旺（春木/夏火/秋金/冬水/四季土之旺相休囚死）加權評定。
  - 擴充八卦先天數應期推算法與吉利方位指引。
  - 前端網頁支援五卦卡片排布、動爻爻辭高亮與四季旺衰條。

- **🧭 奇門遁甲 (`/`) 與專題用神體系**：
  - 參考 `FANzR-arch/Numerologist_skills` 規範，在 `lib/llm-analysis.js` 注入正統用神取用框架：
    - 求財看生門與戊、工作看開門與值符、感情看乙庚六合、學業看景門天輔、健康看天芮死門、出行看方位宮。
    - 結構化輸出：用神鎖定、主客動靜利弊辨析、星門神儀十干克應、吉方時機與破局策略。

- **🤖 規範與約束 (`AGENTS.md`)**：
  - 新增 `AGENTS.md`，明文約束所有 AI Agent 遵守：嚴禁敷衍與閹割版本、重大功能升級必更 CHANGELOG、維持 100% 測試通過率。

- **🧪 測試**：
  - 全量 104 個單元與整合測試 100% 通過（`pass 104, fail 0`）。

### 本次採用的參考來源

- [Ming-H/yinyuan-skills](https://github.com/Ming-H/yinyuan-skills)：100 支月老靈籤、生肖六合三合、紫微夫妻宮、八字合婚、桃花運勢與紅線測算。
- [jinchenma94/bazi-skill](https://github.com/jinchenma94/bazi-skill)：子平八字納音、十二長生、神煞體系、格局判定與旺衰用神。
- [voidforall/fengshui.skill](https://github.com/voidforall/fengshui.skill)：三元玄空 24 山飛星、八宅明鏡、形煞化解與協紀辨方擇日。
- [daman-ovo-0404/tarot-skill](https://github.com/daman-ovo-0404/tarot-skill)：78 張韋特牌、6 大牌陣、四維透鏡與元素能量分析。
- [FANzR-arch/Numerologist_skills](https://github.com/FANzR-arch/Numerologist_skills)：奇門專題用神取法、主客動靜辨析與防玄學幻覺工程化約束。

## [2026-08-26]

- 移除沒有實際計算作用的「靜心問事」入口：刪除 `/start`、頁面、導航連結與 WebMCP 工具。
- 新增塔羅、風水、生辰八字2、姻緣四個一站式問答 API，統一支援 JavaScript 計算、同一組 LLM fallback、AI 回覆與 Discord 完整記錄。
- 新增四份 JavaScript Skill：`tarot-consultant`、`fengshui-consultant`、`bazi2-consultant`、`yinyuan-consultant`。
- WebMCP 四個套件工具改為完整輸入 schema，並直接呼叫對應一站式 API。
- 官方 MCP Server 與零依賴 `mcp-bridge.js` 均先擴充至六個服務工具，後續再加入解答之書成為七個服務。
- 新增「解答之書」頁面與 `POST /api/answerbook-question`：支援直接默念取得原始答案，以及輸入問題後由共用 LLM 解讀。
- 新增 `answerbook-consultant` JavaScript Skill、WebMCP `answerbook_reading`、官方 MCP 與 bridge 工具，並將導覽列擴充至七個服務。
- 解答之書後端代理使用 `GET https://answerbook.david888.com/answersOriginal`，保存原始答案、問題與 AI 回應至 Discord。
- `/api/docs`、README、LLM 整合與 Vercel 文件同步更新。
- 新增共用服務問答流程、模組專用 AI 提示詞、API／Skill／MCP／文件回歸測試。
- 全站導覽列將外部八字站改名為「888人生K線」，移至最右側並保留 `target="_blank"` 新視窗開啟。
- 優化新增術數服務的 Discord Webhook：以易讀 Embed 分區呈現問題、輸入、計算摘要與 AI 回覆，完整原始資料改以 JSON 附件保存。
- 統一全站 footer，移除舊版「333奇門遁甲梅花易數排盤系統 © 2026」文字，只保留技術提供與年度資訊；網站品牌標題為「333 一句提醒·照見當下」。
- 新增 1200×630 `og-image.png`，補齊 Open Graph 圖片尺寸、格式、安全 URL 與 alternate locale metadata，並同步完善 Twitter Card、robots、canonical 與 JSON-LD 描述。
- 首頁 SEO 標題與描述擴充至適合搜尋與社群摘要的完整長度，涵蓋奇門、梅花、塔羅、風水、八字、姻緣與解答之書服務。
- PWA manifest 的站名與短名稱同步更新為「333 一句提醒·照見當下」。

### 本次採用的參考來源

- [daman-ovo-0404/tarot-skill](https://github.com/daman-ovo-0404/tarot-skill)：塔羅 78 張牌與六種牌陣規劃；本專案以 JavaScript 重新實作抽牌服務。
- [voidforall/fengshui.skill](https://github.com/voidforall/fengshui.skill)：八宅、九運飛星與居家建議流程；本專案以 JavaScript 重新實作 API。
- [jinchenma94/bazi-skill](https://github.com/jinchenma94/bazi-skill)：四柱、十神、藏干、大運與流年分析方向；本專案保留生辰八字2的 JavaScript 計算核心。
- [Ming-H/yinyuan-skills](https://github.com/Ming-H/yinyuan-skills)：生肖、合婚、夫妻宮、姻緣籤、桃花與紅線模式；本專案以 JavaScript API 與 Skill 重新整合。
- [解答之書 API](https://answerbook.david888.com/answersOriginal)：提供原始 `{ answer }` 回應；本專案以後端代理整合 direct/question 兩種流程。

## [2026-08-25]

- 修正八宅明鏡八宅遊年九星表，補正坤宅、艮宅重複星，並校正八宅完整方位配置與伏位。
- 修正八字十神，加入天干陰陽同性／異性判斷，完整支援比肩、劫財、食神、傷官、偏印、正印、偏財、正財、七殺與正官。
- 修正八字缺少出生日期時的輸入驗證，改回傳明確的「請提供出生日期」訊息。
- 新增塔羅、風水、生辰八字2與月老姻緣四個頁面與 Express API。
- 將塔羅抽牌與八字排盤邏輯以純 JavaScript 實作，可在 Vercel Node runtime 執行，不需要 Python。
- 新增八宅／九運飛星、八字四柱與大運、生肖／合婚／籤詩／桃花／紅線等結構化結果。
- 新增模組化 Discord 完整記錄，會保存輸入、計算結果及使用者主動觸發的 AI 解讀。

### 參考來源

本次四個模組的功能規劃與規則整理參考以下公開專案；實際執行邏輯已改寫為本 repo 的 JavaScript 模組：

- [daman-ovo-0404/tarot-skill](https://github.com/daman-ovo-0404/tarot-skill)：78 張牌、六種牌陣、牌間關係與安全抽牌流程。
- [voidforall/fengshui.skill](https://github.com/voidforall/fengshui.skill)：三元玄空飛星、八宅明鏡、形勢與擇日流程。
- [jinchenma94/bazi-skill](https://github.com/jinchenma94/bazi-skill)：四柱八字、十神藏干、神煞、大運與流年分析流程。
- [Ming-H/yinyuan-skills](https://github.com/Ming-H/yinyuan-skills)：八字合婚、生肖配對、夫妻宮、姻緣籤、桃花與紅線模式。

## [2026-08-23]

### 🌐 WebMCP (Web Model Context Protocol) 支援

- **支援 Chrome WebMCP 規範**：整合最新 Chrome WebMCP 標準（支援 `document.modelContext` 及前導 `navigator.modelContext` 相容），讓 AI 瀏覽器代理（如 Chrome 內建 AI、Model Context Tool Inspector 等）能直接探索並在頁面上調用排盤與占卜工具。
- **命令式工具註冊（Imperative API）**：
  - `qimen_divination`：奇門遁甲即時起盤與 AI 大師深度解盤。
  - `qimen_custom_paipan`：奇門遁甲自定義排盤（四柱、時家/日家/月家/年家、時間精度模式、自訂時地）。
  - `get_current_pan`：擷取當前頁面奇門遁甲盤九宮結構化資料。
  - `switch_time_mode`：切換進階九時段模式（13分鐘法）與傳統時辰模式（2小時）。
  - `switch_theme`：切換暗黑（dark）與明亮（light）主題風格。
  - `meihua_qigua_time`：梅花易數時間起卦（本卦、互卦、變卦、體用五行與爻辭）。
  - `meihua_qigua_numbers`：梅花易數三數字起卦（1-100）。
  - `meihua_divination`：梅花易數大師解卦。
  - `start_meditation_divination`：靜心問事並啟動起盤流程。
- **宣告式表單支援（Declarative API）**：
  - 首頁、梅花易數頁及靜心起盤頁的所有主要表單均加上 `toolname`、`tooldescription`、`toolautosubmit` 與 `toolparamdescription` 屬性。
  - 支援表單 `event.agentInvoked` 判斷與 `event.respondWith(...)` 回應。
  - 支援全域 `toolactivated` 與 `toolcancel` 事件監聽與動態 Toast 提示反饋。
- **WebMCP 樣式規範**：
  - 實作官方規範的 `form:tool-form-active` 聚焦虛線外框與 `button:tool-submit-active` 提交光暈，並完整支援深色模式。
- **安全性標頭**：
  - Express 伺服器預設回傳 `Permissions-Policy: tools=(self)` 標頭。
- **測試**：
  - 新增 `test/webmcp.test.js` 完整覆蓋 WebMCP 模組定義、JSON Schema 規範、HTML 宣告式屬性、CSS 偽類樣式與 HTTP 安全標頭。
  - 完整測試結果：54 passed、0 failed。

## [2026-08-11]

### 🤖 AI 穩定性

- 新增 `LLM_MODELS` 多模型設定，模型會依照設定順序依序嘗試。
- 新增 `LLM_FALLBACK_MODELS`，可在保留 `LLM_MODEL` 的情況下追加備援模型。
- 當模型呼叫失敗、逾時或回傳空白內容時，自動切換下一個模型；全部模型失敗後才使用內建備用分析。
- 保留既有單一 `LLM_MODEL` 設定，不需要修改既有部署配置。
- README 與環境設定範例更新為 `gpt-5.6-sol`、`gpt-5.6-terra`、`gpt-5.6-luna`。

### 🧪 測試

- 新增多模型 fallback、空白回覆 fallback 與單一模型相容性測試。
- 完整測試結果：46 passed、0 failed。

## [2026-07-22]

### 🔒 安全性

- 將 Axios 從 1.11.0 升級至 1.18.1，修復 DoS、SSRF、header injection 與 prototype pollution 相關漏洞。
- 將 EJS 從 2.7.4 升級至 6.0.1，修復 critical template injection 與 pollution protection 漏洞。
- 將 Express 從 4.21.2 升級至 4.22.2，在保留 Express 4 API 的前提下更新 `body-parser`、`path-to-regexp` 與 `qs`。
- 將 Nodemon 從 2.0.22 升級至 3.1.14，移除開發依賴鏈漏洞。
- 更新 Axios／Express／Biome 相關間接依賴；`npm audit --audit-level=low` 結果為 0 vulnerabilities。
- 移除 root `pnpm-lock.yaml`，統一由 npm 與 `package-lock.json` 提供可重現的 Vercel 安裝結果。

### 🧪 測試與穩定性

- 建立正式 `npm test` 指令，測試範圍限定在離線的 `test/*.test.js`，避免舊 QA 腳本誤呼叫外部服務。
- 新增奇門九星、八門、八神完整性測試，以及完整排盤 smoke test。
- 將兩組梅花易數固定案例轉為真正會回傳失敗狀態的自動測試。
- 修正八神模組輸出的 `腾蛇`／`太阴` 為 canonical `騰蛇`／`太陰`，恢復吉凶分數與八神說明查找。
- 在本機時區與 UTC 環境完成 6 項測試，皆為 6 passed、0 failed。
- 統一奇門核心錯誤契約：無效日期、排盤方法與時間精度模式會拋出具穩定 `code`／`field` 的 `QimenValidationError`。
- `qimen.calculate()` 不再以 `{ error: true }` 偽裝失敗結果；HTTP 入口會將輸入錯誤映射為 400、未預期錯誤映射為 500。
- 新增錯誤契約與 HTTP 狀態分流測試，避免錯誤結果流入模板、LLM 或 API 成功回應。
- 完整測試在本機時區與 UTC 均為 10 passed、0 failed；安全檢查維持 0 vulnerabilities。
- Vercel 正式站驗收：有效固定盤 API 與首頁均回傳 200，盤面包含完整 9 宮；非法 `method`、`timePrecisionMode` 與首頁日期皆回傳 400。

### 🕒 API 時間一致性

- 新增單一民用時間解析器，所有奇門、梅花、LLM fallback 與問答入口共用相同的時間優先序、時區換算與嚴格日曆驗證。
- 修正 Vercel UTC 環境將 `15:00 +08:00` 再位移為其他時刻的問題；相同輸入在台北與 UTC 主機均使用 15:00 排盤。
- 保留既有 API method、參數名稱、成功 response shape 與 partial date/time fallback，既有應用不需改寫。
- 非法 datetime、timestamp、timezone 與 timezoneOffset 統一回傳 HTTP 400，並附加穩定的 `code` 與 `field`。
- 新增真實 Express server API 測試，覆蓋 `/api/qimen`、梅花起卦、LLM fallback、奇門問答與梅花問答；測試會在外部 LLM／Discord 呼叫前驗證失敗。
- 完整測試在本機時區與 UTC 均為 32 passed、0 failed。
- Vercel 正式站驗收：固定奇門盤維持 `2026-01-20 15:00:00` 且包含 9 宮；首頁與相容 fallback 回傳 200，五支時間相關 JSON API 的非法輸入均回傳 400 與正確 `INVALID_DATETIME` 欄位。

### 📝 AI Markdown 顯示

- 新增奇門與梅花共用的零依賴 Markdown renderer，統一初始分析與後續問答的顯示結果。
- 支援 GFM pipe table 與欄位對齊，修正表格原始 `|`、`---` 直接顯示的問題。
- 共用標題、清單與程式碼排版；表格在窄螢幕可橫向捲動，並補齊暗色模式配色。
- 梅花 AI 回覆改用完整內容寬度，減少長篇分析右側的不必要留白。
- 所有輸入先做 HTML escape，並加入 script／事件屬性注入回歸測試。
- 此次沒有變更 API request 或 response 規格，後端與既有應用不需重寫。
- Markdown focused tests 為 11 passed、0 failed；完整測試在本機與 UTC 均為 43 passed、0 failed。
- Vercel 正式站驗收：首頁、梅花頁、renderer 與共用 CSS 均回傳 200；兩頁皆先載入 renderer，再載入頁面程式。正式 renderer 與本機 SHA-1 完全一致。
- 正式站 DOM 注入固定 Markdown 案例後產生 1 個標題、2 欄表格、3 列（含表頭）及粗體內容；表格容器為 `overflow-x: auto`，桌面回覆寬度可使用對話區的大部分空間。最終人工畫面操作由站方驗收。

## [2026-04-08]

### 🚀 新功能
- **零依賴 MCP 橋接腳本 (`mcp-bridge.js`)**: 
  - 實作了一個輕量級的 Node.js 腳本，不需安裝任何 `node_modules` 即可運作。
  - 支援 Model Context Protocol (MCP)，方便 LLM 代理（如 Claude Desktop）直接呼叫奇門與梅花占卜工具。
  - 提供 `qimen_divination` 與 `meihua_divination` 工具對接。

### 🎨 介面更新
- **導航欄新增「生辰八字」連結**:
  - 在全站導航欄中添加了指向 `https://bazi.david888.com/` 的快捷連結。
  - 設定為在新分頁開啟 (`target="_blank"`)，提升使用者在不同命理工具間的轉換體驗。

### 🛠️ 技術優化
- **專案結構整理**: 確保 MCP 相關文件與導航欄更新在各頁面間的一致性（`index.html` 與 `meihua.html`）。
