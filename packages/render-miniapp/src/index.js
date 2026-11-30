/**
 * @agentprismform/render-miniapp — 微信小程序渲染引擎
 *
 * 使用方式（小程序页面或组件的 JS 中）:
 *
 *   const { createFormBridge } = require('@agentprismform/render-miniapp')
 *
 *   Page({
 *     onLoad() {
 *       const bridge = createFormBridge(schema, formCore)
 *       bridge.onUpdate((groups, fields) => {
 *         this.setData({ groups, fields })
 *       })
 *       this.setData({ groups: bridge.groups, fields: bridge.fields })
 *     }
 *   })
 *
 * WXML 中直接使用 form-render 组件:
 *
 *   <form-render groups="{{groups}}" fields="{{fields}}" />
 *
 * 需要在 app.json 或页面的 json 中注册组件路径:
 *
 *   {
 *     "usingComponents": {
 *       "form-render": "path/to/@agentprismform/render-miniapp/src/components/form-render/index"
 *     }
 *   }
 */

exports.createFormBridge = require('./core/bridge').createFormBridge
exports.validators = require('./core/validators')
exports.incrementalPatch = require('./incrementalPatch')
