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
export declare const UPLOAD_DEFAULTS: {
    readonly maxCount: 3;
    readonly quality: 0.8;
};
export type UploadFileView = {
    url: string;
    name?: string;
    status?: 'loading' | 'reload' | 'failed' | 'done';
};
export declare function resolveUploadMaxCount(props?: {
    maxCount?: number | null;
} | null): number;
export declare function resolveUploadQuality(props?: {
    quality?: number | null;
} | null): number;
/** FormCore 字段值 → TD Upload files */
export declare function urlsToUploadFiles(value: unknown): UploadFileView[];
/** TD Upload files / 宿主结果 → FormCore 提交值（url 字符串数组） */
export declare function uploadFilesToUrls(files: Array<{
    url?: string;
    name?: string;
} | string>): string[];
export declare function resolveSourceTypes(props?: {
    sourceType?: string[] | null;
} | null): string[];
