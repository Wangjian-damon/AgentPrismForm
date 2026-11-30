Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    showConfirm: false,
  },
  methods: {
    getH5Url: function () {
      var props = this.properties.item.props || {}
      return props.h5link || props.taxLink || 'https://example.com/task'
    },

    hasCompleted: function () {
      var v = this.properties.field.value
      return v && typeof v === 'object' && v._completed
    },

    open: function () {
      this.setData({ showConfirm: true })
    },

    confirm: function () {
      var h5Url = this.getH5Url()
      this.setData({ showConfirm: false })

      // 尝试跳转到 webview 页面
      try {
        wx.navigateTo({
          url: '/pages/webview/index?url=' + encodeURIComponent(h5Url),
          fail: function () {
            // 页面不存在时模拟完成
          },
        })
      } catch (e) {}

      // 模拟返回结果
      var self = this
      setTimeout(function () {
        self.triggerEvent('complete', {
          key: self.properties.item.key,
          result: {
            url: h5Url,
            _completed: true,
            _completedAt: new Date().toISOString(),
            _mock: '模拟 H5 跳转已返回',
          },
        })
      }, 500)
    },

    cancel: function () {
      this.setData({ showConfirm: false })
    },

    noop: function () {},
  },
})
