"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createHttpCognitiveTransport = createHttpCognitiveTransport;
/**
 * 标准 HTTP 传输适配器：直连 CIP 2.0 后端 API（支持浏览器、WebView 与同源/跨域部署）。
 */
function createHttpCognitiveTransport(options = {}) {
    const base = String(options.baseUrl || '').replace(/\/+$/, '');
    const doFetch = options.fetchImpl || ((...args) => fetch(...args));
    async function post(path, body) {
        const res = await doFetch(`${base}${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body || {}),
        });
        const data = await res.json();
        if (!res.ok || data?.ok === false) {
            throw new Error(data?.error || data?.reason || '操作失败，请重试');
        }
        return data;
    }
    return {
        start: (sceneId) => post('/api/start', { sceneId }),
        startSchema: (args) => post('/api/start-schema', args),
        refresh: (sessionId) => post('/api/state', { sessionId }),
        ingest: (args) => post('/api/ingest', args),
        ingestStream: async (args, onFrame) => {
            const res = await doFetch(`${base}/api/ingest-stream`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(args || {}),
            });
            if (!res.ok) {
                let msg = '整理失败，请重试';
                try {
                    const errData = await res.json();
                    msg = errData?.error || msg;
                }
                catch { }
                throw new Error(msg);
            }
            if (!res.body || typeof res.body.getReader !== 'function') {
                const fallback = await post('/api/ingest', args);
                onFrame({ stage: 'wave1', state: fallback });
                return fallback;
            }
            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buf = '';
            let latestState = null;
            while (true) {
                const { value, done } = await reader.read();
                if (done)
                    break;
                buf += decoder.decode(value, { stream: true });
                let nl = buf.indexOf('\n');
                while (nl >= 0) {
                    const line = buf.slice(0, nl).trim();
                    buf = buf.slice(nl + 1);
                    if (line) {
                        try {
                            const frame = JSON.parse(line);
                            if (frame.stage === 'error')
                                throw new Error(frame.error || '整理失败');
                            if (frame.state)
                                latestState = frame.state;
                            onFrame(frame);
                        }
                        catch (err) {
                            if (err instanceof Error && err.message !== 'Unexpected end of JSON input')
                                throw err;
                        }
                    }
                    nl = buf.indexOf('\n');
                }
            }
            if (buf.trim()) {
                const frame = JSON.parse(buf.trim());
                if (frame.stage === 'error')
                    throw new Error(frame.error || '整理失败');
                if (frame.state)
                    latestState = frame.state;
                onFrame(frame);
            }
            return latestState;
        },
        enrich: (sessionId) => post('/api/enrich', { sessionId }),
        recall: (sessionId) => post('/api/recall', { sessionId }),
        confirmHypotheses: (sessionId, keys) => post('/api/confirm-hypotheses', { sessionId, keys }),
        rejectHypotheses: (sessionId, keys) => post('/api/reject-hypotheses', { sessionId, keys }),
        resolveConflict: (sessionId, key, value) => post('/api/resolve-conflict', { sessionId, key, value }),
        edit: (sessionId, key, value) => post('/api/edit', { sessionId, key, value }),
        toggleMode: (sessionId, forceAllFieldsView) => post('/api/toggle-mode', { sessionId, forceAllFieldsView }),
        finalize: (sessionId, confirmPendingHypotheses) => post('/api/finalize', { sessionId, confirmPendingHypotheses }),
        clearProfile: (sessionId) => post('/api/clear-profile', { sessionId }),
        transcribe: (audioBase64, options) => post('/api/transcribe', {
            audioBase64,
            partial: Boolean(options?.partial),
            ...(options?.sessionId ? { sessionId: options.sessionId } : {}),
            ...(options?.mimeType ? { mimeType: options.mimeType } : {}),
            ...(options?.language ? { language: options.language } : {}),
        }),
        createHandoff: (args) => post('/api/handoff/create', args),
        getHandoff: (grantId) => post('/api/handoff/get', { grantId }),
        submitHandoff: (args) => post('/api/handoff/submit', args),
    };
}
