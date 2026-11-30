Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },
  data: {
    showPanel: false,
    displayText: '',
    path: [],
    pathText: '',
    currentOptions: [],
    panelTitle: '请选择',
  },
  observers: {
    'field.value': function (v) {
      this._syncDisplay(v)
    },
    'item.initOptions': function () {
      if (!this.data.showPanel) return
      this._refreshOptions(this.data.path)
    },
  },
  lifetimes: {
    attached: function () {
      this._syncDisplay(this.properties.field && this.properties.field.value)
    },
  },
  methods: {
    _roots: function () {
      return (this.properties.item && this.properties.item.initOptions) || []
    },
    _syncDisplay: function (v) {
      if (!v) {
        this.setData({ displayText: '' })
        return
      }
      if (typeof v === 'object' && v !== null) {
        if (Array.isArray(v.pathNames)) {
          this.setData({ displayText: v.pathNames.join(' / ') })
          return
        }
        if (v.name) {
          this.setData({ displayText: String(v.name) })
          return
        }
        if (v.showValue) {
          this.setData({ displayText: String(v.showValue) })
          return
        }
      }
      if (this.properties.field && this.properties.field.showValue) {
        this.setData({ displayText: String(this.properties.field.showValue) })
        return
      }
      this.setData({ displayText: String(v) })
    },
    _pathText: function (path) {
      return (path || []).map(function (n) { return n.name }).join(' / ')
    },
    _refreshOptions: function (path) {
      var roots = this._roots()
      var opts = roots
      if (path && path.length) {
        var last = path[path.length - 1]
        opts = (last && last.child) || []
      }
      this.setData({
        currentOptions: opts || [],
        pathText: this._pathText(path),
      })
    },
    openPanel: function () {
      if (this.properties.field && this.properties.field.disabled) return
      var title =
        (this.properties.item.props && this.properties.item.props.dialogTitle) ||
        this.properties.item.label ||
        '请选择'
      this.setData({ showPanel: true, path: [], pathText: '', panelTitle: title })
      this._refreshOptions([])
    },
    closePanel: function () {
      this.setData({ showPanel: false })
    },
    noop: function () {},
    goBack: function () {
      var path = (this.data.path || []).slice(0, -1)
      this.setData({ path: path })
      this._refreshOptions(path)
    },
    selectOption: function (e) {
      var idx = e.currentTarget.dataset.index
      var opt = this.data.currentOptions[idx]
      if (!opt) return
      var next = (this.data.path || []).concat([opt])
      if (opt.child && opt.child.length > 0) {
        this.setData({ path: next })
        this._refreshOptions(next)
        return
      }
      var text = this._pathText(next)
      this.setData({
        showPanel: false,
        displayText: text,
      })
      this.triggerEvent('change', {
        value: {
          code: opt.code,
          name: opt.name,
          pathCodes: next.map(function (n) { return n.code }),
          pathNames: next.map(function (n) { return n.name }),
        },
        eventType: 'pickChange',
      })
    },
  },
})
