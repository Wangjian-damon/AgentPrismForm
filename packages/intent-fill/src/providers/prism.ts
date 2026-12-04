/**
 * Prism Inference 私有推理网关标准 SPI 适配器（零第三方依赖 · 兼容浏览器 / Node / 微信小程序）：
 * - `createPrismSpeechProvider`：实现 `SpeechProvider`，自动从 FormSchema 提炼动态热词并透传至 `POST /v1/asr/transcribe`；
 * - `createPrismOcrProvider`：实现 `DocumentOcrProvider`，对接 `POST /v1/ocr/recognize`。
 */
import type {
  DocumentOcrInput,
  DocumentOcrProvider,
  DocumentOcrResult,
  SpeechProvider,
  SpeechTranscribeInput,
  SpeechTranscribeResult,
} from './types'

export interface PrismFetchResponseLike {
  ok: boolean
  status: number
  json(): Promise<any>
}

export type PrismFetchImpl = (url: string, init?: Record<string, any>) => Promise<PrismFetchResponseLike>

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
}

export interface PrismSpeechProvider extends SpeechProvider {
  /** 切换表单时同步刷新动态声学热词表 */
  setFormSchema(nextSchema: Record<string, any> | null, extraHotwords?: string[]): string[]
  /** 读取当前激活的热词表快照 */
  getHotwords(): string[]
}

export interface PrismOcrProviderOptions {
  baseUrl: string
  apiKey?: string
  fetchImpl?: PrismFetchImpl
}

function inferAudioMimeType(audioBase64: string, explicitMimeType?: string): string {
  const direct = String(explicitMimeType || '').trim()
  if (direct) return direct
  const match = String(audioBase64 || '')
    .trim()
    .match(/^data:([^;,]+)[;,]/i)
  return match ? match[1].trim().toLowerCase() : 'audio/webm'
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

export function createPrismSpeechProvider(options: PrismSpeechProviderOptions): PrismSpeechProvider {
  const endpoint = String(options?.baseUrl || '').replace(/\/+$/, '')
  if (!endpoint) throw new Error('createPrismSpeechProvider requires `baseUrl`.')

  const apiKey = String(options.apiKey || '').trim()
  const doFetch = options.fetchImpl || resolveDefaultFetch()
  let activeHotwords = extractPrismHotwordsFromSchema(options.schema, options.hotwords || [])

  return {
    id: 'prism-inference:speech',
    displayName: 'Prism 私有高精度语音（表单热词增强）',

    setFormSchema(nextSchema, extraHotwords = []) {
      activeHotwords = extractPrismHotwordsFromSchema(nextSchema, extraHotwords)
      return activeHotwords
    },

    getHotwords() {
      return activeHotwords.slice()
    },

    async transcribe(input: SpeechTranscribeInput, signal?: AbortSignal): Promise<SpeechTranscribeResult> {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`
      const res = await doFetch(`${endpoint}/v1/asr/transcribe`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          audioBase64: input.audioBase64,
          mimeType: inferAudioMimeType(input.audioBase64, input.mimeType),
          partial: Boolean(input.partial),
          language: input.language || 'zh',
          hotwords: activeHotwords,
        }),
        signal,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.ok === false) {
        throw new Error(data?.error || `Prism 语音服务调用失败 (${res.status})`)
      }
      return {
        text: String(data.text || ''),
        isFinal: data.isFinal !== false,
        ...(data.busy ? { busy: true } : {}),
        elapsedMs: typeof data.elapsedMs === 'number' ? data.elapsedMs : undefined,
        durationSec: typeof data.durationSec === 'number' ? data.durationSec : undefined,
      }
    },
  }
}

export function createPrismOcrProvider(options: PrismOcrProviderOptions): DocumentOcrProvider {
  const endpoint = String(options?.baseUrl || '').replace(/\/+$/, '')
  if (!endpoint) throw new Error('createPrismOcrProvider requires `baseUrl`.')

  const apiKey = String(options.apiKey || '').trim()
  const doFetch = options.fetchImpl || resolveDefaultFetch()

  return {
    id: 'prism-inference:ocr',
    displayName: 'Prism 私有证件识别',

    async recognize(input: DocumentOcrInput, signal?: AbortSignal): Promise<DocumentOcrResult> {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`
      const res = await doFetch(`${endpoint}/v1/ocr/recognize`, {
        method: 'POST',
        headers,
        body: JSON.stringify(input),
        signal,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data?.ok === false) {
        throw new Error(data?.error || `Prism OCR 服务调用失败 (${res.status})`)
      }
      return data as DocumentOcrResult
    },
  }
}
