"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureFormSchema = exports.isJsonSchema = exports.fromJsonSchema = void 0;
/**
 * 零框架依赖可嵌入 CIP 2.0 桌面 + 移动 H5 交互组件入口（100% 零 node:* 依赖）。
 * 支持 React / Vue / 原生 HTML / 手机 WebView 5 行代码接入：
 *
 * ```ts
 * import { mountCognitiveIntake, createHttpCognitiveTransport } from '@agentprismform/intent-fill/ui'
 * mountCognitiveIntake(document.getElementById('root')!, {
 *   transport: createHttpCognitiveTransport({ baseUrl: '' }),
 * })
 * ```
 */
const core_1 = require("@agentprismform/core");
const localTransport_1 = require("./ui/localTransport");
(0, localTransport_1.registerDefaultFormCoreFactory)((schema) => new core_1.FormCore(schema));
var jsonSchemaAdapter_1 = require("./jsonSchemaAdapter");
Object.defineProperty(exports, "fromJsonSchema", { enumerable: true, get: function () { return jsonSchemaAdapter_1.fromJsonSchema; } });
Object.defineProperty(exports, "isJsonSchema", { enumerable: true, get: function () { return jsonSchemaAdapter_1.isJsonSchema; } });
Object.defineProperty(exports, "ensureFormSchema", { enumerable: true, get: function () { return jsonSchemaAdapter_1.ensureFormSchema; } });
__exportStar(require("./ui/index"), exports);
