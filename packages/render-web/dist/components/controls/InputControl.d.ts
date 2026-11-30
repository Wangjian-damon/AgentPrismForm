import React from 'react';
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
    };
    onChange?: (value: any, eventType?: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
}
/**
 * 输入型控件 — input / textarea / number / idcard / phone / bankCard / date
 * 移动 WebView 规避 HTML type="number" 导致的 maxlength 失效与非法字符问题，
 * 统一走 type="text"|"tel"|"date" + inputMode + 实时防呆清洗；展示态分段不污染原值。
 */
export default function InputControl({ item, field, onChange, onFocus, onBlur }: ControlProps): React.JSX.Element;
export {};
