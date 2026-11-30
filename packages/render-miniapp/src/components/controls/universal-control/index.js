var validators = require('../validators')

function getHostHandlers() {
  try {
    var app = getApp()
    return (app && app.formUiHostHandlers) || null
  } catch (e) {
    return null
  }
}

function normalizeOptions(item) {
  var raw = Array.isArray(item && item.initOptions)
    ? item.initOptions
    : Array.isArray(item && item.props && item.props.options)
      ? item.props.options
      : []
  return raw.map(function (o) {
    return {
      code: String(o && (o.code !== undefined ? o.code : o.value !== undefined ? o.value : o.id || '')),
      name: String((o && (o.name || o.label || o.title || o.code)) || ''),
      disabled: Boolean(o && o.disabled),
    }
  })
}

function normalizeFiles(v) {
  if (!Array.isArray(v)) return []
  return v
    .map(function (entry) {
      if (typeof entry === 'string') {
        var parts = entry.split('/')
        return { name: parts[parts.length - 1] || entry, url: entry }
      }
      if (entry && typeof entry === 'object') {
        return {
          name: String(entry.name || entry.url || '附件'),
          url: String(entry.url || ''),
          sizeKb: typeof entry.size === 'number' ? Math.round(entry.size / 1024) : 0,
        }
      }
      return null
    })
    .filter(Boolean)
}

Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    controlType: '',
    switchChecked: false,
    switchLabel: '已关闭',
    optionsView: [],
    stepperVal: 0,
    stepperMin: 0,
    stepperMax: 9999,
    stepperStep: 1,
    stepperUnit: '',
    stars: [],
    rateScore: 0,
    rateMax: 5,
    files: [],
    canAddFile: true,
    maxSizeMB: 10,
    maxCount: 3,
    busy: false,
    guardError: '',
  },
  observers: {
    'item, field.value, field.disabled': function () {
      this._syncState()
    },
  },
  lifetimes: {
    attached: function () {
      this._syncState()
    },
  },
  methods: {
    _syncState: function () {
      var item = this.properties.item || {}
      var field = this.properties.field || {}
      var p = item.props || {}
      var t = item.type || ''
      var v = field.value

      if (t === 'switch') {
        var trueVal = p.trueValue !== undefined ? p.trueValue : true
        var checked = v === trueVal || v === true || v === '1' || v === 1
        this.setData({
          controlType: t,
          switchChecked: checked,
          switchLabel: checked ? (p.activeText || '已开启') : (p.inactiveText || '已关闭'),
        })
        return
      }

      if (t === 'radioGroup' || t === 'checkboxGroup') {
        var isMulti = t === 'checkboxGroup'
        var selectedList = Array.isArray(v)
          ? v.map(String)
          : typeof v === 'string' && v
            ? (isMulti ? v.split(',').filter(Boolean) : [v])
            : v != null && v !== ''
              ? [String(v)]
              : []
        var opts = normalizeOptions(item).map(function (o) {
          return {
            code: o.code,
            name: o.name,
            disabled: o.disabled,
            active: selectedList.indexOf(o.code) !== -1,
          }
        })
        this.setData({
          controlType: t,
          optionsView: opts,
        })
        return
      }

      if (t === 'stepper') {
        var min = typeof p.min === 'number' ? p.min : 0
        var max = typeof p.max === 'number' ? p.max : 9999
        var step = typeof p.step === 'number' && p.step > 0 ? p.step : 1
        var current = v !== undefined && v !== null && v !== '' ? Number(v) : min
        this.setData({
          controlType: t,
          stepperMin: min,
          stepperMax: max,
          stepperStep: step,
          stepperVal: isNaN(current) ? min : current,
          stepperUnit: p.unit ? String(p.unit) : '',
        })
        return
      }

      if (t === 'rate') {
        var rateMax = typeof p.max === 'number' && p.max > 0 ? p.max : 5
        var score = Number(v) || 0
        var stars = []
        for (var i = 1; i <= rateMax; i += 1) {
          stars.push({ value: i, active: i <= score })
        }
        this.setData({
          controlType: t,
          rateMax: rateMax,
          rateScore: score,
          stars: stars,
        })
        return
      }

      if (t === 'fileUpload') {
        var maxCount = Number(p.maxCount) || 3
        var maxSizeMB = typeof p.maxSizeMB === 'number' ? p.maxSizeMB : 10
        var files = normalizeFiles(v)
        this.setData({
          controlType: t,
          files: files,
          maxCount: maxCount,
          maxSizeMB: maxSizeMB,
          canAddFile: files.length < maxCount && !field.disabled && !this.data.busy,
        })
      }
    },

    onSwitchChange: function (e) {
      if (this.properties.field.disabled) return
      var p = (this.properties.item && this.properties.item.props) || {}
      var checked = Boolean(e.detail && e.detail.value)
      var trueVal = p.trueValue !== undefined ? p.trueValue : true
      var falseVal = p.falseValue !== undefined ? p.falseValue : false
      this.triggerEvent('change', { value: checked ? trueVal : falseVal, eventType: 'change' })
    },

    onChoiceTap: function (e) {
      if (this.properties.field.disabled) return
      var ds = e.currentTarget.dataset || {}
      if (ds.disabled) return
      var code = String(ds.code || '')
      var item = this.properties.item || {}
      var p = item.props || {}
      this.setData({ guardError: '' })

      if (item.type === 'radioGroup') {
        this.triggerEvent('change', { value: code, eventType: 'pickChange' })
        return
      }

      var cur = Array.isArray(this.properties.field.value)
        ? this.properties.field.value.map(String)
        : []
      var idx = cur.indexOf(code)
      var next
      if (idx !== -1) {
        if (typeof p.minSelect === 'number' && cur.length <= p.minSelect) {
          this.setData({ guardError: '至少选择 ' + p.minSelect + ' 项' })
          return
        }
        next = cur.filter(function (c) { return c !== code })
      } else {
        if (typeof p.maxSelect === 'number' && cur.length >= p.maxSelect) {
          this.setData({ guardError: '最多选择 ' + p.maxSelect + ' 项' })
          return
        }
        next = cur.concat([code])
      }
      this.triggerEvent('change', { value: next, eventType: 'pickChange' })
    },

    onStepMinus: function () {
      if (this.properties.field.disabled) return
      var next = Math.max(this.data.stepperMin, Number((this.data.stepperVal - this.data.stepperStep).toFixed(6)))
      this.triggerEvent('change', { value: next, eventType: 'change' })
    },

    onStepPlus: function () {
      if (this.properties.field.disabled) return
      var next = Math.min(this.data.stepperMax, Number((this.data.stepperVal + this.data.stepperStep).toFixed(6)))
      this.triggerEvent('change', { value: next, eventType: 'change' })
    },

    onRateTap: function (e) {
      if (this.properties.field.disabled) return
      var val = Number((e.currentTarget.dataset || {}).value) || 0
      this.triggerEvent('change', { value: val, eventType: 'change' })
    },

    onAddFile: function () {
      if (!this.data.canAddFile || this.data.busy || this.properties.field.disabled) return
      var self = this
      var item = this.properties.item || {}
      var p = item.props || {}
      var maxCount = Number(p.maxCount) || 3
      var maxSizeMB = typeof p.maxSizeMB === 'number' ? p.maxSizeMB : 10
      var acceptList = Array.isArray(p.accept)
        ? p.accept
        : typeof p.accept === 'string' && p.accept
          ? p.accept.split(',').map(function (s) { return s.trim() }).filter(Boolean)
          : undefined
      var room = Math.max(1, maxCount - this.data.files.length)
      var host = getHostHandlers()

      var chooser = typeof wx !== 'undefined' && typeof wx.chooseMessageFile === 'function'
        ? wx.chooseMessageFile
        : null
      if (!chooser) {
        this.setData({ guardError: '当前运行环境不支持文件选择' })
        return
      }

      chooser({
        count: room,
        type: 'file',
        success: function (res) {
          var tempFiles = (res.tempFiles || []).slice(0, room)
          if (!tempFiles.length) return
          for (var i = 0; i < tempFiles.length; i += 1) {
            var chk = validators.validateUploadFile(
              { name: tempFiles[i].name, size: tempFiles[i].size, type: tempFiles[i].type },
              { maxSizeMB: maxSizeMB, accept: acceptList },
            )
            if (!chk.valid) {
              self.setData({ guardError: chk.reason || '文件不符合上传要求' })
              return
            }
          }
          self.setData({ busy: true, guardError: '', canAddFile: false })
          var finish = function (added) {
            var existing = Array.isArray(self.properties.field.value) ? self.properties.field.value : []
            var merged = existing.concat(added)
            self.setData({ busy: false })
            self.triggerEvent('change', { value: merged, eventType: 'pickChange' })
          }
          if (host && typeof host.uploadFile === 'function') {
            Promise.all(
              tempFiles.map(function (f) {
                return Promise.resolve(
                  host.uploadFile({ path: f.path, name: f.name, size: f.size }, { item: item }),
                ).then(function (r) {
                  if (!r || !r.url) throw new Error('上传未返回 url')
                  return { name: f.name, url: r.url, size: f.size }
                })
              }),
            )
              .then(finish)
              .catch(function (err) {
                self.setData({
                  busy: false,
                  guardError: (err && err.message) || '附件上传失败',
                  canAddFile: self.data.files.length < maxCount,
                })
              })
            return
          }
          finish(
            tempFiles.map(function (f) {
              return { name: f.name, url: f.path, size: f.size }
            }),
          )
        },
      })
    },

    onRemoveFile: function (e) {
      if (this.properties.field.disabled) return
      var idx = Number((e.currentTarget.dataset || {}).index)
      var existing = Array.isArray(this.properties.field.value) ? this.properties.field.value : []
      var next = existing.filter(function (_, i) { return i !== idx })
      this.setData({ guardError: '' })
      this.triggerEvent('change', { value: next, eventType: 'pickChange' })
    },
  },
})
