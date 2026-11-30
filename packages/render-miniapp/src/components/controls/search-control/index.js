Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    inputValue: '',
    results: [],
    showDropdown: false,
    isEditing: false,
    loading: false,
  },
  observers: {
    'field.value': function (v) {
      if (this.data.isEditing) return
      if (v && typeof v === 'object' && v.name) {
        this.setData({ inputValue: v.name })
      } else if (typeof v === 'string' && v) {
        this.setData({ inputValue: v })
      } else {
        this.setData({ inputValue: '' })
      }
    },
  },
  methods: {
    onInput: function (e) {
      var val = e.detail.value
      this.setData({ inputValue: val, isEditing: true })
      var that = this
      if (this._timer) clearTimeout(this._timer)
      this._timer = setTimeout(function () {
        if (val.trim()) {
          that._doSearch(val.trim())
        } else {
          that.setData({ results: [], showDropdown: false })
        }
      }, 200)
    },

    _doSearch: function (keyword) {
      var searchApiId = (this.properties.item.props && this.properties.item.props.searchApi) || ''
      if (!searchApiId) return

      var that = this
      this.setData({ loading: true })

      var app = getApp()
      if (!app.formCore) {
        console.warn('[search-control] formCore 未初始化')
        this.setData({ loading: false })
        return
      }

      app.formCore.fetchApi(searchApiId, { keywords: keyword })
        .then(function (res) {
          var data = Array.isArray(res) ? res : (res && res.data) || (res && res.list) || []
          that.setData({
            results: data,
            showDropdown: data.length > 0,
            loading: false,
          })
        })
        .catch(function () {
          that.setData({ results: [], showDropdown: false, loading: false })
        })
    },

    selectResult: function (e) {
      var idx = e.currentTarget.dataset.index
      var opt = this.data.results[idx]
      var val = opt.name || ''
      this.setData({ inputValue: val, isEditing: false, showDropdown: false })
      this.triggerEvent('change', { value: val, eventType: 'searchChange' })
    },

    onFocus: function () {
      if (this.data.results.length > 0 && this.data.inputValue) {
        this.setData({ showDropdown: true })
      }
    },

    onBlur: function () {
      var that = this
      setTimeout(function () {
        if (that.data.isEditing) {
          that.setData({ isEditing: false })
          that.triggerEvent('change', {
            value: that.data.inputValue.trim(),
            eventType: 'inputBlur',
          })
        }
        // 清空结果，避免重获焦点时旧数据闪烁
        that.setData({ showDropdown: false, results: [] })
      }, 150)
    },
  },
})
