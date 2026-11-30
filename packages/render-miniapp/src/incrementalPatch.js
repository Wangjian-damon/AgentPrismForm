/**
 * 微信小程序字段级增量 setData 补丁计算器（面向 40+ 字段超长尽调表单）。
 * 仅输出发生变化的 `fields.<key>` 路径，避免整包 setData 序列化导致长表打字掉帧。
 */

function shallowFieldEqual(a, b) {
  if (a === b) return true
  if (!a || !b) return false
  if (a.visible !== b.visible) return false
  if (a.disabled !== b.disabled) return false
  if (a.required !== b.required) return false
  if (a.errMsg !== b.errMsg) return false
  if (a.warningMsg !== b.warningMsg) return false
  if (a.showValue !== b.showValue) return false
  if (a.value === b.value) return true
  try {
    return JSON.stringify(a.value) === JSON.stringify(b.value)
  } catch (e) {
    return false
  }
}

/**
 * 对比前后 fields 快照，生成微信 setData 可直接消费的增量路径 patch。
 * @returns {{ patch: Record<string, any>, changedKeys: string[], visibilityChanged: boolean }}
 */
function diffFieldStatesToSetDataPatch(prevFields, nextFields) {
  var prev = prevFields || {}
  var next = nextFields || {}
  var patch = {}
  var changedKeys = []
  var visibilityChanged = false

  var allKeys = Object.keys(next)
  var prevKeys = Object.keys(prev)
  for (var p = 0; p < prevKeys.length; p++) {
    if (allKeys.indexOf(prevKeys[p]) === -1) allKeys.push(prevKeys[p])
  }

  for (var i = 0; i < allKeys.length; i++) {
    var k = allKeys[i]
    var a = prev[k]
    var b = next[k]
    if (!shallowFieldEqual(a, b)) {
      patch['fields.' + k] = b === undefined ? null : b
      changedKeys.push(k)
      var prevVis = a ? a.visible !== false : true
      var nextVis = b ? b.visible !== false : true
      if (prevVis !== nextVis) visibilityChanged = true
    }
  }

  return {
    patch: patch,
    changedKeys: changedKeys,
    visibilityChanged: visibilityChanged,
  }
}

module.exports = {
  shallowFieldEqual: shallowFieldEqual,
  diffFieldStatesToSetDataPatch: diffFieldStatesToSetDataPatch,
}
