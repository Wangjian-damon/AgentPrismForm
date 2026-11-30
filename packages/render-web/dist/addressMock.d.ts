import type { OptionItem } from '@agentprismform/core';
export interface PreviewLinkageOption {
    adcode: string;
    name: string;
    brother?: PreviewLinkageOption[];
}
export type PreviewFetchLinkageFn = (params: {
    province_code: string;
    city_code: string;
    district_code: string;
    town_code?: string;
}, url: string) => Promise<{
    data: PreviewLinkageOption[] | null;
}>;
/**
 * createPreviewAddressFetcher（预览地址拉取）
 * 仅供本机试填；data=null 表示层级结束。
 */
export declare function createPreviewAddressFetcher(options?: OptionItem[]): PreviewFetchLinkageFn;
