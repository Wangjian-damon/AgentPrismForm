/**
 * Web 宿主注入：类型 + 预览工厂 + React Context
 */
import { createContext, useContext } from 'react'
import type { FormWebHostHandlers } from './hostHandlersTypes'

export type { FormWebHostHandlers, FormWebUploadResult } from './hostHandlersTypes'
export { createPreviewHostHandlers } from './previewHostHandlers'

export const FormWebHostHandlersContext = createContext<FormWebHostHandlers | null>(null)

export function useFormWebHostHandlers(): FormWebHostHandlers | null {
  return useContext(FormWebHostHandlersContext)
}
