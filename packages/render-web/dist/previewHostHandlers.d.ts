/**
 * 预览级宿主工厂（无 React 依赖，供 node 合同测试与 InstantPreview 共用）
 */
import type { FormWebHostHandlers } from './hostHandlersTypes';
export type { FormWebHostHandlers, FormWebUploadResult } from './hostHandlersTypes';
/**
 * 可演示上传预览与发码钩子，不声称生产 API 成功。
 */
export declare function createPreviewHostHandlers(options?: {
    onSendVerifyCode?: FormWebHostHandlers['sendVerifyCode'];
}): FormWebHostHandlers;
