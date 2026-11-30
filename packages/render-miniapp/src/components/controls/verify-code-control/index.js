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
    formCore: { type: Object, value: null },
  },
  data: {
    localValue: '',
    remain: 0,
    btnLabel: '获取验证码',
    sending: false,
    hostError: '',
  },
  observers: {
    'field.value': function (v) {
      this.setData({ localValue: v == null ? '' : String(v) })
    },
  },
  lifetimes: {
    detached: function () {
      this._clearTimer()
    },
  },
  methods: {
    onInput(e) {
      this.setData({ localValue: e.detail.value })
    },
    onBlur(e) {
      var val = (e.detail.value || '').trim()
      this.setData({ localValue: val })
      this.triggerEvent('change', { value: val, eventType: 'inputBlur' })
    },
    _resolveBoundMobile: function () {
      var core = this.properties.formCore
      var fields = (core && core.fields) || null
      if (!fields) return { hasBoundField: false, value: '' }
      var p = (this.properties.item && this.properties.item.props) || {}
      var explicitKey = p.mobileKey || p.bindMobileKey || p.phoneFieldKey
      if (explicitKey && Object.prototype.hasOwnProperty.call(fields, explicitKey)) {
        return { hasBoundField: true, value: String((fields[explicitKey] && fields[explicitKey].value) || '').trim() }
      }
      var candidates = ['mobile', 'phone', 'phoneNumber', 'mobileNo', 'phone_number']
      for (var i = 0; i < candidates.length; i += 1) {
        if (Object.prototype.hasOwnProperty.call(fields, candidates[i])) {
          return { hasBoundField: true, value: String((fields[candidates[i]] && fields[candidates[i]].value) || '').trim() }
        }
      }
      return { hasBoundField: false, value: '' }
    },
    onSend() {
      if (this.data.remain > 0 || this.data.sending || this.properties.field.disabled) return
      var self = this
      var item = this.properties.item || {}
      var p = item.props || {}
      var bound = this._resolveBoundMobile()
      if (bound.hasBoundField) {
        if (!bound.value) {
          this.setData({ hostError: '请先填写手机号再获取验证码' })
          return
        }
        var chk = validators.validateCnMobile(bound.value, { allowInternational: Boolean(p.allowInternational) })
        if (!chk.valid) {
          this.setData({ hostError: chk.reason || '请先输入有效手机号' })
          return
        }
      }
      var host = getHostHandlers()
      this.setData({ hostError: '', sending: true, btnLabel: '发送中' })

      var afterOk = function () {
        self._startCountdownOnly()
        self.setData({ sending: false })
      }
      var afterFail = function (err) {
        var props = item.props || {}
        self.setData({
          sending: false,
          hostError: (err && err.message) || '发送失败',
          btnLabel: props.verifyText || props.reVerifyText || '获取验证码',
        })
      }

      if (host && typeof host.sendVerifyCode === 'function') {
        Promise.resolve(host.sendVerifyCode({ item: item, mobile: bound.value || undefined }))
          .then(afterOk)
          .catch(afterFail)
        return
      }
      // 未注入宿主发码时只倒计时，不伪造成功
      afterOk()
    },
    _startCountdownOnly() {
      var count = Number((this.properties.item.props || {}).countTime) || 60
      this.setData({ remain: count, btnLabel: count + 's' })
      this._clearTimer()
      var self = this
      this._timer = setInterval(function () {
        var next = self.data.remain - 1
        if (next <= 0) {
          self._clearTimer()
          var props = self.properties.item.props || {}
          self.setData({
            remain: 0,
            btnLabel: props.verifyText || props.reVerifyText || '获取验证码',
          })
          return
        }
        self.setData({ remain: next, btnLabel: next + 's' })
      }, 1000)
    },
    _clearTimer() {
      if (this._timer) {
        clearInterval(this._timer)
        this._timer = null
      }
    },
  },
})
