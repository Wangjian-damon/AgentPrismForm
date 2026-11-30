Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    isRange: false,
    singleValue: '',
    rangeStart: '',
    rangeEnd: '',
    allowLongTerm: false,
    minDate: '',
    maxDate: '',
    pickerFields: 'day',
  },
  observers: {
    'item.type, item.props': function () {
      var item = this.properties.item || {}
      var p = item.props || {}
      var fields = p.dateType === 'year' || p.fields === 'year'
        ? 'year'
        : p.dateType === 'month' || p.fields === 'month'
          ? 'month'
          : 'day'
      this.setData({
        isRange: item.type === 'dateRange',
        allowLongTerm: Boolean(p.allowLongTerm),
        minDate: p.minDate ? String(p.minDate) : '',
        maxDate: p.maxDate ? String(p.maxDate) : '',
        pickerFields: fields,
      })
    },
    'field.value': function (v) {
      if (this.data.isRange || this.properties.item.type === 'dateRange') {
        var start = ''
        var end = ''
        if (Array.isArray(v)) {
          start = String(v[0] || '')
          end = String(v[1] || '')
        } else if (v && typeof v === 'object') {
          start = String(v.start || '')
          end = String(v.end || '')
        }
        this.setData({ rangeStart: start, rangeEnd: end, isRange: true })
      } else {
        this.setData({
          singleValue: v == null || v === '' ? '' : String(v),
          isRange: false,
        })
      }
    },
  },
  methods: {
    onSingleChange: function (e) {
      var val = e.detail.value || ''
      this.setData({ singleValue: val })
      this.triggerEvent('change', { value: val, eventType: 'pickChange' })
    },
    onStartChange: function (e) {
      var start = e.detail.value || ''
      this.setData({ rangeStart: start })
      this._emitRange(start, this.data.rangeEnd)
    },
    onEndChange: function (e) {
      var end = e.detail.value || ''
      this.setData({ rangeEnd: end })
      this._emitRange(this.data.rangeStart, end)
    },
    onToggleLongTerm: function () {
      if (this.properties.field.disabled) return
      if (this.data.isRange) {
        var nextEnd = this.data.rangeEnd === 'long_term' ? '' : 'long_term'
        this.setData({ rangeEnd: nextEnd })
        this._emitRange(this.data.rangeStart, nextEnd)
      } else {
        var next = this.data.singleValue === 'long_term' ? '' : 'long_term'
        this.setData({ singleValue: next })
        this.triggerEvent('change', { value: next, eventType: 'pickChange' })
      }
    },
    _emitRange: function (start, end) {
      var value = start || end ? [start, end] : ''
      this.triggerEvent('change', { value: value, eventType: 'pickChange' })
    },
  },
})
