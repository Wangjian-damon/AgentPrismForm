/**
 * 控件统一出参 — 对齐 miniapp `triggerEvent('change', detail)` / Vue `@change`。
 */
export interface ControlChangeDetail {
    value: unknown;
    eventType?: string;
    extraFields?: Record<string, unknown>;
}
/** 规范化任意控件 change 载荷为 ControlChangeDetail */
export declare function normalizeControlChange(payload: unknown): ControlChangeDetail;
