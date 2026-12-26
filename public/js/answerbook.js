(() => {
    'use strict';

    const form = document.getElementById('answerbookForm');
    const modeInput = document.getElementById('answerbookMode');
    const questionGroup = document.getElementById('answerbookQuestionGroup');
    const questionInput = document.getElementById('answerbookQuestion');
    const submitButton = document.getElementById('answerbookSubmit');
    const loading = document.getElementById('answerbookLoading');
    const loadingText = document.getElementById('answerbookLoadingText');
    const errorBox = document.getElementById('answerbookError');
    const resultBox = document.getElementById('answerbookResult');
    const answerBox = document.getElementById('answerbookAnswer');
    const analysisCard = document.getElementById('answerbookAnalysisCard');
    const analysisBox = document.getElementById('answerbookAnalysis');
    const statusBox = document.getElementById('answerbookStatus');
    const followUpSection = document.getElementById('answerbookFollowUpSection');
    const followUpHistory = document.getElementById('answerbookFollowUpHistory');
    const followUpForm = document.getElementById('answerbookFollowUpForm');
    const followUpInput = document.getElementById('answerbookFollowUpInput');
    const followUpBtn = document.getElementById('btnAnswerbookFollowUp');
    let latestAnswerContext = null;
    let answerbookEpoch = 0;
    let activeFollowUpController = null;
    let isMainSubmitting = false;
    let isFollowUpSubmitting = false;

    const esc = (str) => String(str || '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);

    const renderMarkdown = (text) => {
        if (window.MarkdownRenderer && typeof window.MarkdownRenderer.render === 'function') return window.MarkdownRenderer.render(text);
        return `<p>${String(text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}</p>`;
    };

    const turnstileWrapper = document.getElementById('answerbookTurnstileWrapper');

    let answerbookTurnstileWidgetId = null;
    let currentAnswerbookTurnstileToken = '';
    let answerbookTurnstileRenderRetries = 0;

    let answerbookFollowUpWidgetId = null;
    let currentAnswerbookFollowUpToken = '';
    let answerbookFollowUpRenderRetries = 0;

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

    function renderAnswerbookTurnstile() {
        const container = document.getElementById('answerbook-turnstile');
        if (!container) return;
        const sitekey = container.getAttribute('data-sitekey');
        if (!sitekey) return;

        loadTurnstileScript((err) => {
            if (err) {
                console.warn('[Turnstile] Answerbook widget failed to load:', err);
                return;
            }
            if (!window.turnstile || typeof window.turnstile.render !== 'function') {
                if (answerbookTurnstileRenderRetries < 20) {
                    answerbookTurnstileRenderRetries++;
                    setTimeout(renderAnswerbookTurnstile, 250);
                }
                return;
            }
            answerbookTurnstileRenderRetries = 0;
            if (answerbookTurnstileWidgetId === null) {
                try {
                    const action = container.getAttribute('data-action') || 'llm_analysis';
                    answerbookTurnstileWidgetId = window.turnstile.render(container, {
                        sitekey: sitekey,
                        action: action,
                        theme: 'auto',
                        size: 'flexible',
                        callback: (token) => { currentAnswerbookTurnstileToken = token; },
                        'expired-callback': () => { currentAnswerbookTurnstileToken = ''; },
                        'error-callback': () => { currentAnswerbookTurnstileToken = ''; }
                    });
                    window.answerbookTurnstileWidgetId = answerbookTurnstileWidgetId;
                } catch (e) {
                    console.warn('[Turnstile] Answerbook render error:', e);
                }
            }
        });
    }

    function resetAnswerbookTurnstile() {
        currentAnswerbookTurnstileToken = '';
        if (window.turnstile && typeof window.turnstile.reset === 'function') {
            try {
                if (answerbookTurnstileWidgetId !== null) {
                    window.turnstile.reset(answerbookTurnstileWidgetId);
                } else {
                    const container = document.getElementById('answerbook-turnstile');
                    if (container) window.turnstile.reset(container);
                }
            } catch (e) {}
        }
    }

    window.resetAnswerbookTurnstile = resetAnswerbookTurnstile;
    renderAnswerbookTurnstile();

    function renderAnswerbookFollowUpTurnstile() {
        const container = document.getElementById('answerbook-followup-turnstile');
        if (!container) return;
        const sitekey = container.getAttribute('data-sitekey');
        if (!sitekey) return;

        loadTurnstileScript((err) => {
            if (err) return;
            if (!window.turnstile || typeof window.turnstile.render !== 'function') {
                if (answerbookFollowUpRenderRetries < 20) {
                    answerbookFollowUpRenderRetries++;
                    setTimeout(renderAnswerbookFollowUpTurnstile, 250);
                }
                return;
            }
            answerbookFollowUpRenderRetries = 0;
            if (answerbookFollowUpWidgetId === null) {
                try {
                    const action = container.getAttribute('data-action') || 'llm_analysis';
                    answerbookFollowUpWidgetId = window.turnstile.render(container, {
                        sitekey,
                        action,
                        theme: 'auto',
                        size: 'flexible',
                        callback: (token) => { currentAnswerbookFollowUpToken = token; },
                        'expired-callback': () => { currentAnswerbookFollowUpToken = ''; },
                        'error-callback': () => { currentAnswerbookFollowUpToken = ''; }
                    });
                } catch (e) {}
            }
        });
    }

    function resetAnswerbookFollowUpTurnstile() {
        currentAnswerbookFollowUpToken = '';
        if (window.turnstile && typeof window.turnstile.reset === 'function') {
            try {
                if (answerbookFollowUpWidgetId !== null) {
                    window.turnstile.reset(answerbookFollowUpWidgetId);
                } else {
                    const container = document.getElementById('answerbook-followup-turnstile');
                    if (container) window.turnstile.reset(container);
                }
            } catch (e) {}
        }
    }

    function setMode(mode) {
        modeInput.value = mode;
        questionGroup.hidden = mode !== 'question';
        questionInput.required = mode === 'question';
        if (turnstileWrapper) {
            turnstileWrapper.hidden = mode !== 'question';
        }
        document.querySelectorAll('.answerbook-mode-btn').forEach((button) => {
            const active = button.dataset.mode === mode;
            button.classList.toggle('active', active);
            button.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        submitButton.querySelector('span').textContent = mode === 'question' ? '✨ 取得答案並解讀' : '📖 默念後取得解答';
    }

    document.querySelectorAll('.answerbook-mode-btn').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));

    form?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (isMainSubmitting) return;
        const mode = modeInput.value;
        const question = mode === 'question' ? questionInput.value.trim() : '';
        if (mode === 'question' && !question) {
            errorBox.textContent = '請先輸入想詢問的問題。';
            errorBox.hidden = false;
            return;
        }

        // 驗證 Turnstile 人機驗證 (模式為 question 且前端有配置時)
        let abToken = currentAnswerbookTurnstileToken;
        if (!abToken && window.turnstile && answerbookTurnstileWidgetId !== null) {
            try { abToken = window.turnstile.getResponse(answerbookTurnstileWidgetId); } catch (e) {}
        }
        const abTurnstileElem = document.getElementById('answerbook-turnstile');
        if (mode === 'question' && !abToken && abTurnstileElem && abTurnstileElem.getAttribute('data-sitekey')) {
            errorBox.textContent = '請先勾選並完成下方的人機安全驗證 (Cloudflare Turnstile) 後再點擊解讀！';
            errorBox.hidden = false;
            return;
        }

        const thisEpoch = ++answerbookEpoch;
        if (activeFollowUpController) {
            try { activeFollowUpController.abort(); } catch (_) {}
            activeFollowUpController = null;
        }
        isMainSubmitting = true;

        errorBox.hidden = true;
        resultBox.hidden = true;
        analysisCard.hidden = true;
        if (followUpSection) followUpSection.hidden = true;
        if (followUpHistory) followUpHistory.replaceChildren();
        loadingText.textContent = mode === 'question' ? '正在取得答案並整理解讀…' : '解答之書正在回應…';
        loading.hidden = false;
        submitButton.disabled = true;
        try {
            // Step 1: 取得解答之書原始答案
            const drawRes = await fetch('/api/answerbook-question', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode: 'direct' })
            });
            const drawData = await drawRes.json();
            if (!drawRes.ok || !drawData.success) throw new Error(drawData.message || drawData.error || '解答之書暫時無法回應');
            if (thisEpoch !== answerbookEpoch) return;

            const rawAnswer = drawData.answer || '';
            answerBox.textContent = rawAnswer;
            resultBox.hidden = false;

            let analysisText = '';
            // Step 2: 若為提問解讀模式，透過受 Turnstile 保護的 LLM 分析端點取得流式文字解讀
            if (mode === 'question') {
                const updater = window.LLMStreamClient.createThrottledUpdater((text) => {
                    if (thisEpoch !== answerbookEpoch) return;
                    analysisBox.innerHTML = renderMarkdown(text);
                });
                let streamedStarted = false;
                try {
                    const aiData = await window.LLMStreamClient.postStream('/api/answerbook/llm-analysis', {
                        result: { answer: rawAnswer, rawAnswer: drawData.rawAnswer || rawAnswer },
                        question,
                        conversationHistory: [],
                        'cf-turnstile-response': abToken || undefined,
                        turnstileToken: abToken || undefined
                    }, {
                        onDelta: (_delta, accumulated) => {
                            if (thisEpoch !== answerbookEpoch) return;
                            if (!streamedStarted) {
                                streamedStarted = true;
                                loading.hidden = true;
                                analysisCard.hidden = false;
                            }
                            updater.schedule(accumulated);
                        }
                    });
                    updater.cancel();
                    if (thisEpoch !== answerbookEpoch) return;
                    if (aiData && aiData.success && aiData.analysis) {
                        analysisText = aiData.analysis;
                        analysisBox.innerHTML = renderMarkdown(analysisText);
                        analysisCard.hidden = false;
                    } else {
                        analysisBox.innerHTML = `<p class="text-muted">⚠️ 文字解讀暫不可用：${esc((aiData && aiData.error) || '請稍後重試')}</p>`;
                        analysisCard.hidden = false;
                    }
                } catch (aiErr) {
                    updater.cancel();
                    if (thisEpoch !== answerbookEpoch) return;
                    analysisBox.innerHTML = `<p class="text-muted">⚠️ 文字解讀暫不可用：${esc(aiErr.message || '請稍後重試')}</p>`;
                    analysisCard.hidden = false;
                }
            }

            if (thisEpoch !== answerbookEpoch) return;
            latestAnswerContext = { answer: rawAnswer, rawAnswer: drawData.rawAnswer || rawAnswer };
            if (typeof window !== 'undefined') {
                window.conversationHistory = [];
                if (question) {
                    window.conversationHistory.push({ role: 'user', content: question });
                }
                const answerRecord = analysisText ? `【答案】${rawAnswer}\n\n【解讀】\n${analysisText}` : `【解答之書】${rawAnswer}`;
                window.conversationHistory.push({ role: 'assistant', content: answerRecord });
            }
            if (followUpSection) {
                followUpSection.hidden = false;
                renderAnswerbookFollowUpTurnstile();
            }
            statusBox.textContent = (mode === 'question' && analysisText) ? '已完成解答與文字解讀。' : (mode === 'question' ? '已取得原始答案，解讀生成失敗。' : '已取得原始答案。');
        } catch (error) {
            errorBox.textContent = `取得失敗：${error.message}`;
            errorBox.hidden = false;
        } finally {
            resetAnswerbookTurnstile();
            loading.hidden = true;
            isMainSubmitting = false;
            submitButton.disabled = false;
        }
    });

    let isAnswerbookFollowUpComposing = false;
    let lastAnswerbookFollowUpCompEndAt = 0;
    followUpInput?.addEventListener('compositionstart', () => {
        isAnswerbookFollowUpComposing = true;
    });
    followUpInput?.addEventListener('compositionend', () => {
        isAnswerbookFollowUpComposing = false;
        lastAnswerbookFollowUpCompEndAt = Date.now();
    });

    followUpInput?.addEventListener('keydown', (e) => {
        const isPostCompEnter = (e.key === 'Enter' || e.keyCode === 13) && (Date.now() - lastAnswerbookFollowUpCompEndAt < 100);
        const isGlobalIme = typeof window.isImeComposingEvent === 'function' && window.isImeComposingEvent(e);
        if (isAnswerbookFollowUpComposing || e.isComposing || e.keyCode === 229 || e.which === 229 || e.key === 'Process' || isGlobalIme || isPostCompEnter) {
            if (isPostCompEnter && !isAnswerbookFollowUpComposing && !e.isComposing && e.keyCode !== 229) {
                e.preventDefault();
            }
            return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isFollowUpSubmitting) followUpForm?.requestSubmit?.();
        }
    });

    followUpForm?.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (isAnswerbookFollowUpComposing || (Date.now() - lastAnswerbookFollowUpCompEndAt < 150)) return;
        if (isFollowUpSubmitting) return;
        const q = (followUpInput?.value || '').trim();
        if (!q || !latestAnswerContext) return;

        let fuToken = currentAnswerbookFollowUpToken;
        if (!fuToken && window.turnstile && answerbookFollowUpWidgetId !== null) {
            try { fuToken = window.turnstile.getResponse(answerbookFollowUpWidgetId); } catch (e) {}
        }
        const fuElem = document.getElementById('answerbook-followup-turnstile');
        if (!fuToken && fuElem && fuElem.getAttribute('data-sitekey')) {
            errorBox.textContent = '請先勾選並完成追問人機安全驗證 (Cloudflare Turnstile)！';
            errorBox.hidden = false;
            return;
        }

        const thisEpoch = answerbookEpoch;
        if (activeFollowUpController) {
            try { activeFollowUpController.abort(); } catch (_) {}
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        activeFollowUpController = controller;
        isFollowUpSubmitting = true;

        errorBox.hidden = true;
        followUpInput.value = '';
        if (followUpBtn) {
            followUpBtn.disabled = true;
            followUpBtn.textContent = '解讀中…';
        }

        const userBubble = document.createElement('div');
        userBubble.className = 'suite-message-bubble user';
        userBubble.textContent = q;
        const assistantBubble = document.createElement('div');
        assistantBubble.className = 'suite-message-bubble assistant';
        assistantBubble.innerHTML = `
            <div style="font-weight:700; color:var(--suite-primary, #b45309); margin-bottom:6px;">📖 解答之書延伸解讀</div>
            <div class="markdown-body"><span class="text-muted">正在推演中…</span></div>
        `;
        const bodyEl = assistantBubble.querySelector('.markdown-body');
        if (followUpHistory) {
            followUpHistory.appendChild(userBubble);
            followUpHistory.appendChild(assistantBubble);
            assistantBubble.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        const updater = window.LLMStreamClient.createThrottledUpdater((text) => {
            if (thisEpoch !== answerbookEpoch) return;
            if (bodyEl) bodyEl.innerHTML = renderMarkdown(text);
        });

        try {
            const aiData = await window.LLMStreamClient.postStream('/api/answerbook/llm-analysis', {
                result: latestAnswerContext,
                question: q,
                conversationHistory: window.conversationHistory || [],
                'cf-turnstile-response': fuToken || undefined,
                turnstileToken: fuToken || undefined
            }, {
                signal: controller ? controller.signal : undefined,
                onDelta: (_delta, accumulated) => updater.schedule(accumulated)
            });

            updater.cancel();
            if (thisEpoch !== answerbookEpoch) return;

            if (aiData && aiData.success && aiData.analysis) {
                if (bodyEl) bodyEl.innerHTML = renderMarkdown(aiData.analysis);
                window.conversationHistory = window.conversationHistory || [];
                window.conversationHistory.push({ role: 'user', content: q });
                window.conversationHistory.push({ role: 'assistant', content: aiData.analysis });
            } else {
                if (userBubble.parentNode) userBubble.parentNode.removeChild(userBubble);
                if (assistantBubble.parentNode) assistantBubble.parentNode.removeChild(assistantBubble);
                if (followUpInput && !followUpInput.value) followUpInput.value = q;
                errorBox.textContent = `追問失敗：${(aiData && aiData.error) || '請稍後再試'}`;
                errorBox.hidden = false;
            }
        } catch (err) {
            updater.cancel();
            if (userBubble.parentNode) userBubble.parentNode.removeChild(userBubble);
            if (assistantBubble.parentNode) assistantBubble.parentNode.removeChild(assistantBubble);
            if (err?.name === 'AbortError' || thisEpoch !== answerbookEpoch) return;
            if (followUpInput && !followUpInput.value) followUpInput.value = q;
            errorBox.textContent = `追問失敗：${err.message}`;
            errorBox.hidden = false;
        } finally {
            if (activeFollowUpController === controller) {
                activeFollowUpController = null;
            }
            resetAnswerbookFollowUpTurnstile();
            isFollowUpSubmitting = false;
            if (followUpBtn) {
                followUpBtn.disabled = false;
                followUpBtn.textContent = '發送追問 ➔';
            }
        }
    });

    setMode('direct');
})();
