Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    visible: false,
    mockFields: {},
  },
  methods: {
    getFieldConfig: function () {
      var taskType = (this.properties.item.props || {}).taskType || ''
      var configs = {
        contact_info: [
          { label: '联系人姓名', key: 'name', placeholder: '请输入姓名' },
          { label: '关系', key: 'relation', placeholder: '如：朋友、同事' },
          { label: '联系电话', key: 'phone', placeholder: '请输入手机号' },
        ],
        business_info: [
          { label: '企业名称', key: 'company', placeholder: '请输入企业名称' },
          { label: '经营范围', key: 'scope', placeholder: '请输入经营范围' },
        ],
        card_info_auth: [
          { label: '姓名', key: 'name', placeholder: '请输入姓名' },
          { label: '身份证号', key: 'idNumber', placeholder: '请输入身份证号' },
        ],
        default: [
          { label: '字段1', key: 'field1', placeholder: '请输入' },
          { label: '字段2', key: 'field2', placeholder: '请输入' },
        ],
      }
      return configs[taskType] || configs['default']
    },

    hasCompleted: function () {
      var v = this.properties.field.value
      return v && typeof v === 'object' && v._completed
    },

    open: function () {
      var fieldConfig = this.getFieldConfig()
      var init = {}
      for (var i = 0; i < fieldConfig.length; i++) {
        init[fieldConfig[i].key] = ''
      }
      this.setData({ mockFields: init, visible: true })
    },

    confirm: function () {
      var mockFields = this.data.mockFields
      mockFields._completed = true
      mockFields._completedAt = new Date().toISOString()
      this.setData({ visible: false })
      this.triggerEvent('complete', {
        key: this.properties.item.key,
        result: mockFields,
      })
    },

    cancel: function () {
      this.setData({ visible: false })
    },

    onFieldInput: function (e) {
      var key = e.currentTarget.dataset.key
      var value = e.detail.value
      var mockFields = this.data.mockFields
      mockFields[key] = value
      this.setData({ mockFields: mockFields })
    },

    noop: function () {},
  },
})
