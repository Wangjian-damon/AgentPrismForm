import type { FormItem } from '@agentprismform/core';
/**
 * 宿主注入契约（Host Handlers，宿主处理函数）
 *
 * Vue / 小程序壳只提供交互；下列能力由消费方注入，Lab 内用本地样例兜底。
 * 不注入时：Search 用样例联想、Upload 只本地预览、验证码只倒计时不发码。
 */
export interface FormUiSearchSuggestion {
    code: string | number;
    name: string;
}
export interface FormUiUploadResult {
    url: string;
    name?: string;
}
export interface FormUiAddressOption {
    label: string;
    value: string;
    /** true = 仍有子级，走 Cascader lazy load */
    children?: FormUiAddressOption[] | true;
}
export interface FormUiHostHandlers {
    /** Search 联想；未注入时壳可用本地样例 */
    searchSuggest?: (query: string, ctx: {
        item: FormItem;
    }) => Promise<FormUiSearchSuggestion[]> | FormUiSearchSuggestion[];
    /**
     * 地址/地区子树；parent=null 表示根级。
     * 未注入时优先 `formCore._linkageFetcher`，再回退 SAMPLE_AREA_OPTIONS。
     */
    loadAddressChildren?: (parent: {
        value?: string | number;
        label?: string;
    } | null, ctx: {
        item: FormItem;
        url: string;
        level: number;
        path: Array<{
            value: string | number;
            label: string;
        }>;
    }) => Promise<FormUiAddressOption[]>;
    /** 图片上传；未注入时 Lab 仅本地 file 预览 */
    uploadFile?: (file: {
        path?: string;
        name?: string;
        size?: number;
        raw?: unknown;
    }, ctx: {
        item: FormItem;
    }) => Promise<FormUiUploadResult>;
    /** 发送验证码；未注入时只跑倒计时 UI */
    sendVerifyCode?: (ctx: {
        item: FormItem;
        /** 关联手机号字段值（若 schema 有） */
        mobile?: string;
    }) => Promise<void>;
    /**
     * 外跳任务/签名启动（task / signature / props.taskType）。
     * 若返回非 undefined 结果，壳层将其写回 FormCore（skipJump=true）。
     */
    launchTask?: (ctx: {
        key: string;
        taskType: string;
        taskCategory: string;
        item: FormItem;
        field: any;
    }) => Promise<any> | any;
    /**
     * 动态选择项加载（当 item.initOptions 为空时由宿主提供字典；不捏造默认选项）。
     */
    loadSelectOptions?: (ctx: {
        item: FormItem;
    }) => Promise<Array<{
        code: string | number;
        name: string;
    }>> | Array<{
        code: string | number;
        name: string;
    }>;
}
/** provide / 全局注入用的 key（Vue） */
export declare const FORM_UI_HOST_HANDLERS_KEY = "formUiHostHandlers";
