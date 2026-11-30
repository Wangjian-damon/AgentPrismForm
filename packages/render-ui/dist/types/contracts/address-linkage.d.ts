/**
 * 地址级联 ↔ TDesign Cascader lazy `load`
 *
 * 数据源优先级：
 * 1. 宿主 `loadAddressChildren`
 * 2. `formCore._linkageFetcher`（demo / 生产 bridge 挂载）
 * 3. 静态 SAMPLE_AREA_OPTIONS（无 fetcher 时）
 */
export type AddressLinkageParams = {
    province_code: string;
    city_code: string;
    district_code: string;
    town_code?: string;
};
export type AddressLinkageOption = {
    adcode: string;
    name: string;
};
export type AddressCascaderOption = {
    label: string;
    value: string;
    /** true = 懒加载子级（TD Cascader load） */
    children?: AddressCascaderOption[] | true;
};
export type AddressFetchFn = (params: AddressLinkageParams, url: string) => Promise<{
    data: AddressLinkageOption[] | null;
}>;
export declare function mapLevelCap(adcode: string, defaultLevel?: number): number;
export declare function linkageToCascaderOptions(list: AddressLinkageOption[] | null | undefined, opts?: {
    lazy?: boolean;
    level?: number;
    maxLevel?: number;
}): AddressCascaderOption[];
/** 根据已选路径拼 fetcher params（对齐 AddressControl） */
export declare function buildLinkageParams(selectedPath: Array<{
    value: string | number;
}>): AddressLinkageParams;
export declare function resolveAddressFetcher(hostLoad?: (parent: {
    value?: string | number;
    label?: string;
} | null, ctx: {
    url: string;
    level: number;
    path: Array<{
        value: string | number;
        label: string;
    }>;
}) => Promise<AddressCascaderOption[]>, formCore?: {
    _linkageFetcher?: AddressFetchFn;
}): {
    mode: 'host' | 'fetcher' | 'sample';
    fetchRoot: (url: string, maxLevel: number) => Promise<AddressCascaderOption[]>;
    loadChild: (node: {
        value: string | number;
        label?: string;
    }, ctx: {
        url: string;
        path: Array<{
            value: string | number;
            label: string;
        }>;
        maxLevel: number;
    }) => Promise<AddressCascaderOption[]>;
};
