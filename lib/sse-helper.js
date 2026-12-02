/**
 * Shared Server-Sent Events (SSE) helpers for streaming LLM analysis routes.
 */

function wantsStream(req) {
    if (String(req?.method || 'POST').toUpperCase() !== 'POST') {
        return false;
    }
    const bodyStream = req?.body?.stream;
    const queryStream = req?.query?.stream;
    if (bodyStream === true || bodyStream === 'true' || queryStream === 'true') {
        return true;
    }
    const accept = String(req?.headers?.accept || '').toLowerCase();
    return accept.includes('text/event-stream');
}

function initSseResponse(res) {
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (res.socket && typeof res.socket.setNoDelay === 'function') {
        try {
            res.socket.setNoDelay(true);
        } catch {}
    }
    if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
    }
    if (typeof res.flush === 'function') {
        try {
            res.flush();
        } catch {}
    }
}

function writeSseRaw(res, chunk) {
    if (!res || res.writableEnded || res.destroyed) return false;
    try {
        const ok = res.write(chunk);
        if (typeof res.flush === 'function') {
            res.flush();
        }
        return ok;
    } catch {
        return false;
    }
}

function writeSseEvent(res, event, data) {
    return writeSseRaw(res, `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

async function streamSseExecution(req, res, { run, onComplete, extraFields = {} } = {}) {
    if (!res || res.writableEnded || res.destroyed) {
        return;
    }
    initSseResponse(res);

    const abortController = new AbortController();
    let keepaliveTimer = null;
    const stopKeepalive = () => {
        if (keepaliveTimer) {
            clearInterval(keepaliveTimer);
            keepaliveTimer = null;
        }
    };
    const onClose = () => {
        stopKeepalive();
        if (!res.writableFinished) {
            abortController.abort();
        }
    };
    res.on('close', onClose);
    if (res.destroyed || res.writableEnded) {
        stopKeepalive();
        abortController.abort();
        return;
    }

    writeSseEvent(res, 'start', { type: 'start' });
    keepaliveTimer = setInterval(() => {
        if (abortController.signal.aborted || res.writableEnded || res.destroyed) {
            stopKeepalive();
            return;
        }
        writeSseRaw(res, ': keepalive\n\n');
    }, 2000);
    if (typeof keepaliveTimer.unref === 'function') {
        keepaliveTimer.unref();
    }

    try {
        const aiResult = await run({
            signal: abortController.signal,
            onDelta: (delta) => {
                if (!delta || abortController.signal.aborted) return;
                stopKeepalive();
                writeSseEvent(res, 'delta', { type: 'delta', delta });
            }
        });

        stopKeepalive();

        if (abortController.signal.aborted || res.writableEnded) {
            return;
        }

        if (!aiResult || !aiResult.success) {
            writeSseEvent(res, 'error', {
                type: 'error',
                success: false,
                error: aiResult?.error || '解讀失敗',
                fallback: aiResult?.fallback || '',
                ...extraFields
            });
            res.end();
            return;
        }

        const extraDone = typeof onComplete === 'function' ? await onComplete(aiResult) : {};
        writeSseEvent(res, 'done', {
            type: 'done',
            success: true,
            analysis: aiResult.analysis,
            provider: aiResult.provider || null,
            model: aiResult.model || null,
            finishReason: aiResult.finishReason || null,
            truncated: Boolean(aiResult.truncated),
            timestamp: aiResult.timestamp || new Date().toISOString(),
            ...extraFields,
            ...(extraDone || {})
        });
        res.end();
    } catch (error) {
        if (!abortController.signal.aborted && !res.writableEnded) {
            writeSseEvent(res, 'error', {
                type: 'error',
                success: false,
                error: error?.message || '流式解讀發生異常',
                ...extraFields
            });
            res.end();
        }
    } finally {
        stopKeepalive();
        if (typeof res.off === 'function') {
            res.off('close', onClose);
        } else if (typeof res.removeListener === 'function') {
            res.removeListener('close', onClose);
        }
    }
}

module.exports = {
    wantsStream,
    initSseResponse,
    writeSseEvent,
    streamSseExecution
};
