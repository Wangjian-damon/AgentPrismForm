import React from 'react';
interface ControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
    };
    onChange?: (value: any, eventType?: string) => void;
}
export default function ImageUploadControl({ item, field, onChange }: ControlProps): React.JSX.Element;
export {};
