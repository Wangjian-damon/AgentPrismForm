Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    loading: false,
    progress: 0,
    _timer: null,
  },
  lifetimes: {
    detached: function () {
      if (this.data._timer) clearInterval(this.data._timer)
    },
  },
  methods: {
    getTaskType: function () {
      return (this.properties.item.props || {}).taskType || ''
    },

    getIcon: function () {
      return this.getTaskType() === 'face_verify_sign' ? '👤' : '📷'
    },

    hasCompleted: function () {
      var v = this.properties.field.value
      return v && typeof v === 'object' && v._completed
    },

    open: function () {
      if (this.data.loading) return
      var self = this
      self.setData({ loading: true, progress: 0 })

      // 模拟 SDK 检测过程
      self.data._timer = setInterval(function () {
        var next = self.data.progress + 20
        if (next >= 100) {
          clearInterval(self.data._timer)
          self.data._timer = null
          self.setData({ loading: false, progress: 100 })
          self.triggerEvent('complete', {
            key: self.properties.item.key,
            result: {
              score: Math.floor(Math.random() * 30) + 70,
              passed: true,
              _completed: true,
              _completedAt: new Date().toISOString(),
            },
          })
        } else {
          self.setData({ progress: next })
        }
      }, 400)
    },
  },
})
