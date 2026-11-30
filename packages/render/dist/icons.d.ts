/** 右侧图标类型 */
export type IconType = 'arrow' | 'location' | 'search' | null;
/**
 * 根据控件类型返回右侧应展示的图标类型。
 * null 表示无图标。
 */
export declare function getRightIcon(type: string): IconType;
