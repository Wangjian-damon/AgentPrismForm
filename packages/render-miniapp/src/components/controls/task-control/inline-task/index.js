Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    showConfirm: false,
  },
  methods: {
    getLink: function () {
      return (this.properties.item.props || {}).taxLink || 'https://tax.example.com/copy?id=' + Date.now()
    },

    hasCompleted: function () {
      var v = this.properties.field.value
      return v && typeof v === 'object' && v._completed
    },

    open: function () {
      this.setData({ showConfirm: true })
    },

    confirm: function () {
      var link = this.getLink()
      this.setData({ showConfirm: false })

      // 复制到剪贴板
      wx.setClipboardData({
        data: link,
        success: function () {},
        fail: function () {},
      })

      this.triggerEvent('complete', {
        key: this.properties.item.key,
        result: {
          copied: true,
          url: link,
          _completed: true,
          _completedAt: new Date().toISOString(),
        },
      })
    },

    cancel: function () {
      this.setData({ showConfirm: false })
    },

    noop: function () {},
  },
})
