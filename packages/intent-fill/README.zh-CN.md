# @agentprismform/intent-fill（认知智填运行时）

> **语言**：[English](./README.md) | **简体中文**

给任意标准 JSON Schema / Zod v4 或 `FormSchema` 表单加上语音/文本/拍图智填能力：1ms 确定性快通道、本地/端侧 SLM 与视觉适配、主权红线（协议与手写签名绝不自动代勾）、可插拔领域适配包 SPI（`IntakeDomainPlugin` / `RemoteOptionsProvider` / `EntityResolver` / `completeSovereignAction` / `finalizeAsync`）、原位无头桥接器 `createFormCoreIntakeBridge`、6 套开箱皮肤（`./ui`）以及零 DOM/CSS 的 100% 无头包（`./browser`）。

## 安装

```bash
npm install @agentprismform/intent-fill
```

## 链接
- [在线沙盒（零后端）](https://wangjian-damon.github.io/AgentPrismForm/playground/?lang=zh)
- [实测基准（192 用例）](https://github.com/Wangjian-damon/AgentPrismForm/blob/main/docs/BENCHMARKS.zh-CN.md)
