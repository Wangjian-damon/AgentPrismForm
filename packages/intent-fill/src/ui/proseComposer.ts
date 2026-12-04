import type { CognitiveWorkbenchState, UiFieldView } from './transport'

export type ProseSegment =
  | { kind: 'text'; text: string }
  | { kind: 'slot'; field: UiFieldView; fallbackPlaceholder: string }

export interface ProseRelayHint {
  role: string
  buttonLabel: string
  keys: string[]
}

/**
 * 宿主自定义自然语言段落模板：支持使用 `{fieldKey}` 或 `{{fieldKey}}` 引用任意 FormSchema 字段，
 * 自动跳过当前条件隐藏字段；未在模板中提及的可见字段会自动安全兜底附加，绝不遗漏必填项。
 */
export interface ProseParagraphTemplate {
  id?: string
  label?: string
  template: string
  relayRole?: string
  relayLabel?: string
}

export interface ProseParagraph {
  id: string
  label?: string
  segments: ProseSegment[]
  relayHint?: ProseRelayHint
}

export interface ProseWhisperAction {
  kind: 'conflict' | 'hypothesis' | 'quick_pick' | 'partial_address' | 'signoff_ready' | 'none'
  field?: UiFieldView
  headline: string
  subtext?: string
  hypValue?: string
}

export interface LivingProseDocument {
  title: string
  subtitle: string
  paragraphs: ProseParagraph[]
  allSlots: UiFieldView[]
  focusedKey: string | null
  whisper: ProseWhisperAction
  settledCount: number
  totalTracked: number
  percent: number
}

function isSettled(f: UiFieldView): boolean {
  if (f.errMsg || f.tier === 'conflict' || f.tier === 'hypothesis') return false
  if (f.tier === 'verified') return true
  return Boolean(f.displayValue && f.displayValue.trim().length > 0)
}

function hasPartialHint(f: UiFieldView): boolean {
  return !isSettled(f) && f.tier === 'empty' && Boolean(f.claimReason && typeof f.value === 'string' && f.value.trim())
}

function buildPersonalCreditParagraphs(byKey: Map<string, UiFieldView>): ProseParagraph[] {
  const paragraphs: ProseParagraph[] = []
  const get = (...keys: string[]) => {
    for (const k of keys) {
      const f = byKey.get(k)
      if (f && f.visible && !f.isSovereign) return f
    }
    return null
  }

  // 第 1 段：自我介绍与居住（最高频、最自然的开场句）
  const p1: ProseSegment[] = []
  const nameF = get('full_name')
  const addrF = get('address')
  const houseF = get('houseStatus')
  if (nameF) {
    p1.push({ kind: 'text', text: '我是 ' }, { kind: 'slot', field: nameF, fallbackPlaceholder: '姓名' })
  }
  if (addrF) {
    p1.push({ kind: 'text', text: p1.length ? '，目前住在 ' : '目前住在 ' }, { kind: 'slot', field: addrF, fallbackPlaceholder: '常住地址' })
  }
  if (houseF) {
    p1.push({ kind: 'text', text: '，住房属于 ' }, { kind: 'slot', field: houseF, fallbackPlaceholder: '居住性质' })
  }
  if (p1.length) {
    p1.push({ kind: 'text', text: '。' })
    paragraphs.push({ id: 'p_intro', segments: p1 })
  }

  // 第 2 段：联系方式与个人背景
  const p2: ProseSegment[] = []
  const phoneF = get('mobile', 'phone')
  const emailF = get('email')
  const eduF = get('edu', 'education')
  const degF = get('edctDgr', 'degree')
  const marF = get('marriage')
  if (phoneF || emailF) {
    p2.push({ kind: 'text', text: '平时可通过手机 ' })
    if (phoneF) p2.push({ kind: 'slot', field: phoneF, fallbackPlaceholder: '11位手机号' })
    if (emailF) {
      p2.push({ kind: 'text', text: phoneF ? ' 或邮箱 ' : '邮箱 ' })
      p2.push({ kind: 'slot', field: emailF, fallbackPlaceholder: '常用邮箱' })
    }
    p2.push({ kind: 'text', text: ' 联系到我。' })
  }
  if (eduF || degF || marF) {
    if (eduF) {
      p2.push({ kind: 'text', text: '最高学历为 ' }, { kind: 'slot', field: eduF, fallbackPlaceholder: '最高学历' })
    }
    if (degF) {
      p2.push({ kind: 'text', text: eduF ? '（' : '学位为 ' }, { kind: 'slot', field: degF, fallbackPlaceholder: '学位' })
      if (eduF) p2.push({ kind: 'text', text: '）' })
    }
    if (marF) {
      p2.push({ kind: 'text', text: eduF || degF ? '，当前 ' : '当前 ' }, { kind: 'slot', field: marF, fallbackPlaceholder: '婚姻状况' })
    }
    p2.push({ kind: 'text', text: '。' })
  }
  if (p2.length) paragraphs.push({ id: 'p_profile', segments: p2 })

  // 第 3 段：工作与单位（随条件字段动态“长”出来！）
  const p3: ProseSegment[] = []
  const workF = get('work_status')
  const compF = get('company')
  const empTypeF = get('indiv_emp_type')
  const compAddrF = get('company_address')
  const startF = get('work_start_time')
  if (workF) {
    p3.push({ kind: 'text', text: '工作方面，当前为 ' }, { kind: 'slot', field: workF, fallbackPlaceholder: '就业状况' })
  }
  if (compF) {
    p3.push({ kind: 'text', text: p3.length ? '，现就职于 ' : '现就职于 ' }, { kind: 'slot', field: compF, fallbackPlaceholder: '单位名称' })
  }
  if (empTypeF) {
    p3.push({ kind: 'text', text: '（' }, { kind: 'slot', field: empTypeF, fallbackPlaceholder: '单位性质' }, { kind: 'text', text: '）' })
  }
  if (compAddrF) {
    p3.push({ kind: 'text', text: '，办公位于 ' }, { kind: 'slot', field: compAddrF, fallbackPlaceholder: '办公地址' })
  }
  if (startF) {
    p3.push({ kind: 'text', text: '，自 ' }, { kind: 'slot', field: startF, fallbackPlaceholder: '入职年份' }, { kind: 'text', text: ' 起任职' })
  }
  if (p3.length) {
    p3.push({ kind: 'text', text: '。' })
    const workKeys = p3.filter((s) => s.kind === 'slot').map((s) => (s as Extract<ProseSegment, { kind: 'slot' }>).field.key)
    const workUnfilled = workKeys.filter((k) => {
      const f = byKey.get(k)
      return f && !isSettled(f)
    })
    paragraphs.push({
      id: 'p_work',
      label: '工作与单位',
      segments: p3,
      relayHint:
        workUnfilled.length > 0 && workKeys.length > 1
          ? { role: '人事/同事', buttonLabel: '甩给同事补', keys: workUnfilled }
          : undefined,
    })
  }

  // 第 4 段：紧急联系人（若为配偶则自然长出配偶单位！）
  const p4: ProseSegment[] = []
  const relF = get('contact_type', 'contact_rel')
  const cNameF = get('contact_name')
  const cPhoneF = get('contact_mobile', 'contact_phone')
  const spouseCompF = get('spouse_company')
  if (relF || cNameF || cPhoneF) {
    p4.push({ kind: 'text', text: '如遇紧急情况，可联系我的 ' })
    if (relF) p4.push({ kind: 'slot', field: relF, fallbackPlaceholder: '与本人关系' })
    if (cNameF) {
      if (relF) p4.push({ kind: 'text', text: ' ' })
      p4.push({ kind: 'slot', field: cNameF, fallbackPlaceholder: '联系人姓名' })
    }
    if (cPhoneF) {
      p4.push({ kind: 'text', text: '，电话 ' }, { kind: 'slot', field: cPhoneF, fallbackPlaceholder: '联系人电话' })
    }
    if (spouseCompF) {
      p4.push({ kind: 'text', text: '（工作单位 ' }, { kind: 'slot', field: spouseCompF, fallbackPlaceholder: '配偶工作单位' }, { kind: 'text', text: '）' })
    }
    p4.push({ kind: 'text', text: '。' })
    const contactKeys = p4.filter((s) => s.kind === 'slot').map((s) => (s as Extract<ProseSegment, { kind: 'slot' }>).field.key)
    const contactUnfilled = contactKeys.filter((k) => {
      const f = byKey.get(k)
      return f && !isSettled(f)
    })
    paragraphs.push({
      id: 'p_contact',
      label: '紧急联系人',
      segments: p4,
      relayHint:
        contactUnfilled.length > 0
          ? { role: '紧急联系人', buttonLabel: '甩给 TA 补', keys: contactUnfilled }
          : undefined,
    })
  }

  // 兜底：若未来该场景新增了未列出的可见字段，也优雅追加为末段，绝不丢字段
  const placed = new Set(paragraphs.flatMap((p) => p.segments.filter((s) => s.kind === 'slot').map((s) => (s as any).field.key)))
  const extras = [...byKey.values()].filter((f) => f.visible && !f.isSovereign && !placed.has(f.key))
  if (extras.length > 0) {
    const segs: ProseSegment[] = [{ kind: 'text', text: '此外，' }]
    extras.forEach((f, idx) => {
      if (idx > 0) segs.push({ kind: 'text', text: '，' })
      segs.push({ kind: 'text', text: `${f.label}为 ` }, { kind: 'slot', field: f, fallbackPlaceholder: f.label })
    })
    segs.push({ kind: 'text', text: '。' })
    paragraphs.push({ id: 'p_extra', segments: segs })
  }

  return paragraphs
}

function buildTemplatedParagraphs(
  byKey: Map<string, UiFieldView>,
  templates: ProseParagraphTemplate[],
): ProseParagraph[] {
  const paragraphs: ProseParagraph[] = []
  const placed = new Set<string>()
  const tokenRe = /\{\{?\s*([a-zA-Z0-9_.-]+)\s*\}\}?/g

  templates.forEach((tpl, idx) => {
    const segs: ProseSegment[] = []
    const paraFields: UiFieldView[] = []
    let cursor = 0
    let match: RegExpExecArray | null
    tokenRe.lastIndex = 0
    while ((match = tokenRe.exec(tpl.template)) !== null) {
      const before = tpl.template.slice(cursor, match.index)
      const key = match[1]
      const field = byKey.get(key)
      if (field && field.visible && !field.isSovereign) {
        if (before) segs.push({ kind: 'text', text: before })
        segs.push({ kind: 'slot', field, fallbackPlaceholder: field.label })
        paraFields.push(field)
        placed.add(field.key)
      }
      cursor = match.index + match[0].length
    }
    const tail = tpl.template.slice(cursor)
    if (tail && paraFields.length > 0) segs.push({ kind: 'text', text: tail })
    if (paraFields.length > 0) {
      const unfilled = paraFields.filter((f) => !isSettled(f)).map((f) => f.key)
      paragraphs.push({
        id: tpl.id || `p_tpl_${idx}`,
        label: tpl.label,
        segments: segs,
        relayHint:
          tpl.relayRole && unfilled.length > 0
            ? { role: tpl.relayRole, buttonLabel: tpl.relayLabel || `甩给${tpl.relayRole}`, keys: unfilled }
            : undefined,
      })
    }
  })

  const extras = [...byKey.values()].filter((f) => f.visible && !f.isSovereign && !placed.has(f.key))
  if (extras.length > 0) {
    const segs: ProseSegment[] = [{ kind: 'text', text: '其余信息：' }]
    extras.forEach((f, idx) => {
      if (idx > 0) segs.push({ kind: 'text', text: '，' })
      segs.push({ kind: 'text', text: `${f.label}为 ` }, { kind: 'slot', field: f, fallbackPlaceholder: f.label })
    })
    segs.push({ kind: 'text', text: '。' })
    paragraphs.push({ id: 'p_tpl_extra', segments: segs })
  }

  return paragraphs
}

function isEnglishWorkbench(state: CognitiveWorkbenchState): boolean {
  const sample = [
    state.scene?.title || '',
    ...(state.allGroups || []).slice(0, 2).flatMap((g) => [g.title || '', ...(g.fields || []).slice(0, 4).map((f) => f.label || '')]),
  ].join(' ')
  return sample.trim().length > 0 && !/[\u4e00-\u9fff]/.test(sample)
}

function buildGenericSchemaParagraphs(state: CognitiveWorkbenchState): ProseParagraph[] {
  const isEn = isEnglishWorkbench(state)
  const paragraphs: ProseParagraph[] = []
  for (const grp of state.allGroups || []) {
    const visible = (grp.fields || []).filter((f) => f.visible && !f.isSovereign)
    if (visible.length === 0) continue
    const segs: ProseSegment[] = []
    if (grp.title) {
      if (isEn) {
        if (!/^(details|main|general)$/i.test(grp.title.trim())) {
          segs.push({ kind: 'text', text: `${grp.title} — ` })
        }
      } else {
        segs.push({ kind: 'text', text: `关于${grp.title.replace(/信息$|资料$/, '')}，` })
      }
    }
    visible.forEach((f, idx) => {
      if (idx > 0) segs.push({ kind: 'text', text: isEn ? ', ' : '，' })
      if (f.type === 'imageUpload' || f.type === 'fileUpload') {
        segs.push(
          { kind: 'text', text: isEn ? 'Attached ' : '已备材料 ' },
          { kind: 'slot', field: f, fallbackPlaceholder: isEn ? `Upload ${f.label}` : `上传${f.label}` },
        )
      } else {
        segs.push(
          { kind: 'text', text: isEn ? `${f.label} is ` : `${f.label}为 ` },
          { kind: 'slot', field: f, fallbackPlaceholder: f.label },
        )
      }
    })
    segs.push({ kind: 'text', text: isEn ? '.' : '。' })
    const unfilled = visible.filter((f) => !isSettled(f)).map((f) => f.key)
    paragraphs.push({
      id: `p_grp_${grp.key}`,
      label: grp.title || undefined,
      segments: segs,
      relayHint:
        !isEn && unfilled.length > 0 && /财务|开户|对公|报销|同事|单位|联系人/.test(grp.title || '')
          ? { role: '协作同事', buttonLabel: '甩给同事补', keys: unfilled }
          : undefined,
    })
  }
  return paragraphs
}

export function findNextUnfilledSlot(
  doc: LivingProseDocument,
  state: CognitiveWorkbenchState,
  afterKey: string,
): UiFieldView | null {
  const d = state.directive
  const missingKeys = new Set((d.missingExceptions || []).map((m) => m.key))
  const errKeys = new Set((d.validationErrors || []).map((e) => e.key))
  const hypKeys = new Set((d.pendingHypotheses || []).map((h) => h.key))
  const needsAttention = (f: UiFieldView) =>
    missingKeys.has(f.key) || errKeys.has(f.key) || hypKeys.has(f.key) || f.tier === 'conflict' || hasPartialHint(f)

  const slots = doc.allSlots
  const idx = slots.findIndex((s) => s.key === afterKey)
  if (idx >= 0) {
    for (let i = idx + 1; i < slots.length; i++) {
      if (needsAttention(slots[i])) return slots[i]
    }
    for (let i = 0; i < idx; i++) {
      if (needsAttention(slots[i])) return slots[i]
    }
    return null
  }
  return slots.find((s) => s.key !== afterKey && needsAttention(s)) || null
}

/**
 * 将任意 FormSchema 实时编织为一份“大字号中文自然语言完形活文档（Living Prose）”，
 * 同时计算出此刻底栏上方唯一应该轻声提示用户的“下一步灵动微动作（Whisper Action）”。
 */
export function buildLivingProseDocument(
  state: CognitiveWorkbenchState,
  opts: {
    selectedKey?: string | null
    recentTouchedKeys?: Set<string>
    customTemplates?: ProseParagraphTemplate[]
  } = {},
): LivingProseDocument {
  const d = state.directive
  const allVisible = (state.allGroups || [])
    .flatMap((g) => g.fields || [])
    .filter((f) => f.visible && !f.isSovereign)
  const byKey = new Map(allVisible.map((f) => [f.key, f]))
  const hypByKey = new Map((d.pendingHypotheses || []).map((h) => [h.key, h]))
  const missingKeys = new Set((d.missingExceptions || []).map((m) => m.key))
  const errorKeys = new Set((d.validationErrors || []).map((e) => e.key))
  const touched = opts.recentTouchedKeys || new Set<string>()

  const isPersonalCredit = state.scene.id === 'credit_intake' && byKey.has('full_name') && byKey.has('address')
  const paragraphs =
    Array.isArray(opts.customTemplates) && opts.customTemplates.length > 0
      ? buildTemplatedParagraphs(byKey, opts.customTemplates)
      : isPersonalCredit
        ? buildPersonalCreditParagraphs(byKey)
        : buildGenericSchemaParagraphs(state)
  const allSlots = paragraphs.flatMap((p) =>
    p.segments.filter((s): s is Extract<ProseSegment, { kind: 'slot' }> => s.kind === 'slot').map((s) => s.field),
  )

  const tracked = allSlots.filter((f) => f.required || isSettled(f) || hypByKey.has(f.key))
  const totalTracked = Math.max(1, tracked.length)
  const settledCount = tracked.filter((f) => isSettled(f)).length
  const percent = Math.min(100, Math.round((settledCount / totalTracked) * 100))

  // 计算当前唯一焦点槽位 & 底部灵动微动作（克制：每次最多浮出 1 条最顺手的操作！）
  const firstConflict = (d.conflicts || [])[0]
  const firstHyp = (d.pendingHypotheses || [])[0]
  const partialSlot = allSlots.find((f) => hasPartialHint(f))
  const isFresh = d.mode === 'evidence_canvas' && settledCount === 0 && !firstHyp && !partialSlot && !firstConflict

  let whisper: ProseWhisperAction = { kind: 'none', headline: '' }
  let focusedKey: string | null = opts.selectedKey || null

  if (firstConflict) {
    const cf = byKey.get(firstConflict.key)
    focusedKey = focusedKey || firstConflict.key
    whisper = {
      kind: 'conflict',
      field: cf,
      headline: `「${firstConflict.label}」有两处说法不一致，点一下拍板`,
    }
  } else if (firstHyp) {
    const hf = byKey.get(firstHyp.key)
    focusedKey = focusedKey || firstHyp.key
    whisper = {
      kind: 'hypothesis',
      field: hf,
      hypValue: firstHyp.displayValue || String(firstHyp.value ?? ''),
      headline: `已帮你补齐「${firstHyp.label}」`,
      subtext: firstHyp.reason,
    }
  } else if (!isFresh) {
    // 若刚刚触达了常住地址（如“我住在珠海”），优先顺着话头浮出“居住状况”的 1 键单手选盘！
    const housingSlot = byKey.get('houseStatus')
    const residenceTouched = touched.has('address') || Boolean(partialSlot && partialSlot.key === 'address')
    if (residenceTouched && housingSlot && missingKeys.has('houseStatus') && !isSettled(housingSlot)) {
      focusedKey = focusedKey || housingSlot.key
      whisper = {
        kind: 'quick_pick',
        field: housingSlot,
        headline: partialSlot
          ? `已定位到「${String(partialSlot.value)}」，顺手确认这套房是：`
          : '顺手确认一下这套住房的性质：',
      }
    } else if (partialSlot) {
      focusedKey = focusedKey || partialSlot.key
      whisper = {
        kind: 'partial_address',
        field: partialSlot,
        headline: partialSlot.claimReason || `请补充「${partialSlot.label}」详细门牌`,
      }
    } else {
      // 找下一个最适合“一指秒点”的缺失选项，或者首个缺失必填项
      const nextMissing = allSlots.filter((f) => errorKeys.has(f.key) || missingKeys.has(f.key))
      const quickSelect = nextMissing.find(
        (f) => (f.type === 'select' || f.type === 'radioGroup') && Array.isArray(f.options) && f.options.length > 0 && f.options.length <= 5,
      )
      if (quickSelect) {
        focusedKey = focusedKey || quickSelect.key
        whisper = {
          kind: 'quick_pick',
          field: quickSelect,
          headline: `轻点即可填进信里 · ${quickSelect.label}`,
        }
      } else if (nextMissing.length > 0) {
        focusedKey = focusedKey || nextMissing[0].key
      } else if (d.mode === 'sovereign_signoff') {
        whisper = {
          kind: 'signoff_ready',
          headline: '整份陈述已写齐，核对无误后在文末签字封箱',
        }
      }
    }
  }

  const docTitle = state.scene.title.replace(/补充表$|表$/, '陈述')
  const subtitle = isFresh
    ? '说话、拍证件或轻点空白处，文字会实时落墨成篇'
    : settledCount >= totalTracked && !firstHyp && !firstConflict
      ? '全部内容已落墨成型 · 轻点任意字词仍可微调'
      : `已写实 ${settledCount} 处，还差 ${Math.max(0, totalTracked - settledCount)} 处`

  return {
    title: docTitle,
    subtitle,
    paragraphs,
    allSlots,
    focusedKey,
    whisper,
    settledCount,
    totalTracked,
    percent,
  }
}
