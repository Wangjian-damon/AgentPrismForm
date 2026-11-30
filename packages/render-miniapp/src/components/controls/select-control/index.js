Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    showPanel: false,
    displayText: '',
    options: [],
  },
  observers: {
    'item.initOptions, field.value, field.showValue': function (opts, value) {
      this._buildOptions(opts, value)
    },
  },
  lifetimes: {
    attached: function () {
      var opts = this.properties.item.initOptions
      this._buildOptions(opts, this.properties.field.value)
    },
  },
  methods: {
    _buildOptions: function (opts, val) {
      var code = val && typeof val === 'object' ? val.code : val
      var list = (opts || []).map(function (o) {
        return { code: o.code, name: o.name, _selected: code != null && String(code) === String(o.code) }
      })
      var selected = list.find(function (o) { return o._selected })
      var displayText = selected ? selected.name : val && typeof val === 'object' && val.name
      if (!displayText && val != null && val !== '') {
        displayText = this.properties.field.showValue || String(val)
      }
      this.setData({ options: list, displayText: displayText || '' })
    },
    togglePanel: function () {
      if (this.properties.field && this.properties.field.disabled) return
      this.setData({ showPanel: !this.data.showPanel })
    },
    noop: function () {},
    closePanel: function () { this.setData({ showPanel: false }) },
    selectOption: function (e) {
      var idx = e.currentTarget.dataset.index
      var opt = this.data.options[idx]
      if (!opt) return
      this.setData({ displayText: opt.name, showPanel: false })
      this.triggerEvent('change', {
        value: this.properties.item.valueType === 'string'
          ? String(opt.code)
          : { code: opt.code, name: opt.name },
        eventType: 'pickChange',
      })
    },
  },
})
