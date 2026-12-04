"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CIP_UI_STYLES = void 0;
exports.ensureCipStyles = ensureCipStyles;
/**
 * CIP 2.0 桌面 + 移动 H5 双态视觉令牌与样式（零外部 CSS 框架依赖，幂等注入）。
 */
exports.CIP_UI_STYLES = `
:root {
  --bg: #f7f6f2;
  --surface: #ffffff;
  --surface-soft: #faf9f6;
  --paper: #fcfaf4;
  --ink: #181613;
  --ink-2: #3f3b36;
  --muted: #78716c;
  --muted-2: #a8a29e;
  --line: #e6e1d6;
  --line-strong: #d4cdc0;
  --primary: #181613;
  --primary-ink: #faf6ee;
  --accent: #2347a6;
  --accent-soft: #f0f4ff;
  --green-bg: #eefaf4;
  --green-line: #b7e4cc;
  --green-border: #b7e4cc;
  --green-ink: #0d6e52;
  --indigo-bg: #f0f4ff;
  --indigo-line: #c4d3fb;
  --indigo-ink: #2347a6;
  --amber-bg: #fffbeb;
  --amber-line: #fcd34d;
  --amber-ink: #b45309;
  --red-ink: #dc2626;
  --seal: #b91c1c;
  --radius-lg: 18px;
  --radius-md: 12px;
  --radius-sm: 8px;
  --font-sans: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --font-serif: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif;
  --card-pad: 18px;
  --field-gap: 15px;
  --input-h: 44px;
  --shadow-card: 0 1px 2px rgba(24,24,27,0.04), 0 8px 24px rgba(24,24,27,0.03);
}
.apf-cip-host, .apf-cip-host * { box-sizing: border-box; }
.apf-cip-host {
  min-height: 100vh; background: var(--bg); color: var(--ink);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}
.apf-cip-host button, .apf-cip-host input, .apf-cip-host textarea, .apf-cip-host select { font-family: inherit; }

/* Top Minimal Header */
.topbar {
  position: sticky; top: 0; z-index: 30;
  background: rgba(247, 246, 242, 0.88);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--line);
}
.topbar-inner {
  max-width: 780px; margin: 0 auto; padding: 12px 20px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
}
.brand { display: flex; align-items: center; gap: 10px; }
.brand-dot {
  width: 26px; height: 26px; border-radius: 8px; background: var(--ink); color: #fff;
  display: grid; place-items: center; font-size: 13px; font-weight: 700; letter-spacing: -0.03em;
}
.scene-select {
  -webkit-appearance: none; appearance: none; background: var(--surface); border: 1px solid var(--line-strong);
  border-radius: 10px; padding: 7px 30px 7px 12px; font-size: 13px; font-weight: 500; color: var(--ink);
  cursor: pointer; max-width: 340px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2371717a' stroke-width='2.2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 10px center;
}
.top-actions { display: flex; align-items: center; gap: 8px; }
.ghost-btn {
  border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink-2);
  border-radius: 999px; padding: 6px 14px; font-size: 12.5px; font-weight: 500; cursor: pointer;
  white-space: nowrap; flex-shrink: 0; transition: all 0.15s ease;
}
.ghost-btn:hover { border-color: var(--ink); color: var(--ink); }
.ghost-btn.subtle { border-color: transparent; background: transparent; color: var(--muted); }
.ghost-btn.subtle:hover { color: var(--ink); background: rgba(24,24,27,0.05); }

/* Main Container */
.stage { max-width: 780px; margin: 0 auto; padding: 28px 20px 104px; }
.card {
  background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius-lg); box-shadow: var(--shadow-card);
}

/* Progress Bar */
.progress-header { margin-bottom: 18px; }
.progress-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 8px; flex-wrap: wrap; }
.page-title { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; margin: 0; }
.page-sub { font-size: 13.5px; color: var(--muted); margin: 6px 0 0; line-height: 1.55; }
.progress-meta { font-size: 13px; color: var(--ink-2); font-weight: 500; }
.progress-track { height: 5px; background: #e8e6df; border-radius: 999px; overflow: hidden; }
.progress-fill { height: 100%; background: var(--ink); border-radius: 999px; transition: width 0.35s ease; }

/* Mode 2: Evidence Canvas */
.hero-head { margin-bottom: 18px; }
.topic-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 12px; }
.topic-prefix { font-size: 12.5px; color: var(--muted); font-weight: 500; }
.topic-pill {
  font-size: 12px; color: var(--ink-2); background: var(--surface); border: 1px solid var(--line);
  padding: 4px 10px; border-radius: 999px;
}

.recall-banner {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  background: var(--green-bg); border: 1px solid var(--green-line); border-radius: var(--radius-md);
  padding: 12px 16px; margin-bottom: 16px; color: var(--green-ink); font-size: 13.5px;
}
.recall-btn {
  background: var(--green-ink); color: #fff; border: none; border-radius: 999px;
  padding: 7px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap;
}
.recall-btn:hover { opacity: 0.92; }

.drop-canvas {
  border: 1.5px dashed var(--line-strong); border-radius: var(--radius-lg);
  background: var(--surface); padding: 24px; transition: all 0.2s ease;
}
.drop-canvas.dragover { border-color: var(--indigo-ink); background: var(--indigo-bg); }
.drop-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
.drop-hint { font-size: 14px; font-weight: 600; color: var(--ink); }
.drop-sub { font-size: 12.5px; color: var(--muted); margin-top: 3px; }
.media-btns { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.media-btn {
  display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; flex-shrink: 0;
  background: var(--surface-soft); border: 1px solid var(--line-strong); color: var(--ink);
  border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.15s ease;
}
.media-btn:hover { border-color: var(--ink); background: #fff; }
.media-btn.recording { background: #fef2f2; border-color: #ef4444; color: #b91c1c; animation: apfPulse 1.2s infinite; }
@keyframes apfPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.65; } }

.canvas-textarea {
  width: 100%; min-height: 108px; resize: vertical;
  border: 1px solid var(--line); border-radius: var(--radius-md);
  padding: 14px 16px; font-size: 14.5px; line-height: 1.65; color: var(--ink);
  background: var(--surface-soft); outline: none; transition: border-color 0.15s;
}
.canvas-textarea:focus { border-color: var(--ink); background: #fff; }
.canvas-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; flex-wrap: wrap; }
.shortcut-tip { font-size: 12px; color: var(--muted); }

.primary-btn {
  background: var(--ink); color: #fff; border: none; border-radius: 999px;
  padding: 10px 22px; font-size: 14px; font-weight: 600; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  white-space: nowrap; transition: opacity 0.15s;
}
.primary-btn:hover { opacity: 0.9; }
.primary-btn:disabled { opacity: 0.42; cursor: not-allowed; }
.primary-btn.full { width: 100%; padding: 13px 24px; border-radius: var(--radius-md); font-size: 15px; }

.sample-row { margin-top: 14px; display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-start; }
.sample-pill {
  background: transparent; border: 1px dashed var(--line-strong); color: var(--ink-2);
  border-radius: 999px; padding: 8px 14px; font-size: 12.5px; cursor: pointer; transition: all 0.15s;
}
.sample-pill:hover { border-color: var(--ink); color: var(--ink); background: var(--surface); }

/* Mode 3: Review & Exceptions */
.stack { display: flex; flex-direction: column; gap: 14px; }
.verified-bar { background: var(--green-bg); border: 1px solid var(--green-line); border-radius: var(--radius-md); overflow: hidden; }
.verified-bar-head {
  width: 100%; border: none; background: transparent; padding: 12px 16px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  cursor: pointer; text-align: left; color: var(--green-ink); font-size: 13.5px; font-weight: 600;
}
.verified-preview { font-weight: 400; color: #065f46; opacity: 0.85; font-size: 13px; margin-left: 6px; }
.verified-grid {
  border-top: 1px solid var(--green-line); background: #fff;
  padding: 12px 16px; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px;
}
.fact-chip {
  border: 1px solid #e6f4ea; background: #fbfefc; border-radius: 10px; padding: 8px 11px;
  display: flex; flex-direction: column; gap: 3px; cursor: pointer; transition: border-color 0.15s;
}
.fact-chip:hover { border-color: var(--green-ink); }
.fact-chip-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.fact-label { font-size: 11.5px; color: var(--muted); }
.source-tag { font-size: 10.5px; color: var(--green-ink); background: var(--green-bg); padding: 1px 6px; border-radius: 999px; white-space: nowrap; }
.fact-val { font-size: 13.5px; font-weight: 600; color: var(--ink); word-break: break-word; }
.fact-quote { font-size: 11px; color: #059669; opacity: 0.85; margin-top: 2px; line-height: 1.35; }

/* Conflict Card */
.conflict-card {
  background: var(--amber-bg); border: 1.5px solid var(--amber-line); border-radius: var(--radius-lg); padding: 16px 18px;
  animation: apfFadeSlide 0.22s ease;
}
.conflict-head { display: flex; align-items: center; gap: 8px; color: var(--amber-ink); font-weight: 700; font-size: 14px; margin-bottom: 10px; }
.conflict-item { background: #fff; border: 1px solid #fde68a; border-radius: var(--radius-md); padding: 12px 14px; margin-top: 8px; }
.conflict-reason { font-size: 13px; color: var(--ink-2); margin-bottom: 10px; }
.conflict-choices { display: flex; flex-wrap: wrap; gap: 8px; }
.choice-btn {
  flex: 1 1 200px; text-align: left; background: #fffdf5; border: 1.5px solid #f59e0b;
  border-radius: 10px; padding: 10px 14px; cursor: pointer; transition: all 0.15s;
}
.choice-btn:hover { background: #fef3c7; transform: translateY(-1px); }
.choice-val { font-size: 14px; font-weight: 700; color: var(--ink); }
.choice-src { font-size: 11.5px; color: var(--amber-ink); margin-top: 2px; }

/* Hypotheses Card */
.hypo-card { background: var(--indigo-bg); border: 1px solid var(--indigo-line); border-radius: var(--radius-lg); padding: 16px 18px; }
.hypo-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.hypo-title { font-size: 14px; font-weight: 700; color: var(--indigo-ink); display: flex; align-items: center; gap: 6px; }
.hypo-sub { font-size: 12px; color: #6366f1; margin-top: 2px; }
.confirm-all-btn {
  background: var(--indigo-ink); color: #fff; border: none; border-radius: 999px;
  padding: 6px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap;
}
.confirm-all-btn:hover { opacity: 0.92; }
.hypo-list { display: flex; flex-direction: column; gap: 6px; }
.hypo-row {
  background: #fff; border: 1px solid #e0e7ff; border-radius: 10px; padding: 10px 12px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  animation: apfFadeSlide 0.22s ease;
}
.hypo-main { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; flex: 1; min-width: 200px; }
.hypo-label { font-size: 12.5px; color: var(--muted); min-width: 84px; }
.hypo-val { font-size: 14px; font-weight: 700; color: var(--ink); }
.hypo-reason { font-size: 12px; color: #6366f1; }
.hypo-actions { display: flex; align-items: center; gap: 6px; }
.mini-btn {
  border: 1px solid var(--line-strong); background: #fff; color: var(--ink-2);
  border-radius: 7px; padding: 4px 9px; font-size: 12px; cursor: pointer;
}
.mini-btn:hover { border-color: var(--ink); color: var(--ink); }
.mini-btn.danger:hover { border-color: var(--red-ink); color: var(--red-ink); }

.shimmer-row {
  margin-top: 8px; padding: 9px 12px; border-radius: 10px; background: rgba(255,255,255,0.65);
  border: 1px dashed #a5b4fc; font-size: 12.5px; color: var(--indigo-ink); display: flex; align-items: center; gap: 8px;
}
.spinner {
  width: 13px; height: 13px; border: 2px solid #c7d2fe; border-top-color: var(--indigo-ink);
  border-radius: 50%; animation: apfSpin 0.7s linear infinite; flex-shrink: 0;
}
@keyframes apfSpin { to { transform: rotate(360deg); } }
@keyframes apfFadeSlide { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

.weak-divider { border-top: 1px dashed #c7d2fe; margin-top: 12px; padding-top: 10px; }
.weak-label { font-size: 12px; color: var(--muted); margin-bottom: 7px; }
.weak-list { display: flex; flex-wrap: wrap; gap: 8px; }
.weak-pill {
  border: 1.5px dashed #cbd5e1; background: #f8fafc; color: var(--ink-2);
  border-radius: 999px; padding: 6px 13px; font-size: 12.5px; cursor: pointer; transition: all 0.15s;
}
.weak-pill:hover { border-color: var(--indigo-ink); color: var(--indigo-ink); background: #fff; }

/* Handoff Active Banner & Colleague Surface */
.handoff-banner {
  background: #f8fafc; border: 1px solid #cbd5e1; border-radius: var(--radius-md);
  padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;
}
.handoff-banner.done { background: var(--green-bg); border-color: var(--green-line); color: var(--green-ink); }
.handoff-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 13px; font-weight: 600; }
.handoff-url {
  font-size: 12px; color: var(--ink-2); background: #fff; border: 1px solid var(--line);
  border-radius: 8px; padding: 6px 10px; word-break: break-all;
}
.handoff-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.privacy-shield {
  background: var(--green-bg); border: 1px solid var(--green-line); color: var(--green-ink);
  border-radius: var(--radius-md); padding: 10px 14px; font-size: 12.5px; line-height: 1.5; margin-bottom: 14px;
}

/* Remaining Exceptions */
.exception-card { padding: 18px 20px; }
.sec-head-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.section-title { font-size: 14.5px; font-weight: 700; color: var(--ink); margin: 0; }
.field-stack { display: flex; flex-direction: column; gap: 16px; }
.field-block { display: flex; flex-direction: column; gap: 7px; }
.field-label-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.field-label { font-size: 13.5px; font-weight: 600; color: var(--ink); }
.req-star { color: var(--red-ink); margin-left: 3px; }
.field-err { font-size: 12px; color: var(--red-ink); }
.text-input-row { display: flex; gap: 8px; align-items: center; }
.text-input {
  width: 100%; border: 1px solid var(--line-strong); border-radius: 10px;
  padding: 10px 13px; font-size: 14px; color: var(--ink); background: #fff; outline: none; transition: border-color 0.15s;
}
.text-input:focus { border-color: var(--ink); }
.text-input.error { border-color: var(--red-ink); }
.pill-group { display: flex; flex-wrap: wrap; gap: 8px; }
.opt-pill {
  border: 1px solid var(--line-strong); background: #fff; color: var(--ink-2);
  border-radius: 999px; padding: 8px 15px; font-size: 13.5px; font-weight: 500; cursor: pointer; transition: all 0.14s;
}
.opt-pill:hover { border-color: var(--ink); color: var(--ink); }
.opt-pill.active { background: var(--ink); border-color: var(--ink); color: #fff; }
.stepper { display: inline-flex; align-items: center; gap: 12px; border: 1px solid var(--line-strong); border-radius: 10px; padding: 4px 8px; width: fit-content; }
.step-btn { width: 30px; height: 30px; border: none; background: var(--surface-soft); border-radius: 8px; font-size: 16px; cursor: pointer; }
.step-val { min-width: 44px; text-align: center; font-weight: 600; font-size: 14px; }

/* Mode 4: Sovereign Signoff */
.dossier-card { overflow: hidden; }
.dossier-head { padding: 18px 22px 14px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.dossier-title { font-size: 16px; font-weight: 700; margin: 0; }
.dossier-grid { padding: 18px 22px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 22px; }
@media (max-width: 580px) { .dossier-grid { grid-template-columns: 1fr; } }
.dossier-cell { display: flex; flex-direction: column; gap: 3px; padding: 8px 10px; border-radius: 10px; border: 1px solid transparent; cursor: pointer; transition: all 0.15s; }
.dossier-cell:hover { background: var(--surface-soft); border-color: var(--line); }
.dossier-k { font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 6px; }
.dossier-v { font-size: 14.5px; font-weight: 600; color: var(--ink); word-break: break-word; }
.micro-src { font-size: 10.5px; color: var(--muted); background: #f1f0ec; padding: 1px 6px; border-radius: 999px; white-space: nowrap; }
.tear-line { border-top: 1.5px dashed var(--line-strong); margin: 0 18px; }
.sign-zone { padding: 18px 22px 22px; display: flex; flex-direction: column; gap: 16px; }
.agree-row {
  display: flex; align-items: flex-start; gap: 10px; cursor: pointer;
  padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-soft);
  font-size: 13.5px; line-height: 1.5; color: var(--ink);
}
.agree-row input { width: 17px; height: 17px; margin-top: 2px; accent-color: var(--ink); flex-shrink: 0; }
.sig-box { border: 1px solid var(--line-strong); border-radius: 12px; background: #fff; overflow: hidden; }
.sig-head { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: var(--surface-soft); border-bottom: 1px solid var(--line); font-size: 12.5px; color: var(--muted); }
.sig-canvas { width: 100%; height: 138px; display: block; touch-action: none; cursor: crosshair; }

/* Mode 1: Micro Direct */
.accel-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md); padding: 10px 14px; margin-bottom: 14px; }
.accel-left { font-size: 13px; color: var(--muted); }
.accel-btns { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.group-card { padding: 18px 20px; margin-bottom: 14px; }
.group-title { font-size: 13px; font-weight: 700; color: var(--muted); letter-spacing: 0.02em; margin: 0 0 14px; }

/* Ambient Bottom Bar */
.ambient-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 25; background: rgba(247, 246, 242, 0.94); backdrop-filter: blur(12px); border-top: 1px solid var(--line); }
.ambient-inner { max-width: 780px; margin: 0 auto; padding: 10px 20px; display: flex; align-items: center; gap: 8px; }
.ambient-input { flex: 1; border: 1px solid var(--line-strong); background: #fff; border-radius: 999px; padding: 8px 14px; font-size: 13.5px; color: var(--ink); outline: none; }
.ambient-input:focus { border-color: var(--ink); }
.inline-edit-box { margin-top: 8px; padding: 10px; background: var(--surface-soft); border: 1px solid var(--line-strong); border-radius: 10px; width: 100%; }

/* Finalized Receipt */
.receipt-hero { text-align: center; padding: 28px 22px 20px; border-bottom: 1px solid var(--line); }
.receipt-check { width: 48px; height: 48px; border-radius: 50%; background: var(--green-bg); color: var(--green-ink); border: 1px solid var(--green-line); display: inline-grid; place-items: center; font-size: 22px; margin-bottom: 10px; }
.ledger-table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-top: 10px; }
.ledger-table th, .ledger-table td { text-align: left; padding: 7px 10px; border-bottom: 1px solid var(--line); }
.ledger-table th { color: var(--muted); font-weight: 600; }

.toast { position: fixed; top: 64px; left: 50%; transform: translateX(-50%); z-index: 80; background: #181613; color: #faf6ee; padding: 8px 16px; border-radius: 999px; font-size: 12.5px; font-weight: 500; box-shadow: 0 10px 28px rgba(0,0,0,0.22); display: none; max-width: min(340px, calc(100vw - 24px)); text-align: center; pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.toast.show { display: block; animation: apfFadeSlide 0.2s cubic-bezier(0.22, 1, 0.36, 1); }
.apf-cip-host.native-mobile .toast,
.apf-cip-host.mobile-preview .toast { top: 8px; bottom: auto; padding: 7px 14px; font-size: 12px; }
.apf-ico { display: inline-block; vertical-align: -0.15em; flex-shrink: 0; }
.busy-overlay { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: var(--indigo-ink); background: var(--indigo-bg); border: 1px solid var(--indigo-line); padding: 8px 14px; border-radius: 999px; margin-top: 10px; }
.hidden { display: none !important; }

/* Desktop Modal for Delegate Handoff */
.modal-mask {
  position: fixed; inset: 0; z-index: 70; background: rgba(24,24,27,0.42); backdrop-filter: blur(2px);
  display: flex; align-items: center; justify-content: center; padding: 18px;
}
.modal-box {
  width: 100%; max-width: 460px; background: #fff; border-radius: 20px; overflow: hidden;
  box-shadow: 0 24px 64px rgba(0,0,0,0.2); animation: apfFadeSlide 0.18s ease;
}

/* Desktop / Mobile Viewport Segmented Switch */
.view-seg { display: inline-flex; align-items: center; background: #eceae3; padding: 3px; border-radius: 999px; gap: 2px; flex-shrink: 0; }
.view-seg-btn { border: none; background: transparent; color: var(--muted); border-radius: 999px; padding: 5px 11px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; transition: all 0.15s; }
.view-seg-btn.active { background: var(--surface); color: var(--ink); box-shadow: 0 1px 3px rgba(0,0,0,0.08); }

/* Mobile Preview Shell & Native Mobile H5 */
.apf-cip-host.mobile-preview { background: #ebe9e2; height: 100vh; overflow: hidden; }
.apf-cip-host.native-mobile { background: var(--bg); height: 100dvh; overflow: hidden; }
.apf-cip-host.native-mobile .topbar { display: none; }
.apf-cip-host.mobile-preview .stage, .apf-cip-host.native-mobile .stage { max-width: none; padding: 0; margin: 0; }

.m-preview-wrap { display: flex; align-items: center; justify-content: center; height: calc(100vh - 59px); padding: 14px 16px; }
.apf-cip-host.native-mobile .m-preview-wrap { height: 100dvh; padding: 0; display: block; }
.m-phone-frame {
  width: 390px; height: min(812px, calc(100vh - 86px));
  background: var(--bg); border-radius: 40px; border: 7px solid #202024;
  box-shadow: 0 26px 68px rgba(24,24,27,0.18), 0 0 0 1px rgba(255,255,255,0.4) inset;
  position: relative; overflow: hidden; display: flex; flex-direction: column;
}
.apf-cip-host.native-mobile .m-phone-frame { width: 100vw; height: 100dvh; border-radius: 0; border: none; box-shadow: none; }

.m-status { height: 30px; padding: 0 22px; display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; font-weight: 700; color: var(--ink); background: var(--bg); flex-shrink: 0; user-select: none; }
.m-notch { width: 76px; height: 18px; background: #18181b; border-radius: 999px; }
.apf-cip-host.native-mobile .m-status { display: none; }

.m-nav { height: 48px; padding: 0 14px; display: flex; align-items: center; justify-content: space-between; gap: 8px; background: rgba(247,246,242,0.95); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line); flex-shrink: 0; }
.m-scene-btn { display: inline-flex; align-items: center; gap: 6px; border: none; background: transparent; color: var(--ink); font-size: 15px; font-weight: 700; padding: 6px 4px; cursor: pointer; min-width: 0; max-width: 250px; }
.m-scene-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m-nav-link { border: 1px solid var(--line-strong); background: #fff; color: var(--ink-2); border-radius: 999px; padding: 5px 11px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; flex-shrink: 0; }

.m-scroll { flex: 1; overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; padding: 14px 14px 26px; display: flex; flex-direction: column; gap: 12px; }
.m-scroll > * { flex-shrink: 0; }
.m-h1 { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; margin: 0; color: var(--ink); }
.m-sub { font-size: 13px; color: var(--muted); margin: 4px 0 0; line-height: 1.5; }
.m-topic-scroll { display: flex; gap: 6px; overflow-x: auto; padding: 2px 0; scrollbar-width: none; -webkit-overflow-scrolling: touch; flex-shrink: 0; align-items: center; }
.m-topic-scroll::-webkit-scrollbar { display: none; }
.m-topic-chip { font-size: 12px; color: var(--ink-2); background: #fff; border: 1px solid var(--line); padding: 5px 10px; border-radius: 999px; white-space: nowrap; flex-shrink: 0; }

.m-camera-hero { width: 100%; border: 1.5px dashed var(--line-strong); border-radius: 18px; background: #fff; padding: 24px 18px; text-align: center; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.m-camera-icon { width: 52px; height: 52px; border-radius: 16px; background: var(--surface-soft); border: 1px solid var(--line); display: grid; place-items: center; font-size: 24px; }
.m-camera-title { font-size: 15.5px; font-weight: 700; color: var(--ink); }
.m-camera-sub { font-size: 12.5px; color: var(--muted); line-height: 1.45; }
.m-quick-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.m-quick-card { min-height: 46px; border: 1px solid var(--line-strong); background: #fff; color: var(--ink); border-radius: 12px; padding: 10px 12px; font-size: 13px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.m-quick-card.dashed { border-style: dashed; background: transparent; color: var(--ink-2); }

.m-verified-pill { width: 100%; min-height: 44px; border: 1px solid var(--green-line); background: var(--green-bg); color: var(--green-ink); border-radius: 12px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; text-align: left; font-size: 13px; font-weight: 600; }
.m-verified-trunc { font-weight: 400; opacity: 0.85; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0; font-size: 12.5px; }

.m-hypo-card { background: var(--indigo-bg); border: 1px solid var(--indigo-line); border-radius: 16px; padding: 14px; }
.m-hypo-row { background: #fff; border: 1px solid #e0e7ff; border-radius: 12px; padding: 11px 12px; display: flex; flex-direction: column; gap: 5px; animation: apfFadeSlide 0.22s ease; }
.m-hypo-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.m-hypo-kv { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex: 1; flex-wrap: wrap; }
.m-hypo-k { font-size: 12px; color: var(--muted); white-space: nowrap; }
.m-hypo-v { font-size: 14.5px; font-weight: 700; color: var(--ink); word-break: break-word; }
.m-hypo-reason { font-size: 12px; color: #6366f1; line-height: 1.4; }
.m-touch-mini { min-width: 34px; min-height: 32px; border: 1px solid var(--line-strong); background: #fff; color: var(--ink-2); border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; display: inline-grid; place-items: center; padding: 0 9px; flex-shrink: 0; }

.m-phone-frame .opt-pill { min-height: 44px; padding: 10px 15px; font-size: 14px; display: inline-flex; align-items: center; }
.m-phone-frame .text-input { min-height: 44px; font-size: 15px; padding: 10px 12px; }
.m-phone-frame .text-input-row .ghost-btn { min-height: 44px; padding: 0 16px; font-size: 13.5px; }
.m-phone-frame .weak-pill { min-height: 44px; padding: 10px 14px; font-size: 13px; text-align: left; }
.m-phone-frame .choice-btn { min-height: 54px; flex: 1 1 100%; }
.m-phone-frame .sig-canvas { height: 164px; }

.m-dossier-list { display: flex; flex-direction: column; }
.m-list-row { min-height: 48px; padding: 11px 16px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 12px; background: #fff; border-left: none; border-right: none; border-top: none; width: 100%; cursor: pointer; text-align: left; }
.m-list-row:last-child { border-bottom: none; }
.m-list-k { font-size: 13px; color: var(--muted); white-space: nowrap; flex-shrink: 0; }
.m-list-r { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; min-width: 0; flex: 1; text-align: right; }
.m-list-r-top { display: flex; align-items: center; gap: 6px; justify-content: flex-end; flex-wrap: wrap; }
.m-list-v { font-size: 14px; font-weight: 600; color: var(--ink); word-break: break-word; }

.m-dock { flex-shrink: 0; background: rgba(255,255,255,0.96); backdrop-filter: blur(14px); border-top: 1px solid var(--line); padding: 10px 14px calc(12px + env(safe-area-inset-bottom)); display: flex; align-items: center; gap: 8px; }
.m-fab { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--line-strong); background: var(--surface-soft); color: var(--ink); font-size: 17px; cursor: pointer; display: grid; place-items: center; flex-shrink: 0; }
.m-fab.recording { background: #fef2f2; border-color: #ef4444; color: #b91c1c; animation: apfPulse 1.2s infinite; }
.m-hold-voice { flex: 1; height: 46px; border-radius: 999px; border: none; background: var(--ink); color: #fff; font-size: 15px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; user-select: none; -webkit-user-select: none; }
.m-hold-voice.recording { background: #dc2626; animation: apfPulse 1.2s infinite; }
.m-dock-cta { flex: 1; min-height: 46px; border-radius: 999px; border: none; background: var(--ink); color: #fff; font-size: 14.5px; font-weight: 600; cursor: pointer; padding: 0 16px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; }
.m-dock-cta.muted { background: #eceae3; color: var(--muted); cursor: default; }
.m-dock-cta.amber { background: #fef3c7; color: var(--amber-ink); border: 1px solid #fcd34d; cursor: default; }

.m-sheet-layer { position: absolute; inset: 0; z-index: 50; display: flex; flex-direction: column; justify-content: flex-end; background: rgba(24,24,27,0.38); backdrop-filter: blur(2px); }
.m-sheet { background: #fff; border-radius: 22px 22px 0 0; max-height: 78%; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 -10px 36px rgba(0,0,0,0.18); padding-bottom: env(safe-area-inset-bottom); }
.m-sheet-handle { width: 38px; height: 4px; background: #d4d1c7; border-radius: 999px; margin: 10px auto 4px; flex-shrink: 0; }
.m-sheet-head { padding: 8px 18px 12px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-shrink: 0; }
.m-sheet-title { font-size: 15.5px; font-weight: 700; color: var(--ink); margin: 0; }
.m-sheet-body { padding: 14px 18px 20px; overflow-y: auto; -webkit-overflow-scrolling: touch; display: flex; flex-direction: column; gap: 12px; }
.m-sheet-body > * { flex-shrink: 0; }
.m-scene-opt { width: 100%; min-height: 50px; border: 1px solid var(--line); border-radius: 12px; background: #fff; padding: 11px 14px; text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.m-scene-opt.active { border-color: var(--ink); background: var(--surface-soft); }
.m-scene-opt-title { font-size: 13.5px; font-weight: 600; color: var(--ink); }
.m-scene-opt-badge { font-size: 11.5px; color: var(--muted); margin-top: 2px; }

.m-voice-hud { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -50%); z-index: 60; width: 276px; max-width: calc(100% - 36px); padding: 18px 16px; border-radius: 20px; text-align: center; background: rgba(24,24,27,0.92); color: #fff; backdrop-filter: blur(14px); box-shadow: 0 20px 48px rgba(0,0,0,0.32); pointer-events: none; }
.m-voice-hud.cancel { background: rgba(185,28,28,0.94); }
.m-voice-hud-top { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 10px; font-size: 12px; color: rgba(255,255,255,0.78); font-variant-numeric: tabular-nums; }
.m-voice-hud-live { margin-top: 10px; padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,0.09); font-size: 13px; line-height: 1.5; color: #fff; text-align: left; max-height: 76px; overflow: hidden; word-break: break-word; }
.m-voice-hud-live.empty { color: rgba(255,255,255,0.58); text-align: center; font-size: 12px; }
.m-eq { display: flex; align-items: center; justify-content: center; gap: 4px; height: 28px; margin-bottom: 8px; }
.m-eq i { width: 3.5px; height: 6px; border-radius: 999px; background: linear-gradient(180deg, #93c5fd 0%, #ffffff 100%); transition: height 70ms linear; }
.m-voice-hud-title { font-size: 14px; font-weight: 700; }
.m-voice-hud-sub { font-size: 11.5px; opacity: 0.78; margin-top: 5px; }

/* Antigravity-style Live Streaming Voice Capsule (Desktop & Inline) */
.voice-capsule { margin-top: 12px; border-radius: 16px; background: #18181b; color: #fafafa; padding: 14px 16px; box-shadow: 0 16px 40px rgba(24,24,27,0.22); border: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column; gap: 10px; }
.voice-capsule-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.voice-capsule-left { display: flex; align-items: center; gap: 10px; }
.live-dot { width: 9px; height: 9px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 0 0 rgba(239,68,68,0.65); animation: apfLiveDot 1.3s ease-out infinite; flex-shrink: 0; }
@keyframes apfLiveDot { 0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.65); } 70% { box-shadow: 0 0 0 9px rgba(239,68,68,0); } 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); } }
.live-clock { font-size: 12.5px; font-weight: 600; color: rgba(255,255,255,0.85); font-variant-numeric: tabular-nums; letter-spacing: 0.02em; }
.live-wave { display: inline-flex; align-items: center; gap: 3px; height: 22px; padding: 0 4px; }
.live-wave i { width: 3px; height: 5px; border-radius: 999px; background: linear-gradient(180deg, #818cf8 0%, #e0e7ff 100%); transition: height 65ms linear; display: block; }
.live-status-tag { font-size: 11.5px; color: rgba(255,255,255,0.62); }
.live-status-tag.warn { color: #fcd34d; }
.voice-capsule-actions { display: flex; align-items: center; gap: 8px; }
.voice-cap-cancel { border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.85); border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 500; cursor: pointer; }
.voice-cap-cancel:hover { background: rgba(255,255,255,0.14); }
.voice-cap-done { border: none; background: #fff; color: #18181b; border-radius: 999px; padding: 6px 14px; font-size: 12.5px; font-weight: 700; cursor: pointer; }
.voice-cap-done:hover { background: #f4f4f5; }
.live-transcript { min-height: 26px; padding: 9px 12px; border-radius: 10px; background: rgba(255,255,255,0.07); font-size: 14px; line-height: 1.55; color: #fff; word-break: break-word; }
.live-transcript.placeholder { color: rgba(255,255,255,0.48); font-size: 13px; }
.live-caret { display: inline-block; width: 2px; height: 14px; background: #818cf8; vertical-align: -2px; margin-left: 3px; animation: apfBlink 0.9s steps(2, start) infinite; }
@keyframes apfBlink { to { opacity: 0; } }

/* Live 3-Stage Processing Strip & Speed Receipt Pill */
.pipeline-strip { margin-top: 12px; padding: 12px 14px; border-radius: 14px; background: #fff; border: 1px solid var(--line-strong); box-shadow: 0 6px 20px rgba(24,24,27,0.05); display: flex; flex-direction: column; gap: 8px; }
.pipeline-steps { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pipe-step { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); background: var(--surface-soft); font-variant-numeric: tabular-nums; }
.pipe-step.active { border-color: #c7d2fe; background: var(--accent-soft); color: var(--accent); font-weight: 600; }
.pipe-step.done { border-color: var(--green-border); background: var(--green-bg); color: var(--green-ink); font-weight: 600; }
.pipe-arrow { color: var(--muted-2); font-size: 11px; }
.pipe-quote { font-size: 12.5px; color: var(--ink-2); background: var(--surface-soft); border-radius: 8px; padding: 7px 10px; line-height: 1.5; border-left: 3px solid var(--accent); }
.timing-receipt { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; background: var(--surface-soft); border: 1px solid var(--line); font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; flex-shrink: 0; }
.timing-receipt strong { color: var(--ink-2); font-weight: 600; }

.m-evidence-strip { display: flex; flex-wrap: wrap; gap: 6px; }
.m-evidence-chip { font-size: 11.5px; color: var(--ink-2); background: var(--surface-soft); border: 1px solid var(--line); border-radius: 999px; padding: 4px 10px; }

/* ==================== vNext: Warm Editorial Living Dossier + Contextual Focus Stage ==================== */
.apf-cip-host.vnext-mode {
  background:
    radial-gradient(960px 440px at 14% -4%, rgba(196, 178, 146, 0.16), transparent 62%),
    radial-gradient(720px 380px at 88% 8%, rgba(35, 71, 166, 0.045), transparent 60%),
    #f5f2eb;
}
.apf-cip-host.vnext-mode .topbar {
  background: rgba(245, 242, 235, 0.86);
  border-bottom: 1px solid #e4dfd3;
}
.apf-cip-host.vnext-mode .topbar-inner { max-width: 1140px; padding: 11px 24px; }
.apf-cip-host.vnext-mode .stage { max-width: 1140px; padding: 24px 24px 64px; }
.apf-cip-host.vnext-mode.mobile-preview .topbar-inner { max-width: 1020px; }
.apf-cip-host.vnext-mode.native-mobile .topbar-inner { max-width: 780px; }
.apf-cip-host.vnext-mode.mobile-preview .stage,
.apf-cip-host.vnext-mode.native-mobile .stage { max-width: none; padding: 0; margin: 0; }

.vn-shell {
  display: grid;
  grid-template-columns: minmax(0, 1.32fr) 392px;
  gap: 24px;
  align-items: start;
}
@media (max-width: 1020px) {
  .vn-shell { grid-template-columns: minmax(0, 1.2fr) 326px; gap: 16px; }
}
@media (max-width: 760px) {
  .vn-shell { grid-template-columns: 1fr; }
  .vn-dossier { position: static !important; }
}

.vn-left { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

/* Editorial Welcome / Focus Card */
.vn-card {
  background: #fffdf9;
  border: 1px solid #e4dfd3;
  border-radius: 20px;
  box-shadow: 0 1px 2px rgba(28,25,23,0.03), 0 16px 40px -16px rgba(28,25,23,0.09);
  padding: 24px 26px;
}
@keyframes apfVnLift {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.vn-kicker {
  display: inline-flex; align-items: center; gap: 7px;
  font-size: 11.5px; font-weight: 600; letter-spacing: 0.04em; color: #78716c;
  margin-bottom: 10px;
}
.vn-kicker-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green-ink); }
.vn-hero-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 27px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.28;
  color: #1c1917; margin: 0 0 8px;
}
.vn-hero-sub { font-size: 14px; line-height: 1.65; color: #57534e; margin: 0 0 18px; }

/* Chapter Stepper Rail */
.vn-chapter-rail {
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
}
.vn-chap-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 999px;
  border: 1px solid #e4dfd3; background: rgba(255,253,249,0.82);
  color: #57534e; font-size: 12.5px; font-weight: 500;
  cursor: pointer; transition: all 0.16s ease; white-space: nowrap;
}
.vn-chap-pill:hover { border-color: #a8a29e; color: #1c1917; background: #fffdf9; }
.vn-chap-pill.active {
  background: #1c1917; border-color: #1c1917; color: #faf8f4; font-weight: 600;
  box-shadow: 0 4px 12px rgba(28,25,23,0.14);
}
.vn-chap-pill.done {
  background: var(--green-bg); border-color: var(--green-line); color: var(--green-ink);
}
.vn-chap-badge {
  font-size: 11px; font-variant-numeric: tabular-nums;
  padding: 1px 6px; border-radius: 999px; background: rgba(28,25,23,0.07); color: inherit;
}
.vn-chap-pill.active .vn-chap-badge { background: rgba(255,255,255,0.18); color: #fff; }
.vn-chap-pill.done .vn-chap-badge { background: rgba(13,110,82,0.12); color: var(--green-ink); }

/* Contextual Advisor Echo */
.vn-echo {
  padding: 13px 16px; border-radius: 14px;
  background: #f8f5ee; border: 1px solid #eae4d7; border-left: 3px solid #1c1917;
  margin-bottom: 20px; display: flex; flex-direction: column; gap: 4px;
}
.vn-echo.cobalt { background: #f4f7ff; border-color: #dbe6fe; border-left-color: var(--indigo-ink); }
.vn-echo-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.vn-echo-head { font-size: 14px; font-weight: 700; color: #1c1917; }
.vn-echo-detail { font-size: 13px; color: #44403c; line-height: 1.55; }
.vn-echo-prompt { font-size: 13px; color: var(--indigo-ink); font-weight: 600; margin-top: 2px; line-height: 1.5; }

/* Inline Hypothesis Row inside Focus Card */
.vn-inline-hyp {
  padding: 14px 16px; border-radius: 14px;
  background: var(--indigo-bg); border: 1px solid var(--indigo-line);
  display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px;
}
.vn-inline-hyp-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.vn-inline-hyp-k { font-size: 12px; color: var(--indigo-ink); font-weight: 600; margin-bottom: 3px; }
.vn-inline-hyp-v { font-size: 16px; font-weight: 700; color: #1c1917; line-height: 1.35; }
.vn-inline-hyp-r { font-size: 12.5px; color: #435585; line-height: 1.45; margin-top: 3px; }
.vn-inline-hyp-btns { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.vn-confirm-btn {
  border: none; background: var(--indigo-ink); color: #fff;
  border-radius: 999px; padding: 7px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer;
  transition: opacity 0.15s;
}
.vn-confirm-btn:hover { opacity: 0.9; }

.vn-focus-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin-bottom: 16px;
}
.vn-focus-title { font-size: 16px; font-weight: 700; color: #1c1917; margin: 0; }
.vn-focus-foot {
  margin-top: 20px; padding-top: 14px; border-top: 1px solid #ede9df;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
}

/* Unified Ambient Command Composer */
.vn-composer {
  background: #fffdf9;
  border: 1.5px solid #dfd9cb;
  border-radius: 18px;
  padding: 12px 14px;
  box-shadow: 0 6px 24px -10px rgba(28,25,23,0.09);
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
  display: flex; flex-direction: column; gap: 10px;
}
.vn-composer:focus-within {
  border-color: #1c1917;
  box-shadow: 0 10px 30px -12px rgba(28,25,23,0.15);
}
.vn-composer.dragover {
  border-color: var(--indigo-ink);
  background: var(--indigo-bg);
}
.vn-composer-input {
  width: 100%; border: none; background: transparent; resize: none; outline: none;
  font-size: 14.5px; line-height: 1.6; color: #1c1917; min-height: 54px; padding: 2px 4px;
}
.vn-composer-input.compact { min-height: 36px; }
.vn-composer-input::placeholder { color: #9a9387; }
.vn-composer-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
}
.vn-composer-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.vn-tool-pill {
  display: inline-flex; align-items: center; gap: 5px;
  border: 1px solid #e4dfd3; background: #f8f6f0; color: #292524;
  border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 500;
  cursor: pointer; transition: all 0.15s ease; white-space: nowrap;
}
.vn-tool-pill:hover { border-color: #1c1917; background: #fff; }
.vn-tool-pill.recording { background: #fef2f2; border-color: #dc2626; color: #b91c1c; animation: apfPulse 1.2s infinite; }

.vn-starters { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.vn-starter-chip {
  border: 1px solid #e4dfd3; background: #f8f5ee; color: #44403c;
  border-radius: 12px; padding: 8px 12px; font-size: 12.5px; line-height: 1.4;
  cursor: pointer; text-align: left; transition: all 0.15s ease;
}
.vn-starter-chip:hover { border-color: #1c1917; background: #fffdf9; color: #1c1917; transform: translateY(-1px); }

/* Right Sticky Living Dossier (Apple Wallet / Archival Paper Aesthetic) */
.vn-dossier {
  position: sticky; top: 74px;
  background: #fffdf9;
  border: 1px solid #e2dccf;
  border-top: 3px solid #1c1917;
  border-radius: 18px;
  box-shadow: 0 2px 4px rgba(28,25,23,0.03), 0 18px 44px -18px rgba(28,25,23,0.11);
  overflow: hidden;
}
.vn-dossier.complete { border-top-color: var(--green-ink); }
.vn-dossier-head {
  padding: 16px 18px 14px;
  border-bottom: 1px solid #ede9df;
  background: linear-gradient(180deg, #faf7f0 0%, #fffdf9 100%);
}
.vn-dossier-title-row {
  display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
}
.vn-dossier-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 17px; font-weight: 700; color: #1c1917; margin: 0;
}
.vn-dossier-ratio {
  font-family: "SF Mono", ui-monospace, Menlo, monospace;
  font-size: 12px; font-weight: 600; color: var(--green-ink);
  background: var(--green-bg); border: 1px solid var(--green-line);
  padding: 2px 8px; border-radius: 999px; font-variant-numeric: tabular-nums;
}
.vn-dossier-meta {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-top: 10px; font-size: 11.5px; color: #78716c;
}
.vn-dossier-track { height: 4px; background: #ebe6da; border-radius: 999px; overflow: hidden; margin-top: 8px; }
.vn-dossier-fill { height: 100%; background: var(--green-ink); border-radius: 999px; transition: width 0.4s cubic-bezier(0.22, 1, 0.36, 1); }

.vn-dossier-hyp-banner {
  padding: 10px 16px; background: var(--indigo-bg); border-bottom: 1px solid var(--indigo-line);
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12px; color: var(--indigo-ink); font-weight: 600;
}
.vn-dossier-body { max-height: calc(100vh - 250px); overflow-y: auto; padding: 8px 0; }
.vn-d-sec { padding: 6px 18px 8px; }
.vn-d-sec + .vn-d-sec { border-top: 1px dashed #ece7dc; }
.vn-d-sec-head {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 11px; font-weight: 700; letter-spacing: 0.04em; color: #8a8378;
  margin-bottom: 4px; cursor: pointer;
}
.vn-d-sec-head:hover { color: #1c1917; }
.vn-row {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
  padding: 6px 8px; margin: 0 -8px; border-radius: 9px;
  cursor: pointer; transition: background 0.14s ease;
}
.vn-row:hover { background: #f6f3eb; }
.vn-row.active-focus { background: #f3efe4; }
.vn-row.hyp { background: rgba(240, 244, 255, 0.72); }
.vn-row.hyp:hover { background: #e8efff; }
.vn-row.conflict { background: #fffbeb; }
.vn-row.just-settled {
  position: relative; overflow: hidden;
  animation: apfSettleGlow 1.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.vn-row.just-settled::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(90deg, transparent 0%, rgba(13, 110, 82, 0.14) 50%, transparent 100%);
  transform: translateX(-100%);
  animation: apfInkSweep 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes apfSettleGlow {
  0% { background: rgba(209, 250, 229, 0.85); }
  100% { background: transparent; }
}
@keyframes apfInkSweep {
  0% { transform: translateX(-100%); opacity: 1; }
  100% { transform: translateX(100%); opacity: 0; }
}
.vn-row-k {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12.5px; color: #6b655c; white-space: nowrap; flex-shrink: 0; padding-top: 1px;
}
.vn-dot { width: 6px; height: 6px; border-radius: 50%; background: #d6d0c4; flex-shrink: 0; }
.vn-dot.verified { background: var(--green-ink); }
.vn-dot.hyp { background: var(--indigo-ink); }
.vn-dot.partial { background: #d97706; }
.vn-dot.conflict { background: #dc2626; }
.vn-row-v {
  text-align: right; min-width: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;
}
.vn-val-text { font-size: 13px; font-weight: 600; color: #1c1917; word-break: break-word; line-height: 1.38; }
.vn-val-empty { font-size: 12px; color: #b0a99d; font-weight: 400; }
.vn-val-partial { font-size: 12.5px; color: #9a6700; font-weight: 500; }
.vn-val-hyp { font-size: 13px; font-weight: 600; color: var(--indigo-ink); word-break: break-word; line-height: 1.38; }
.vn-row-meta { font-size: 10.5px; color: #8a8378; }
.vn-dossier-foot {
  padding: 10px 18px 12px; border-top: 1px solid #ede9df; background: #faf8f2;
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
}
.vn-ev-pills { display: flex; flex-wrap: wrap; gap: 5px; }
.vn-ev-pill {
  font-size: 11px; color: #57534e; background: #fffdf9; border: 1px solid #e4dfd3;
  border-radius: 999px; padding: 2px 8px;
}

/* Mobile vNext: Live Wallet Bar + Concierge Stream + 1-Thumb Inline Dock */
.apf-cip-host.vnext-mode .m-phone-frame,
.apf-cip-host.vnext-mode .m-status,
.apf-cip-host.vnext-mode .m-nav { background: #f5f2eb; }
.m-wallet-wrap { padding: 10px 14px 4px; background: #f5f2eb; flex-shrink: 0; }
.m-wallet-bar {
  width: 100%; border: 1px solid #e0dacd; border-top: 2.5px solid #1c1917; border-radius: 15px;
  background: linear-gradient(180deg, #fffdf9 0%, #faf7f0 100%);
  padding: 10px 13px 11px; text-align: left; cursor: pointer;
  box-shadow: 0 4px 16px -8px rgba(28,25,23,0.1);
  display: flex; flex-direction: column; gap: 8px; flex-shrink: 0;
  transition: border-color 0.16s ease;
}
.m-wallet-bar.complete { border-top-color: var(--green-ink); }
.m-wallet-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.m-wallet-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 14.5px; font-weight: 700; color: #1c1917;
}
.m-wallet-meta { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: #78716c; }
.m-wallet-segs { display: flex; gap: 4px; width: 100%; }
.m-wallet-seg {
  flex: 1; height: 4px; border-radius: 999px; background: #e6e0d3;
  transition: background 0.3s ease, transform 0.25s ease;
}
.m-wallet-seg.done { background: var(--green-ink); }
.m-wallet-seg.active { background: #1c1917; }
.m-wallet-seg.hyp { background: var(--indigo-ink); }

.m-stream { display: flex; flex-direction: column; gap: 11px; }
.m-bubble-ai {
  background: #fffdf9; border: 1px solid #e4dfd3; border-radius: 18px 18px 18px 6px;
  padding: 14px 15px; box-shadow: 0 4px 18px -10px rgba(28,25,23,0.08);
  display: flex; flex-direction: column; gap: 8px;
}
.m-bubble-ai-head {
  display: flex; align-items: center; gap: 7px;
  font-size: 12px; font-weight: 700; color: #57534e;
}
.m-bubble-ai-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 18px; font-weight: 700; color: #1c1917; line-height: 1.35; margin: 0;
}
.m-bubble-ai-text { font-size: 13.5px; line-height: 1.6; color: #44403c; margin: 0; }

.m-bubble-user-row { display: flex; justify-content: flex-end; }
.m-bubble-user {
  max-width: 86%; padding: 9px 13px; border-radius: 16px 16px 4px 16px;
  background: #1c1917; color: #faf8f4; font-size: 13.5px; line-height: 1.5;
  box-shadow: 0 4px 14px -6px rgba(28,25,23,0.28); word-break: break-word;
}

.m-settled-pill {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 12px; border-radius: 12px;
  background: var(--green-bg); border: 1px solid var(--green-line);
  font-size: 12px; color: var(--green-ink); cursor: pointer; text-align: left;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background 0.15s ease;
}
.m-settled-pill strong { font-weight: 700; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px; }
.m-settled-val {
  flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: #166534; font-weight: 500;
}

.m-quick-chips { display: flex; flex-direction: column; gap: 7px; margin-top: 2px; }
.m-quick-chip {
  width: 100%; border: 1px solid #e4dfd3; background: #f8f5ee; color: #292524;
  border-radius: 13px; padding: 10px 13px; font-size: 13px; font-weight: 500; line-height: 1.4;
  text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.m-quick-chip:hover { border-color: #b8b0a2; background: #fffdf9; }

.m-focus-card {
  background: #fffdf9; border: 1px solid #e0dacd; border-radius: 18px;
  padding: 15px 14px 16px;
  box-shadow: 0 8px 26px -12px rgba(28,25,23,0.12);
  display: flex; flex-direction: column; gap: 12px;
}
.m-focus-card .pill-group {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;
}
.m-focus-card .opt-pill {
  min-height: 44px; border-radius: 12px; justify-content: center; text-align: center;
  padding: 9px 10px; font-size: 13.5px; font-weight: 500;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.m-focus-card .text-input {
  min-height: 44px; border-radius: 12px; font-size: 15px;
}

.m-vn-chap-scroll { display: flex; gap: 6px; overflow-x: auto; padding: 2px 0; scrollbar-width: none; flex-shrink: 0; }
.m-vn-chap-scroll::-webkit-scrollbar { display: none; }

/* Mobile Inline Thumb Dock (Voice <-> Text 1-tap toggle, ZERO modal popup!) */
.m-dock-inline-input {
  flex: 1; min-width: 0; height: 44px; border-radius: 999px;
  border: 1.5px solid #d9d3c6; background: #fffdf9; color: #1c1917;
  padding: 0 14px; font-size: 14.5px; outline: none;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.m-dock-inline-input:focus { border-color: #1c1917; box-shadow: 0 0 0 3px rgba(28,25,23,0.06); }
.m-dock-send {
  width: 44px; height: 44px; border-radius: 50%; border: none; flex-shrink: 0;
  background: #1c1917; color: #fff; font-size: 16px; font-weight: 700; cursor: pointer;
  display: grid; place-items: center;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.15s ease;
}
.m-dock-send:disabled { opacity: 0.4; }
.m-vn-dossier-pill {
  width: 100%; border: 1px solid #dfd9cb; border-radius: 14px;
  background: #fffdf9; padding: 11px 14px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  cursor: pointer; text-align: left; box-shadow: 0 4px 16px -8px rgba(28,25,23,0.09);
}
.m-vn-pill-title { font-family: "Songti SC", "Noto Serif SC", Georgia, serif; font-size: 14px; font-weight: 700; color: #1c1917; }
.m-vn-pill-sub { font-size: 11.5px; color: #78716c; margin-top: 2px; }

/* ==================== Choreographed Spring Motion System (Diff-Gated · Zero Replay Flicker) ==================== */
/* Tactile Press Physics */
.m-wallet-bar:active,
.m-quick-chip:active,
.m-settled-pill:active,
.vn-chap-pill:active,
.opt-pill:active,
.vn-confirm-btn:active,
.m-fab:active,
.m-dock-send:active,
.m-dock-cta:active,
.vn-tool-pill:active,
.vn-starter-chip:active,
.primary-btn:active {
  transform: scale(0.968);
}
.m-hold-voice {
  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, box-shadow 0.2s ease;
}
.m-hold-voice:active { transform: scale(0.975); }
.m-hold-voice.recording {
  background: #dc2626;
  animation: apfVoiceSonar 1.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}
@keyframes apfVoiceSonar {
  0% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.42); }
  70% { box-shadow: 0 0 0 11px rgba(220, 38, 38, 0); }
  100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); }
}

/* 1) Initial Welcome Stagger (fires ONLY on initial scene load) */
.anim-welcome-in {
  animation: apfWelcomeIn 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.anim-welcome-in .m-quick-chip {
  animation: apfWelcomeIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.anim-welcome-in .m-quick-chip:nth-child(1) { animation-delay: 55ms; }
.anim-welcome-in .m-quick-chip:nth-child(2) { animation-delay: 105ms; }
.anim-welcome-in .m-quick-chip:nth-child(3) { animation-delay: 155ms; }
@keyframes apfWelcomeIn {
  from { opacity: 0; transform: translateY(9px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* 2) Directional Chapter Glide (fires ONLY when active chapter changes) */
.anim-card-glide {
  animation: apfCardGlide 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
}
@keyframes apfCardGlide {
  from { opacity: 0; transform: translateX(16px) scale(0.986); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}

/* 3) New User Bubble Spring-In (fires ONLY on newly added utterance) */
.anim-bubble-in {
  transform-origin: right bottom;
  animation: apfBubbleIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfBubbleIn {
  from { opacity: 0; transform: translateY(8px) scale(0.92); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* 4) Newly Settled Emerald Pill + SVG Checkmark Stroke Draw */
.anim-settle-pop {
  animation: apfSettlePop 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfSettlePop {
  from { opacity: 0; transform: translateY(6px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.apf-check-svg { width: 14px; height: 14px; flex-shrink: 0; }
.apf-check-svg path {
  fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round;
}
.anim-settle-pop .apf-check-svg path {
  stroke-dasharray: 24;
  stroke-dashoffset: 24;
  animation: apfCheckDraw 0.38s cubic-bezier(0.22, 1, 0.36, 1) 80ms forwards;
}
@keyframes apfCheckDraw {
  to { stroke-dashoffset: 0; }
}

/* 5) Newly Arrived Hypothesis Card + Subtle Cobalt Sheen */
.anim-hyp-reveal {
  position: relative; overflow: hidden;
  animation: apfHypReveal 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.anim-hyp-reveal::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(105deg, transparent 20%, rgba(35, 71, 166, 0.09) 50%, transparent 80%);
  transform: translateX(-100%);
  animation: apfInkSweep 0.78s cubic-bezier(0.22, 1, 0.36, 1) 60ms forwards;
}
@keyframes apfHypReveal {
  from { opacity: 0; transform: translateY(8px) scale(0.975); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* 6) Wallet Bar Ratio Bump & Segment Fill Sweep */
.anim-ratio-bump {
  animation: apfRatioBump 0.44s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes apfRatioBump {
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(13, 110, 82, 0.35); }
  40% { transform: scale(1.14); box-shadow: 0 0 0 6px rgba(13, 110, 82, 0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(13, 110, 82, 0); }
}
.m-wallet-seg.anim-seg-sweep {
  transform-origin: left center;
  animation: apfSegSweep 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes apfSegSweep {
  0% { transform: scaleX(0.25); opacity: 0.6; }
  100% { transform: scaleX(1); opacity: 1; }
}

/* 7) iOS Spring Bottom Sheet & Voice HUD Pop-In */
.m-sheet-layer.anim-sheet-open {
  animation: apfFadeIn 0.2s ease both;
}
.m-sheet-layer.anim-sheet-open .m-sheet {
  animation: apfSheetSpring 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes apfSheetSpring {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.m-voice-hud.anim-hud-in {
  animation: apfHudPop 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfHudPop {
  from { opacity: 0; transform: translate(-50%, -44%) scale(0.92); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}

/* 8) Voice <-> Inline Text Dock Morph */
.anim-dock-morph {
  animation: apfDockMorph 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
}
@keyframes apfDockMorph {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

/* 9) Restrained Warm-Cobalt Liquid Sheen on Active Pipeline Strip */
.pipeline-strip {
  position: relative; overflow: hidden;
}
.pipeline-strip::before {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(100deg, transparent 25%, rgba(35, 71, 166, 0.055) 50%, transparent 75%);
  transform: translateX(-100%);
  animation: apfPipelineSheen 1.8s ease-in-out infinite;
}
@keyframes apfPipelineSheen {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

@media (prefers-reduced-motion: reduce) {
  .apf-cip-host *, .apf-cip-host *::before, .apf-cip-host *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* ==================== Living Prose Stationery (言笺 · 自然语言完形手账) ==================== */
.apf-cip-host.prose-mode {
  background:
    radial-gradient(880px 420px at 50% -8%, rgba(214, 198, 168, 0.22), transparent 65%),
    #f2eee5;
}
.apf-cip-host.prose-mode .topbar {
  background: rgba(242, 238, 229, 0.88);
  border-bottom: 1px solid #e3ddd0;
}
.apf-cip-host.prose-mode .topbar-inner { max-width: 1060px; padding: 11px 24px; }
.apf-cip-host.prose-mode .stage { max-width: 720px; padding: 24px 20px 210px; }
.apf-cip-host.prose-mode.mobile-preview .topbar-inner { max-width: 980px; }
.apf-cip-host.prose-mode.mobile-preview .stage,
.apf-cip-host.prose-mode.native-mobile .stage { max-width: none; padding: 0; margin: 0; }
.apf-cip-host.prose-mode .m-phone-frame,
.apf-cip-host.prose-mode .m-status,
.apf-cip-host.prose-mode .m-nav { background: #f8f5ee; }

/* Hairline Progress Filament */
.lp-filament-track {
  position: relative; width: 100%; height: 2.5px; background: rgba(28, 25, 23, 0.07);
  overflow: hidden; flex-shrink: 0;
}
.lp-filament-fill {
  height: 100%; background: var(--green-ink);
  transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

/* Desktop Floating Cotton Stationery Sheet */
.lp-stationery {
  position: relative;
  background: #fdfbf6;
  border: 1px solid #e5dfd2;
  border-radius: 24px;
  padding: 36px 42px 42px;
  box-shadow:
    0 1px 2px rgba(28, 25, 23, 0.04),
    0 24px 60px -24px rgba(28, 25, 23, 0.14);
  overflow: hidden;
}
.lp-stationery::before {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px;
  background: linear-gradient(90deg, #1c1917 0%, #44403c 60%, rgba(28,25,23,0.18) 100%);
}
.lp-stationery.complete::before {
  background: linear-gradient(90deg, var(--green-ink) 0%, #10b981 100%);
}

/* Mobile Full-Bleed Cotton Paper Page */
.lp-mobile-page {
  padding: 14px 20px 28px;
  display: flex; flex-direction: column; gap: 16px;
}

.lp-doc-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
  padding-bottom: 12px; border-bottom: 1px solid rgba(28, 25, 23, 0.08);
}
.lp-doc-kicker {
  font-size: 11px; font-weight: 600; letter-spacing: 0.06em; color: #8c8478;
  display: flex; align-items: center; gap: 6px; margin-bottom: 4px;
}
.lp-doc-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 22px; font-weight: 700; letter-spacing: -0.015em; color: #181613; margin: 0; line-height: 1.25;
}
.lp-mobile-page .lp-doc-title { font-size: 20px; }
.lp-doc-sub {
  font-size: 12px; color: #857d71; margin: 4px 0 0; line-height: 1.45;
  font-variant-numeric: tabular-nums;
}
.lp-doc-tools {
  display: flex; align-items: center; gap: 6px; flex-shrink: 0;
}

/* The Living Prose Typography */
.lp-prose {
  display: flex; flex-direction: column; gap: 16px;
  font-family: "Songti SC", "Noto Serif SC", "STSong", "PingFang SC", Georgia, serif;
  font-size: 19.5px; line-height: 2.12; letter-spacing: 0.012em; color: #433e38;
}
.lp-mobile-page .lp-prose {
  font-size: 18px; line-height: 2.08; gap: 14px;
}
.lp-para { margin: 0; }
.lp-atom { white-space: nowrap; }
.lp-para-relay-btn {
  display: inline-flex; align-items: center; gap: 4px;
  margin-left: 6px; padding: 2px 9px; border-radius: 999px;
  border: 1px solid rgba(28, 25, 23, 0.13); background: rgba(255, 253, 249, 0.85);
  color: #6b6359; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
  font-size: 11.5px; font-weight: 500; line-height: 1.5; vertical-align: 0.08em;
  cursor: pointer; white-space: nowrap;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.16s ease, color 0.16s ease;
}
@media (hover: hover) {
  .lp-para-relay-btn:hover { border-color: #1c1917; color: #1c1917; background: #fff; }
}
.lp-para-relay-btn:active { transform: scale(0.95); }

/* Inline Living Capsules -> Dissolve into Ink! */
.lp-slot {
  display: inline;
  border: none; cursor: pointer; vertical-align: baseline;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
  transition:
    background-color 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    color 0.24s ease,
    border-color 0.24s ease,
    box-shadow 0.24s ease,
    transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
.lp-slot:active { opacity: 0.78; }

.lp-slot.empty {
  font-size: 0.76em; font-weight: 500; color: var(--muted);
  background: var(--surface-soft);
  border-bottom: 1.5px dashed var(--line-strong);
  border-radius: 7px; padding: 2px 9px 3px; margin: 0 2px;
}
.lp-slot.empty:hover { background: var(--accent-soft); color: var(--ink); }
.lp-slot.empty.focused {
  color: #2347a6; background: rgba(35, 71, 166, 0.085);
  border-bottom: 1.5px solid #2347a6;
  box-shadow: 0 0 0 3px rgba(35, 71, 166, 0.08);
  animation: apfSlotBreathe 2.2s ease-in-out infinite;
}
@keyframes apfSlotBreathe {
  0%, 100% { box-shadow: 0 0 0 2px rgba(35, 71, 166, 0.08); }
  50% { box-shadow: 0 0 0 5px rgba(35, 71, 166, 0.13); }
}

.lp-slot.partial {
  font-size: 0.8em; font-weight: 600; color: #9a5b00;
  background: #fef5e2; border-bottom: 1.5px dashed #d99326;
  border-radius: 7px; padding: 2px 9px 3px; margin: 0 2px;
}
.lp-slot.hyp {
  font-size: 0.82em; font-weight: 600; color: #2347a6;
  background: #edf2ff; border-bottom: 1.5px solid #9db7f5;
  border-radius: 7px; padding: 2px 9px 3px; margin: 0 2px;
}
.lp-slot.hyp.anim-hyp-slot {
  animation: apfHypSlotGlow 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes apfHypSlotGlow {
  0% { background: #c7d9ff; box-shadow: 0 0 0 5px rgba(35, 71, 166, 0.18); }
  100% { background: #edf2ff; box-shadow: 0 0 0 0 rgba(35, 71, 166, 0); }
}

.lp-slot.conflict {
  font-size: 0.8em; font-weight: 700; color: #b45309;
  background: #fef3c7; border-bottom: 1.5px solid #f59e0b;
  border-radius: 7px; padding: 2px 9px 3px; margin: 0 2px;
}

/* Dissolved Verified State: Melts right into Printed Editorial Ink! */
.lp-slot.verified {
  font-family: var(--font-serif, "Songti SC", "Noto Serif SC", "STSong", "PingFang SC", Georgia, serif);
  font-size: 1em; font-weight: 700; color: var(--ink);
  background: transparent;
  border-bottom: 1px dotted var(--line-strong);
  border-radius: 3px; padding: 0 1px 1px; margin: 0 1px;
}
@media (hover: hover) {
  .lp-slot.verified:hover {
    background: var(--accent-soft);
    border-bottom-color: var(--ink);
  }
}
.lp-slot.verified.just-dissolved {
  animation: apfInkDissolve 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes apfInkDissolve {
  0% { background: var(--green-bg); color: var(--green-ink); border-bottom-color: var(--green-line); border-radius: 6px; }
  50% { background: var(--accent-soft); color: var(--ink); }
  100% { background: transparent; color: var(--ink); border-bottom-color: var(--line-strong); }
}

/* Starter Whisper Strip inside Letter (0-filled welcome) */
.lp-starter-strip {
  display: flex; flex-direction: column; gap: 7px;
  padding-top: 14px; border-top: 1px dashed rgba(28, 25, 23, 0.12);
}
.lp-starter-label {
  font-size: 11.5px; font-weight: 600; color: #8c8478; letter-spacing: 0.03em;
}
.lp-starter-pills { display: flex; flex-wrap: wrap; gap: 7px; }
.lp-starter-pill {
  border: 1px solid #e2dbcd; background: #fffdf9; color: #3a3530;
  border-radius: 999px; padding: 7px 12px; font-size: 12.5px; font-weight: 500;
  cursor: pointer; text-align: left;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.16s ease, background 0.16s ease;
}
.lp-starter-pill:hover { border-color: #1c1917; background: #fff; }
.lp-starter-pill:active { transform: scale(0.968); }

/* Floating Contextual Whisper Shelf (Anchored right above Thumb Dock) */
.lp-whisper-shelf {
  flex-shrink: 0;
  background: rgba(253, 251, 246, 0.94);
  backdrop-filter: blur(14px);
  border-top: 1px solid #e5dfd2;
  padding: 10px 14px 10px;
  display: flex; flex-direction: column; gap: 8px;
}
.lp-whisper-shelf.cobalt {
  background: rgba(242, 246, 255, 0.96);
  border-top-color: #c9d8fb;
}
.lp-whisper-shelf.amber {
  background: rgba(255, 251, 235, 0.96);
  border-top-color: #fcd34d;
}
.lp-whisper-shelf.anim-whisper-in {
  animation: apfWhisperUp 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfWhisperUp {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.lp-whisper-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12px; font-weight: 600; color: #57534e;
}
.lp-whisper-shelf.cobalt .lp-whisper-head { color: #2347a6; }
.lp-whisper-shelf.amber .lp-whisper-head { color: #b45309; }
.lp-whisper-val {
  font-size: 14.5px; font-weight: 700; color: #181613; line-height: 1.35;
}
.lp-whisper-pills {
  display: flex; gap: 7px; overflow-x: auto; padding-bottom: 1px; scrollbar-width: none;
}
.lp-whisper-pills::-webkit-scrollbar { display: none; }
.lp-quick-pill {
  flex-shrink: 0; min-height: 36px; padding: 6px 13px; border-radius: 999px;
  border: 1px solid #d9d2c4; background: #fffdf9; color: #1c1917;
  font-size: 13px; font-weight: 500; cursor: pointer;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.15s ease, background 0.15s ease;
}
.lp-quick-pill:hover { border-color: #1c1917; background: #fff; }
.lp-quick-pill:active { transform: scale(0.95); background: #1c1917; color: #fff; }

/* Single-Field Bottom Thumb Tray (Blur-Free Live Spotlight · Tap ANY capsule in the letter!) */
.lp-tray-layer {
  position: absolute; inset: 0; z-index: 52;
  display: flex; flex-direction: column; justify-content: flex-end;
  background: linear-gradient(to top, rgba(24, 22, 19, 0.22) 0%, rgba(24, 22, 19, 0.04) 48%, transparent 100%);
  transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1);
}
.lp-tray-layer.fixed-desktop { position: fixed; align-items: center; }
.lp-tray {
  width: 100%; max-width: 560px;
  background: var(--paper); border-radius: 22px 22px 0 0;
  border-top: 1px solid var(--line);
  padding: 6px 18px calc(18px + env(safe-area-inset-bottom) + var(--vv-kb, 0px));
  box-shadow: 0 -14px 40px rgba(24, 22, 19, 0.16);
  display: flex; flex-direction: column; gap: 12px;
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
.lp-tray-layer.anim-sheet-open { animation: apfFadeIn 0.18s ease both; }
.lp-tray-layer.anim-sheet-open .lp-tray { animation: apfSheetSpring 0.3s cubic-bezier(0.22, 1, 0.36, 1) both; }
.lp-tray-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
}
.lp-tray-title { font-size: 15px; font-weight: 700; color: #181613; margin: 0; }
.lp-tray .pill-group { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.lp-tray .opt-pill { min-height: 44px; border-radius: 12px; justify-content: center; text-align: center; }
.lp-tray-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding-top: 4px;
}

/* Desktop Floating Bottom Bar for Living Prose */
.lp-desktop-dock {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 25;
  display: flex; flex-direction: column; align-items: center;
  padding: 0 20px 14px; pointer-events: none;
}
.lp-desktop-dock-inner {
  width: 100%; max-width: 680px; pointer-events: auto;
  border-radius: 20px; overflow: hidden;
  border: 1px solid #dfd8ca;
  background: rgba(253, 251, 246, 0.94);
  backdrop-filter: blur(16px);
  box-shadow: 0 12px 36px -12px rgba(28, 25, 23, 0.18);
}
.lp-desktop-input-row {
  display: flex; align-items: center; gap: 8px; padding: 10px 12px;
}

/* Inline Sign-Off Footer right inside the Stationery Letter */
.lp-signoff-section {
  margin-top: 22px; padding-top: 20px;
  border-top: 1px dashed rgba(28, 25, 23, 0.16);
  display: flex; flex-direction: column; gap: 12px;
}
.lp-seal-stamp {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 11px; border-radius: 999px;
  border: 1.5px solid var(--green-ink); color: var(--green-ink);
  font-size: 12px; font-weight: 700; letter-spacing: 0.04em;
  background: var(--green-bg);
}

/* ==================== Compact Bottom Scan Sheet (拍图即抽 · 随用随退) ==================== */
.sn-viewfinder {
  position: relative; overflow: hidden;
  background: linear-gradient(165deg, #22201e 0%, #161514 100%);
  color: #f7f3eb; border-radius: 18px; padding: 16px;
  display: flex; flex-direction: column; gap: 12px;
}
.sn-viewfinder.dragover { box-shadow: 0 0 0 2.5px #34d399; }
.sn-frame-box {
  position: relative; border-radius: 14px; padding: 18px 14px; text-align: center;
  background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden; cursor: pointer;
  display: flex; flex-direction: column; align-items: center; gap: 7px;
}
.sn-corner {
  position: absolute; width: 14px; height: 14px; border-color: rgba(245, 239, 228, 0.65); border-style: solid;
}
.sn-corner.tl { top: 9px; left: 9px; border-width: 2px 0 0 2px; border-radius: 4px 0 0 0; }
.sn-corner.tr { top: 9px; right: 9px; border-width: 2px 2px 0 0; border-radius: 0 4px 0 0; }
.sn-corner.bl { bottom: 9px; left: 9px; border-width: 0 0 2px 2px; border-radius: 0 0 0 4px; }
.sn-corner.br { bottom: 9px; right: 9px; border-width: 0 2px 2px 0; border-radius: 0 0 4px 0; }

.sn-laser {
  position: absolute; left: 8px; right: 8px; height: 2px;
  background: linear-gradient(90deg, transparent 0%, #34d399 50%, transparent 100%);
  box-shadow: 0 0 16px 3px rgba(52, 211, 153, 0.55);
  animation: apfScanLaser 1.65s ease-in-out infinite;
}
@keyframes apfScanLaser {
  0%, 100% { top: 14%; opacity: 0.45; }
  50% { top: 84%; opacity: 1; }
}
.sn-doc-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.sn-doc-chip {
  font-size: 11px; color: rgba(247, 243, 235, 0.8);
  background: rgba(255, 255, 255, 0.09); border-radius: 999px; padding: 2px 9px;
}
.sn-shutter-row {
  display: flex; flex-direction: column; align-items: center; gap: 8px;
}
.sn-shutter-btn {
  display: inline-flex; align-items: center; gap: 8px; min-height: 44px;
  padding: 0 22px; border-radius: 999px; border: none;
  background: #f7f3eb; color: #161514; font-size: 14px; font-weight: 700; cursor: pointer;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
}
.sn-shutter-btn:active { transform: scale(0.96); }
.sn-filmstrip { display: flex; gap: 8px; overflow-x: auto; padding-top: 2px; scrollbar-width: none; }
.sn-thumb-chip {
  display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
  padding: 5px 10px; border-radius: 10px;
  background: rgba(52, 211, 153, 0.14); border: 1px solid rgba(52, 211, 153, 0.34);
  color: #d1fae5; font-size: 11.5px; font-weight: 600;
}
.sn-thumb-img { width: 28px; height: 20px; border-radius: 4px; object-fit: cover; border: 1px solid rgba(255,255,255,0.25); }
.sn-kv-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.sn-kv-cell {
  border: 1px solid #ebe6da; background: #faf8f2; border-radius: 12px; padding: 9px 11px;
  text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 2px; min-width: 0;
  transition: border-color 0.15s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
}

/* ==================== Embedded Chromeless Mode (chrome: 'embedded' · 无壳嵌入宿主) ==================== */
.apf-cip-host.embedded-mode {
  background: transparent;
  min-height: 0;
  height: auto;
  overflow: visible;
  min-width: 0;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.apf-cip-host.embedded-mode .topbar { display: none; }
.apf-cip-host.embedded-mode .stage {
  max-width: 100%; padding: 0; margin: 0; min-width: 0;
  display: flex; flex-direction: column; flex: 1;
}
.apf-embedded-wrap {
  display: flex; flex-direction: column; gap: 12px; flex: 1;
  position: relative; width: 100%; max-width: 100%; min-width: 0;
}
.apf-embedded-wrap .m-vn-chap-scroll,
.apf-embedded-wrap .m-focus-card,
.apf-embedded-wrap .apf-classic-stack,
.apf-embedded-wrap .apf-classic-group,
.apf-embedded-wrap .vault-entry-card,
.apf-embedded-wrap .apf-emb-action-bar {
  max-width: 100%;
  min-width: 0;
}
.apf-emb-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 8px 12px; border-radius: 14px;
  background: #f8f5ee; border: 1px solid #e6e0d4;
}
.apf-emb-segs { display: flex; gap: 4px; flex: 1; min-width: 0; }
.apf-emb-tools {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  padding-top: 4px;
}
.apf-emb-action-bar {
  margin-top: auto;
  display: flex; align-items: center; gap: 8px;
  padding: 8px 10px; border-radius: 14px;
  background: #f8f5ee; border: 1px solid #e6e0d4;
}
.apf-emb-input {
  flex: 1; min-width: 0; height: 40px; border-radius: 999px;
  border: 1px solid #dfd8ca; background: #fff; padding: 0 14px;
  font-size: 14px; color: #181613; outline: none;
}
.apf-emb-input:focus { border-color: #181613; }

/* ==================== Continuous Auto-Advance & BBox Photo Cross-Check ==================== */
.tray-progress-tag {
  font-size: 11px; font-weight: 600; color: #0d6e52;
  background: #ecf7f2; border: 1px solid rgba(13, 110, 82, 0.22);
  padding: 2px 8px; border-radius: 999px; font-variant-numeric: tabular-nums;
}
.tray-photo-stage {
  position: relative; width: 104px; height: 62px; border-radius: 8px; overflow: hidden;
  border: 1px solid rgba(28, 25, 23, 0.16); flex-shrink: 0; background: #fff;
}
.tray-photo-stage img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tray-photo-bbox {
  position: absolute; border: 2px solid #10b981; background: rgba(16, 185, 129, 0.18);
  border-radius: 3px; pointer-events: none;
}
.flow-helper-strip {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 9px 12px; border-radius: 13px;
  background: #f6f2e8; border: 1px solid #e7e0d3;
  font-size: 12px; color: #57534e;
}
.flow-demo-strip {
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
  padding: 4px 2px 0;
}
.flow-demo-chip {
  border: 1px dashed #cfc7b8; background: rgba(255, 253, 249, 0.72); color: #6b6359;
  border-radius: 999px; padding: 5px 11px; font-size: 11.5px; font-weight: 500; cursor: pointer;
  display: inline-flex; align-items: center; gap: 5px;
  transition: border-color 0.15s ease, color 0.15s ease;
}
.flow-demo-chip:active { transform: scale(0.96); }
.sn-kv-cell.wide { grid-column: 1 / -1; }
@media (hover: hover) {
  .sn-kv-cell:hover { border-color: #1c1917; }
}
.sn-kv-cell:active { transform: scale(0.97); }
.sn-kv-k { font-size: 11px; color: #8c8478; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.sn-kv-v { font-size: 13.5px; font-weight: 700; color: #181613; overflow-wrap: anywhere; line-height: 1.4; }
.sn-demo-link {
  border: none; background: transparent; color: rgba(247, 243, 235, 0.72);
  font-size: 12px; font-weight: 500; cursor: pointer; padding: 4px 10px; border-radius: 999px;
  display: inline-flex; align-items: center; gap: 5px;
  transition: color 0.15s ease, background 0.15s ease;
}
.sn-demo-link:active { background: rgba(255, 255, 255, 0.1); color: #fff; }

/* ==================== Local Privacy Personal Vault (本地资料袋 · 授权秒填) ==================== */
.vault-entry-card {
  width: 100%; border: 1px solid #2b2723;
  background: linear-gradient(135deg, #211f1c 0%, #161513 100%);
  color: #f7f3eb; border-radius: 16px; padding: 13px 15px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  text-align: left; cursor: pointer;
  box-shadow: 0 12px 28px -16px rgba(20, 19, 18, 0.45);
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease;
}
.vault-entry-card:active { transform: scale(0.985); }
.vault-entry-left { display: flex; align-items: center; gap: 11px; min-width: 0; }
.vault-icon-badge {
  width: 36px; height: 36px; border-radius: 11px; flex-shrink: 0;
  background: rgba(245, 239, 228, 0.12); border: 1px solid rgba(245, 239, 228, 0.2);
  display: grid; place-items: center; color: #f5efe4;
}
.vault-entry-title { font-size: 13.5px; font-weight: 700; color: #faf6ee; line-height: 1.3; }
.vault-entry-sub { font-size: 11.5px; color: rgba(247, 243, 235, 0.66); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vault-entry-cta {
  flex-shrink: 0; padding: 6px 12px; border-radius: 999px;
  background: #f5efe4; color: #161513; font-size: 12px; font-weight: 700;
  display: inline-flex; align-items: center; gap: 4px;
}

.vault-diff-list {
  display: flex; flex-direction: column; gap: 6px;
  max-height: min(310px, 42vh); overflow-y: auto; padding-right: 2px;
}
.vault-diff-row {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  min-height: 44px; padding: 9px 12px; border-radius: 12px;
  border: 1px solid #e6e0d4; background: #fffdf9; cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.vault-diff-row.checked { border-color: rgba(13, 110, 82, 0.38); background: #f4faf7; }
.vault-diff-row input { width: 17px; height: 17px; accent-color: #0d6e52; flex-shrink: 0; }
.vault-diff-k { font-size: 12px; color: #78716c; }
.vault-diff-v { font-size: 13.5px; font-weight: 600; color: #181613; font-variant-numeric: tabular-nums; }
.vault-delta-banner {
  padding: 10px 12px; border-radius: 12px;
  background: #f6f2e9; border: 1px dashed #d5cdc0;
  font-size: 12.5px; color: #44403c; line-height: 1.5;
}
.vault-save-card {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 14px; border-radius: 14px;
  background: #f4faf7; border: 1px solid rgba(13, 110, 82, 0.28);
  font-size: 12.5px; color: #0d6e52;
}

/* ==================== Physical Editorial Seal (落款印章) ==================== */
.lp-editorial-seal {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 12px; border-radius: 8px;
  border: 1.5px solid #b91c1c; color: #b91c1c; background: rgba(185, 28, 28, 0.045);
  font-family: "Songti SC", "Noto Serif SC", Georgia, serif;
  font-size: 12.5px; font-weight: 700; letter-spacing: 0.08em;
  transform: rotate(-3deg);
  animation: apfSealStamp 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfSealStamp {
  0% { opacity: 0; transform: scale(1.28) rotate(-9deg); }
  70% { opacity: 1; transform: scale(0.96) rotate(-2.5deg); }
  100% { opacity: 1; transform: scale(1) rotate(-3deg); }
}

/* ==================== Scoped Multiplayer Relay Micro-Card (多人 5 秒接力) ==================== */
.relay-card {
  border: 1px solid rgba(13, 110, 82, 0.28); background: #f6fbf8;
  border-radius: 16px; padding: 13px 14px;
  display: flex; flex-direction: column; gap: 10px;
}
.relay-card-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 13px; font-weight: 700; color: #0d6e52;
}
.relay-card-desc { font-size: 12px; color: #4b5563; line-height: 1.5; }
.relay-card-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.relay-shield-bar {
  display: flex; align-items: flex-start; gap: 8px;
  padding: 10px 12px; border-radius: 12px;
  background: #edf7f2; border: 1px solid rgba(13, 110, 82, 0.24);
  font-size: 12px; color: #0d6e52; line-height: 1.48;
}

/* ==================== Compact Mobile vNext Header (No 4-Layer Stack!) ==================== */
.m-vnext-compact {
  flex-shrink: 0; padding: 8px 14px 6px;
  background: rgba(248, 245, 238, 0.94); border-bottom: 1px solid #e6e0d4;
  display: flex; flex-direction: column; gap: 7px;
}
.m-vnext-compact-top {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  border: none; background: transparent; padding: 0; width: 100%; cursor: pointer; text-align: left;
}
.m-vnext-compact-segs { display: flex; gap: 4px; flex: 1; min-width: 0; }

/* ==================== Source Photo Cross-Check inside Single-Field Tray ==================== */
.tray-photo-ref {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 10px; border-radius: 12px;
  background: #f4f0e6; border: 1px solid #e2dbcd;
}
.tray-photo-thumb {
  width: 84px; height: 50px; border-radius: 7px; object-fit: cover;
  border: 1px solid rgba(28, 25, 23, 0.14); flex-shrink: 0; background: #fff;
}
.surf-group-label {
  font-size: 11.5px; font-weight: 700; color: var(--muted); letter-spacing: 0.04em;
  margin-top: 4px;
}

/* ==================== Scoped Multi-Skin, Brand Token & Density Layer ==================== */
.apf-cip-host .primary-btn,
.apf-cip-host .m-dock-send,
.apf-cip-host .m-dock-cta,
.apf-cip-host .brand-dot {
  background: var(--primary);
  color: var(--primary-ink);
  border-color: var(--primary);
}
.apf-cip-host .opt-pill {
  background: var(--surface);
  color: var(--ink-2);
  border-color: var(--line-strong);
  border-radius: var(--radius-md);
}
.apf-cip-host .opt-pill:hover {
  border-color: var(--primary);
  color: var(--ink);
}
.apf-cip-host .opt-pill.active,
.apf-cip-host .vn-chap-pill.active,
.apf-cip-host .view-seg-btn.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-ink);
}
.apf-cip-host .vn-chap-pill {
  background: var(--surface);
  border-color: var(--line);
  color: var(--ink-2);
}
.apf-cip-host .vn-chap-pill.active .vn-chap-badge {
  background: rgba(255, 255, 255, 0.22);
  color: var(--primary-ink);
}
.apf-cip-host .m-wallet-seg.active,
.apf-cip-host .progress-fill,
.apf-cip-host .vn-dossier-fill,
.apf-cip-host .lp-filament-fill {
  background: var(--primary);
}
.apf-cip-host .m-wallet-seg.done {
  background: var(--green-ink);
}
.apf-cip-host .text-input,
.apf-cip-host .apf-emb-input {
  background: var(--surface);
  color: var(--ink);
  border-color: var(--line-strong);
  border-radius: var(--radius-md);
}
.apf-cip-host .text-input:focus,
.apf-cip-host .apf-emb-input:focus {
  border-color: var(--primary);
}
.apf-cip-host .card,
.apf-cip-host .m-focus-card,
.apf-cip-host .vn-card,
.apf-cip-host .vn-dossier,
.apf-cip-host .modal-box,
.apf-cip-host .m-sheet {
  background: var(--surface);
  border-color: var(--line);
  border-radius: var(--radius-lg);
  color: var(--ink);
}
.apf-cip-host .apf-emb-bar,
.apf-cip-host .apf-emb-action-bar,
.apf-cip-host .vn-echo,
.apf-cip-host .flow-helper-strip {
  background: var(--surface-soft);
  border-color: var(--line);
  color: var(--ink-2);
  border-radius: var(--radius-md);
}
.apf-cip-host .vn-echo {
  border-left-color: var(--primary);
}
.apf-cip-host .vn-echo-head,
.apf-cip-host .vn-focus-title,
.apf-cip-host .lp-doc-title,
.apf-cip-host .lp-tray-title {
  color: var(--ink);
}
.apf-cip-host .vn-echo-detail,
.apf-cip-host .lp-doc-sub {
  color: var(--muted);
}
.apf-cip-host .lp-stationery,
.apf-cip-host .lp-mobile-sheet,
.apf-cip-host .lp-tray {
  background: var(--paper);
  border-color: var(--line);
  color: var(--ink);
  border-radius: var(--radius-lg);
}
.apf-cip-host .lp-para {
  font-family: var(--font-serif);
  color: var(--ink);
}
.apf-cip-host .lp-slot.verified {
  font-family: var(--font-serif);
  color: var(--ink);
  border-bottom-color: var(--line-strong);
}
.apf-cip-host .lp-slot.empty {
  background: var(--surface-soft);
  border-color: var(--line-strong);
  color: var(--muted);
}
.apf-cip-host .lp-slot.empty.focused {
  border-color: var(--primary);
  color: var(--ink);
}
.apf-cip-host .lp-editorial-seal {
  border-color: var(--seal);
  color: var(--seal);
  font-family: var(--font-serif);
}
.apf-cip-host .vault-entry-card {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-ink);
  border-radius: var(--radius-lg);
}
.apf-cip-host .vault-entry-title { color: var(--primary-ink); }
.apf-cip-host .vault-entry-sub { color: var(--primary-ink); opacity: 0.76; }
.apf-cip-host .vault-entry-cta {
  background: var(--primary-ink);
  color: var(--primary);
}
.apf-cip-host .vault-icon-badge {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.24);
  color: var(--primary-ink);
}
.apf-cip-host .m-fab,
.apf-cip-host .ghost-btn {
  background: var(--surface);
  border-color: var(--line-strong);
  color: var(--ink-2);
}
.apf-cip-host .m-fab:hover,
.apf-cip-host .ghost-btn:hover {
  border-color: var(--primary);
  color: var(--ink);
}

/* Compact Density Override */
.apf-cip-host.density-compact .card,
.apf-cip-host.density-compact .m-focus-card,
.apf-cip-host.density-compact .vn-card {
  padding: 13px;
}
.apf-cip-host.density-compact .field-stack { gap: 10px; }
.apf-cip-host.density-compact .text-input { padding: 7px 11px; font-size: 13.5px; }
.apf-cip-host.density-compact .opt-pill { padding: 6px 12px; font-size: 12.5px; }
.apf-cip-host.density-compact .vault-entry-card { padding: 10px 13px; }
.apf-cip-host.density-compact .lp-para { font-size: 16px; line-height: 1.95; }

/* Dark Obsidian Contrast Polish */
.apf-cip-host.theme-dark .topbar {
  background: rgba(18, 19, 22, 0.88);
}
.apf-cip-host.theme-dark .agree-row,
.apf-cip-host.theme-dark .vault-diff-row,
.apf-cip-host.theme-dark .vault-delta-banner,
.apf-cip-host.theme-dark .sn-kv-cell {
  background: var(--surface-soft);
  border-color: var(--line);
  color: var(--ink);
}
.apf-cip-host.theme-dark .vault-diff-v,
.apf-cip-host.theme-dark .sn-kv-v { color: var(--ink); }
.apf-cip-host.theme-dark .vault-diff-k,
.apf-cip-host.theme-dark .sn-kv-k { color: var(--muted); }
.apf-cip-host.theme-dark .sig-box {
  background: #f8fafc;
  border-color: var(--line-strong);
}
.apf-cip-host.theme-dark .sig-head {
  background: var(--surface-soft);
  color: var(--muted);
}
.apf-cip-host.theme-dark .m-wallet-seg { background: var(--line); }
.apf-cip-host.theme-dark .vn-dossier-ratio {
  background: var(--green-bg);
  color: var(--green-ink);
  border-color: var(--green-line);
}
.apf-cip-host.theme-dark .vault-icon-badge {
  background: rgba(18, 19, 22, 0.14);
  border-color: rgba(18, 19, 22, 0.22);
}
.apf-cip-host.theme-dark .lp-slot.hyp {
  background: var(--accent-soft);
  color: var(--accent);
}
.apf-cip-host.theme-dark .lp-whisper-shelf,
.apf-cip-host.theme-dark .lp-desktop-dock-inner,
.apf-cip-host.theme-dark .m-vnext-compact,
.apf-cip-host.theme-dark .m-dock {
  background: var(--surface);
  border-color: var(--line);
}
.apf-cip-host.theme-dark .lp-quick-pill,
.apf-cip-host.theme-dark .lp-starter-pill,
.apf-cip-host.theme-dark .m-dock-input,
.apf-cip-host.theme-dark .text-input,
.apf-cip-host.theme-dark .opt-pill,
.apf-cip-host.theme-dark .apf-emb-input,
.apf-cip-host.theme-dark .m-fab,
.apf-cip-host.theme-dark .ghost-btn,
.apf-cip-host.theme-dark .vn-chap-pill,
.apf-cip-host.theme-dark .m-touch-mini {
  background: var(--surface-soft);
  border-color: var(--line-strong);
  color: var(--ink);
}
.apf-cip-host.theme-dark .text-input:focus,
.apf-cip-host.theme-dark .apf-emb-input:focus {
  background: var(--surface);
  border-color: var(--primary);
  color: var(--ink);
}
.apf-cip-host.theme-dark .opt-pill.active,
.apf-cip-host.theme-dark .vn-chap-pill.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-ink);
}
.apf-cip-host.theme-dark .m-focus-card,
.apf-cip-host.theme-dark .m-sheet,
.apf-cip-host.theme-dark .apf-emb-bar,
.apf-cip-host.theme-dark .apf-emb-action-bar,
.apf-cip-host.theme-dark .vn-card,
.apf-cip-host.theme-dark .pipeline-strip {
  background: var(--surface);
  border-color: var(--line);
  color: var(--ink);
}
.apf-cip-host.theme-dark .vn-focus-title,
.apf-cip-host.theme-dark .vn-echo-head,
.apf-cip-host.theme-dark .vn-inline-hyp-v,
.apf-cip-host.theme-dark .vn-val-text,
.apf-cip-host.theme-dark .field-label {
  color: var(--ink);
}
.apf-cip-host.theme-dark .vn-echo,
.apf-cip-host.theme-dark .vn-inline-hyp {
  background: var(--surface-soft);
  border-color: var(--line-strong);
  color: var(--ink);
}
.apf-cip-host.theme-dark .source-tag,
.apf-cip-host.theme-dark .micro-src {
  background: var(--surface-soft);
  border: 1px solid var(--line);
  color: var(--muted);
}
.apf-cip-host.theme-dark .stepper {
  background: var(--surface-soft);
  border-color: var(--line-strong);
}
.apf-cip-host.theme-dark .step-btn {
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--line-strong);
}
.apf-cip-host.theme-dark .step-val {
  color: var(--ink);
}

/* ==================== Confidence-Tier Badges, Hypothesis Banner & Weak Suggestions ==================== */
.apf-tier-badge {
  display: inline-flex; align-items: center; gap: 3px;
  font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px;
  white-space: nowrap; vertical-align: middle;
}
.apf-tier-badge.verified {
  background: var(--green-bg, #ecf7f2); color: var(--green-ink, #0d6e52);
  border: 1px solid var(--green-line, rgba(13, 110, 82, 0.24));
}
.apf-tier-badge.hyp {
  background: var(--indigo-bg, #eef2ff); color: var(--indigo-ink, #4338ca);
  border: 1px solid var(--indigo-line, #c7d2fe);
}
.apf-tier-badge.weak {
  background: transparent; color: var(--muted);
  border: 1px dashed var(--line-strong);
}
.apf-tier-badge.conflict {
  background: #fffbeb; color: #b45309; border: 1px solid #fde68a;
}
.apf-emb-hyp-card {
  border-radius: var(--radius-md); padding: 11px 12px;
  background: var(--indigo-bg, #eef2ff); border: 1px solid var(--indigo-line, #c7d2fe);
  display: flex; flex-direction: column; gap: 8px;
}
.apf-emb-hyp-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12px; font-weight: 700; color: var(--indigo-ink, #4338ca);
}
.apf-emb-hyp-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding-top: 7px; border-top: 1px solid rgba(99, 102, 241, 0.16);
}
.apf-emb-hyp-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.apf-emb-hyp-main { font-size: 12.5px; color: var(--ink); line-height: 1.4; }
.apf-emb-hyp-reason { font-size: 11.5px; color: var(--muted); line-height: 1.35; }
.apf-emb-hyp-acts { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }

.apf-weak-strip {
  border-radius: var(--radius-md); padding: 10px 12px;
  background: var(--surface-soft); border: 1px dashed var(--line-strong);
  display: flex; flex-direction: column; gap: 7px;
}
.apf-weak-title { font-size: 11.5px; font-weight: 600; color: var(--muted); }
.apf-weak-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.apf-weak-pill {
  display: inline-flex; align-items: center; max-width: 100%;
  border-radius: 999px; border: 1px dashed var(--line-strong);
  background: var(--surface); overflow: hidden;
}
.apf-weak-accept {
  border: 0; background: transparent; color: var(--ink);
  font-size: 12px; padding: 5px 8px 5px 10px; cursor: pointer;
  max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.apf-weak-dismiss {
  border: 0; border-left: 1px dashed var(--line); background: transparent;
  color: var(--muted); font-size: 13px; padding: 5px 8px; cursor: pointer;
}
.apf-cip-host.theme-dark .apf-tier-badge.hyp {
  background: rgba(99, 102, 241, 0.16); color: #a5b4fc; border-color: rgba(129, 140, 248, 0.35);
}
.apf-cip-host.theme-dark .apf-tier-badge.conflict {
  background: rgba(245, 158, 11, 0.14); color: #fbbf24; border-color: rgba(245, 158, 11, 0.35);
}
.apf-cip-host.theme-dark .apf-emb-hyp-card {
  background: rgba(99, 102, 241, 0.1); border-color: rgba(129, 140, 248, 0.32);
}
.apf-cip-host.theme-dark .apf-emb-hyp-head { color: #a5b4fc; }
.apf-cip-host.theme-dark .apf-weak-strip {
  background: rgba(255, 255, 255, 0.03); border-color: rgba(255, 255, 255, 0.18);
}
.apf-cip-host.theme-dark .apf-weak-pill {
  background: var(--surface); border-color: rgba(255, 255, 255, 0.22);
}
.apf-cip-host.theme-dark .apf-embedded-wrap {
  background: var(--bg);
}
.apf-cip-host.theme-dark .relay-card,
.apf-cip-host.theme-dark .relay-shield-bar,
.apf-cip-host.theme-dark .vault-save-card {
  background: var(--green-bg);
  border-color: var(--green-line);
  color: var(--green-ink);
}

/* ==================== Mobile Ergonomics, Omnibar, Gestures & Spotlight ==================== */
.apf-input-wrap {
  position: relative; flex: 1; min-width: 0; display: flex; align-items: center;
}
.apf-input-wrap .text-input.has-clear { padding-right: 36px; }
.apf-input-clear {
  position: absolute; right: 6px; width: 26px; height: 26px; border-radius: 999px;
  border: none; background: var(--line); color: var(--ink-2);
  font-size: 15px; line-height: 1; cursor: pointer;
  display: grid; place-items: center;
  transition: transform 0.12s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.12s ease;
}
.apf-input-clear:active { transform: scale(0.9); }

.apf-quick-chips {
  display: flex; gap: 6px; overflow-x: auto; padding-top: 2px; scrollbar-width: none;
}
.apf-quick-chips::-webkit-scrollbar { display: none; }
.apf-quick-chip {
  flex-shrink: 0; border: 1px solid var(--line-strong); background: var(--surface-soft);
  color: var(--ink-2); border-radius: 999px; padding: 5px 11px;
  font-size: 12px; font-weight: 500; cursor: pointer; min-height: 30px;
  transition: transform 0.12s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.14s ease;
}
.apf-quick-chip:active { transform: scale(0.95); }
.apf-quick-chip.active { background: var(--primary); border-color: var(--primary); color: var(--primary-ink); }

.apf-smart-paste-bar {
  margin-top: 4px; padding: 8px 10px; border-radius: var(--radius-md);
  background: var(--accent-soft); border: 1px solid var(--indigo-line);
  color: var(--accent); font-size: 12px; font-weight: 600;
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
}
.apf-smart-paste-cta {
  border: none; background: var(--accent); color: #fff;
  border-radius: 999px; padding: 5px 11px; font-size: 12px; font-weight: 600; cursor: pointer;
}
.apf-smart-paste-close {
  border: none; background: transparent; color: var(--muted);
  font-size: 16px; line-height: 1; padding: 2px 5px; cursor: pointer;
}

/* Unified Mobile Omnibar Thumb Dock (Zero mode-switch cognitive load) */
.m-omni-pill {
  flex: 1; min-width: 0; min-height: 44px;
  display: flex; align-items: center; gap: 6px;
  padding: 4px 5px 4px 14px; border-radius: 999px;
  background: var(--surface); border: 1px solid var(--line-strong);
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.m-omni-pill:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px rgba(24, 22, 19, 0.08);
}
.m-omni-input {
  flex: 1; min-width: 0; border: none; background: transparent; outline: none;
  font-size: 14.5px; color: var(--ink); padding: 4px 0;
}
.m-omni-input::placeholder { color: var(--muted); }
.m-omni-send {
  width: 34px; height: 34px; border-radius: 999px; border: none; flex-shrink: 0;
  background: var(--line); color: var(--ink-2);
  display: grid; place-items: center; cursor: pointer;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.16s ease, color 0.16s ease;
}
.m-omni-pill.has-text .m-omni-send,
.m-omni-pill:focus-within .m-omni-send {
  background: var(--primary); color: var(--primary-ink);
}
.m-omni-send:active { transform: scale(0.92); }
.m-omni-mic { flex-shrink: 0; touch-action: none; }

/* Draggable Sheet Grabber (96x32px hit target per iOS bottom-sheet physics) */
.m-sheet-grabber {
  position: relative; width: 96px; padding: 10px 0 6px; margin: -6px auto 0;
  display: flex; justify-content: center; cursor: grab; touch-action: none;
  flex-shrink: 0;
}
.m-sheet-grabber:active { cursor: grabbing; }
.m-sheet-grabber .m-sheet-handle { width: 40px; height: 4px; margin: 0; }
.m-sheet {
  padding-bottom: calc(18px + env(safe-area-inset-bottom) + var(--vv-kb, 0px));
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* Focus Card Horizontal Swipe & Thumb Footer */
.m-focus-card {
  touch-action: pan-y;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
.m-focus-foot {
  display: flex; flex-direction: column; gap: 10px;
  padding-top: 6px; margin-top: 2px;
  border-top: 1px dashed var(--line);
}
.m-focus-pager {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
}
.m-pager-link {
  border: none; background: transparent; color: var(--ink-2);
  font-size: 12.5px; font-weight: 600; padding: 6px 4px; min-height: 36px; cursor: pointer;
}
.m-pager-hint { font-size: 11.5px; color: var(--muted); font-variant-numeric: tabular-nums; }

/* Blur-Free Prose Active Spotlight Slot */
.lp-slot.active-spotlight {
  box-shadow: 0 0 0 2px var(--primary);
  background: var(--accent-soft);
  color: var(--ink);
  border-color: var(--primary);
}

/* Ready-to-Submit Green Confidence CTA */
.apf-cip-host .m-dock-cta.ready-green,
.apf-cip-host .primary-btn.ready-green {
  background: var(--green-ink);
  border-color: var(--green-ink);
  color: #ffffff;
}

/* Non-Colliding Mobile Toast (Floats cleanly right below 52px .m-nav, never covers title or bottom sheets!) */
.apf-cip-host.native-mobile .toast,
.apf-cip-host.mobile-preview .toast {
  top: calc(60px + env(safe-area-inset-top));
  bottom: auto;
  max-width: calc(100% - 28px);
}

/* ==================== Mobile Bottom-Pinned Input Dock & Zero-Scale Focus Guarantee ==================== */
@media (max-width: 820px) {
  .apf-cip-host.embedded-mode .apf-embedded-wrap {
    padding-bottom: calc(90px + env(safe-area-inset-bottom) + var(--vv-kb, 0px));
  }
  .apf-cip-host.embedded-mode .apf-emb-action-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: var(--vv-kb, 0px);
    z-index: 35;
    margin-top: 0;
    border-radius: 0;
    border-left: 0;
    border-right: 0;
    border-bottom: 0;
    padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
    background: var(--surface, #fffdf9);
    border-top: 1px solid var(--line-strong, rgba(24, 22, 19, 0.14));
    box-shadow: 0 -10px 28px -12px rgba(0, 0, 0, 0.28);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
  }
  .apf-cip-host.embedded-mode.theme-dark .apf-emb-action-bar {
    background: rgba(16, 18, 25, 0.96);
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 -12px 32px -10px rgba(0, 0, 0, 0.65);
  }
  .apf-cip-host.embedded-mode .apf-emb-input {
    height: 42px;
  }
}

/* Prevent iOS Safari / Mobile WebKit auto-zoom & scale shift on input focus (requires >= 16px computed font-size) */
@media (max-width: 820px), (pointer: coarse) {
  .apf-cip-host input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]),
  .apf-cip-host textarea,
  .apf-cip-host select,
  .apf-cip-host .text-input,
  .apf-cip-host.density-compact .text-input,
  .apf-cip-host .apf-emb-input,
  .apf-cip-host .m-omni-input,
  .apf-cip-host .m-dock-input,
  .apf-cip-host .m-dock-inline-input,
  .apf-cip-host .ambient-input {
    font-size: 16px !important;
    line-height: 1.4;
    transform: none !important;
  }
  .apf-cip-host input:focus,
  .apf-cip-host textarea:focus,
  .apf-cip-host select:focus,
  .apf-cip-host .m-focus-card:focus-within,
  .apf-cip-host .card:focus-within {
    transform: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .apf-cip-host *,
  .apf-cip-host *::before,
  .apf-cip-host *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
`;
function ensureCipStyles(doc) {
    const targetDoc = doc || (typeof document !== 'undefined' ? document : null);
    if (!targetDoc || targetDoc.getElementById('apf-cip-ui-styles'))
        return;
    const style = targetDoc.createElement('style');
    style.id = 'apf-cip-ui-styles';
    style.textContent = exports.CIP_UI_STYLES;
    targetDoc.head.appendChild(style);
}
