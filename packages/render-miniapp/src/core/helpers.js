/**
 * Pure helper functions for form-render-miniapp bridge.
 * Extracted for testability — no FormCore or platform dependencies.
 */

/**
 * Clone a single form field, extracting only UI-relevant properties.
 * This is the data shape that gets passed to setData() in the miniapp page.
 *
 * @param {Object} f - FormCore field object
 * @returns {Object} Cloned field with UI-relevant properties only
 */
function cloneField(f) {
  return {
    value: f.value,
    showValue: f.showValue,
    visible: f.visible,
    disabled: f.disabled,
    errMsg: f.errMsg,
    warningMsg: f.warningMsg,
  }
}

/**
 * Clone all fields from a FormCore fields dictionary.
 *
 * @param {Record<string, Object>} fieldsObj - FormCore.fields object
 * @returns {Record<string, Object>} Cloned fields dictionary
 */
function cloneFields(fieldsObj) {
  var fs = {}
  var keys = Object.keys(fieldsObj)
  for (var i = 0; i < keys.length; i++) {
    fs[keys[i]] = cloneField(fieldsObj[keys[i]])
  }
  return fs
}

module.exports = {
  cloneField: cloneField,
  cloneFields: cloneFields,
}
