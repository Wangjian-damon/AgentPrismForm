Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    localValue: '',
    inputType: 'text',
    isTextarea: false,
  },
  observers: {
    'field.value': function (v) {
      if (v == null || v === '') {
        this.setData({ localValue: '' })
      } else {
        this.setData({ localValue: String(v) })
      }
    },
    'item.type, item.props': function () {
      var item = this.properties.item || {}
      var t = item.type
      var p = item.props || {}
      var typeMap = { number: 'digit', phone: 'number', idcard: 'idcard', bankCard: 'number' }
      var kb = p.keyboardType
      var inputType = kb === 'idcard' || kb === 'digit' || kb === 'number' ? kb : (typeMap[t] || 'text')
      this.setData({
        inputType: inputType,
        isTextarea: t === 'textarea',
        prefixText: p.prefix ? String(p.prefix) : '',
        suffixText: p.suffix ? String(p.suffix) : (p.unit ? String(p.unit) : ''),
      })
    },
  },
  methods: {
    onInput(e) {
      this.setData({ localValue: e.detail.value })
    },
    onBlur(e) {
      var val = (e.detail.value || '').trim()
      this.setData({ localValue: val })
      this.triggerEvent('change', { value: val, eventType: 'inputBlur' })
    },
  },
})
