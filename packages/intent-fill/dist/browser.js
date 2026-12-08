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
 * 纯端侧 / 浏览器 / WebView / React Native / 小程序安全入口（100% 零 node:* 依赖）。
 * 排除仅服务端使用的本地文件持久化 intakeManager.ts 与 mcpEnrichmentClient.ts。
 */
const core_1 = require("@agentprismform/core");
const localTransport_1 = require("./ui/localTransport");
(0, localTransport_1.registerDefaultFormCoreFactory)((schema) => new core_1.FormCore(schema));
var jsonSchemaAdapter_1 = require("./jsonSchemaAdapter");
Object.defineProperty(exports, "fromJsonSchema", { enumerable: true, get: function () { return jsonSchemaAdapter_1.fromJsonSchema; } });
Object.defineProperty(exports, "isJsonSchema", { enumerable: true, get: function () { return jsonSchemaAdapter_1.isJsonSchema; } });
Object.defineProperty(exports, "ensureFormSchema", { enumerable: true, get: function () { return jsonSchemaAdapter_1.ensureFormSchema; } });
__exportStar(require("./types"), exports);
__exportStar(require("./slicer"), exports);
__exportStar(require("./dictionaries"), exports);
__exportStar(require("./adapters"), exports);
__exportStar(require("./planner"), exports);
__exportStar(require("./fastPath"), exports);
__exportStar(require("./session"), exports);
__exportStar(require("./profileVault"), exports);
__exportStar(require("./speedFill"), exports);
__exportStar(require("./cognitive"), exports);
__exportStar(require("./providers"), exports);
__exportStar(require("./ui/transport"), exports);
__exportStar(require("./ui/stateProjection"), exports);
__exportStar(require("./ui/localTransport"), exports);
__exportStar(require("./ui/theme"), exports);
__exportStar(require("./ui/interaction"), exports);
__exportStar(require("./ui/focusDeck"), exports);
__exportStar(require("./ui/proseComposer"), exports);
__exportStar(require("./ui/localVault"), exports);
__exportStar(require("./ui/surfaceCatalog"), exports);
__exportStar(require("./ui/controller"), exports);
__exportStar(require("./ui/mountCognitiveIntake"), exports);
