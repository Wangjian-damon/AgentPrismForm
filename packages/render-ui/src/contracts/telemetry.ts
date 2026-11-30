/**
 * 阶段四（P4）零侵入表单转化埋点观测契约（FormTelemetryHook）。
 * 业务方只需传入 onTelemetry 回调，即可自动采集字段停留时长、报错 TOP 榜、分步转化与提交拦截节点。
 */

export type FormTelemetryEventType =
  | 'field_focus'
  | 'field_blur'
  | 'field_change'
  | 'field_error'
  | 'step_change'
  | 'submit_blocked'
  | 'submit_passed'

export interface FormTelemetryEvent {
  type: FormTelemetryEventType
  timestamp: number
  fieldKey?: string
  fieldType?: string
  durationMs?: number
  errorMessage?: string
  stepIndex?: number
  stepCount?: number
  blockedKeys?: string[]
}

export type FormTelemetryHandler = (event: FormTelemetryEvent) => void

export interface FieldTelemetryStats {
  fieldKey: string
  focusCount: number
  totalDwellMs: number
  errorCount: number
  lastError?: string
}

export interface FormTelemetrySummary {
  totalEvents: number
  submitBlockedCount: number
  submitPassedCount: number
  stepChanges: number
  topErrorFields: FieldTelemetryStats[]
  byField: Record<string, FieldTelemetryStats>
}

export function createFormTelemetryCollector() {
  const events: FormTelemetryEvent[] = []
  const byField: Record<string, FieldTelemetryStats> = {}
  let submitBlockedCount = 0
  let submitPassedCount = 0
  let stepChanges = 0

  const ensureField = (key: string): FieldTelemetryStats => {
    if (!byField[key]) {
      byField[key] = { fieldKey: key, focusCount: 0, totalDwellMs: 0, errorCount: 0 }
    }
    return byField[key]
  }

  const record: FormTelemetryHandler = (ev) => {
    events.push(ev)
    if (ev.fieldKey) {
      const st = ensureField(ev.fieldKey)
      if (ev.type === 'field_focus') st.focusCount += 1
      if (ev.type === 'field_blur' && typeof ev.durationMs === 'number' && ev.durationMs >= 0) {
        st.totalDwellMs += ev.durationMs
      }
      if (ev.type === 'field_error') {
        st.errorCount += 1
        if (ev.errorMessage) st.lastError = ev.errorMessage
      }
    }
    if (ev.type === 'step_change') stepChanges += 1
    if (ev.type === 'submit_blocked') submitBlockedCount += 1
    if (ev.type === 'submit_passed') submitPassedCount += 1
  }

  const getSummary = (): FormTelemetrySummary => {
    const topErrorFields = Object.values(byField)
      .filter((s) => s.errorCount > 0)
      .sort((a, b) => b.errorCount - a.errorCount)
      .slice(0, 5)
    return {
      totalEvents: events.length,
      submitBlockedCount,
      submitPassedCount,
      stepChanges,
      topErrorFields,
      byField: { ...byField },
    }
  }

  const clear = () => {
    events.length = 0
    for (const k of Object.keys(byField)) delete byField[k]
    submitBlockedCount = 0
    submitPassedCount = 0
    stepChanges = 0
  }

  return { events, record, getSummary, clear }
}
