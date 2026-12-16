/**
 * 统一 1.65px 线性 SVG 图标库（零框架依赖、零系统拟物 Emoji 违和感）。
 * 与 docs/design/form-icon-library.svg 保持 24×24 几何同源，供桌面、移动 H5 与小程序运行时复用。
 */

export type UiIconName =
  | 'mic'
  | 'stop'
  | 'camera'
  | 'keyboard'
  | 'sparkles'
  | 'vault'
  | 'relay'
  | 'check'
  | 'x'
  | 'eye'
  | 'eyeOff'
  | 'volumeOn'
  | 'volumeOff'
  | 'layers'
  | 'list'
  | 'doc'
  | 'send'
  | 'chevronDown'
  | 'chevronRight'
  | 'arrowRight'
  | 'arrowLeft'
  | 'shield'
  | 'photo'
  | 'edit'
  | 'desktop'
  | 'phone'
  | 'seal'
  | 'upload'
  | 'calendar'
  | 'pin'
  | 'search'
  | 'plus'
  | 'trash'
  | 'copy'
  | 'clipboard'
  | 'undo'
  | 'refresh'
  | 'sliders'
  | 'alert'
  | 'info'
  | 'clock'
  | 'save'
  | 'wifiOff'
  | 'bolt'
  | 'lock'

const PATHS: Record<UiIconName, string> = {
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0"/><path d="M12 17.5V21"/><path d="M8.5 21h7"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" stroke="none"/>',
  camera:
    '<path d="M3.5 8.5a2 2 0 0 1 2-2h2.2l1.4-2h5.8l1.4 2h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.4"/>',
  keyboard:
    '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M6.5 13h.01M10 13h.01M13.5 13h.01M17 13h.01M8 16h8"/>',
  sparkles:
    '<path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  vault:
    '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M15 14h2.5"/>',
  relay:
    '<path d="M15 5l5 5-5 5"/><path d="M20 10H9a5 5 0 0 0-5 5v4"/>',
  check: '<path d="M4.5 12.5l5 5 10-10.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>',
  eyeOff:
    '<path d="M3 3l18 18"/><path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a16.8 16.8 0 0 1-3.3 4.1"/><path d="M6.5 6.8C4 8.5 2.5 12 2.5 12s3.5 6 9.5 6c1.6 0 3.1-.4 4.4-1"/>',
  volumeOn:
    '<path d="M11 5.5L6.5 9.5H3.5v5h3L11 18.5z"/><path d="M15.2 9.2a4.2 4.2 0 0 1 0 5.6"/><path d="M18 6.5a8 8 0 0 1 0 11"/>',
  volumeOff: '<path d="M11 5.5L6.5 9.5H3.5v5h3L11 18.5z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>',
  layers: '<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z"/><path d="M3.5 12.5L12 17l8.5-4.5"/><path d="M3.5 16.5L12 21l8.5-4.5"/>',
  list: '<path d="M8 6.5h12M8 12h12M8 17.5h12"/><circle cx="4.5" cy="6.5" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="17.5" r="1" fill="currentColor" stroke="none"/>',
  doc: '<path d="M6.5 3.5h8l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-10.5a1.5 1.5 0 0 1-1.5-1.5v-15.5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M14 3.5v4.5h4.5"/><path d="M8.5 12h7M8.5 16h5"/>',
  send: '<path d="M12 19V5"/><path d="M6.5 10.5L12 5l5.5 5.5"/>',
  chevronDown: '<path d="M6.5 9.5L12 15l5.5-5.5"/>',
  chevronRight: '<path d="M9.5 6.5L15 12l-5.5 5.5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="M13.5 6.5L19 12l-5.5 5.5"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="M10.5 6.5L5 12l5.5 5.5"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.3-7.5 9.5-4.4-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M9 12.2l2 2 4-4.2"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="8.8" cy="10" r="1.4"/><path d="M20.5 16l-4.5-4.5-6.5 6.5"/>',
  edit: '<path d="M15.8 4.2l4 4L9.5 18.5 4.5 19.5l1-5z"/>',
  desktop: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18h3"/>',
  seal: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.8" stroke-dasharray="2 2"/><path d="M9 12.3l2 2 4.2-4.3"/>',
  upload: '<path d="M12 15.5V4.5"/><path d="M7.5 9L12 4.5 16.5 9"/><path d="M4 15.5v3a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5v-3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 9.5h17M8 3v3.5M16 3v3.5"/>',
  pin: '<path d="M12 21s6.5-5.8 6.5-11a6.5 6.5 0 1 0-13 0c0 5.2 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L20.5 20.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4.5 6.5h15"/><path d="M9.5 6.5V4.8A1.3 1.3 0 0 1 10.8 3.5h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7"/><path d="M6.5 6.5l1 13a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13"/><path d="M10 11v5.5M14 11v5.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5.5 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v.5"/>',
  clipboard: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z"/><path d="M8.5 11.5h7M8.5 15.5h4.5"/>',
  undo: '<path d="M8.5 7L4 11.5 8.5 16"/><path d="M4.5 11.5h10a5 5 0 1 1 0 10H12"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.1-5.2L20 9.5"/><path d="M20 4.5v5h-5"/>',
  sliders: '<path d="M4 7h3M11 7h9M4 12h9.5M17.5 12H20M4 17h4.5M12.5 17H20"/><circle cx="9" cy="7" r="2"/><circle cx="15.5" cy="12" r="2"/><circle cx="10.5" cy="17" r="2"/>',
  alert: '<path d="M12 3.8L21 19.5H3z"/><path d="M12 10v4.2"/><circle cx="12" cy="16.8" r=".7" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.2"/><circle cx="12" cy="8" r=".7" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7.5V12l3.2 2"/>',
  save: '<path d="M5 4.5h11.5L19.5 7.5v12a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-14A1 1 0 0 1 5 4.5z"/><path d="M8.5 4.5v5h6v-5"/><path d="M8 15h8"/>',
  wifiOff: '<path d="M3 3l18 18"/><path d="M5 9.8a11.5 11.5 0 0 1 5.2-2.2"/><path d="M14.5 7.7a11.5 11.5 0 0 1 4.5 2.1"/><path d="M8.5 13.5a6.5 6.5 0 0 1 2.8-1"/><path d="M15.8 13.8a6.5 6.5 0 0 0-.8-.5"/><circle cx="12" cy="18.2" r="1" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
}

export function uiIcon(name: UiIconName, opts: { size?: number; cls?: string } = {}): string {
  const size = opts.size ?? 16
  const cls = opts.cls ? ` ${opts.cls}` : ''
  return `<svg class="apf-ico${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`
}
