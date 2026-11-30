import type { FormItem, OptionItem } from '@agentprismform/core';
export declare function getRightIcon(type: string): 'arrow' | 'location' | 'search' | null;
export declare function shouldHideLabel(item: FormItem): boolean;
export declare function filterVisibleItems(items: FormItem[], fields: Record<string, {
    visible?: boolean;
}>): FormItem[];
export declare function getOptions(item: FormItem): OptionItem[];
export declare function getSubItems(item: FormItem): FormItem[];
export declare function getPlaceholder(item: FormItem): string;
