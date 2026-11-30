import type { FormWebHostHandlers } from './hostHandlersTypes';
export type { FormWebHostHandlers, FormWebUploadResult } from './hostHandlersTypes';
export { createPreviewHostHandlers } from './previewHostHandlers';
export declare const FormWebHostHandlersContext: import("react").Context<FormWebHostHandlers>;
export declare function useFormWebHostHandlers(): FormWebHostHandlers | null;
