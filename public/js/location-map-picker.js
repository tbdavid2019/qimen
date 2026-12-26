(() => {
    'use strict';

    const LEAFLET_CSS = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css';
    const LEAFLET_JS = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js';

    const QUICK_CITIES = [
        { label: '台北', lat: 25.0330, lng: 121.5654 },
        { label: '東京', lat: 35.6762, lng: 139.6503 },
        { label: '新加坡', lat: 1.3521, lng: 103.8198 },
        { label: '雪梨 (南半球)', place: '雪梨', lat: -33.8688, lng: 151.2093 },
        { label: '奧克蘭 (南半球)', place: '奧克蘭', lat: -36.8485, lng: 174.7633 },
        { label: '紐約', lat: 40.7128, lng: -74.0060 },
        { label: '倫敦', lat: 51.5072, lng: -0.1276 },
        { label: '聖保羅 (南半球)', place: '聖保羅', lat: -23.5505, lng: -46.6333 }
    ];

    let leafletPromise = null;

    function loadLeaflet() {
        if (window.L && typeof window.L.map === 'function') {
            return Promise.resolve(window.L);
        }
        if (leafletPromise) return leafletPromise;

        leafletPromise = new Promise((resolve, reject) => {
            if (!document.querySelector('link[data-leaflet-css]')) {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = LEAFLET_CSS;
                link.setAttribute('data-leaflet-css', '1');
                document.head.appendChild(link);
            }
            const existingScript = document.querySelector('script[data-leaflet-js]');
            if (existingScript) {
                existingScript.addEventListener('load', () => resolve(window.L));
                existingScript.addEventListener('error', () => reject(new Error('無法載入 Leaflet 地圖元件')));
                return;
            }
            const script = document.createElement('script');
            script.src = LEAFLET_JS;
            script.async = true;
            script.defer = true;
            script.setAttribute('data-leaflet-js', '1');
            script.onload = () => {
                if (window.L) resolve(window.L);
                else reject(new Error('Leaflet 初始化失敗'));
            };
            script.onerror = () => reject(new Error('無法載入 Leaflet 地圖元件，請檢查網路連線'));
            document.head.appendChild(script);
        });
        return leafletPromise;
    }

    function normalizeLng(lng) {
        let v = Number(lng);
        if (!Number.isFinite(v)) return 0;
        while (v > 180) v -= 360;
        while (v < -180) v += 360;
        return Math.round(v * 10000) / 10000;
    }

    function clampLat(lat) {
        const v = Number(lat);
        if (!Number.isFinite(v)) return 0;
        return Math.round(Math.max(-90, Math.min(90, v)) * 10000) / 10000;
    }

    function formatCoordLabel(lat, lng) {
        const ns = lat >= 0 ? `北緯 ${Math.abs(lat).toFixed(2)}°` : `南緯 ${Math.abs(lat).toFixed(2)}°`;
        const ew = lng >= 0 ? `東經 ${Math.abs(lng).toFixed(2)}°` : `西經 ${Math.abs(lng).toFixed(2)}°`;
        return `${ew}, ${ns}`;
    }

    function initLocationMapPicker(root) {
        if (!root || root.dataset.mapPickerInit === '1') return;
        root.dataset.mapPickerInit = '1';

        const prefix = root.dataset.prefix || 'loc';
        const form = root.closest('form');
        const dateInputId = root.dataset.dateInput || '';
        const timeInputId = root.dataset.timeInput || '';

        const toggleBtn = root.querySelector('.js-map-toggle-btn');
        const panel = root.querySelector('.js-map-panel');
        const mapCanvas = root.querySelector('.js-map-canvas');
        const searchInput = root.querySelector('.js-map-search-input');
        const searchBtn = root.querySelector('.js-map-search-btn');
        const locateBtn = root.querySelector('.js-map-locate-btn');
        const clearBtn = root.querySelector('.js-map-clear-btn');
        const searchResultsEl = root.querySelector('.js-map-search-results');
        const quickPillsEl = root.querySelector('.js-map-quick-cities');
        const previewEl = root.querySelector('.js-map-solar-preview');
        const hemisphereEl = root.querySelector('.js-map-hemisphere-note');

        const placeInput = form?.querySelector('input[name="place"]') || root.querySelector('input[name="place"]');
        const lngInput = root.querySelector('input[name="longitude"]');
        const latInput = root.querySelector('input[name="latitude"]');
        const stdMeridianInput = root.querySelector('input[name="stdMeridian"]');
        const dstCheckbox = root.querySelector('input[name="isDST"]');

        let map = null;
        let marker = null;
        let previewTimer = null;
        let geocodeSeq = 0;

        // Render quick overseas / Southern Hemisphere city pills
        if (quickPillsEl) {
            quickPillsEl.replaceChildren();
            QUICK_CITIES.forEach((c) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'map-quick-pill';
                btn.textContent = c.label;
                btn.addEventListener('click', async () => {
                    await openMapPanel();
                    setLocation(c.lat, c.lng, c.place || c.label, true);
                });
                quickPillsEl.appendChild(btn);
            });
        }

        async function updateSolarPreview() {
            if (!previewEl) return;
            const lngRaw = lngInput?.value?.trim();
            const latRaw = latInput?.value?.trim();
            const isDST = Boolean(dstCheckbox?.checked);
            if (!lngRaw && !isDST) {
                previewEl.textContent = '';
                previewEl.hidden = true;
                if (hemisphereEl) hemisphereEl.hidden = true;
                return;
            }
            const lng = lngRaw !== '' ? Number(lngRaw) : null;
            const lat = latRaw !== '' ? Number(latRaw) : (lng !== null ? 25.0 : null);
            if (lng !== null && (!Number.isFinite(lng) || !Number.isFinite(lat))) return;

            if (hemisphereEl) {
                if (lat !== null && lat < 0) {
                    hemisphereEl.textContent = '🌏 偵測到南半球出生座標（緯度 < 0）：系統將依精確經度與均時差校正真太陽時；傳統排盤仍採北半球節氣口徑，解盤時可同步留意南北半球季節差異。';
                    hemisphereEl.hidden = false;
                } else {
                    hemisphereEl.hidden = true;
                }
            }

            const dateEl = dateInputId ? document.getElementById(dateInputId) : form?.querySelector('input[name="date"]');
            const timeEl = timeInputId ? document.getElementById(timeInputId) : form?.querySelector('input[name="time"]');
            const calEl = form?.querySelector('select[name="calendar"]');
            const leapEl = form?.querySelector('input[name="leap"]');
            const dateVal = dateEl?.value || '1995-06-15';
            const timeVal = timeEl?.value || '12:00';
            const [hStr, mStr] = timeVal.split(':');
            const hour = Number.isInteger(Number(hStr)) ? Number(hStr) : 12;
            const minute = Number.isInteger(Number(mStr)) ? Number(mStr) : 0;

            try {
                const qs = new URLSearchParams({
                    date: dateVal,
                    hour: String(hour),
                    minute: String(minute),
                    isDST: isDST ? 'true' : 'false'
                });
                if (lng !== null) qs.set('longitude', String(lng));
                if (lat !== null) qs.set('latitude', String(lat));
                if (stdMeridianInput?.value?.trim()) qs.set('stdMeridian', stdMeridianInput.value.trim());
                if (calEl?.value === 'lunar') {
                    qs.set('calendar', 'lunar');
                    if (leapEl?.checked) qs.set('leap', 'true');
                }
                if (placeInput?.value?.trim()) qs.set('place', placeInput.value.trim());
                const res = await fetch(`/api/solar-time?${qs.toString()}`);
                const data = await res.json();
                if (data?.success && data.result) {
                    const r = data.result;
                    const offsetText = r.offsets?.description || '';
                    previewEl.textContent = `☀️ 真太陽時預覽：${r.originalTime} → ${r.solarTime}（${r.shichenBranch}時）｜${offsetText}`;
                    previewEl.hidden = false;
                }
            } catch (_) {
                previewEl.textContent = `📍 已套用座標：${formatCoordLabel(lat, lng)}（排盤時自動校正真太陽時）`;
                previewEl.hidden = false;
            }
        }

        function schedulePreview() {
            if (previewTimer) clearTimeout(previewTimer);
            previewTimer = setTimeout(updateSolarPreview, 180);
        }

        async function reverseGeocode(lat, lng) {
            try {
                const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=10&accept-language=zh-TW,en`;
                const res = await fetch(url, { headers: { Accept: 'application/json' } });
                if (!res.ok) return null;
                const data = await res.json();
                const addr = data?.address || {};
                const city = addr.city || addr.town || addr.village || addr.county || addr.state || '';
                const country = addr.country || '';
                if (city && country) return `${city}, ${country}`;
                return city || country || data?.name || null;
            } catch (_) {
                return null;
            }
        }

        function setLocation(lat, lng, labelText, fly = true) {
            geocodeSeq++;
            const safeLat = clampLat(lat);
            const safeLng = normalizeLng(lng);
            if (latInput) latInput.value = safeLat.toFixed(4);
            if (lngInput) lngInput.value = safeLng.toFixed(4);
            if (placeInput && labelText) {
                placeInput.value = labelText;
            }
            if (map && window.L) {
                if (!marker) {
                    marker = window.L.marker([safeLat, safeLng], { draggable: true }).addTo(map);
                    marker.on('dragend', async () => {
                        const mySeq = ++geocodeSeq;
                        const pos = marker.getLatLng();
                        const dLat = clampLat(pos.lat);
                        const dLng = normalizeLng(pos.lng);
                        if (latInput) latInput.value = dLat.toFixed(4);
                        if (lngInput) lngInput.value = dLng.toFixed(4);
                        schedulePreview();
                        const name = await reverseGeocode(dLat, dLng);
                        if (mySeq !== geocodeSeq) return;
                        if (placeInput) placeInput.value = name || formatCoordLabel(dLat, dLng);
                        schedulePreview();
                    });
                } else {
                    marker.setLatLng([safeLat, safeLng]);
                }
                if (fly) {
                    map.setView([safeLat, safeLng], Math.max(map.getZoom(), 6), { animate: true });
                }
            }
            schedulePreview();
        }

        async function ensureMapInitialized() {
            if (map) {
                setTimeout(() => map.invalidateSize(), 120);
                return;
            }
            if (!mapCanvas) return;
            mapCanvas.textContent = '🗺️ 正在載入全球 OpenStreetMap 地圖…';
            try {
                const L = await loadLeaflet();
                mapCanvas.textContent = '';
                const initLat = latInput?.value ? clampLat(latInput.value) : 25.033;
                const initLng = lngInput?.value ? normalizeLng(lngInput.value) : 121.5654;
                map = L.map(mapCanvas, { worldCopyJump: true }).setView([initLat, initLng], 3);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 18,
                    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
                }).addTo(map);

                if (latInput?.value && lngInput?.value) {
                    setLocation(initLat, initLng, placeInput?.value || '', false);
                }

                map.on('click', async (ev) => {
                    const cLat = clampLat(ev.latlng.lat);
                    const cLng = normalizeLng(ev.latlng.lng);
                    setLocation(cLat, cLng, formatCoordLabel(cLat, cLng), false);
                    const mySeq = geocodeSeq;
                    const name = await reverseGeocode(cLat, cLng);
                    if (mySeq !== geocodeSeq) return;
                    if (name && placeInput) {
                        placeInput.value = name;
                        schedulePreview();
                    }
                });

                setTimeout(() => map.invalidateSize(), 150);
            } catch (err) {
                mapCanvas.textContent = `⚠️ ${err.message}（您仍可直接於下方手動輸入經緯度）`;
            }
        }

        async function openMapPanel() {
            if (!panel) return;
            panel.hidden = false;
            if (toggleBtn) {
                toggleBtn.setAttribute('aria-expanded', 'true');
                toggleBtn.textContent = '🗺️ 收合世界地圖';
            }
            await ensureMapInitialized();
        }

        toggleBtn?.addEventListener('click', async () => {
            if (!panel) return;
            if (panel.hidden) {
                await openMapPanel();
            } else {
                panel.hidden = true;
                toggleBtn.setAttribute('aria-expanded', 'false');
                toggleBtn.textContent = '🗺️ 開啟世界地圖選點';
            }
        });

        async function runCitySearch() {
            const q = searchInput?.value?.trim();
            if (!q || !searchResultsEl) return;
            searchResultsEl.hidden = false;
            searchResultsEl.textContent = '🔍 正在搜尋全球地名…';
            try {
                const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=zh-TW,en&q=${encodeURIComponent(q)}`;
                const res = await fetch(url, { headers: { Accept: 'application/json' } });
                const list = await res.json();
                searchResultsEl.replaceChildren();
                if (!Array.isArray(list) || list.length === 0) {
                    searchResultsEl.textContent = '找不到相符地點，請改用英文城市名或直接在地圖上點選。';
                    return;
                }
                list.forEach((item) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'map-search-result-item';
                    btn.textContent = item.display_name;
                    btn.addEventListener('click', async () => {
                        await openMapPanel();
                        const shortName = String(item.display_name || '').split(',').slice(0, 2).join(', ');
                        setLocation(Number(item.lat), Number(item.lon), shortName, true);
                        searchResultsEl.hidden = true;
                    });
                    searchResultsEl.appendChild(btn);
                });
            } catch (_) {
                searchResultsEl.textContent = '⚠️ 地名搜尋暫時不可用，請直接點擊地圖或手動輸入經緯度。';
            }
        }

        let isSearchComposing = false;
        let lastSearchCompositionEndAt = 0;
        searchInput?.addEventListener('compositionstart', () => {
            isSearchComposing = true;
        });
        searchInput?.addEventListener('compositionend', () => {
            isSearchComposing = false;
            lastSearchCompositionEndAt = Date.now();
        });
        searchBtn?.addEventListener('click', runCitySearch);
        searchInput?.addEventListener('keydown', (e) => {
            const isSafariPostCompositionEnter = (e.key === 'Enter' || e.keyCode === 13) && (Date.now() - lastSearchCompositionEndAt < 100);
            const isGlobalIme = typeof window.isImeComposingEvent === 'function' && window.isImeComposingEvent(e);
            if (isSearchComposing || e.isComposing || e.keyCode === 229 || e.which === 229 || e.key === 'Process' || isGlobalIme || isSafariPostCompositionEnter) {
                if (isSafariPostCompositionEnter && !isSearchComposing && !e.isComposing && e.keyCode !== 229) {
                    e.preventDefault();
                }
                return;
            }
            if (e.key === 'Enter') {
                e.preventDefault();
                runCitySearch();
            }
        });

        locateBtn?.addEventListener('click', () => {
            if (!navigator.geolocation) {
                if (previewEl) {
                    previewEl.textContent = '⚠️ 此瀏覽器不支援 GPS 定位，請直接在地圖上點選。';
                    previewEl.hidden = false;
                }
                return;
            }
            locateBtn.disabled = true;
            navigator.geolocation.getCurrentPosition(
                async (pos) => {
                    locateBtn.disabled = false;
                    await openMapPanel();
                    const lat = clampLat(pos.coords.latitude);
                    const lng = normalizeLng(pos.coords.longitude);
                    setLocation(lat, lng, formatCoordLabel(lat, lng), true);
                    const name = await reverseGeocode(lat, lng);
                    if (name && placeInput) placeInput.value = name;
                },
                () => {
                    locateBtn.disabled = false;
                    if (previewEl) {
                        previewEl.textContent = '⚠️ 無法取得目前位置權限，請改用搜尋或直接在地圖上點選。';
                        previewEl.hidden = false;
                    }
                },
                { timeout: 8000 }
            );
        });

        clearBtn?.addEventListener('click', () => {
            geocodeSeq++;
            if (placeInput) placeInput.value = '';
            if (lngInput) lngInput.value = '';
            if (latInput) latInput.value = '';
            if (stdMeridianInput) stdMeridianInput.value = '';
            if (dstCheckbox) dstCheckbox.checked = false;
            if (marker && map) {
                map.removeLayer(marker);
                marker = null;
            }
            if (previewEl) {
                previewEl.textContent = '';
                previewEl.hidden = true;
            }
            if (hemisphereEl) hemisphereEl.hidden = true;
            if (searchResultsEl) searchResultsEl.hidden = true;
        });

        // Re-sync preview when coordinates, stdMeridian, calendar, leap, date, time, or DST change
        [lngInput, latInput, stdMeridianInput, dstCheckbox].forEach((el) => {
            el?.addEventListener('change', schedulePreview);
        });
        const dateEl = dateInputId ? document.getElementById(dateInputId) : form?.querySelector('input[name="date"]');
        const timeEl = timeInputId ? document.getElementById(timeInputId) : form?.querySelector('input[name="time"]');
        const calEl = form?.querySelector('select[name="calendar"]');
        const leapEl = form?.querySelector('input[name="leap"]');
        [dateEl, timeEl, calEl, leapEl].forEach((el) => {
            el?.addEventListener('change', schedulePreview);
        });

        // Ensure map tiles render cleanly when parent <details> opens, and auto-init if visible by default
        const detailsEl = root.closest('details');
        detailsEl?.addEventListener('toggle', () => {
            if (detailsEl.open && panel && !panel.hidden) {
                ensureMapInitialized();
            }
        });
        if (panel && !panel.hidden && (!detailsEl || detailsEl.open)) {
            ensureMapInitialized();
        }

        root.dataset.prefixReady = prefix;
    }

    function bootAll() {
        document.querySelectorAll('.js-location-map-picker').forEach(initLocationMapPicker);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootAll);
    } else {
        bootAll();
    }

    window.initLocationMapPicker = initLocationMapPicker;
})();
