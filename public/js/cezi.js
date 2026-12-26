/**
 * public/js/cezi.js
 * 獨立測字占事互動腳本
 */
(() => {
    const form = document.getElementById('standaloneCeziForm');
    if (!form) return;

    const charInput = document.getElementById('ceziCharInput');
    const questionInput = document.getElementById('ceziQuestionInput');
    const birthDateInput = document.getElementById('ceziBirthDateInput');
    const sexInput = document.getElementById('ceziSexInput');
    const submitBtn = document.getElementById('btnSubmitCezi');
    const loadingEl = document.getElementById('ceziLoading');
    const errorEl = document.getElementById('ceziError');
    const resultCard = document.getElementById('ceziResultCard');
    const followUpSection = document.getElementById('ceziFollowUpSection');
    const followUpHistory = document.getElementById('ceziFollowUpHistory');
    const followUpInput = document.getElementById('ceziFollowUpInput');
    const askFollowupBtn = document.getElementById('btnCeziAskFollowup');

    let currentCeziData = null;
    let ceziEpoch = 0;
    let activeCeziController = null;
    let isCeziFollowUpRunning = false;
    window.conversationHistory = [];

    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);

    function appendCeziBubble(role, text) {
        const bubble = document.createElement('div');
        bubble.className = `suite-message-bubble ${role}`;
        if (role === 'assistant') {
            bubble.innerHTML = `
                <div style="font-weight:700; color:var(--suite-primary); margin-bottom:6px; display:flex; align-items:center; gap:6px;">
                    <i data-lucide="sparkles"></i> 宗師解讀
                </div>
                <div class="markdown-body" style="font-size: var(--type-reading); line-height: var(--leading-reading);">${
                    text
                        ? (window.MarkdownRenderer?.render ? window.MarkdownRenderer.render(text) : esc(text).replace(/\n/g, '<br>'))
                        : '<span class="text-muted">宗師正在拆解字象與梅花卦意…</span>'
                }</div>
            `;
        } else {
            bubble.textContent = text;
        }
        followUpHistory.appendChild(bubble);
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
        return bubble;
    }

    async function runCeziLlmTurn({ q, token, birthDate = undefined, isInitial = false, epoch = ceziEpoch }) {
        if (!currentCeziData) return false;
        if (activeCeziController) {
            try { activeCeziController.abort(); } catch (_) {}
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        activeCeziController = controller;

        const userBubble = appendCeziBubble('user', q);
        const assistantBubble = appendCeziBubble('assistant', '');
        const answerBodyEl = assistantBubble.querySelector('.markdown-body');
        assistantBubble.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        const updater = window.LLMStreamClient.createThrottledUpdater((text) => {
            if (epoch !== ceziEpoch) return;
            answerBodyEl.innerHTML = window.MarkdownRenderer?.render
                ? window.MarkdownRenderer.render(text)
                : esc(text).replace(/\n/g, '<br>');
        });

        try {
            const data = await window.LLMStreamClient.postStream('/api/name-analysis-question', {
                mode: 'cezi',
                character: currentCeziData.char,
                question: q,
                birthDate: currentCeziData.baziComplement ? birthDate : undefined,
                sex: currentCeziData.sex || (typeof sexInput !== 'undefined' && sexInput ? sexInput.value : undefined) || '男',
                conversationHistory: isInitial ? [] : (window.conversationHistory || []),
                turnstileToken: token || undefined,
                'cf-turnstile-response': token || undefined
            }, {
                signal: controller ? controller.signal : undefined,
                onDelta: (_delta, accumulated) => updater.schedule(accumulated)
            });

            updater.cancel();
            if (epoch !== ceziEpoch) return false;

            if (data && data.success && data.analysis) {
                answerBodyEl.innerHTML = window.MarkdownRenderer?.render
                    ? window.MarkdownRenderer.render(data.analysis)
                    : esc(data.analysis).replace(/\n/g, '<br>');
                window.conversationHistory = window.conversationHistory || [];
                window.conversationHistory.push({ role: 'user', content: q });
                window.conversationHistory.push({ role: 'assistant', content: data.analysis });
                if (typeof window !== 'undefined' && window.lastNameAnalysisState) {
                    window.lastNameAnalysisState.supplement = data.analysis;
                }
                return true;
            }
            if (isInitial) {
                answerBodyEl.innerHTML = `<span class="text-muted">⚠️ 即時解讀暫不可用：${esc((data && data.error) || '請稍後再試')}</span>`;
            } else {
                if (userBubble.parentNode) userBubble.parentNode.removeChild(userBubble);
                if (assistantBubble.parentNode) assistantBubble.parentNode.removeChild(assistantBubble);
                window.showToast?.('追問未能完成：' + ((data && data.error) || '請稍後再試'), 'error');
            }
            return false;
        } catch (e) {
            updater.cancel();
            if (e?.name === 'AbortError' || epoch !== ceziEpoch) {
                if (userBubble.parentNode) userBubble.parentNode.removeChild(userBubble);
                if (assistantBubble.parentNode) assistantBubble.parentNode.removeChild(assistantBubble);
                return false;
            }
            if (isInitial) {
                answerBodyEl.innerHTML = `<span class="text-muted">⚠️ 即時解讀暫不可用：${esc(e.message)}</span>`;
            } else {
                if (userBubble.parentNode) userBubble.parentNode.removeChild(userBubble);
                if (assistantBubble.parentNode) assistantBubble.parentNode.removeChild(assistantBubble);
                window.showToast?.('追問出錯：' + e.message, 'error');
            }
            return false;
        } finally {
            if (activeCeziController === controller) {
                activeCeziController = null;
            }
        }
    }

    // --- Cloudflare Turnstile Verification ---
    let suiteTurnstileWidgetId = null;
    let currentSuiteTurnstileToken = '';
    let suiteTurnstileRenderRetries = 0;

    let suiteFollowUpWidgetId = null;
    let currentFollowUpTurnstileToken = '';
    let suiteFollowUpRenderRetries = 0;

    function loadTurnstileScript(callback) {
        if (typeof window.turnstile !== 'undefined' && typeof window.turnstile.render === 'function') {
            return callback(null);
        }
        const existing = document.querySelector('script[src*="challenges.cloudflare.com/turnstile"]');
        if (existing) {
            existing.addEventListener('load', () => callback(null));
            existing.addEventListener('error', (err) => callback(err || new Error('Turnstile script failed to load')));
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = () => callback(null);
        script.onerror = (err) => callback(err || new Error('Turnstile script failed to load'));
        document.head.appendChild(script);
    }

    function renderSuiteTurnstile() {
        const container = document.getElementById('suite-turnstile');
        if (!container || typeof container.getAttribute !== 'function') return;
        const sitekey = container.getAttribute('data-sitekey');
        if (!sitekey) return;

        loadTurnstileScript((err) => {
            if (err) {
                console.warn('[Turnstile] Cezi suite widget failed to load:', err);
                return;
            }
            if (!window.turnstile || typeof window.turnstile.render !== 'function') {
                if (suiteTurnstileRenderRetries < 20) {
                    suiteTurnstileRenderRetries++;
                    setTimeout(renderSuiteTurnstile, 250);
                }
                return;
            }
            suiteTurnstileRenderRetries = 0;
            if (suiteTurnstileWidgetId === null) {
                try {
                    const action = container.getAttribute('data-action') || 'divination_analysis';
                    suiteTurnstileWidgetId = window.turnstile.render(container, {
                        sitekey: sitekey,
                        action: action,
                        theme: 'auto',
                        size: 'flexible',
                        callback: (token) => { currentSuiteTurnstileToken = token; },
                        'expired-callback': () => { currentSuiteTurnstileToken = ''; },
                        'error-callback': () => { currentSuiteTurnstileToken = ''; }
                    });
                } catch (e) {
                    console.warn('[Turnstile] Cezi suite render error:', e);
                }
            }
        });
    }

    function renderSuiteFollowUpTurnstile() {
        const container = document.getElementById('suite-followup-turnstile');
        if (!container || typeof container.getAttribute !== 'function') return;
        const sitekey = container.getAttribute('data-sitekey');
        if (!sitekey) return;

        loadTurnstileScript((err) => {
            if (err) {
                console.warn('[Turnstile] Cezi followup widget failed to load:', err);
                return;
            }
            if (!window.turnstile || typeof window.turnstile.render !== 'function') {
                if (suiteFollowUpRenderRetries < 20) {
                    suiteFollowUpRenderRetries++;
                    setTimeout(renderSuiteFollowUpTurnstile, 250);
                }
                return;
            }
            suiteFollowUpRenderRetries = 0;
            if (suiteFollowUpWidgetId === null) {
                try {
                    const action = container.getAttribute('data-action') || 'name_analysis_question';
                    suiteFollowUpWidgetId = window.turnstile.render(container, {
                        sitekey: sitekey,
                        action: action,
                        theme: 'auto',
                        size: 'flexible',
                        callback: (token) => { currentFollowUpTurnstileToken = token; },
                        'expired-callback': () => { currentFollowUpTurnstileToken = ''; },
                        'error-callback': () => { currentFollowUpTurnstileToken = ''; }
                    });
                } catch (e) {
                    console.warn('[Turnstile] Cezi followup render error:', e);
                }
            }
        });
    }

    renderSuiteTurnstile();

    // 快捷問事膠囊點選
    document.querySelectorAll('.cezi-purpose-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            document.querySelectorAll('.cezi-purpose-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            if (questionInput) {
                questionInput.value = pill.getAttribute('data-text') || '';
                questionInput.focus();
            }
        });
    });

    // 表單提交
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const char = (charInput?.value || '').trim();
        const question = (questionInput?.value || '').trim();
        const birthDate = birthDateInput?.value || undefined;
        const sex = sexInput?.value || '男';

        if (!char) {
            if (typeof window.showSuiteFieldError === 'function') {
                window.showSuiteFieldError(charInput, '請輸入欲測之單個漢字！');
            } else {
                window.showToast?.('請輸入欲測之單個漢字！', 'warning');
                charInput?.focus();
            }
            return;
        }
        if (!question) {
            if (typeof window.showSuiteFieldError === 'function') {
                window.showSuiteFieldError(questionInput, '請填寫欲占問之具體事項！');
            } else {
                window.showToast?.('請填寫欲占問之具體事項！', 'warning');
                questionInput?.focus();
            }
            return;
        }

        // 驗證 Turnstile 人機驗證 (若前端有渲染且啟用)
        let sToken = currentSuiteTurnstileToken;
        if (!sToken && window.turnstile && suiteTurnstileWidgetId !== null) {
            try { sToken = window.turnstile.getResponse(suiteTurnstileWidgetId); } catch (e) {}
        }
        const suiteTurnstileElem = document.getElementById('suite-turnstile');
        if (!sToken && suiteTurnstileElem && typeof suiteTurnstileElem.getAttribute === 'function' && suiteTurnstileElem.getAttribute('data-sitekey')) {
            window.showToast?.('請先勾選並完成人機驗證（Cloudflare Turnstile）', 'warning');
            return;
        }

        const thisEpoch = ++ceziEpoch;
        if (activeCeziController) {
            try { activeCeziController.abort(); } catch (_) {}
            activeCeziController = null;
        }

        errorEl.style.display = 'none';
        resultCard.style.display = 'none';
        followUpSection.style.display = 'none';
        loadingEl.style.display = 'block';
        submitBtn.disabled = true;

        try {
            const resp = await fetch('/api/name-analysis/cezi', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    char,
                    question,
                    birthDate,
                    sex,
                    turnstileToken: sToken || undefined,
                    'cf-turnstile-response': sToken || undefined
                })
            });
            const data = await resp.json();
            if (!resp.ok || !data.success) {
                throw new Error(data.error || '測字占事推演失敗');
            }
            if (thisEpoch !== ceziEpoch) return;

            currentCeziData = { ...(data.result || data), _submittedBirthDate: birthDate };
            renderResult(currentCeziData);

            // 供郵件匯出模組讀取
            if (typeof window !== 'undefined') {
                window.lastNameAnalysisState = {
                    mode: 'cezi',
                    result: currentCeziData,
                    question
                };
            }

            // 開啟對話區並自動進行首輪流式解讀
            if (followUpSection) {
                followUpSection.style.display = 'block';
                followUpHistory.replaceChildren();
                window.conversationHistory = [];
                renderSuiteFollowUpTurnstile();
                await runCeziLlmTurn({ q: question, token: sToken, birthDate, isInitial: true, epoch: thisEpoch });
            }
        } catch (err) {
            errorEl.innerHTML = `<i data-lucide="alert-circle" style="width: 16px; height: 16px; vertical-align: -2px;"></i> 測字推演失敗：${esc(err.message)}`;
            errorEl.style.display = 'block';
            if (window.lucide && typeof window.lucide.createIcons === 'function') {
                window.lucide.createIcons();
            }
        } finally {
            loadingEl.style.display = 'none';
            submitBtn.disabled = false;
            if (window.turnstile && suiteTurnstileWidgetId !== null) {
                try { window.turnstile.reset(suiteTurnstileWidgetId); } catch (e) {}
                currentSuiteTurnstileToken = '';
            }
            if (window.lucide && typeof window.lucide.createIcons === 'function') {
                window.lucide.createIcons();
            }
        }
    });

    function renderResult(res) {
        const hex = res.charHexagram || {};
        const n81 = res.numerology81 || {};
        const bazi = res.baziComplement || {};
        const rawAdvice = res.adviceText || res.advice || '';
        const adviceStr = typeof rawAdvice === 'object' && rawAdvice !== null
            ? Object.entries(rawAdvice).map(([k, v]) => `【${k}】${v}`).join(' ')
            : String(rawAdvice);

        const judgmentBadgeClass = res.judgment === '大吉' || res.judgment === '中吉' ? 'auspicious' : 'inauspicious';

        resultCard.innerHTML = `
            <article class="suite-card cezi-card" style="padding: 0; overflow: hidden;">
                <header class="cezi-result-hero">
                    <div style="display: flex; align-items: center; gap: 14px;">
                        <div class="cezi-glyph-box">
                            ${esc(res.char)}
                        </div>
                        <div>
                            <div class="suite-result-heading-group">
                                <span class="suite-badge"><i data-lucide="feather" style="width: 13px; height: 13px; vertical-align: -1px;"></i> 測字直斷</span>
                                <h2 class="suite-result-title">測「${esc(res.char)}」字</h2>
                            </div>
                            <p class="suite-result-sub">占問事項：${esc(res.question || questionInput.value)}</p>
                        </div>
                    </div>
                    <span class="suite-tag ${judgmentBadgeClass}" style="font-size: var(--type-label); font-weight: 800; padding: 6px 14px;">
                        ${esc(res.judgment || '大吉')}
                    </span>
                </header>

                <!-- 1. 漢字造字與五行 -->
                <section class="suite-section-card">
                    <div class="suite-section-title-wrap">
                        <i data-lucide="book-open" style="width: 16px; height: 16px; color: var(--suite-primary);"></i>
                        <h3>字形構造與易理五行</h3>
                    </div>
                    <div class="suite-kv-grid">
                        <div class="suite-kv-card">
                            <div class="suite-kv-label">康熙筆畫</div>
                            <div class="suite-kv-value">${esc(res.stroke)} 畫</div>
                        </div>
                        <div class="suite-kv-card">
                            <div class="suite-kv-label">字音讀音</div>
                            <div class="suite-kv-value">${esc(res.pinyin || '—')}</div>
                        </div>
                        <div class="suite-kv-card">
                            <div class="suite-kv-label">五行歸屬</div>
                            <div class="suite-kv-value">${esc(res.element)}行</div>
                        </div>
                        <div class="suite-kv-card">
                            <div class="suite-kv-label">字形結構</div>
                            <div class="suite-kv-value">${esc(res.structure || '獨體')}</div>
                        </div>
                    </div>
                    <div class="suite-quote-box">
                        <strong>拆字機鋒：</strong>${esc(res.structureMeaning || res.glyphDeconstruction || '字理聚氣，順勢而為')}
                        ${res.definition ? `<br><small style="color: var(--suite-text-muted);">字典訓詁：${esc(res.definition)}</small>` : ''}
                    </div>
                </section>

                <!-- 2. 梅花字卦與 81 數理 -->
                <section class="suite-section-card">
                    <div class="suite-section-title-wrap">
                        <i data-lucide="sparkles" style="width: 16px; height: 16px; color: var(--suite-primary);"></i>
                        <h3>梅花易數成卦與 81 數理</h3>
                    </div>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px;">
                        <div class="suite-kv-card" style="text-align: left; padding: 12px 14px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                                <strong style="color: #7e22ce;">梅花字卦：【${esc(hex.name || '成卦')}】</strong>
                                <span class="suite-tag" style="background: #a855f7; color: #fff;">${esc(hex.grade || '吉')}</span>
                            </div>
                            <div style="font-size: var(--type-caption); color: var(--suite-text-muted); line-height: 1.5;">${esc(hex.judgment || hex.relation || '卦象清純，動靜皆宜。')}</div>
                        </div>
                        <div class="suite-kv-card" style="text-align: left; padding: 12px 14px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                                <strong style="color: #92400e;">81數理：第 ${esc(n81.number || res.stroke)} 數</strong>
                                <span class="suite-tag" style="background: #f59e0b; color: #fff;">${esc(n81.classification || '吉')}</span>
                            </div>
                            <div style="font-size: var(--type-caption); color: var(--suite-text-muted); line-height: 1.5;">${esc(n81.meaning || '象數相成，得時得運。')}</div>
                        </div>
                    </div>
                </section>

                <!-- 3. 八字喜忌互補 (若有生辰) -->
                ${bazi.evaluation || bazi.analysis || bazi.summary ? `
                    <section class="suite-section-card">
                        <div class="suite-section-title-wrap">
                            <i data-lucide="scale" style="width: 16px; height: 16px; color: var(--suite-primary);"></i>
                            <h3>八字五行喜忌對照</h3>
                        </div>
                        <div class="suite-quote-box">
                            <strong>命盤五行互補：</strong>${esc(bazi.evaluation || bazi.analysis || bazi.summary)}
                        </div>
                    </section>
                ` : ''}

                <!-- 4. 宗師斷語與行動錦囊 -->
                <section class="suite-section-card" style="background: rgba(59, 130, 246, 0.04);">
                    <div class="suite-section-title-wrap">
                        <i data-lucide="compass" style="width: 16px; height: 16px; color: var(--suite-primary);"></i>
                        <h3>宗師斷語與行動指引</h3>
                    </div>
                    <div style="font-size: var(--type-reading); font-weight: 700; color: var(--suite-primary); margin-bottom: 6px;">
                        綜合判定：【${esc(res.judgment || '大吉')}】
                    </div>
                    ${adviceStr ? `
                        <div style="font-size: var(--type-reading); line-height: var(--leading-reading); color: var(--suite-text);">
                            ${esc(adviceStr)}
                        </div>
                    ` : ''}
                </section>

                <div class="suite-followup-actions-bar" style="padding: 14px 20px; background: var(--suite-bg);">
                    <button type="button" class="btn suite-btn-primary js-open-result-email">
                        <i data-lucide="mail"></i> 寄送完整報告至信箱 ➔
                    </button>
                </div>
            </article>
        `;

        resultCard.style.display = 'block';
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
        resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    let isCeziFollowUpComposing = false;
    let lastCeziFollowUpCompEndAt = 0;
    followUpInput?.addEventListener('compositionstart', () => {
        isCeziFollowUpComposing = true;
    });
    followUpInput?.addEventListener('compositionend', () => {
        isCeziFollowUpComposing = false;
        lastCeziFollowUpCompEndAt = Date.now();
    });
    followUpInput?.addEventListener('keydown', (e) => {
        const isPostCompEnter = (e.key === 'Enter' || e.keyCode === 13) && (Date.now() - lastCeziFollowUpCompEndAt < 100);
        const isGlobalIme = typeof window.isImeComposingEvent === 'function' && window.isImeComposingEvent(e);
        if (isCeziFollowUpComposing || e.isComposing || e.keyCode === 229 || e.which === 229 || e.key === 'Process' || isGlobalIme || isPostCompEnter) {
            if (isPostCompEnter && !isCeziFollowUpComposing && !e.isComposing && e.keyCode !== 229) {
                e.preventDefault();
            }
            return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (askFollowupBtn && !askFollowupBtn.disabled) askFollowupBtn.click();
        }
    });

    // 追問處理
    askFollowupBtn?.addEventListener('click', async () => {
        if (isCeziFollowUpRunning) return;
        const q = (followUpInput?.value || '').trim();
        if (!q) return;
        if (!currentCeziData) return;

        // 驗證追問 Turnstile 人機驗證 (若前端有渲染且啟用)
        let fuToken = currentFollowUpTurnstileToken;
        if (!fuToken && window.turnstile && suiteFollowUpWidgetId !== null) {
            try { fuToken = window.turnstile.getResponse(suiteFollowUpWidgetId); } catch (e) {}
        }
        const fuElem = document.getElementById('suite-followup-turnstile');
        if (!fuToken && fuElem && typeof fuElem.getAttribute === 'function' && fuElem.getAttribute('data-sitekey')) {
            window.showToast?.('請先勾選並完成追問人機驗證（Cloudflare Turnstile）', 'warning');
            return;
        }

        isCeziFollowUpRunning = true;
        followUpInput.value = '';
        askFollowupBtn.disabled = true;
        askFollowupBtn.textContent = '分析中…';

        try {
            const ok = await runCeziLlmTurn({
                q,
                token: fuToken,
                birthDate: currentCeziData._submittedBirthDate,
                isInitial: false,
                epoch: ceziEpoch
            });
            if (!ok && followUpInput && !followUpInput.value) {
                followUpInput.value = q;
            }
        } finally {
            isCeziFollowUpRunning = false;
            askFollowupBtn.disabled = false;
            askFollowupBtn.innerHTML = '<i data-lucide="send"></i> 送出追問 ➔';
            if (window.turnstile && suiteFollowUpWidgetId !== null) {
                try { window.turnstile.reset(suiteFollowUpWidgetId); } catch (e) {}
                currentFollowUpTurnstileToken = '';
            }
            if (window.lucide && typeof window.lucide.createIcons === 'function') {
                window.lucide.createIcons();
            }
        }
    });
})();
