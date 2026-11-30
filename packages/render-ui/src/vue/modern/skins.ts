import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { ModernShellSkin, ModernThemeOverride } from '../../contracts/modern-theme'
import type { ModernKeyboardPolicy } from '../../contracts/input-experience'
import type { FormTelemetryHandler } from '../../contracts/telemetry'
import type { ModernLocale } from '../../contracts/i18n'
import type { ModernCustomControlsMap } from '../../contracts/custom-controls'

export { normalizeModernLocale, getModernMessages } from '../../contracts/i18n'
export type { ModernLocale, ModernUiMessages } from '../../contracts/i18n'
export { resolveCustomControl } from '../../contracts/custom-controls'
export type {
  ModernCustomControlProps,
  ModernCustomControlsMap,
} from '../../contracts/custom-controls'

export {
  BRAND_THEME_PRESETS,
  MODERN_SKINS,
  MODERN_SKIN_LIST,
  resolveModernThemeVars,
  resolveShowTrustBar,
  isFieldFilledValue,
  computeFormProgress,
  formatFintechNumberPreview,
} from '../../contracts/modern-theme'
export type {
  ModernShellSkin,
  ModernThemeOverride,
  ModernSkinDefinition,
  BrandThemePreset,
  GroupProgressSummary,
  FormProgressSummary,
} from '../../contracts/modern-theme'

export {
  resolveModernKeyboardKind,
  shouldUseCustomKeyboard,
  getKeyboardMeta,
  sanitizeByKeyboardKind,
  formatInputDisplayValue,
  stripDisplayFormatting,
  isSensitiveField,
  maskSensitiveValue,
} from '../../contracts/input-experience'
export type {
  ModernKeyboardKind,
  ModernKeyboardPolicy,
  InputLikeItem,
} from '../../contracts/input-experience'

export {
  createAsyncValidationGuard,
  validateListSubItems,
  evaluateDerivedSummaries,
} from '../../contracts/advanced-form'
export type {
  AsyncValidationGuard,
  ListSubItemLike,
  ListItemLike,
  ListValidationResult,
  DerivedSummarySpec,
  DerivedSummaryItem,
} from '../../contracts/advanced-form'

export { createFormTelemetryCollector } from '../../contracts/telemetry'
export type {
  FormTelemetryEventType,
  FormTelemetryEvent,
  FormTelemetryHandler,
  FieldTelemetryStats,
  FormTelemetrySummary,
} from '../../contracts/telemetry'

export {
  validateCnIdcardChecksum,
  validateBankCardLuhn,
  validateCnMobile,
  validateNumericRange,
  validateDateRangeValue,
  validateUploadFile,
  runFieldAlgorithmCheck,
} from '../../contracts/validators'
export type { AlgorithmCheckResult } from '../../contracts/validators'

export const MODERN_SHELL_SKIN_KEY: InjectionKey<
  ModernShellSkin | Ref<ModernShellSkin> | ComputedRef<ModernShellSkin>
> = Symbol('formRenderModernSkin')

export const MODERN_THEME_OVERRIDE_KEY: InjectionKey<
  ModernThemeOverride | Ref<ModernThemeOverride | null> | ComputedRef<ModernThemeOverride | null> | null
> = Symbol('formRenderModernThemeOverride')

export const MODERN_COLLAPSIBLE_KEY: InjectionKey<
  boolean | Ref<boolean> | ComputedRef<boolean>
> = Symbol('formRenderModernCollapsible')

export const MODERN_KEYBOARD_POLICY_KEY: InjectionKey<
  ModernKeyboardPolicy | Ref<ModernKeyboardPolicy> | ComputedRef<ModernKeyboardPolicy>
> = Symbol('formRenderModernKeyboardPolicy')

export const MODERN_READONLY_KEY: InjectionKey<
  boolean | Ref<boolean> | ComputedRef<boolean>
> = Symbol('formRenderModernReadonly')

export const MODERN_TELEMETRY_KEY: InjectionKey<
  FormTelemetryHandler | Ref<FormTelemetryHandler | null> | ComputedRef<FormTelemetryHandler | null> | null
> = Symbol('formRenderModernTelemetry')

export const MODERN_LOCALE_KEY: InjectionKey<
  ModernLocale | Ref<ModernLocale> | ComputedRef<ModernLocale>
> = Symbol('formRenderModernLocale')

export const MODERN_CUSTOM_CONTROLS_KEY: InjectionKey<
  ModernCustomControlsMap | Ref<ModernCustomControlsMap | null> | ComputedRef<ModernCustomControlsMap | null> | null
> = Symbol('formRenderModernCustomControls')
