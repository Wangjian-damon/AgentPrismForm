import type { DefineComponent } from 'vue'
export * from './types/contracts/modern-theme'
export * from './types/contracts/i18n'
export * from './types/contracts/custom-controls'
export * from './types/contracts/input-experience'
export * from './types/contracts/validators'
export * from './types/contracts/advanced-form'
export * from './types/contracts/telemetry'
export * from './types/contracts/host-handlers'
export * from './types/contracts/form-layout'
export * from './types/contracts/date-config'
export * from './types/contracts/agreement-config'
export * from './types/contracts/search-config'
export * from './types/contracts/task-routing'
export * from './types/contracts/upload-config'
export * from './types/contracts/verify-config'
export * from './types/contracts/supported-types'
export * from './types/vue/modern/skins'

export declare const ModernFormGroup: DefineComponent<Record<string, any>>
export declare const ModernFormItem: DefineComponent<Record<string, any>>
export declare const ModernFormItemBridge: DefineComponent<Record<string, any>>
export declare const ModernBottomSheet: DefineComponent<Record<string, any>>
export declare const ModernNumberKeyboard: DefineComponent<Record<string, any>>
export declare const ModernSignaturePad: DefineComponent<Record<string, any>>

export interface ModernShellComponents {
  FormGroupComponent: DefineComponent<Record<string, any>>
  FormItemComponent: DefineComponent<Record<string, any>>
}
export declare function getModernShellComponents(): ModernShellComponents
