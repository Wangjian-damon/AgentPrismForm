"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveInteractionConfig = resolveInteractionConfig;
function resolveInteractionConfig(input, fallbackSubmitCta) {
    const cfg = input || {};
    const rawAllowed = Array.isArray(cfg.allowedViews) && cfg.allowedViews.length > 0 ? cfg.allowedViews : ['flow', 'prose'];
    const allowedViews = [...new Set(rawAllowed)];
    const requestedDefault = cfg.defaultView || allowedViews[0] || 'flow';
    const defaultView = allowedViews.includes(requestedDefault) ? requestedDefault : allowedViews[0];
    const canAutoProse = allowedViews.includes('prose');
    const autoProseOnReady = cfg.autoProseOnReady !== undefined ? Boolean(cfg.autoProseOnReady) && canAutoProse : canAutoProse;
    const continuousTrayAdvance = cfg.continuousTrayAdvance !== false;
    const caps = cfg.capabilities || {};
    return {
        defaultView,
        allowedViews,
        autoProseOnReady,
        continuousTrayAdvance,
        capabilities: {
            voice: caps.voice !== false,
            scan: caps.scan !== false,
            textAssist: caps.textAssist !== false,
            vault: caps.vault !== false,
            relay: caps.relay !== false,
            piiToggle: caps.piiToggle !== false,
        },
        proseTemplates: cfg.proseTemplates,
        copy: {
            ...(fallbackSubmitCta ? { submitCta: fallbackSubmitCta } : {}),
            ...(cfg.copy || {}),
        },
    };
}
