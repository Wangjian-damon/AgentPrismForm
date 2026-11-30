import { buildSliceJsonSchema, compileIntentPrompt, type SliceJsonSchema } from './slicer'
import type {
  ActiveContextSlice,
  FillLocale,
  ImageExtractionOptions,
  IntentModelAdapter,
  RawExtractionResponse,
} from './types'

export function normalizeBase64Image(
  input: string,
  fallbackMime = 'image/png',
): { base64: string; mimeType: string } {
  const raw = String(input || '').trim()
  if (!raw) {
    throw new Error('图片内容为空，请重新选择图片。')
  }
  const m = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i)
  if (m) {
    const clean = m[2].replace(/\s+/g, '')
    if (!clean) throw new Error('图片数据无效，请重新选择图片。')
    return { mimeType: m[1].toLowerCase(), base64: clean }
  }
  const clean = raw.replace(/\s+/g, '')
  return { mimeType: fallbackMime, base64: clean }
}

function buildVisionUserInstruction(locale: FillLocale | undefined, hintText?: string): string {
  const base =
    locale === 'en-US'
      ? 'Extract ONLY fields explicitly visible in this image following the system schema rules. Never guess, invent, or output fields that do not appear in the image.'
      : '请严格按规则只提取这张图片中明确出现的字段；图片未出现的信息绝不要猜测、编造或输出。'
  const extra = String(hintText || '').trim()
  if (!extra) return base
  return locale === 'en-US' ? `${base}\nAdditional user note: ${extra}` : `${base}\n用户补充说明：${extra}`
}

type FetchLike = (url: string, init?: Record<string, any>) => Promise<{
  ok: boolean
  status: number
  json: () => Promise<any>
  text?: () => Promise<string>
}>

function getGlobalFetch(custom?: FetchLike): FetchLike {
  const fn = custom || (globalThis as any).fetch
  if (typeof fn !== 'function') {
    throw new Error('当前运行时缺少 fetch 实现，请通过 fetchImpl 注入。')
  }
  return fn
}

export function parseJsonFromModelText(raw: string): Record<string, unknown> {
  const text = String(raw || '').trim()
  if (!text) return {}
  const stripped = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  let parsed: unknown
  try {
    parsed = JSON.parse(stripped)
  } catch {
    const start = stripped.indexOf('{')
    const end = stripped.lastIndexOf('}')
    if (start >= 0 && end > start) {
      parsed = JSON.parse(stripped.slice(start, end + 1))
    } else {
      throw new Error('模型未返回有效 JSON 对象，请重试。')
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('模型返回结果不是 JSON 对象，请重试。')
  }
  return parsed as Record<string, unknown>
}

/**
 * 将模型返回的原始 JSON 对象拆分为稀疏字段 patch 与 <key>_raw 字典原话 mentions，
 * 并沿用 SLM 验证过的 emptyModelValues="omit" 策略剔除偶发空值。
 */
export function sanitizeRawExtraction(
  rawObj: Record<string, unknown>,
  slice: ActiveContextSlice,
): { patch: Record<string, unknown>; mentions: Record<string, string>; omittedEmptyFields: string[] } {
  const mentionMap = new Map<string, string>()
  for (const m of slice.mentionFields) {
    mentionMap.set(`${m.key}_raw`, m.key)
  }

  const patch: Record<string, unknown> = {}
  const mentions: Record<string, string> = {}
  const omittedEmptyFields: string[] = []

  for (const [key, value] of Object.entries(rawObj)) {
    if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) {
      omittedEmptyFields.push(key)
      continue
    }
    if (mentionMap.has(key)) {
      mentions[mentionMap.get(key)!] = String(value).trim()
      continue
    }
    patch[key] = value
  }

  return { patch, mentions, omittedEmptyFields }
}

export interface OllamaAdapterOptions {
  baseUrl?: string
  model?: string
  /** 可选：用于图片/名片/截图直出的本地视觉模型名（默认与 model 相同，如 qwen3.5:4b-q4_K_M） */
  visionModel?: string
  think?: boolean
  /** 开启后将 buildSliceJsonSchema(slice) 作为 Ollama format 传入，启用端侧受约束解码（强烈推荐用于 0.6B–2B 小模型） */
  structuredOutput?: boolean
  temperature?: number
  numCtx?: number
  numPredict?: number
  keepAlive?: string
  timeoutMs?: number
  fetchImpl?: FetchLike
}

/**
 * 本地 Ollama 适配器（复刻 SLM 实测最优参数：qwen3.5:4b-q4_K_M、think: false、format: 'json' 或受约束 JSON Schema、temperature: 0；原生支持文本与图片多模态抽槽）。
 */
export function createOllamaIntentAdapter(options: OllamaAdapterOptions = {}): IntentModelAdapter {
  const baseUrl = String(options.baseUrl || 'http://127.0.0.1:11434').replace(/\/+$/, '')
  const model = options.model || 'qwen3.5:4b-q4_K_M'
  const visionModel = options.visionModel || model
  const think = options.think ?? false
  const structuredOutput = options.structuredOutput ?? false
  const temperature = options.temperature ?? 0
  const numCtx = options.numCtx ?? 4096
  const numPredict = options.numPredict ?? 384
  const keepAlive = options.keepAlive ?? '5m'
  const fetchImpl = options.fetchImpl

  async function runChat(
    targetModel: string,
    messages: Array<Record<string, unknown>>,
    slice: ActiveContextSlice,
    signal?: { aborted: boolean; addEventListener?: (...args: any[]) => void },
  ): Promise<RawExtractionResponse> {
    const started = Date.now()
    const format = structuredOutput ? buildSliceJsonSchema(slice) : 'json'
    const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: targetModel,
        stream: false,
        think,
        keep_alive: keepAlive,
        format,
        options: {
          temperature,
          num_ctx: numCtx,
          num_predict: numPredict,
        },
        messages,
      }),
      signal,
    })
    if (!res.ok) {
      throw new Error(`本地 Ollama 调用失败（HTTP ${res.status}）`)
    }
    const data = await res.json()
    if (data?.done === false || data?.done_reason === 'length' || typeof data?.message?.content !== 'string') {
      throw new Error('模型输出未完整结束，请重试。')
    }
    const rawObj = parseJsonFromModelText(data.message.content)
    const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice)
    return {
      patch,
      mentions,
      rawText: data.message.content,
      model: targetModel,
      elapsedMs: Date.now() - started,
      omittedEmptyFields,
    }
  }

  return {
    name: `ollama:${model}`,
    async health() {
      try {
        const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/api/tags`)
        if (!res.ok) return { ready: false, model, message: `Ollama HTTP ${res.status}` }
        const data = await res.json()
        const names: string[] = Array.isArray(data?.models) ? data.models.map((m: any) => String(m.name || '')) : []
        const ready = names.includes(model)
        return {
          ready,
          model,
          message: ready ? `Ollama ready (${model})` : `Model ${model} not found in local Ollama`,
        }
      } catch (err: any) {
        return { ready: false, model, message: err?.message || 'Ollama unavailable' }
      }
    },
    async extract(text, slice, opts) {
      const systemPrompt = compileIntentPrompt(slice)
      return runChat(
        model,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text },
        ],
        slice,
        opts?.signal,
      )
    },
    async extractFromImage(imageBase64: string, slice: ActiveContextSlice, opts?: ImageExtractionOptions) {
      const { base64 } = normalizeBase64Image(imageBase64, opts?.mimeType || 'image/png')
      const systemPrompt = compileIntentPrompt(slice)
      const userPrompt = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText)
      return runChat(
        visionModel,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt, images: [base64] },
        ],
        slice,
        opts?.signal,
      )
    },
  }
}

export interface OpenAICompatibleAdapterOptions {
  baseUrl: string
  model: string
  visionModel?: string
  apiKey?: string
  temperature?: number
  maxTokens?: number
  fetchImpl?: FetchLike
}

/**
 * 标准 OpenAI-compatible 推理接口适配器（适配 vLLM / llama.cpp server / LM Studio / 本地推理网关；支持文本与图片多模态抽槽）。
 */
export function createOpenAICompatibleIntentAdapter(
  options: OpenAICompatibleAdapterOptions,
): IntentModelAdapter {
  const baseUrl = String(options.baseUrl || '').replace(/\/+$/, '')
  const model = options.model
  const visionModel = options.visionModel || model
  const fetchImpl = options.fetchImpl

  async function runOpenAiChat(
    targetModel: string,
    messages: Array<Record<string, unknown>>,
    slice: ActiveContextSlice,
    signal?: { aborted: boolean; addEventListener?: (...args: any[]) => void },
  ): Promise<RawExtractionResponse> {
    const started = Date.now()
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (options.apiKey) headers.authorization = `Bearer ${options.apiKey}`
    const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: targetModel,
        temperature: options.temperature ?? 0,
        max_tokens: options.maxTokens ?? 384,
        response_format: { type: 'json_object' },
        messages,
      }),
      signal,
    })
    if (!res.ok) {
      throw new Error(`模型接口调用失败（HTTP ${res.status}）`)
    }
    const data = await res.json()
    const content = data?.choices?.[0]?.message?.content
    if (typeof content !== 'string') {
      throw new Error('模型响应缺少有效文本内容。')
    }
    const rawObj = parseJsonFromModelText(content)
    const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice)
    return {
      patch,
      mentions,
      rawText: content,
      model: targetModel,
      elapsedMs: Date.now() - started,
      omittedEmptyFields,
    }
  }

  return {
    name: `openai-compat:${model}`,
    async extract(text, slice, opts) {
      const systemPrompt = compileIntentPrompt(slice)
      return runOpenAiChat(
        model,
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text },
        ],
        slice,
        opts?.signal,
      )
    },
    async extractFromImage(imageBase64: string, slice: ActiveContextSlice, opts?: ImageExtractionOptions) {
      const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || 'image/png')
      const systemPrompt = compileIntentPrompt(slice)
      const userPrompt = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText)
      return runOpenAiChat(
        visionModel,
        [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: userPrompt },
              { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64}` } },
            ],
          },
        ],
        slice,
        opts?.signal,
      )
    },
  }
}

/**
 * 浏览器端同源 HTTP 代理适配器：将文本或图片与切片交给本地服务执行 SLM 推理，零 CORS 与零密钥暴露。
 */
export function createHttpIntentAdapter(options: {
  endpoint: string
  imageEndpoint?: string
  fetchImpl?: FetchLike
}): IntentModelAdapter {
  const endpoint = options.endpoint
  const imageEndpoint = options.imageEndpoint || endpoint
  const fetchImpl = options.fetchImpl
  return {
    name: `http:${endpoint}`,
    async extract(text, slice, opts): Promise<RawExtractionResponse> {
      const started = Date.now()
      const res = await getGlobalFetch(fetchImpl)(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, slice }),
        signal: opts?.signal,
      })
      if (!res.ok) {
        throw new Error(`智填代理请求失败（HTTP ${res.status}）`)
      }
      const data = await res.json()
      return {
        patch: data?.patch || {},
        mentions: data?.mentions || {},
        rawText: data?.rawText,
        model: data?.model,
        elapsedMs: typeof data?.elapsedMs === 'number' ? data.elapsedMs : Date.now() - started,
        omittedEmptyFields: Array.isArray(data?.omittedEmptyFields) ? data.omittedEmptyFields : [],
      }
    },
    async extractFromImage(imageBase64: string, slice: ActiveContextSlice, opts?: ImageExtractionOptions) {
      const started = Date.now()
      const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || 'image/png')
      const res = await getGlobalFetch(fetchImpl)(imageEndpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType, hintText: opts?.hintText, slice }),
        signal: opts?.signal,
      })
      if (!res.ok) {
        throw new Error(`图片识别代理请求失败（HTTP ${res.status}）`)
      }
      const data = await res.json()
      return {
        patch: data?.patch || {},
        mentions: data?.mentions || {},
        rawText: data?.rawText,
        model: data?.model,
        elapsedMs: typeof data?.elapsedMs === 'number' ? data.elapsedMs : Date.now() - started,
        omittedEmptyFields: Array.isArray(data?.omittedEmptyFields) ? data.omittedEmptyFields : [],
      }
    },
  }
}

export interface OnDeviceSlmRequest {
  systemPrompt: string
  userText: string
  jsonSchema: SliceJsonSchema
  maxTokens: number
  temperature: number
  signal?: { aborted: boolean; addEventListener?: (...args: any[]) => void }
}

export interface OnDeviceVisionRequest extends OnDeviceSlmRequest {
  imageBase64: string
  mimeType: string
}

export interface OnDeviceBridgeOptions {
  /** 端侧引擎名称，如 "ios-mlx-swift"、"android-mnn"、"webllm-webgpu" */
  engineName?: string
  /** 端侧模型标识，如 "qwen3-1.7b-q4" */
  modelName?: string
  maxTokens?: number
  temperature?: number
  /**
   * 端侧原生推理桥接函数：
   * 手机原生（WKWebView / JSI / MNN / MLX Swift）或浏览器 WebGPU（WebLLM）只需实现这 1 个方法，
   * 返回符合 jsonSchema 的紧凑 JSON 字符串（或已解析对象）即可无缝驱动整套 IntentFillSession。
   */
  invoke: (req: OnDeviceSlmRequest) => Promise<string | Record<string, unknown>>
  /** 可选：端侧多模态/OCR 推理桥接函数（拍照识名片/证件/聊天截图） */
  invokeVision?: (req: OnDeviceVisionRequest) => Promise<string | Record<string, unknown>>
  isReady?: () => Promise<boolean> | boolean
}

/**
 * 端侧原生推理桥接适配器（100% 零 Node 依赖）：
 * 直接将编译好的窄提示词与严格 jsonSchema 交给手机端/浏览器端侧小模型执行。
 */
export function createOnDeviceBridgeAdapter(options: OnDeviceBridgeOptions): IntentModelAdapter {
  const engineName = options.engineName || 'on-device-slm'
  const modelName = options.modelName || engineName
  const maxTokens = options.maxTokens ?? 256
  const temperature = options.temperature ?? 0

  return {
    name: `${engineName}:${modelName}`,
    async health() {
      try {
        const ready = options.isReady ? await options.isReady() : true
        return {
          ready: Boolean(ready),
          model: modelName,
          message: ready ? `On-device SLM ready (${modelName})` : `On-device SLM not loaded (${modelName})`,
        }
      } catch (err: any) {
        return { ready: false, model: modelName, message: err?.message || 'On-device SLM unavailable' }
      }
    },
    async extract(text, slice, opts): Promise<RawExtractionResponse> {
      const started = Date.now()
      const systemPrompt = compileIntentPrompt(slice)
      const jsonSchema = buildSliceJsonSchema(slice)
      const out = await options.invoke({
        systemPrompt,
        userText: text,
        jsonSchema,
        maxTokens,
        temperature,
        signal: opts?.signal,
      })
      const rawText = typeof out === 'string' ? out : JSON.stringify(out)
      const rawObj = typeof out === 'string' ? parseJsonFromModelText(out) : out
      const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice)
      return {
        patch,
        mentions,
        rawText,
        model: modelName,
        elapsedMs: Date.now() - started,
        omittedEmptyFields,
      }
    },
    ...(options.invokeVision
      ? {
          async extractFromImage(
            imageBase64: string,
            slice: ActiveContextSlice,
            opts?: ImageExtractionOptions,
          ): Promise<RawExtractionResponse> {
            const started = Date.now()
            const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || 'image/png')
            const systemPrompt = compileIntentPrompt(slice)
            const jsonSchema = buildSliceJsonSchema(slice)
            const userText = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText)
            const out = await options.invokeVision!({
              systemPrompt,
              userText,
              imageBase64: base64,
              mimeType,
              jsonSchema,
              maxTokens,
              temperature,
              signal: opts?.signal,
            })
            const rawText = typeof out === 'string' ? out : JSON.stringify(out)
            const rawObj = typeof out === 'string' ? parseJsonFromModelText(out) : out
            const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice)
            return {
              patch,
              mentions,
              rawText,
              model: modelName,
              elapsedMs: Date.now() - started,
              omittedEmptyFields,
            }
          },
        }
      : {}),
  }
}
