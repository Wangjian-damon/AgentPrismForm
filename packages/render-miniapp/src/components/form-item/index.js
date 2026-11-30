var validators = require('../controls/validators')

Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
    formCore: { type: Object, value: null },
    /** 对齐 TDesign Form.labelAlign：left（横向）| top（竖向）| right */
    labelAlign: { type: String, value: 'left' },
    labelWidth: { type: null, value: '96px' },
  },
  data: {
    isTopLayout: false,
    layoutClass: 'form-item--left',
    labelWidthCss: '96px',
    effectiveErrMsg: '',
  },
  observers: {
    'item.type': function (t) {
      if (t) this._setTypeFlags(t)
    },
    'labelAlign, labelWidth, item.labelPosition, item.type': function () {
      this._syncLayout()
    },
    'field.errMsg, field.value, item': function () {
      this._syncEffectiveError()
    },
  },
  lifetimes: {
    attached: function () {
      var t = this.properties.item.type
      if (t) this._setTypeFlags(t)
      this._syncLayout()
      this._syncEffectiveError()
    },
  },
  methods: {
    _syncEffectiveError: function () {
      var field = this.properties.field || {}
      if (field.errMsg) {
        this.setData({ effectiveErrMsg: String(field.errMsg) })
        return
      }
      var chk = validators.runFieldAlgorithmCheck(this.properties.item, field.value)
      this.setData({ effectiveErrMsg: !chk.valid ? (chk.reason || '') : '' })
    },
    _syncLayout: function () {
      var item = this.properties.item || {}
      var raw = item.raw || item
      var itemPos = raw.labelPosition || item.labelPosition
      var formAlign = this.properties.labelAlign || 'left'
      var t = item.type || ''
      var autoTop = t === 'textarea' || t === 'imageUpload' || t === 'fileUpload' || t === 'radioGroup' || t === 'checkboxGroup' || t === 'dateRange' || t === 'list' || t === 'agreement'
      var isTop = itemPos === 'top'
        ? true
        : itemPos === 'left'
          ? false
          : formAlign === 'top' || autoTop
      var w = raw.labelWidth || item.labelWidth || this.properties.labelWidth || '96px'
      var widthCss = typeof w === 'number' ? w + 'px' : String(w)
      this.setData({
        isTopLayout: isTop,
        layoutClass: isTop ? 'form-item--top' : (formAlign === 'right' ? 'form-item--right' : 'form-item--left'),
        labelWidthCss: widthCss,
      })
    },
    _setTypeFlags: function (t) {
      this.setData({
        isInput: ['input','textarea','number','idcard','phone','bankCard','custom'].indexOf(t) !== -1,
        isSelect: t === 'select',
        isCascader: t === 'cascader',
        isAddress: t === 'address' || t === 'address5' || t === 'addressPinyin',
        isSearch: t === 'search',
        isDate: t === 'date' || t === 'dateRange',
        isVerifyCode: t === 'verifyCode',
        isImageUpload: t === 'imageUpload',
        isSlider: t === 'slider',
        isUniversal: ['switch', 'radioGroup', 'checkboxGroup', 'stepper', 'rate', 'fileUpload'].indexOf(t) !== -1,
        isTask: t === 'task' || t === 'signature' || (this.properties.item.raw && this.properties.item.raw.props && this.properties.item.raw.props.taskType) || (this.properties.item.raw && this.properties.item.raw.props && this.properties.item.raw.props.taskCategory),
      })
    },
    onControlChange: function (e) {
      var detail = e.detail || {}
      var key = this.properties.item.key
      var value = detail.value !== undefined ? detail.value : detail
      var eventType = detail.eventType
      // 提取 extraFields（排除 value 和 eventType）
      var extraFields = {}
      var extraKeys = Object.keys(detail)
      for (var i = 0; i < extraKeys.length; i++) {
        var k = extraKeys[i]
        if (k !== 'value' && k !== 'eventType') {
          extraFields[k] = detail[k]
        }
      }
      this.triggerEvent('change', {
        key: key,
        value: value,
        eventType: eventType,
        extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
      })
    },
    onLinkageSearch: function (e) {
      this.triggerEvent('linkageSearch', e.detail)
    },
  },
})
