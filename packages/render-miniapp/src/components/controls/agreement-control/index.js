Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    checked: false,
    labelText: '本人已阅读并同意相关协议',
  },
  observers: {
    'item, field.value': function () {
      var item = this.properties.item || {}
      var props = item.props || {}
      var trueValue = props.trueValue != null ? props.trueValue : 'true'
      var v = this.properties.field.value
      var checked = v === trueValue || v === true || v === 1 || v === '1'
      this.setData({
        checked: checked,
        labelText: item.label || props.guideText || '本人已阅读并同意相关协议',
      })
    },
  },
  methods: {
    onToggle() {
      if (this.properties.field.disabled) return
      var props = (this.properties.item || {}).props || {}
      var trueValue = props.trueValue != null ? props.trueValue : 'true'
      var falseValue = props.falseValue != null ? props.falseValue : ''
      var next = this.data.checked ? falseValue : trueValue
      this.triggerEvent('change', { value: next, eventType: 'pickChange' })
    },
  },
})
