/**
 * 统一 1.65px 线性 SVG 图标库（零框架依赖、零系统拟物 Emoji 违和感）。
 * 与 docs/design/form-icon-library.svg 保持 24×24 几何同源，供桌面、移动 H5 与小程序运行时复用。
 */
export type UiIconName = 'mic' | 'stop' | 'camera' | 'keyboard' | 'sparkles' | 'vault' | 'relay' | 'check' | 'x' | 'eye' | 'eyeOff' | 'volumeOn' | 'volumeOff' | 'layers' | 'list' | 'doc' | 'send' | 'chevronDown' | 'chevronRight' | 'arrowRight' | 'arrowLeft' | 'shield' | 'photo' | 'edit' | 'desktop' | 'phone' | 'seal' | 'upload' | 'calendar' | 'pin' | 'search' | 'plus' | 'trash' | 'copy' | 'clipboard' | 'undo' | 'refresh' | 'sliders' | 'alert' | 'info' | 'clock' | 'save' | 'wifiOff' | 'bolt' | 'lock';
export declare function uiIcon(name: UiIconName, opts?: {
    size?: number;
    cls?: string;
}): string;
