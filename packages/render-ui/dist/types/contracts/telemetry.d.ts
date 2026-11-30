/**
 * 阶段四（P4）零侵入表单转化埋点观测契约（FormTelemetryHook）。
 * 业务方只需传入 onTelemetry 回调，即可自动采集字段停留时长、报错 TOP 榜、分步转化与提交拦截节点。
 */
export type FormTelemetryEventType = 'field_focus' | 'field_blur' | 'field_change' | 'field_error' | 'step_change' | 'submit_blocked' | 'submit_passed';
export interface FormTelemetryEvent {
    type: FormTelemetryEventType;
    timestamp: number;
    fieldKey?: string;
    fieldType?: string;
    durationMs?: number;
    errorMessage?: string;
    stepIndex?: number;
    stepCount?: number;
    blockedKeys?: string[];
}
export type FormTelemetryHandler = (event: FormTelemetryEvent) => void;
export interface FieldTelemetryStats {
    fieldKey: string;
    focusCount: number;
    totalDwellMs: number;
    errorCount: number;
    lastError?: string;
}
export interface FormTelemetrySummary {
    totalEvents: number;
    submitBlockedCount: number;
    submitPassedCount: number;
    stepChanges: number;
    topErrorFields: FieldTelemetryStats[];
    byField: Record<string, FieldTelemetryStats>;
}
export declare function createFormTelemetryCollector(): {
    events: FormTelemetryEvent[];
    record: FormTelemetryHandler;
    getSummary: () => FormTelemetrySummary;
    clear: () => void;
};
