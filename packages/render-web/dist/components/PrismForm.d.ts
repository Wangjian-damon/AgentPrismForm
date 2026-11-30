import React from 'react';
import { FormCore, type FormSchema, type StorageAdapter } from '@agentprismform/core';
import type { FormWebHostHandlers } from '../hostHandlers';
import type { WebCustomControlsMap, WebRenderControlFn } from '../customControls';
import type { WebFormMode, WebModernSkin, WebModernThemeOverride } from '../modernSkin';
import type { WebTelemetryHandler } from '../inputExperience';
import { type WebLocale } from '../i18n';
export interface PrismFormThemeConfig {
    skin?: WebModernSkin;
    override?: WebModernThemeOverride | null;
    formMode?: WebFormMode;
    showProgressBar?: boolean;
    readOnly?: boolean;
    submitText?: string;
    locale?: WebLocale;
}
export interface PrismFormBundle {
    schema: FormSchema;
    themeConfig?: PrismFormThemeConfig | null;
}
export interface PrismFormHandle {
    validate: () => boolean;
    getValues: () => Record<string, any>;
    setValue: (key: string, value: any, options?: {
        skipVerify?: boolean;
        eventType?: string;
    }) => void;
    reset: (nextInitialValues?: Record<string, any>) => Promise<void>;
    getCore: () => FormCore | null;
}
export interface PrismFormProps {
    /** Raw FormSchema (optional if `bundle` is provided) */
    schema?: FormSchema | null;
    /** Finalized form.bundle.json ({ schema, themeConfig }) from release-export / scaffold-host */
    bundle?: PrismFormBundle | null;
    /** Optional ThemeConfigJson overrides */
    themeConfig?: PrismFormThemeConfig | null;
    /** Initial values passed into FormCore.init() */
    initialValues?: Record<string, any>;
    /** Visual skin: 'fin-minimal' | 'clean-outline' | 'bank-card' | 'tdesign' */
    skin?: WebModernSkin;
    /** Brand color / radius / density / trust bar overrides */
    themeOverride?: WebModernThemeOverride | null;
    /** Layout mode: 'flat' | 'collapsible' | 'step' */
    formMode?: WebFormMode;
    /** Show top progress bar & jump-to-next-required button */
    showProgressBar?: boolean;
    /** Review Mode (read-only + sensitive field masking) */
    readOnly?: boolean;
    /** UI language: 'zh-CN' | 'en-US' */
    locale?: WebLocale;
    /** Business handlers (sendVerifyCode / uploadFile / launchTask / loadSelectOptions) */
    hostHandlers?: FormWebHostHandlers | null;
    /** Partial widget override or custom control registry */
    customControls?: WebCustomControlsMap;
    /** Optional render-prop hook for custom field rendering */
    renderControl?: WebRenderControlFn;
    /** Optional telemetry callback */
    onTelemetry?: WebTelemetryHandler;
    /** Optional custom StorageAdapter (defaults to in-memory Map) */
    storageAdapter?: StorageAdapter;
    /** Submit button label override */
    submitText?: string;
    /** Whether to render the built-in submit button (default true) */
    showSubmit?: boolean;
    /** External submitting state override */
    submitting?: boolean;
    /** Max container width (default 680) */
    maxWidth?: number | string;
    /** Optional custom footer replacing the built-in submit button */
    footer?: React.ReactNode;
    /** Called with validated payload on submit */
    onSubmit?: (data: Record<string, any>) => void | Promise<void>;
    /** Called whenever field values change */
    onChange?: (payload: {
        values: Record<string, any>;
        fields: Record<string, any>;
    }) => void;
    /** Called when submit validation fails */
    onValidateError?: (payload: {
        firstErrorKey: string | null;
        errors: Record<string, string>;
    }) => void;
}
/**
 * 开箱即用的 React 18 高层表单门面组件（<PrismForm>）：
 * 自动接管 FormCore 生命周期、单字段失焦校验、条件联动、双语切换、校验滚屏定位与提交。
 */
declare const PrismForm: React.ForwardRefExoticComponent<PrismFormProps & React.RefAttributes<PrismFormHandle>>;
export default PrismForm;
