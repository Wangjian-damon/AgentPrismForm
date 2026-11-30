/**
 * 控件统一出参 — 对齐 miniapp `triggerEvent('change', detail)` / Vue `@change`。
 */
export interface ControlChangeDetail {
  value: unknown
  eventType?: string
  extraFields?: Record<string, unknown>
}

/** 规范化任意控件 change 载荷为 ControlChangeDetail */
export function normalizeControlChange(payload: unknown): ControlChangeDetail {
  if (payload !== null && typeof payload === 'object' && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>
    if ('value' in obj) {
      return {
        value: obj.value,
        ...(typeof obj.eventType === 'string' ? { eventType: obj.eventType } : {}),
        ...(obj.extraFields && typeof obj.extraFields === 'object' && !Array.isArray(obj.extraFields)
          ? { extraFields: obj.extraFields as Record<string, unknown> }
          : {}),
      }
    }
  }
  return { value: payload }
}
