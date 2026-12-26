(() => {
    'use strict';

    const page = document.body.dataset.suite;
    const form = document.getElementById('suiteForm');
    const visualBoard = document.getElementById('suiteVisualBoard');
    const aiSection = document.getElementById('suiteAiSection');
    const aiLoading = document.getElementById('suiteAiLoading');
    const conversationStream = document.getElementById('suiteConversation');
    const followUpForm = document.getElementById('suiteFollowUpForm');
    const followUpInput = document.getElementById('suiteFollowUpInput');
    const submitBtn = document.getElementById('suiteSubmitBtn');

    let lastResult = null;
    let conversationHistory = [];
    window.conversationHistory = conversationHistory;

    function centerActiveNavPill() {
        const navContainers = document.querySelectorAll('.navbar-inverse .navbar-collapse.collapse, .suite-nav-inner');
        navContainers.forEach((navInner) => {
            const activeItem = navInner.querySelector('li.active, .suite-nav-pill.active') ||
                navInner.querySelector(`a[href="${location.pathname}"]`)?.closest('li, .suite-nav-pill');
            if (activeItem && navInner.scrollWidth > navInner.clientWidth) {
                const targetLeft = Math.max(0, activeItem.offsetLeft - navInner.clientWidth / 2 + activeItem.offsetWidth / 2);
                if (typeof navInner.scrollTo === 'function') {
                    navInner.scrollTo({ left: targetLeft, behavior: 'auto' });
                } else {
                    navInner.scrollLeft = targetLeft;
                }
            }
        });
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', centerActiveNavPill);
    } else {
        centerActiveNavPill();
    }

    const escapeHtml = (str) => String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const renderMarkdown = (text) => {
        if (window.MarkdownRenderer && typeof window.MarkdownRenderer.render === 'function') {
            return window.MarkdownRenderer.render(text);
        }
        return `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`;
    };

    const elementClass = (element) => {
        const map = { 木: 'element-wood', 火: 'element-fire', 土: 'element-earth', 金: 'element-metal', 水: 'element-water' };
        return map[element] || '';
    };

    function showSuiteToast(message, type = 'warning') {
        if (typeof window.showToast === 'function' && window.showToast !== showSuiteToast) {
            window.showToast(message, type);
            return;
        }
        let container = document.getElementById('suiteToastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'suiteToastContainer';
            container.className = 'suite-toast-container';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = 'suite-toast suite-toast-' + type;
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
        toast.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
        let iconName = 'alert-circle';
        if (type === 'success') iconName = 'check-circle';
        else if (type === 'error') iconName = 'alert-triangle';
        else if (type === 'info') iconName = 'info';

        const iconWrap = document.createElement('span');
        iconWrap.className = 'toast-icon';
        const iconEl = document.createElement('i');
        iconEl.setAttribute('data-lucide', iconName);
        iconEl.setAttribute('aria-hidden', 'true');
        iconWrap.appendChild(iconEl);

        const textEl = document.createElement('span');
        textEl.className = 'toast-text';
        textEl.textContent = message == null ? '' : String(message);

        toast.appendChild(iconWrap);
        toast.appendChild(textEl);
        container.appendChild(toast);
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
        function removeToast() {
            if (!toast.classList.contains('closing')) {
                toast.classList.add('closing');
                setTimeout(() => {
                    if (toast.parentNode) toast.parentNode.removeChild(toast);
                }, 250);
            }
        }
        toast.addEventListener('click', removeToast);
        setTimeout(removeToast, 4200);
    }
    window.showSuiteToast = showSuiteToast;
    if (!window.showToast) window.showToast = showSuiteToast;

    // --- Visual Board Renderers ---

    let currentTarotReading = null;
    let tarotAllCards = null;

    function renderTarot(reading) {
        if (!reading || !reading.cards) return;
        currentTarotReading = reading;

        const cardsHtml = reading.cards.map((card, idx) => {
            const isUpright = card.orientation === '正位';
            const imgPath = card.imageUrl || (card.image ? `/images/tarot/cards/${card.image}` : '');
            const kw = card.keywords ? (isUpright ? card.keywords.upright : card.keywords.reversed) : null;
            return `
                <div class="tarot-card-item tarot-card-interactive" role="button" tabindex="0" data-tarot-idx="${idx}">
                    <span class="tarot-pos-badge">${escapeHtml(card.position || '')}</span>
                    <div class="tarot-card-img-wrap ${isUpright ? 'upright' : 'reversed'}">
                        ${imgPath ? `<img src="${escapeHtml(imgPath)}" alt="${escapeHtml(card.name)}" class="tarot-card-img ${isUpright ? '' : 'reversed'}" loading="lazy">` : ''}
                    </div>
                    <div class="tarot-card-name">${escapeHtml(card.name)}</div>
                    ${card.nameEn || card.name_en ? `<div class="tarot-card-en">${escapeHtml(card.nameEn || card.name_en)}</div>` : ''}
                    <span class="tarot-orientation ${isUpright ? 'upright' : 'reversed'}">${escapeHtml(card.orientation)}</span>
                    <div class="tarot-card-attr">屬${escapeHtml(card.element || '')} · ${escapeHtml(card.suit || '')}</div>
                    ${kw ? `
                        <div class="tarot-kw-compact">
                            <span class="tarot-kw-pill"><b>${isUpright ? '正' : '逆'}</b> ${escapeHtml(kw.theme || '')}</span>
                            <span class="tarot-kw-pill">${escapeHtml(kw.action || '')}</span>
                        </div>
                    ` : ''}
                    ${card.isMajor ? '<div class="tarot-major-tag">★ 大阿爾克那</div>' : ''}
                    <div class="tarot-click-hint">🔍 點擊看大圖與牌義</div>
                </div>
            `;
        }).join('');

        const relations = reading.relations || {};
        const elementCounts = relations.elementCounts || {};
        const combosHtml = (relations.matchedCombos || []).map((combo) => `
            <div style="font-size: var(--type-meta); color:var(--suite-text); margin-bottom:4px;">✨ ${escapeHtml(combo)}</div>
        `).join('');

        const relationsHtml = `
            <div style="background:var(--suite-bg-card, rgba(255,255,255,0.03)); border:1px solid var(--suite-border); border-radius:8px; padding:12px; margin-top:14px;">
                <div style="font-size: var(--type-label); font-weight:700; color:var(--suite-primary); margin-bottom:8px;">🔮 牌間關係與能量分佈</div>
                <div style="font-size: var(--type-meta); margin-bottom:6px; color:var(--suite-text-muted);">
                    大阿卡納佔比：<strong>${escapeHtml(relations.majorRatio || '0%')}</strong>（${escapeHtml(relations.majorTheme || '')}）
                </div>
                <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:8px;">
                    <span class="suite-tag">🔥 權杖/火: ${elementCounts.火 || 0}</span>
                    <span class="suite-tag">💧 聖杯/水: ${elementCounts.水 || 0}</span>
                    <span class="suite-tag">💨 寶劍/風: ${elementCounts.風 || 0}</span>
                    <span class="suite-tag">🪙 錢幣/土: ${elementCounts.土 || 0}</span>
                </div>
                ${combosHtml ? `<div style="margin-top:6px;">${combosHtml}</div>` : ''}
            </div>
        `;

        visualBoard.innerHTML = `
            <div class="suite-board-title">🔮 塔羅開牌結果（${escapeHtml(reading.spreadName || reading.spread)}）</div>
            <div style="font-size: var(--type-meta); color:var(--suite-text-muted); margin-bottom:12px;">時辰因子：${escapeHtml(reading.timeFactor || '')} | 種子：${escapeHtml(reading.seed || '')}</div>
            <div class="tarot-cards-grid">${cardsHtml}</div>
            ${relationsHtml}
        `;
        visualBoard.hidden = false;

        const cardsGrid = visualBoard.querySelector('.tarot-cards-grid');
        if (cardsGrid) {
            cardsGrid.addEventListener('click', (e) => {
                const item = e.target.closest('.tarot-card-interactive');
                if (!item) return;
                const idx = item.dataset.tarotIdx;
                if (idx !== undefined && currentTarotReading && currentTarotReading.cards[idx]) {
                    showTarotModal(currentTarotReading.cards[idx]);
                }
            });
            cardsGrid.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                const item = e.target.closest('.tarot-card-interactive');
                if (!item) return;
                e.preventDefault();
                item.click();
            });
        }
    }

    function renderTarotNumerology(numerologyData) {
        if (!numerologyData || !numerologyData.soulCard) return;
        const soul = numerologyData.soulCard;
        const profile = numerologyData.lifeProfile || {};
        const birthday = numerologyData.birthdayNumber || {};
        const digitGrid = numerologyData.digitGrid || {};
        const imgPath = soul.imageUrl || (soul.image ? `/images/tarot/cards/${soul.image}` : '');
        const kwUp = soul.keywords ? soul.keywords.upright : null;
        const kwRev = soul.keywords ? soul.keywords.reversed : null;
        const gridCells = (digitGrid.cells || []).map((cell) => `
            <div class="numerology-grid-cell ${cell.present ? 'is-present' : 'is-empty'} count-${Math.min(cell.count, 4)}">
                <strong>${cell.number}</strong>
                ${cell.present ? `<span class="numerology-grid-count">${cell.count} 次</span>` : '<span class="numerology-grid-count">未出現</span>'}
            </div>`).join('');
        const missingNumbers = digitGrid.missingNumbers || [];
        const connections = digitGrid.connections || [];
        const connectionsMarkup = connections.length
            ? connections.map((line) => `<article class="numerology-line-card ${line.reinforced ? 'is-reinforced' : ''}">
                <div><span class="numerology-line-pattern">${escapeHtml(line.pattern.split('').join(' · '))}</span><h5>${escapeHtml(line.title)}</h5></div>
                <p>${escapeHtml(line.description)}</p>${line.reinforced ? '<small>盤面中重複出現</small>' : ''}
              </article>`).join('')
            : '<p class="numerology-empty-note">目前沒有形成完整連線。這只表示依本頁算法，對應數字沒有同時出現在生日盤面中；不代表缺少某種能力。</p>';

        visualBoard.innerHTML = `
            <div class="suite-board-title">🔢 生命靈數與靈魂象徵牌</div>
            <div class="tarot-numerology-board">
                <section class="numerology-identity-card">
                    <div class="numerology-identity-number">
                        <span class="num-sub-label">你的生命數</span>
                        <strong class="tarot-num-big">${escapeHtml(String(numerologyData.lifeNumber))}</strong>
                        <span class="numerology-date-label">${escapeHtml(numerologyData.birthDate || '')}</span>
                    </div>
                    <div class="tarot-num-card-center">
                        <div class="tarot-num-img-wrap tarot-card-interactive" role="button" tabindex="0" id="numerologySoulCardClick">
                            ${imgPath ? `<img src="${escapeHtml(imgPath)}" alt="${escapeHtml(soul.name)}" class="tarot-num-card-img">` : ''}
                        </div>
                        <div class="tarot-num-card-title">靈魂象徵牌 · ${escapeHtml(soul.name)} <small>(${escapeHtml(soul.nameEn || '')})</small></div>
                        <div class="numerology-astro-tags">${escapeHtml(soul.astro?.element || '')}${soul.astro?.element && soul.astro?.planet ? '・' : ''}${escapeHtml(soul.astro?.planet || '')}</div>
                    </div>
                    <div class="numerology-birthday-card"><span>生日數</span><strong>${escapeHtml(String(birthday.number || '—'))}</strong><b>${escapeHtml(birthday.title || '')}</b><small>由出生日歸約</small></div>
                </section>

                <section class="numerology-life-profile">
                    <div class="numerology-section-heading"><span>01</span><div><h3>${escapeHtml(profile.title || `${numerologyData.lifeNumber} 號生命數`)}｜核心傾向</h3><p>${escapeHtml(profile.essence || soul.summary || '')}</p></div></div>
                    <div class="numerology-insight-grid">
                        <article class="numerology-insight-card insight-strength"><span>容易發揮</span><p>${escapeHtml(profile.strength || '')}</p></article>
                        <article class="numerology-insight-card insight-balance"><span>壓力提醒</span><p>${escapeHtml(profile.overuse || '')}</p></article>
                        <article class="numerology-insight-card insight-relationship"><span>關係互動</span><p>${escapeHtml(profile.relationships || '')}</p></article>
                        <article class="numerology-insight-card insight-work"><span>工作發揮</span><p>${escapeHtml(profile.work || '')}</p></article>
                    </div>
                    <div class="numerology-practice"><b>今天可以試：</b>${escapeHtml(profile.practice || '')}<span><b>自我提問：</b>${escapeHtml(profile.reflection || '')}</span></div>
                </section>

                <div class="tarot-num-formula">
                    🧮 計算歷程：<strong>${escapeHtml(numerologyData.formula || numerologyData.steps?.join(' ➔ ') || '')}</strong>
                </div>

                <section class="numerology-grid-section">
                    <div class="numerology-section-heading"><span>02</span><div><h3>生日數字九宮格</h3><p>生日原始數字＋第一輪總和數字＋最終生命數。格中次數只表示數字出現次數，不等於特質分數。</p></div></div>
                    <div class="numerology-grid-layout">
                        <div class="numerology-digit-grid">${gridCells}</div>
                        <aside class="numerology-grid-reading">
                            <h4>盤面空缺數</h4>
                            ${missingNumbers.length
                                ? `<div class="numerology-missing-list">${missingNumbers.map((item) => `<article><b>${item.number}</b><span>${escapeHtml(item.reflection)}</span></article>`).join('')}</div>`
                                : '<p>依此計算方式，1–9 都有出現。這不是能力完整度測驗。</p>'}
                            <p class="numerology-grid-caution">空缺只指生日盤面沒有該數字，不代表你缺少某種能力；請把提問當作自我觀察線索。</p>
                        </aside>
                    </div>
                    <div class="numerology-lines-heading"><h4>九宮格連線</h4><span>${connections.length} 條形成</span></div>
                    <div class="numerology-lines-grid">${connectionsMarkup}</div>
                </section>

                ${kwUp ? `
                <section class="numerology-tarot-lens">
                    <div class="numerology-section-heading"><span>03</span><div><h3>塔羅原型的另一個視角</h3><p>生命數與大阿爾克那牌義並列參考，不把兩套系統混成單一分數。</p></div></div>
                <div class="tarot-num-traits-grid">
                    <div class="tarot-trait-card trait-upright">
                        <div class="tarot-trait-title">✨ 正位賦能 · 天賦特質</div>
                        <div class="tarot-trait-desc">
                            <span><b>核心主題：</b>${escapeHtml(kwUp.theme || '')}</span><br>
                            <span><b>天賦行動：</b>${escapeHtml(kwUp.action || '')}</span><br>
                            <span><b>前進方向：</b>${escapeHtml(kwUp.direction || '')}</span>
                        </div>
                    </div>
                    <div class="tarot-trait-card trait-reversed">
                        <div class="tarot-trait-title">⚠️ 逆位警惕 · 人生盲點</div>
                        <div class="tarot-trait-desc">
                            <span><b>潛在執念：</b>${escapeHtml(kwRev?.theme || '')}</span><br>
                            <span><b>容易陷入：</b>${escapeHtml(kwRev?.action || '')}</span><br>
                            <span><b>修煉功課：</b>${escapeHtml(kwRev?.direction || '')}</span>
                        </div>
                    </div>
                </div>
                </section>
                ` : ''}
                <p class="numerology-method-note">${escapeHtml(numerologyData.method?.limitations || numerologyData.note || '')} 九宮格與連線依頁面列明的計數口徑計算；不同生命靈數流派可能採用不同算法。</p>
                <div class="suite-followup-actions-bar">
                    <button type="button" class="suite-btn-email-inline js-open-result-email">
                        ✉️ 將此份完整報告寄到我的信箱 ➔
                    </button>
                </div>
            </div>
        `;
        visualBoard.hidden = false;

        const soulCardWrap = document.getElementById('numerologySoulCardClick');
        if (soulCardWrap) {
            soulCardWrap.addEventListener('click', () => {
                showTarotModal({
                    ...soul,
                    orientation: '正位',
                    position: '靈魂象徵牌'
                });
            });
            soulCardWrap.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                soulCardWrap.click();
            });
        }
    }

    async function renderTarotGallery(filter = 'all') {
        visualBoard.innerHTML = `
            <div class="suite-board-title">🗂️ 偉特塔羅 78 張牌庫圖鑑</div>
            <div class="tarot-gallery-filter-chips">
                <button type="button" class="gallery-chip ${filter === 'all' ? 'active' : ''}" data-filter="all">全部 (78)</button>
                <button type="button" class="gallery-chip ${filter === 'major' ? 'active' : ''}" data-filter="major">大阿爾克那 (22)</button>
                <button type="button" class="gallery-chip ${filter === 'wands' ? 'active' : ''}" data-filter="wands">權杖 (14)</button>
                <button type="button" class="gallery-chip ${filter === 'cups' ? 'active' : ''}" data-filter="cups">聖杯 (14)</button>
                <button type="button" class="gallery-chip ${filter === 'swords' ? 'active' : ''}" data-filter="swords">寶劍 (14)</button>
                <button type="button" class="gallery-chip ${filter === 'coins' ? 'active' : ''}" data-filter="coins">星幣 (14)</button>
            </div>
            <div class="tarot-gallery-loading" id="tarotGalleryLoading" style="text-align:center; padding:20px; color:var(--suite-text-muted);">正在載入牌庫…</div>
            <div class="tarot-gallery-grid" id="tarotGalleryGrid"></div>
        `;
        visualBoard.hidden = false;

        try {
            if (!tarotAllCards) {
                const res = await fetch('/api/tarot/cards');
                const data = await res.json();
                if (data.success && data.cards) {
                    tarotAllCards = data.cards;
                }
            }
            const grid = document.getElementById('tarotGalleryGrid');
            const loading = document.getElementById('tarotGalleryLoading');
            if (loading) loading.style.display = 'none';

            let list = tarotAllCards || [];
            if (filter !== 'all') {
                list = list.filter((c) => c.suit === filter);
            }

            if (grid) {
                grid.innerHTML = list.map((card) => `
                    <div class="tarot-gallery-card tarot-card-interactive" role="button" tabindex="0" data-card-id="${card.id}">
                        <div class="tarot-gallery-img-wrap">
                            <img src="${card.imageUrl || ('/images/tarot/cards/' + card.image)}" alt="${escapeHtml(card.name)}" loading="lazy">
                        </div>
                        <div class="tarot-gallery-name">${escapeHtml(card.name)}</div>
                        <div class="tarot-gallery-en">${escapeHtml(card.nameEn || '')}</div>
                    </div>
                `).join('');

                grid.addEventListener('click', (e) => {
                    const el = e.target.closest('.tarot-gallery-card');
                    if (!el) return;
                    const cardId = Number(el.dataset.cardId);
                    const found = list.find((c) => c.id === cardId);
                    if (found) {
                        showTarotModal({
                            ...found,
                            orientation: '正位',
                            position: '牌庫檢視'
                        });
                    }
                });
                grid.addEventListener('keydown', (e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    const el = e.target.closest('.tarot-gallery-card');
                    if (!el) return;
                    e.preventDefault();
                    el.click();
                });
            }

            const filterChips = visualBoard.querySelectorAll('.gallery-chip');
            filterChips.forEach((btn) => {
                btn.addEventListener('click', () => {
                    renderTarotGallery(btn.dataset.filter);
                });
            });
        } catch (e) {
            console.error('Failed to load gallery:', e);
        }
    }

    function showTarotModal(card) {
        if (!card) return;
        const isUpright = card.orientation !== '逆位';
        const imgPath = card.imageUrl || (card.image ? `/images/tarot/cards/${card.image}` : '');
        const kwUp = card.keywords?.upright || {};
        const kwRev = card.keywords?.reversed || {};

        let modalEl = document.getElementById('tarotCardModal');
        if (!modalEl) {
            modalEl = document.createElement('div');
            modalEl.id = 'tarotCardModal';
            modalEl.className = 'tarot-modal-mask';
            document.body.appendChild(modalEl);
        }

        modalEl.innerHTML = `
            <div class="tarot-modal-dialog">
                <button type="button" class="tarot-modal-close" aria-label="關閉">&times;</button>
                <div class="tarot-modal-body">
                    <div class="tarot-modal-img-col">
                        <div class="tarot-modal-img-wrap ${isUpright ? 'upright' : 'reversed'}">
                            ${imgPath ? `<img src="${escapeHtml(imgPath)}" alt="${escapeHtml(card.name)}" class="tarot-modal-img ${isUpright ? '' : 'reversed'}">` : ''}
                        </div>
                    </div>
                    <div class="tarot-modal-info-col">
                        <div class="tarot-modal-header">
                            <h2 class="tarot-modal-title">${escapeHtml(card.name)} <small>${escapeHtml(card.nameEn || '')}</small></h2>
                            <div class="tarot-modal-tags">
                                <span class="tarot-orientation ${isUpright ? 'upright' : 'reversed'}">${isUpright ? '正位' : '逆位'}</span>
                                ${card.position ? `<span class="tarot-pos-badge">${escapeHtml(card.position)}</span>` : ''}
                                ${card.isMajor || card.is_major ? '<span class="tarot-major-tag">★ 大阿爾克那</span>' : ''}
                                ${card.element ? `<span class="suite-tag">屬${escapeHtml(card.element)}</span>` : ''}
                            </div>
                        </div>

                        ${card.astro ? `
                            <div class="tarot-modal-astro">
                                🌌 <strong>占星對應：</strong>元素 ${escapeHtml(card.astro.element || '')} · ${escapeHtml(card.astro.planet || '')}${card.astro.note ? `（${escapeHtml(card.astro.note)}）` : ''}
                            </div>
                        ` : ''}

                        ${card.summary ? `
                            <div class="tarot-modal-summary">
                                「${escapeHtml(card.summary)}」
                            </div>
                        ` : ''}

                        <div class="tarot-modal-kw-section">
                            <div class="tarot-kw-box upright">
                                <div class="kw-box-title">🌟 正位牌義關鍵字</div>
                                <div class="kw-box-row"><span>主題：</span><strong>${escapeHtml(kwUp.theme || '—')}</strong></div>
                                <div class="kw-box-row"><span>行動：</span><strong>${escapeHtml(kwUp.action || '—')}</strong></div>
                                <div class="kw-box-row"><span>方向：</span><strong>${escapeHtml(kwUp.direction || '—')}</strong></div>
                            </div>
                            <div class="tarot-kw-box reversed">
                                <div class="kw-box-title">🔄 逆位牌義關鍵字</div>
                                <div class="kw-box-row"><span>主題：</span><strong>${escapeHtml(kwRev.theme || '—')}</strong></div>
                                <div class="kw-box-row"><span>行動：</span><strong>${escapeHtml(kwRev.action || '—')}</strong></div>
                                <div class="kw-box-row"><span>方向：</span><strong>${escapeHtml(kwRev.direction || '—')}</strong></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        modalEl.style.display = 'flex';
        document.body.style.overflow = 'hidden';

        const closeModal = () => {
            modalEl.style.display = 'none';
            document.body.style.overflow = '';
        };

        const closeBtn = modalEl.querySelector('.tarot-modal-close');
        if (closeBtn) closeBtn.onclick = closeModal;
        modalEl.onclick = (e) => {
            if (e.target === modalEl) closeModal();
        };

        const onEsc = (e) => {
            if (e.key === 'Escape') {
                closeModal();
                document.removeEventListener('keydown', onEsc);
            }
        };
        document.addEventListener('keydown', onEsc);
    }

    function renderBazi(chart) {
        if (!chart || !chart.fourPillars) return;
        const pillars = chart.fourPillars;
        const tableHtml = `
            <table class="bazi-pillars-table">
                <thead>
                    <tr>${pillars.map((p) => `<th class="bazi-pillar-head">${escapeHtml(p.label)}</th>`).join('')}</tr>
                </thead>
                <tbody>
                    <tr>${pillars.map((p) => `<td class="bazi-god-cell">${escapeHtml(p.tenGod || '日主')}</td>`).join('')}</tr>
                    <tr>${pillars.map((p) => `<td><span class="bazi-char-cell ${elementClass(p.element)}">${escapeHtml(p.stem)}</span><br><span class="bazi-element-pill">${escapeHtml(p.element)}</span></td>`).join('')}</tr>
                    <tr>${pillars.map((p) => `<td><span class="bazi-char-cell ${elementClass(p.branchElement)}">${escapeHtml(p.branch)}</span><br><span class="bazi-element-pill">${escapeHtml(p.branchElement)}</span></td>`).join('')}</tr>
                    <tr>${pillars.map((p) => `<td class="bazi-hidden-cell">${(p.hiddenStems || []).map((h) => `${escapeHtml(h.stem)} <small>(${escapeHtml(h.tenGod)})</small>`).join('<br>')}</td>`).join('')}</tr>
                    <tr>${pillars.map((p) => `<td style="font-size: var(--type-caption); color:var(--suite-text-muted);">${escapeHtml(p.nayin || '')}<br><span style="color:var(--suite-primary);">${escapeHtml(p.changsheng || '')}</span></td>`).join('')}</tr>
                </tbody>
            </table>
        `;

        const strength = chart.strengthAnalysis || {};
        const geju = chart.geju || {};
        const diagnosisHtml = `
            <div style="background:var(--suite-bg-card, rgba(255,255,255,0.03)); border:1px solid var(--suite-border); border-radius:8px; padding:12px; margin:12px 0;">
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                    <div>日主格局：<strong style="color:var(--suite-primary);">${escapeHtml(geju.name || '')}</strong></div>
                    <div>身強身弱：<strong style="color:var(--suite-primary);">${escapeHtml(strength.strength || '')}</strong>（${escapeHtml(strength.isDeLing || '')}）</div>
                </div>
                <div style="font-size: var(--type-meta); color:var(--suite-text-muted); margin-bottom:4px;">
                    喜用神：<strong style="color:#22c55e;">${escapeHtml(strength.usefulGod || '順應五行生剋')}</strong>
                </div>
                <div style="font-size: var(--type-meta); color:var(--suite-text-muted);">
                    忌神：<strong style="color:#ef4444;">${escapeHtml(strength.tabooGod || '過旺五行')}</strong>
                </div>
            </div>
        `;

        const counts = chart.fiveElements?.counts || {};
        const percentages = chart.fiveElements?.percentages || {};
        const elementsHtml = `
            <div class="five-elements-meter">
                <div style="font-size: var(--type-meta); font-weight:700; margin-bottom:8px; color:var(--suite-text-muted);">
                    五行力量分佈（日主：<strong class="${elementClass(chart.dayMaster?.element)}">${escapeHtml(chart.dayMaster?.stem)}[${escapeHtml(chart.dayMaster?.element)}]</strong>）
                </div>
                <div class="five-elements-grid">
                    <div class="element-item element-wood">木 <span class="element-count-badge">${counts.木 || 0} (${percentages.木 || 0}%)</span></div>
                    <div class="element-item element-fire">火 <span class="element-count-badge">${counts.火 || 0} (${percentages.火 || 0}%)</span></div>
                    <div class="element-item element-earth">土 <span class="element-count-badge">${counts.土 || 0} (${percentages.土 || 0}%)</span></div>
                    <div class="element-item element-metal">金 <span class="element-count-badge">${counts.金 || 0} (${percentages.金 || 0}%)</span></div>
                    <div class="element-item element-water">水 <span class="element-count-badge">${counts.水 || 0} (${percentages.水 || 0}%)</span></div>
                </div>
            </div>
        `;

        const shenshaList = (chart.shensha || []).map((s) => `
            <span class="suite-tag ${s.type === '吉' ? 'auspicious' : s.type === '凶' ? 'inauspicious' : ''}" title="${escapeHtml(s.desc)}">
                ${escapeHtml(s.name)}
            </span>
        `).join(' ');

        const shenshaHtml = shenshaList ? `
            <div style="margin:12px 0;">
                <div style="font-size: var(--type-meta); font-weight:700; margin-bottom:6px; color:var(--suite-text-muted);">命帶神煞</div>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">${shenshaList}</div>
            </div>
        ` : '';

        const luckCyclesHtml = (chart.luckCycles || []).length > 0 ? `
            <div style="font-size: var(--type-meta); font-weight:700; margin-bottom:6px; color:var(--suite-text-muted);">大運排盤</div>
            <div class="luck-cycles-scroller">
                ${chart.luckCycles.map((c) => `
                    <div class="luck-cycle-card">
                        <div class="luck-cycle-ganzhi">${escapeHtml(c.ganzhi)}</div>
                        <div class="luck-cycle-age">${escapeHtml(c.startAge)}~${escapeHtml(c.endAge)}歲</div>
                        <div style="font-size: var(--type-micro); color:var(--suite-text-muted);">${escapeHtml(c.startYear)}~${escapeHtml(c.endYear)}</div>
                    </div>
                `).join('')}
            </div>
        ` : '';

        const boardTitle = chart.koreanSaju
            ? `🇰🇷 韓式現代四柱命盤 (K-Saju · 18장 평생사주) · 西曆 ${escapeHtml(chart.profile?.solarDate || '')} · 農曆 ${escapeHtml(chart.profile?.lunar || '')}`
            : `📜 四柱八字命盤（${escapeHtml(chart.profile?.solarDate || '')} · 農曆 ${escapeHtml(chart.profile?.lunar || '')}）`;

        let sajuHeaderHtml = '';
        if (chart.koreanSaju) {
            const ks = chart.koreanSaju;
            const arch = ks.archetype || {};
            const em = ks.energyMeter || {};
            const feb = ks.fiveElementsBalance || {};
            const remedy = feb.primaryRemedy || {};
            const palaces = ks.palaceBreakdown || [];
            const chapters = ks.chapters || [];

            const sajuScore = (typeof em.score === 'number' && Number.isFinite(em.score))
                ? em.score
                : (Number.isFinite(Number(em.score)) ? Number(em.score) : 50);
            let visualPercent = 50;
            let activeTier = 3;
            if (sajuScore < 36) {
                activeTier = 1;
                visualPercent = Math.max(5, (sajuScore / 35) * 20);
            } else if (sajuScore <= 46) {
                activeTier = 2;
                visualPercent = 20 + ((sajuScore - 36) / 10) * 20;
            } else if (sajuScore <= 52) {
                activeTier = 3;
                visualPercent = 40 + ((sajuScore - 47) / 5) * 20;
            } else if (sajuScore <= 64) {
                activeTier = 4;
                visualPercent = 60 + ((sajuScore - 53) / 11) * 20;
            } else {
                activeTier = 5;
                visualPercent = 80 + (Math.min(35, sajuScore - 65) / 35) * 20;
            }
            visualPercent = Math.min(100, Math.max(4, Math.round(visualPercent * 10) / 10));
            const pinPercent = Math.min(95, Math.max(5, visualPercent));

            sajuHeaderHtml = `
                <div class="saju-dashboard">
                    <!-- 1. 日干靈魂原型卡 (Ilgan Soul Archetype) -->
                    <div class="saju-archetype-card">
                        <div class="saju-archetype-header">
                            <div class="saju-archetype-title">
                                <span>🇰🇷 靈魂原型：${escapeHtml(arch.title || '')}</span>
                                <small style="font-size: 15px; color: var(--suite-text-muted);">（${escapeHtml(arch.chineseTitle || '')}）</small>
                            </div>
                            <span class="saju-mbti-badge">東方 MBTI：${escapeHtml(arch.mbtiResonance || '')}</span>
                        </div>
                        <div class="saju-keywords-row">
                            ${(arch.coreKeywords || []).map(k => `<span class="saju-keyword-tag"># ${escapeHtml(k)}</span>`).join('')}
                        </div>
                        <p style="font-size: 15.5px; line-height: 1.7; margin-bottom: 8px;">
                            <strong>【核心性格】</strong>${escapeHtml(arch.strengths || '')}
                        </p>
                        <p style="font-size: 15px; color: var(--suite-text-muted); line-height: 1.6; margin-bottom: 0;">
                            <strong>【隱藏盲點】</strong>${escapeHtml(arch.vulnerabilities || '')}
                        </p>
                    </div>

                    <!-- 2. 身強身弱能量天秤 (Singang / Sinyak Energy Meter) -->
                    <div class="saju-meter-box">
                        <div class="saju-meter-header">
                            <span class="saju-meter-title">⚖️ 身強身弱能量天秤 (신강·신약 밸런스)</span>
                            <span class="saju-meter-score">${sajuScore} 分 · ${escapeHtml(em.levelChinese || '')}</span>
                        </div>
                        <div class="saju-meter-track-container">
                            <div class="saju-meter-pin tier-${activeTier}" style="left: ${pinPercent}%;">
                                <span class="saju-meter-pin-badge">${sajuScore}分</span>
                                <div class="saju-meter-pin-caret"></div>
                            </div>
                            <div class="saju-meter-track">
                                <div class="saju-meter-fill" style="width: ${visualPercent}%;"></div>
                                <div class="saju-meter-ticks">
                                    <span style="left: 20%;"></span>
                                    <span style="left: 40%;"></span>
                                    <span style="left: 60%;"></span>
                                    <span style="left: 80%;"></span>
                                </div>
                            </div>
                        </div>
                        <div class="saju-meter-legend">
                            <div class="saju-legend-item ${activeTier === 1 ? 'active active-tier-1' : ''}">
                                <div class="saju-legend-label">極弱</div>
                                <div class="saju-legend-range">0~35</div>
                            </div>
                            <div class="saju-legend-item ${activeTier === 2 ? 'active active-tier-2' : ''}">
                                <div class="saju-legend-label">身弱</div>
                                <div class="saju-legend-range">36~46</div>
                            </div>
                            <div class="saju-legend-item ${activeTier === 3 ? 'active active-tier-3' : ''}">
                                <div class="saju-legend-label">中和</div>
                                <div class="saju-legend-range">47~52</div>
                            </div>
                            <div class="saju-legend-item ${activeTier === 4 ? 'active active-tier-4' : ''}">
                                <div class="saju-legend-label">身強</div>
                                <div class="saju-legend-range">53~64</div>
                            </div>
                            <div class="saju-legend-item ${activeTier === 5 ? 'active active-tier-5' : ''}">
                                <div class="saju-legend-label">極旺</div>
                                <div class="saju-legend-range">65~100</div>
                            </div>
                        </div>
                        <div class="saju-meter-desc">
                            <strong>【能量解析】</strong>${escapeHtml(em.description || '')}
                            <span class="saju-meter-subdesc">（得令 ${Number(em.details?.deungryeong || 0)}% + 得地 ${Number(em.details?.deungji || 0)}% + 得勢 ${Number(em.details?.deungse || 0)}%）</span>
                        </div>
                    </div>

                    <!-- 3. 缺失五行生活開運錦囊 (Lifestyle Remedies - 개운법) -->
                    <div class="saju-remedy-card">
                        <div class="saju-remedy-title">
                            <i data-lucide="sparkles"></i> 缺失五行生活開運錦囊 (결핍 오행 개운법)
                            ${feb.missingElements?.length ? `<span class="suite-tag" style="background:#ef4444; color:#fff; font-size:13px; margin-left:6px;">缺${escapeHtml(feb.missingElements.join('、'))}</span>` : '<span class="suite-tag" style="background:#10b981; color:#fff; font-size:13px; margin-left:6px;">五行流通俱全</span>'}
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-top: 10px;">
                            <div class="saju-remedy-subcard">
                                <strong>🎨 補運穿著色彩：</strong>
                                <div style="font-size: 14.5px; margin-top: 2px;">${escapeHtml((remedy.colors || []).join('、'))}</div>
                            </div>
                            <div class="saju-remedy-subcard">
                                <strong>🧭 幸運吉方：</strong>
                                <div style="font-size: 14.5px; margin-top: 2px;">${escapeHtml((remedy.luckyDirections || []).join('、'))}</div>
                            </div>
                            <div class="saju-remedy-subcard">
                                <strong>🥗 飲食養生建議：</strong>
                                <div style="font-size: 14.5px; margin-top: 2px;">${escapeHtml((remedy.dietWellness || []).slice(0, 2).join('、'))}</div>
                            </div>
                        </div>
                        <div class="saju-remedy-action">
                            <strong>【日常開運微行動】</strong>${escapeHtml(remedy.actionAdvice || '')}
                        </div>
                    </div>

                    <!-- 4. 四柱宮位四幕人生 (궁위론 4대 영역) -->
                    <div style="margin: 6px 0;">
                        <div style="font-size: 16px; font-weight: 750; margin-bottom: 8px;">🏛️ 四柱宮位四幕人生劇本 (궁위론)</div>
                        <div class="saju-palaces-grid">
                            ${palaces.map(p => `
                                <div class="saju-palace-card">
                                    <div class="saju-palace-title">${escapeHtml(p.hangul)}</div>
                                    <div class="saju-palace-age">${escapeHtml(p.ageRange)}</div>
                                    <div class="saju-palace-value">${escapeHtml(p.pillarValue)}</div>
                                    <div style="font-size: 13.5px; color: var(--suite-primary); font-weight: 600;">${escapeHtml(p.tenGod)} · ${escapeHtml(p.changsheng)}</div>
                                    <div style="font-size: 13px; color: var(--suite-text-muted); line-height: 1.4; margin-top: 2px;">${escapeHtml(p.role)}</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- 5. 18章平生四柱解碼目錄 (18장 목차) -->
                    <details class="suite-details" style="margin-top: 10px; background: rgba(0,0,0,0.02); border-radius: 10px; border: 1px dashed var(--suite-border);">
                        <summary style="font-weight: 750; color: #be123c; cursor: pointer; padding: 10px 14px;">
                            📋 點擊展開查看：韓式平生四柱 18 章解析目錄架構 (18장 평생사주 목차)
                        </summary>
                        <div style="padding: 10px 14px; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 8px;">
                            ${chapters.map(c => `
                                <div style="font-size: 14px; padding: 6px 8px; border-bottom: 1px solid rgba(0,0,0,0.04);">
                                    <strong>第 ${c.chapter} 章：${escapeHtml(c.title)}</strong>
                                    <div style="font-size: 12.5px; color: var(--suite-text-muted);">${escapeHtml(c.desc)}</div>
                                </div>
                            `).join('')}
                        </div>
                    </details>
                </div>
            `;
        }

        visualBoard.innerHTML = `
            <div class="suite-board-title">${boardTitle}</div>
            ${sajuHeaderHtml}
            ${tableHtml}
            ${diagnosisHtml}
            ${elementsHtml}
            ${shenshaHtml}
            ${luckCyclesHtml}
        `;
        visualBoard.hidden = false;
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }

        // 袁天罡稱骨算命卡
        const chengguBox = document.getElementById('chengguBox');
        if (chengguBox) {
            if (chart.chenggu) {
                const cg = chart.chenggu;
                chengguBox.innerHTML = `
                    <div class="chenggu-card" style="background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border: 1.5px solid #f59e0b; border-radius: 12px; padding: 18px 20px; box-shadow: 0 4px 14px rgba(245, 158, 11, 0.15);">
                        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 10px;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span class="suite-tag" style="background: #b45309; color: #fff; font-weight: 800; font-size: 13.5px;">⚖️ 袁天罡稱骨算命</span>
                                <h3 style="margin: 0; font-size: 18px; font-weight: 800; color: #78350f;">骨重：<span style="color: #b45309;">${escapeHtml(cg.weightLabel || '')}</span></h3>
                            </div>
                            <span class="suite-tag" style="background: #fde68a; color: #92400e; font-weight: 700;">${escapeHtml(cg.grade || '吉凶平穩')}</span>
                        </div>
                        <div class="chenggu-poem" style="background: rgba(255, 255, 255, 0.7); border: 1px solid rgba(245, 158, 11, 0.45); padding: 12px 14px; border-radius: 6px; font-size: 15.5px; font-weight: 700; color: #78350f; line-height: 1.7; margin-bottom: 10px; font-family: var(--font-serif, serif);">
                            ${escapeHtml(cg.poem || '')}
                        </div>
                        <p style="margin: 0; font-size: 15.5px; color: #92400e; line-height: 1.65;">
                            <strong>【骨重批註】</strong>${escapeHtml(cg.interp || cg.interpretation || '')}
                        </p>
                    </div>
                `;
                chengguBox.style.display = 'block';
            } else {
                chengguBox.style.display = 'none';
            }
        }

        // 五運六氣與子午流注養生卡
        const yunqiBox = document.getElementById('yunqiBox');
        if (yunqiBox) {
            if (chart.yunqiWellness) {
                const yq = chart.yunqiWellness;
                const solar = yq.solarTermWellness || {};
                const meridian = yq.meridianClock || {};
                yunqiBox.innerHTML = `
                    <div class="yunqi-card" style="background: var(--suite-bg-card, rgba(255,255,255,0.03)); border: 1.5px solid var(--suite-border); border-radius: 12px; padding: 18px 20px; box-shadow: 0 4px 14px rgba(0,0,0,0.06);">
                        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span class="suite-tag" style="background: #ecfdf5; color: #065f46; font-weight: 800; font-size: 13.5px;">🌿 中醫五運六氣</span>
                                <h3 style="margin: 0; font-size: 17.5px; font-weight: 800; color: var(--suite-primary);">體質稟賦與節氣經絡養生</h3>
                            </div>
                            <span class="suite-tag" style="background: #e0f2fe; color: #0369a1; font-weight: 700;">當前節氣：${escapeHtml(solar.currentSolarTerm || '順應四時')}</span>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; margin-bottom: 12px;">
                            <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--suite-border); border-radius: 8px; padding: 12px;">
                                <div style="font-weight: 700; color: var(--suite-primary); margin-bottom: 4px; font-size: 15.5px;">🧬 出生年五運六氣稟賦</div>
                                <div style="font-size: 15px; color: var(--suite-text); line-height: 1.6;">${escapeHtml(yq.birthYunqi?.summary || '稟天地五行之氣，五臟平穩')}</div>
                            </div>
                            <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--suite-border); border-radius: 8px; padding: 12px;">
                                <div style="font-weight: 700; color: var(--suite-primary); margin-bottom: 4px; font-size: 15.5px;">🌊 當前流年客氣與司天在泉</div>
                                <div style="font-size: 15px; color: var(--suite-text); line-height: 1.6;">${escapeHtml(yq.annualYunqi?.summary || '司天在泉調和氣運')}</div>
                            </div>
                        </div>
                        <div style="background: rgba(240, 253, 244, 0.15); border: 1px solid rgba(16, 185, 129, 0.35); padding: 12px 14px; border-radius: 6px; margin-bottom: 10px; font-size: 15px; line-height: 1.7;">
                            <strong>🍲 節氣飲食調養：</strong>${escapeHtml(solar.dietAdvice || '')}<br>
                            <strong>🧘 起居與導引：</strong>${escapeHtml(solar.lifestyleAdvice || '')}<br>
                            <strong>📍 推薦養生穴位：</strong>${escapeHtml(solar.acupointAdvice || '')}
                        </div>
                        <div style="font-size: 15px; color: var(--suite-text-muted); display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            <span>⏱️ <strong>子午流注當前經絡：</strong>【${escapeHtml(meridian.shichen || '')} · ${escapeHtml(meridian.meridian || '')}】</span>
                            <span>${escapeHtml(meridian.action || '')}</span>
                        </div>
                    </div>
                `;
                yunqiBox.style.display = 'block';
            } else {
                yunqiBox.style.display = 'none';
            }
        }
    }

    function renderFengShui(report) {
        if (!report) return;

        function buildGoldenSlotsHtml(slots) {
            if (!Array.isArray(slots) || slots.length === 0) return '';
            const rows = slots.map(s => `
                <tr style="border-bottom:1px solid var(--suite-border);">
                    <td style="padding:8px 10px; font-weight:800; color:#b45309;">Top ${escapeHtml(s.rank || 1)}</td>
                    <td style="padding:8px 10px; font-weight:700;">${escapeHtml(s.date || '')}</td>
                    <td style="padding:8px 10px; color:var(--suite-primary); font-weight:600;">${escapeHtml(s.shichen || '')}</td>
                    <td style="padding:8px 10px; font-size:15px; color:var(--suite-text-muted);">${escapeHtml(s.qimenDun || '')}</td>
                    <td style="padding:8px 10px;"><strong style="color:#059669;">${escapeHtml(s.bestDirection || '')}</strong></td>
                    <td style="padding:8px 10px;">${escapeHtml(s.door || '')} · ${escapeHtml(s.star || '')}</td>
                    <td style="padding:8px 10px;"><span class="suite-tag auspicious">${escapeHtml(s.grade || '大吉')}</span></td>
                    <td style="padding:8px 10px; font-size:15px; color:var(--suite-text);">${escapeHtml(s.reason || '')}</td>
                </tr>
            `).join('');
            return `
                <div class="golden-slots-card" style="background:var(--suite-bg-card, rgba(255,255,255,0.03)); border:1.5px solid var(--suite-border); border-radius:12px; padding:16px 18px; margin-top:16px; box-shadow:0 4px 14px rgba(0,0,0,0.06);">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span class="suite-tag" style="background:#b45309; color:#fff; font-weight:800;">⚡ 奇門 × 八字</span>
                            <h4 style="margin:0; font-size:16.5px; font-weight:800; color:var(--suite-primary);">「吉時獵手」黃金時辰 Top 5</h4>
                        </div>
                        <span class="suite-tag" style="background:#fef3c7; color:#92400e; font-weight:700;">福主不沖 · 奇門吉門得使</span>
                    </div>
                    <div style="overflow-x:auto;">
                        <table style="width:100%; border-collapse:collapse; font-size:15px;">
                            <thead>
                                <tr style="border-bottom:1.5px solid var(--suite-border); color:var(--suite-text-muted);">
                                    <th style="padding:6px 10px; text-align:left;">排名</th>
                                    <th style="padding:6px 10px; text-align:left;">公曆日期</th>
                                    <th style="padding:6px 10px; text-align:left;">時辰</th>
                                    <th style="padding:6px 10px; text-align:left;">奇門局象</th>
                                    <th style="padding:6px 10px; text-align:left;">大吉方位</th>
                                    <th style="padding:6px 10px; text-align:left;">吉門吉星</th>
                                    <th style="padding:6px 10px; text-align:left;">吉度</th>
                                    <th style="padding:6px 10px; text-align:left;">吉格理由</th>
                                </tr>
                            </thead>
                            <tbody>${rows}</tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        function buildMenZhuZaoHtml(m) {
            if (!m) return '';
            const warnHtml = Array.isArray(m.warnings) && m.warnings.length > 0 ? `
                <div style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.45); padding:10px 14px; border-radius:6px; margin-top:8px; font-size:15px; color:#ef4444; line-height:1.6;">
                    <strong>⚠️ 格局提醒：</strong>${escapeHtml(m.warnings.join('；'))}
                </div>
            ` : '';
            const remHtml = Array.isArray(m.remedies) && m.remedies.length > 0 ? `
                <div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.35); padding:10px 14px; border-radius:6px; margin-top:6px; font-size:15px; color:#065f46; line-height:1.6;">
                    <strong>💡 調理化解：</strong>${escapeHtml(m.remedies.join('；'))}
                </div>
            ` : '';

            return `
                <div class="menzhuzao-card" style="background:linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%); border:1.5px solid #10b981; border-radius:12px; padding:16px 18px; margin-top:16px; box-shadow:0 4px 14px rgba(16,185,129,0.12);">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span class="suite-tag" style="background:#065f46; color:#fff; font-weight:800;">📖 《陽宅三要》</span>
                            <h4 style="margin:0; font-size:17px; font-weight:800; color:#064e3b;">門・主・灶配星：【${escapeHtml(m.patternName || '')}】</h4>
                        </div>
                        <span class="suite-tag ${m.grade === '大吉' || m.grade === '吉' ? 'auspicious' : 'inauspicious'}">${escapeHtml(m.grade || '中平')}</span>
                    </div>
                    ${m.classicQuote ? `<div style="font-size:15px; font-style:italic; color:#047857; margin-bottom:6px; font-family:var(--font-serif, serif); line-height:1.6;">「${escapeHtml(m.classicQuote)}」</div>` : ''}
                    ${warnHtml}
                    ${remHtml}
                </div>
            `;
        }

        if (report.mode === 'shaqi') {
            visualBoard.innerHTML = `
                <div class="suite-board-title">⚠️ 風水形煞診斷報告（${escapeHtml(report.shaName)}）</div>
                <div style="background:var(--suite-bg-card, rgba(255,255,255,0.03)); border:1px solid var(--suite-border); border-radius:8px; padding:16px;">
                    <div style="font-size: var(--type-label); font-weight:700; color:var(--suite-primary); margin-bottom:8px;">${escapeHtml(report.shaName)} · ${escapeHtml(report.type)}</div>
                    <p style="font-size: var(--type-reading); margin-bottom:12px;">${escapeHtml(report.desc)}</p>
                    <div style="background:rgba(239, 68, 68, 0.1); border:1px solid rgba(239, 68, 68, 0.45); padding:10px; border-radius:4px; font-size: var(--type-label);">
                        <strong>💡 化解之道：</strong>${escapeHtml(report.remedy)}
                    </div>
                </div>
            `;
            visualBoard.hidden = false;
            return;
        }

        if (report.mode === 'zeri') {
            const datesHtml = (report.auspiciousDates || []).map((d) => `
                <tr style="border-bottom:1px solid var(--suite-border);">
                    <td style="padding:8px; font-weight:700;">${escapeHtml(d.day)}</td>
                    <td style="padding:8px; color:var(--suite-primary);">${escapeHtml(d.stemBranch)}</td>
                    <td style="padding:8px;"><span class="suite-tag auspicious">${escapeHtml(d.jianXing)}</span></td>
                    <td style="padding:8px; font-size: var(--type-meta);">${escapeHtml(d.gods)}</td>
                    <td style="padding:8px; font-size: var(--type-meta); color:var(--suite-text-muted);">${escapeHtml(d.bestHours)}</td>
                </tr>
            `).join('');

            visualBoard.innerHTML = `
                <div class="suite-board-title">📅 傳統擇日吉時推薦（${escapeHtml(report.matter)} · ${escapeHtml(report.year)}年${escapeHtml(report.month)}月）</div>
                <div style="display:flex; gap:12px; flex-wrap:wrap; margin-bottom:12px; font-size: var(--type-meta);">
                    <div style="background:rgba(239,68,68,0.1); padding:6px 10px; border-radius:4px; color:#ef4444;">⚠️ ${escapeHtml(report.suiPoWarning)}</div>
                    <div style="background:rgba(245,158,11,0.1); padding:6px 10px; border-radius:4px; color:#f59e0b;">⚠️ ${escapeHtml(report.sanShaWarning)}</div>
                </div>
                <table style="width:100%; border-collapse:collapse; font-size: var(--type-label); margin-top:8px;">
                    <thead>
                        <tr style="background:var(--suite-bg-card); border-bottom:2px solid var(--suite-border);">
                            <th style="padding:8px; text-align:left;">公曆吉日</th>
                            <th style="padding:8px; text-align:left;">日柱干支</th>
                            <th style="padding:8px; text-align:left;">建除十二神</th>
                            <th style="padding:8px; text-align:left;">吉神星曜</th>
                            <th style="padding:8px; text-align:left;">吉利時辰</th>
                        </tr>
                    </thead>
                    <tbody>${datesHtml}</tbody>
                </table>
                ${buildGoldenSlotsHtml(report.qimenGoldenSlots || report.goldenSlots)}
            `;
            visualBoard.hidden = false;
            return;
        }

        // 陽宅分析
        const dir = report.eightMansions?.directions || {};
        const house = report.house || '';
        const annual = report.flyingStars?.annual || {};
        const base = report.flyingStars?.base || {};

        const layout = [
            { key: '東南', name: '東南 (巽)' }, { key: '南', name: '南 (離)' }, { key: '西南', name: '西南 (坤)' },
            { key: '東', name: '東 (震)' },     { key: '中', name: '中宮' },     { key: '西', name: '西 (兌)' },
            { key: '東北', name: '東北 (艮)' }, { key: '北', name: '北 (坎)' }, { key: '西北', name: '西北 (乾)' }
        ];

        const auspiciousStars = new Set(['生氣', '天醫', '延年', '伏位']);

        const FENGSHUI_CATALOG_LABELS = {
            "space.entryway": "玄關", "space.living_room": "客廳", "space.dining_room": "餐廳", "space.master_bedroom": "主臥室",
            "space.second_bedroom": "次臥室", "space.children_room": "兒童房", "space.elder_room": "長輩房", "space.study": "書房",
            "space.studio": "工作室", "space.kitchen": "廚房", "space.bathroom": "浴室", "space.toilet": "廁所",
            "space.storage": "儲藏室", "space.dressing_room": "更衣室", "space.other_room": "其他房間",
            "door.main": "大門", "door.secondary": "次要門", "window.standard": "窗戶", "door.balcony": "陽台", "opening.lightwell": "天井",
            "furniture.bed": "睡床", "furniture.sofa": "沙發", "furniture.desk": "書桌", "furniture.dining_table": "餐桌",
            "furniture.shrine": "神位/佛堂", "furniture.tv_cabinet": "電視櫃", "furniture.coffee_table": "茶几",
            "furniture.vanity": "梳妝台", "furniture.wardrobe": "衣櫃", "furniture.shelf": "收納架", "furniture.plant": "綠植盆栽",
            "appliance.stove": "瓦斯爐/灶", "appliance.refrigerator": "冰箱", "appliance.sink": "水槽", "appliance.washing_machine": "洗衣機",
            "appliance.water_heater": "熱水器", "appliance.air_conditioner": "冷氣機", "appliance.microwave": "微波爐/烤箱",
            "appliance.water_dispenser": "飲水機", "appliance.aquarium": "魚缸/水景", "appliance.audio": "音響", "appliance.air_purifier": "空氣清淨機",
            "circulation.entry": "主玄關走道", "circulation.hallway": "室內長廊", "circulation.stairs": "樓梯", "circulation.elevator": "電梯",
            "exterior.mingtang": "明堂/開闊地", "exterior.road_rush": "路沖", "exterior.sky_cut": "天斬煞", "exterior.reverse_bow": "反弓水/路",
            "exterior.wall_knife": "高樓壁刀", "exterior.park": "公園綠地",
            "form.beam_press": "樑壓頂", "form.missing_corner": "缺角", "form.convex_corner": "凸角", "form.through_house": "穿堂格局",
            "form.door_to_door": "門對門", "form.door_to_window": "門對窗", "form.stairs_rush_door": "梯沖門", "form.dark_room": "暗室",
            "form.large_window": "大窗採光", "form.high_ceiling": "挑高", "form.sloped_roof": "斜頂"
        };

        const gridHtml = layout.map((item) => {
            if (item.key === '中') {
                const palaceItems = (report.palaceDetails || []).find(p => p.direction === '中' || p.direction === '中宮')?.layoutObjects || [];
                const tagsHtml = palaceItems.length > 0 ? `
                    <div class="fs-cell-tags-box">
                        ${palaceItems.map(id => `<span class="fs-cell-tag">${escapeHtml(FENGSHUI_CATALOG_LABELS[id] || id)}</span>`).join('')}
                    </div>
                ` : '';
                return `
                    <div class="fengshui-cell center-palace">
                        <div class="fengshui-dir-title">${item.name}</div>
                        <div style="font-size: var(--type-label); font-weight:700; margin:4px 0; color:var(--suite-primary);">${escapeHtml(house)}</div>
                        <div class="fengshui-flying-star">九運運星: ${base['中'] || 9}</div>
                        <div class="fengshui-flying-star" style="color:#ef4444;">流年飛星: ${annual['中'] || 1}</div>
                        ${tagsHtml}
                    </div>
                `;
            }
            const starRaw = dir[item.key] || '';
            const isAuspicious = starRaw.includes('吉');
            const starBadgeClass = isAuspicious ? 'auspicious' : 'inauspicious';

            const mountainStars = report.flyingStars?.mountain || {};
            const facingStars = report.flyingStars?.facing || {};
            const mStar = mountainStars[item.key];
            const fStar = facingStars[item.key];
            const hasXkStars = mStar !== undefined && fStar !== undefined;
            const palaceItems = (report.palaceDetails || []).find(p => p.direction === item.key)?.layoutObjects || [];
            const tagsHtml = palaceItems.length > 0 ? `
                <div class="fs-cell-tags-box">
                    ${palaceItems.map(id => `<span class="fs-cell-tag">${escapeHtml(FENGSHUI_CATALOG_LABELS[id] || id)}</span>`).join('')}
                </div>
            ` : '';

            return `
                <div class="fengshui-cell">
                    <div class="fengshui-dir-title">${item.name}</div>
                    <span class="fengshui-star-badge ${starBadgeClass}">${escapeHtml(starRaw)}</span>
                    <div class="fengshui-flying-star">運星: ${base[item.key] || '-'} | 流年: ${annual[item.key] || '-'}</div>
                    ${hasXkStars ? `<div class="fengshui-flying-star" style="color:var(--suite-primary); font-weight:600;">山星: ${mStar} · 向星: ${fStar}</div>` : ''}
                    ${tagsHtml}
                </div>
            `;
        }).join('');

        const mingGuaName = report.resident?.mingGua?.name || '';

        let orientationHtml = '';
        if (report.orientation) {
            const chartQual = report.chartQualification || {};
            const qualBadgeClass = chartQual.chartType === 'void'
                ? 'badge-void'
                : (chartQual.chartType === 'candidate' ? 'badge-candidate' : (chartQual.chartType === 'substitute' ? 'badge-sub' : 'badge-pure'));
            orientationHtml = `
                <div class="fs-orientation-info-row">
                    <span class="fs-info-pill">🧭 羅盤向首：<strong>${escapeHtml(report.orientation.heading)}°</strong></span>
                    <span class="fs-info-pill">⛰️ 坐山向首：<strong>${escapeHtml(report.orientation.sittingMountain)}山${escapeHtml(report.orientation.facingMountain)}向</strong></span>
                    <span class="compass-badge ${qualBadgeClass}">${escapeHtml(chartQual.chartDesc || '正向下卦')}</span>
                    ${chartQual.warning ? `<div class="compass-tilt-alert" style="margin-top:6px;">⚠️ ${escapeHtml(chartQual.warning)}</div>` : ''}
                </div>
            `;
        }

        let layoutEvaluationHtml = '';
        if (report.layoutEvaluation) {
            const ev = report.layoutEvaluation;
            const findingsHtml = (ev.findings || []).map(f => {
                const fLevelClass = f.severity === 'warning' ? 'level-warning' : (f.severity === 'negative' ? 'level-bad' : 'level-good');
                return `
                    <div class="fs-finding-item ${fLevelClass}">
                        <div class="fs-finding-title">${escapeHtml(f.title)} (${escapeHtml(f.palace)}宮)</div>
                        <div class="fs-finding-desc">${escapeHtml((f.evidence || []).join('；'))}</div>
                        <div class="fs-finding-rec">💡 佈局建議：${escapeHtml(f.action || '')}</div>
                        ${f.reference ? `<div class="fs-finding-ref" style="font-size:15px; opacity:0.85; margin-top:4px;">📖 考據出處：${escapeHtml(f.reference)}</div>` : ''}
                    </div>
                `;
            }).join('');

            const actionsHtml = (ev.actions || []).length > 0 ? `
                <div class="fs-actions-list">
                    <div style="font-weight:700; margin-bottom:6px; font-size:15.5px;">📋 優先行動指引（依急迫性排序）：</div>
                        ${ev.actions.map((action, index) => `
                        <div class="fs-action-item">
                            <span class="fs-action-priority">P${index + 1}</span>
                            <div>${escapeHtml(action)}</div>
                        </div>
                    `).join('')}
                </div>
            ` : '';

            const quotesHtml = (ev.quotesCited || []).length > 0 ? `
                <div class="fs-quotes-list">
                    <div style="font-weight:700; margin-bottom:6px; font-size:15.5px;">📜 經典引證</div>
                    ${(ev.quotesCited || []).map(quote => `
                        <div class="fs-quote-cite">${escapeHtml(quote.source || '')}：「${escapeHtml(quote.text || '')}」<br>
                            <span style="opacity:0.85;">義理：${escapeHtml(quote.interpretation || '')}</span>
                            ${quote.reference ? `<br><span style="font-size:15px; opacity:0.85;">📖 出處：${escapeHtml(quote.reference)}</span>` : ''}
                        </div>
                    `).join('')}
                </div>
            ` : '';

            const missingHtml = (ev.missingData || []).length > 0 ? `
                <div class="fs-missing-box">
                    <strong>ℹ️ 資料不足誠實標註（未標註之住宅項目，堪輿系統不妄作推斷）：</strong>
                    <ul style="margin:4px 0 0 16px; padding:0;">
                        ${ev.missingData.map(m => `<li>${escapeHtml(typeof m === 'string' ? m : `${m.item || ''}：${m.note || ''}`)}</li>`).join('')}
                    </ul>
                </div>
            ` : '';

            layoutEvaluationHtml = `
                <div class="fs-eval-card">
                    <div class="fs-eval-header">
                        <div class="fs-eval-title">🎯 中州派玄空室內格局評估</div>
                    </div>
                    ${findingsHtml || '<div class="text-muted" style="font-size:15px;">目前尚未在九宮中放置關鍵住宅物件。</div>'}
                    ${actionsHtml}
                    ${quotesHtml}
                    ${missingHtml}
                </div>
            `;
        }

        visualBoard.innerHTML = `
            <div class="suite-board-title">🏡 八宅九星與玄空飛星盤（${escapeHtml(house)} · 坐向：${escapeHtml(report.facing || '')}）</div>
            ${orientationHtml}
            <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size: var(--type-label); margin-bottom:12px; color:var(--suite-text-muted);">
                <div>居住者命卦：<strong>${escapeHtml(mingGuaName)}</strong></div>
                <div>九運格局：<strong style="color:var(--suite-primary);">${escapeHtml(report.pattern || '旺山旺向')}</strong></div>
            </div>
            <div style="font-size: var(--type-meta); margin-bottom:10px; color:#ef4444;">
                ⚠️ ${escapeHtml(report.flyingStars?.wuhuangPosition || '')}
            </div>
            <div class="fengshui-grid">${gridHtml}</div>
            ${layoutEvaluationHtml}
            ${buildMenZhuZaoHtml(report.menZhuZao)}
            ${buildGoldenSlotsHtml(report.qimenGoldenSlots || report.goldenSlots)}
        `;
        visualBoard.hidden = false;
    }

    function renderYinyuan(result, mode) {
        if (!result) return;
        let contentHtml = '';

        if (result.grade && result.poem) {
            // 1. 求月老靈籤 (100籤)
            contentHtml = `
                <div class="fortune-scroll">
                    <span class="fortune-scroll-badge">🏮 月老靈籤 第 ${escapeHtml(result.number || 1)} 籤 · ${escapeHtml(result.title || result.grade)}</span>
                    <div class="fortune-scroll-poem" style="white-space:pre-line; font-size: var(--type-display); line-height:1.8; margin:16px 0;">${escapeHtml(result.poem)}</div>
                    <div style="background:rgba(255,255,255,0.05); border-radius:6px; padding:10px; margin-bottom:10px; font-size: var(--type-reading);">
                        <strong>【籤解】</strong> ${escapeHtml(result.explanation || '')}
                    </div>
                    <div style="background:rgba(255,255,255,0.05); border-radius:6px; padding:10px; margin-bottom:12px; font-size: var(--type-reading);">
                        <strong>【姻緣解讀】</strong> ${escapeHtml(result.reading || '')}
                    </div>
                    <div style="font-size: var(--type-meta); color:var(--suite-text-muted);">靈驗指數：<strong>${escapeHtml(result.spiritualIndex || '75%')}</strong> · ${escapeHtml(result.guidance || '')}</div>
                </div>
            `;
        } else if (result.relationship && result.sweetness) {
            // 2. 生肖配對
            contentHtml = `
                <div class="zodiac-match-box">
                    <div class="zodiac-pair-display">${escapeHtml(result.first?.zodiac || '')} ✕ ${escapeHtml(result.second?.zodiac || '')}</div>
                    <div style="font-size: var(--type-label); font-weight:700; color:var(--suite-primary); margin:8px 0;">${escapeHtml(result.relationship)}</div>
                    <div class="zodiac-score-bar">
                        <div class="zodiac-score-fill" style="width:${Math.min(result.score || 70, 100)}%;"></div>
                    </div>
                    <div style="font-size: var(--type-label); color:var(--suite-text-muted); margin-bottom:14px;">
                        緣分契合指數：<strong>${escapeHtml(result.score || 70)} 分</strong>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-bottom:12px; text-align:center;">
                        <div style="background:rgba(236,72,153,0.1); padding:8px; border-radius:6px;">
                            <div style="font-size: var(--type-caption); color:#ec4899;">甜蜜指數</div>
                            <div style="font-size: var(--type-label); font-weight:700;">${escapeHtml(result.sweetness)}</div>
                        </div>
                        <div style="background:rgba(239,68,68,0.1); padding:8px; border-radius:6px;">
                            <div style="font-size: var(--type-caption); color:#ef4444;">吵架磨合</div>
                            <div style="font-size: var(--type-label); font-weight:700;">${escapeHtml(result.conflict)}</div>
                        </div>
                        <div style="background:rgba(34,197,94,0.1); padding:8px; border-radius:6px;">
                            <div style="font-size: var(--type-caption); color:#22c55e;">長久指數</div>
                            <div style="font-size: var(--type-label); font-weight:700;">${escapeHtml(result.longevity)}</div>
                        </div>
                    </div>
                    <p style="font-size: var(--type-label); color:var(--suite-text); margin-bottom:8px;">${escapeHtml(result.detail || '')}</p>
                    <div style="font-size: var(--type-meta); color:var(--suite-text-muted);">💡 <strong>月老化解建議：</strong>${escapeHtml(result.fixAdvice || '')}</div>
                </div>
            `;
        } else if (result.mainStar && result.spousePalace) {
            // 3. 紫微夫妻宮
            contentHtml = `
                <div class="zodiac-match-box">
                    <div style="font-size: var(--type-display); font-weight:700; color:var(--suite-primary); margin-bottom:6px;">
                        👑 夫妻宮主星：【${escapeHtml(result.mainStar)}】（${escapeHtml(result.spousePalace)}宮）
                    </div>
                    <div style="font-size: var(--type-meta); margin-bottom:12px; color:var(--suite-text-muted);">四化星曜：<strong>${escapeHtml(result.fourTransformations || '化祿')}</strong></div>
                    <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:6px; padding:10px; margin-bottom:8px; font-size: var(--type-label);">
                        <strong>【配偶特質畫像】</strong> ${escapeHtml(result.trait || '')}
                    </div>
                    <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:6px; padding:10px; margin-bottom:8px; font-size: var(--type-label);">
                        <strong>【感情互動模式】</strong> ${escapeHtml(result.relationshipMode || '')}
                    </div>
                    <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:6px; padding:10px; margin-bottom:8px; font-size: var(--type-label);">
                        <strong>【感情核心課題】</strong> ${escapeHtml(result.challenge || '')}
                    </div>
                    <div style="font-size: var(--type-label); color:var(--suite-primary); margin-top:8px;">
                        💡 <strong>月老開示：</strong>${escapeHtml(result.advice || '')}
                    </div>
                </div>
            `;
        } else if (result.peachDirection || result.favorableDirection) {
            // 4. 桃花運勢
            const pDir = result.peachDirection || result.favorableDirection;
            const peakMonthsHtml = (result.peakMonths || result.bestMonths || []).map((m) => `<span class="suite-tag auspicious">${escapeHtml(m)}</span>`).join(' ');
            const monthlyFlowHtml = (result.monthlyFlow || []).map((m) => `
                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:6px; padding:6px 10px; margin-bottom:4px; font-size: var(--type-meta);">
                    <span style="font-weight:700; color:var(--suite-text);">${escapeHtml(m.month)}</span>
                    <span style="color:var(--suite-text-muted);">${escapeHtml(m.theme)}</span>
                    <span class="suite-tag ${m.score >= 88 ? 'auspicious' : ''}">${escapeHtml(m.score)}分</span>
                </div>
            `).join('');

            contentHtml = `
                <div class="zodiac-match-box">
                    <div style="font-size: var(--type-display); font-weight:700; margin-bottom:8px; color:var(--suite-primary);">🌸 ${escapeHtml(result.zodiac || '')}年生人 · 2026丙午年桃花運勢預報</div>
                    <div style="font-size: var(--type-reading); margin-bottom:8px;">正緣桃花方位：<strong>${escapeHtml(pDir)}</strong>（${escapeHtml(result.peachDesc || '')}）</div>
                    <div style="margin:10px 0;">
                        <div style="font-size: var(--type-meta); color:var(--suite-text-muted); margin-bottom:4px;">最佳結緣高峰月份：</div>
                        <div style="display:flex; flex-wrap:wrap; gap:6px;">${peakMonthsHtml}</div>
                    </div>
                    ${monthlyFlowHtml ? `
                        <div style="margin:12px 0;">
                            <div style="font-size: var(--type-meta); font-weight:700; color:var(--suite-text-muted); margin-bottom:6px;">12個月桃花起伏曲線</div>
                            <div style="max-height:160px; overflow-y:auto; padding-right:4px;">${monthlyFlowHtml}</div>
                        </div>
                    ` : ''}
                    <div style="background:rgba(255,255,255,0.03); border-radius:6px; padding:10px; font-size: var(--type-label); margin-top:6px;">
                        <strong>💡 開運攻略：</strong>${escapeHtml(result.advice || result.luckyTips || '')}
                    </div>
                </div>
            `;
        } else if ((result.yearPillarMatch && result.dayPillarMatch) || result.pillarScan || result.mingGuaMatch) {
            // 5. 八字合婚與合盤分析
            const sceneLabel = result.sceneLabel || (result.scene === 'partnership' ? '🤝 事業合夥' : result.scene === 'colleague' ? '💼 職場同事' : '💍 婚姻家庭');
            
            // 東西四命配對
            let mingGuaHtml = '';
            if (result.mingGuaMatch) {
                const mg = result.mingGuaMatch;
                mingGuaHtml = `
                    <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:8px; padding:12px 14px; margin-bottom:12px; font-size:15px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <strong style="color:var(--suite-primary); font-size:15.5px;">🧭 東西四命配對：</strong>
                            <span class="suite-tag ${mg.matchGrade === '吉' || mg.matchGrade === '大吉' || mg.matchGrade === '上吉' ? 'auspicious' : 'inauspicious'}">${escapeHtml(mg.matchGrade || '中平')}</span>
                        </div>
                        <div style="color:var(--suite-text-muted); font-size:15px; line-height:1.6;">
                            甲方【${escapeHtml(mg.gua1 || '')}】✕ 乙方【${escapeHtml(mg.gua2 || '')}】· ${escapeHtml(mg.matchDesc || mg.description || '')}
                        </div>
                    </div>
                `;
            }

            // 四柱合沖刑害掃描
            let pillarScanHtml = '';
            if (Array.isArray(result.pillarScan) && result.pillarScan.length > 0) {
                const scanRows = result.pillarScan.map(p => `
                    <tr style="border-bottom:1px solid var(--suite-border);">
                        <td style="padding:8px 10px; font-weight:700; color:var(--suite-primary); font-size:15px;">${escapeHtml(p.pillar || '')}</td>
                        <td style="padding:8px 10px;"><span class="suite-tag ${p.score >= 0 ? 'auspicious' : 'inauspicious'}">${escapeHtml(p.matchType || '')}</span></td>
                        <td style="padding:8px 10px; font-size:15px; color:var(--suite-text);">${escapeHtml(p.description || '')}</td>
                    </tr>
                `).join('');
                pillarScanHtml = `
                    <div style="margin:12px 0;">
                        <div style="font-size:15.5px; font-weight:700; color:var(--suite-primary); margin-bottom:6px;">⚡ 四柱干支合沖刑害掃描</div>
                        <div style="overflow-x:auto;">
                            <table style="width:100%; border-collapse:collapse; font-size:15px;">
                                <thead>
                                    <tr style="border-bottom:1.5px solid var(--suite-border); color:var(--suite-text-muted);">
                                        <th style="padding:6px 10px; text-align:left;">柱別</th>
                                        <th style="padding:6px 10px; text-align:left;">關係</th>
                                        <th style="padding:6px 10px; text-align:left;">吉凶象徵</th>
                                    </tr>
                                </thead>
                                <tbody>${scanRows}</tbody>
                            </table>
                        </div>
                    </div>
                `;
            }

            // 場景專屬建議
            let sceneAdviceHtml = '';
            if (result.sceneAdvice) {
                const advList = Array.isArray(result.sceneAdvice) ? result.sceneAdvice : [result.sceneAdvice];
                sceneAdviceHtml = `
                    <div style="background:rgba(236,72,153,0.08); border:1px solid rgba(236,72,153,0.35); padding:12px 14px; border-radius:6px; margin-top:12px; font-size:15px;">
                        <strong style="color:#db2777; font-size:15.5px;">💡 ${escapeHtml(sceneLabel)} 專屬處方建議：</strong>
                        <ul style="margin:6px 0 0 16px; padding:0; color:var(--suite-text); line-height:1.65;">
                            ${advList.map(a => `<li>${escapeHtml(a)}</li>`).join('')}
                        </ul>
                    </div>
                `;
            }

            contentHtml = `
                <div class="zodiac-match-box">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                        <div style="font-size: var(--type-display); font-weight:700; color:var(--suite-primary);">
                            📜 八字合盤評分：${escapeHtml(result.score || 75)} 分（${escapeHtml(result.grade || '佳偶天成')}）
                        </div>
                        <span class="suite-tag" style="background:#fce7f3; color:#be185d; font-weight:800; font-size:13.5px;">${escapeHtml(sceneLabel)}</span>
                    </div>
                    <div class="zodiac-score-bar" style="margin-bottom:12px;">
                        <div class="zodiac-score-fill" style="width:${Math.min(result.score || 75, 100)}%;"></div>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
                        <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px; font-size: var(--type-meta);">
                            <strong>${escapeHtml(result.first?.name || '甲方')}</strong>：日主 ${escapeHtml(result.first?.dayMaster?.stem || '')}[${escapeHtml(result.first?.dayMaster?.element || '')}] · 屬${escapeHtml(result.first?.yearZodiac || '')}
                        </div>
                        <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px; font-size: var(--type-meta);">
                            <strong>${escapeHtml(result.second?.name || '乙方')}</strong>：日主 ${escapeHtml(result.second?.dayMaster?.stem || '')}[${escapeHtml(result.second?.dayMaster?.element || '')}] · 屬${escapeHtml(result.second?.yearZodiac || '')}
                        </div>
                    </div>
                    ${mingGuaHtml}
                    ${pillarScanHtml}
                    ${result.yearPillarMatch ? `<div style="font-size: var(--type-label); margin-bottom:6px;">${escapeHtml(result.yearPillarMatch)}</div>` : ''}
                    ${result.dayPillarMatch ? `<div style="font-size: var(--type-label); margin-bottom:6px;">${escapeHtml(result.dayPillarMatch)}</div>` : ''}
                    <div style="font-size: var(--type-label); color:var(--suite-primary); margin-top:6px;">五行互補度：<strong>${escapeHtml(result.complementScore || '80%')}</strong></div>
                    ${sceneAdviceHtml}
                </div>
            `;
        } else if (result.profile && (result.timeWindows || result.oracle)) {
            // 6. 紅線測算
            const p = result.profile || {};
            const oracle = result.oracle || {};
            const timeWindowsList = Array.isArray(result.timeWindows)
                ? result.timeWindows
                : (Array.isArray(result.timeWindows?.windows) ? result.timeWindows.windows : []);
            const timeWindowsHtml = timeWindowsList.map((tw) => `
                <div style="background:rgba(236,72,153,0.08); border:1px solid rgba(236,72,153,0.35); padding:8px 10px; border-radius:4px; margin-bottom:6px; font-size: var(--type-meta);">
                    <strong>📅 ${escapeHtml(tw.period)}</strong>（${escapeHtml(tw.trigger)}）：${escapeHtml(tw.advice)}
                </div>
            `).join('');

            contentHtml = `
                <div class="zodiac-match-box">
                    <div style="font-size: var(--type-display); font-weight:700; color:var(--suite-primary); margin-bottom:10px;">
                        🧵 紅線測算 · 你的正緣畫像與黃金時空
                    </div>
                    ${oracle.poem ? `
                        <div style="background:rgba(255,255,255,0.03); border:1px solid var(--suite-border); border-radius:6px; padding:10px; margin-bottom:12px; font-size: var(--type-label); text-align:center;">
                            <div style="color:#ec4899; font-weight:700; margin-bottom:4px;">🏮 月老籤詩神諭【第${escapeHtml(oracle.stickNumber || 1)}籤 · ${escapeHtml(oracle.type || '上吉')}】</div>
                            <div style="font-size: var(--type-label); font-weight:700; color:var(--suite-text); margin-bottom:4px;">${escapeHtml(oracle.poem)}</div>
                            <div style="font-size: var(--type-meta); color:var(--suite-text-muted);">${escapeHtml(oracle.explanation || '')}</div>
                        </div>
                    ` : ''}
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px; font-size: var(--type-label);">
                        <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px;">
                            <strong>性格特質：</strong>${escapeHtml(p.trait || '')}
                        </div>
                        <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px;">
                            <strong>外貌氣質：</strong>${escapeHtml(p.appearance || '')}
                        </div>
                        <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px;">
                            <strong>職業傾向：</strong>${escapeHtml(p.career || '')}
                        </div>
                        <div style="background:rgba(255,255,255,0.03); padding:10px; border-radius:6px;">
                            <strong>相遇場景：</strong>${escapeHtml(p.scenario || '')}
                        </div>
                    </div>
                    ${timeWindowsHtml ? `
                        <div style="margin-bottom:10px;">
                            <div style="font-size: var(--type-meta); font-weight:700; color:var(--suite-text-muted); margin-bottom:6px;">三大黃金良緣時空窗口</div>
                            ${timeWindowsHtml}
                        </div>
                    ` : ''}
                    <div style="font-size: var(--type-meta); color:var(--suite-text-muted); margin-top:8px;">💡 <strong>月老錦囊：</strong>${escapeHtml(result.advice || '')}</div>
                </div>
            `;
        }

        visualBoard.innerHTML = `
            <div class="suite-board-title">🏮 月老測算盤面</div>
            ${contentHtml}
        `;
        visualBoard.hidden = false;
    }

    function renderZiwei(chart) {
        if (!chart || !chart.palaces) return;

        const maleSizeCard = document.getElementById('maleSizeResultCard');
        if (maleSizeCard) maleSizeCard.hidden = true;
        const spouseCard = document.getElementById('spouseResultCard');
        if (spouseCard) spouseCard.hidden = true;

        const branchPalaceMap = {};
        chart.palaces.forEach((p) => {
            branchPalaceMap[p.branch] = p;
        });

        const centerHtml = `
            <div class="ziwei-center-info">
                <div style="font-size: var(--type-label); font-weight:700; color:var(--suite-primary); margin-bottom:6px;">紫微斗數命盤</div>
                <div style="font-size: var(--type-label); margin-bottom:4px;"><strong>${escapeHtml(chart.bureau)}</strong> · ${escapeHtml(chart.lunar?.ganzhi || '')}</div>
                <div style="font-size: var(--type-meta); color:var(--suite-text-muted); margin-bottom:6px;">
                    命宮【${escapeHtml(chart.mingPalaceBranch)}】· 身宮【${escapeHtml(chart.shenPalaceBranch)}】
                </div>
                <div style="font-size: var(--type-meta); margin-bottom:6px;">
                    命主：<strong>${escapeHtml(chart.mingzhu)}</strong> | 身主：<strong>${escapeHtml(chart.shenzhu)}</strong>
                </div>
                <div style="display:flex; gap:4px; justify-content:center; flex-wrap:wrap; margin-top:4px;">
                    <span class="ziwei-sihua-badge lu">祿: ${escapeHtml(chart.sihua?.lu)}</span>
                    <span class="ziwei-sihua-badge quan">權: ${escapeHtml(chart.sihua?.quan)}</span>
                    <span class="ziwei-sihua-badge ke">科: ${escapeHtml(chart.sihua?.ke)}</span>
                    <span class="ziwei-sihua-badge ji">忌: ${escapeHtml(chart.sihua?.ji)}</span>
                </div>
                ${(chart.patterns || []).length > 0 ? `
                    <div style="margin-top:8px; font-size: var(--type-caption); color:var(--suite-accent);">
                        ★ 格局：${chart.patterns.map((p) => escapeHtml(p.name)).join('、')}
                    </div>
                ` : ''}
            </div>
        `;

        function renderPalaceCell(branch) {
            const p = branchPalaceMap[branch];
            if (!p) return `<div class="ziwei-palace-cell"></div>`;

            const starsHtml = (p.stars || []).map((s) => {
                let cls = 'major';
                if (s.type === 'lucky') cls = 'lucky';
                else if (s.type === 'bad') cls = 'bad';
                else if (s.type === 'peach') cls = 'peach';

                const sihuaBadge = s.sihua
                    ? `<span class="ziwei-sihua-badge ${s.sihua === '祿' ? 'lu' : s.sihua === '權' ? 'quan' : s.sihua === '科' ? 'ke' : 'ji'}">${escapeHtml(s.sihua)}</span>`
                    : '';

                const brightnessSpan = s.brightness
                    ? `<span class="ziwei-brightness">${escapeHtml(s.brightness)}</span>`
                    : '';

                return `
                    <div class="ziwei-star-item ${cls}">
                        ${escapeHtml(s.name)} ${brightnessSpan} ${sihuaBadge}
                    </div>
                `;
            }).join('');

            return `
                <div class="ziwei-palace-cell ${p.isMing ? 'is-ming' : ''} ${p.isShen ? 'is-shen' : ''}" data-palace="${escapeHtml(p.name)}" data-branch="${escapeHtml(branch)}">
                    <div class="ziwei-cell-header">
                        <span class="ziwei-palace-name">${escapeHtml(p.name)}${p.isMing ? ' (命)' : ''}${p.isShen ? ' (身)' : ''}</span>
                        <span class="ziwei-palace-ganzhi">${escapeHtml(p.ganzhi)}</span>
                    </div>
                    <div class="ziwei-cell-stars">${starsHtml || '<span style="font-size: var(--type-caption); color:var(--suite-text-muted);">無主星 (借對宮)</span>'}</div>
                    <div class="ziwei-cell-footer">
                        <span>大限 ${escapeHtml(p.dayun)}</span>
                        <span>對: ${escapeHtml(p.aspects?.opposite || '')}</span>
                    </div>
                    ${window.ZiweiUI?.renderShensha ? window.ZiweiUI.renderShensha(p.shensha) : ''}
                </div>
            `;
        }

        const row1 = ['巳', '午', '未', '申'].map(renderPalaceCell).join('');
        const row2 = `${renderPalaceCell('辰')}${centerHtml}${renderPalaceCell('酉')}`;
        const row3 = `${renderPalaceCell('卯')}${renderPalaceCell('戌')}`;
        const row4 = ['寅', '丑', '子', '亥'].map(renderPalaceCell).join('');

        const patternsHtml = window.ZiweiUI?.renderPatterns ? window.ZiweiUI.renderPatterns(chart.patterns || []) : (chart.patterns || []).map((pat) => `
            <div style="background:var(--suite-bg); border:1px solid var(--suite-border); border-radius:8px; padding:10px; margin-bottom:8px;">
                <div style="font-weight:700; color:var(--suite-primary); font-size: var(--type-label); margin-bottom:4px;">✨ ${escapeHtml(pat.name)}（${escapeHtml(pat.type)}）</div>
                <div style="font-size: var(--type-meta); color:var(--suite-text-muted);">${escapeHtml(pat.desc)}</div>
            </div>
        `).join('');

        const maleSizeHtml = chart.maleSize ? `
            <div style="background:linear-gradient(135deg, rgba(217,119,87,0.08) 0%, rgba(245,158,11,0.05) 100%); border:1px solid rgba(217,119,87,0.25); border-radius:12px; padding:16px; margin-top:20px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div>
                        <span style="font-size:var(--type-label); font-weight:800; color:#ea580c;">⚡ 趣味解碼：男生出廠體魄與真實尺寸</span>
                        <div style="font-size:var(--type-meta); color:var(--suite-text-muted); margin-top:2px;">雙核合參（子位出廠氣象＋疾厄宮實體肉身）</div>
                    </div>
                    <span class="male-size-title-tag">【${escapeHtml(chart.maleSize.tier)} · ${escapeHtml(chart.maleSize.cmRange)}】${escapeHtml(chart.maleSize.title)}</span>
                </div>
                <div style="margin-top:10px; font-size:var(--type-label); line-height:1.6; color:var(--suite-text);">
                    ${escapeHtml(chart.maleSize.summary)}
                </div>
            </div>
        ` : '';

        visualBoard.innerHTML = `
            <div class="suite-board-title">🔮 紫微斗數十二宮命盤（${escapeHtml(chart.normalized_input?.date || '')} ${escapeHtml(chart.normalized_input?.time || '')} · ${escapeHtml(chart.normalized_input?.sex || '')}）</div>
            <div class="ziwei-board-grid">
                ${row1}
                ${row2}
                ${row3}
                ${row4}
            </div>
            ${patternsHtml ? `<div style="margin-top:16px;"><div style="font-size: var(--type-reading); font-weight:700; margin-bottom:8px; color:var(--suite-text);">🌟 命盤特殊格局剖析</div>${patternsHtml}</div>` : ''}
            ${window.ZiweiUI?.renderDomainExplorer ? window.ZiweiUI.renderDomainExplorer(chart) : ''}
            ${maleSizeHtml}
        `;
        visualBoard.hidden = false;
    }

    function renderMaleSizeCard(data) {
        const maleSizeCard = document.getElementById('maleSizeResultCard');
        if (!maleSizeCard || !data) return;

        if (data.isApplicable === false) {
            maleSizeCard.innerHTML = `
                <div class="male-size-hero">
                    <div style="font-size: var(--type-label); font-weight: 700; color: var(--suite-primary); margin-bottom: 4px;">
                        ⚡ 紫微雙核出廠規格 · 測算提示
                    </div>
                    <div class="male-size-cm-badge" style="color: var(--suite-warning, #f59e0b);">
                        【女性命盤不適用】
                    </div>
                    <div style="margin-top: 8px; color: var(--suite-text-muted);">
                        ${escapeHtml(data.appearance || '男生真實尺寸評估僅適用於男性命盤。')}
                    </div>
                </div>
                <div class="male-size-advice-box" style="margin-top: 16px;">
                    <strong>💡 333 一句提醒·照見當下：</strong><br>
                    ${escapeHtml(data.advice || '本功能為男性生理機能與尺寸測算，若需測算請切換性別為「男」。')}
                </div>
            `;
            return;
        }

        maleSizeCard.innerHTML = `
            <div class="male-size-hero">
                <div style="font-size: var(--type-label); font-weight: 700; color: var(--suite-primary); margin-bottom: 4px;">
                    ⚡ 紫微雙核出廠規格 · 男生真實尺寸速測結果
                </div>
                <div class="male-size-cm-badge">
                    【${escapeHtml(data.tier || '大/中杯')} · ${escapeHtml(data.cmRange || '11 - 15 cm')}】
                </div>
                <div>
                    <span class="male-size-title-tag">🏷️ 出廠戰力封號：${escapeHtml(data.title || '實戰長青型')}</span>
                    ${data.enduranceScore ? `<span class="male-size-title-tag" style="margin-left: 6px;">⚡ 耐力指數：${escapeHtml(data.enduranceScore)} / 100</span>` : ''}
                </div>
            </div>

            <div class="male-size-grid">
                <div class="male-size-item">
                    <div class="male-size-item-header">
                        <span>🏷️</span> 出廠外觀（子位星曜）
                    </div>
                    <div class="male-size-item-body">
                        <strong>坐星：</strong>${escapeHtml(data.ziStars || '無主星')}<br>
                        ${escapeHtml(data.appearance || '')}
                    </div>
                </div>
                <div class="male-size-item">
                    <div class="male-size-item-header">
                        <span>🩸</span> 實體肉身（疾厄宮星曜）
                    </div>
                    <div class="male-size-item-body">
                        <strong>坐星：</strong>${escapeHtml(data.jieStars || '無主星')}（${escapeHtml(data.jiePalace || '')}宮）<br>
                        ${escapeHtml(data.physique || '')}
                    </div>
                </div>
                <div class="male-size-item" style="grid-column: 1 / -1;">
                    <div class="male-size-item-header">
                        <span>⚔️</span> 實戰耐力與戰鬥風格
                    </div>
                    <div class="male-size-item-body">
                        ${data.enduranceScore ? `<strong>耐力評分：${escapeHtml(data.enduranceScore)} 分</strong><br>` : ''}
                        ${escapeHtml(data.endurance || '')}
                    </div>
                </div>
            </div>

            <div class="male-size-advice-box">
                <strong>💡 333 一句提醒·照見當下：</strong><br>
                ${escapeHtml(data.advice || '')}
            </div>

            ${data.disclaimer ? `
                <div style="font-size: var(--type-caption); color: var(--suite-text-muted); text-align: center; margin-top: 12px;">
                    🛡️ ${escapeHtml(data.disclaimer)}
                </div>
            ` : ''}

            <div class="text-center mt-3">
                <button type="button" id="btnUnlockFullZiwei" class="btn suite-btn-primary btn-lg">
                    👉 想看我的人生大運與完整格局？一鍵解鎖完整紫微命盤
                </button>
            </div>

            <div class="suite-followup-actions-bar">
                <button type="button" class="suite-btn-email-inline js-open-result-email">
                    ✉️ 將此份完整報告寄到我的信箱 ➔
                </button>
            </div>
        `;

        const unlockBtn = document.getElementById('btnUnlockFullZiwei');
        if (unlockBtn) {
            unlockBtn.addEventListener('click', () => {
                const btnChart = document.getElementById('btnModeChart');
                if (btnChart) btnChart.click();
                if (form) form.dispatchEvent(new Event('submit'));
            });
        }
    }

    function renderSpouseCard(data) {
        const spouseCard = document.getElementById('spouseResultCard');
        if (!spouseCard) return;

        const ageGap = data.ageGap || {};
        const appearance = data.appearance || {};
        const personality = data.personality || {};
        const meeting = data.meetingScenario || {};
        const tagsHtml = (personality.tags || []).map((t) => `<span class="spouse-tag-pill">${escapeHtml(t)}</span>`).join('');

        spouseCard.innerHTML = `
            <div class="spouse-hero">
                <div style="font-size: var(--type-label); font-weight: 700; color: #db2777; margin-bottom: 4px;">
                    💍 正統紫微夫妻宮 · 未來另一半深度解析
                </div>
                <div class="spouse-age-badge">
                    【${escapeHtml(ageGap.tier || '同齡或差距不大')}】
                </div>
                <div style="margin-top: 6px;">
                    <span class="spouse-tag-pill">🔮 夫妻宮位於【${escapeHtml(data.ganzhi || '')}宮】</span>
                    <span class="spouse-tag-pill">⭐ 主星：${escapeHtml((data.majorStars || []).join('、') || '無主星')}</span>
                    ${data.isBorrowed ? '<span class="spouse-tag-pill" style="color: #ea580c;">(借對宮官祿)</span>' : ''}
                    <span class="spouse-tag-pill">🧠 心智年齡：${escapeHtml(ageGap.psychologicalAge || '默契協調型')}</span>
                </div>
            </div>

            <div class="spouse-grid">
                <div class="spouse-item">
                    <div class="spouse-item-header">
                        <span>⏳</span> 年齡差距推定與心智成熟度
                    </div>
                    <div class="spouse-item-body">
                        <strong>年齡評級：</strong>${escapeHtml(ageGap.tier || '')}<br>
                        ${escapeHtml(ageGap.desc || '')}
                    </div>
                </div>

                <div class="spouse-item">
                    <div class="spouse-item-header">
                        <span>✨</span> 外貌氣質與體態風采
                    </div>
                    <div class="spouse-item-body">
                        <strong>風格標籤：</strong>${escapeHtml(appearance.style || '')}<br>
                        <strong>外貌特徵：</strong>${escapeHtml(appearance.features || '')}<br>
                        <strong>氣場氛圍：</strong>${escapeHtml(appearance.aura || '')}
                    </div>
                </div>

                <div class="spouse-item">
                    <div class="spouse-item-header">
                        <span>💖</span> 性格脾氣與磨合要點
                    </div>
                    <div class="spouse-item-body">
                        <div style="margin-bottom: 8px;">${tagsHtml}</div>
                        <strong>優勢特質：</strong>${escapeHtml(personality.strengths || '')}<br>
                        <strong>相處地雷：</strong>${escapeHtml(personality.weaknesses || '')}
                    </div>
                </div>

                <div class="spouse-item">
                    <div class="spouse-item-header">
                        <span>🌟</span> 相遇機緣與結緣場合
                    </div>
                    <div class="spouse-item-body">
                        <strong>相遇場景：</strong>${escapeHtml(meeting.places || '')}<br>
                        <strong>感情磨合：</strong>${escapeHtml(meeting.shaAdvice || '')}
                    </div>
                </div>
            </div>

            <div class="spouse-advice-box">
                <strong>💡 333 一句提醒·照見當下（月老感情錦囊）：</strong><br>
                ${escapeHtml(data.relationshipAdvice || data.summary || '')}
            </div>

            <div class="text-center mt-3">
                <button type="button" id="btnUnlockFullZiweiSpouse" class="btn suite-btn-primary btn-lg">
                    👉 想看我的人生大運與完整格局？一鍵解鎖完整紫微命盤
                </button>
            </div>

            <div class="suite-followup-actions-bar">
                <button type="button" class="suite-btn-email-inline js-open-result-email">
                    ✉️ 將此份完整報告寄到我的信箱 ➔
                </button>
            </div>

            <div style="font-size: var(--type-caption); color: var(--suite-text-muted); text-align: center; margin-top: 12px;">
                🏮 本測算依據正統三合派紫微斗數夫妻宮安星訣與星性推導，願傳統智慧照見當下，助你明心見性、攜手良緣。
            </div>
        `;

        const unlockBtnSpouse = document.getElementById('btnUnlockFullZiweiSpouse');
        if (unlockBtnSpouse) {
            unlockBtnSpouse.addEventListener('click', () => {
                const btnChart = document.getElementById('btnModeChart');
                if (btnChart) btnChart.click();
                if (form) form.dispatchEvent(new Event('submit'));
            });
        }
    }

    function renderVisual(data, payload) {
        if (page === 'ziwei') renderZiwei(data);
        else if (page === 'tarot') {
            if (data?.soulCard || payload?.mode === 'numerology') renderTarotNumerology(data);
            else if (payload?.mode === 'gallery') renderTarotGallery('all');
            else renderTarot(data);
        }
        else if (page === 'bazi2') renderBazi(data);
        else if (page === 'fengshui') renderFengShui(data);
        else if (page === 'yinyuan') renderYinyuan(data, payload?.mode);
    }

    // --- Message Stream Helper ---

    function copyTextToClipboard(text, btn) {
        if (!text) return;
        function showSuccess() {
            if (btn) {
                const orig = btn.innerHTML;
                btn.innerHTML = '<i data-lucide="check" style="color:#10b981;"></i> 已複製！';
                if (window.lucide && typeof window.lucide.createIcons === 'function') {
                    window.lucide.createIcons();
                }
                setTimeout(() => {
                    btn.innerHTML = orig;
                    if (window.lucide && typeof window.lucide.createIcons === 'function') {
                        window.lucide.createIcons();
                    }
                }, 2000);
            }
        }
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(showSuccess).catch(() => {
                fallbackCopy(text);
                showSuccess();
            });
        } else {
            fallbackCopy(text);
            showSuccess();
        }
    }

    function fallbackCopy(text) {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
        } catch (err) {
            console.error('Fallback copy failed', err);
        }
        document.body.removeChild(textArea);
    }

    function appendMessage(role, content) {
        const bubble = document.createElement('div');
        bubble.className = `suite-message-bubble ${role}`;
        if (role === 'assistant') {
            const header = document.createElement('div');
            header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px solid var(--suite-border, rgba(0,0,0,0.06)); padding-bottom: 6px;';
            header.innerHTML = `
                <span style="font-size: var(--type-label); font-weight: 600; color: var(--suite-primary, #CC6B49); display: inline-flex; align-items: center; gap: 4px;">
                    <i data-lucide="sparkles"></i> 解讀指引
                </span>
                <button type="button" class="suite-copy-btn suite-copy-top" style="background: var(--suite-card, #fff); border: 1px solid var(--suite-border, #E8E0D6); border-radius: 6px; padding: 2px 10px; font-size: var(--type-meta); font-weight: 500; cursor: pointer; color: var(--suite-primary, #CC6B49); display: inline-flex; align-items: center; gap: 4px;" title="複製內容">
                    <i data-lucide="copy"></i> 複製內容
                </button>
            `;
            const copyBtnTop = header.querySelector('.suite-copy-top');
            copyBtnTop.addEventListener('click', () => {
                copyTextToClipboard(content, copyBtnTop);
            });

            const contentDiv = document.createElement('div');
            contentDiv.innerHTML = renderMarkdown(content);

            const footer = document.createElement('div');
            footer.style.cssText = 'display: flex; justify-content: flex-end; margin-top: 8px; border-top: 1px solid var(--suite-border, rgba(0,0,0,0.04)); padding-top: 6px;';
            footer.innerHTML = `
                <button type="button" class="suite-copy-btn suite-copy-bottom" style="background: var(--suite-card, #fff); border: 1px solid var(--suite-border, #E8E0D6); border-radius: 6px; padding: 3px 12px; font-size: var(--type-meta); font-weight: 500; cursor: pointer; color: var(--suite-primary, #CC6B49); display: inline-flex; align-items: center; gap: 4px;" title="複製內容">
                    <i data-lucide="copy"></i> 複製內容
                </button>
            `;
            const copyBtnBottom = footer.querySelector('.suite-copy-bottom');
            copyBtnBottom.addEventListener('click', () => {
                copyTextToClipboard(content, copyBtnBottom);
            });

            bubble.appendChild(header);
            bubble.appendChild(contentDiv);
            bubble.appendChild(footer);
        } else {
            bubble.textContent = content;
        }
        conversationStream.appendChild(bubble);
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
        conversationStream.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function createStreamingAssistantBubble() {
        const bubble = document.createElement('div');
        bubble.className = 'suite-message-bubble assistant';
        let latestMarkdown = '';

        const header = document.createElement('div');
        header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px solid var(--suite-border, rgba(0,0,0,0.06)); padding-bottom: 6px;';
        header.innerHTML = `
            <span style="font-size: var(--type-label); font-weight: 600; color: var(--suite-primary, #CC6B49); display: inline-flex; align-items: center; gap: 4px;">
                <i data-lucide="sparkles"></i> 解讀指引
            </span>
            <button type="button" class="suite-copy-btn suite-copy-top" style="background: var(--suite-card, #fff); border: 1px solid var(--suite-border, #E8E0D6); border-radius: 6px; padding: 2px 10px; font-size: var(--type-meta); font-weight: 500; cursor: pointer; color: var(--suite-primary, #CC6B49); display: inline-flex; align-items: center; gap: 4px;" title="複製內容">
                <i data-lucide="copy"></i> 複製內容
            </button>
        `;
        const copyBtnTop = header.querySelector('.suite-copy-top');
        copyBtnTop.addEventListener('click', () => copyTextToClipboard(latestMarkdown, copyBtnTop));

        const contentDiv = document.createElement('div');
        contentDiv.innerHTML = '<span class="suite-spinner" style="width:16px; height:16px; vertical-align:middle; margin-right:6px;"></span> 正在推演解讀中…';

        const footer = document.createElement('div');
        footer.style.cssText = 'display: flex; justify-content: flex-end; margin-top: 8px; border-top: 1px solid var(--suite-border, rgba(0,0,0,0.04)); padding-top: 6px;';
        footer.innerHTML = `
            <button type="button" class="suite-copy-btn suite-copy-bottom" style="background: var(--suite-card, #fff); border: 1px solid var(--suite-border, #E8E0D6); border-radius: 6px; padding: 3px 12px; font-size: var(--type-meta); font-weight: 500; cursor: pointer; color: var(--suite-primary, #CC6B49); display: inline-flex; align-items: center; gap: 4px;" title="複製內容">
                <i data-lucide="copy"></i> 複製內容
            </button>
        `;
        const copyBtnBottom = footer.querySelector('.suite-copy-bottom');
        copyBtnBottom.addEventListener('click', () => copyTextToClipboard(latestMarkdown, copyBtnBottom));

        bubble.appendChild(header);
        bubble.appendChild(contentDiv);
        bubble.appendChild(footer);
        conversationStream.appendChild(bubble);
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
        conversationStream.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        const updater = window.LLMStreamClient.createThrottledUpdater((text) => {
            latestMarkdown = text;
            contentDiv.innerHTML = renderMarkdown(text);
        });

        return {
            bubble,
            update(markdown) {
                updater.schedule(markdown);
            },
            finalize(markdown) {
                updater.flush(markdown);
            },
            cancel() {
                updater.cancel();
            },
            remove() {
                updater.cancel();
                if (bubble.parentNode) bubble.parentNode.removeChild(bubble);
            }
        };
    }

    // --- Form Payload Builder ---

    const val = (name) => {
        const field = form.elements[name];
        if (field && field.type === 'checkbox') return Boolean(field.checked);
        if (field && typeof field.value !== 'undefined') return field.value.trim();
        const radio = form.querySelector(`input[name="${name}"]:checked`);
        if (radio) return radio.value.trim();
        const el = document.getElementById(name);
        if (el && el.type === 'checkbox') return Boolean(el.checked);
        return el ? el.value.trim() : '';
    };

    // Toggle leap-month checkbox visibility when calendar switches between solar & lunar
    ['ziwei', 'bazi'].forEach((prefix) => {
        const calSelect = document.getElementById(`${prefix}Calendar`);
        const leapWrap = document.getElementById(`${prefix}LeapWrap`);
        const leapBox = document.getElementById(`${prefix}Leap`);
        if (calSelect && leapWrap) {
            const syncLeap = () => {
                const isLunar = calSelect.value === 'lunar';
                leapWrap.style.display = isLunar ? 'inline-block' : 'none';
                if (!isLunar && leapBox) leapBox.checked = false;
            };
            calSelect.addEventListener('change', syncLeap);
            syncLeap();
        }
    });

    document.addEventListener('change', (e) => {
        if (e.target && e.target.type === 'radio' && e.target.closest('.gender-pill-group')) {
            const group = e.target.closest('.gender-pill-group');
            group.querySelectorAll('.gender-pill').forEach(pill => {
                const input = pill.querySelector('input[type="radio"]');
                if (input && input.checked) {
                    pill.classList.add('active');
                } else {
                    pill.classList.remove('active');
                }
            });
        }
    });

    function buildPayload() {
        const question = val('question');
        if (page === 'ziwei') {
            const lngRaw = val('longitude');
            const latRaw = val('latitude');
            return {
                mode: val('mode') || 'chart',
                name: val('name'),
                calendar: val('calendar') || 'solar',
                date: val('date'),
                time: val('time') || '12:00',
                shichen: val('shichen') || '午',
                sex: val('sex') || '男',
                leap: val('leap') === 'true' || val('leap') === true,
                place: val('place') || undefined,
                ...(lngRaw !== '' ? { longitude: Number(lngRaw) } : {}),
                ...(latRaw !== '' ? { latitude: Number(latRaw) } : {}),
                ...(val('stdMeridian') !== '' ? { stdMeridian: Number(val('stdMeridian')) } : {}),
                ...(val('isDST') === true ? { isDST: true } : {}),
                question
            };
        }
        if (page === 'tarot') {
            const mode = document.getElementById('tarotMode')?.value || 'spread';
            if (mode === 'numerology') {
                return {
                    mode: 'numerology',
                    birthDate: val('birthDate') || document.getElementById('tarotBirthDate')?.value || '',
                    question: val('numQuestion') || document.getElementById('tarotNumerologyQuestion')?.value || ''
                };
            }
            if (mode === 'gallery') {
                return { mode: 'gallery' };
            }
            return {
                mode: 'spread',
                spread: form.elements['spread']?.value || 'three',
                variant: val('variant') || 'timeline',
                question
            };
        }
        if (page === 'bazi2') {
            const lngRaw = val('longitude');
            const latRaw = val('latitude');
            return {
                mode: document.getElementById('baziMode')?.value || val('mode') || 'ziping',
                name: val('name'),
                formerName: val('formerName'),
                calendar: val('calendar') || 'solar',
                leap: val('leap') === 'true' || val('leap') === true,
                date: val('date'),
                time: val('time') || '12:00',
                sex: val('sex') || '男',
                place: val('place'),
                ...(lngRaw !== '' ? { longitude: Number(lngRaw) } : {}),
                ...(latRaw !== '' ? { latitude: Number(latRaw) } : {}),
                ...(val('stdMeridian') !== '' ? { stdMeridian: Number(val('stdMeridian')) } : {}),
                ...(val('isDST') === true ? { isDST: true } : {}),
                question
            };
        }
        if (page === 'fengshui') {
            const mode = val('mode') || 'yangzhai';
            if (mode === 'shaqi') {
                return { mode, shaType: val('shaType'), question };
            }
            if (mode === 'zeri') {
                return {
                    mode,
                    matter: val('zeriMatter'),
                    year: Number(val('zeriYear')) || new Date().getFullYear(),
                    month: Number(val('zeriMonth')) || 5,
                    gateDir: val('gateDir') || document.getElementById('fsGateDir')?.value || undefined,
                    residentYear: Number(val('residentYear')) || 1990,
                    question
                };
            }
            const payload = {
                mode,
                facing: val('facing') || '南',
                moveInYear: Number(val('moveInYear')) || 2024,
                residentYear: Number(val('residentYear')) || 1990,
                sex: val('sex') || '男',
                year: Number(val('year')) || new Date().getFullYear(),
                gateDir: val('gateDir') || document.getElementById('fsGateDir')?.value || undefined,
                masterDir: val('masterDir') || document.getElementById('fsMasterDir')?.value || undefined,
                stoveDir: val('stoveDir') || document.getElementById('fsStoveDir')?.value || undefined,
                question
            };
            if (typeof window.getFengshuiLayoutPayload === 'function') {
                const layoutData = window.getFengshuiLayoutPayload();
                if (layoutData) {
                    if (typeof layoutData.heading === 'number' && !isNaN(layoutData.heading)) {
                        payload.heading = layoutData.heading;
                    }
                    if (layoutData.northReference) payload.northReference = layoutData.northReference;
                    if (typeof layoutData.declination === 'number') payload.declination = layoutData.declination;
                    if (layoutData.headingSource) payload.headingSource = layoutData.headingSource;
                    if (layoutData.layoutObjects && typeof layoutData.layoutObjects === 'object') {
                        payload.layoutObjects = layoutData.layoutObjects;
                    }
                    if (Array.isArray(layoutData.entryPath) && layoutData.entryPath.length > 0) {
                        payload.entryPath = layoutData.entryPath;
                    }
                    if (layoutData.pathQuality) payload.pathQuality = layoutData.pathQuality;
                }
            }
            return payload;
        }
        if (page === 'yinyuan') {
            const mode = val('mode') || 'fortune';
            if (mode === 'fortune') {
                return {
                    mode,
                    name: val('fortuneName'),
                    sex: val('fortuneSex'),
                    stickNum: val('fortuneStickNum'),
                    birthDate: val('fortuneBirthDate'),
                    status: val('fortuneStatus'),
                    question
                };
            }
            if (mode === 'zodiac') {
                return {
                    mode,
                    firstZodiac: val('firstZodiac'),
                    firstYear: val('firstYear'),
                    secondZodiac: val('secondZodiac'),
                    secondYear: val('secondYear'),
                    stage: val('zodiacRelationStage'),
                    question
                };
            }
            if (mode === 'ziwei-marriage') {
                return {
                    mode,
                    name: val('ziweiName'),
                    sex: val('ziweiSex'),
                    calendar: val('ziweiCalendar'),
                    date: val('ziweiDate'),
                    time: val('ziweiShichen') || '12:00',
                    status: val('ziweiStatus'),
                    question
                };
            }
            if (mode === 'peach-blossom') {
                const birthDateVal = val('taohuaBirthDate');
                const explicitYearVal = val('taohuaYear');
                return {
                    mode,
                    birthDate: explicitYearVal ? '' : birthDateVal,
                    firstYear: explicitYearVal || (birthDateVal ? birthDateVal.split('-')[0] : ''),
                    sex: val('taohuaSex'),
                    status: val('taohuaStatus'),
                    scope: val('taohuaScope'),
                    question
                };
            }
            if (mode === 'bazi-match') {
                return {
                    mode,
                    scene: val('scene') || document.getElementById('yyMatchScene')?.value || 'marriage',
                    first: {
                        name: val('bmName1'),
                        sex: val('bmSex1'),
                        calendar: val('bmCal1'),
                        date: val('bmDate1'),
                        time: val('bmTime1')
                    },
                    second: {
                        name: val('bmName2'),
                        sex: val('bmSex2'),
                        calendar: val('bmCal2'),
                        date: val('bmDate2'),
                        time: val('bmTime2')
                    },
                    stage: val('bmStage'),
                    question
                };
            }
            if (mode === 'red-thread') {
                return {
                    mode,
                    name: val('rtName'),
                    sex: val('rtSex'),
                    seekingSex: val('rtSeekingSex'),
                    calendar: val('rtCalendar'),
                    date: val('rtDate'),
                    time: val('rtShichen') || '09:00',
                    status: val('rtStatus'),
                    preference: val('rtPreference'),
                    question
                };
            }
            return { mode, question };
        }
        return { question };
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
                console.warn('[Turnstile] Suite widget failed to load:', err);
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
                    const action = (typeof container.getAttribute === 'function' ? container.getAttribute('data-action') : null) || 'llm_analysis';
                    suiteTurnstileWidgetId = window.turnstile.render(container, {
                        sitekey: sitekey,
                        action: action,
                        theme: 'auto',
                        size: 'flexible',
                        callback: (token) => { currentSuiteTurnstileToken = token; },
                        'expired-callback': () => { currentSuiteTurnstileToken = ''; },
                        'error-callback': () => { currentSuiteTurnstileToken = ''; }
                    });
                    window.suiteTurnstileWidgetId = suiteTurnstileWidgetId;
                } catch (e) {
                    console.warn('[Turnstile] Suite render error:', e);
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
                console.warn('[Turnstile] Followup widget failed to load:', err);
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
                    const action = (typeof container.getAttribute === 'function' ? container.getAttribute('data-action') : null) || 'llm_analysis';
                    suiteFollowUpWidgetId = window.turnstile.render(container, {
                        sitekey: sitekey,
                        action: action,
                        theme: 'auto',
                        size: 'flexible',
                        callback: (token) => { currentFollowUpTurnstileToken = token; },
                        'expired-callback': () => { currentFollowUpTurnstileToken = ''; },
                        'error-callback': () => { currentFollowUpTurnstileToken = ''; }
                    });
                    window.suiteFollowUpWidgetId = suiteFollowUpWidgetId;
                } catch (e) {
                    console.warn('[Turnstile] Followup render error:', e);
                }
            }
        });
    }

    function resetSuiteTurnstile() {
        currentSuiteTurnstileToken = '';
        if (window.turnstile && typeof window.turnstile.reset === 'function') {
            try {
                if (suiteTurnstileWidgetId !== null) {
                    window.turnstile.reset(suiteTurnstileWidgetId);
                } else {
                    const container = document.getElementById('suite-turnstile');
                    if (container) window.turnstile.reset(container);
                }
            } catch (e) {}
        }
    }

    function resetSuiteFollowUpTurnstile() {
        currentFollowUpTurnstileToken = '';
        if (window.turnstile && typeof window.turnstile.reset === 'function') {
            try {
                if (suiteFollowUpWidgetId !== null) {
                    window.turnstile.reset(suiteFollowUpWidgetId);
                } else {
                    const container = document.getElementById('suite-followup-turnstile');
                    if (container) window.turnstile.reset(container);
                }
            } catch (e) {}
        }
    }

    window.resetSuiteTurnstile = resetSuiteTurnstile;
    window.resetSuiteFollowUpTurnstile = resetSuiteFollowUpTurnstile;

    renderSuiteTurnstile();

    // --- One-Click Main Flow ---

    let suiteEpoch = 0;
    let activeSuiteController = null;
    let isFollowUpRunning = false;
    const endpointMap = {
        ziwei: '/api/ziwei/chart',
        tarot: '/api/tarot/reading',
        fengshui: '/api/fengshui/report',
        bazi2: '/api/bazi2/chart',
        yinyuan: '/api/yinyuan/reading'
    };

    const chartOnlyBtn = document.getElementById('ziweiChartOnlyBtn');
    chartOnlyBtn?.addEventListener('click', async () => {
        const payload = buildPayload();
        if (!payload.date) {
            const dateInput = form?.querySelector('input[name="date"]');
            if (typeof window.showSuiteFieldError === 'function') {
                window.showSuiteFieldError(dateInput, '請選擇出生日期');
            } else {
                showSuiteToast('請選擇出生日期', 'warning');
                dateInput?.focus();
            }
            return;
        }

        chartOnlyBtn.disabled = true;
        const originalLabel = chartOnlyBtn.textContent;
        chartOnlyBtn.textContent = '正在排盤…';
        try {
            const response = await fetch('/api/ziwei/chart', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...payload, skipRecord: true })
            });
            const data = await response.json();
            if (!response.ok || !data.success || !data.chart) {
                throw new Error(data.error || '排盤計算失敗');
            }

            lastResult = data.chart;
            conversationHistory = [];
            window.conversationHistory = conversationHistory;
            if (aiSection) aiSection.hidden = true;
            if (visualBoard) {
                visualBoard.hidden = false;
                renderVisual(data.chart, payload);
                visualBoard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            const spouseCard = document.getElementById('spouseResultCard');
            const maleSizeCard = document.getElementById('maleSizeResultCard');
            if (spouseCard) spouseCard.hidden = true;
            if (maleSizeCard) maleSizeCard.hidden = true;
        } catch (error) {
            showSuiteToast(`錯誤：${error.message}`, 'error');
        } finally {
            chartOnlyBtn.disabled = false;
            chartOnlyBtn.textContent = originalLabel;
        }
    });

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const payload = buildPayload();
        conversationHistory = [];
        window.conversationHistory = conversationHistory;

        // Basic date validation for bazi2 and ziwei
        if ((page === 'bazi2' || page === 'ziwei') && !payload.date) {
            const dateInput = form?.querySelector('input[name="date"]');
            if (typeof window.showSuiteFieldError === 'function') {
                window.showSuiteFieldError(dateInput, '請選擇出生日期');
            } else {
                showSuiteToast('請選擇出生日期', 'warning');
                dateInput?.focus();
            }
            return;
        }

        // Fast-Pass for Tarot Numerology (0.1s Deterministic)
        if (page === 'tarot' && payload.mode === 'numerology') {
            if (!payload.birthDate) {
                const birthInput = form?.querySelector('input[name="birthDate"]');
                if (typeof window.showSuiteFieldError === 'function') {
                    window.showSuiteFieldError(birthInput, '請選擇出生日期');
                } else {
                    showSuiteToast('請選擇出生日期', 'warning');
                    birthInput?.focus();
                }
                return;
            }
            if (submitBtn) submitBtn.disabled = true;
            try {
                const calcRes = await fetch('/api/tarot/numerology', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const calcData = await calcRes.json();
                if (!calcData.success) throw new Error(calcData.error || '生命靈數計算失敗');

                const numData = calcData.result || calcData.numerology || calcData;
                renderTarotNumerology(numData);
                lastResult = numData;
                if (visualBoard) {
                    visualBoard.hidden = false;
                    visualBoard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }

                if (payload.question && payload.question.trim()) {
                    let sToken = currentSuiteTurnstileToken;
                    if (!sToken && window.turnstile && suiteTurnstileWidgetId !== null) {
                        try { sToken = window.turnstile.getResponse(suiteTurnstileWidgetId); } catch (e) {}
                    }
                    const suiteTurnstileElem = document.getElementById('suite-turnstile');
                    if (!sToken && suiteTurnstileElem && typeof suiteTurnstileElem.getAttribute === 'function' && suiteTurnstileElem.getAttribute('data-sitekey')) {
                        showSuiteToast('請先勾選並完成下方的人機安全驗證 (Cloudflare Turnstile) 後再點擊查看靈魂特質解讀！', 'warning');
                        return;
                    }

                    if (aiSection) aiSection.hidden = false;
                    if (aiLoading) aiLoading.hidden = false;
                    const thisEpoch = ++suiteEpoch;
                    if (activeSuiteController) {
                        try { activeSuiteController.abort(); } catch (_) {}
                    }
                    const controller = typeof AbortController === 'function' ? new AbortController() : null;
                    activeSuiteController = controller;
                    conversationStream.replaceChildren();
                    conversationHistory = [];
                    window.conversationHistory = conversationHistory;

                    const userQuestion = payload.question.trim();
                    let streamBubble = null;
                    try {
                        const aiData = await window.LLMStreamClient.postStream('/api/tarot/llm-analysis', {
                            result: numData,
                            question: userQuestion,
                            conversationHistory: [],
                            'cf-turnstile-response': sToken || undefined,
                            turnstileToken: sToken || undefined
                        }, {
                            signal: controller ? controller.signal : undefined,
                            onDelta: (_delta, accumulated) => {
                                if (thisEpoch !== suiteEpoch) return;
                                if (!streamBubble) {
                                    if (aiLoading) aiLoading.hidden = true;
                                    streamBubble = createStreamingAssistantBubble();
                                }
                                streamBubble.update(accumulated);
                            }
                        });
                        if (aiLoading) aiLoading.hidden = true;
                        if (thisEpoch !== suiteEpoch) {
                            if (streamBubble) streamBubble.remove();
                            return;
                        }

                        if (aiData && aiData.success && aiData.analysis) {
                            conversationHistory.push({ role: 'user', content: userQuestion });
                            conversationHistory.push({ role: 'assistant', content: aiData.analysis });
                            window.conversationHistory = conversationHistory;
                            if (streamBubble) {
                                streamBubble.finalize(aiData.analysis);
                            } else {
                                appendMessage('assistant', aiData.analysis);
                            }
                            if (followUpForm) {
                                followUpForm.hidden = false;
                                renderSuiteFollowUpTurnstile();
                            }
                        } else {
                            if (streamBubble) streamBubble.remove();
                            appendMessage('assistant', `⚠️ 解讀暫不可用：${(aiData && aiData.error) || '請稍後重試'}`);
                        }
                    } catch (streamErr) {
                        if (streamBubble) streamBubble.remove();
                        if (streamErr?.name !== 'AbortError' && thisEpoch === suiteEpoch) {
                            throw streamErr;
                        }
                    } finally {
                        if (activeSuiteController === controller) activeSuiteController = null;
                    }
                } else if (aiSection) {
                    aiSection.hidden = true;
                }
            } catch (err) {
                if (aiLoading) aiLoading.hidden = true;
                showSuiteToast(`錯誤：${err.message}`, 'error');
            } finally {
                resetSuiteTurnstile();
                if (submitBtn) submitBtn.disabled = false;
            }
            return;
        }

        // Fast-Pass for Tarot Gallery Mode
        if (page === 'tarot' && payload.mode === 'gallery') {
            renderTarotGallery('all');
            if (visualBoard) {
                visualBoard.hidden = false;
                visualBoard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            if (aiSection) aiSection.hidden = true;
            return;
        }

        // Fast-Pass for Ziwei Future Spouse (0.1s Deterministic)
        if (page === 'ziwei' && payload.mode === 'spouse') {
            if (submitBtn) submitBtn.disabled = true;
            try {
                const calcRes = await fetch('/api/ziwei/spouse', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const calcData = await calcRes.json();
                if (!calcData.success) throw new Error(calcData.error || '未來另一半推算失敗');

                const spouseCard = document.getElementById('spouseResultCard');
                renderSpouseCard(calcData.result || calcData.spouse || calcData);
                if (spouseCard) {
                    spouseCard.hidden = false;
                    spouseCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                if (visualBoard) visualBoard.hidden = true;
                if (aiSection) aiSection.hidden = true;
                const maleSizeCard = document.getElementById('maleSizeResultCard');
                if (maleSizeCard) maleSizeCard.hidden = true;
            } catch (err) {
                showSuiteToast(`錯誤：${err.message}`, 'error');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
            return;
        }

        // Fast-Pass for Ziwei Male Size (0.1s Deterministic)
        if (page === 'ziwei' && payload.mode === 'male-size') {
            if (submitBtn) submitBtn.disabled = true;
            try {
                const calcRes = await fetch('/api/ziwei/male-size', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const calcData = await calcRes.json();
                if (!calcData.success) throw new Error(calcData.error || '測算失敗');

                const maleSizeCard = document.getElementById('maleSizeResultCard');
                renderMaleSizeCard(calcData.result || calcData);
                if (maleSizeCard) {
                    maleSizeCard.hidden = false;
                    maleSizeCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                if (visualBoard) visualBoard.hidden = true;
                if (aiSection) aiSection.hidden = true;
                const spouseCard = document.getElementById('spouseResultCard');
                if (spouseCard) spouseCard.hidden = true;
            } catch (err) {
                showSuiteToast(`錯誤：${err.message}`, 'error');
            } finally {
                if (submitBtn) submitBtn.disabled = false;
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
            showSuiteToast('請先勾選並完成下方的人機安全驗證 (Cloudflare Turnstile) 後再點擊查看命理解讀！', 'warning');
            return;
        }

        const thisEpoch = ++suiteEpoch;
        if (activeSuiteController) {
            try { activeSuiteController.abort(); } catch (_) {}
            activeSuiteController = null;
        }
        if (submitBtn) submitBtn.disabled = true;
        aiSection.hidden = false;
        aiLoading.hidden = false;
        conversationStream.replaceChildren();
        conversationHistory = [];
        window.conversationHistory = conversationHistory;

        let streamBubble = null;
        let controller = null;
        try {
            // Step 1: Run Calculation
            const calcUrl = (page === 'bazi2' && payload.mode === 'saju') ? '/api/saju/chart' : endpointMap[page];
            const calcRes = await fetch(calcUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const calcData = await calcRes.json();
            if (!calcData.success) throw new Error(calcData.error || '排盤計算失敗');
            if (thisEpoch !== suiteEpoch) return;

            lastResult = calcData.reading || calcData.report || calcData.chart || calcData.result;
            renderVisual(lastResult, payload);

            // Step 2: 自動取得流式解讀 (帶上 Turnstile 安全憑證)
            const isSajuMode = (page === 'bazi2') && (payload.mode === 'saju' || lastResult?.mode === 'saju');
            const userQuestion = payload.question || (isSajuMode ? '請為我進行 18 章平生四柱深度解讀、天賦性格定位與人生行動指南' : '請為我進行全盤解讀與具體指引。');
            const aiEndpoint = isSajuMode ? '/api/saju/llm-analysis' : `/api/${page}/llm-analysis`;
            controller = typeof AbortController === 'function' ? new AbortController() : null;
            activeSuiteController = controller;
            const aiData = await window.LLMStreamClient.postStream(aiEndpoint, {
                result: lastResult,
                question: userQuestion,
                conversationHistory: [],
                'cf-turnstile-response': sToken || undefined,
                turnstileToken: sToken || undefined
            }, {
                signal: controller ? controller.signal : undefined,
                onDelta: (_delta, accumulated) => {
                    if (thisEpoch !== suiteEpoch) return;
                    if (!streamBubble) {
                        aiLoading.hidden = true;
                        streamBubble = createStreamingAssistantBubble();
                    }
                    streamBubble.update(accumulated);
                }
            });
            aiLoading.hidden = true;
            if (thisEpoch !== suiteEpoch) {
                if (streamBubble) streamBubble.remove();
                return;
            }

            if (aiData && aiData.success && aiData.analysis) {
                conversationHistory.push({ role: 'user', content: userQuestion });
                conversationHistory.push({ role: 'assistant', content: aiData.analysis });
                window.conversationHistory = conversationHistory;
                if (streamBubble) {
                    streamBubble.finalize(aiData.analysis);
                } else {
                    appendMessage('assistant', aiData.analysis);
                }
                if (followUpForm) {
                    followUpForm.hidden = false;
                    renderSuiteFollowUpTurnstile();
                }
            } else {
                if (streamBubble) streamBubble.remove();
                appendMessage('assistant', `⚠️ 解讀暫不可用：${(aiData && aiData.error) || '請稍後重試'}`);
            }
        } catch (err) {
            if (streamBubble) streamBubble.remove();
            aiLoading.hidden = true;
            if (err?.name !== 'AbortError' && thisEpoch === suiteEpoch) {
                showSuiteToast(`錯誤：${err.message}`, 'error');
            }
        } finally {
            if (activeSuiteController === controller) activeSuiteController = null;
            resetSuiteTurnstile();
            if (submitBtn) submitBtn.disabled = false;
        }
    });

    // --- Follow-up Questions Flow ---

    function isSuiteImeComposing(e) {
        if (!e) return false;
        if (typeof window.isImeComposingEvent === 'function' && window.isImeComposingEvent(e)) {
            return true;
        }
        const oe = e.originalEvent || e;
        return Boolean(oe.isComposing || e.isComposing || oe.keyCode === 229 || e.keyCode === 229 || oe.which === 229 || e.which === 229 || oe.key === 'Process' || e.key === 'Process');
    }

    let isFollowUpComposing = false;
    let lastFollowUpCompEndAt = 0;
    followUpInput?.addEventListener('compositionstart', () => {
        isFollowUpComposing = true;
    });
    followUpInput?.addEventListener('compositionend', () => {
        isFollowUpComposing = false;
        lastFollowUpCompEndAt = Date.now();
    });
    followUpInput?.addEventListener('keydown', (e) => {
        const isPostCompEnter = (e.key === 'Enter' || e.keyCode === 13) && (Date.now() - lastFollowUpCompEndAt < 100);
        if (isFollowUpComposing || isSuiteImeComposing(e) || isPostCompEnter) {
            if (isPostCompEnter && !isFollowUpComposing && !e.isComposing && e.keyCode !== 229) {
                e.preventDefault();
            }
            return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isFollowUpRunning) followUpForm?.requestSubmit?.();
        }
    });

    followUpForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isFollowUpComposing || (Date.now() - lastFollowUpCompEndAt < 150)) return;
        if (isFollowUpRunning) return;
        const question = followUpInput.value.trim();
        if (!question || !lastResult) return;

        // 驗證追問 Turnstile 人機驗證
        const followUpTurnstileElem = document.getElementById('suite-followup-turnstile') || document.getElementById('suite-turnstile');
        let fuToken = currentFollowUpTurnstileToken;
        if (!fuToken && window.turnstile && suiteFollowUpWidgetId !== null) {
            try { fuToken = window.turnstile.getResponse(suiteFollowUpWidgetId); } catch (e) {}
        }
        if (!fuToken && window.turnstile && suiteTurnstileWidgetId !== null) {
            try { fuToken = window.turnstile.getResponse(suiteTurnstileWidgetId); } catch (e) {}
        }
        if (!fuToken && followUpTurnstileElem && typeof followUpTurnstileElem.getAttribute === 'function' && followUpTurnstileElem.getAttribute('data-sitekey')) {
            showSuiteToast('請先完成人機安全驗證 (Cloudflare Turnstile) 後再發送追問！', 'warning');
            return;
        }

        const thisEpoch = suiteEpoch;
        if (activeSuiteController) {
            try { activeSuiteController.abort(); } catch (_) {}
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        activeSuiteController = controller;
        isFollowUpRunning = true;

        followUpInput.value = '';
        appendMessage('user', question);

        const streamBubble = createStreamingAssistantBubble();

        try {
            const isSajuResult = (page === 'bazi2') && (lastResult?.mode === 'saju' || Boolean(lastResult?.koreanSaju));
            const aiEndpoint = isSajuResult
                ? '/api/saju/llm-analysis'
                : `/api/${page}/llm-analysis`;
            const aiData = await window.LLMStreamClient.postStream(aiEndpoint, {
                result: lastResult,
                question,
                conversationHistory,
                'cf-turnstile-response': fuToken || undefined,
                turnstileToken: fuToken || undefined
            }, {
                signal: controller ? controller.signal : undefined,
                onDelta: (_delta, accumulated) => {
                    if (thisEpoch !== suiteEpoch) return;
                    streamBubble.update(accumulated);
                }
            });

            if (thisEpoch !== suiteEpoch) {
                streamBubble.remove();
                return;
            }

            if (aiData && aiData.success && aiData.analysis) {
                conversationHistory.push({ role: 'user', content: question });
                conversationHistory.push({ role: 'assistant', content: aiData.analysis });
                window.conversationHistory = conversationHistory;
                streamBubble.finalize(aiData.analysis);
            } else {
                streamBubble.remove();
                if (!followUpInput.value) followUpInput.value = question;
                appendMessage('assistant', `⚠️ 解讀失敗：${(aiData && aiData.error) || '無法取得回應'}`);
            }
        } catch (err) {
            streamBubble.remove();
            if (err?.name !== 'AbortError' && thisEpoch === suiteEpoch) {
                if (!followUpInput.value) followUpInput.value = question;
                appendMessage('assistant', `⚠️ 網路異常：${err.message}`);
            }
        } finally {
            if (activeSuiteController === controller) activeSuiteController = null;
            isFollowUpRunning = false;
            resetSuiteFollowUpTurnstile();
        }
    });

    // --- Dynamic Mode Switcher for Yinyuan ---
    if (page === 'yinyuan') {
        const modeSelect = form?.elements?.['mode'];
        const groupMap = {
            fortune: document.getElementById('groupFortune'),
            zodiac: document.getElementById('groupZodiac'),
            'ziwei-marriage': document.getElementById('groupZiwei'),
            'peach-blossom': document.getElementById('groupTaohua'),
            'bazi-match': document.getElementById('groupBaziMatch'),
            'red-thread': document.getElementById('groupRedThread')
        };

        const updateYinyuanFields = () => {
            const currentMode = modeSelect?.value || 'fortune';
            Object.entries(groupMap).forEach(([k, el]) => {
                if (el) el.style.display = k === currentMode ? 'block' : 'none';
            });
        };

        modeSelect?.addEventListener('change', updateYinyuanFields);
        updateYinyuanFields();

        const btnRandomStick = document.getElementById('btnRandomStick');
        btnRandomStick?.addEventListener('click', () => {
            const stickInput = document.getElementById('fortuneStickNum');
            if (stickInput) {
                stickInput.value = Math.floor(Math.random() * 100) + 1;
            }
        });
    }

    // --- Dynamic Mode Switcher for Fengshui ---
    if (page === 'fengshui') {
        const fsModeSelect = form?.elements?.['mode'];
        const fsGroupMap = {
            yangzhai: document.getElementById('fsGroupYangzhai'),
            shaqi: document.getElementById('fsGroupShaqi'),
            zeri: document.getElementById('fsGroupZeri')
        };

        const updateFengshuiFields = () => {
            const currentMode = fsModeSelect?.value || 'yangzhai';
            Object.entries(fsGroupMap).forEach(([k, el]) => {
                if (el) el.style.display = k === currentMode ? 'block' : 'none';
            });
        };

        fsModeSelect?.addEventListener('change', updateFengshuiFields);
        updateFengshuiFields();
    }

    // --- Dynamic Mode Switcher for Ziwei Fast-Pass & Canonical Routes ---
    if (page === 'ziwei') {
        const btnModeChart = document.getElementById('btnModeChart');
        const btnModeSpouse = document.getElementById('btnModeSpouse');
        const btnModeMaleSize = document.getElementById('btnModeMaleSize');
        const ziweiModeInput = document.getElementById('ziweiMode');
        const chartOnlyButton = document.getElementById('ziweiChartOnlyBtn');
        const actionRow = document.getElementById('ziweiSubmitActions');
        const spouseBanner = document.getElementById('spouseBanner');
        const maleSizeBanner = document.getElementById('maleSizeBanner');
        const ziweiQuestionGroup = document.getElementById('ziweiQuestionGroup');
        const spouseResultCard = document.getElementById('spouseResultCard');
        const maleSizeResultCard = document.getElementById('maleSizeResultCard');

        function updateZiweiGenderLock(isMaleSizeMode) {
            const maleRadio = form?.querySelector('input[name="sex"][value="男"]');
            const femaleRadio = form?.querySelector('input[name="sex"][value="女"]');
            const femalePill = document.getElementById('ziweiFemalePill') || femaleRadio?.closest('.gender-pill');
            const malePill = document.getElementById('ziweiMalePill') || maleRadio?.closest('.gender-pill');
            const femaleBadge = document.getElementById('ziweiFemaleBadge');
            const genderModeHint = document.getElementById('ziweiGenderModeHint');

            if (isMaleSizeMode) {
                if (maleRadio) {
                    maleRadio.checked = true;
                    malePill?.classList.add('active');
                }
                if (femaleRadio) {
                    femaleRadio.checked = false;
                    femaleRadio.disabled = true;
                }
                if (femalePill) {
                    femalePill.classList.remove('active');
                    femalePill.classList.add('disabled');
                    femalePill.setAttribute('title', '男生真實尺寸評估僅適用於男性命盤；女生若測伴侶請填男方生辰並選男');
                }
                if (femaleBadge) femaleBadge.style.display = 'inline-block';
                if (genderModeHint) genderModeHint.style.display = 'inline-block';
            } else {
                if (femaleRadio) {
                    femaleRadio.disabled = false;
                }
                if (femalePill) {
                    femalePill.classList.remove('disabled');
                    femalePill.removeAttribute('title');
                }
                if (femaleBadge) femaleBadge.style.display = 'none';
                if (genderModeHint) genderModeHint.style.display = 'none';
            }
        }

        function setZiweiMode(mode, updateUrl = true) {
            actionRow?.classList.toggle('single-action', mode !== 'chart');
            btnModeChart?.classList.toggle('active', mode === 'chart');
            btnModeSpouse?.classList.toggle('active', mode === 'spouse');
            btnModeMaleSize?.classList.toggle('active', mode === 'male-size');

            if (ziweiModeInput) ziweiModeInput.value = mode;

            const turnstileWrapper = document.getElementById('suiteTurnstileWrapper');

            // 同步男性尺寸模式下的性別鎖定狀態
            updateZiweiGenderLock(mode === 'male-size');

            if (mode === 'spouse') {
                if (spouseBanner) spouseBanner.style.display = 'block';
                if (maleSizeBanner) maleSizeBanner.style.display = 'none';
                if (ziweiQuestionGroup) ziweiQuestionGroup.style.display = 'none';
                if (turnstileWrapper) turnstileWrapper.style.display = 'none';
                if (submitBtn) submitBtn.textContent = '💍 3秒解鎖未來另一半';
                if (visualBoard) visualBoard.hidden = true;
                if (aiSection) aiSection.hidden = true;
                if (maleSizeResultCard) maleSizeResultCard.hidden = true;
                if (updateUrl && window.history?.pushState && location.pathname !== '/ziwei/spouse') {
                    window.history.pushState({ mode: 'spouse' }, '', '/ziwei/spouse');
                }
            } else if (mode === 'male-size') {
                if (maleSizeBanner) maleSizeBanner.style.display = 'block';
                if (spouseBanner) spouseBanner.style.display = 'none';
                if (ziweiQuestionGroup) ziweiQuestionGroup.style.display = 'none';
                if (turnstileWrapper) turnstileWrapper.style.display = 'none';
                if (submitBtn) submitBtn.textContent = '⚡ 3秒立即速測男生真實尺寸';
                if (visualBoard) visualBoard.hidden = true;
                if (aiSection) aiSection.hidden = true;
                if (spouseResultCard) spouseResultCard.hidden = true;
                if (updateUrl && window.history?.pushState && location.pathname !== '/ziwei/male-size') {
                    window.history.pushState({ mode: 'male-size' }, '', '/ziwei/male-size');
                }
            } else {
                // Default: chart
                if (spouseBanner) spouseBanner.style.display = 'none';
                if (maleSizeBanner) maleSizeBanner.style.display = 'none';
                if (ziweiQuestionGroup) ziweiQuestionGroup.style.display = '';
                if (turnstileWrapper) turnstileWrapper.style.display = '';
                if (submitBtn) submitBtn.textContent = '✨ 排盤並查看命理解讀';
                if (chartOnlyButton) chartOnlyButton.hidden = false;
                if (spouseResultCard) spouseResultCard.hidden = true;
                if (maleSizeResultCard) maleSizeResultCard.hidden = true;
                if (updateUrl && window.history?.pushState && location.pathname !== '/ziwei') {
                    window.history.pushState({ mode: 'chart' }, '', '/ziwei');
                }
            }
            if (chartOnlyButton && mode !== 'chart') chartOnlyButton.hidden = true;
        }

        btnModeChart?.addEventListener('click', () => setZiweiMode('chart', true));
        btnModeSpouse?.addEventListener('click', () => setZiweiMode('spouse', true));
        btnModeMaleSize?.addEventListener('click', () => setZiweiMode('male-size', true));

        // 綁定女生選項在「男生尺寸速測」模式下的即時防呆提示
        const femalePillEl = document.getElementById('ziweiFemalePill');
        const malePillEl = document.getElementById('ziweiMalePill');
        femalePillEl?.addEventListener('click', (e) => {
            const currentMode = ziweiModeInput?.value;
            if (currentMode === 'male-size') {
                e.preventDefault();
                e.stopPropagation();

                const maleRadio = form?.querySelector('input[name="sex"][value="男"]');
                if (maleRadio) {
                    maleRadio.checked = true;
                    malePillEl?.classList.add('active');
                }
                femalePillEl.classList.remove('active');

                if (malePillEl) {
                    malePillEl.classList.remove('gender-pill-pulse');
                    void malePillEl.offsetWidth; // 強制重繪
                    malePillEl.classList.add('gender-pill-pulse');
                    setTimeout(() => malePillEl?.classList.remove('gender-pill-pulse'), 1000);
                }

                showSuiteToast('💡「男生真實尺寸速測」僅適用於男性命盤！女生若要測算另一半或心儀對象，請直接輸入男方的出生時辰並維持選擇「男」👨。', 'warning');
            }
        });

        // Support browser Back/Forward (popstate)
        window.addEventListener('popstate', (e) => {
            const path = window.location.pathname;
            if (path === '/ziwei/spouse' || e.state?.mode === 'spouse') {
                setZiweiMode('spouse', false);
            } else if (path === '/ziwei/male-size' || e.state?.mode === 'male-size') {
                setZiweiMode('male-size', false);
            } else {
                setZiweiMode('chart', false);
            }
        });

        // Initialize mode based on current URL path or query params
        const urlParams = new URLSearchParams(window.location.search);
        const queryMode = urlParams.get('mode');
        const currentPath = window.location.pathname;

        if (currentPath === '/ziwei/spouse' || queryMode === 'spouse' || ziweiModeInput?.value === 'spouse') {
            setZiweiMode('spouse', false);
        } else if (currentPath === '/ziwei/male-size' || queryMode === 'male-size' || ziweiModeInput?.value === 'male-size') {
            setZiweiMode('male-size', false);
        } else {
            setZiweiMode('chart', false);
        }

        // Pre-fill fields from query params if available (e.g. from Yinyuan cross-link)
        if (urlParams.get('date')) {
            const dateInput = document.getElementById('ziweiDate');
            if (dateInput) dateInput.value = urlParams.get('date');
        }
        if (urlParams.get('time')) {
            const timeInput = document.getElementById('ziweiTime');
            if (timeInput) timeInput.value = urlParams.get('time');
        }
        if (urlParams.get('sex')) {
            const sexVal = urlParams.get('sex');
            const currentMode = ziweiModeInput?.value;
            if (currentMode === 'male-size' && (sexVal === '女' || sexVal === 'female')) {
                // 男性尺寸模式鎖定男性命盤，不允許覆蓋為女性，彈出提示引導
                showSuiteToast('💡「男生真實尺寸速測」僅適用於男性命盤！女生若要測算另一半或心儀對象，請直接輸入男方的出生時辰並維持選擇「男」👨。', 'warning');
            } else {
                const targetRadio = form?.querySelector(`input[name="sex"][value="${sexVal}"]`);
                if (targetRadio) {
                    targetRadio.checked = true;
                    form.querySelectorAll('.gender-pill').forEach((p) => p.classList.remove('active'));
                    targetRadio.closest('.gender-pill')?.classList.add('active');
                }
            }
        }

        // Two-way sync between shichen select and time picker
        const ziweiShichenSelect = document.getElementById('ziweiShichen');
        const ziweiTimeInput = document.getElementById('ziweiTime');
        const shichenToTime = {
            子: '00:00', 丑: '02:00', 寅: '04:00', 卯: '06:00',
            辰: '08:00', 巳: '10:00', 午: '12:00', 未: '14:00',
            申: '16:00', 酉: '18:00', 戌: '20:00', 亥: '22:00'
        };
        const hourToShichen = ['子', '丑', '丑', '寅', '寅', '卯', '卯', '辰', '辰', '巳', '巳', '午', '午', '未', '未', '申', '申', '酉', '酉', '戌', '戌', '亥', '亥', '子'];

        ziweiShichenSelect?.addEventListener('change', () => {
            const val = ziweiShichenSelect.value;
            if (shichenToTime[val] && ziweiTimeInput) {
                ziweiTimeInput.value = shichenToTime[val];
                ziweiTimeInput.dispatchEvent(new Event('change'));
            }
        });

        ziweiTimeInput?.addEventListener('change', () => {
            if (ziweiTimeInput.value && ziweiShichenSelect) {
                const hour = parseInt(ziweiTimeInput.value.split(':')[0], 10);
                if (!isNaN(hour) && hourToShichen[hour]) {
                    ziweiShichenSelect.value = hourToShichen[hour];
                }
            }
        });

        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    // --- Dynamic Mode Switcher for Tarot (Spread / Numerology / Gallery) ---
    if (page === 'tarot') {
        const btnModeSpread = document.getElementById('btnModeSpread');
        const btnModeNumerology = document.getElementById('btnModeNumerology');
        const btnModeGallery = document.getElementById('btnModeGallery');
        const tarotModeInput = document.getElementById('tarotMode');
        const numerologyBanner = document.getElementById('numerologyBanner');
        const galleryBanner = document.getElementById('galleryBanner');
        const tarotSpreadFields = document.getElementById('tarotSpreadFields');
        const tarotNumerologyFields = document.getElementById('tarotNumerologyFields');
        const tarotGalleryFields = document.getElementById('tarotGalleryFields');

        function setTarotMode(mode, updateUrl = true) {
            btnModeSpread?.classList.toggle('active', mode === 'spread');
            btnModeNumerology?.classList.toggle('active', mode === 'numerology');
            btnModeGallery?.classList.toggle('active', mode === 'gallery');

            if (tarotModeInput) tarotModeInput.value = mode;
            const birthDateInput = document.getElementById('tarotBirthDate');
            if (birthDateInput) {
                const isNumerology = mode === 'numerology';
                birthDateInput.required = isNumerology;
                birthDateInput.disabled = !isNumerology;
            }

            if (mode === 'numerology') {
                if (numerologyBanner) numerologyBanner.style.display = 'block';
                if (galleryBanner) galleryBanner.style.display = 'none';
                if (tarotSpreadFields) tarotSpreadFields.style.display = 'none';
                if (tarotNumerologyFields) tarotNumerologyFields.style.display = 'block';
                if (tarotGalleryFields) tarotGalleryFields.style.display = 'none';
                if (submitBtn) submitBtn.innerHTML = '<span>🔥 立即揭秘靈魂象徵牌 ➔</span>';
                if (visualBoard) visualBoard.hidden = true;
                if (aiSection) aiSection.hidden = true;
                if (updateUrl && window.history?.pushState && location.pathname !== '/tarot/numerology') {
                    window.history.pushState({ mode: 'numerology' }, '', '/tarot/numerology');
                }
            } else if (mode === 'gallery') {
                if (galleryBanner) galleryBanner.style.display = 'block';
                if (numerologyBanner) numerologyBanner.style.display = 'none';
                if (tarotSpreadFields) tarotSpreadFields.style.display = 'none';
                if (tarotNumerologyFields) tarotNumerologyFields.style.display = 'none';
                if (tarotGalleryFields) tarotGalleryFields.style.display = 'block';
                if (submitBtn) submitBtn.innerHTML = '<span>🗂️ 瀏覽 78 張牌庫 ➔</span>';
                renderTarotGallery('all');
                if (updateUrl && window.history?.pushState && location.pathname !== '/tarot/gallery') {
                    window.history.pushState({ mode: 'gallery' }, '', '/tarot/gallery');
                }
            } else {
                // Default: spread
                if (numerologyBanner) numerologyBanner.style.display = 'none';
                if (galleryBanner) galleryBanner.style.display = 'none';
                if (tarotSpreadFields) tarotSpreadFields.style.display = 'block';
                if (tarotNumerologyFields) tarotNumerologyFields.style.display = 'none';
                if (tarotGalleryFields) tarotGalleryFields.style.display = 'none';
                if (submitBtn) submitBtn.innerHTML = '<span>✨ 開始占卜並查看解讀 ➔</span>';
                if (updateUrl && window.history?.pushState && location.pathname !== '/tarot') {
                    window.history.pushState({ mode: 'spread' }, '', '/tarot');
                }
            }
        }

        btnModeSpread?.addEventListener('click', () => setTarotMode('spread', true));
        btnModeNumerology?.addEventListener('click', () => setTarotMode('numerology', true));
        btnModeGallery?.addEventListener('click', () => setTarotMode('gallery', true));

        // Initial setup from URL / state (always sync required/disabled state on tarotBirthDate)
        const initialMode = tarotModeInput?.value || (window.location.pathname.includes('numerology') ? 'numerology' : window.location.pathname.includes('gallery') ? 'gallery' : 'spread');
        setTarotMode(initialMode, false);

        window.addEventListener('popstate', (e) => {
            const path = window.location.pathname;
            if (path === '/tarot/numerology' || e.state?.mode === 'numerology') {
                setTarotMode('numerology', false);
            } else if (path === '/tarot/gallery' || e.state?.mode === 'gallery') {
                setTarotMode('gallery', false);
            } else {
                setTarotMode('spread', false);
            }
        });

        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    }

    // --- Helper Tools for Bazi2 (Inverse Lookup & Time Sensitivity) ---
    if (page === 'bazi2') {
        // 0. 模式切換器 (子平正統 vs 韓式現代四柱 K-Saju)
        const btnModeZiping = document.getElementById('btnModeZiping');
        const btnModeSaju = document.getElementById('btnModeSaju');
        const baziModeInput = document.getElementById('baziMode');
        const zipingBanner = document.getElementById('zipingBanner');
        const sajuBanner = document.getElementById('sajuBanner');
        const submitBtn = document.getElementById('suiteSubmitBtn');
        const baziQuestionInput = document.getElementById('baziQuestion');

        function setBaziMode(mode, updateUrl = false) {
            if (baziModeInput) baziModeInput.value = mode;
            btnModeZiping?.classList.toggle('active', mode === 'ziping');
            btnModeSaju?.classList.toggle('active', mode === 'saju');
            if (mode === 'ziping') {
                btnModeZiping?.setAttribute('aria-current', 'page');
                btnModeSaju?.removeAttribute('aria-current');
            } else {
                btnModeSaju?.setAttribute('aria-current', 'page');
                btnModeZiping?.removeAttribute('aria-current');
            }
            if (zipingBanner) zipingBanner.style.display = mode === 'ziping' ? '' : 'none';
            if (sajuBanner) sajuBanner.style.display = mode === 'saju' ? '' : 'none';

            const heroBadge = document.getElementById('baziHeroBadge');
            const aiTitle = document.getElementById('suiteAiTitle');
            const aiLoadingText = document.getElementById('suiteAiLoadingText');
            const baziPageTitle = document.getElementById('baziPageTitle');
            const followUpInput = document.getElementById('suiteFollowUpInput');

            if (mode === 'saju') {
                document.title = '韓式現代四柱 (K-Saju) · 18章平生指南 | 333 一句提醒·照見當下';
                if (baziPageTitle && baziPageTitle.childNodes.length > 0) {
                    baziPageTitle.childNodes[0].textContent = '\n                韓式現代四柱推命 · 18章平生指南\n                ';
                }
                if (heroBadge) {
                    heroBadge.innerHTML = '🇰🇷 韓式現代四柱 (K-Saju)';
                    heroBadge.style.background = '#e11d48';
                    heroBadge.style.color = '#ffffff';
                }
                if (aiTitle) aiTitle.innerHTML = '🇰🇷 韓式現代四柱 (K-Saju) · 18 章平生指南';
                if (aiLoadingText) aiLoadingText.innerHTML = '正在以韓式萬歲曆推演 18 章平生四柱、日干靈魂原型與能量天秤…';
                if (followUpInput) {
                    followUpInput.placeholder = '向韓式四柱人生顧問進一步追問（例如：我適合創業還是就業？今年轉職時機好嗎？）';
                }
                if (updateUrl && window.history?.pushState && (window.location.pathname !== '/saju' || window.location.search)) {
                    window.history.pushState({ mode: 'saju' }, '', '/saju');
                }
            } else {
                document.title = '生辰八字排盤 · 子平正統與韓式四柱 (K-Saju) 顧問 | 333 一句提醒·照見當下';
                if (baziPageTitle && baziPageTitle.childNodes.length > 0) {
                    baziPageTitle.childNodes[0].textContent = '\n                八字命理排盤與現代諮詢顧問\n                ';
                }
                if (heroBadge) {
                    heroBadge.innerHTML = '📜 子平正統 · 🇰🇷 韓式四柱';
                    heroBadge.style.background = '';
                    heroBadge.style.color = '';
                }
                if (aiTitle) aiTitle.innerHTML = '📜 子平正統命理解讀';
                if (aiLoadingText) aiLoadingText.innerHTML = '正在細推八字格局、五行衰旺與大運流年…';
                if (followUpInput) {
                    followUpInput.placeholder = '向子平命理顧問進一步追問（例如：喜用神在流年如何發揮？適合往哪方向發展？）';
                }
                if (updateUrl && window.history?.pushState && (window.location.pathname !== '/bazi2' || window.location.search)) {
                    window.history.pushState({ mode: 'ziping' }, '', '/bazi2');
                }
            }

            const canonicalEl = document.querySelector('link[rel="canonical"]');
            const ogUrlEl = document.querySelector('meta[property="og:url"]');
            const targetUrl = mode === 'saju' ? 'https://qi.david888.com/saju' : 'https://qi.david888.com/bazi2';
            if (canonicalEl) canonicalEl.setAttribute('href', targetUrl);
            if (ogUrlEl) ogUrlEl.setAttribute('content', targetUrl);

            if (submitBtn) {
                submitBtn.innerHTML = mode === 'saju'
                    ? '<span>🇰🇷 排盤並解鎖 18 章平生四柱解碼 ➔</span>'
                    : '<span>✨ 排盤並查看子平命理解讀</span>';
            }
            if (baziQuestionInput) {
                baziQuestionInput.placeholder = mode === 'saju'
                    ? '例如：想看職場適性、正緣何時出現、五行缺什麼如何補運？'
                    : '例如：想了解未來的事業創業方向、財運重點或感情走向';
            }
        }

        btnModeZiping?.addEventListener('click', (e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                setBaziMode('ziping', true);
            }
        });
        btnModeSaju?.addEventListener('click', (e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                setBaziMode('saju', true);
            }
        });

        window.addEventListener('popstate', (e) => {
            const path = window.location.pathname;
            const urlParams = new URLSearchParams(window.location.search);
            if (path === '/saju' || path === '/bazi2/saju' || urlParams.get('mode') === 'saju' || e.state?.mode === 'saju') {
                setBaziMode('saju', false);
            } else {
                setBaziMode('ziping', false);
            }
        });

        const urlParams = new URLSearchParams(window.location.search);
        const initialMode = urlParams.get('mode') || (baziModeInput?.value) || (window.location.pathname.includes('/saju') ? 'saju' : 'ziping');
        setBaziMode(initialMode, false);
        if (urlParams.get('mode') === 'saju' && window.location.pathname === '/bazi2' && window.history?.replaceState) {
            window.history.replaceState({ mode: 'saju' }, '', '/saju');
        }

        // 1. 四柱干支反查西曆生辰
        const btnInverse = document.getElementById('btnBaziInverseLookup');
        const inverseResults = document.getElementById('baziInverseResults');
        btnInverse?.addEventListener('click', async () => {
            const pillars = document.getElementById('baziInversePillars')?.value.trim();
            const startYear = document.getElementById('baziInverseStartYear')?.value;
            const endYear = document.getElementById('baziInverseEndYear')?.value;

            if (!pillars) {
                const pillarsInput = document.getElementById('baziInversePillars');
                if (typeof window.showSuiteFieldError === 'function') {
                    window.showSuiteFieldError(pillarsInput, '請輸入四柱干支（例如：甲子 丙寅 丁卯 戊申）');
                } else {
                    showSuiteToast('請輸入四柱干支（例如：甲子 丙寅 丁卯 戊申）', 'warning');
                    pillarsInput?.focus();
                }
                return;
            }

            btnInverse.disabled = true;
            btnInverse.textContent = '正在反查西曆生辰…';
            if (inverseResults) {
                inverseResults.style.display = 'block';
                inverseResults.innerHTML = '<div style="color:var(--suite-primary); padding:10px;">🔍 正在翻查萬年曆與節氣四柱交接點…</div>';
            }

            try {
                const res = await fetch('/api/bazi2/inverse-lookup', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ pillars, startYear, endYear })
                });
                const data = await res.json();
                if (!res.ok || !data.success) {
                    throw new Error(data.error || '反查失敗，未找到符合之生辰');
                }

                const matches = data.results || data.matches || [];
                if (matches.length === 0) {
                    inverseResults.innerHTML = `<div style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.45); padding:12px 14px; border-radius:6px; font-size:15px; color:#ef4444; line-height:1.6;">⚠️ 在 ${escapeHtml(startYear)}~${escapeHtml(endYear)} 年間未找到符合四柱「${escapeHtml(pillars)}」之公曆生辰。請檢查干支是否合乎月令與日上起時口訣。</div>`;
                    return;
                }

                const rowsHtml = matches.map(m => `
                    <tr style="border-bottom:1px solid var(--suite-border);">
                        <td style="padding:8px 10px; font-weight:700; color:var(--suite-primary); font-size:15px;">${escapeHtml(m.solarDate)}</td>
                        <td style="padding:8px 10px; font-size:15px;">${escapeHtml(m.time || m.shichen || '')}</td>
                        <td style="padding:8px 10px; font-size:15px; color:var(--suite-text-muted);">${escapeHtml(m.lunarText || '')}</td>
                        <td style="padding:8px 10px; font-family:monospace; font-weight:600; font-size:15px;">${escapeHtml(m.pillars || pillars)}</td>
                        <td style="padding:8px 10px; text-align:right;">
                            <button type="button" class="btn btn-xs btn-primary js-apply-inverse-match" data-date="${escapeHtml(m.solarDate)}" data-time="${escapeHtml(m.time || '12:00')}" style="padding:5px 14px; font-weight:700; border-radius:14px; font-size:15px;">
                                帶入排盤 ➔
                            </button>
                        </td>
                    </tr>
                `).join('');

                inverseResults.innerHTML = `
                    <div style="background:var(--suite-bg-card, rgba(255,255,255,0.03)); border:1px solid var(--suite-border); border-radius:8px; padding:12px; margin-top:8px;">
                        <div style="font-size:15.5px; font-weight:700; color:#10b981; margin-bottom:8px;">
                            ✅ 找到 ${matches.length} 個符合西曆生辰候選：
                        </div>
                        <div style="overflow-x:auto;">
                            <table style="width:100%; border-collapse:collapse; font-size:15px;">
                                <thead>
                                    <tr style="border-bottom:1.5px solid var(--suite-border); color:var(--suite-text-muted);">
                                        <th style="padding:6px 10px; text-align:left;">公曆日期</th>
                                        <th style="padding:6px 10px; text-align:left;">時辰</th>
                                        <th style="padding:6px 10px; text-align:left;">農曆</th>
                                        <th style="padding:6px 10px; text-align:left;">四柱干支</th>
                                        <th style="padding:6px 10px; text-align:right;">操作</th>
                                    </tr>
                                </thead>
                                <tbody>${rowsHtml}</tbody>
                            </table>
                        </div>
                    </div>
                `;

                inverseResults.querySelectorAll('.js-apply-inverse-match').forEach(b => {
                    b.addEventListener('click', () => {
                        const d = b.dataset.date;
                        const t = b.dataset.time;
                        const dateInput = document.getElementById('baziDate');
                        const timeInput = document.getElementById('baziTime');
                        const calSelect = document.getElementById('baziCalendar') || form?.elements?.['calendar'];
                        const leapBox = document.getElementById('baziLeap');
                        if (calSelect) {
                            calSelect.value = 'solar';
                            calSelect.dispatchEvent(new Event('change'));
                        }
                        if (leapBox) leapBox.checked = false;
                        if (dateInput) dateInput.value = d;
                        if (timeInput && t) timeInput.value = t;
                        showSuiteToast(`已帶入生辰：${d} ${t}，正在自動生成排盤…`, 'success');
                        form?.dispatchEvent(new Event('submit', { cancelable: true }));
                    });
                });
            } catch (err) {
                if (inverseResults) {
                    inverseResults.innerHTML = `<div style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.45); padding:12px 14px; border-radius:6px; font-size:15px; color:#ef4444; line-height:1.6;">⚠️ 反查失敗：${escapeHtml(err.message)}</div>`;
                }
            } finally {
                btnInverse.disabled = false;
                btnInverse.textContent = '立即反查西曆 ➔';
            }
        });

        // 2. 出生時辰不確定敏感度分析與定時校準
        const btnSensitivity = document.getElementById('btnBaziTimeSensitivity');
        const sensResults = document.getElementById('baziSensitivityResults');
        btnSensitivity?.addEventListener('click', async () => {
            const date = document.getElementById('baziDate')?.value;
            if (!date) {
                const baziDateEl = document.getElementById('baziDate');
                if (typeof window.showSuiteFieldError === 'function') {
                    window.showSuiteFieldError(baziDateEl, '請先在上方選擇出生日期！');
                } else {
                    showSuiteToast('請先在上方選擇出生日期！', 'warning');
                    baziDateEl?.focus();
                }
                return;
            }
            const calendar = document.getElementById('baziCalendar')?.value || form?.elements?.['calendar']?.value || 'solar';
            const leap = Boolean(document.getElementById('baziLeap')?.checked);
            const sexRadio = form?.querySelector('input[name="sex"]:checked');
            const sex = sexRadio?.value || document.getElementById('baziSex')?.value || form?.elements?.['sex']?.value || '男';
            const timeRange = document.getElementById('baziTimeRange')?.value || 'all';

            btnSensitivity.disabled = true;
            btnSensitivity.textContent = '正在橫向比對各時辰…';
            if (sensResults) {
                sensResults.style.display = 'block';
                sensResults.innerHTML = '<div style="color:var(--suite-primary); padding:10px; font-size:15px;">⏱️ 正在計算各候選時辰之日主強弱、喜用神、格局與袁天罡骨重差異…</div>';
            }

            try {
                const res = await fetch('/api/bazi2/time-sensitivity', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ date, calendar, leap, sex, timeRange })
                });
                const data = await res.json();
                if (!res.ok || !data.success) {
                    throw new Error(data.error || '時辰敏感度計算失敗');
                }

                const candidates = data.candidateShichen || data.candidates || [];
                const stableFacts = data.stableFacts || {};
                const questions = data.calibrationQuestions || [];

                const candHtml = candidates.map(c => `
                    <tr style="border-bottom:1px solid var(--suite-border);">
                        <td style="padding:8px 10px; font-weight:700; color:var(--suite-primary); font-size:15px;">${escapeHtml(c.shichen || '')} <small style="color:var(--suite-text-muted);">(${escapeHtml(c.time || '')})</small></td>
                        <td style="padding:8px 10px; font-family:monospace; font-weight:700; font-size:15px;">${escapeHtml(c.hourPillar || '')}</td>
                        <td style="padding:8px 10px;">
                            <span class="suite-tag ${c.strength === '身旺' || c.strength === '身極旺' ? 'auspicious' : 'inauspicious'}">${escapeHtml(c.strength || '')}</span>
                        </td>
                        <td style="padding:8px 10px; color:#22c55e; font-weight:600; font-size:15px;">${escapeHtml(c.usefulGod || '')}</td>
                        <td style="padding:8px 10px; color:var(--suite-text); font-size:15px;">${escapeHtml(c.gejuPattern || '')}</td>
                        <td style="padding:8px 10px; font-weight:700; color:#b45309; font-size:15px;">${escapeHtml(c.chengguWeight || '')}</td>
                        <td style="padding:8px 10px; text-align:right;">
                            <button type="button" class="btn btn-xs btn-primary js-apply-candidate-time" data-time="${escapeHtml(c.time || '12:00')}" style="padding:5px 14px; font-weight:700; border-radius:14px; font-size:15px;">
                                選用此時辰 ➔
                            </button>
                        </td>
                    </tr>
                `).join('');

                const questionsHtml = questions.length > 0 ? `
                    <div style="margin-top:14px; background:rgba(254,243,199,0.2); border:1px solid rgba(245,158,11,0.4); padding:12px 14px; border-radius:6px;">
                        <strong style="color:#b45309; font-size:15.5px;">💡 時辰定時校準引導（若在相鄰時辰猶豫，對照下列經歷核實）：</strong>
                        <ul style="margin:6px 0 0 16px; padding:0; font-size:15px; color:var(--suite-text); line-height:1.65;">
                            ${questions.map(q => `<li>${escapeHtml(q)}</li>`).join('')}
                        </ul>
                    </div>
                ` : '';

                sensResults.innerHTML = `
                    <div style="background:var(--suite-bg-card, rgba(255,255,255,0.03)); border:1px solid var(--suite-border); border-radius:8px; padding:14px; margin-top:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                            <div style="font-size:16px; font-weight:800; color:var(--suite-primary);">
                                ⏱️ 出生日期 ${escapeHtml(date)} · 候選時辰全維度對比
                            </div>
                            <span class="suite-tag" style="background:${stableFacts.isStrengthConsistent ? '#ecfdf5' : '#fee2e2'}; color:${stableFacts.isStrengthConsistent ? '#065f46' : '#991b1b'}; font-weight:700;">
                                ${stableFacts.isStrengthConsistent ? '✓ 各時辰身強一致' : '⚠️ 時辰影響身強身弱轉變'}
                            </span>
                        </div>
                        <div style="overflow-x:auto;">
                            <table style="width:100%; border-collapse:collapse; font-size:15px;">
                                <thead>
                                    <tr style="border-bottom:1.5px solid var(--suite-border); color:var(--suite-text-muted);">
                                        <th style="padding:6px 10px; text-align:left;">時辰 (時間)</th>
                                        <th style="padding:6px 10px; text-align:left;">時柱干支</th>
                                        <th style="padding:6px 10px; text-align:left;">日主強弱</th>
                                        <th style="padding:6px 10px; text-align:left;">喜用神</th>
                                        <th style="padding:6px 10px; text-align:left;">格局</th>
                                        <th style="padding:6px 10px; text-align:left;">稱骨骨重</th>
                                        <th style="padding:6px 10px; text-align:right;">操作</th>
                                    </tr>
                                </thead>
                                <tbody>${candHtml}</tbody>
                            </table>
                        </div>
                        ${questionsHtml}
                    </div>
                `;

                sensResults.querySelectorAll('.js-apply-candidate-time').forEach(b => {
                    b.addEventListener('click', () => {
                        const t = b.dataset.time;
                        const timeInput = document.getElementById('baziTime');
                        if (timeInput && t) timeInput.value = t;
                        showSuiteToast(`已選定時辰：${t}，正在排盤…`, 'success');
                        form?.dispatchEvent(new Event('submit', { cancelable: true }));
                    });
                });
            } catch (err) {
                if (sensResults) {
                    sensResults.innerHTML = `<div style="background:rgba(239,68,68,0.1); border:1px solid rgba(239,68,68,0.45); padding:12px 14px; border-radius:6px; font-size:15px; color:#ef4444; line-height:1.6;">⚠️ 校準失敗：${escapeHtml(err.message)}</div>`;
                }
            } finally {
                btnSensitivity.disabled = false;
                btnSensitivity.textContent = '比對各時辰差異 ➔';
            }
        });
    }
})();
