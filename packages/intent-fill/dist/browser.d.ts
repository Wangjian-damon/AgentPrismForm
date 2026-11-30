/**
 * 纯端侧 / 浏览器 / WebView / React Native / 小程序安全入口（100% 零 node:* 依赖）。
 * 排除仅服务端使用的本地文件持久化 intakeManager.ts。
 */
export * from './types';
export * from './slicer';
export * from './dictionaries';
export * from './adapters';
export * from './planner';
export * from './fastPath';
export * from './session';
