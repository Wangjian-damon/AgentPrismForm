Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    localValue: 0,
    min: 0,
    max: 100,
    step: 1,
  },
  observers: {
    'item.props, field.value': function () {
      var props = this.properties.item.props || {}
      var min = Number(props.min)
      var max = Number(props.max)
      var step = Number(props.step)
      if (!Number.isFinite(min)) min = 0
      if (!Number.isFinite(max)) max = 100
      if (!Number.isFinite(step) || step <= 0) step = 1
      var n = Number(this.properties.field.value)
      this.setData({
        min: min,
        max: max,
        step: step,
        localValue: Number.isFinite(n) ? n : min,
      })
    },
  },
  methods: {
    onChanging(e) {
      this.setData({ localValue: e.detail.value })
    },
    onChange(e) {
      var val = e.detail.value
      this.setData({ localValue: val })
      this.triggerEvent('change', { value: val, eventType: 'pickChange' })
    },
  },
})
