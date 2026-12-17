// ═══════════════════════════════════════════════════════════════
// Standard JSON Schema (Draft-07 / 2019-09 / 2020-12 / Zod v4) -> FormSchema 适配器
// 零第三方依赖、确定性转换，让全球任意 JSON Schema / OpenAPI / Zod 模型一行接入 AgentPrismForm
// ═══════════════════════════════════════════════════════════════

import type {
  FieldFormRule,
  FieldRelation,
  FormControlType,
  FormGroup,
  FormItem,
  FormSchema,
  OptionItem,
} from '@agentprismform/core'

export interface StandardJsonSchema {
  $schema?: string
  $id?: string
  $ref?: string
  $defs?: Record<string, StandardJsonSchema>
  definitions?: Record<string, StandardJsonSchema>
  title?: string
  description?: string
  type?: string | string[]
  format?: string
  properties?: Record<string, StandardJsonSchema>
  required?: string[]
  enum?: unknown[]
  const?: unknown
  oneOf?: StandardJsonSchema[]
  anyOf?: StandardJsonSchema[]
  allOf?: StandardJsonSchema[]
  items?: StandardJsonSchema
  default?: unknown
  examples?: unknown[]
  minLength?: number
  maxLength?: number
  pattern?: string
  minimum?: number
  maximum?: number
  exclusiveMinimum?: number
  exclusiveMaximum?: number
  multipleOf?: number
  minItems?: number
  maxItems?: number
  readOnly?: boolean
  if?: StandardJsonSchema
  then?: StandardJsonSchema
  else?: StandardJsonSchema
  /** 可选 AgentPrismForm 扩展提示（标准 JSON Schema 允许任意 x-* 关键字） */
  'x-prism-type'?: FormControlType
  'x-control'?: FormControlType
  'x-prism-placeholder'?: string
  'x-prism-help'?: string
  'x-prism-multiline'?: boolean
  'x-prism-group'?: string
  [key: string]: unknown
}

export interface FromJsonSchemaOptions {
  /** 验证提示与占位文案语言；缺省时根据 Schema 文本自动识别 zh-CN / en-US */
  locale?: 'en-US' | 'zh-CN'
  /** 指定生成的 storageKey（默认由 $id 或 title 派生） */
  storageKey?: string
  /** 默认分组标题（仅当根节点存在直接标量字段时使用） */
  defaultGroupTitle?: string
  /** 单选选项超过该阈值时自动切换为下拉 select（默认 5） */
  radioMaxOptions?: number
  /** 显式版本号（默认 '1.0.0'） */
  version?: string
}

const VALID_PRISM_TYPES = new Set<FormControlType>([
  'input',
  'textarea',
  'number',
  'idcard',
  'phone',
  'bankCard',
  'search',
  'select',
  'cascader',
  'address',
  'address5',
  'addressPinyin',
  'date',
  'dateRange',
  'verifyCode',
  'imageUpload',
  'fileUpload',
  'slider',
  'switch',
  'radioGroup',
  'checkboxGroup',
  'stepper',
  'rate',
  'agreement',
  'signature',
  'task',
  'custom',
  'list',
])

const CJK_RE = /[\u4e00-\u9fff]/
const EMAIL_REGEX = '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$'
const URL_REGEX = '^https?:\\/\\/\\S+$'
const PHONE_INTL_REGEX = '^(\\+?\\d[\\d\\s-]{6,16}|1[3-9]\\d{9})$'

/** 判断输入对象是否为标准 JSON Schema（而非原生 FormSchema） */
export function isJsonSchema(input: unknown): input is StandardJsonSchema {
  if (!input || typeof input !== 'object') return false
  const obj = input as Record<string, unknown>
  if (Array.isArray(obj.groups)) return false
  if (typeof obj.$schema === 'string') return true
  if (obj.properties && typeof obj.properties === 'object' && !Array.isArray(obj.properties)) {
    return true
  }
  return obj.type === 'object' && Boolean(obj.properties)
}

function detectLocale(schema: StandardJsonSchema, explicit?: 'en-US' | 'zh-CN'): 'en-US' | 'zh-CN' {
  if (explicit) return explicit
  const sampleParts: string[] = []
  if (schema.title) sampleParts.push(schema.title)
  if (schema.description) sampleParts.push(schema.description)
  if (schema.properties) {
    for (const [k, prop] of Object.entries(schema.properties)) {
      sampleParts.push(k)
      if (prop?.title) sampleParts.push(prop.title)
      if (prop?.description) sampleParts.push(prop.description)
    }
  }
  return CJK_RE.test(sampleParts.join(' ')) ? 'zh-CN' : 'en-US'
}

function humanizeKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function slugifyStorageKey(raw?: string): string {
  const clean = String(raw || '')
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return clean ? `apf_${clean.slice(0, 48)}` : 'apf_json_schema_form'
}

function resolveRef(
  node: StandardJsonSchema,
  root: StandardJsonSchema,
  visited = new Set<string>(),
): StandardJsonSchema {
  if (!node || typeof node !== 'object') return node
  if (!node.$ref || typeof node.$ref !== 'string' || !node.$ref.startsWith('#/')) {
    return unwrapNullable(node, root, visited)
  }
  const ref = node.$ref
  if (visited.has(ref)) return node
  visited.add(ref)
  const segments = ref
    .slice(2)
    .split('/')
    .map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'))
  let cur: unknown = root
  for (const seg of segments) {
    if (cur && typeof cur === 'object' && seg in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[seg]
    } else {
      cur = undefined
      break
    }
  }
  if (!cur || typeof cur !== 'object') return node
  const resolved = resolveRef(cur as StandardJsonSchema, root, visited)
  const { $ref: _ignored, ...rest } = node
  return unwrapNullable({ ...resolved, ...rest }, root, visited)
}

function unwrapNullable(
  node: StandardJsonSchema,
  root: StandardJsonSchema,
  visited: Set<string>,
): StandardJsonSchema {
  if (Array.isArray(node.type)) {
    const nonNull = node.type.filter((t) => t !== 'null')
    if (nonNull.length === 1) {
      return { ...node, type: nonNull[0] }
    }
  }
  if (Array.isArray(node.anyOf) && node.anyOf.length === 2) {
    const nonNullBranch = node.anyOf.find((b) => b && b.type !== 'null')
    const hasNull = node.anyOf.some((b) => b && b.type === 'null')
    if (hasNull && nonNullBranch) {
      const resolved = resolveRef(nonNullBranch, root, new Set(visited))
      const { anyOf: _ignored, ...outer } = node
      return { ...resolved, ...outer }
    }
  }
  if (Array.isArray(node.allOf) && node.allOf.length > 0) {
    let merged: StandardJsonSchema = {}
    for (const part of node.allOf) {
      const r = resolveRef(part, root, new Set(visited))
      merged = {
        ...merged,
        ...r,
        properties: { ...(merged.properties || {}), ...(r.properties || {}) },
        required: [...new Set([...(merged.required || []), ...(r.required || [])])],
      }
    }
    const { allOf: _ignored, ...outer } = node
    return { ...merged, ...outer }
  }
  return node
}

function extractOptions(prop: StandardJsonSchema): OptionItem[] | null {
  if (Array.isArray(prop.enum) && prop.enum.length > 0) {
    return prop.enum
      .filter((v) => v !== null && v !== undefined)
      .map((v) => {
        const str = String(v)
        return { code: str, name: str }
      })
  }
  const branches = Array.isArray(prop.oneOf)
    ? prop.oneOf
    : Array.isArray(prop.anyOf) && prop.anyOf.every((b) => b && ('const' in b || Array.isArray(b.enum)))
      ? prop.anyOf
      : null
  if (branches && branches.length > 0) {
    const opts: OptionItem[] = []
    for (const b of branches) {
      if (b.const !== undefined && b.const !== null) {
        opts.push({ code: String(b.const), name: b.title ? String(b.title) : String(b.const) })
      } else if (Array.isArray(b.enum) && b.enum.length === 1 && b.enum[0] != null) {
        const val = String(b.enum[0])
        opts.push({ code: val, name: b.title ? String(b.title) : val })
      }
    }
    if (opts.length > 0) return opts
  }
  return null
}

function normalizePrimaryType(type: string | string[] | undefined): string {
  if (typeof type === 'string') return type
  if (Array.isArray(type)) {
    const first = type.find((t) => t !== 'null')
    return first || 'string'
  }
  return ''
}

function convertPropertyToItem(
  key: string,
  rawProp: StandardJsonSchema,
  required: boolean,
  root: StandardJsonSchema,
  locale: 'en-US' | 'zh-CN',
  radioMaxOptions: number,
): FormItem {
  const prop = resolveRef(rawProp, root)
  const isZh = locale === 'zh-CN'
  const label = prop.title ? String(prop.title) : humanizeKey(key)
  const explicitControl = prop['x-prism-type'] || prop['x-control']
  const primaryType = normalizePrimaryType(prop.type)
  const format = typeof prop.format === 'string' ? prop.format.toLowerCase() : ''

  const rules: FieldFormRule[] = []
  if (required) {
    rules.push({
      type: 'required',
      message: isZh ? `请填写${label}` : `${label} is required`,
    })
  }

  let controlType: FormControlType = 'input'
  let valueType: FormItem['valueType'] = 'string'
  let initOptions: OptionItem[] | undefined
  let subItems: FormItem[] | undefined
  let listMeta: FormItem['listMeta'] | undefined
  const props: Record<string, unknown> = {}

  const directOptions = extractOptions(prop)

  if (explicitControl && VALID_PRISM_TYPES.has(explicitControl)) {
    controlType = explicitControl
    if (directOptions) initOptions = directOptions
    if (controlType === 'switch' || controlType === 'agreement') valueType = 'boolean'
    else if (controlType === 'number' || controlType === 'stepper' || controlType === 'slider' || controlType === 'rate') {
      valueType = 'number'
    } else if (controlType === 'checkboxGroup' || controlType === 'list') {
      valueType = 'array'
    }
  } else if (directOptions) {
    initOptions = directOptions
    controlType = directOptions.length <= radioMaxOptions ? 'radioGroup' : 'select'
    if (controlType === 'select') props.isSingle = true
    valueType = primaryType === 'number' || primaryType === 'integer' ? 'number' : 'string'
  } else if (primaryType === 'boolean') {
    controlType = 'switch'
    valueType = 'boolean'
    props.activeText = isZh ? '是' : 'Yes'
    props.inactiveText = isZh ? '否' : 'No'
  } else if (primaryType === 'integer' || primaryType === 'number') {
    valueType = 'number'
    const min = typeof prop.minimum === 'number' ? prop.minimum : undefined
    const max = typeof prop.maximum === 'number' ? prop.maximum : undefined
    if (primaryType === 'integer' && min !== undefined && max !== undefined && max - min <= 20) {
      controlType = 'stepper'
      props.min = min
      props.max = max
      props.step = typeof prop.multipleOf === 'number' ? prop.multipleOf : 1
    } else {
      controlType = 'number'
      props.keyboardType = primaryType === 'integer' ? 'number' : 'digit'
    }
    if (min !== undefined) {
      rules.push({
        type: 'logic',
        logic: `num(value) >= ${min}`,
        message: isZh ? `${label}不能小于 ${min}` : `${label} must be at least ${min}`,
      })
    }
    if (typeof prop.exclusiveMinimum === 'number') {
      rules.push({
        type: 'logic',
        logic: `num(value) > ${prop.exclusiveMinimum}`,
        message: isZh
          ? `${label}必须大于 ${prop.exclusiveMinimum}`
          : `${label} must be greater than ${prop.exclusiveMinimum}`,
      })
    }
    if (max !== undefined) {
      rules.push({
        type: 'logic',
        logic: `num(value) <= ${max}`,
        message: isZh ? `${label}不能大于 ${max}` : `${label} must be at most ${max}`,
      })
    }
    if (typeof prop.exclusiveMaximum === 'number') {
      rules.push({
        type: 'logic',
        logic: `num(value) < ${prop.exclusiveMaximum}`,
        message: isZh
          ? `${label}必须小于 ${prop.exclusiveMaximum}`
          : `${label} must be less than ${prop.exclusiveMaximum}`,
      })
    }
  } else if (primaryType === 'array') {
    valueType = 'array'
    const itemSchema = prop.items ? resolveRef(prop.items, root) : undefined
    const itemOpts = itemSchema ? extractOptions(itemSchema) : null
    if (itemOpts) {
      controlType = 'checkboxGroup'
      initOptions = itemOpts
      if (typeof prop.maxItems === 'number') props.maxSelect = prop.maxItems
    } else if (itemSchema && itemSchema.properties) {
      controlType = 'list'
      const itemRequired = new Set(itemSchema.required || [])
      subItems = Object.entries(itemSchema.properties).map(([subKey, subProp]) =>
        convertPropertyToItem(subKey, subProp, itemRequired.has(subKey), root, locale, radioMaxOptions),
      )
      listMeta = {
        minItems: typeof prop.minItems === 'number' ? prop.minItems : required ? 1 : 0,
        ...(typeof prop.maxItems === 'number' ? { maxItems: prop.maxItems } : {}),
        addButtonText: isZh ? `+ 添加${label}` : `+ Add ${label}`,
        removable: true,
      }
    } else {
      controlType = 'textarea'
      valueType = 'string'
    }
  } else {
    // string 或默认类型
    if (format === 'date' || format === 'date-time') {
      controlType = 'date'
      props.dateFormat = 'YYYY-MM-DD'
    } else if (format === 'tel' || format === 'phone' || /^(mobile|phone|tel|cellphone)$/i.test(key)) {
      controlType = 'phone'
      props.allowInternational = !isZh
      if (!prop.pattern) {
        rules.push({
          type: 'regex',
          regex: isZh ? '^1[3-9]\\d{9}$' : PHONE_INTL_REGEX,
          message: isZh ? '请输入有效手机号' : 'Please enter a valid phone number',
        })
      }
    } else if (format === 'email' || /^e?mail$/i.test(key)) {
      controlType = 'input'
      if (!prop.pattern) {
        rules.push({
          type: 'regex',
          regex: EMAIL_REGEX,
          message: isZh ? '请输入有效邮箱地址' : 'Please enter a valid email address',
        })
      }
    } else if (format === 'uri' || format === 'url') {
      controlType = 'input'
      if (!prop.pattern) {
        rules.push({
          type: 'regex',
          regex: URL_REGEX,
          message: isZh ? '请输入以 http:// 或 https:// 开头的链接' : 'Please enter a valid http(s) URL',
        })
      }
    } else if (prop['x-prism-multiline'] || (typeof prop.maxLength === 'number' && prop.maxLength >= 200)) {
      controlType = 'textarea'
    } else {
      controlType = 'input'
    }

    if (typeof prop.maxLength === 'number') {
      props.maxlength = prop.maxLength
      rules.push({
        type: 'logic',
        logic: `len(str(value)) <= ${prop.maxLength}`,
        message: isZh
          ? `${label}不能超过 ${prop.maxLength} 个字符`
          : `${label} must be at most ${prop.maxLength} characters`,
      })
    }
    if (typeof prop.minLength === 'number') {
      props.minlength = prop.minLength
      rules.push({
        type: 'logic',
        logic: `len(str(value)) >= ${prop.minLength}`,
        message: isZh
          ? `${label}至少需要 ${prop.minLength} 个字符`
          : `${label} must be at least ${prop.minLength} characters`,
      })
    }
    if (typeof prop.pattern === 'string' && prop.pattern.length > 0) {
      rules.push({
        type: 'regex',
        regex: prop.pattern,
        message: isZh ? `${label}格式不正确` : `${label} format is invalid`,
      })
    }
  }

  const exampleVal = Array.isArray(prop.examples) && prop.examples.length > 0 ? String(prop.examples[0]) : ''
  const placeholder =
    prop['x-prism-placeholder'] ||
    (exampleVal ? (isZh ? `例如：${exampleVal}` : `e.g. ${exampleVal}`) : undefined) ||
    (controlType === 'input' || controlType === 'textarea' || controlType === 'number' || controlType === 'phone'
      ? isZh
        ? `请输入${label}`
        : `Enter ${label.toLowerCase()}`
      : controlType === 'select' || controlType === 'date'
        ? isZh
          ? `请选择${label}`
          : `Select ${label.toLowerCase()}`
        : undefined)

  const item: FormItem = {
    key,
    type: controlType,
    label,
    required: Boolean(required),
    ...(placeholder ? { placeholder } : {}),
    ...(prop['x-prism-help'] || prop.description
      ? { help: String(prop['x-prism-help'] || prop.description) }
      : {}),
    ...(prop.readOnly ? { readonly: true } : {}),
    ...(prop.default !== undefined ? { defaultValue: prop.default, defaultValueMode: 'literal' } : {}),
    valueType,
    ...(valueType === 'number' ? { emptyValuePolicy: 'preserve' as const } : {}),
    ...(rules.length > 0 ? { rules } : {}),
    ...(initOptions ? { initOptions } : {}),
    ...(subItems ? { subItems } : {}),
    ...(listMeta ? { listMeta } : {}),
    ...(Object.keys(props).length > 0 ? { props } : {}),
  }

  return item
}

function applyConditionalIfThen(schema: StandardJsonSchema, itemIndex: Map<string, FormItem>): void {
  const blocks: Array<{ ifSchema: StandardJsonSchema; thenSchema: StandardJsonSchema }> = []
  if (schema.if && schema.then) {
    blocks.push({ ifSchema: schema.if, thenSchema: schema.then })
  }
  if (Array.isArray(schema.allOf)) {
    for (const part of schema.allOf) {
      if (part && part.if && part.then) {
        blocks.push({ ifSchema: part.if, thenSchema: part.then })
      }
    }
  }

  for (const { ifSchema, thenSchema } of blocks) {
    const condProps = ifSchema.properties
    if (!condProps) continue
    const condEntries = Object.entries(condProps)
    if (condEntries.length !== 1) continue
    const [triggerKey, condRule] = condEntries[0]
    const triggerItem = itemIndex.get(triggerKey)
    if (!triggerItem) continue

    const targetKeys = new Set<string>([
      ...(Array.isArray(thenSchema.required) ? thenSchema.required : []),
      ...Object.keys(thenSchema.properties || {}),
    ])
    targetKeys.delete(triggerKey)
    if (targetKeys.size === 0) continue

    let logicExpr = ''
    if (condRule.const !== undefined) {
      if (condRule.const === true) logicExpr = 'bool(value)'
      else if (condRule.const === false) logicExpr = '!bool(value)'
      else logicExpr = `value === ${JSON.stringify(condRule.const)}`
    } else if (Array.isArray(condRule.enum) && condRule.enum.length > 0) {
      logicExpr = condRule.enum.map((v) => `value === ${JSON.stringify(v)}`).join(' || ')
    }
    if (!logicExpr) continue

    triggerItem.relations = triggerItem.relations || []
    triggerItem.initRelationsAtStart = true
    for (const targetKey of targetKeys) {
      const targetItem = itemIndex.get(targetKey)
      if (!targetItem) continue
      targetItem.visible = false
      const relation: FieldRelation = {
        target: targetKey,
        effect: 'visible',
        type: 'local',
        logic: logicExpr,
      }
      triggerItem.relations.push(relation)
    }
  }
}

/**
 * 将任意标准 JSON Schema (Draft-07 / 2019-09 / 2020-12 / Zod v4 `z.toJSONSchema()`)
 * 确定性转换为 AgentPrismForm 原生 `FormSchema`，直接驱动 FormCore、三端渲染与 Cognitive Intake。
 */
export function fromJsonSchema(
  input: StandardJsonSchema,
  options: FromJsonSchemaOptions = {},
): FormSchema {
  if (!input || typeof input !== 'object') {
    throw new Error('fromJsonSchema expects a JSON Schema object.')
  }
  const root = resolveRef(input, input)
  const locale = detectLocale(root, options.locale)
  const isZh = locale === 'zh-CN'
  const radioMaxOptions = options.radioMaxOptions ?? 5

  const properties = root.properties || {}
  const rootRequired = new Set(root.required || [])
  const groups: FormGroup[] = []
  const rootItems: FormItem[] = []
  const itemIndex = new Map<string, FormItem>()
  const usedKeys = new Set<string>()

  const uniqueKey = (preferred: string, fallbackPrefix: string): string => {
    if (!usedKeys.has(preferred)) {
      usedKeys.add(preferred)
      return preferred
    }
    const prefixed = `${fallbackPrefix}_${preferred}`
    usedKeys.add(prefixed)
    return prefixed
  }

  for (const [propKey, rawProp] of Object.entries(properties)) {
    const resolved = resolveRef(rawProp, root)
    const primaryType = normalizePrimaryType(resolved.type)

    // 嵌套 object 且含 properties -> 自动映射为独立 FormGroup 分区
    if (
      (primaryType === 'object' || (!primaryType && resolved.properties)) &&
      resolved.properties &&
      Object.keys(resolved.properties).length > 0 &&
      !resolved['x-prism-type'] &&
      !resolved['x-control']
    ) {
      const nestedRequired = new Set(resolved.required || [])
      const groupItems: FormItem[] = []
      for (const [childKey, childProp] of Object.entries(resolved.properties)) {
        const finalKey = uniqueKey(childKey, propKey)
        const item = convertPropertyToItem(
          finalKey,
          childProp,
          nestedRequired.has(childKey),
          root,
          locale,
          radioMaxOptions,
        )
        groupItems.push(item)
        itemIndex.set(finalKey, item)
      }
      groups.push({
        key: propKey,
        title: resolved.title ? String(resolved.title) : humanizeKey(propKey),
        ...(resolved.description ? { description: String(resolved.description) } : {}),
        items: groupItems,
      })
      continue
    }

    const finalKey = uniqueKey(propKey, 'field')
    const item = convertPropertyToItem(
      finalKey,
      resolved,
      rootRequired.has(propKey),
      root,
      locale,
      radioMaxOptions,
    )
    rootItems.push(item)
    itemIndex.set(finalKey, item)
  }

  if (rootItems.length > 0) {
    groups.unshift({
      key: 'main',
      title: options.defaultGroupTitle || (isZh ? '基础信息' : 'Details'),
      items: rootItems,
    })
  }

  applyConditionalIfThen(root, itemIndex)

  return {
    version: options.version || '1.0.0',
    title: root.title ? String(root.title) : isZh ? '未命名表单' : 'Untitled Form',
    ...(root.description ? { description: String(root.description) } : {}),
    storageKey: options.storageKey || slugifyStorageKey(root.$id || root.title),
    groups,
    apis: [],
  }
}

/** 通用入口：同时接受原生 FormSchema 或标准 JSON Schema（无缝双模兼容） */
export function ensureFormSchema(
  input: FormSchema | StandardJsonSchema,
  options?: FromJsonSchemaOptions,
): FormSchema {
  if (isJsonSchema(input)) {
    return fromJsonSchema(input, options)
  }
  return input as FormSchema
}
