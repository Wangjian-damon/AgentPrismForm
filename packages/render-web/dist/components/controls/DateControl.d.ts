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
 * 日期控件 — TDesign Cell + 底部 DateTimePicker 弹出层（YYYY / YYYY-MM / YYYY-MM-DD / dateRange / 长期有效）
 */
export default function DateControl({ item, field, onChange }: ControlProps): React.JSX.Element;
export {};
