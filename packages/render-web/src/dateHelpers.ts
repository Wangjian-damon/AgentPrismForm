/**
 * React Web 日期粒度辅助模块（与 form-render-ui date-config 对齐）。
 */

export type WebDateGranularity = 'year' | 'month' | 'day'

export interface ResolvedWebDateGranularity {
  granularity: WebDateGranularity
  format: 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD'
  placeholder: string
}

export function resolveWebDateGranularity(
  item?: {
    key?: string
    placeholder?: string
    props?: Record<string, any>
    extra?: { nodeProps?: Record<string, any> }
  } | null,
): ResolvedWebDateGranularity {
  const raw = String(item?.props?.fields || item?.extra?.nodeProps?.fields || '')
    .trim()
    .toLowerCase()
  if (raw === 'year') {
    return {
      granularity: 'year',
      format: 'YYYY',
      placeholder: item?.placeholder || '请选择年份',
    }
  }
  if (raw === 'month') {
    return {
      granularity: 'month',
      format: 'YYYY-MM',
      placeholder: item?.placeholder || '请选择年月',
    }
  }
  return {
    granularity: 'day',
    format: 'YYYY-MM-DD',
    placeholder: item?.placeholder || '请选择日期',
  }
}
