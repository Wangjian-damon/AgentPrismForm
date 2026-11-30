import React from 'react';
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
    };
    onChange?: (value: any, eventType?: string) => void;
    formCore?: any;
}
export default function VerifyCodeControl({ item, field, onChange, formCore }: ControlProps): React.JSX.Element;
export {};
