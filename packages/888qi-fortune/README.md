# 888qi-fortune

Official lightweight CLI installer for **333 一句提醒·照見當下** (`https://qi.david888.com`) — an **online API-first** Traditional Chinese metaphysics & divination **AI Agent Skills** suite supporting **Antigravity**, **Claude Code**, **OpenAI Codex**, **Gemini CLI**, **Cursor**, **OpenCode**, and **`.agents/skills`**.

> **Online Single Source of Truth (v2.0+)**: Starting in `2.0.0`, `888qi-fortune` bundles ONLY lightweight `SKILL.md` specifications and zero-dependency thin HTTP caller scripts (`scripts/ask_*.js`). All divination calculations execute on `https://qi.david888.com` so algorithm fixes and upgrades take effect immediately for every client with zero stale offline calculation code.

---

## Install & Update

```bash
# Install globally across all detected AI agents
npx --yes 888qi-fortune install --global -y

# Install into specific agents or every supported agent directory
npx --yes 888qi-fortune install --agent antigravity,claude,gemini --yes
npx --yes 888qi-fortune install --agent all -y

# Install into current project workspace (.agent/skills, .agents/skills, .claude/skills, etc.)
npx --yes 888qi-fortune install --project -y

# Update to latest skills across all registered targets
npx --yes 888qi-fortune@latest update

# Stale-aware fast update check (recommended for SKILL.md pre-flight hooks)
npx --yes 888qi-fortune@latest update --if-stale

# Inspect installed targets and version
npx --yes 888qi-fortune status

# Remove installed skills
npx --yes 888qi-fortune uninstall
```

---

## Included Skills (All Online API-First)

| Skill ID | 領域 | 線上薄型 HTTP 腳本 (`scripts/`) |
| :--- | :--- | :--- |
| `fortune-router` | 意圖路由總表 | —（引導精準分流至單一主技能） |
| `qimen-consultant` | 奇門遁甲 | `ask_qimen.js` |
| `ziwei-consultant` | 紫微斗數 | `ask_ziwei.js` |
| `bazi2-consultant` | 八字命理 / K-Saju / 五運六氣養生 | `ask_bazi2.js` |
| `liuyao-consultant` | 六爻神卦 / 三卜合參 | `ask_liuyao.js` |
| `meihua-consultant` | 梅花易數 | `ask_meihua.js` |
| `fengshui-consultant` | 易經風水 / 擇日吉時 | `ask_fengshui.js` |
| `tarot-consultant` | 韋特塔羅 / 生命靈數 | `ask_tarot.js` |
| `yinyuan-consultant` | 月老姻緣 | `ask_yinyuan.js` |
| `name-analysis-consultant` | 姓名分析 / 漢字測字 | `ask_name_analysis.js` |
| `answerbook-consultant` | 解答之書 | `ask_answerbook.js` |

---

## Environment Variables

| Variable | Purpose | Default |
| :--- | :--- | :--- |
| `QIMEN_API_BASE_URL` | Override online API host for `ask_*.js` scripts | `https://qi.david888.com` |
| `QIMEN_FORTUNE_HOME` / `FORTUNE_HOME` | Override local state directory | `~/.888qi-fortune` |
