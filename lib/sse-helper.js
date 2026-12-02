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
    if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
    }
}

function writeSseEvent(res, event, data) {
    if (!res || res.writableEnded || res.destroyed) return false;
    try {
        return res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch {
        return false;
    }
}

async function streamSseExecution(req, res, { run, onComplete, extraFields = {} } = {}) {
    if (!res || res.writableEnded || res.destroyed) {
        return;
    }
    initSseResponse(res);

    const abortController = new AbortController();
    const onClose = () => {
        if (!res.writableFinished) {
            abortController.abort();
        }
    };
    res.on('close', onClose);
    if (res.destroyed || res.writableEnded) {
        abortController.abort();
        return;
    }

    writeSseEvent(res, 'start', { type: 'start' });

    try {
        const aiResult = await run({
            signal: abortController.signal,
            onDelta: (delta) => {
                if (!delta || abortController.signal.aborted) return;
                writeSseEvent(res, 'delta', { type: 'delta', delta });
            }
        });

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
