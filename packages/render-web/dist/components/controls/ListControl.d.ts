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
 * 可重复子表单 — list（TDesign 卡片分组风格）
 * 支持添加/删除行，每行渲染 subItems 定义的字段。
 */
export default function ListControl({ item, field, onChange }: ControlProps): React.JSX.Element;
export {};
