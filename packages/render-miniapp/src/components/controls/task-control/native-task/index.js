Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    // signature
    sigVisible: false,
    hasDrawn: false,
    // map
    mapVisible: false,
    // generic native
    nativeVisible: false,
    // canvas context
    _ctx: null,
  },
  lifetimes: {
    detached: function () {
      this.data._ctx = null
    },
  },
  methods: {
    hasCompleted: function () {
      var v = this.properties.field.value
      return v && typeof v === 'object' && v._completed
    },

    getTaskType: function () {
      return (this.properties.item.props || {}).taskType || ''
    },

    getTaskIcon: function () {
      var t = this.getTaskType()
      if (t === 'signature') return '✍️'
      if (t === 'map') return '📍'
      return '📱'
    },

    getTaskColor: function () {
      var t = this.getTaskType()
      if (t === 'signature') return '#eb2f96'
      if (t === 'map') return '#2f54eb'
      return '#fa8c16'
    },

    // ── 入口分发 ────────────────────────────────────
    open: function () {
      var t = this.getTaskType()
      if (t === 'signature') this.openSignature()
      else if (t === 'map') this.openMap()
      else this.openNative()
    },

    // ── signature ───────────────────────────────────
    openSignature: function () {
      this.setData({ sigVisible: true, hasDrawn: false })
    },

    onCanvasTouchStart: function (e) {
      var touch = e.touches && e.touches[0]
      if (!touch) return
      var ctx = this.data._ctx
      if (!ctx) return
      this.setData({ hasDrawn: true })
      ctx.beginPath()
      ctx.moveTo(touch.x, touch.y)
    },

    onCanvasTouchMove: function (e) {
      var touch = e.touches && e.touches[0]
      if (!touch) return
      var ctx = this.data._ctx
      if (!ctx) return
      ctx.lineTo(touch.x, touch.y)
      ctx.stroke()
      ctx.draw(true)
    },

    onCanvasTouchEnd: function () {
      var ctx = this.data._ctx
      if (ctx) ctx.draw(true)
    },

    onCanvasReady: function () {
      var self = this
      var query = wx.createSelectorQuery().in(self)
      query.select('#signature-canvas')
        .fields({ node: true, size: true })
        .exec(function (res) {
          if (res && res[0]) {
            var canvas = res[0].node
            var ctx = canvas.getContext('2d')
            var dpr = wx.getSystemInfoSync().pixelRatio
            canvas.width = res[0].width * dpr
            canvas.height = res[0].height * dpr
            ctx.scale(dpr, dpr)
            ctx.lineWidth = 3
            ctx.strokeStyle = '#333'
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            self.data._ctx = ctx
          }
        })
    },

    clearSignature: function () {
      var ctx = this.data._ctx
      if (ctx) {
        ctx.clearRect(0, 0, 9999, 9999)
        ctx.draw(true)
      }
      this.setData({ hasDrawn: false })
    },

    confirmSignature: function () {
      this.setData({ sigVisible: false })
      this.triggerEvent('complete', {
        key: this.properties.item.key,
        result: {
          signatureDataUrl: '',
          _completed: true,
          _completedAt: new Date().toISOString(),
          _signatureMock: true,
        },
      })
    },

    cancelSignature: function () {
      this.setData({ sigVisible: false })
    },

    // ── map ──────────────────────────────────────────
    openMap: function () {
      // 尝试调用真实 wx.chooseLocation，失败则用模拟
      try {
        var self = this
        wx.chooseLocation({
          success: function (res) {
            self.triggerEvent('complete', {
              key: self.properties.item.key,
              result: {
                lng: res.longitude,
                lat: res.latitude,
                address: res.address || res.name,
                _completed: true,
                _completedAt: new Date().toISOString(),
              },
            })
          },
          fail: function () {
            // 用户取消或失败，不做任何处理
          },
        })
      } catch (e) {
        this.setData({ mapVisible: true })
      }
    },

    confirmMap: function () {
      this.setData({ mapVisible: false })
      this.triggerEvent('complete', {
        key: this.properties.item.key,
        result: {
          lng: 116.404 + Math.random() * 0.1,
          lat: 39.915 + Math.random() * 0.1,
          address: '模拟选点地址 ' + Date.now(),
          _completed: true,
          _completedAt: new Date().toISOString(),
        },
      })
    },

    noop: function () {},

    // ── generic native ───────────────────────────────
    openNative: function () {
      this.setData({ nativeVisible: true })
    },

    confirmNative: function () {
      this.setData({ nativeVisible: false })
      this.triggerEvent('complete', {
        key: this.properties.item.key,
        result: {
          _completed: true,
          _completedAt: new Date().toISOString(),
          _mock: '已完成原生任务: ' + this.getTaskType(),
        },
      })
    },

    cancelNative: function () {
      this.setData({ nativeVisible: false })
    },
  },
})
