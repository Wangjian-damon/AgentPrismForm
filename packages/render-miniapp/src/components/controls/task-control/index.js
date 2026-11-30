// ─── classify（内联，避免小程序 npm 包路径解析问题） ───────
var SUB_FORM_TYPES = ['contact_info','business_info','card_info_auth','outside_authorize','subForm']
var H5_JUMP_TYPES = ['taxLink','h5_jump','standard_tianxun_paas_auth','tianxun_paas_auth']
var API_TYPES = ['business_agency','company_seal','inqure_tax_administartion']
var CUSTOMER_TYPES = ['re_credit_living','face_verify_sign']
var INLINE_TYPES = ['navigate_h5_tax_copy']
var NATIVE_TYPES = ['checkCard','wxBill','signDoc','auth_contract','bank_bill_files','xinge_authorize']

function classify(taskType, taskCategory) {
  if (taskCategory === 'CUSTOMER_TASK' || CUSTOMER_TYPES.indexOf(taskType) !== -1) return 'customer'
  if (taskCategory === 'inline' || INLINE_TYPES.indexOf(taskType) !== -1) return 'inline'
  if (taskType === 'signature' || taskType === 'map') return 'native'
  if (API_TYPES.indexOf(taskType) !== -1) return 'api'
  if (H5_JUMP_TYPES.indexOf(taskType) !== -1) return 'h5'
  if (SUB_FORM_TYPES.indexOf(taskType) !== -1) return 'subForm'
  if (NATIVE_TYPES.indexOf(taskType) !== -1) return 'native'
  if (taskCategory === 'TASKS') return 'native'
  return 'subForm'
}

Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
    formCore: { type: Object, value: {} },
  },
  data: {
    taskCategory: '',
    taskType: '',
  },
  lifetimes: {
    attached: function () {
      var props = this.properties.item.props || {}
      var taskType = props.taskType || ''
      var taskCategory = classify(taskType, props.taskCategory || '')
      this.setData({ taskCategory: taskCategory, taskType: taskType })
    },
  },
  methods: {
    /** 子组件 complete 事件冒泡：调用 completeTask 写回 FormCore */
    onComplete: function (e) {
      var detail = e.detail || {}
      var result = detail.result || {}
      var key = detail.key || this.properties.item.key
      var formCore = this.properties.formCore

      // 写回 FormCore
      if (formCore && key) {
        formCore.setControlData(key, result, { skipJump: true })
      }

      // 继续向上冒泡给 form-item
      this.triggerEvent('change', {
        key: key,
        value: result,
      })
    },
  },
})
