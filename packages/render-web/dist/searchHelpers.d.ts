/**
 * React Web SearchControl 纯函数辅助模块（与 form-render-ui search-config 对齐）。
 * 拆分为独立 .ts 文件以方便非 JSX 环境下的单元测试直接导入。
 */
/** 根据 reqExtraKeys 组装搜索接口请求附加参数（支持 sourcePath 与 address 城市提取） */
export declare function buildWebSearchInjects(keyword: string, itemProps: Record<string, any> | undefined, fields: Record<string, {
    value?: any;
    city?: string;
    showValue?: string;
}> | undefined): Record<string, any>;
/** 规范化搜索结果条目（支持 valueCustomKey） */
export declare function normalizeWebSearchOption(option: any, valueCustomKey?: string): {
    code: string;
    name: string;
    raw: Record<string, any>;
};
