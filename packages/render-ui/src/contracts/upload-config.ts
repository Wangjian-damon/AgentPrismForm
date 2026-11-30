/**
 * 图片上传配置契约（imageUpload）
 *
 * Schema：`item.props.maxCount` / `sourceType` / `uploadApi` / `quality`
 * 值形状：`string[]`（url 列表）；TD Upload 用 `{ url, name, status }[]` 展示。
 *
 * 上传优先级：
 * 1. 宿主 `uploadFile`
 * 2. 本地预览路径（Lab / 未注入宿主；不得伪造 uploadApi 成功）
 *
 * `uploadApi` 仅作声明，真实发码/上传由宿主或后续 FormCore 桥接实现。
 */

export const UPLOAD_DEFAULTS = {
  maxCount: 3,
  quality: 0.8,
} as const

export type UploadFileView = {
  url: string
  name?: string
  status?: 'loading' | 'reload' | 'failed' | 'done'
}

export function resolveUploadMaxCount(props?: {
  maxCount?: number | null
} | null): number {
  const n = props?.maxCount
  if (typeof n === 'number' && n > 0) return n
  return UPLOAD_DEFAULTS.maxCount
}

export function resolveUploadQuality(props?: {
  quality?: number | null
} | null): number {
  const q = props?.quality
  if (typeof q === 'number' && q > 0 && q <= 1) return q
  return UPLOAD_DEFAULTS.quality
}

/** FormCore 字段值 → TD Upload files */
export function urlsToUploadFiles(value: unknown): UploadFileView[] {
  const list = Array.isArray(value) ? value : value ? [value] : []
  return list
    .map((item, i) => {
      if (typeof item === 'string' && item) {
        return { url: item, name: `file-${i}`, status: 'done' as const }
      }
      if (item && typeof item === 'object' && (item as any).url) {
        return {
          url: String((item as any).url),
          name: String((item as any).name || `file-${i}`),
          status: ((item as any).status as UploadFileView['status']) || 'done',
        }
      }
      return null
    })
    .filter(Boolean) as UploadFileView[]
}

/** TD Upload files / 宿主结果 → FormCore 提交值（url 字符串数组） */
export function uploadFilesToUrls(files: Array<{ url?: string; name?: string } | string>): string[] {
  return (files || [])
    .map((f) => (typeof f === 'string' ? f : f.url || f.name || ''))
    .filter(Boolean)
}

export function resolveSourceTypes(props?: {
  sourceType?: string[] | null
} | null): string[] {
  const s = props?.sourceType
  if (Array.isArray(s) && s.length) return s.map(String)
  return ['album', 'camera']
}
