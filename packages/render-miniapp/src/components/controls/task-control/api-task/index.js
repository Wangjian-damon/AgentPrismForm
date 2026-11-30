Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    loading: false,
    errorMsg: '',
    _timer: null,
  },
  lifetimes: {
    detached: function () {
      if (this.data._timer) clearTimeout(this.data._timer)
    },
  },
  methods: {
    hasCompleted: function () {
      var v = this.properties.field.value
      return v && typeof v === 'object' && v._completed
    },

    open: function () {
      var self = this
      if (self.data.loading) return

      self.setData({ loading: true, errorMsg: '' })

      // 尝试通过 formCore._taskHandlers 获取注入的处理器
      var formCore = self._getFormCore()
      var taskType = (self.properties.item.props || {}).taskType || ''
      var handlers = (formCore && formCore._taskHandlers) ? formCore._taskHandlers : {}
      var handler = handlers[taskType]

      if (typeof handler === 'function') {
        handler(formCore, self.properties.item.key).then(function (result) {
          self.setData({ loading: false })
          self._complete(result)
        }).catch(function (e) {
          self.setData({ loading: false, errorMsg: (e && e.message) || '请求失败' })
          if (self.data._timer) clearTimeout(self.data._timer)
          self.data._timer = setTimeout(function () {
            self.setData({ errorMsg: '' })
          }, 3000)
        })
      } else {
        // Fallback 模拟（未接入真实逻辑的 task）
        self.data._timer = setTimeout(function () {
          self.setData({ loading: false })
          self._complete({
            code: '00',
            data: { id: 'mock_' + Date.now(), name: '模拟' + (self.properties.item.label || '') + '结果' },
            _completed: true,
            _completedAt: new Date().toISOString(),
          })
        }, 800)
      }
    },

    _getFormCore: function () {
      // 通过 relation 获取父组件 formCore
      return this._formCore || null
    },

    _complete: function (result) {
      this.triggerEvent('complete', {
        key: this.properties.item.key,
        result: result,
      })
    },
  },
})
