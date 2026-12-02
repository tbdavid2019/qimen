(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.LLMStreamClient = api;
    }
}(typeof globalThis !== 'undefined' ? globalThis : this, () => {
    'use strict';

    function createThrottledUpdater(renderFn) {
        let scheduled = false;
        let timerId = null;
        let latestValue = '';
        const useRaf = typeof requestAnimationFrame === 'function';

        function cancelPending() {
            if (!scheduled) return;
            scheduled = false;
            if (timerId !== null) {
                if (useRaf && typeof cancelAnimationFrame === 'function') {
                    cancelAnimationFrame(timerId);
                } else {
                    clearTimeout(timerId);
                }
                timerId = null;
            }
        }

        return {
            schedule(value) {
                latestValue = value;
                if (scheduled) return;
                scheduled = true;
                const run = () => {
                    scheduled = false;
                    timerId = null;
                    renderFn(latestValue, false);
                };
                timerId = useRaf ? requestAnimationFrame(run) : setTimeout(run, 32);
            },
            flush(value) {
                cancelPending();
                latestValue = value;
                renderFn(latestValue, true);
            },
            cancel: cancelPending
        };
    }

    function createSseFrameParser(onFrame) {
        let buffer = '';
        let currentEvent = '';
        let dataLines = [];

        function dispatchFrame() {
            if (!dataLines.length && !currentEvent) return;
            const rawData = dataLines.join('\n');
            const eventName = currentEvent || 'message';
            currentEvent = '';
            dataLines = [];
            if (!rawData) return;
            try {
                const parsed = JSON.parse(rawData);
                onFrame(eventName, parsed);
            } catch (_e) {
                onFrame(eventName, { raw: rawData });
            }
        }

        function feedLine(line) {
            const clean = line.replace(/\r$/, '');
            if (clean === '') {
                dispatchFrame();
                return;
            }
            if (clean.charAt(0) === ':') {
                return;
            }
            if (clean.indexOf('event:') === 0) {
                currentEvent = clean.slice(6).trim();
            } else if (clean.indexOf('data:') === 0) {
                dataLines.push(clean.slice(5).replace(/^ /, ''));
            }
        }

        return {
            push(chunkText) {
                buffer += chunkText;
                let nlIdx = buffer.indexOf('\n');
                while (nlIdx !== -1) {
                    const line = buffer.slice(0, nlIdx);
                    buffer = buffer.slice(nlIdx + 1);
                    feedLine(line);
                    nlIdx = buffer.indexOf('\n');
                }
            },
            end() {
                if (buffer) {
                    const tailLines = buffer.split('\n');
                    buffer = '';
                    for (let i = 0; i < tailLines.length; i++) {
                        feedLine(tailLines[i]);
                    }
                }
                dispatchFrame();
            }
        };
    }

    async function postStream(url, payload, callbacks) {
        const opts = callbacks || {};
        const { onStart, onDelta, onDone, onError, signal } = opts;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'text/event-stream'
            },
            body: JSON.stringify(Object.assign({}, payload || {}, { stream: true })),
            signal
        });

        const contentType = (response.headers && response.headers.get('content-type')) || '';

        // 非串流 JSON 回應（例如 4xx/5xx 錯誤或測試環境 JSON fallback）
        if (contentType.indexOf('text/event-stream') === -1 || !response.body || typeof response.body.getReader !== 'function') {
            let jsonData = null;
            try {
                jsonData = await response.json();
            } catch (_e) {
                jsonData = null;
            }
            if (!response.ok || (jsonData && jsonData.success === false)) {
                const errMsg = (jsonData && (jsonData.error || jsonData.message)) || `請求失敗 (${response.status})`;
                const err = new Error(errMsg);
                err.status = response.status;
                err.payload = jsonData;
                err.fallback = jsonData && jsonData.fallback;
                if (typeof onError === 'function') onError(jsonData || { error: errMsg });
                throw err;
            }
            const content = (jsonData && (jsonData.analysis || jsonData.answer)) || '';
            if (typeof onStart === 'function') onStart({ type: 'start' });
            if (content && typeof onDelta === 'function') onDelta(content, content);
            if (typeof onDone === 'function') onDone(jsonData);
            return jsonData;
        }

        if (!response.ok) {
            const badErr = new Error(`請求失敗 (${response.status})`);
            badErr.status = response.status;
            throw badErr;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let accumulated = '';
        let finalPayload = null;
        let streamFailure = null;

        const parser = createSseFrameParser((eventName, data) => {
            const evtType = (data && data.type) || eventName;
            if (evtType === 'start') {
                if (typeof onStart === 'function') onStart(data);
            } else if (evtType === 'delta') {
                const delta = (data && data.delta) || '';
                if (delta) {
                    accumulated += delta;
                    if (typeof onDelta === 'function') onDelta(delta, accumulated);
                }
            } else if (evtType === 'done') {
                finalPayload = data;
                if (typeof onDone === 'function') onDone(data);
            } else if (evtType === 'error') {
                streamFailure = data || { error: '解讀失敗' };
                if (typeof onError === 'function') onError(streamFailure);
            }
        });

        while (true) {
            const readResult = await reader.read();
            if (readResult.done) {
                const rest = decoder.decode();
                if (rest) parser.push(rest);
                parser.end();
                break;
            }
            const textChunk = decoder.decode(readResult.value, { stream: true });
            if (textChunk) parser.push(textChunk);
        }

        if (streamFailure) {
            const sErr = new Error(streamFailure.error || '解讀失敗');
            sErr.payload = streamFailure;
            sErr.fallback = streamFailure.fallback;
            throw sErr;
        }

        if (!finalPayload) {
            const incompleteErr = new Error('串流連線中斷，回應未完整接收');
            incompleteErr.partialAnalysis = accumulated;
            if (typeof onError === 'function') {
                onError({ type: 'error', error: incompleteErr.message, partialAnalysis: accumulated });
            }
            throw incompleteErr;
        }

        return finalPayload;
    }

    return {
        postStream,
        createThrottledUpdater,
        createSseFrameParser
    };
}));
