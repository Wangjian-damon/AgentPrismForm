/**
 * 预览级宿主工厂（无 React 依赖，供 node 合同测试与 InstantPreview 共用）
 */
import type { FormWebHostHandlers } from './hostHandlersTypes'

export type { FormWebHostHandlers, FormWebUploadResult } from './hostHandlersTypes'

/**
 * 可演示上传预览与发码钩子，不声称生产 API 成功。
 */
export function createPreviewHostHandlers(options?: {
  onSendVerifyCode?: FormWebHostHandlers['sendVerifyCode']
}): FormWebHostHandlers {
  return {
    uploadFile: async (file) => {
      const raw = file.raw as any
      const blob =
        typeof File !== 'undefined' && raw instanceof File
          ? raw
          : raw?.raw && typeof File !== 'undefined' && raw.raw instanceof File
            ? raw.raw
            : raw?.file && typeof File !== 'undefined' && raw.file instanceof File
              ? raw.file
              : null
      if (blob) {
        const url =
          typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
            ? URL.createObjectURL(blob)
            : `blob:preview-local/${encodeURIComponent(blob.name || 'file')}`
        return { url, name: blob.name }
      }
      if (file.path && /^(https?:|blob:|data:)/.test(file.path)) {
        return { url: file.path, name: file.name }
      }
      const name = file.name || 'local-preview.png'
      return {
        url: file.path || `blob:preview-local/${encodeURIComponent(name)}`,
        name,
      }
    },
    sendVerifyCode: async (ctx) => {
      if (options?.onSendVerifyCode) {
        await options.onSendVerifyCode(ctx)
        return
      }
      if (typeof console !== 'undefined' && console.info) {
        console.info(
          '[form-render-web] sendVerifyCode（预览钩子，未调生产发码）',
          ctx.item?.key,
          ctx.mobile || '',
        )
      }
    },
  }
}
