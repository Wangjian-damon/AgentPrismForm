"use strict";
/**
 * 外部能力标准插件契约（External Provider SPI，服务提供者接口）：
 * 核心引擎严禁与某一个本地 4B 模型、固定地图服务或私有账号体系硬耦合。
 * 所有高精 OCR、通用语义抽取、地图地址反查、工商检索、流式语音与用户资料源
 * 均通过本契约标准接入，输出统一进入 CognitiveIntakeSession 的三层置信与防臆测护栏。
 */
Object.defineProperty(exports, "__esModule", { value: true });
