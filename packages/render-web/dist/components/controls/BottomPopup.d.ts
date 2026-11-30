import React from 'react';
export declare function RightChevron({ disabled }: {
    disabled?: boolean;
}): React.JSX.Element;
interface BottomPopupProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    onConfirm?: () => void;
    confirmText?: string;
    cancelText?: string;
    confirmVisible?: boolean;
    ariaLabel?: string;
    dataTestId?: string;
    children: React.ReactNode;
}
/**
 * TDesign Mobile 风格底部弹出层原语 — select / date / address 共用。
 * 通过 Portal 挂载到 document.body，并继承当前表单主题 CSS 变量。
 */
export default function BottomPopup({ open, onClose, title, onConfirm, confirmText, cancelText, confirmVisible, ariaLabel, dataTestId, children, }: BottomPopupProps): React.ReactPortal;
export {};
