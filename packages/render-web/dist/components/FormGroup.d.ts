import React from 'react';
import type { LabelPosition } from '@agentprismform/render';
import { type WebModernSkin } from '../modernSkin';
import type { WebTelemetryHandler } from '../inputExperience';
import type { WebCustomControlsMap, WebRenderControlFn } from '../customControls';
interface FormGroupProps {
    group: any;
    fields: Record<string, any>;
    onFieldChange?: (payload: {
        key: string;
        value: any;
        eventType?: string;
    }) => void;
    selectedKey?: string | null;
    onSelect?: (key: string) => void;
    themeLabelPosition?: LabelPosition;
    formCore?: any;
    skin?: WebModernSkin;
    collapsible?: boolean;
    showTrustBar?: boolean;
    readOnly?: boolean;
    onTelemetry?: WebTelemetryHandler;
    customControls?: WebCustomControlsMap;
    renderControl?: WebRenderControlFn;
}
export default function FormGroup({ group, fields, onFieldChange, selectedKey, onSelect, themeLabelPosition, formCore, skin, collapsible, showTrustBar, readOnly, onTelemetry, customControls, renderControl, }: FormGroupProps): React.JSX.Element;
export {};
