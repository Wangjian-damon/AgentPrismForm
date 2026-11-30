Component({
  properties: {
    /** 表单顶层标题（可选） */
    title: { type: String, value: '' },
    /** 表单顶层描述/副标题（可选） */
    description: { type: String, value: '' },
    groups: { type: Array, value: [] },
    fields: { type: Object, value: {} },
    formCore: { type: Object, value: null },
    /** 灰度：true 时 form-group 使用 form-render-ui TD 壳 form-item */
    useTdShell: { type: Boolean, value: false },
    /** 对齐 TDesign Form.labelAlign：left（横向）| top（竖向）| right */
    labelAlign: { type: String, value: 'left' },
    labelWidth: { type: null, value: '96px' },
  },
  methods: {
    onFieldChange(e) {
      this.triggerEvent('change', e.detail)
    },
    onLinkageSearch(e) {
      this.triggerEvent('linkageSearch', e.detail)
    },
  },
})
