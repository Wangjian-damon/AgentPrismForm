/**
 * 小程序版 useFormRender — 将 FormCore 状态桥接到 resolveSchema。
 *
 * 用法:
 *   const bridge = createFormBridge(schema, formCore)
 *   bridge.onUpdate((groups, fields) => this.setData({ groups, fields }))
 */
import { createFormRenderState } from '@agentprismform/render'
import { cloneField, cloneFields } from './helpers'

export function createFormBridge(schema, formCore) {
  var state = createFormRenderState(schema)
  var fields = {}
  var listeners = []

  // 初始同步
  fields = cloneFields(formCore.fields)
  state.update(fields)

  function notify() {
    fields = cloneFields(formCore.fields)
    state.update(fields)
    for (var j = 0; j < listeners.length; j++) {
      listeners[j](state.groups, fields)
    }
  }

  // 监听 afterChange
  formCore.on('afterChange', notify)

  return {
    groups: state.groups,
    fields: fields,
    formCore: formCore,
    onUpdate: function (fn) {
      listeners.push(fn)
    },
    destroy: function () {
      formCore.off('afterChange', notify)
      listeners = []
    },
  }
}
