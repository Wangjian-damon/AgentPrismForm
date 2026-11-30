import type { DefineComponent } from 'vue'
import type { FormCore, FormSchema, StorageAdapter } from '@agentprismform/core'
import type {
  FetchHostHandlersOptions,
  ResolveOptions,
  ResolvedFormGroup,
  UniversalHostHandlers,
} from '@agentprismform/render'

export interface PrismFormThemeConfig {
  skin?: 'fin-minimal' | 'clean-outline' | 'bank-card'
  override?: Record<string, any> | null
  formMode?: 'flat' | 'collapsible' | 'step'
  showProgressBar?: boolean
  readOnly?: boolean
  keyboardPolicy?: 'auto' | 'custom' | 'system'
  submitText?: string
  locale?: 'zh-CN' | 'en-US'
}

export interface PrismFormBundle {
  schema: FormSchema
  themeConfig?: PrismFormThemeConfig | null
}

export declare const PrismForm: DefineComponent<{
  schema?: FormSchema | null
  bundle?: PrismFormBundle | null
  themeConfig?: PrismFormThemeConfig | null
  initialValues?: Record<string, any>
  skin?: 'fin-minimal' | 'clean-outline' | 'bank-card'
  themeOverride?: Record<string, any> | null
  formMode?: 'flat' | 'collapsible' | 'step'
  showProgressBar?: boolean
  readOnly?: boolean
  keyboardPolicy?: 'auto' | 'custom' | 'system'
  locale?: 'zh-CN' | 'en-US'
  hostHandlers?: UniversalHostHandlers | Record<string, any> | null
  customControls?: Record<string, any>
  onTelemetry?: (event: any) => void
  storageAdapter?: StorageAdapter
  submitText?: string
  showSubmit?: boolean
  submitting?: boolean
  maxWidth?: string
}>
export declare const FormRender: DefineComponent<Record<string, any>>
export declare const FormGroup: DefineComponent<Record<string, any>>
export declare const FormItem: DefineComponent<Record<string, any>>
export declare function useFormRender(
  schema: FormSchema,
  formCore: FormCore,
  options?: ResolveOptions,
): {
  groups: ResolvedFormGroup[]
  fields: Record<string, any>
  sync: () => void
}
export declare function setTaskHandlers(handlers: Record<string, (...args: any[]) => any>): void
export declare function createFetchHostHandlers(options?: FetchHostHandlersOptions): UniversalHostHandlers
export type { FetchHostHandlersOptions, UniversalHostHandlers }
