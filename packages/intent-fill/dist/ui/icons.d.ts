/**
 * 统一 1.5px 线性 SVG 图标库（零框架依赖、零系统拟物 Emoji 违和感）。
 */
export type UiIconName = 'mic' | 'stop' | 'camera' | 'keyboard' | 'sparkles' | 'vault' | 'relay' | 'check' | 'x' | 'eye' | 'eyeOff' | 'volumeOn' | 'volumeOff' | 'layers' | 'list' | 'doc' | 'send' | 'chevronDown' | 'arrowRight' | 'shield' | 'photo' | 'edit' | 'desktop' | 'phone' | 'seal';
export declare function uiIcon(name: UiIconName, opts?: {
    size?: number;
    cls?: string;
}): string;
