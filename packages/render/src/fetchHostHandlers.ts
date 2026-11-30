/**
 * 零依赖标准 Fetch 宿主适配器工厂（createFetchHostHandlers）：
 * 供 Vue 3（render-vue / render-ui）与 React 18（render-web）共同使用，
 * 将常见的短信发码、文件上传、远程联想、地区懒加载与动态选项回调压缩为 3–5 行配置。
 */

export interface FetchHostHandlersOptions {
  /** 短信验证码发送接口（POST JSON：{ mobile, fieldKey }） */
  smsUrl?: string
  /** 图片/附件上传接口（POST multipart/form-data） */
  uploadUrl?: string
  /** 上传 FormData 的字段名，默认 'file' */
  uploadFieldName?: string
  /** 远程联想搜索接口（GET ?q=<query>&key=<fieldKey>） */
  searchUrl?: string
  /** 地区/级联懒加载接口（GET ?parent=<value>&level=<level>&key=<fieldKey>） */
  addressUrl?: string
  /** 动态下拉选项接口（GET ?key=<fieldKey>） */
  selectOptionsUrl?: string
  /** 自定义请求头（支持静态对象或动态函数，便于注入 Authorization Token） */
  headers?:
    | Record<string, string>
    | (() => Record<string, string> | Promise<Record<string, string>>)
  /** 自定义 fetch 实现（默认使用全局 fetch；便于单测或注入拦截器） */
  fetchImpl?: (input: string, init?: Record<string, any>) => Promise<{ ok: boolean; status: number; json: () => Promise<any> }>
  /** 请求 credentials 策略（如 'include' | 'same-origin' | 'omit'） */
  credentials?: 'include' | 'same-origin' | 'omit'
  /** 自定义上传响应解析器（默认兼容 { url, name } 与 { data: { url, name } }） */
  parseUploadResponse?: (json: any, file: { name?: string }) => { url: string; name?: string }
  /** 自定义外跳任务处理（签名、地图选点、实名认证等） */
  launchTask?: (ctx: {
    key: string
    taskType: string
    taskCategory: string
    item: any
    field: any
  }) => Promise<any> | any
}

export interface UniversalHostHandlers {
  sendVerifyCode?: (ctx: { item: any; mobile?: string }) => Promise<void>
  uploadFile?: (
    file: { path?: string; name?: string; size?: number; raw?: unknown },
    ctx: { item: any },
  ) => Promise<{ url: string; name?: string }>
  searchSuggest?: (
    query: string,
    ctx: { item: any },
  ) => Promise<Array<{ code: string | number; name: string }>>
  loadAddressChildren?: (
    parent: { value?: string | number; label?: string } | null,
    ctx: {
      item: any
      url: string
      level: number
      path: Array<{ value: string | number; label: string }>
    },
  ) => Promise<Array<{ label: string; value: string; children?: any }>>
  loadSelectOptions?: (ctx: {
    item: any
  }) => Promise<Array<{ code: string | number; name: string }>>
  launchTask?: (ctx: {
    key: string
    taskType: string
    taskCategory: string
    item: any
    field: any
  }) => Promise<any> | any
}

function appendQuery(baseUrl: string, params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && String(v) !== '',
  )
  if (!entries.length) return baseUrl
  const sep = baseUrl.includes('?') ? '&' : '?'
  return (
    baseUrl +
    sep +
    entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join('&')
  )
}

async function resolveHeaders(
  headers?: FetchHostHandlersOptions['headers'],
): Promise<Record<string, string>> {
  if (!headers) return {}
  if (typeof headers === 'function') return (await headers()) || {}
  return { ...headers }
}

function normalizeOptionsList(raw: any): Array<{ code: string | number; name: string }> {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data)
      ? raw.data
      : Array.isArray(raw?.items)
        ? raw.items
        : Array.isArray(raw?.options)
          ? raw.options
          : []
  return list
    .map((entry: any) => {
      if (typeof entry === 'string' || typeof entry === 'number') {
        return { code: entry, name: String(entry) }
      }
      if (!entry || typeof entry !== 'object') return null
      const code = entry.code ?? entry.value ?? entry.id ?? entry.key
      const name = entry.name ?? entry.label ?? entry.title ?? (code !== undefined ? String(code) : '')
      if (code === undefined && !name) return null
      return { code: code ?? name, name: String(name || code) }
    })
    .filter(Boolean) as Array<{ code: string | number; name: string }>
}

function normalizeAddressList(raw: any): Array<{ label: string; value: string; children?: any }> {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data)
      ? raw.data
      : Array.isArray(raw?.items)
        ? raw.items
        : []
  return list
    .map((entry: any) => {
      if (!entry || typeof entry !== 'object') return null
      const value = String(entry.value ?? entry.adcode ?? entry.code ?? entry.id ?? '')
      const label = String(entry.label ?? entry.name ?? entry.title ?? value)
      if (!value && !label) return null
      const children =
        entry.children === true || entry.hasChildren === true
          ? true
          : Array.isArray(entry.children)
            ? normalizeAddressList(entry.children)
            : undefined
      return { label, value, ...(children !== undefined ? { children } : {}) }
    })
    .filter(Boolean) as Array<{ label: string; value: string; children?: any }>
}

export function createFetchHostHandlers(
  options: FetchHostHandlersOptions = {},
): UniversalHostHandlers {
  const getFetch = (): NonNullable<FetchHostHandlersOptions['fetchImpl']> => {
    const fn =
      options.fetchImpl ||
      (typeof (globalThis as any).fetch === 'function' ? (globalThis as any).fetch : undefined)
    if (!fn) throw new Error('fetch is not available in this environment; pass options.fetchImpl')
    return fn
  }

  const handlers: UniversalHostHandlers = {}

  if (options.smsUrl) {
    const smsUrl = options.smsUrl
    handlers.sendVerifyCode = async ({ item, mobile }) => {
      const hdrs = await resolveHeaders(options.headers)
      const res = await getFetch()(smsUrl, {
        method: 'POST',
        credentials: options.credentials,
        headers: { 'Content-Type': 'application/json', ...hdrs },
        body: JSON.stringify({ mobile: mobile || '', fieldKey: item?.key || '' }),
      })
      if (!res.ok) throw new Error(`SMS request failed (HTTP ${res.status})`)
    }
  }

  if (options.uploadUrl) {
    const uploadUrl = options.uploadUrl
    const fieldName = options.uploadFieldName || 'file'
    handlers.uploadFile = async (file, { item }) => {
      const hdrs = await resolveHeaders(options.headers)
      const FormDataCtor = (globalThis as any).FormData
      const BlobCtor = (globalThis as any).Blob
      const formData = new FormDataCtor()
      if (BlobCtor && file?.raw instanceof BlobCtor) {
        formData.append(fieldName, file.raw, file.name || 'upload')
      } else if (file?.raw !== undefined) {
        formData.append(fieldName, file.raw as any)
      }
      if (item?.key) formData.append('fieldKey', String(item.key))
      const res = await getFetch()(uploadUrl, {
        method: 'POST',
        credentials: options.credentials,
        headers: hdrs,
        body: formData,
      })
      if (!res.ok) throw new Error(`Upload failed (HTTP ${res.status})`)
      const json = await res.json()
      if (options.parseUploadResponse) {
        return options.parseUploadResponse(json, file)
      }
      const url = json?.url || json?.data?.url
      const name = json?.name || json?.data?.name || file?.name
      if (!url) throw new Error('Upload response missing "url"')
      return { url: String(url), ...(name ? { name: String(name) } : {}) }
    }
  }

  if (options.searchUrl) {
    const searchUrl = options.searchUrl
    handlers.searchSuggest = async (query, { item }) => {
      const hdrs = await resolveHeaders(options.headers)
      const url = appendQuery(searchUrl, { q: query, key: item?.key })
      const res = await getFetch()(url, {
        method: 'GET',
        credentials: options.credentials,
        headers: hdrs,
      })
      if (!res.ok) throw new Error(`Search failed (HTTP ${res.status})`)
      return normalizeOptionsList(await res.json())
    }
  }

  if (options.addressUrl) {
    const addressUrl = options.addressUrl
    handlers.loadAddressChildren = async (parent, ctx) => {
      const hdrs = await resolveHeaders(options.headers)
      const url = appendQuery(ctx?.url || addressUrl, {
        parent: parent?.value !== undefined ? String(parent.value) : '',
        level: ctx?.level ?? 0,
        key: ctx?.item?.key,
      })
      const res = await getFetch()(url, {
        method: 'GET',
        credentials: options.credentials,
        headers: hdrs,
      })
      if (!res.ok) throw new Error(`Address load failed (HTTP ${res.status})`)
      return normalizeAddressList(await res.json())
    }
  }

  if (options.selectOptionsUrl) {
    const selectOptionsUrl = options.selectOptionsUrl
    handlers.loadSelectOptions = async ({ item }) => {
      const hdrs = await resolveHeaders(options.headers)
      const url = appendQuery(selectOptionsUrl, { key: item?.key })
      const res = await getFetch()(url, {
        method: 'GET',
        credentials: options.credentials,
        headers: hdrs,
      })
      if (!res.ok) throw new Error(`Options load failed (HTTP ${res.status})`)
      return normalizeOptionsList(await res.json())
    }
  }

  if (options.launchTask) {
    handlers.launchTask = options.launchTask
  }

  return handlers
}
