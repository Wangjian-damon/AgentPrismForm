/**
 * 零第三方依赖、零 `node:*` 硬导入的 Prism Inference BFF 代理 Helper：
 * - 在服务端集中注入 `Authorization: Bearer <PRISM_API_KEY>`，避免长效密钥泄露至前端/小程序；
 * - 路由白名单限制（默认仅允许 `/v1/asr/transcribe`、`/v1/asr/hotwords/from-schema`、`/v1/ocr/recognize`、`/v1/ready`）；
 * - 默认 `16MB` 请求体上限、`50s` 超时、`Retry-After` 响应头透传，兼容 Node `http` / Express / Koa / Connect。
 */
import type { PrismFetchImpl, PrismHeadersLike } from '../providers/prism'

export const DEFAULT_PRISM_BFF_ALLOWED_PATHS = [
  '/v1/asr/transcribe',
  '/v1/asr/hotwords/from-schema',
  '/v1/ocr/recognize',
  '/v1/ready',
] as const

export const DEFAULT_PRISM_BFF_MAX_BODY_BYTES = 16 * 1024 * 1024
export const DEFAULT_PRISM_BFF_TIMEOUT_MS = 50000

export interface PrismBffProxyOptions {
  /** Prism Inference 网关基地址（如 https://prism-inference.internal） */
  baseUrl: string
  /** 服务端持有的 Prism API Key（绝不透传或回显给前端） */
  apiKey?: string
  /** 单次请求体大小上限（默认 16MB，与 Prism 网关一致） */
  maxBodyBytes?: number
  /** 允许转发的网关路由白名单 */
  allowedPaths?: string[]
  /** 可选自定义 fetch（缺省自动使用 globalThis.fetch） */
  fetchImpl?: PrismFetchImpl
  /** 上游请求超时毫秒数（默认 50000ms，略高于网关 45s 推理超时） */
  timeoutMs?: number
}

export interface PrismBffForwardInput {
  method: string
  path: string
  body?: unknown
  signal?: AbortSignal
}

export interface PrismBffForwardOutput {
  status: number
  headers: Record<string, string>
  body: Record<string, any>
}

export interface PrismBffNodeHandleOptions {
  /** 挂载前缀（例如 `/api/prism-proxy`），会自动剥离后再匹配上游白名单路由 */
  stripPrefix?: string
}

export interface PrismBffProxy {
  forward(input: PrismBffForwardInput): Promise<PrismBffForwardOutput>
  handleNodeRequest(req: any, res: any, opts?: PrismBffNodeHandleOptions): Promise<void>
}

function readUpstreamHeader(headers: PrismHeadersLike | undefined, name: string): string | undefined {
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

function normalizeRoutePath(rawPath: string, stripPrefix?: string): string {
  const withoutOrigin = String(rawPath || '/').replace(/^https?:\/\/[^/]+/i, '')
  const pathOnly = withoutOrigin.split('?')[0] || '/'
  let normalized = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`
  if (stripPrefix) {
    const prefix = `/${String(stripPrefix).replace(/^\/+|\/+$/g, '')}`
    if (prefix !== '/' && (normalized === prefix || normalized.startsWith(`${prefix}/`))) {
      normalized = normalized.slice(prefix.length) || '/'
    }
  }
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, '')
  return normalized
}

function isPlainObjectOrParsedBody(body: unknown): boolean {
  return body !== undefined && body !== null && typeof body === 'object' && !Array.isArray(body)
}

function readNodeRequestJson(req: any, maxBytes: number): Promise<Record<string, any> | undefined> {
  if (isPlainObjectOrParsedBody(req?.body)) {
    const approxBytes = JSON.stringify(req.body).length
    if (approxBytes > maxBytes) {
      const err: any = new Error('请求体超过上限')
      err.statusCode = 413
      err.code = 'PAYLOAD_TOO_LARGE'
      return Promise.reject(err)
    }
    return Promise.resolve(req.body as Record<string, any>)
  }
  if (typeof req?.body === 'string') {
    if (req.body.length > maxBytes) {
      const err: any = new Error('请求体超过上限')
      err.statusCode = 413
      err.code = 'PAYLOAD_TOO_LARGE'
      return Promise.reject(err)
    }
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {})
    } catch {
      const err: any = new Error('请求 JSON 格式非法')
      err.statusCode = 400
      err.code = 'INVALID_JSON'
      return Promise.reject(err)
    }
  }
  if (typeof req?.on !== 'function') {
    return Promise.resolve(undefined)
  }

  return new Promise((resolve, reject) => {
    const chunks: any[] = []
    let total = 0
    let settled = false
    const fail = (message: string, statusCode: number, code: string) => {
      if (settled) return
      settled = true
      const err: any = new Error(message)
      err.statusCode = statusCode
      err.code = code
      reject(err)
    }

    req.on('data', (chunk: any) => {
      if (settled) return
      const len = typeof chunk?.byteLength === 'number' ? chunk.byteLength : String(chunk || '').length
      total += len
      if (total > maxBytes) {
        try {
          req.destroy?.()
        } catch {
          // ignore destroy failure
        }
        fail('请求体超过 16MB 上限', 413, 'PAYLOAD_TOO_LARGE')
        return
      }
      chunks.push(chunk)
    })

    req.on('end', () => {
      if (settled) return
      settled = true
      if (chunks.length === 0) {
        resolve({})
        return
      }
      try {
        const raw =
          typeof Buffer !== 'undefined' && chunks.every((c) => typeof c !== 'string')
            ? Buffer.concat(chunks).toString('utf8')
            : chunks.map((c) => String(c)).join('')
        resolve(raw.trim() ? JSON.parse(raw) : {})
      } catch {
        const err: any = new Error('请求 JSON 格式非法')
        err.statusCode = 400
        err.code = 'INVALID_JSON'
        reject(err)
      }
    })

    req.on('error', () => {
      fail('读取请求体失败', 400, 'INVALID_JSON')
    })
  })
}

function writeNodeJsonResponse(res: any, status: number, headers: Record<string, string>, body: Record<string, any>): void {
  const payload = JSON.stringify(body)
  const outHeaders: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers,
  }

  if (typeof res?.writeHead === 'function' && typeof res?.end === 'function') {
    res.writeHead(status, outHeaders)
    res.end(payload)
    return
  }

  if (typeof res?.setHeader === 'function') {
    for (const [k, v] of Object.entries(outHeaders)) {
      res.setHeader(k, v)
    }
  }
  if (typeof res?.status === 'function' && typeof res?.json === 'function') {
    res.status(status).json(body)
    return
  }
  if (typeof res?.statusCode === 'number') {
    res.statusCode = status
  }
  res?.end?.(payload)
}

export function createPrismBffProxy(options: PrismBffProxyOptions): PrismBffProxy {
  const baseUrl = String(options?.baseUrl || '').replace(/\/+$/, '')
  if (!baseUrl) {
    throw new Error('createPrismBffProxy requires `baseUrl`.')
  }

  const apiKey = String(options.apiKey || '').trim()
  const maxBodyBytes = typeof options.maxBodyBytes === 'number' && options.maxBodyBytes > 0
    ? options.maxBodyBytes
    : DEFAULT_PRISM_BFF_MAX_BODY_BYTES
  const timeoutMs = typeof options.timeoutMs === 'number' && options.timeoutMs > 0
    ? options.timeoutMs
    : DEFAULT_PRISM_BFF_TIMEOUT_MS
  const allowedSet = new Set(
    (options.allowedPaths && options.allowedPaths.length > 0
      ? options.allowedPaths
      : [...DEFAULT_PRISM_BFF_ALLOWED_PATHS]
    ).map((p) => normalizeRoutePath(p)),
  )
  const doFetch: PrismFetchImpl =
    options.fetchImpl ||
    ((url, init) => {
      if (typeof globalThis !== 'undefined' && typeof (globalThis as any).fetch === 'function') {
        return (globalThis as any).fetch(url, init)
      }
      throw new Error('当前运行环境缺少 fetch，请通过 fetchImpl 传入 HTTP 客户端')
    })

  async function forward(input: PrismBffForwardInput): Promise<PrismBffForwardOutput> {
    const method = String(input.method || 'GET').toUpperCase()
    const routePath = normalizeRoutePath(input.path)

    if (!allowedSet.has(routePath)) {
      return {
        status: 404,
        headers: {},
        body: {
          ok: false,
          code: 'ROUTE_NOT_ALLOWED',
          error: `不允许转发的路径: ${routePath}`,
        },
      }
    }

    if (routePath === '/v1/ready' && method !== 'GET') {
      return {
        status: 405,
        headers: {},
        body: { ok: false, code: 'METHOD_NOT_ALLOWED', error: '仅支持 GET /v1/ready' },
      }
    }

    if (routePath !== '/v1/ready' && method !== 'POST') {
      return {
        status: 405,
        headers: {},
        body: { ok: false, code: 'METHOD_NOT_ALLOWED', error: `仅支持 POST ${routePath}` },
      }
    }

    const headers: Record<string, string> = {}
    if (method !== 'GET') headers['Content-Type'] = 'application/json'
    if (apiKey && routePath !== '/v1/ready') {
      headers.Authorization = `Bearer ${apiKey}`
    }

    let serializedBody: string | undefined
    if (method !== 'GET') {
      serializedBody = typeof input.body === 'string' ? input.body : JSON.stringify(input.body ?? {})
      const byteLength = typeof Buffer !== 'undefined' ? Buffer.byteLength(serializedBody, 'utf8') : serializedBody.length
      if (byteLength > maxBodyBytes) {
        return {
          status: 413,
          headers: {},
          body: {
            ok: false,
            code: 'PAYLOAD_TOO_LARGE',
            error: '请求体超过允许上限',
          },
        }
      }
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    let timedOut = false
    const onExternalAbort = () => controller?.abort()
    if (input.signal && controller) {
      if (input.signal.aborted) controller.abort()
      else input.signal.addEventListener?.('abort', onExternalAbort, { once: true })
    }
    const timer = controller
      ? setTimeout(() => {
          timedOut = true
          controller.abort()
        }, timeoutMs)
      : null

    try {
      const upstreamRes = await doFetch(`${baseUrl}${routePath}`, {
        method,
        headers,
        ...(serializedBody !== undefined ? { body: serializedBody } : {}),
        ...(controller ? { signal: controller.signal } : {}),
      })
      const data = await upstreamRes.json().catch(() => ({}))
      const outHeaders: Record<string, string> = {}
      const retryAfter = readUpstreamHeader(upstreamRes.headers, 'retry-after')
      if (retryAfter) outHeaders['Retry-After'] = retryAfter
      return {
        status: upstreamRes.status,
        headers: outHeaders,
        body: data && typeof data === 'object' ? data : {},
      }
    } catch (err: any) {
      if (timedOut || err?.name === 'AbortError') {
        return {
          status: 504,
          headers: {},
          body: {
            ok: false,
            code: 'INFERENCE_TIMEOUT',
            error: 'Prism 推理网关响应超时',
          },
        }
      }
      return {
        status: 502,
        headers: {},
        body: {
          ok: false,
          code: 'ASR_UPSTREAM_ERROR',
          error: 'Prism 推理网关上游连接异常',
        },
      }
    } finally {
      if (timer) clearTimeout(timer)
      if (input.signal) input.signal.removeEventListener?.('abort', onExternalAbort)
    }
  }

  async function handleNodeRequest(req: any, res: any, opts: PrismBffNodeHandleOptions = {}): Promise<void> {
    const rawUrl = req?.originalUrl || req?.url || req?.path || '/'
    const routePath = normalizeRoutePath(rawUrl, opts.stripPrefix)
    const method = String(req?.method || 'GET').toUpperCase()

    let body: unknown
    if (method !== 'GET' && method !== 'HEAD') {
      try {
        body = await readNodeRequestJson(req, maxBodyBytes)
      } catch (err: any) {
        writeNodeJsonResponse(
          res,
          Number(err?.statusCode) || 400,
          {},
          {
            ok: false,
            code: err?.code || 'INVALID_JSON',
            error: err?.message || '请求体解析失败',
          },
        )
        return
      }
    }

    const result = await forward({ method, path: routePath, body })
    writeNodeJsonResponse(res, result.status, result.headers, result.body)
  }

  return { forward, handleNodeRequest }
}
