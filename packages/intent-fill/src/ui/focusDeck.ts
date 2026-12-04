import type { CognitiveWorkbenchState, UiFieldView } from './transport'

export interface FocusChapter {
  id: string
  title: string
  fields: UiFieldView[]
  pendingFields: UiFieldView[]
  hypFields: UiFieldView[]
  filledCount: number
  totalCount: number
  isComplete: boolean
  hasPartialHint: boolean
  hasTouch: boolean
}

export interface ContextualEcho {
  headline: string
  detail: string
  prompt: string
}

export interface FocusDeckPlan {
  chapters: FocusChapter[]
  activeChapter: FocusChapter | null
  echo: ContextualEcho | null
  totalTracked: number
  settledCount: number
  pendingCount: number
  percent: number
}

function classifyMicroTopic(
  field: UiFieldView,
  groupKey: string,
  groupTitle: string,
  isEn = false,
): { id: string; title: string; order: number } {
  const k = `${field.key} ${field.label}`.toLowerCase()
  if (/(address|addr|city|province|house|housing|living|resid|居住|住址|常住|地址|住房|房)/.test(k) && !/(company|org|work|单位|公司|办公)/.test(k)) {
    return { id: 'topic_residence', title: isEn ? 'Residence' : '居住情况', order: 20 }
  }
  if (/(contact|emerg|urgent|紧急|联系人|亲属|关系)/.test(k)) {
    return { id: 'topic_contact', title: isEn ? 'Emergency Contact' : '紧急联系人', order: 50 }
  }
  if (/(work|emp|company|org|job|title|salary|income|career|industry|hire|onboard|工作|单位|公司|职业|岗位|入职|就业|收入|年薪)/.test(k)) {
    return { id: 'topic_work', title: isEn ? 'Organization' : '工作与单位', order: 40 }
  }
  if (/(phone|mobile|tel|email|mail|wechat|手机|电话|邮箱|微信)/.test(k) && !/(contact|emerg|紧急)/.test(k)) {
    return { id: 'topic_reach', title: isEn ? 'Contact' : '联系方式', order: 15 }
  }
  if (/(edu|degree|school|major|marri|marital|gender|sex|birth|age|nation|学历|学位|婚姻|性别|出生|民族)/.test(k)) {
    return { id: 'topic_background', title: isEn ? 'Background' : '个人背景', order: 30 }
  }
  if (/(name|idcard|id_card|id_no|identity|cert|姓名|身份证|证件)/.test(k) && !/(company|org|contact|单位|公司|联系)/.test(k)) {
    return { id: 'topic_identity', title: isEn ? 'Identity' : '基本身份', order: 10 }
  }
  if (/(bank|card|account|tax|uscc|license|invoice|amount|money|fee|银行|卡号|账号|税号|信用代码|执照|发票|金额|报销)/.test(k)) {
    return { id: `topic_grp_${groupKey || 'finance'}`, title: groupTitle || (isEn ? 'Billing' : '核心信息'), order: 35 }
  }
  return { id: `topic_grp_${groupKey || 'general'}`, title: groupTitle || (isEn ? 'Details' : '补充信息'), order: 45 }
}

function isFieldSettled(f: UiFieldView): boolean {
  if (f.errMsg) return false
  if (f.tier === 'conflict') return false
  if (f.tier === 'verified') return true
  if (f.tier === 'hypothesis') return false
  return Boolean(f.displayValue && f.displayValue.trim().length > 0)
}

function isFieldActionableInFocus(
  f: UiFieldView,
  missingKeys: Set<string>,
  errorKeys: Set<string>,
  hypKeys: Set<string>,
): boolean {
  return errorKeys.has(f.key) || missingKeys.has(f.key) || hypKeys.has(f.key)
}

/**
 * 将任意 FormSchema 的当前状态实时组织成「小而美的单焦点主题卡（2~4 项/卡）」，
 * 优先承接用户刚刚提到的语义主题（例如刚说完“我住在珠海” → 立刻只聚焦“居住情况”2 项），
 * 彻底告别一上来甩出 11 个空白控件的“表单墙”。
 */
export function buildFocusDeckPlan(
  state: CognitiveWorkbenchState,
  opts: {
    selectedChapterId?: string | null
    recentTouchedKeys?: Set<string>
    lastUtterance?: string
  } = {},
): FocusDeckPlan {
  const d = state.directive
  const missingMap = new Map((d.missingExceptions || []).map((m) => [m.key, m]))
  const missingKeys = new Set(missingMap.keys())
  const errorKeys = new Set((d.validationErrors || []).map((e) => e.key))
  const hypKeys = new Set((d.pendingHypotheses || []).map((h) => h.key))
  const touched = opts.recentTouchedKeys || new Set<string>()

  const visibleFields: Array<{ field: UiFieldView; groupKey: string; groupTitle: string }> = []
  for (const grp of state.allGroups || []) {
    for (const f of grp.fields || []) {
      if (!f.visible || f.isSovereign) continue
      visibleFields.push({ field: f, groupKey: grp.key, groupTitle: grp.title || '' })
    }
  }

  const isEn = !/[\u4e00-\u9fff]/.test(
    `${state.scene?.title || ''} ${visibleFields.slice(0, 4).map((v) => v.field.label || '').join(' ')}`,
  )
  // 短表或字段 <= 5 时直接按原分组保留，避免过度拆碎
  const useSemanticSplit = visibleFields.length > 5
  const bucketMap = new Map<string, { id: string; title: string; order: number; fields: UiFieldView[] }>()

  for (const entry of visibleFields) {
    const topic = useSemanticSplit
      ? classifyMicroTopic(entry.field, entry.groupKey, entry.groupTitle, isEn)
      : { id: `topic_grp_${entry.groupKey || 'main'}`, title: entry.groupTitle || (isEn ? 'Details' : '信息确认'), order: 10 }
    let bucket = bucketMap.get(topic.id)
    if (!bucket) {
      bucket = { id: topic.id, title: topic.title, order: topic.order, fields: [] }
      bucketMap.set(topic.id, bucket)
    }
    bucket.fields.push(entry.field)
  }

  // 若单个章节仍有 > 4 个待办项，拆为 3~4 项的子步，保证每屏认知负荷恒低
  const rawBuckets = [...bucketMap.values()].sort((a, b) => a.order - b.order)
  const chapters: FocusChapter[] = []

  for (const b of rawBuckets) {
    const actionableAll = b.fields.filter((f) => isFieldActionableInFocus(f, missingKeys, errorKeys, hypKeys))
    if (b.fields.length <= 5 || actionableAll.length <= 4) {
      const pendingFields = b.fields.filter((f) => errorKeys.has(f.key) || missingKeys.has(f.key))
      const hypFields = b.fields.filter((f) => hypKeys.has(f.key))
      const filledCount = b.fields.filter((f) => isFieldSettled(f)).length
      const hasPartialHint = pendingFields.some((f) => Boolean(f.tier === 'empty' && f.claimReason))
      const hasTouch = b.fields.some((f) => touched.has(f.key))
      chapters.push({
        id: b.id,
        title: b.title,
        fields: b.fields,
        pendingFields,
        hypFields,
        filledCount,
        totalCount: b.fields.length,
        isComplete: pendingFields.length === 0 && hypFields.length === 0,
        hasPartialHint,
        hasTouch,
      })
    } else {
      const chunkSize = 3
      for (let i = 0; i < b.fields.length; i += chunkSize) {
        const sub = b.fields.slice(i, i + chunkSize)
        const partIdx = Math.floor(i / chunkSize) + 1
        const pendingFields = sub.filter((f) => errorKeys.has(f.key) || missingKeys.has(f.key))
        const hypFields = sub.filter((f) => hypKeys.has(f.key))
        const filledCount = sub.filter((f) => isFieldSettled(f)).length
        const hasPartialHint = pendingFields.some((f) => Boolean(f.tier === 'empty' && f.claimReason))
        const hasTouch = sub.some((f) => touched.has(f.key))
        chapters.push({
          id: `${b.id}_${partIdx}`,
          title: `${b.title} (${partIdx})`,
          fields: sub,
          pendingFields,
          hypFields,
          filledCount,
          totalCount: sub.length,
          isComplete: pendingFields.length === 0 && hypFields.length === 0,
          hasPartialHint,
          hasTouch,
        })
      }
    }
  }

  // 选择当前最符合上下文直觉的「单焦点章节」：
  // 1) 用户主动点选的未完成章节（或正在编辑的章节）
  // 2) 刚被用户这一句话触达且有待补/待确认项的章节（如“我住在珠海” -> 立刻聚焦“居住情况”！）
  // 3) 带部分预填提示（如城市反解析）的未完成章节
  // 4) 带待确认推演的章节
  // 5) 第一个未完成章节
  const incomplete = chapters.filter((c) => !c.isComplete)
  let activeChapter: FocusChapter | null = null

  if (opts.selectedChapterId) {
    const manual = chapters.find((c) => c.id === opts.selectedChapterId)
    if (manual && (!manual.isComplete || incomplete.length === 0)) {
      activeChapter = manual
    }
  }
  if (!activeChapter) {
    activeChapter =
      incomplete.find((c) => c.hasPartialHint && c.hasTouch) ||
      incomplete.find((c) => c.hasTouch && (c.hypFields.length > 0 || c.pendingFields.length > 0)) ||
      incomplete.find((c) => c.hasPartialHint) ||
      incomplete.find((c) => c.hypFields.length > 0) ||
      incomplete[0] ||
      null
  }

  // 计算温暖克制的“顾问上下文承接语”
  const echo = buildContextualEcho(state, activeChapter, touched, opts.lastUtterance || '')

  const trackedFields = visibleFields.map((v) => v.field).filter((f) => f.required || isFieldSettled(f) || hypKeys.has(f.key))
  const totalTracked = Math.max(1, trackedFields.length)
  const settledCount = trackedFields.filter((f) => isFieldSettled(f)).length
  const pendingCount = trackedFields.filter((f) => !isFieldSettled(f)).length
  const percent = Math.min(100, Math.round((settledCount / totalTracked) * 100))

  return {
    chapters,
    activeChapter,
    echo,
    totalTracked,
    settledCount,
    pendingCount,
    percent,
  }
}

function buildContextualEcho(
  state: CognitiveWorkbenchState,
  activeChapter: FocusChapter | null,
  touched: Set<string>,
  lastUtterance: string,
): ContextualEcho | null {
  if (!activeChapter) return null
  const allFields = (state.allGroups || []).flatMap((g) => g.fields || [])
  const byKey = new Map(allFields.map((f) => [f.key, f]))

  const isEn = !/[\u4e00-\u9fff]/.test(`${state.scene?.title || ''} ${allFields.slice(0, 3).map((f) => f.label).join(' ')}`)
  const nameField = allFields.find(
    (f) => f.tier === 'verified' && /(full_?name|applicant|user_?name|姓名)/i.test(`${f.key} ${f.label}`) && !/(contact|emerg|紧急)/.test(`${f.key} ${f.label}`),
  )
  const greeting = nameField?.displayValue
    ? isEn
      ? `Got it, ${nameField.displayValue}`
      : `收到，${nameField.displayValue}`
    : isEn
      ? 'Synced to live form'
      : '已为你同步至凭证'

  // 刚更新的事实或推演摘要
  const justVerified = [...touched]
    .map((k) => byKey.get(k))
    .filter((f): f is UiFieldView => Boolean(f && f.tier === 'verified' && f.displayValue))
  const justHyp = activeChapter.hypFields[0]
  const partialField = activeChapter.pendingFields.find((f) => f.tier === 'empty' && f.claimReason)

  if (partialField) {
    const hasHousingFollowup = activeChapter.pendingFields.some((f) => /(house|housing|居住状况)/i.test(`${f.key} ${f.label}`))
    return {
      headline: greeting,
      detail: partialField.claimReason,
      prompt: hasHousingFollowup
        ? '顺着确认这两件小事：补一下具体小区/街道门牌，并告诉我这套房的居住性质'
        : isEn
          ? `Complete ${activeChapter.title} to continue`
          : `顺着补充「${activeChapter.title}」，答完自动切到下一组`,
    }
  }

  if (justHyp) {
    const hypMeta = (state.directive.pendingHypotheses || []).find((h) => h.key === justHyp.key)
    const hypVal = hypMeta?.displayValue || justHyp.displayValue || String(hypMeta?.value ?? justHyp.value ?? '')
    const otherPending = activeChapter.pendingFields.map((f) => f.label)
    return {
      headline: greeting,
      detail: hypVal
        ? isEn
          ? `Suggested "${hypVal}" for ${justHyp.label} — review or confirm below.`
          : `已帮你把「${justHyp.label}」补齐为「${hypVal}」，凭证已实时同步`
        : isEn
          ? `Generated suggestion for ${justHyp.label} — please review.`
          : `已为你生成「${justHyp.label}」推演结果，请核对`,
      prompt:
        otherPending.length > 0
          ? isEn
            ? `Confirm below and pick ${otherPending.join(', ')} to continue`
            : `确认下方推演，再顺手选一下「${otherPending.join('、')}」即可自动切下一组`
          : isEn
            ? 'Confirm below to advance'
            : '核对下方推演无误点一下确认，立刻进入下一步',
    }
  }

  if (justVerified.length > 0) {
    const summaryLabels = justVerified.slice(0, 3).map((f) => `${f.label}（${f.maskedValue || f.displayValue}）`).join('、')
    return {
      headline: `${greeting}，已记下 ${justVerified.length} 项`,
      detail: summaryLabels + (justVerified.length > 3 ? ' 等' : ''),
      prompt: `接下来只看「${activeChapter.title}」这 ${activeChapter.pendingFields.length} 项，动嘴说或轻点都可以`,
    }
  }

  if (lastUtterance.trim()) {
    return {
      headline: greeting,
      detail: `已读完你的说明，凭证已实时同步`,
      prompt: `现在聚焦「${activeChapter.title}」，其余进度随时可看顶部/侧边凭证`,
    }
  }

  return {
    headline: `聚焦 · ${activeChapter.title}`,
    detail: `这一步只需处理 ${activeChapter.pendingFields.length + activeChapter.hypFields.length} 项，其他内容随时可以跨题直接口述或拖图补充`,
    prompt: '轻点选项或直接对着下方说话',
  }
}
