import type { DefineComponent } from 'vue'
import type { FormCore, FormSchema } from '@agentprismform/core'
import type { ResolveOptions, ResolvedFormGroup } from '@agentprismform/render'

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
