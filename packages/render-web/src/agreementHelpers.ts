/**
 * React Web 协议辅助模块（与 form-render-ui agreement-config 对齐）。
 */

export interface WebAgreementDocItem {
  title: string
  url?: string
  content?: string
}

export interface ResolvedWebAgreementConfig {
  hasCustomValues: boolean
  trueValue: unknown
  falseValue: unknown
  displayLabel: string
  agreements: WebAgreementDocItem[]
  hasAgreementLinks: boolean
}

export function resolveWebAgreementConfig(
  item?: {
    key?: string
    label?: string
    props?: Record<string, any>
    extra?: { nodeProps?: Record<string, any> }
  } | null,
): ResolvedWebAgreementConfig {
  const nodeProps = item?.extra?.nodeProps || {}
  const hasTrue =
    Object.prototype.hasOwnProperty.call(nodeProps, 'true_value') &&
    nodeProps.true_value !== undefined
  const hasFalse =
    Object.prototype.hasOwnProperty.call(nodeProps, 'false_value') &&
    nodeProps.false_value !== undefined
  const hasCustomValues = hasTrue || hasFalse

  const trueValue = hasTrue ? nodeProps.true_value : true
  const falseValue = hasFalse ? nodeProps.false_value : false

  const docs: WebAgreementDocItem[] = []
  if (Array.isArray(item?.props?.agreements)) {
    for (const entry of item!.props!.agreements) {
      if (typeof entry === 'string' && entry.trim()) docs.push({ title: entry.trim() })
      else if (entry && typeof entry === 'object') {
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
  const nodeList = nodeProps.agreementlist
  if (Array.isArray(nodeList)) {
    for (const entry of nodeList) {
      if (typeof entry === 'string' && entry.trim()) docs.push({ title: entry.trim() })
      else if (entry && typeof entry === 'object') {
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
  } else if (typeof nodeList === 'string' && nodeList.trim() && docs.length === 0) {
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

  const displayLabel =
    (item?.label && String(item.label).trim()) ||
    (item?.props?.guideText && String(item.props.guideText).trim()) ||
    '同意协议'

  return {
    hasCustomValues,
    trueValue,
    falseValue,
    displayLabel,
    agreements: docs,
    hasAgreementLinks: docs.length > 0,
  }
}

export function isWebAgreementChecked(
  value: unknown,
  config: ResolvedWebAgreementConfig,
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
