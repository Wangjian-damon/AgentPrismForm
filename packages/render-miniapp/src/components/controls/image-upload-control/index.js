var validators = require('../validators')

function getHostHandlers() {
  try {
    var app = getApp()
    return (app && app.formUiHostHandlers) || null
  } catch (e) {
    return null
  }
}

Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    urls: [],
    canAdd: true,
    busy: false,
    hostError: '',
  },
  observers: {
    'field.value, item.props, field.disabled': function () {
      var urls = this._normalize(this.properties.field.value)
      var maxCount = Number((this.properties.item.props || {}).maxCount) || 1
      this.setData({
        urls: urls,
        canAdd: urls.length < maxCount && !this.properties.field.disabled && !this.data.busy,
      })
    },
  },
  methods: {
    _normalize(v) {
      if (Array.isArray(v)) return v.map(String).filter(Boolean)
      if (typeof v === 'string' && v) return [v]
      return []
    },
    onAdd() {
      if (!this.data.canAdd || this.data.busy) return
      var maxCount = Number((this.properties.item.props || {}).maxCount) || 1
      var room = maxCount - this.data.urls.length
      var self = this
      var item = this.properties.item || {}
      var host = getHostHandlers()
      wx.chooseImage({
        count: Math.max(1, room),
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: function (res) {
          var paths = (res.tempFilePaths || []).slice(0, room)
          if (!paths.length) return
          var p = item.props || {}
          var maxSizeMB = typeof p.maxSizeMB === 'number' ? p.maxSizeMB : 10
          var acceptList = Array.isArray(p.accept)
            ? p.accept
            : typeof p.accept === 'string' && p.accept
              ? p.accept.split(',').map(function (s) { return s.trim() }).filter(Boolean)
              : undefined
          var tempFiles = Array.isArray(res.tempFiles) ? res.tempFiles.slice(0, room) : []
          for (var fIdx = 0; fIdx < tempFiles.length; fIdx += 1) {
            var tf = tempFiles[fIdx]
            var check = validators.validateUploadFile(
              { name: tf.path || paths[fIdx], size: tf.size },
              { maxSizeMB: maxSizeMB, accept: acceptList },
            )
            if (!check.valid) {
              self.setData({ hostError: check.reason || '图片不符合上传要求' })
              return
            }
          }
          self.setData({ busy: true, hostError: '', canAdd: false })

          var finish = function (merged) {
            self.setData({
              urls: merged,
              busy: false,
              canAdd: merged.length < maxCount && !self.properties.field.disabled,
            })
            self.triggerEvent('change', { value: merged, eventType: 'pickChange' })
          }

          if (host && typeof host.uploadFile === 'function') {
            Promise.all(
              paths.map(function (path, i) {
                return Promise.resolve(
                  host.uploadFile({ path: path, name: 'img-' + i }, { item: item }),
                ).then(function (r) {
                  if (!r || !r.url) throw new Error('上传未返回 url')
                  return r.url
                })
              }),
            )
              .then(function (uploaded) {
                finish(self.data.urls.concat(uploaded))
              })
              .catch(function (err) {
                self.setData({
                  busy: false,
                  hostError: (err && err.message) || '上传失败',
                  canAdd: self.data.urls.length < maxCount && !self.properties.field.disabled,
                })
              })
            return
          }
          // 本地临时路径；不伪造成功调用 uploadApi
          finish(self.data.urls.concat(paths))
        },
      })
    },
    onPreview(e) {
      var url = (e.currentTarget.dataset || {}).url
      if (!url || typeof wx === 'undefined' || typeof wx.previewImage !== 'function') return
      wx.previewImage({ current: url, urls: this.data.urls })
    },
    onRemove(e) {
      if (this.properties.field.disabled) return
      var index = Number(e.currentTarget.dataset.index)
      var merged = this.data.urls.filter(function (_, i) { return i !== index })
      var maxCount = Number((this.properties.item.props || {}).maxCount) || 1
      this.setData({
        urls: merged,
        canAdd: merged.length < maxCount,
        hostError: '',
      })
      this.triggerEvent('change', { value: merged, eventType: 'pickChange' })
    },
  },
})
