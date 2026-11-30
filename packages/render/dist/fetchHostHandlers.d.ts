/**
 * 零依赖标准 Fetch 宿主适配器工厂（createFetchHostHandlers）：
 * 供 Vue 3（render-vue / render-ui）与 React 18（render-web）共同使用，
 * 将常见的短信发码、文件上传、远程联想、地区懒加载与动态选项回调压缩为 3–5 行配置。
 */
export interface FetchHostHandlersOptions {
    /** 短信验证码发送接口（POST JSON：{ mobile, fieldKey }） */
    smsUrl?: string;
    /** 图片/附件上传接口（POST multipart/form-data） */
    uploadUrl?: string;
    /** 上传 FormData 的字段名，默认 'file' */
    uploadFieldName?: string;
    /** 远程联想搜索接口（GET ?q=<query>&key=<fieldKey>） */
    searchUrl?: string;
    /** 地区/级联懒加载接口（GET ?parent=<value>&level=<level>&key=<fieldKey>） */
    addressUrl?: string;
    /** 动态下拉选项接口（GET ?key=<fieldKey>） */
    selectOptionsUrl?: string;
    /** 自定义请求头（支持静态对象或动态函数，便于注入 Authorization Token） */
    headers?: Record<string, string> | (() => Record<string, string> | Promise<Record<string, string>>);
    /** 自定义 fetch 实现（默认使用全局 fetch；便于单测或注入拦截器） */
    fetchImpl?: (input: string, init?: Record<string, any>) => Promise<{
        ok: boolean;
        status: number;
        json: () => Promise<any>;
    }>;
    /** 请求 credentials 策略（如 'include' | 'same-origin' | 'omit'） */
    credentials?: 'include' | 'same-origin' | 'omit';
    /** 自定义上传响应解析器（默认兼容 { url, name } 与 { data: { url, name } }） */
    parseUploadResponse?: (json: any, file: {
        name?: string;
    }) => {
        url: string;
        name?: string;
    };
    /** 自定义外跳任务处理（签名、地图选点、实名认证等） */
    launchTask?: (ctx: {
        key: string;
        taskType: string;
        taskCategory: string;
        item: any;
        field: any;
    }) => Promise<any> | any;
}
export interface UniversalHostHandlers {
    sendVerifyCode?: (ctx: {
        item: any;
        mobile?: string;
    }) => Promise<void>;
    uploadFile?: (file: {
        path?: string;
        name?: string;
        size?: number;
        raw?: unknown;
    }, ctx: {
        item: any;
    }) => Promise<{
        url: string;
        name?: string;
    }>;
    searchSuggest?: (query: string, ctx: {
        item: any;
    }) => Promise<Array<{
        code: string | number;
        name: string;
    }>>;
    loadAddressChildren?: (parent: {
        value?: string | number;
        label?: string;
    } | null, ctx: {
        item: any;
        url: string;
        level: number;
        path: Array<{
            value: string | number;
            label: string;
        }>;
    }) => Promise<Array<{
        label: string;
        value: string;
        children?: any;
    }>>;
    loadSelectOptions?: (ctx: {
        item: any;
    }) => Promise<Array<{
        code: string | number;
        name: string;
    }>>;
    launchTask?: (ctx: {
        key: string;
        taskType: string;
        taskCategory: string;
        item: any;
        field: any;
    }) => Promise<any> | any;
}
export declare function createFetchHostHandlers(options?: FetchHostHandlersOptions): UniversalHostHandlers;
