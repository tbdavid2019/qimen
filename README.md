# 333 一句提醒·照見當下 (Metaphysics & Divination Suite)

> **傳統智慧，理性解讀；照見當下，指引行動**
> 
> [!IMPORTANT]
> **🤖 FOR AI AGENTS & LLMs**: 
> This repository provides native Model Context Protocol (MCP), **WebMCP** (Chrome In-Browser Agent Tools) support, Standalone CLI Skills, and standard JSON REST APIs.
> - **🌐 WebMCP (In-Browser Tools)**: Full support for Chrome WebMCP Imperative & Declarative API (`document.modelContext`). AI browser agents can directly discover and execute tools across all 8 divination services.
> - **⚡ Zero-Dependency MCP Bridge**: Use `mcp-bridge.js` to access all 8 services via JSON-RPC 2.0 stdio.
> - **🚀 Production APIs**: Send POST requests to `https://qi.david888.com/api/` endpoints.
> - **🧠 Consultant Skills (`npx 888qi-fortune install`)**: One-command installer & shared runtime for all 10 divination consultant skills (`npx -y 888qi-fortune@latest update --if-stale` built into each `SKILL.md`), source in [packages/888qi-fortune](packages/888qi-fortune/README.md) and `skills/*-consultant/SKILL.md`.

👉 [查看更新日誌 (Changelog)](CHANGELOG.md)

---

## 📱 手機版導覽

手機版採「品牌列＋可左右滑動功能列」設計，主要術數模組與工具入口直接呈現，不藏在漢堡選單中。淺色與深色模式共用同一套響應式結構，並依主題 token 自動切換背景、邊框、文字與目前頁面高亮色。

全部術數頁面（奇門、梅花及其他 `.suite-page` 模組）的手機閱讀字級統一採正文 `19px`（約 `14pt`）、欄位與操作文字 `16px` 以上、輔助標籤至少 `15px`（約 `11pt`）；桌面共用字級 token 及各結果卡片也設有 `15px` 輔助文字底線，涵蓋姓名字義、五格、八字、生命靈數、牌義與其他術數結果區。

奇門遁甲主頁支援 PWA 新版提示。偵測到新版後可選擇立即套用或稍後處理；更新流程會先啟用新版，再提供重新載入按鈕，保留目前排盤與輸入內容直到使用者決定重新載入。Service Worker 僅負責偵測與啟用部署版本，不快取排盤頁面或 API 回應；Vercel 部署使用 `VERCEL_GIT_COMMIT_SHA` 作為版本識別。

---

## 🎨 視覺美學：Saffron-Atelier 2MD 工坊設計系統

全站 10 大產品（奇門遁甲、梅花易數、紫微斗數、六爻神卦、生辰八字、易經風水、韋特塔羅、月老姻緣、解答之書、姓名分析）全面升級為 **Saffron-Atelier（2MD 工坊美學）**：
- **Pantone 14-1064 Saffron 核心五色**：
  - **番紅金黃 (`#ffb010`)**：高亮 Active Pill、主要 CTA 按鈕、選中態徽章。
  - **午夜深藍 (`#17324d`)**：頂部固定導航列、重點章節標題、階段徽章。
  - **赤陶土色 (`#a9471d`)**：八字十神高對比字體、重點標籤（WCAG AAA 7.5:1）。
  - **宣紙米白 (`#fff9e8` / `#fffcf2`)**：古典古籍卡片背景、輸入框與次要按鈕底色。
  - **松煙墨黑 (`#2b251a`)**：正文高對比墨黑字體。
- **全站品牌視覺統一**：全量收斂為正統陰陽太極 Logo，支援 180° 滑順旋轉動態，社群分享預覽圖統一指向高清太極名片。
- **雙模式無縫切換**：深色模式全面由夜幕畫布 (`#0e1824`) 與午夜深藍卡片 (`#142336`) 接管，杜絕雙色盤混雜；字體、按鈕與焦點環皆完整相容 Windows 高對比強制色彩模式 (`forced-colors`)。
- **端到端自備金鑰中心 (BYOK Hub)**：全站導航列統一提供 `BYOK` 快速入口，支援用戶自備 API Key（Cloudflare、Gemini、Groq、OpenAI、Anthropic、xAI 等），無痕轉發、記憶體即焚。

---

## 🌟 正統術數與心靈模組 (12 大核心服務與專業工具)

本系統拒絕任何敷衍與閹割版本，全量實作古典正統算法與全息數據庫：

### 1. 🧭 奇門遁甲 (`/` & `/api/qimen-question`)
- **排盤立極**：陰陽遁 18 局、三奇六儀、九宮、八門、九星、八神、值符值使。
- **十天干克應格局庫 (`lib/qimen-geju.js`)**：青龍返首（戊+丙）、飛鳥跌穴（丙+戊）、玉女伏地（丁+乙）、奇儀順遂（乙+丙）、青龍逃走（乙+辛）、白虎猖狂（辛+乙）、朱雀投江（丁+癸）、騰蛇夭矯（癸+丁）、太白入熒（庚+丙）、熒入太白（丙+庚）、伏吟、反吟等。
- **三遁吉格與門迫宮迫**：天遁、地遁、人遁、神遁、鬼遁、風遁、雲遁、龍遁、虎遁；精準計算八門五行與落宮生剋之門迫與宮迫。
- **專題用神與主客動靜**：
  - **求財投資**：生門（利潤）、甲子戊（本金資本）、日干。
  - **工作事業**：開門（工作單位）、值符（主管貴人）、日干。
  - **感情婚姻**：六合（合約婚姻）、乙（女方）、庚（男方）、日時干。
  - **考試學業**：景門（成績）、天輔星（名聲）、丁奇（文章）。
  - **疾病健康**：天芮星（病灶）、死門（嚴重度）、日干（結合現實就醫提醒）。
  - **出行方位**：目標方位宮位、開門、生門、值符。
  - **官司合約**：驚門、開門（法官合約）、天心星（律師）。
  - **主客動靜**：辨析「宜主宜靜（防守等待）」或「宜客宜動（主動出擊）」。
- **時間精度模式**：傳統時辰（兩小時一盤）與進階九宮拆補 13 分鐘法。
- **線上薄型 CLI 工具**：`skills/qimen-consultant/scripts/ask_qimen.js`（支援 `--chart-only` 呼叫 `GET /api/qimen` 純排盤與 `POST /api/qimen-question` AI 解讀）。

### 2. 🔮 紫微斗數 (`/ziwei` & `/api/ziwei-question`)
- **正統三合安星訣**：
  - 寅宮起生月順逆定命身宮、起寅首天干定十二宮天干、五行局（水二局、木三局、金四局、土五局、火六局）。
  - 安紫微星與天府星、紫微六星系（紫微、天機、太陽、武曲、天同、廉貞）與天府八星系（天府、太陰、貪狼、巨門、天相、天梁、七殺、破軍）。
  - 安六吉星（文昌、文曲、左輔、右弼、天魁、天鉞）、六煞星（擎羊、陀羅、火星、鈴星、地空、地劫）、祿存、天馬、紅鸞、天喜。
  - 《紫微斗數全書》善本十四主星廟旺平陷亮度矩陣（含太陰午陷、酉旺、亥子丑廟，天機辰戌廟與天府辰戌旺等校正）。
  - 十天干生年四化（祿權科忌）增減損益。
  - 大限順逆排盤（陽男陰女順行、陰男陽女逆行，起運年齡=局數）與三方四正照會。
  - 34 種正統古籍格局自動檢測（紫府同宮、機月同梁、殺破狼、陽梁昌祿等），每格輸出成格條件、加分項、破格警示與古籍出處。
  - 每個宮位附將前、歲前、博士三組十二神煞，供三方四正與流年判讀使用。
- **💍 快速通關：看出你未來另一半深度解析 (`/ziwei/spouse` & `/api/ziwei/spouse`)**：
  - **破解單星年齡誤區**：雙主星兼看（如武貪、同梁、紫府），正統解析夫妻宮主星、生年四化與吉煞照會。
  - **多維度正緣畫像**：客觀年齡差距區間推定（同齡、大3-6歲、小2-5歲、極端差）、心智成熟度、外貌體態風格標籤、性格優缺點與相處地雷、相遇場合與契機，以及月老感情錦囊。
- **⚡ 快速通關：男生真實尺寸與親密戰鬥力雙核測算 (`/ziwei/male-size` & `/api/ziwei/male-size`)**：
  - **破解網路單宮流言**：打破網路流傳「單看子位」導致 50% 膨脹為特大杯的誤區，首創正統斗數「子位（外觀視覺器量）」＋「疾厄宮（肉身器官與實質體能）」雙核合參。
  - **公分區間與風格判定**：明確提供客觀公分區間（`＞16 cm 特大杯`、`11 - 15 cm 大/中杯`、`＜10 cm 小杯`）、耐力評分與戰鬥風格（如暴風破壞型、鋒刃精鋼型、長效永動型等）。
  - **嚴格性別防呆與 UI 置灰保護**：此項功能僅限男性命盤，若為女性命盤不進行私密尺寸評估。前端介面在切換至此模式時會自動預選「男」並將「女」設為置灰鎖定與標註「限男盤」；使用者若點選女性按鈕將觸發即時 Toast 提示引導女生輸入男方生辰並選男，徹底杜絕誤會。
- **三合一 Canonical 路由直達體系**：
  - `/ziwei` (完整排盤) · `/ziwei/spouse` (未來另一半) · `/ziwei/male-size` (男生尺寸) 具備獨立 SEO Canonical Tags 與 History API 無縫切換。
- **線上薄型 CLI 工具**：`skills/ziwei-consultant/scripts/ask_ziwei.js` 支援 `--chart-only`、`--mode spouse` 與 `--mode male-size` 直接呼叫線上 API 輸出結構化 JSON。
- **🏛️ 十三大主題與宮位全息深度論斷系統 (`/api/ziwei/domain` & 前端互動導覽)**：
  - **完整覆蓋 13 大人生主題**：命格總覽 (`overview`)、性格特質 (`personality`)、感情婚姻 (`love`)、事業職業 (`career`)、財富運勢 (`wealth`)、健康狀況 (`health`)、兄弟合夥 (`family`)、子女緣分 (`children`)、遷移外出 (`move`)、人際貴人 (`friends`)、田宅不動產 (`home`)、精神福德 (`spirit`)、父母長輩 (`parents`)。
  - **確定性多維論斷庫**：包含 14 主星在 12 宮之星情細緻論斷表、六吉六煞輔星加會影響表、生年四化催化表、空宮借對宮主星機制、三方四正聯動、理性實踐建議與古籍經典名句（《紫微斗數全書》、《骨髓賦》、《太微賦》與倪海廈《天紀》心法）。
  - **前端宮位全息聯動**：排盤後即時載入橫向標籤導覽器，點選命盤 12 宮位任一宮位即刻高亮並聯動切換該主題論斷，點選中宮可切換至命格總覽，並支援一鍵呼叫 AI 進行專項五段式深度剖析。
- **雙人紫微合盤 (`/api/ziwei/match` 與 `/ziwei` 雙人模式)**：輸入雙方出生資料，深度解析命宮主星相合度、夫妻宮理想伴侶投射 vs 真實心性、生年四化跨盤流轉交互、煞星對衝避雷協議、夫妻宮正緣畫像雙欄對照與量身相處實戰指引；全介面嚴格落實行動端 CJK 繁體中文 16px+ 高清晰度大字排版標準。
- **進階 CLI**：`--patterns` 可輸出或篩選格局；`--domain <topic>` 或 `--all-domains` 可直接輸出確定性 13 主題論斷；`--match --first '{...}' --second '{...}'` 可直接輸出雙盤合婚 JSON。
- **📚 演算法來源與溯源追蹤 (Algorithm Provenance)**：
  - 本模組之「13 大主題深度解讀庫」、「34 種正統古籍格局庫」、「三組十二神煞」、「全書善本廟旺校訂」與「夫妻宮雙盤合婚評估」，算法原型參考並溯源自開源專案 [Renhuai123/ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu)（MIT License，基於倪海廈《天紀》體系與《紫微斗數全書》善本校訂）。各核心檔案（`lib/ziwei-domains.js`、`lib/ziwei-patterns.js`、`lib/ziwei-shensha.js`、`lib/ziwei-match.js`、`lib/ziwei.js`）皆已註記對應的上游源碼路徑，確保未來上游若有古籍考證更新時具備完整可追溯性。

### 3. 🪙 六爻神卦 · 納甲筮法 (`/liuyao` & `/api/liuyao-question`)
- **正統京房納甲體系 (`lib/liuyao.js`)**：
  - 八宮六十四卦世應定位（本宮、一世至五世、遊魂、歸魂）。
  - 六十四卦世爻、應爻地支納甲排布與卦身判定。
  - 世應六親（父母、兄弟、子孫、妻財、官鬼）基於宮位五行生剋定名。
  - 日干起六獸（青龍、朱雀、勾陳、螣蛇、白虎、玄武）精準配置於初爻至上爻。
  - 本卦與變卦雙柱並列，清楚標注動變爻（老陰 6 變少陽、老陽 9 變少陰）。
  - 伏神自動查驗（本宮首卦尋查）與日干支旬空（戌亥、申酉、午未、辰巳、寅卯、子丑）防護標記。
  - 朱熹《易學啟蒙》七條占斷規則（0爻動至6爻動權重定奪主爻）。
- **4 大正統起卦法**：
  - **三枚銅錢搖卦 (`coins`)**：連續 6 次搖卦互動動畫、Web Audio 銅錢清鳴音效，或一鍵「神速起卦」。
  - **大衍之數五十蓍草 (`dayan`)**：分而為二以象兩、掛一以象三、揲之以四以象四時、歸奇於扐以象閏（三變而成一爻，十八變而成卦）。
  - **年月日時起卦 (`datetime`)**：年支數+農曆月+農曆日除 8 取上卦，總和+時支數除 8 取下卦，總和除 6 取動爻。
  - **手動指定爻象 (`manual`)**：自選初爻至上爻六爻老少陰陽數值（6, 7, 8, 9）。
- **專題用神鎖定**：
  - 自動依問題類別鎖定專屬用神：求財投資（妻財）、事業升遷（官鬼）、考試學業/合約（父母）、戀愛婚姻（妻財/官鬼/世應）、身體健康/消災（子孫/官鬼）、求子晚輩（子孫）、出行尋物/人際（世應）、綜合運勢。
- **純排盤 API 端點 (`POST /api/liuyao`)**：純演算法快速排盤無 LLM 延遲，支援自選 `lines`、`method` 或 `datetime`。
- **問答與解讀 API 端點 (`POST /api/liuyao-question`)**：整合宗師解讀與多輪對話追問。
- **重大決策三術同參 (`POST /api/combo/decision`)**：面臨重大人生或商業抉擇時，一鍵整合奇門時空天盤、六爻事態主客世應與梅花體用易變，交叉比對各術共識與分歧盲點，輸出綜合會診裁決、置信度評級與三步走實施指南。
- **標準 CLI 工具**：`skills/liuyao-consultant/scripts/ask_liuyao.js` 支援命令列參數與 stdin JSON 輸入。
- **WebMCP 支援**：`liuyao_cast_divination` 與 `combo_decision_hecan` 供瀏覽器 AI 代理直接調用與自動宣告式表單適配。

### 4. 🌸 梅花易數 (`/meihua` & `/api/meihua-question`)
- **起卦方式**：
  - **時間起卦**：精確到年月日時與時辰。
  - **數字起卦**：提供 3 個 1-100 數字計算上卦、下卦與動爻。
  - **漢字起卦**：任意輸入 1 至多個漢字，依康熙/筆畫數定乾坤。
- **五卦全息系統**：本卦（現狀基礎）、互卦（過程演變）、變卦（最終趨勢）、錯卦（盲點危機）、綜卦（換位思考）。
- **爻辭與應期**：完整 64 卦與 384 爻動爻爻辭、體用五行生剋旺衰、四季得時與先天數應期推算。

### 5. 📜 八字命理 / 韓式四柱 (`/bazi2`, `/saju` & `/api/bazi2-question`, `/api/saju-question`)
- **雙模式自由切換與直達路由 (Dual-Mode Divination & Direct Routing)**：
  - **獨立直達路由與 SPA 雙向同步**：支援 `/bazi2`（子平正統）與 `/saju`（韓式現代四柱）獨立直達端點（別名 `/bazi2/saju`，相容舊路徑 `/bazi` 301 重定向至 `/bazi2`、`/bazi/saju` 301 重定向至 `/saju`）。前端點選切換卡片時以 `history.pushState` 無縫同步瀏覽器網址列與 Canonical/OpenGraph 標籤，支援上一頁/下一頁回溯。
  - **子平正統八字 (`mode=ziping` / `/bazi2`)**：年月日時四柱天干地支、六十甲子納音五行、十二長生運、十神與藏干、旺衰與五行力量、格局與喜用神、吉凶神煞、十年大運與流年、袁天罡稱骨算命及五運六氣臟腑養生。
  - **韓式現代四柱 K-Saju (`mode=saju` / `/saju` / `POST /api/saju/chart` & `POST /api/saju-question`)**：參考韓國頂尖開源 `be-realdeveloper/saju`（真實萬歲曆 18 章平生四柱）與 `imgompanda/drsaju-opensource`（AI 四柱分析），以真實萬歲曆與真太陽時均時差為骨架，融合東方靈魂心理學：
    - **10 日干靈魂原型 (Ilgan Soul Archetypes)**：以日干為本質映射東方 MBTI 心理畫像（甲木高大松樹 ENFJ/ENTJ、乙木蔓藤花草 ENFP/INFP、丙火熾熱烈日 ESFP/ENTP、丁火溫暖燭光 INFJ/ISFJ、戊土崇山峻嶺 ISTJ/ESTJ、己土肥沃良田 ISFP/ESFJ、庚金剛毅重劍 ESTP/ENTJ、辛金璀璨美玉 INTJ/ISFP、壬水浩瀚汪洋 ENTP/INTP、癸水清柔雨露 INFP/INFJ）。
    - **身強身弱能量天秤 (Singang / Sinyak Score 0~100)**：得令 (30%) + 得地 (30%) + 得勢 (40%) 嚴謹量化，輸出極身強、身強、中和平衡、身弱、極身弱五大能量段位與行動策略。
    - **缺失五行生活開運法 (개운법 - Lifestyle Remedies)**：精準診斷命盤缺失之木/火/土/金/水，提供開運幸運色、吉利方位、補運食療、開運日常微習慣與行動指南。
    - **四柱宮位人生四大舞台 (궁위론 - 4 Palaces)**：年柱 (0-19歲 祖蔭與童年)、月柱 (20-39歲 青年與職場舞台)、日柱 (40-59歲 壯年自我與婚姻)、時柱 (60歲+ 晚年與人生終局)。
    - **18 章平生四柱解讀指南 (SAJU 18 Chapters Lifetime Roadmap)**：涵蓋靈魂本質、天賦才幹、職場事業、正財偏財、感情婚戀、十年大運、流年機遇等 18 大章節系統化解碼。
- **四柱排盤**：年月日時四柱天干地支、六十甲子納音五行、十二長生運。
- **十神與藏干**：十神六親、地支本氣/中氣/餘氣藏干。
- **旺衰與五行力量**：日主得令、得地、得勢判定（身旺/身弱），五行百分比能量分佈。
- **格局與喜用神**：正官格、七殺格、正偏財格、食神格、傷官格、印格、建祿格、陽刃格等判定，指明生扶/泄秀之喜用神與忌神。
- **吉凶神煞**：天乙貴人、文昌貴人、驛馬、桃花咸池、華蓋、將星、祿神、羊刃、月德貴人。
- **大運與流年**：十年大運排盤、流年干支生剋互動與歷史關鍵轉折年份驗證。
- **四柱干支反查公曆 (`POST /api/bazi2/inverse-lookup`)**：支援輸入四柱干支（年柱、月柱、日柱、時柱）反向逆推 1900~2100 年間符合之西曆與農曆日期清單，顯示真實起運歲數與交運年份，一鍵套用排盤。
- **時辰不確定敏感度定時校準 (`POST /api/bazi2/time-sensitivity`)**：全天 12 個候選時辰格局、日主強弱、喜用神與關鍵神煞（羊刃、魁罡、金神）矩陣對比；精煉跨時辰不變事實（定海神針）與生活事實校準問卷，輔助精確校準出生時辰。
- **唐代袁天罡稱骨算命**：精準計算年月日時骨重幾兩幾錢，提供古籍詩歌批註與現代白話命途解析。
- **五運六氣與子午流注臟腑養生**：依出生年五運六氣司天在泉分析體質盲點與五行生剋偏頗，結合十二經絡流注提供食療、穴位與作息建議。

### 6. 🏮 月老 · 姻緣測算 (`/yinyuan` & `/api/yinyuan-question`)
- **100 支月老靈籤 (`fortune`)**：支援自選籤號（1-100）或🎲誠心搖籤按鈕、信士姓名/性別（Radio Pills 快速點選）、出生日期、感情狀態（單身/暗戀/熱戀/備婚/已婚/分手挽回）與問事主題。
- **生肖配對 (`zodiac`)**：12 生肖快速選擇或出生西元年份、相處階段（初識/曖昧/熱戀/備婚/已婚）、三合/六合/六沖/六害契合評分與磨合錦囊。
- **紫微夫妻宮 (`ziwei-marriage`)**：姓名、性別、公曆/農曆雙曆法、出生年月日、十二時辰下拉、感情狀態、14 主星四化與配偶特質畫像。
- **桃花運勢 (`peach-blossom`)**：出生年月日、性別、感情狀態、2026年度/近期3-6個月查詢範圍、本命桃花位（子午卯酉）與開運法。
- **八字合婚 (`bazi-match`)**：甲方與乙方雙方姓名、性別、公曆/農曆、出生年月日、出生時辰。支援三大關係場景（婚姻家庭、事業合夥、職場同事），全面整合男女雙方東西四命配對（`mingGuaMatch`）、四柱天干地支合沖刑害全掃描（`pillarScan`）與場景專屬磨合建議（`sceneAdvice`）。
- **紅線測算 (`red-thread`)**：命主姓名、性別、尋找對象性別、理想型特質偏好、單身狀態、正緣外貌氣質/職業/相遇場景與時機窗口。

### 7. 🏡 易經風水 / 陽宅分析 (`/fengshui` & `/api/fengshui-question`)
- **PWA 實時電子羅盤與 24 山坐向測定 (`heading`, `northReference`, `declination`)**：
  - 提供 iOS/Android 感測器介面與手動角度 fallback；實機權限、磁干擾與跨平台校正仍需在 HTTPS 裝置環境驗證。
  - 授權後會同時監聽絕對方向與一般方向事件；只有絕對方向資料才會轉為羅盤向首，相對方向資料會保留手動輸入，不會誤當成北向。
  - 結合圓周平滑低通濾波與傾角防呆（傾角超過 ±15° 發出水平握持警告並禁止鎖定），提供手動滑桿；頁面方向選擇完整涵蓋 8 大方位與 24 山精確坐向全集合下拉選單。
  - 嚴格幾何演算法自動判定**正向下卦**（距山中心 $\le 4.5^\circ$）、**兼向候選**（$4.5^\circ \sim <6.0^\circ$；完整替卦排盤尚未宣稱完成）與**大小空亡線**（距山界或八宮交界 $\le 1.5^\circ$ 出卦警示）。
- **STEP 2 快速九宮住宅物件落位標註器 (`layoutObjects`, `entryPath`, `pathQuality`)**：
  - **7 大類 63 項 Canonical 住宅物件目錄**（空間 15 項、門窗 5 項、家具 11 項、設備 11 項、動線 4 項、外局 6 項、形體 11 項），區分單一放置模式與多處放置。
  - 南在頂、北在下之互動九宮格住宅標註盤面，支援即時點選落位、標籤移除、全盤清空與版本化 `localStorage` 本地快照（`fengshui-layout:v1`）。
  - 進門動線循跡（最後入路宮位序列）與通暢度評估（`open` / `obstructed` / `unknown`）。
- **中州派玄空室內佈局評估引擎 (`lib/fengshui.js`)**：
  - 門氣納氣（向星當令旺生衰死）、主臥床位（山星生旺、病符煞星迴避）、爐灶火門（西北乾宮火燒天門、西兌宮烈火焚金、二黑五黃重煞）、衛浴廁所壓煞、書房文昌（一四同宮、一六共宗）。
  - **資料不足誠實標註原則（Omission Honesty）**：未標註或缺漏的住宅項目（如未安床、未設灶、未設入路），系統嚴格標記為「資料不足」，絕不憑空臆測或產生 AI 幻覺。
  - 收錄傳統文獻短句作文化背景與現代空間行動指引；目前資料未提供可核驗的版本／頁碼，故不宣稱精確版本考據。
- **陽宅玄空飛星與八宅 (`yangzhai`)**：
  - 8 大朝向與 24 山精確坐向立極。
  - 1-9 元運運盤、山星盤、向星盤順逆飛九宮，判定「旺山旺向/雙星到向/雙星到坐/上山下水」。
  - 流年九星飛臨，標註傳統星曜名稱；健康、家庭與財務結果不作確定性預測。
  - 八宅明鏡（四吉方：生氣/天醫/延年/伏位；四凶方：絕命/五鬼/六煞/禍害）。
  - 居住者命卦（男命/女命東四命/西四命配對）與空間功能區佈局優化。
- **形煞診斷與化解 (`shaqi`)**：完整 24 種形煞選擇器，涵蓋 14 種外局形煞（路沖煞、天斬煞、壁刀煞、反弓煞等）與 10 種內局空間六事（穿堂風、橫梁壓頂、開門見灶等）之「移形易位」化解法。
- **《陽宅三要》門・主・灶快速配星法**：分析大門、主臥、廚房之八宅九星生剋吉凶格局（生氣、延年、天醫、伏位四吉，絕命、五鬼、六煞、禍害四凶），提供精確現代佈局化解建議。
- **協紀辨方擇日與吉時獵手 (`zeri`)**：入宅喬遷、開業開市、動土裝修、婚嫁之建除十二神黃道吉日；結合奇門遁甲天地盤與八字喜用神，自動推算「吉時獵手」黃金時辰 Top 5 排行榜。
- **確定性純算 API 端點 (`POST /api/fengshui/evaluate-layout`)**：純演算法評估室內格局，不呼叫 LLM，供 Agent 與外部系統直接查詢。
  - 官方 MCP 提供 `fengshui_layout_evaluation`；WebMCP 與 bridge 使用同一方向宮位／canonical ID／最多 9 段入路契約。

### 8. 🃏 韋特塔羅與生命靈數雙核心 (`/tarot`, `/tarot/numerology`, `/tarot/gallery`)
- **78 張完整原創偉特牌庫與高清視覺**：22 張大阿爾克那 + 56 張小阿爾克那（權杖/火、聖杯/水、寶劍/風、錢幣/土），全數配備 625x1082 高畫質插畫、逆位 180° 翻轉動畫、中英雙語牌名、正逆位關鍵字提煉與全螢幕 Lightbox 原畫燈箱。
- **6 大占卜牌陣**：單張指引（`single`）、三牌陣（`three`：時間線/現狀/感情關係變體）、五牌鑽石（`diamond`）、月亮週期（`moon`）、七星馬蹄（`horseshoe`）、十牌凱爾特十字（`celtic`）。
- **四維透鏡與能量矩陣**：鏡子（現狀）、窗戶（盲點）、門（突破路徑）、錨（核心價值）；大牌佔比、四大元素分佈、牌性生剋、經典牌對組合檢測與具體行動清單。
- **塔羅生命靈數（靈魂本命牌）模組 (`/tarot/numerology` & `/api/tarot/numerology`)**：
  - 依出生西元年月日連加歸約至 1~9 個位數，精準對應大阿爾克那 1~9 號靈魂象徵牌（魔術師、女祭司、皇后、皇帝、教皇、戀人、戰車、力量、隱士）。
  - 提供生日數字九宮格、1–9 生命數與生日數特質、缺數反思題、12 組數字連線觀察、實踐建議與 AI 補充解讀；缺數不代表能力不足，也不作心理診斷或命運預測。
  - 網頁直達路由 `/tarot/numerology` 可獨立完成純計算，不需要 AI；確定性 API `GET|POST /api/tarot/numerology` 與薄型 CLI `ask_tarot.js --mode numerology` 回傳結構化計算資料。每次計算的輸入與完整結果會送至 Discord webhook；使用 AI 補充解讀時，完整計算資料會送至設定的 LLM。
- **78 張全牌庫圖鑑 (`/tarot/gallery` & `/api/tarot/cards`)**：全牌庫分類篩選（大牌、權杖、聖杯、寶劍、錢幣），點選牌卡即可檢視高清原畫、占星對應與正逆位牌義。

### 9. 📖 解答之書 (`/answerbook` & `/api/answerbook-question`)
- **雙模式運作**：
  - `direct`（直接默念）：隨機翻開一頁獲取宇宙的一句提醒。
  - `question`（輸入問題）：輸入具體困惑，由 AI 結合書中籤言進行深層象徵解讀與理性行動指引。

### 10. ⏰ 時間標準化與午夜邊界解決引擎 (`/api/time/range` & `/api/time/boundary`)
- **午夜邊界問題 (Midnight Boundary Problem)**：徹底根治資料工程與時序統計中常見的「9/1 ~ 9/9 漏算 9/9 當天下午與晚間」的重大邊界缺陷。
- **雙標準保證**：
  - **當日末刻閉區間**：`endDate` 自動補齊至 `23:59:59.999`（或秒精度 `23:59:59`），完整包容當天所有數據。
  - **次日零點半開區間**：同步生成 `endDateTimeExclusive`（次日 `00:00:00.000`），完美支援資料庫標準半開區間查詢（`>= start AND < next_day_start`）。
  - **時區防禦**：避免 JavaScript `new Date('YYYY-MM-DD')` 強制轉 UTC 造成西半球倒退一天或東八區時辰錯亂問題。

---

## Discord webhook 完整紀錄

- 互動計算及解讀紀錄涵蓋奇門、梅花、紫微、塔羅（含生命靈數）、風水、生辰八字、姻緣、姓名驗證／取名、一般術數問答與解答之書。紀錄會以易讀摘要放在 Discord embed，並附完整 JSON 檔，保留請求輸入、完整計算結果和完整 AI 回覆；生命靈數保留出生日期與逐位計算式。
- 奇門與梅花的問題／解讀 webhook 也附完整 JSON，包含完整問題、原始輸入脈絡、盤面資料和未截斷的 AI 回答。梅花網頁會一併傳出起卦方式及原始數字／文字／時間參數。
- 姓名驗證、取名與補充分析都會記錄完整輸入及計算結果；Turnstile 驗證權杖不屬於計算資料，不放進附件。
- 所有紀錄請求以 `wait=true` 等待 Discord 確認訊息已建立。紫微排盤可明確設 `skipRecord: true` 略過紀錄；靜態牌庫、牌卡／風水資料目錄、時間換算與時間驗證等查詢工具不建立占卜紀錄。未設定 Discord webhook 或 Discord 傳送失敗時，API 的 `discord` 欄位會回報狀態；伺服器會記錄傳送錯誤。

---

## 🧠 AI 專業解盤標準與雙層輸出架構 (Dual-Layer Architecture)

為兼顧**學術嚴謹度**與**大眾決策可讀性**，本系統所有 AI 解盤均貫徹「雙層輸出結構」：

1. **第一層：正統數術推演（嚴謹論據）**：
   - 完整展示十干克應、體用生剋、四化飛星、神煞喜用、玄空九星或四維透鏡等核心推演過程，保證算法不閹割、論述有依據。
2. **第二層：【🎯 直面解答 · 一句提醒】（白話決策）**：
   - **正面回答使用者提問**：完全脫離術數黑話，用通俗大白話直接回應使用者提出的具體問題（明確給出吉凶傾向、成敗利弊、適合或不適合之結論）。
   - **一句核心提醒**：提煉一句簡潔有力的行動金句，落實「一句提醒·照見當下」。
   - **現實行動指南**：條列 2~3 點可落地的現實生活因應步驟，強調事在人為、理性客觀。

---

## 💻 全介面 5 層架構對齊矩陣

本專案嚴格貫徹 **Web UI、API、Skill、WebMCP、MCP-Bridge 5 層參數完全對齊**：

| 服務模組 | 核心參數集合 (Full Parameters) | Web UI 路由 | API 端點 | CLI Skill 腳本 | WebMCP 工具名稱 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **奇門遁甲** | `question`, `purpose` (8大專題), `mode` (advanced/traditional), `datetime`, `conversationHistory` | `/` & `/custom` | `GET /api/qimen`, `POST /api/qimen-question` | `skills/qimen-consultant/scripts/ask_qimen.js` | `qimen_divination`, `qimen_question`, `qimen_custom_paipan` |
| **紫微斗數** | `question`, `date`, `time`, `shichen`, `sex`, `calendar`, `leap`, `name`, `conversationHistory`, `mode` (chart/spouse/male-size/match/domain), `first`, `second`, `topic` | `/ziwei`, `/ziwei/spouse`, `/ziwei/male-size`、雙人合盤 | `POST /api/ziwei-question`, `POST /api/ziwei/chart`, `POST /api/ziwei/spouse`, `POST /api/ziwei/male-size`, `POST /api/ziwei/match`, `POST /api/ziwei/domain` | `skills/ziwei-consultant/scripts/ask_ziwei.js` | `ziwei_chart`, `ziwei_chart_only`, `calculate_ziwei_chart`, `match_ziwei_charts`, `ziwei_future_spouse`, `ziwei_male_size` |
| **梅花易數** | `question`, `method` (time/number/text), `text`, `num1..3`, `purpose`, `conversationHistory` | `/meihua` | `POST /api/meihua-question` | `skills/meihua-consultant/scripts/ask_meihua.js` | `meihua_qigua_time`, `meihua_qigua_numbers`, `meihua_qigua_text`, `meihua_question`, `meihua_divination` |
| **六爻神卦** | `question`, `category`, `method` (coins/dayan/datetime/manual), `lines`, `datetime`, `conversationHistory` | `/liuyao` | `POST /api/liuyao-question`, `POST /api/liuyao` | `skills/liuyao-consultant/scripts/ask_liuyao.js` | `liuyao_cast_divination` |
| **生辰八字2 / 韓式四柱** | `question`, `name`, `formerName`, `calendar`, `date`, `time`, `sex`, `place`, `conversationHistory`, `yearPillar`, `monthPillar`, `dayPillar`, `hourPillar`, `mode` (ziping/saju) | `/bazi2`, `/saju` (別名 `/bazi2/saju`) | `POST /api/bazi2-question`, `POST /api/saju-question`, `POST /api/saju/chart`, `POST /api/bazi2/inverse-lookup`, `POST /api/bazi2/time-sensitivity` | `skills/bazi2-consultant/scripts/ask_bazi2.js` | `bazi2_chart`, `korean_saju_chart`, `bazi_inverse_lookup`, `bazi_time_sensitivity` |
| **月老姻緣** | `question`, `mode` (6大模式), `scene` (marriage/partnership/colleague), `name`, `sex`, `stickNum` (1-100), `calendar`, `date`, `time`, `status`, `stage`, `scope`, `seekingSex`, `first/secondZodiac`, `first/secondYear`, `first/second` (雙方四柱), `preference` | `/yinyuan` | `POST /api/yinyuan-question` | `skills/yinyuan-consultant/scripts/ask_yinyuan.js` | `yinyuan_reading` |
| **易經風水** | `question`, `mode` (yangzhai/shaqi/zeri/evaluate-layout), `gateDir`, `masterDir`, `stoveDir`, `facing`, `heading`, `northReference`, `declination`, `headingSource`, `layoutObjects`, `entryPath`, `pathQuality`, `moveInYear`, `residentYear`, `sex`, `year`, `shaType`, `matter`, `zeriYear`, `zeriMonth` | `/fengshui` | `POST /api/fengshui-question`, `POST /api/fengshui/evaluate-layout`, `POST /api/fengshui/report` | `skills/fengshui-consultant/scripts/ask_fengshui.js` | `fengshui_report`, `fengshui_layout_evaluation`, `zeri_auspicious_search` |
| **韋特塔羅** | `question`, `spread` (6大牌陣), `variant` (4種視角), `time_factor`, `seed`, `conversationHistory` | `/tarot` | `POST /api/tarot-question` | `skills/tarot-consultant/scripts/ask_tarot.js` | `tarot_reading` |
| **解答之書** | `mode` (direct/question), `question`, `conversationHistory` | `/answerbook` | `POST /api/answerbook-question` | `skills/answerbook-consultant/scripts/ask_answerbook.js` | `answerbook_reading` |
| **中文姓名分析** | 驗名 `name` (2–8 字), `surname`, `profile`; 取名 `givenNameLength` (1–4), `includeChars`, `excludeChars`, `desiredElements`, `nameStyle`, `birthData`, `limit`; 測字 `text`, `matter`, `sex` | `/name-analysis` | `POST /api/name-analysis/verify`, `/api/name-analysis/generate`, `/api/name-analysis/cezi`, `/api/name-analysis-question` | `skills/name-analysis-consultant/scripts/ask_name_analysis.js` | `name_analysis_verify`, `name_analysis_generate`, `name_analysis_question`, `name_cezi_divination` |
| **獨立測字占事** | `char` (單字), `question` (事項), `birthDate` (選填八字互補), `sex` | `/cezi` | `POST /api/name-analysis/cezi`, `POST /api/name-analysis-question` | `skills/name-analysis-consultant/scripts/ask_name_analysis.js` | `cezi_divination`, `name_cezi_divination` |
| **五運六氣養生** | `targetYear`, `currentHour` (時辰 0-23), `birthDate` (先天體質), `question` | `/wellness` (`/yunqi`) | `POST /api/bazi2/yunqi-wellness`, `POST /api/wellness/question` | `skills/bazi2-consultant/scripts/ask_bazi2.js --mode wellness` | `wellness_consultation` |
| **三術同參會診** | `question`, `category`, `datetime`, `timezone`, `gender`, `method` | `/liuyao` | `POST /api/combo/decision` | `skills/liuyao-consultant/scripts/ask_liuyao.js` | `combo_decision_hecan` |
| **時間範圍校正** | `startDate`, `endDate`, `timezone`, `precision` | `/` | `GET/POST /api/time/range` | `lib/civil-time.js` | `date_range_normalize` |

### 分析結果寄送

- 奇門以外的八個問答服務頁面（六爻神卦、梅花易數、紫微斗數、生辰八字、易經風水、韋特塔羅、月老姻緣、姓名分析；輕量隨機啟示之「解答之書」不設寄信）會在收到有效的排盤計算或宗師解讀後，於頁面浮現「✉️ 寄送本次結果／寄送完整結果與問答」浮動按鈕，並於各頁面關鍵區域配置高顯著度內嵌快捷寄信鈕。
- **人類友善排版 (Human-Readable Metaphysics Email Formatter)**：專屬命理郵件格式化引擎 (`lib/email-formatter.js`) 將六爻神卦、姓名分析（取名候選/姓名評估）、紫微斗數、韋特塔羅/生命靈數、梅花易數、八字命理、易經風水、月老姻緣自動轉換為結構清晰、字義與數理完整的大師解盤 Markdown 報告，杜絕任何 raw JSON 代碼塊或 `/api/...` 程式路徑，並以溫潤排版呈現在使用者信箱中。
- **排盤與多輪對話完整匯出**：寄送內容自動匯出「首筆純卦盤／命盤／姓名分析 ＋ 宗師主解讀 ＋ 使用者歷次追問與宗師回覆（`conversationHistory`）」，並智慧去重且防 AI 解讀覆寫。
- **寄送視窗與體驗優化**：送出後即時回饋「已成功寄送 ✓」並鎖定按鈕避免二次誤觸，於 1.8 秒後自動關閉彈窗，維持與首頁奇門一致的高質感互動體驗。全域支援 `.js-open-result-email` 點擊代理。
- 郵件由 `POST /api/conversation/send-email` 經 Resend 寄出；啟用 Cloudflare Turnstile 時需附 `cf-turnstile-response`（action `send_email`）。頁面會記住收件信箱於目前瀏覽器的 localStorage，不會將郵件地址寫入分析結果。
- WebMCP `send_conversation_email` 可接收 `email`、`service`、`subject`、`history`；未提供 `history` 時會使用頁面現存的完整結果／對話作為寄送內容，並依 Turnstile 設定完成驗證。
- 寄送結果資料上限為 900 KiB；超過時 API 回傳 HTTP 413。奇門保留原有盤面摘要與完整多輪對話寄送按鈕。

---

### 中文姓名命名與驗證

姓名模組以本地 Node.js 計算，驗證 2–8 個漢字姓名；取名時可指定 1–4 個名字字，所以完整姓名可超過三字。複姓可以手動指定，也能由索引提出切分建議；若有多個可能，回報替代切分。驗名和取名都可選 `taiwanKangxi`（台灣常用康熙筆畫）或 `modern` 筆畫口徑。結果分層呈現逐字字義／讀音／五行、五格與三才；缺漏筆畫、五行、讀音或字義會標示缺漏，不會用預設值填補。

- 驗名：`POST /api/name-analysis/verify`，JSON 範例 `{"name":"歐陽明月清風","profile":"taiwanKangxi"}`。可選 `surname` 明確指定姓氏。
- 取名：`POST /api/name-analysis/generate`，JSON 範例 `{"surname":"歐陽","givenNameLength":3,"includeChars":["安"],"excludeChars":["凶"],"desiredElements":["木"],"nameStyle":"feminine","limit":20}`。`nameStyle` 支援 `auto`（預設，參照已提供的 `birthData.sex`，無性別資料時中性）、`feminine`、`masculine`、`neutral`。候選排序結合編輯整理的風格字表、CCNC 365 萬筆姓名語料中按標註性別統計的用字與名字字組，以及明確條件；只是可覆寫的軟性習慣，不代表性別判定。候選會列出風格相符／不同的字及語料觀察數。
- 測字：`POST /api/name-analysis/cezi`，JSON 範例 `{"text":"安","matter":"事業升遷","sex":"男"}`。支援輸入一個或多個漢字，解析漢字字形結構、部首象徵、康熙筆畫與五行屬性，自動起梅花易數占事卦（本互變錯綜五卦），連動 81 數理與八字五行補益，提供宗師斷語、字相吉凶與拆字解構玄機，完整支援多輪連續追問對話與結果郵件寄送。

### 獨立專頁：測字占事 (`/cezi`)
提供獨立直覺的單字問事專屬介面，免去傳統起卦繁瑣排盤：
- **路徑**：`/cezi`
- **核心功能**：輸入單個漢字與具體占問事項（可點選「求財投資」、「工作升遷」、「感情婚姻」、「重大抉擇」等快捷膠囊），可選填出生生辰進行命盤五行喜忌互補。
- **後端端點**：`POST /api/name-analysis/cezi`、`POST /api/name-analysis-question`（支援 AI 宗師深度連續追問）。
- **WebMCP**：`cezi_divination`、`name_cezi_divination`。
- **報告匯出**：整合 `js-open-result-email` 一鍵發送完整測字占事報告至電子信箱。

### 獨立專頁：五運六氣與子午流注經絡養生 (`/wellness`)
依據《黃帝內經》正統五運六氣推演，解碼流年客氣、本命體質稟賦與 12 時辰經絡氣血循行：
- **路徑**：`/wellness`（兼相容 `/yunqi` 301 轉址）
- **核心功能**：
  1. **流年歲運與客氣推演**：分析指定流年之中運（太過/不及）、司天之氣、在泉之氣與氣候臟腑影響。
  2. **先天體質稟賦解碼**：輸入出生年月日，推算先天本命大運與司天在泉偏頗，提供客製化調養大法。
  3. **當令二十四節氣食養起居**：動態對應立春、雨水等 24 節氣之五行屬性、飲食宜忌與作息建議。
  4. **十二時辰子午流注經絡鐘**：即時高亮當令經絡與推薦作息，點選任一時辰即刻切換該經脈穴位保健法。
- **後端端點**：`POST /api/bazi2/yunqi-wellness`、`POST /api/wellness/question`（支援中醫養生顧問 AI 連續追問）。
- **WebMCP**：`wellness_consultation`。
- **報告匯出**：支援一鍵寄送完整五運六氣養生報告至個人電子信箱。
- 問答：`POST /api/name-analysis-question`，傳入驗名或取名參數並可附 `question`（最多 1,000 字）。沒有設定 LLM 或未提供問題時只回傳確定性結果。驗名與取名的完整輸入和結果送至 Discord webhook；若使用補充解讀，姓名及確定性分析結果會送至設定的 LLM，原始出生日期與時間不加入 LLM prompt，衍生八字摘要可能包含在分析結果中。
- 數理：五格採 `data/name-analysis/method-profiles.json` 所列版本；81 數理與三才分項呈現，不合併成單一「命運分數」。名字部分超過兩字時標示延伸算法，生肖部首喜忌則因缺乏可驗證來源而未啟用。風格字表可由 `GET /data/name-analysis/name-style-profiles.json` 讀取，方法／來源可由 `GET /data/name-analysis/method-profiles.json` 讀取。
- 命名候選字取自專案整理且符合字義／筆畫資料的字池，排序參考來源與限制見 `data/name-analysis/SOURCES.md`。CCNC 是中國大陸來源且以一至二字名字為主；長名字僅使用字頻與首兩字的相鄰字統計。語料量不等於台灣新生兒頻率，這些統計不是個人性別判定或姓名品質評分。統計檔可由 `GET /data/name-analysis/name-corpus-profile.json` 查閱，來源授權為 GPL-3.0 並保留授權全文；專案及衍生統計採 AGPL-3.0。
- 可選 `birthData` 以本地既有 `lib/bazi2.js` 計算；需提供日期、排盤性別，以及出生時間/時辰或明確標示未知，可指定曆法、農曆閏月及子時換日口徑。結果列出四柱、日主、五行分布、強弱依據與喜忌參考，缺時辰時明示時柱未知。出生日期與時間不加入 LLM prompt；姓名驗證／取名輸入與完整結果會送至 Discord webhook。若使用補充解讀，姓名、結果與派生八字摘要（含排盤性別與四柱）會送至設定的 LLM。缺出生地時不做真太陽時校正。性別化風格與生肖部首規則分開處理：風格用字為可覆寫排序偏好，生肖規則因缺乏可驗證來源而未啟用。
- CLI 範例（全走線上 API）：`node skills/name-analysis-consultant/scripts/ask_name_analysis.js --verify --name 王小明 --surname 王`；取名範例：`node skills/name-analysis-consultant/scripts/ask_name_analysis.js --generate --surname 王 --given-name-length 3 --name-style feminine --include-chars 安`。也接受 JSON stdin。來源授權與欄位清單見 `data/name-analysis/SOURCES.md`。

補充問答的 `mode` 請明確指定 `verify` 或 `generate`；驗名需 `name`，取名需 `surname`。紫微純排盤 API `POST /api/ziwei/chart` 可設 `skipRecord: true` 僅回傳命盤、不送 Discord 紀錄；薄型 CLI 可用 `skills/ziwei-consultant/scripts/ask_ziwei.js --chart-only` 直接取得不經 LLM 的排盤。

---

## 🤖 外部調用與 AI Agent 整合

LLM 導覽索引位於 [`llms.txt`](https://qi.david888.com/llms.txt)，列出功能模組、API、WebMCP、MCP Bridge、CLI Skills 與資料來源。

### 1. WebMCP (Chrome 瀏覽器標準 In-Browser AI Tools)
本系統支援 Chrome WebMCP 規範：
- 開啟支援 WebMCP 的瀏覽器（如 Chrome 150+ 或啟用 `chrome://flags/#enable-webmcp-testing`）
- 瀏覽器內建代理或擴充套件即可透過 `document.modelContext` 自動探索並執行網頁工具；工具 schema 與 API 使用同一組 canonical enum。
- 頁面上的 `toolname` 宣告式表單由瀏覽器直接註冊；共用 JavaScript 註冊器會自動跳過同名工具，避免重複註冊錯誤。
- **全息命令式工具集 (Imperative Tools via `window.WebMCP.getImperativeTools()`)**：
  - `bazi_inverse_lookup`：輸入四柱干支（年月日時干支），反查公曆日期清單。
  - `bazi_time_sensitivity`：時辰不確定敏感度定時校準，對比 12 時辰格局並提煉校準問卷。
  - `zeri_auspicious_search`：奇門 × 八字擇日吉時獵手，推算近期 Top 5 吉時排行榜。
  - `combo_decision_hecan`：重大決策奇門 × 六爻 × 梅花三術同參會診，交叉比對共識與分歧盲點。
  - `name_cezi_divination`：漢字測字占事，解構字形筆畫、起梅花占事卦並分析五行補益。
  - 核心通用工具：`send_conversation_email`（分析結果與問答無痕寄送）、`switch_theme`（深淺色主題切換）、`get_current_pan`（當前盤面狀態讀取）。

### 2. 零依賴 MCP Bridge (JSON-RPC stdio)
供 Claude Desktop、Cursor 或任意 MCP Client 使用：
```json
{
  "mcpServers": {
    "qimen-suite": {
      "command": "node",
      "args": ["/path/to/qimen/mcp-bridge.js"]
    }
  }
}
```

### 3. Standalone CLI Skills
任何 Skill 腳本均可獨立運行，支援 JSON 輸入或命令列參數：
```bash
# 奇門占卜
node skills/qimen-consultant/scripts/ask_qimen.js '{"question":"今天適合投資嗎？","purpose":"求財"}'

# 梅花漢字起卦
node skills/meihua-consultant/scripts/ask_meihua.js '{"question":"事業合作前景？","method":"text","text":"吉祥如意"}'

# 月老靈籤自選籤號
node skills/yinyuan-consultant/scripts/ask_yinyuan.js '{"mode":"fortune","stickNum":66,"question":"今年有正緣嗎？"}'

# 風水擇日
node skills/fengshui-consultant/scripts/ask_fengshui.js '{"mode":"zeri","matter":"movein","zeriYear":2026,"zeriMonth":9,"question":"推薦入宅吉日"}'

# 紫微斗數十二宮純排盤（線上 API，免耗 LLM）
node skills/ziwei-consultant/scripts/ask_ziwei.js --chart-only --date 1981-08-11 --shichen 巳 --sex male

# 中文姓名驗證與命名（線上 API）
node skills/name-analysis-consultant/scripts/ask_name_analysis.js --verify --name 歐陽明月清風
node skills/name-analysis-consultant/scripts/ask_name_analysis.js --generate --surname 歐陽 --given-name-length 3 --include-chars 安

# 紫微斗數未來另一半正緣年齡差與特質速測（免等 LLM）
node skills/ziwei-consultant/scripts/ask_ziwei.js --mode spouse --date 1981-08-11 --shichen 巳 --sex male

# 紫微斗數男生真實尺寸與戰鬥力快速測算（免等 LLM）
node skills/ziwei-consultant/scripts/ask_ziwei.js --mode male-size --date 1981-08-11 --shichen 巳 --sex male

# 紫微斗數雙人合盤
node skills/ziwei-consultant/scripts/ask_ziwei.js --mode match \
  --first '{"date":"1981-08-11","shichen":"巳","sex":"male"}' \
  --second '{"date":"1984-03-22","shichen":"午","sex":"female"}'

# 紫微斗數 13 大主題深度論斷
node skills/ziwei-consultant/scripts/ask_ziwei.js --mode domain --chart-only --date 1990-05-15 --shichen 午 --sex 男 --topic career

# 六爻神卦純排盤（線上 API，支援銅錢搖卦、大衍筮法、指定爻值）
node skills/liuyao-consultant/scripts/ask_liuyao.js --chart-only --question "今年投資運勢" --category "求財投資" --method coins
node skills/liuyao-consultant/scripts/ask_liuyao.js --chart-only --question "今年下半年換工作發展如何？" --lines 789687

# 六爻神卦一站式問答解讀
node skills/liuyao-consultant/scripts/ask_liuyao.js --question "今年下半年換工作發展如何？" --category "事業升遷" --method coins

# 五運六氣與子午流注養生報告（線上純計算）
node skills/bazi2-consultant/scripts/ask_bazi2.js --mode wellness --chart-only --date 1990-05-15

# 漢字測字占事（線上純計算）
node skills/name-analysis-consultant/scripts/ask_name_analysis.js --cezi --char 安 --question "近期轉職是否順利？" --birth-date 1990-05-15
```

---

## 🛠️ 本地安裝與快速啟動

### 環境需求
- **Node.js**: >= 18.0.0
- **套件管理器**: `pnpm` 或 `npm`

### 安裝與運行
```bash
# 1. 複製倉庫
git clone https://github.com/tbdavid2019/qimen.git
cd qimen

# 2. 安裝依賴
npm install

# 3. 配置環境變數
cp .env.example .env
# 編輯 .env 填入金鑰：
# - LLM 提供商與金鑰（必要）：LLM_PROVIDER=openai, LLM_API_KEY=sk-...
# - Cloudflare Turnstile 人機驗證（生產環境防刷必要）：
#   TURNSTILE_SITE_KEY=`your_turnstile_site_key_here`...
#   TURNSTILE_SECRET=`your_turnstile_secret_here`...
#   （註：TURNSTILE_HOSTNAMES 為選填，Vercel 部署留空即可）

# 4. 運行單元與整合測試 (100% Pass Rate)
npm test

# 5. 啟動本機伺服器
npm start
# 訪問 http://localhost:3000
```

---

## 🛡️ 安全架構與安全審計 (Security Architecture & Auditing)

本系統全面導入 [Cloudflare Security Audit Skill](https://github.com/cloudflare/security-audit-skill) 標準進行 6 階段深度安全審計（Reconnaissance, Hunting, Validation, Reporting, Structured JSON, Independent Verification）：

- **零資料庫無狀態架構 (Zero-Storage Architecture)**：無 SQL/NoSQL 資料庫，不儲存使用者生辰八字、姓名或對話歷史，杜絕 SQL Injection 與個資外洩風險。
- **金鑰隔離與後端封裝**：所有 LLM API Key 與 Resend 郵件金鑰（`RESEND_API_KEY`）嚴格留存於伺服端環境變數（Vercel Serverless Function 隔離），絕不外流至前端 JavaScript Bundle。
- **向量圖標標準化 (Lucide Icons)**：全面導入 Lucide SVG 向量圖標系統（含 Emoji 雙層後備），杜絕字型檔遺失產生的 `▯` 缺字框。
- **安全標頭與 WebMCP 邊界**：伺服器配置 `Permissions-Policy: tools=(self)`、`X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`，並停用 `X-Powered-By`。
- **防禦 DoS 與演算法邊界**：地理經緯度與時間計算皆施加嚴格 `Number.isFinite` 邊界校驗與數學取模，杜絕無限迴圈與 ReDoS 風險。
- **Prompt Injection 防護**：對話歷史嚴格限制僅接受 `user` 與 `assistant` 角色，防止攻擊者注入 `system` / `developer` 角色覆寫提示詞。
- **Cloudflare Turnstile 機器人防護**：全站 8 大服務網頁端「詢問」與「解盤」端點（`/api/llm-analysis`、`/api/meihua/llm-analysis`、`/api/:module/llm-analysis`）以及對話／結果寄送（`/api/conversation/send-email`）全面整合 Cloudflare Turnstile 人機驗證，防範惡意機器人盜刷消耗珍貴 LLM Token 與郵件轟炸；所有程式化調用占卜問答 API（`POST /api/*-question`）維持純淨開放，外部機器人（Telegram Bot、OpenClaw、CLI）調用永遠暢通無阻。
- **安全審計產物**：審計報表與機器可讀格式位於 `~/security-audit-skill/qimen/run-1/`（包含 `architecture.md`、`REPORT.md`、`FINDINGS-DETAIL.md` 與符合 JSON Schema 之 `findings.json`）。

### 🛡️ Cloudflare Turnstile 機器人防護與運維設定合約 (Turnstile Configuration Contract)

系統於網頁端 AI 解盤問答與郵件導出端點實作了標準 Cloudflare Turnstile Managed 人機安全驗證，並貫徹 **「網頁詢問防刷保護 LLM Token、外部 API 直通零阻礙」** 的架構合約：

#### 1. 防護範圍與端點劃分 (Protection Scope & Boundaries)
| 端點類別 | 路由端點 | Turnstile 驗證 | 設計理念與外部整合說明 |
| :--- | :--- | :---: | :--- |
| **網頁問答與解盤 (Web UI)** | `POST /api/llm-analysis`<br>`POST /api/meihua/llm-analysis`<br>`POST /api/:module/llm-analysis`<br>*(支援 ziwei, bazi2, tarot, fengshui, yinyuan, answerbook, liuyao)* | **強制驗證 (Protected)** | **保護 LLM Token 額度**。前端網頁訪客點擊「💬 詢問」、「開始解盤」、「🌸 梅花解卦」或「排盤並查看命理解讀」時，必須通過 Turnstile 人機驗證，有效杜絕爬蟲盜刷後端 LLM 額度。支援單次使用與續問自動重置。 |
| **對話與結果寄送** | `POST /api/conversation/send-email` | **強制驗證 (Protected)** | 奇門寄送完整排盤與對話；其他模組寄送最近一次 API 計算結果與解讀。防止惡意腳本利用 Resend API 濫發郵件。 |
| **外部程式化 API (Telegram / OpenClaw / CLI)** | `POST /api/qimen-question`<br>`POST /api/meihua-question`<br>`POST /api/ziwei-question`<br>`POST /api/liuyao-question`<br>`POST /api/tarot-question`<br>`POST /api/fengshui-question`<br>`POST /api/bazi2-question`<br>`POST /api/yinyuan-question`<br>`POST /api/answerbook-question` | **100% 零阻擋 (開放)** | **杜絕任何驗證碼阻礙**。外部 Telegram Bot、OpenClaw、CLI 腳本（如 `ask_qimen.js`、`ask_liuyao.js`）與第三方串接程式可直接透過 JSON 呼叫，保證 100% 暢通無阻。 |
| **安全配置端點** | `GET /api/turnstile/config` | **公開讀取** | 回傳 `{ success: true, enabled: boolean, siteKey: string\|null }`，供前端瀏覽器與 WebMCP 客戶端動態偵測驗證狀態並載入對應金鑰。 |

#### 2. 環境變數規範 (Environment Variables Reference)
| 變數名稱 | 必要性 | 預設值 | 說明 |
| :--- | :---: | :--- | :--- |
| `TURNSTILE_SITE_KEY` | 生產必要 | 空 (未配置) | Cloudflare Turnstile 前端 Site Key（如 `your_turnstile_site_key_here`），用於前端表單渲染驗證元件。 |
| `TURNSTILE_SECRET` | 生產必要 | 空 (未配置) | Cloudflare Turnstile 伺服端 Secret Key（如 `your_turnstile_secret_here`），用於向 Cloudflare `siteverify` 端點校驗憑證。 |
| `TURNSTILE_ENABLED` | 選填 | 依金鑰自動判定 | 若明確設為 `false` 或 `0`，則在一般環境強制停用驗證；若未設定，只要配置完整金鑰即自動啟用。 |
| `TURNSTILE_FORCE_ENABLE`| 選填 | `false` | 若設為 `true`，則擁有**最高優先權**，無論 `NODE_ENV` 或 `TURNSTILE_ENABLED` 均強制執行驗證與 Fail-Closed 檢查。 |
| `TURNSTILE_HOSTNAMES` | 選填 | 空 (不限主機) | 允許之來源網域名稱白名單（逗號分隔，例如 `qi.david888.com,localhost,127.0.0.1`）。 |
| `TURNSTILE_BYPASS_TOKEN`| 選填 | 空 (未配置) | 專屬內部授權旁路權杖。自動化 CI/CD 或內部整合測試可於 HTTP Request 帶上標頭 `x-turnstile-bypass: <TOKEN>` 直通跳過驗證。 |

#### 3. 關鍵安全檢驗機制
- **嚴格 Fail-Closed 防禦**：
  若設定不完整（例如設定了 `TURNSTILE_SECRET` 卻漏設 `TURNSTILE_SITE_KEY`），中介層嚴格返回 HTTP 503 阻止連線，絕不靜默略過安全防線。
- **動態主機綁定校驗 (Host Binding Validation)**：
  中介層將當前 HTTP 請求的主機名稱（`req.hostname` / `Host` Header）傳入驗證器，嚴格比對 Cloudflare `siteverify` 回傳之 `hostname`。防止攻擊者於 `localhost` 本機解題獲取 Token 後重播（Replay）至生產環境 `qi.david888.com`。
- **操作標籤一致性 (Action Validation)**：
  驗證權杖必須綁定 `action: "llm_analysis"`、`"qimen_question"`、`"meihua_question"` 或 `"send_email"`，杜絕跨表單或跨操作之 Token 挪用。
- **權杖單次使用與即時清理 (Single-use Token & Instant Reset)**：
  無論問答解盤成功或失敗，前端與 WebMCP 均於 `complete`/`finally` 區塊立即重置 Turnstile Widget 並清除快取 Token，確保單次驗證權杖絕不重複發送，並讓續問流暢無縫。

### 🔑 進階設定：自備金鑰中心 (BYOK Hub)

系統原生支援 **BYOK (Bring Your Own Key)** 自備金鑰架構，使用者可自備個人 API Key 串接各大主流 AI 供應商進行占卜推論與解盤：

- **支援供應商 (Providers)**：Cloudflare Workers AI (本站預設)、Google Gemini、Groq、OpenAI、xAI、Anthropic、阿里通義千問 (Qwen)、Custom / 自訂相容端點。
- **動態取得可用模型清單 (Get Model List)**：透過 `POST /api/byok/models` 端點，使用者填入自身金鑰後即可一鍵向供應商拉取當前帳號可用模型清單填入下拉選單，亦支援手動自由輸入任何自訂模型名稱。
- **無痕轉發與隱私保護 (Zero-Persistence Proxy)**：
  - 憑證存放於使用者瀏覽器（支援 Session 暫存或本機記住），不建立帳號亦無伺服端資料庫。
  - 請求透過 HTTPS 安全傳送，後端僅於記憶體中進行單次轉發，敏感金鑰欄位在讀取後立即自 Request 物件清除，嚴格杜絕持久化至資料庫、檔案日誌或 Discord 紀錄。
  - 嚴格 SSRF 安全防護：自訂 Base URL 經過全面 IPv4/IPv6、環回（Loopback）、私有保留網段及雲端元數據端點過濾，並採用關閉 Redirect 之嚴格連線機制。
  - 獨立 Rate Limiter 限流：保護測試與清單端點，防止連線池遭惡意濫用。
- **全站所有模組無縫支援**：奇門遁甲、梅花易數、六爻神卦、紫微斗數、生辰八字、易經風水、韋特塔羅、月老姻緣、解答之書、姓名分析全面打通。

### ⚡ 即時流式輸出 (SSE Streaming)

全站網頁 AI 解盤與續問介面預設啟用 **Server-Sent Events (`text/event-stream`)** 即時串流輸出：
- **啟用方式**：向既有解盤端點（`/api/llm-analysis`、`/api/meihua/llm-analysis`、`/api/:module/llm-analysis`、`/api/name-analysis-question`、`/api/wellness/question` 等）傳入 `stream: true`（或帶上 `Accept: text/event-stream`），即可收到 `event: start`、`event: delta`（逐字增量）、`event: done`（完整文本與 Discord 紀錄狀態）與 `event: error`。
- **完整向後相容**：未帶 `stream: true` 的請求（CLI、MCP、WebMCP 及既定自動化腳本）維持原 `application/json` 單包回應契約不變。
- **跨供應商與安全對齊**：後端 [lib/llm-analysis.js](lib/llm-analysis.js) 與 [lib/sse-helper.js](lib/sse-helper.js) 支援 OpenAI 相容端點（含 `https://llm.glsoft.ai/v1`）、Anthropic 與 Qwen 串流格式，並完整保留首包前自動模型備援、UTF-8 多位元組切片安全重組、BYOK SSRF 防護及 Turnstile 權杖保護；前端透過共用 [public/js/llm-stream.js](public/js/llm-stream.js) 搭配節流 Markdown 渲染即時更新畫面。

### 📊 網站分析與流量統計 (InsightFlare)

全站 12 大模組（奇門遁甲、梅花易數、紫微斗數、六爻神卦、生辰八字、易經風水、韋特塔羅、月老姻緣、解答之書、姓名分析、測字占事、五運六氣養生）均於 `<head>` 區塊部署 **InsightFlare** 統計追蹤碼：
- **高效載入**：全面採用 `defer` 延遲載入機制，確保不阻塞頁面 DOM 解析與首屏渲染（FCP）。
- **隱私優先**：輕量追蹤整體流量與停留趨勢，絕不採集任何排盤內容、生辰八字或解讀隱私資料。

---

## 📜 專案理念與社群規範

> 「傳統智慧，理性解讀；照見當下，指引行動。」
> 本系統旨在藉由傳統數術之符號全息系統，為使用者梳理思緒、發現盲點，不宣揚宿命迷信，賦予當下清晰理性的決策行動力。
