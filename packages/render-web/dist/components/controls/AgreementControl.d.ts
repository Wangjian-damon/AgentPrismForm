import React from 'react';
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
    };
    onChange?: (value: any, eventType?: string) => void;
}
/**
 * 协议勾选控件 — agreement（TDesign 圆形 Checkbox + 品牌色多协议链接与 true_value/false_value）
 */
export default function AgreementControl({ item, field, onChange }: ControlProps): React.JSX.Element;
export {};
