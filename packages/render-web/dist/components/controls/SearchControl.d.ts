import React from 'react';
import { buildWebSearchInjects, normalizeWebSearchOption } from '../../searchHelpers';
export { buildWebSearchInjects, normalizeWebSearchOption };
/** ControlProps（控件属性） */
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
    };
    formCore?: {
        fields?: Record<string, {
            value?: any;
            city?: string;
            showValue?: string;
        }>;
        fetchApi?: (apiId: string, injects?: Record<string, any>) => Promise<any>;
    };
    onChange?: (value: any, eventType?: string, extraFields?: Record<string, any>) => void;
}
/**
 * SearchControl（搜索控件 — 对齐 TDesign Search shape="square" + resultList）
 * 通过 FormCore（表单核心运行时）调用已登记的搜索 API；不直接访问网络。
 */
export default function SearchControl({ item, field, formCore, onChange }: ControlProps): React.JSX.Element;
