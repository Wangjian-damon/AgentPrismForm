Component({
  properties: {
    group: { type: Object, value: {} },
    fields: { type: Object, value: {} },
    formCore: { type: Object, value: null },
    /** 灰度：true → form-item-td（@agentprismform/render-ui）；默认旧壳 */
    useTdShell: { type: Boolean, value: false },
    /** 透传 form-render-ui TD 壳与默认壳排布：left（横向）| top（竖向）| right */
    labelAlign: { type: String, value: 'left' },
    labelWidth: { type: null, value: '96px' },
  },
  computed: {},
  observers: {
    'group, fields': function () {
      this._filterItems()
    },
  },
  lifetimes: {
    attached() {
      this._filterItems()
    },
  },
  methods: {
    _filterItems: function () {
      var g = this.properties.group
      var fs = this.properties.fields
      if (!g || !g.items) return
      var visible = g.items.filter(function (item) {
        var f = fs[item.key]
        return !f || f.visible
      })
      this.setData({ visibleItems: visible })
    },
    onItemChange: function (e) {
      this.triggerEvent('change', e.detail)
    },
    onLinkageSearch: function (e) {
      this.triggerEvent('linkageSearch', e.detail)
    },
  },
})
