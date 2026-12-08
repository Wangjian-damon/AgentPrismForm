/**
 * Prism Inference 私有推理网关标准 SPI 适配器（零第三方依赖 · 兼容浏览器 / Node / 微信小程序）：
 * - `createPrismSpeechProvider`：实现 `SpeechProvider`，自动从 FormSchema 提炼动态热词并透传至 `POST /v1/asr/transcribe`；
 * - `createPrismOcrProvider`：实现 `DocumentOcrProvider`，对接 `POST /v1/ocr/recognize`；
 * - 支持 `429 Retry-After` 与 `503` 冷启动退避重试（`partial: true` 预览直接降级，不阻塞最终定稿）并保留 `reqId`/`code`。
 */
import type {
  DocumentOcrInput,
  DocumentOcrProvider,
  DocumentOcrResult,
  SpeechCorrectionItem,
  SpeechProvider,
  SpeechTranscribeInput,
  SpeechTranscribeResult,
} from './types'

export type PrismHeadersLike =
  | { get?(name: string): string | null | undefined }
  | Record<string, string | string[] | undefined>

export interface PrismFetchResponseLike {
  ok: boolean
  status: number
  headers?: PrismHeadersLike
  json(): Promise<any>
}

export type PrismFetchImpl = (url: string, init?: Record<string, any>) => Promise<PrismFetchResponseLike>

export interface PrismGatewayErrorOptions {
  status: number
  code?: string
  reqId?: string
  retryAfterSec?: number
  retryable?: boolean
}

export class PrismGatewayError extends Error {
  readonly status: number
  readonly code?: string
  readonly reqId?: string
  readonly retryAfterSec?: number
  readonly retryable: boolean

  constructor(message: string, opts: PrismGatewayErrorOptions) {
    super(message)
    this.name = 'PrismGatewayError'
    this.status = opts.status
    this.code = opts.code
    this.reqId = opts.reqId
    this.retryAfterSec = opts.retryAfterSec
    this.retryable = Boolean(opts.retryable)
  }
}

export interface PrismReadyStatus {
  ready: boolean
  status: number
  detail?: Record<string, any>
}

export interface PrismSpeechProviderOptions {
  /** Prism Inference 网关基地址（如 https://inference.example.com 或 http://127.0.0.1:8080） */
  baseUrl: string
  /** Bearer 鉴权密钥（生产建议由 BFF 代理转发，避免把长效静态密钥直接暴露到前端） */
  apiKey?: string
  /** 当前表单 FormSchema，用于自动提炼枚举项与字段专词作为 SeACo 动态热词 */
  schema?: Record<string, any> | null
  /** 额外追加的业务专词（如地名、楼盘名、产品名） */
  hotwords?: string[]
  /** 可选自定义 fetch（缺省自动兼容 globalThis.fetch 与微信小程序 wx.request） */
  fetchImpl?: PrismFetchImpl
  /** 429 / 503 最大重试次数（默认 2，仅作用于定稿请求） */
  maxRetries?: number
  /** 基础退避毫秒数（无 Retry-After 头时按指数退避，默认 500ms） */
  retryDelayMs?: number
}

export interface PrismSpeechProvider extends SpeechProvider {
  /** 切换表单时同步刷新动态声学热词表 */
  setFormSchema(nextSchema: Record<string, any> | null, extraHotwords?: string[]): string[]
  /** 读取当前激活的热词表快照 */
  getHotwords(): string[]
  /** 探测 Prism Inference `/v1/ready` 模型就绪状态 */
  checkReady(signal?: AbortSignal): Promise<PrismReadyStatus>
  /** 调用服务端 `/v1/asr/hotwords/from-schema` 提炼并更新当前热词表 */
  fetchHotwordsFromSchema(
    schema: Record<string, any> | null,
    extraHotwords?: string[],
    signal?: AbortSignal,
  ): Promise<string[]>
}

export interface PrismOcrProviderOptions {
  baseUrl: string
  apiKey?: string
  fetchImpl?: PrismFetchImpl
  /** 429 / 503 最大重试次数（默认 1） */
  maxRetries?: number
  /** 基础退避毫秒数（默认 500ms） */
  retryDelayMs?: number
}

function inferAudioMimeType(audioBase64: string, explicitMimeType?: string): string {
  const direct = String(explicitMimeType || '').trim()
  if (direct) return direct
  const match = String(audioBase64 || '')
    .trim()
    .match(/^data:([^;,]+)[;,]/i)
  return match ? match[1].trim().toLowerCase() : 'audio/webm'
}

function readHeader(headers: PrismHeadersLike | undefined, name: string): string | undefined {
  if (!headers) return undefined
  const target = name.toLowerCase()
  if (typeof (headers as any).get === 'function') {
    const val = (headers as any).get(name) ?? (headers as any).get(target)
    return val === null || val === undefined ? undefined : String(val)
  }
  for (const [k, v] of Object.entries(headers as Record<string, string | string[] | undefined>)) {
    if (k.toLowerCase() === target && v !== undefined) {
      return Array.isArray(v) ? String(v[0] ?? '') : String(v)
    }
  }
  return undefined
}

function parseRetryAfterSec(raw: string | undefined): number | undefined {
  if (!raw) return undefined
  const trimmed = String(raw).trim()
  if (!trimmed) return undefined
  const num = Number(trimmed)
  if (Number.isFinite(num) && num >= 0) {
    return Math.min(10, Math.max(0, num))
  }
  const ts = Date.parse(trimmed)
  if (Number.isFinite(ts)) {
    return Math.min(10, Math.max(0, (ts - Date.now()) / 1000))
  }
  return undefined
}

function sleepWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve()
  if (signal?.aborted) {
    return Promise.reject(new Error('请求已取消'))
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer)
      reject(new Error('请求已取消'))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener?.('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener?.('abort', onAbort, { once: true })
  })
}

function createWxHeaderWrapper(rawHeader: Record<string, any> | undefined): PrismHeadersLike {
  const normalized: Record<string, string> = {}
  if (rawHeader && typeof rawHeader === 'object') {
    for (const [k, v] of Object.entries(rawHeader)) {
      if (v !== undefined && v !== null) normalized[k.toLowerCase()] = String(v)
    }
  }
  return {
    get(name: string) {
      return normalized[String(name || '').toLowerCase()] ?? null
    },
  }
}

/** 零依赖从任意 FormSchema 自动提炼高信噪比动态热词（上限 64 条） */
export function extractPrismHotwordsFromSchema(
  schema: Record<string, any> | null | undefined,
  extraHotwords: string[] = [],
  maxWords = 64,
): string[] {
  const words: string[] = []
  const seen = new Set<string>()

  const addWord = (raw: unknown) => {
    const cleaned = String(raw || '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/[：:？?！!。，,、*]/g, ' ')
      .trim()
    if (!cleaned) return
    for (const part of cleaned.split(/[/|｜\s]+/)) {
      const w = part.trim()
      if (w.length < 2 || w.length > 16) continue
      if (/^(其他|无|否|是|选填|必填|请输入|请选择)$/.test(w)) continue
      if (seen.has(w)) continue
      seen.add(w)
      words.push(w)
    }
  }

  for (const hw of Array.isArray(extraHotwords) ? extraHotwords : []) {
    addWord(hw)
  }

  const groups = Array.isArray(schema?.groups) ? schema!.groups : []
  for (const grp of groups) {
    const items = Array.isArray(grp?.items) ? grp.items : []
    for (const item of items) {
      if (!item || item.type === 'agreement' || item.type === 'signature') continue
      const opts = item.initOptions || item.options || item.props?.options || []
      if (Array.isArray(opts)) {
        for (const o of opts) {
          addWord(typeof o === 'string' ? o : o?.name || o?.label)
        }
      }
      if (typeof item.label === 'string' && item.label.length >= 2 && item.label.length <= 8) {
        addWord(item.label)
      }
    }
  }

  return words.slice(0, Math.max(1, maxWords))
}

function resolveDefaultFetch(): PrismFetchImpl {
  if (typeof globalThis !== 'undefined' && typeof (globalThis as any).fetch === 'function') {
    return (url, init) => (globalThis as any).fetch(url, init)
  }
  const wxObj = typeof globalThis !== 'undefined' ? (globalThis as any).wx : null
  if (wxObj && typeof wxObj.request === 'function') {
    return (url, init) =>
      new Promise<PrismFetchResponseLike>((resolve, reject) => {
        const task = wxObj.request({
          url,
          method: init?.method || 'POST',
          header: init?.headers || {},
          data: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body,
          dataType: 'json',
          success(res: any) {
            const status = Number(res?.statusCode) || 200
            resolve({
              ok: status >= 200 && status < 300,
              status,
              headers: createWxHeaderWrapper(res?.header),
              async json() {
                return res?.data ?? {}
              },
            })
          },
          fail(err: any) {
            reject(new Error(err?.errMsg || '微信小程序网络请求失败'))
          },
        })
        if (init?.signal && task && typeof task.abort === 'function') {
          init.signal.addEventListener?.('abort', () => task.abort(), { once: true })
        }
      })
  }
  throw new Error('当前运行环境缺少 fetch 或 wx.request，请通过 fetchImpl 传入 HTTP 客户端')
}

interface PrismRetryCallOptions {
  doFetch: PrismFetchImpl
  url: string
  init: Record<string, any>
  maxRetries: number
  retryDelayMs: number
  signal?: AbortSignal
  serviceLabel: string
  partialDegradeOnBusy?: boolean
}

async function fetchPrismJsonWithRetry(opts: PrismRetryCallOptions): Promise<Record<string, any>> {
  const maxRetries = Math.max(0, Math.floor(opts.maxRetries))
  const baseDelayMs = Math.max(0, opts.retryDelayMs)

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await opts.doFetch(opts.url, { ...opts.init, signal: opts.signal })
    const data = await res.json().catch(() => ({}))
    const retryAfterSec = parseRetryAfterSec(readHeader(res.headers, 'retry-after'))
    const isBusyStatus = res.status === 429 || res.status === 503

    if (opts.partialDegradeOnBusy && isBusyStatus) {
      return { ok: true, text: '', isFinal: false, busy: true }
    }

    if (res.ok && data?.ok !== false) {
      return data && typeof data === 'object' ? data : {}
    }

    const code = typeof data?.code === 'string' ? data.code : undefined
    const reqId = typeof data?.reqId === 'string' ? data.reqId : undefined
    const retryable = isBusyStatus

    if (retryable && attempt < maxRetries) {
      const delayMs =
        retryAfterSec !== undefined
          ? Math.min(10000, Math.round(retryAfterSec * 1000))
          : Math.min(10000, baseDelayMs * Math.pow(2, attempt))
      await sleepWithSignal(delayMs, opts.signal)
      continue
    }

    const baseMsg = data?.error || data?.message || `${opts.serviceLabel} (${res.status})`
    const suffixParts = [code ? `code=${code}` : '', reqId ? `reqId=${reqId}` : ''].filter(Boolean)
    const fullMsg = suffixParts.length > 0 ? `${baseMsg} [${suffixParts.join(', ')}]` : String(baseMsg)
    throw new PrismGatewayError(fullMsg, {
      status: res.status,
      code,
      reqId,
      retryAfterSec,
      retryable,
    })
  }

  throw new PrismGatewayError(`${opts.serviceLabel} (503)`, { status: 503, retryable: true })
}

export function createPrismSpeechProvider(options: PrismSpeechProviderOptions): PrismSpeechProvider {
  const endpoint = String(options?.baseUrl || '').replace(/\/+$/, '')
  if (!endpoint) throw new Error('createPrismSpeechProvider requires `baseUrl`.')

  const apiKey = String(options.apiKey || '').trim()
  const doFetch = options.fetchImpl || resolveDefaultFetch()
  const maxRetries = typeof options.maxRetries === 'number' ? options.maxRetries : 2
  const retryDelayMs = typeof options.retryDelayMs === 'number' ? options.retryDelayMs : 500
  let activeHotwords = extractPrismHotwordsFromSchema(options.schema, options.hotwords || [])

  const buildHeaders = (): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`
    return headers
  }

  return {
    id: 'prism-inference:speech',
    displayName: 'Prism 私有高精度语音（表单热词增强）',

    setFormSchema(nextSchema, extraHotwords = []) {
      activeHotwords = extractPrismHotwordsFromSchema(nextSchema, extraHotwords)
      return activeHotwords.slice()
    },

    getHotwords() {
      return activeHotwords.slice()
    },

    async checkReady(signal?: AbortSignal): Promise<PrismReadyStatus> {
      const headers: Record<string, string> = {}
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`
      const res = await doFetch(`${endpoint}/v1/ready`, {
        method: 'GET',
        headers,
        signal,
      })
      const detail = await res.json().catch(() => undefined)
      return {
        ready: res.ok && detail?.ok !== false,
        status: res.status,
        ...(detail && typeof detail === 'object' ? { detail } : {}),
      }
    },

    async fetchHotwordsFromSchema(
      schema: Record<string, any> | null,
      extraHotwords: string[] = [],
      signal?: AbortSignal,
    ): Promise<string[]> {
      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/asr/hotwords/from-schema`,
        init: {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({
            schema: schema || { groups: [] },
            extraHotwords: Array.isArray(extraHotwords) ? extraHotwords : [],
          }),
        },
        maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: 'Prism 热词提炼服务调用失败',
      })
      const next = Array.isArray(data.hotwords)
        ? data.hotwords.map((w: unknown) => String(w || '').trim()).filter(Boolean)
        : extractPrismHotwordsFromSchema(schema, extraHotwords)
      activeHotwords = next.slice(0, 64)
      return activeHotwords.slice()
    },

    async transcribe(input: SpeechTranscribeInput, signal?: AbortSignal): Promise<SpeechTranscribeResult> {
      const isPartial = Boolean(input.partial)
      const hotwords = Array.isArray(input.hotwords) ? input.hotwords : activeHotwords
      const payload: Record<string, any> = {
        audioBase64: input.audioBase64,
        mimeType: inferAudioMimeType(input.audioBase64, input.mimeType),
        partial: isPartial,
        language: input.language || 'zh',
        hotwords,
      }
      if (input.schema) payload.schema = input.schema

      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/asr/transcribe`,
        init: {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify(payload),
        },
        maxRetries: isPartial ? 0 : maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: 'Prism 语音服务调用失败',
        partialDegradeOnBusy: isPartial,
      })

      return {
        text: String(data.text || ''),
        isFinal: data.isFinal !== false,
        ...(data.busy ? { busy: true } : {}),
        elapsedMs: typeof data.elapsedMs === 'number' ? data.elapsedMs : undefined,
        durationSec: typeof data.durationSec === 'number' ? data.durationSec : undefined,
        ...(typeof data.reqId === 'string' ? { reqId: data.reqId } : {}),
        ...(typeof data.rawText === 'string' ? { rawText: data.rawText } : {}),
        ...(Array.isArray(data.corrections) ? { corrections: data.corrections as SpeechCorrectionItem[] } : {}),
        ...(typeof data.backend === 'string' ? { backend: data.backend } : {}),
        ...(typeof data.hotwordsApplied === 'number' ? { hotwordsApplied: data.hotwordsApplied } : {}),
      }
    },
  }
}

export function createPrismOcrProvider(options: PrismOcrProviderOptions): DocumentOcrProvider {
  const endpoint = String(options?.baseUrl || '').replace(/\/+$/, '')
  if (!endpoint) throw new Error('createPrismOcrProvider requires `baseUrl`.')

  const apiKey = String(options.apiKey || '').trim()
  const doFetch = options.fetchImpl || resolveDefaultFetch()
  const maxRetries = typeof options.maxRetries === 'number' ? options.maxRetries : 1
  const retryDelayMs = typeof options.retryDelayMs === 'number' ? options.retryDelayMs : 500

  return {
    id: 'prism-inference:ocr',
    displayName: 'Prism 私有证件识别',

    async recognize(input: DocumentOcrInput, signal?: AbortSignal): Promise<DocumentOcrResult> {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`
      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/ocr/recognize`,
        init: {
          method: 'POST',
          headers,
          body: JSON.stringify(input),
        },
        maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: 'Prism OCR 服务调用失败',
      })
      return data as DocumentOcrResult
    },
  }
}
