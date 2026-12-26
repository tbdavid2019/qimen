(() => {
  const form = document.getElementById('nameForm');
  if (!form) return;

  let mode = 'verify';
  let lastRequest = {};
  let nameEpoch = 0;
  let activeNameController = null;
  let isNameQuestionRunning = false;
  let turnstileConfig = null;
  let turnstileWidgetId = null;
  let turnstileToken = '';
  let turnstileLoadPromise = null;

  const byId = (id) => document.getElementById(id);
  const status = byId('nameStatus');
  const results = byId('nameResults');
  const llmEnabled = document.body.dataset.llmEnabled === 'true';
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  function birthData() {
    const date = byId('birthDate').value;
    if (!date) return undefined;
    const time = byId('birthTime').value;
    return {
      date,
      sex: byId('birthSex').value,
      calendar: byId('birthCalendar').value,
      time: time || undefined,
      leap: byId('birthCalendar').value === 'lunar' && byId('birthLeap').checked,
      ziMode: byId('birthZiMode').value,
      allowUnknownHour: !time && byId('unknownBirthHour').checked
    };
  }

  function compactGloss(definition) {
    if (!definition) return '字義資料未收錄';
    const entries = String(definition).split(/[；;]/u).map((entry) => entry.trim()).filter(Boolean);
    const glosses = [];
    for (const entry of entries) {
      let gloss = entry.replace(/^（[^）]*）/u, '').trim();
      if (!gloss) continue;
      gloss = gloss.split(/[：:]/u)[0].split(/[，,。]/u)[0].trim();
      if (!gloss || gloss.length < 2 || /^(姓|又同|同上)$/u.test(gloss)) continue;
      if (!glosses.includes(gloss)) glosses.push(gloss.slice(0, 24));
      if (glosses.length === 2) break;
    }
    return glosses.length ? glosses.join('；') : '字典資料有收錄，請參考原始方法來源';
  }

  function renderCezi(data) {
    const res = data.result || data;
    const charData = res.charDetails || res.characterDetails || {};
    const hex = res.charHexagram || res.hexagram || {};
    const n81Data = res.numerology81 || {};
    const bazi = res.baziComplement || {};
    const judgment = res.judgment || res.verdict || '';
    const rawAdvice = res.adviceText || res.advice || '';
    const advice = typeof rawAdvice === 'object' && rawAdvice !== null
      ? Object.entries(rawAdvice).map(([k, v]) => `【${k}】${v}`).join(' ')
      : String(rawAdvice || '');

    return `<article class="name-result-card cezi-card" style="border: 1.5px solid var(--suite-border); border-radius: 14px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); margin-top: 16px;">
      <header class="name-result-hero" style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border-bottom: 1.5px solid #f59e0b; padding: 18px 20px;">
        <div style="display:flex; align-items:center; gap:16px;">
          <div class="cezi-glyph-box" style="width:64px; height:64px; border-radius:12px; background:#fff; border:2px solid #f59e0b; display:flex; align-items:center; justify-content:center; font-size:38px; font-weight:800; color:#b45309; box-shadow:0 4px 12px rgba(245,158,11,0.2);">
            ${esc(res.char || byId('ceziChar').value)}
          </div>
          <div>
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
              <span class="suite-tag" style="background:#b45309; color:#fff; font-weight:800; font-size:13.5px;">✍️ 測字問事</span>
              <h2 style="margin:0; font-size:20px; font-weight:800; color:#78350f;">測「${esc(res.char || byId('ceziChar').value)}」字 · 象數義理直斷</h2>
            </div>
            <p style="margin:0; font-size:15px; color:#92400e; font-weight:600;">占問事項：${esc(res.question || byId('ceziQuestion').value)}</p>
          </div>
        </div>
      </header>

      <!-- 1. 漢字造字與五行 -->
      <section class="name-result-section" style="padding: 16px 20px;">
        <div class="name-section-title" style="margin-bottom:10px;">
          <span>01</span><h3>字形構造與易理五行</h3><small>康熙字典考據</small>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:10px; margin-bottom:12px;">
          <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:8px; padding:10px; text-align:center;">
            <div style="font-size:15px; font-weight:600; color:var(--suite-text-muted);">康熙筆畫</div>
            <div style="font-size:18px; font-weight:800; color:var(--suite-primary);">${esc(res.stroke || charData.stroke || '—')} 畫</div>
          </div>
          <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:8px; padding:10px; text-align:center;">
            <div style="font-size:15px; font-weight:600; color:var(--suite-text-muted);">字音拼音</div>
            <div style="font-size:16px; font-weight:700;">${esc(res.pinyin || charData.pinyin || '—')}</div>
          </div>
          <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:8px; padding:10px; text-align:center;">
            <div style="font-size:15px; font-weight:600; color:var(--suite-text-muted);">五行歸屬</div>
            <div style="font-size:18px; font-weight:800; color:#059669;">${esc(res.element || charData.element || '—')}行</div>
          </div>
          <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:8px; padding:10px; text-align:center;">
            <div style="font-size:15px; font-weight:600; color:var(--suite-text-muted);">字形結構</div>
            <div style="font-size:16px; font-weight:700;">${esc(res.structure || charData.structure || '獨體/合體')}</div>
          </div>
        </div>
        ${res.definition || charData.definition ? `<div style="font-size:15px; line-height:1.65; color:var(--suite-text-muted); background:rgba(0,0,0,0.02); padding:10px 14px; border-radius:8px;">📖 字義訓詁：${esc(res.definition || charData.definition)}</div>` : ''}
      </section>

      <!-- 2. 梅花字卦與 81 數理 -->
      <section class="name-result-section" style="padding: 16px 20px; border-top:1px solid var(--suite-border);">
        <div class="name-section-title" style="margin-bottom:10px;">
          <span>02</span><h3>梅花易數成卦 ✕ 81數理</h3><small>象數合參</small>
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:12px; margin-bottom:12px;">
          <div style="background:linear-gradient(135deg, #fdf4ff 0%, #fae8ff 100%); border:1px solid #d8b4fe; border-radius:10px; padding:12px 14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <strong style="color:#7e22ce; font-size:16.5px;">🌸 梅花字卦：【${esc(hex.name || hex.guaName || '易卦感應')}】</strong>
              <span class="suite-tag" style="background:#a855f7; color:#fff; font-weight:700; font-size:13.5px;">${esc(hex.grade || '吉')}</span>
            </div>
            <div style="font-size:15.5px; color:#581c87; line-height:1.65;">${esc(hex.judgment || hex.meaning || '卦氣相符，動靜得宜。')}</div>
          </div>
          <div style="background:linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border:1px solid #fde68a; border-radius:10px; padding:12px 14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <strong style="color:#92400e; font-size:16.5px;">🔢 81數理：第 ${esc(n81Data.number || res.stroke || '1')} 數</strong>
              <span class="suite-tag" style="background:#f59e0b; color:#fff; font-weight:700; font-size:13.5px;">${esc(n81Data.fortune || n81Data.luck || '大吉')}</span>
            </div>
            <div style="font-size:15.5px; color:#78350f; line-height:1.65;">${esc(n81Data.meaning || n81Data.poem || '基業穩固，德望兼備。')}</div>
          </div>
        </div>
      </section>

      <!-- 3. 八字喜忌互補 (若有生辰) -->
      ${bazi.analysis || bazi.summary ? `
        <section class="name-result-section" style="padding: 16px 20px; border-top:1px solid var(--suite-border);">
          <div class="name-section-title" style="margin-bottom:8px;">
            <span>03</span><h3>八字命理五行喜忌對照</h3>
          </div>
          <div style="background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.35); padding:12px 16px; border-radius:8px; font-size:15.5px; line-height:1.75;">
            <strong>🌱 八字互補：</strong>${esc(bazi.analysis || bazi.summary || '')}
          </div>
        </section>
      ` : ''}

      <!-- 4. 宗師斷語與行動錦囊 -->
      <section class="name-result-section" style="padding: 18px 20px; background:linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border-top:1.5px solid #3b82f6;">
        <div style="margin-bottom:8px;">
          <strong style="font-size:16.5px; color:#1e40af;">🎯 測字宗師直斷 (Judgment)：</strong>
          <div style="font-size:16px; font-weight:600; color:#1e3a8a; line-height:1.75; margin-top:4px;">
            ${esc(judgment || '此字氣機凝聚，象徵關鍵轉折，利於謀定而後動。')}
          </div>
        </div>
        ${advice ? `
          <div style="margin-top:10px; padding-top:8px; border-top:1px dashed #93c5fd;">
            <strong style="font-size:16.5px; color:#1e40af;">💡 行動錦囊指引 (Advice)：</strong>
            <div style="font-size:16px; color:#1e3a8a; line-height:1.75; margin-top:2px;">
              ${esc(advice)}
            </div>
          </div>
        ` : ''}
      </section>
    </article>`;
  }

  function renderCharacters(characters, selectedProfile) {
    return characters.map((character, index) => {
      const role = index === 0 ? '姓氏' : '名字';
      const gloss = compactGloss(character.definition);
      const strokeLabel = selectedProfile === 'modern' ? '現代' : '康熙';
      const stroke = character.stroke == null ? '未收錄' : `${character.stroke} 畫`;
      const element = character.element ? `<span class="name-element-tag element-${({ 木: 'wood', 火: 'fire', 土: 'earth', 金: 'metal', 水: 'water' })[character.element] || 'unknown'}">${esc(character.element)}行</span>` : '<span class="name-element-tag is-unknown">五行未收錄</span>';
      return `<article class="name-character-card">
        <div class="name-character-top"><span class="name-character-glyph">${esc(character.char)}</span><span class="name-character-role">${role}</span></div>
        <div class="name-character-pronunciation">${esc(character.pinyin || '讀音未收錄')}</div>
        <div class="name-character-tags">${element}<span class="name-stroke-tag">${strokeLabel} ${esc(stroke)}</span></div>
        <p class="name-character-gloss"><b>字典義節錄</b>${esc(gloss)}</p>
      </article>`;
    }).join('');
  }

  function renderGrid(grid) {
    if (!grid?.available || !grid.values) return `<div class="name-data-note">${esc(grid?.notice || '資料不足，無法計算五格。')}</div>`;
    const labels = { heaven: '天格', person: '人格', earth: '地格', outer: '外格', total: '總格' };
    const cells = Object.entries(grid.values).map(([key, value]) => `<div class="name-grid-cell">
      <span class="name-grid-label">${labels[key] || key}</span><strong>${value.number}</strong>
      <span class="name-grid-rating rating-${value.classification === '吉' ? 'good' : value.classification === '凶' ? 'caution' : 'neutral'}">${esc(value.classification || '未分類')}</span>
      <small>${esc(value.element)}行</small>
    </div>`).join('');
    const talents = grid.talents ? `<div class="name-talents-row">
      <span>天格・人格 <b>${grid.talents.heavenPerson.elements.map(esc).join(' → ')}</b> ${esc(grid.talents.heavenPerson.relation)}</span>
      <span>人格・地格 <b>${grid.talents.personEarth.elements.map(esc).join(' → ')}</b> ${esc(grid.talents.personEarth.relation)}</span>
    </div>` : '';
    return `<div class="name-grid-wrap"><div class="name-grid-cells">${cells}</div>${talents}</div>`;
  }

  function renderBazi(lens) {
    if (!lens?.summary) return '';
    const summary = lens.summary;
    const elements = summary.fiveElements?.counts || {};
    const elementColors = { 木: '#159669', 火: '#e35b45', 土: '#c58b22', 金: '#718096', 水: '#2684c7' };
    const bars = ['木', '火', '土', '金', '水'].map((element) => {
      const percentage = summary.fiveElements?.percentages?.[element] || 0;
      return `<div class="name-element-bar"><span>${element}</span><div class="name-bar-track"><i style="width:${Math.max(0, Math.min(100, percentage))}%;background:${elementColors[element]}"></i></div><b>${elements[element] || 0}</b><small>${percentage}%</small></div>`;
    }).join('');
    const pillars = (summary.fourPillars || []).map((pillar) => `<div class="name-pillar"><small>${esc(pillar.label)}</small><strong>${esc(pillar.value)}</strong></div>`).join('');
    const matched = (lens.matchingCharacters || []).map((item) => `<span class="name-match-tag">${esc(item.char)}・${esc(item.element)}行</span>`).join('') || '<span class="name-muted">字庫沒有可對照的姓名用字</span>';
    const assumptions = lens.assumptions || {};
    return `<section class="name-bazi-section">
      <div class="name-result-heading"><div><span class="name-kicker">LOCAL BAZI REFERENCE</span><h3>生辰八字與姓名用字對照</h3></div><span class="name-sex-pill">${esc(summary.sex)}命盤</span></div>
      <div class="name-bazi-overview"><div class="name-bazi-facts"><span>日主<strong>${esc(summary.dayMaster?.stem || '—')}・${esc(summary.dayMaster?.element || '—')}行</strong></span><span>日主強弱<strong>${esc(summary.strength || '未判定')}</strong></span><span>起運<strong>${esc(summary.startingLuckAge || '未提供')}</strong></span><span>首步大運<strong>${esc(summary.firstLuckCycle || '未排定')}</strong></span></div>
        <div class="name-pillars">${pillars}</div>
      </div>
      <div class="name-bazi-detail-grid"><div class="name-element-panel"><h4>五行分布</h4>${bars}</div><div class="name-useful-panel"><h4>喜用與姓名字</h4><p><b>喜用參考：</b>${esc(summary.usefulGod || lens.usefulElements.join('、') || '資料未得出')}</p><p><b>忌神參考：</b>${esc(summary.tabooGod || '資料未得出')}</p><div class="name-matched-characters">${matched}</div></div></div>
      <p class="name-assumption-note">使用${assumptions.calendar === 'lunar' ? '農曆' : '公曆'}・${esc(assumptions.birthHour || '出生時辰未提供')}・${assumptions.lunarLeapMonth ? '閏月' : '平月/不適用'}。${esc((summary.strengthBasis || []).join('；'))}。未提供出生地，未作真太陽時校正。${esc(lens.notice || '')}</p>
    </section>`;
  }

  function renderAnalysis(result) {
    const pinyin = (result.pronunciation || []).map((item) => item.pinyin).filter(Boolean).join(' · ');
    const selectedProfile = result.profile?.strokeField === 'bs' ? 'modern' : 'taiwanKangxi';
    const segmentation = result.segmentation?.ambiguous
      ? `<div class="name-segmentation-warning"><b>姓氏切分待確認</b><span>可能切分：${result.segmentation.alternatives.map((item) => `${esc(item.surname)}｜${esc(item.givenName)}`).join('、')}。請在上方明確指定姓氏後重新分析。</span></div>`
      : `<div class="name-segmentation-line"><span>姓 <b>${esc(result.surname || '—')}</b></span><i></i><span>名 <b>${esc(result.givenName || '—')}</b></span></div>`;
    const dataNotes = [];
    if (result.dataQuality?.missingCharactersOrStrokes?.length) dataNotes.push(`筆畫資料缺漏：${result.dataQuality.missingCharactersOrStrokes.join('、')}`);
    if (result.dataQuality?.unknownElementCharacters?.length) dataNotes.push(`字五行未收錄：${result.dataQuality.unknownElementCharacters.join('、')}`);
    return `<article class="name-result-card">
      <header class="name-result-hero"><div class="name-result-mark">名</div><div><span class="name-kicker">NAME PROFILE</span><h2>${esc(result.name)}</h2><p>${esc(pinyin || '字音資料未完整')} ${result.profile?.extendedLongGivenName ? '<span class="name-extended-tag">多字名延伸算法</span>' : ''}</p></div><span class="name-profile-pill">${esc(result.profile?.methodLabel || '姓名資料')}</span></header>
      ${segmentation}
      <section class="name-result-section"><div class="name-section-title"><span>01</span><h3>逐字解析</h3><small>依字庫資料呈現</small></div><div class="name-character-grid">${renderCharacters(result.characters || [], selectedProfile)}</div><p class="name-gloss-disclaimer">字義為字典釋義節錄，不直接推定個人性格；多音字未作語境判讀。</p></section>
      <section class="name-result-section"><div class="name-section-title"><span>02</span><h3>五格與三才</h3><small>${esc(selectedProfile === 'modern' ? '現代筆畫' : '康熙筆畫')}</small></div>${renderGrid(result.fiveGrid)}<p class="name-method-note">${esc(result.profile?.description || '')} ${esc(result.profile?.methodLabel || '')}。81 數理與三才屬傳統文化方法，適合作為參考。</p></section>
      ${result.baziLens ? `<section class="name-result-section">${renderBazi(result.baziLens)}</section>` : ''}
      ${dataNotes.length ? `<div class="name-data-note">${dataNotes.map(esc).join('　｜　')}；缺漏資料不作推測。</div>` : ''}
      <p class="name-result-disclaimer">${esc(result.interpretation || '')}</p>
    </article>`;
  }

  function loadTurnstileScript() {
    if (window.turnstile?.render) return Promise.resolve();
    if (turnstileLoadPromise) return turnstileLoadPromise;
    turnstileLoadPromise = new Promise((resolve, reject) => {
      let script = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      const timer = setTimeout(() => reject(new Error('Cloudflare Turnstile 載入逾時')), 12000);
      script.addEventListener('load', () => { clearTimeout(timer); resolve(); }, { once: true });
      script.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Cloudflare Turnstile 載入失敗')); }, { once: true });
      const poll = setInterval(() => {
        if (window.turnstile?.render) { clearInterval(poll); clearTimeout(timer); resolve(); }
      }, 150);
    });
    return turnstileLoadPromise;
  }

  async function prepareTurnstile() {
    const wrapper = byId('nameTurnstileWrapper');
    const note = byId('nameTurnstileNote');
    const button = byId('nameQuestionForm').querySelector('button[type="submit"]');
    wrapper.hidden = false;
    try {
      const response = await fetch('/api/turnstile/config');
      turnstileConfig = await response.json();
      if (!turnstileConfig.enabled || !turnstileConfig.siteKey) {
        button.disabled = true;
        note.textContent = '本站尚未啟用人機驗證，AI 補充解讀暫不可用；姓名與八字計算仍可使用。';
        return;
      }
      await loadTurnstileScript();
      const container = byId('name-turnstile');
      button.disabled = true;
      if (turnstileWidgetId === null) {
        turnstileWidgetId = window.turnstile.render(container, {
          sitekey: turnstileConfig.siteKey,
          action: container.dataset.action || 'llm_analysis',
          theme: 'auto',
          size: 'flexible',
          callback: (token) => { turnstileToken = token; note.textContent = ''; button.disabled = false; },
          'expired-callback': () => { turnstileToken = ''; button.disabled = true; note.textContent = '驗證已過期，請重新完成驗證。'; },
          'error-callback': () => { turnstileToken = ''; button.disabled = true; note.textContent = '驗證載入失敗，請重新整理後再試。'; }
        });
      }
    } catch (error) {
      button.disabled = true;
      note.textContent = `${error.message}；請重新整理後再試。`;
    }
  }

  async function showQuestionForm() {
    const questionForm = byId('nameQuestionForm');
    if (!llmEnabled) return;
    questionForm.hidden = false;
    await prepareTurnstile();
  }

  byId('birthCalendar').addEventListener('change', () => {
    byId('birthLeapField').hidden = byId('birthCalendar').value !== 'lunar';
  });

  document.querySelectorAll('.name-tab').forEach((button) => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    document.querySelectorAll('.name-tab').forEach((tab) => {
      const active = tab === button;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    const ceziFields = byId('ceziFields');
    const ceziSection = byId('ceziSection');
    const nameSection1 = document.querySelector('.name-form-section:not(#ceziFields):not(.name-birth-section):not(#constraintFields)');
    const birthSection = document.querySelector('.name-birth-section');

    if (mode === 'cezi') {
      if (ceziFields) ceziFields.hidden = false;
      if (nameSection1) nameSection1.hidden = true;
      if (birthSection) birthSection.hidden = true;
      byId('fullNameField').hidden = true;
      byId('lengthField').hidden = true;
      byId('constraintFields').hidden = true;
      byId('surname').required = false;
      byId('fullName').required = false;
      byId('submitName').textContent = '✍️ 立即測字占事 ➔';
    } else {
      if (ceziFields) ceziFields.hidden = true;
      if (nameSection1) nameSection1.hidden = false;
      if (birthSection) birthSection.hidden = false;
      byId('fullNameField').hidden = mode !== 'verify';
      byId('lengthField').hidden = mode !== 'generate';
      byId('constraintFields').hidden = mode !== 'generate';
      byId('surname').maxLength = mode === 'generate' ? 3 : 7;
      byId('surname').required = mode === 'generate';
      byId('fullName').required = mode === 'verify';
      byId('submitName').textContent = mode === 'verify' ? '立即分析姓名 ➔' : '立即產生命名候選 ➔';
    }
    if (ceziSection) ceziSection.style.display = 'none';
    byId('nameQuestionForm').hidden = true;
    window.conversationHistory = [];
    byId('nameQuestionAnswer').replaceChildren();
    status.textContent = '';
    results.replaceChildren();
  }));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (mode === 'cezi') {
      const character = byId('ceziChar').value.trim();
      const question = byId('ceziQuestion').value.trim();
      const birthDate = byId('ceziBirthDate')?.value || '';
      if (!character) {
        status.textContent = '請輸入欲測之單個漢字。';
        byId('ceziChar').focus();
        return;
      }
      if (!question) {
        status.textContent = '請填寫欲占問之具體事項（如創業、感情、決策等）。';
        byId('ceziQuestion').focus();
        return;
      }

      status.textContent = `正在以「${character}」字起卦並推演象數義理…`;
      nameEpoch++;
      if (activeNameController) {
        try { activeNameController.abort(); } catch (_) {}
        activeNameController = null;
      }
      results.replaceChildren();
      window.conversationHistory = [];
      byId('nameQuestionAnswer').replaceChildren();
      byId('nameQuestionForm').hidden = true;
      lastRequest = { character, question, birthDate, mode: 'cezi' };

      try {
        const response = await fetch('/api/name-analysis/cezi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ character, question, birthDate })
        });
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error(data.error || '測字占事推演失敗');

        results.innerHTML = renderCezi(data);
        results.innerHTML += '<div class="suite-followup-actions-bar" style="margin-top:14px;"><button type="button" class="suite-btn-email-inline js-open-result-email">✉️ 將完整測字占事報告寄到我的信箱 ➔</button></div>';
        status.textContent = `「${character}」字象數理推演完成。`;
        await showQuestionForm();
      } catch (error) {
        status.textContent = error.message;
      }
      return;
    }

    const formData = new FormData(form);
    const surname = String(formData.get('surname') || '').trim();
    const birth = birthData();
    if (birth && !['男', '女'].includes(birth.sex)) {
      status.textContent = '填入出生日期時，請選擇排盤性別。';
      byId('birthSex').focus();
      return;
    }
    if (birth && !birth.time && !birth.allowUnknownHour) {
      status.textContent = '請填出生時間，或勾選「我不清楚出生時辰」。';
      byId('birthTime').focus();
      return;
    }
    if (mode === 'generate' && !surname) {
      status.textContent = '取名模式請先填入姓氏。';
      byId('surname').focus();
      return;
    }

    let endpoint = '/api/name-analysis/verify';
    let body = { name: String(formData.get('name') || '').trim(), surname: surname || undefined, profile: formData.get('profile'), birthData: birth, mode: 'verify' };
    lastRequest = { ...body };
    window.conversationHistory = [];
    if (mode === 'generate') {
      endpoint = '/api/name-analysis/generate';
      body = {
        surname,
        profile: formData.get('profile'),
        givenNameLength: Number(formData.get('givenNameLength')),
        includeChars: [...byId('includeChars').value.trim()],
        excludeChars: [...byId('excludeChars').value.trim()],
        desiredElements: byId('desiredElements').value ? [byId('desiredElements').value] : [],
        nameStyle: byId('nameStyle').value,
        birthData: birth
      };
      lastRequest = { ...body, mode: 'generate' };
    }

    status.textContent = '正在整理姓名與生辰資料…';
    nameEpoch++;
    if (activeNameController) {
      try { activeNameController.abort(); } catch (_) {}
      activeNameController = null;
    }
    results.replaceChildren();
    window.conversationHistory = [];
    byId('nameQuestionAnswer').replaceChildren();
    byId('nameQuestionForm').hidden = true;
    if (window.turnstile && turnstileWidgetId !== null) {
      turnstileToken = '';
      try { window.turnstile.reset(turnstileWidgetId); } catch (error) {}
    }
    try {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || '計算失敗');
      if (mode === 'verify') {
        results.innerHTML = renderAnalysis(data.result);
      } else {
        const style = data.result.nameStyle;
        const styleIntro = style ? `<div class="name-data-note"><b>命名風格：${esc(style.label)}</b>　依${style.requested === 'auto' ? '出生性別的常見用字傾向' : '你選擇的用字傾向'}排序；這只調整候選先後，不限制可選名字，也不判斷個人性別。你可以隨時更改偏好。姓名語料取自 365 萬筆 CCNC，主要反映中國大陸一至二字名字，只作參考排序。</div>` : '';
        const cards = data.result.candidates.map((candidate, index) => {
          const stylePreference = candidate.preferences?.nameStyle || {};
          const corpus = stylePreference.corpusEvidence;
          const charCounts = corpus?.characters?.map((item) => `${esc(item.char)}（女 ${Number(item.feminineExamples || 0).toLocaleString()}／男 ${Number(item.masculineExamples || 0).toLocaleString()}）`).join('　') || '';
          const pairCounts = corpus?.firstPair ? `；名字字組「${esc(corpus.firstPair.pair)}」：女 ${Number(corpus.firstPair.feminineExamples || 0).toLocaleString()} 次／男 ${Number(corpus.firstPair.masculineExamples || 0).toLocaleString()} 次` : '';
          const evidence = corpus ? `<div class="name-corpus-evidence">語料觀察（非性別判定）：${charCounts}${pairCounts}</div>` : '';
          return `<div class="name-candidate-rank"><span>候選 ${String(index + 1).padStart(2, '0')} · ${esc(stylePreference.label || '')}${stylePreference.conflictingCharacters?.length ? ` · 風格不同字：${esc(stylePreference.conflictingCharacters.join('、'))}` : ''} · 語料排序 ${Number(stylePreference.corpusScore || 0) > 0 ? '+' : ''}${Number(stylePreference.corpusScore || 0)}</span>${evidence}${renderAnalysis(candidate.analysis)}</div>`;
        }).join('');
        results.innerHTML = styleIntro + (cards || '<div class="name-empty-state">目前條件下找不到完整候選。請放寬條件或調整字數後重試。</div>');
      }
      results.innerHTML += '<div class="suite-followup-actions-bar"><button type="button" class="suite-btn-email-inline js-open-result-email">✉️ 將完整姓名分析報告寄到我的信箱 ➔</button></div>';
      status.textContent = mode === 'verify' ? '姓名與生辰資料已整理完成。' : `已依條件整理 ${data.result.candidates.length} 個候選。`;
      await showQuestionForm();
    } catch (error) {
      status.textContent = error.message;
    }
  });

  function renderNameConversation(statusHint = '') {
    const answer = byId('nameQuestionAnswer');
    const history = Array.isArray(window.conversationHistory) ? window.conversationHistory : [];
    let convHtml = '';
    if (history.length > 0) {
      convHtml += '<div class="name-conversation-list">';
      for (let i = 0; i < history.length; i += 2) {
        const u = history[i];
        const a = history[i + 1];
        const aHtml = a?.content && window.MarkdownRenderer?.render
          ? window.MarkdownRenderer.render(a.content)
          : esc(a?.content || '已完成確定性姓名分析。');
        convHtml += `
          <div class="suite-message-bubble user">${esc(u?.content || '')}</div>
          <div class="suite-message-bubble assistant">
            <div style="font-weight: 700; color: var(--suite-primary, #b45309); margin-bottom: 6px;">✦ 姓名解讀</div>
            <div class="markdown-body" style="font-size: 16px; line-height: 1.8;">${aHtml}</div>
          </div>
        `;
      }
      convHtml += '</div>';
    }
    if (statusHint) {
      convHtml += `<div class="name-question-status-note" style="margin: 8px 0; color: var(--suite-text-muted, #667085);">${esc(statusHint)}</div>`;
    }
    answer.innerHTML = convHtml;
  }

  let isNameQuestionComposing = false;
  let lastNameQuestionCompEndAt = 0;
  const nameQuestionEl = byId('nameQuestion');
  nameQuestionEl?.addEventListener('compositionstart', () => {
    isNameQuestionComposing = true;
  });
  nameQuestionEl?.addEventListener('compositionend', () => {
    isNameQuestionComposing = false;
    lastNameQuestionCompEndAt = Date.now();
  });
  nameQuestionEl?.addEventListener('keydown', (event) => {
    const isPostCompEnter = (event.key === 'Enter' || event.keyCode === 13) && (Date.now() - lastNameQuestionCompEndAt < 100);
    const isGlobalIme = typeof window.isImeComposingEvent === 'function' && window.isImeComposingEvent(event);
    if (isNameQuestionComposing || event.isComposing || event.keyCode === 229 || event.which === 229 || event.key === 'Process' || isGlobalIme || isPostCompEnter) {
      if (isPostCompEnter && !isNameQuestionComposing && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
      }
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      byId('nameQuestionForm')?.requestSubmit?.();
    }
  });

  byId('nameQuestionForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isNameQuestionRunning) return;
    const question = byId('nameQuestion').value.trim();
    if (!question) { renderNameConversation('請先寫下想了解的問題。'); return; }
    if (turnstileConfig?.enabled && !turnstileToken) {
      byId('nameTurnstileNote').textContent = '請先完成 Cloudflare 人機驗證。';
      return;
    }
    const button = byId('nameQuestionForm').querySelector('button[type="submit"]');
    isNameQuestionRunning = true;
    button.disabled = true;
    byId('nameQuestion').value = '';
    const thisEpoch = nameEpoch;
    if (activeNameController) {
      try { activeNameController.abort(); } catch (_) {}
    }
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    activeNameController = controller;
    const answerEl = byId('nameQuestionAnswer');
    const updater = window.LLMStreamClient.createThrottledUpdater((text) => {
      if (thisEpoch !== nameEpoch) return;
      const rendered = window.MarkdownRenderer?.render
        ? window.MarkdownRenderer.render(text)
        : esc(text).replace(/\n/g, '<br>');
      renderNameConversation();
      const streamTurn = document.createElement('div');
      streamTurn.innerHTML = `
        <div class="suite-message-bubble user">${esc(question)}</div>
        <div class="suite-message-bubble assistant">
          <div style="font-weight: 700; color: var(--suite-primary, #b45309); margin-bottom: 6px;">✦ 姓名解讀中…</div>
          <div class="markdown-body" style="font-size: 16px; line-height: 1.8;">${rendered}</div>
        </div>
      `;
      answerEl.appendChild(streamTurn);
    });
    try {
      renderNameConversation('正在整理補充解讀…');
      const data = await window.LLMStreamClient.postStream('/api/name-analysis-question', {
        ...lastRequest,
        question,
        conversationHistory: window.conversationHistory || [],
        turnstileToken,
        'cf-turnstile-response': turnstileToken
      }, {
        signal: controller ? controller.signal : undefined,
        onDelta: (_delta, accumulated) => updater.schedule(accumulated)
      });
      updater.cancel();
      if (thisEpoch !== nameEpoch) return;
      if (!data || !data.success) throw new Error((data && data.error) || '補充解讀失敗');

      if (!Array.isArray(window.conversationHistory)) {
        window.conversationHistory = [];
      }
      window.conversationHistory.push({ role: 'user', content: question });
      window.conversationHistory.push({ role: 'assistant', content: data.analysis });

      renderNameConversation();
    } catch (error) {
      updater.cancel();
      if (error?.name === 'AbortError' || thisEpoch !== nameEpoch) return;
      if (byId('nameQuestion') && !byId('nameQuestion').value) {
        byId('nameQuestion').value = question;
      }
      renderNameConversation(error.message);
    } finally {
      if (activeNameController === controller) {
        activeNameController = null;
      }
      if (window.turnstile && turnstileWidgetId !== null) {
        try { window.turnstile.reset(turnstileWidgetId); } catch (error) {}
      }
      turnstileToken = '';
      isNameQuestionRunning = false;
      button.disabled = false;
    }
  });
})();
