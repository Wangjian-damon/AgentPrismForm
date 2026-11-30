import React from 'react';
interface UniversalControlProps {
    item: any;
    field?: {
        value?: any;
        disabled?: boolean;
    };
    onChange?: (value: any, eventType?: string) => void;
}
/** 开关控件（switch） */
export declare function SwitchControl({ item, field, onChange }: UniversalControlProps): React.JSX.Element;
/** 平铺单选/多选标签组（radioGroup / checkboxGroup） */
export declare function ChoiceGroupControl({ item, field, onChange }: UniversalControlProps): React.JSX.Element;
/** 步进器（stepper） */
export declare function StepperControl({ item, field, onChange }: UniversalControlProps): React.JSX.Element;
/** 评分控件（rate） */
export declare function RateControl({ item, field, onChange }: UniversalControlProps): React.JSX.Element;
/** 通用文件上传（fileUpload：PDF/Word/Excel/ZIP 等附件） */
export declare function FileUploadControl({ item, field, onChange }: UniversalControlProps): React.JSX.Element;
export {};
