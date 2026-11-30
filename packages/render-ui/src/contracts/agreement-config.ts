/**
 * 协议控件配置契约（Stage A）。
 * 支持存量 `extra.nodeProps.true_value` / `false_value` 值映射与多协议 `agreements` / `agreementlist`。
 * 向后兼容红线：仅当 `extra.nodeProps` 显式存在 `true_value` 或 `false_value` 时才替换默认布尔值。
 */

export interface AgreementDocItem {
  title: string
  url?: string
  content?: string
}

export interface ResolvedAgreementConfig {
  hasCustomValues: boolean
  trueValue: unknown
  falseValue: unknown
  displayLabel: string
  agreements: AgreementDocItem[]
  hasAgreementLinks: boolean
}

function normalizeAgreementList(item: any): AgreementDocItem[] {
  const docs: AgreementDocItem[] = []
  const propsAgreements = item?.props?.agreements
  if (Array.isArray(propsAgreements)) {
    for (const entry of propsAgreements) {
      if (typeof entry === 'string' && entry.trim()) {
        docs.push({ title: entry.trim() })
      } else if (entry && typeof entry === 'object') {
        const title = String(entry.title || entry.name || entry.label || '').trim()
        if (title) {
          docs.push({
            title,
            url: entry.url || entry.link ? String(entry.url || entry.link) : undefined,
            content: entry.content ? String(entry.content) : undefined,
          })
        }
      }
    }
  }

  const nodeAgreements = item?.extra?.nodeProps?.agreementlist
  if (Array.isArray(nodeAgreements)) {
    for (const entry of nodeAgreements) {
      if (typeof entry === 'string' && entry.trim()) {
        docs.push({ title: entry.trim() })
      } else if (entry && typeof entry === 'object') {
        const title = String(entry.title || entry.name || entry.label || '').trim()
        if (title) {
          docs.push({
            title,
            url: entry.url || entry.link ? String(entry.url || entry.link) : undefined,
            content: entry.content ? String(entry.content) : undefined,
          })
        }
      }
    }
  } else if (typeof nodeAgreements === 'string' && nodeAgreements.trim() && docs.length === 0) {
    if (item?.props?.agreementLink && typeof item.props.agreementLink === 'string') {
      docs.push({ title: '相关服务协议', url: item.props.agreementLink })
    } else {
      docs.push({
        title: '相关服务协议',
        content: item?.label || item?.props?.guideText || '请阅读并同意相关服务协议。',
      })
    }
  }

  if (item?.props?.agreementLink && typeof item.props.agreementLink === 'string' && docs.length === 0) {
    docs.push({ title: '查看协议', url: item.props.agreementLink })
  }
  return docs
}

export function resolveAgreementConfig(
  item?: {
    key?: string
    label?: string
    props?: Record<string, any>
    extra?: { nodeProps?: Record<string, any> }
  } | null,
  options?: { defaultFalseValue?: unknown },
): ResolvedAgreementConfig {
  const nodeProps = item?.extra?.nodeProps || {}
  const hasTrue = Object.prototype.hasOwnProperty.call(nodeProps, 'true_value') && nodeProps.true_value !== undefined
  const hasFalse = Object.prototype.hasOwnProperty.call(nodeProps, 'false_value') && nodeProps.false_value !== undefined
  const hasCustomValues = hasTrue || hasFalse

  const trueValue = hasTrue ? nodeProps.true_value : true
  const fallbackFalse = options && 'defaultFalseValue' in options ? options.defaultFalseValue : false
  const falseValue = hasFalse ? nodeProps.false_value : fallbackFalse

  const agreements = normalizeAgreementList(item)
  const displayLabel =
    (item?.label && String(item.label).trim()) ||
    (item?.props?.guideText && String(item.props.guideText).trim()) ||
    '请阅读并同意相关协议'

  return {
    hasCustomValues,
    trueValue,
    falseValue,
    displayLabel,
    agreements,
    hasAgreementLinks: agreements.length > 0,
  }
}

export function isAgreementChecked(
  value: unknown,
  config: ResolvedAgreementConfig,
): boolean {
  if (config.hasCustomValues) {
    if (value === config.trueValue) return true
    if (
      config.trueValue != null &&
      value != null &&
      value !== '' &&
      String(value) === String(config.trueValue)
    ) {
      return true
    }
  }
  return value === true || value === 'true' || value === '1' || value === 1
}
