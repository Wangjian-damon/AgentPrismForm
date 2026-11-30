/**
 * 日期粒度配置契约（Stage A）。
 * 识别存量 `props.fields` / `extra.nodeProps.fields`（如 `'year'` 参加工作年份、`'month'`、默认 `'day'`）。
 */

export type DateGranularity = 'year' | 'month' | 'day'

export interface ResolvedDateGranularity {
  granularity: DateGranularity
  tdMode: 'year' | 'month' | 'date'
  format: 'YYYY' | 'YYYY-MM' | 'YYYY-MM-DD'
  nativeFields: 'year' | 'month' | 'day'
  placeholder: string
}

export function resolveDateGranularity(
  item?: {
    key?: string
    placeholder?: string
    props?: Record<string, any>
    extra?: { nodeProps?: Record<string, any> }
  } | null,
): ResolvedDateGranularity {
  const rawFields = String(
    item?.props?.fields || item?.extra?.nodeProps?.fields || '',
  )
    .trim()
    .toLowerCase()

  if (rawFields === 'year') {
    return {
      granularity: 'year',
      tdMode: 'year',
      format: 'YYYY',
      nativeFields: 'year',
      placeholder: item?.placeholder || '请选择年份',
    }
  }
  if (rawFields === 'month') {
    return {
      granularity: 'month',
      tdMode: 'month',
      format: 'YYYY-MM',
      nativeFields: 'month',
      placeholder: item?.placeholder || '请选择年月',
    }
  }
  return {
    granularity: 'day',
    tdMode: 'date',
    format: 'YYYY-MM-DD',
    nativeFields: 'day',
    placeholder: item?.placeholder || '请选择日期',
  }
}
