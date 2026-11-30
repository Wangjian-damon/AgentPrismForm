import React from 'react';
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
        showValue?: string;
        province?: string;
        city?: string;
        country?: string;
    };
    onChange?: (value: any, eventType?: string, extraFields?: Record<string, any>) => void;
    formCore?: any;
}
export default function AddressControl({ item, field, onChange, formCore }: ControlProps): React.JSX.Element;
export {};
