// 真实 API 不可用时的兜底省份列表
var FALLBACK_PROVINCES = [
  { adcode: '110000', name: '北京市' }, { adcode: '120000', name: '天津市' },
  { adcode: '130000', name: '河北省' }, { adcode: '140000', name: '山西省' },
  { adcode: '150000', name: '内蒙古' }, { adcode: '210000', name: '辽宁省' },
  { adcode: '220000', name: '吉林省' }, { adcode: '230000', name: '黑龙江省' },
  { adcode: '310000', name: '上海市' }, { adcode: '320000', name: '江苏省' },
  { adcode: '330000', name: '浙江省' }, { adcode: '340000', name: '安徽省' },
  { adcode: '350000', name: '福建省' }, { adcode: '360000', name: '江西省' },
  { adcode: '370000', name: '山东省' }, { adcode: '410000', name: '河南省' },
  { adcode: '420000', name: '湖北省' }, { adcode: '430000', name: '湖南省' },
  { adcode: '440000', name: '广东省' }, { adcode: '450000', name: '广西' },
  { adcode: '460000', name: '海南省' }, { adcode: '500000', name: '重庆市' },
  { adcode: '510000', name: '四川省' }, { adcode: '520000', name: '贵州省' },
  { adcode: '530000', name: '云南省' }, { adcode: '540000', name: '西藏' },
  { adcode: '610000', name: '陕西省' }, { adcode: '620000', name: '甘肃省' },
  { adcode: '630000', name: '青海省' }, { adcode: '640000', name: '宁夏' },
  { adcode: '650000', name: '新疆' },
  { adcode: '710000', name: '台湾省' }, { adcode: '810000', name: '香港' }, { adcode: '820000', name: '澳门' },
]

function findChildren(options, parentCode) {
  for (var i = 0; i < options.length; i++) {
    var option = options[i]
    var children = option.child || []
    if (String(option.code) === parentCode) return children
    var nested = findChildren(children, parentCode)
    if (nested) return nested
  }
  return null
}

// 内置 fetcher（包内兜底，消费方可注入 _linkageFetcher 覆盖）
function _builtinFetcher(params) {
  return new Promise(function (resolve) {
    var code = params.district_code || params.city_code || params.province_code || 'root'
    // 仅 root 有内置数据，子级返回 null（让真实 API 处理）
    var list = code === 'root' ? FALLBACK_PROVINCES : null
    setTimeout(function () { resolve({ data: list || null }) }, 100)
  })
}

Component({
  properties: {
    item: { type: Object, value: {} },
    field: { type: Object, value: {} },
  },

  data: {
    showPanel: false,
    displayText: '',
    currentIndex: 0,
    requestLoading: false,
    hasFinish: false,
    dataList: [],
    textList: [{ adcode: '', name: '请选择' }],
    mapLevel: 3,
  },

  observers: {
    'field.value, field.showValue, field.province, field.city, field.country': function (v, showValue, province, city, country) {
      if (Array.isArray(v) && v.length) {
        this.setData({ displayText: v.map(function (x) { return x.name }).join('') })
      } else if (showValue) {
        this.setData({ displayText: showValue })
      } else if (v && typeof v === 'object') {
        var parts = [v.province, v.city, v.country].filter(Boolean)
        this.setData({ displayText: parts.length ? parts.join('') : '' })
      } else if (province) {
        var p = [province, city, country].filter(Boolean)
        this.setData({ displayText: p.length ? p.join('') : '' })
      } else if (typeof v === 'string' && v) {
        this.setData({ displayText: v })
      } else {
        this.setData({ displayText: '' })
      }
    },
  },

  methods: {
    // ─── 对标 Vue linkageSearch ──────────────────────────────
    linkageSearch: function (parentCode) {
      var that = this
      this.setData({ requestLoading: true })
      var selected = this.data.textList.filter(function (i) { return i.adcode })
      var params = {
        province_code: (selected[0] && selected[0].adcode) || '',
        city_code: (selected[1] && selected[1].adcode) || '',
        district_code: (selected[2] && selected[2].adcode) || '',
      }
      var url = (this.properties.item.props && this.properties.item.props.linkageUrl) || 'service/geo_code'

      var app = getApp()
      var fc = app && app.formCore
      var fetcher = (fc && fc._linkageFetcher) || _builtinFetcher
      var staticOptions = this.properties.item.initOptions
      var response = staticOptions && staticOptions.length
        ? Promise.resolve({
            data: (parentCode === 'root' ? staticOptions : findChildren(staticOptions, parentCode) || [])
              .map(function (option) { return { adcode: String(option.code), name: option.name } }),
          })
        : fetcher(params, url)

      response.then(function (res) {
        if (res && res.data === null) {
          that.setData({ textList: that.data.textList.filter(function (i) { return i.adcode }), hasFinish: true, requestLoading: false, dataList: [] })
          return
        }
        var list = (res && res.data && res.data.length) ? res.data : []
        // 兜底：API 返回空时用内置省份列表（不缓存，下次重试）
        var isFallback = false
        if (list.length === 0 && params.province_code === '' && params.city_code === '' && params.district_code === '') {
          list = FALLBACK_PROVINCES
          isFallback = true
        }
        var cacheKey = parentCode || params.district_code || params.city_code || params.province_code || 'root'
        if (!isFallback) { that._listMap[cacheKey] = list }
        that.setData({ dataList: list, requestLoading: false })
      }).catch(function () {
        // 兜底：API 失败时不缓存，下次 open 会重新请求
        if (params.province_code === '' && params.city_code === '' && params.district_code === '') {
          that.setData({ dataList: FALLBACK_PROVINCES, requestLoading: false })
        } else {
          wx.showToast({ title: '加载失败', icon: 'none', duration: 1500 })
          that.setData({ requestLoading: false })
        }
      })
    },

    // ─── 对标 Vue open ───────────────────────────────────────
    open: function () {
      if (this.properties.field && this.properties.field.disabled) return
      var val = this.properties.field && this.properties.field.value
      var textList, hasFinish = false
      if (Array.isArray(val) && val.length && val[0].code) {
        textList = val.map(function (v) { return { adcode: v.code, name: v.name } })
        hasFinish = textList.length >= 2
      } else {
        textList = [{ adcode: '', name: '请选择' }]
      }
      // 一次性 setData，对标 Vue 同步设置全部状态
      this.setData({ showPanel: true, currentIndex: 0, textList: textList, hasFinish: hasFinish, mapLevel: (this.properties.item.props && this.properties.item.props.mapLevel) || 3 })
      var cached = this._listMap['root']
      if (cached) { this.setData({ dataList: cached }) }
      else { this.linkageSearch('root') }
    },

    closePanel: function () {
      this.setData({ showPanel: false })
    },

    // ─── 对标 Vue selectItem ─────────────────────────────────
    selectItem: function (e) {
      if (this.data.requestLoading) return
      var item = e.currentTarget.dataset.item
      if (!item || !item.adcode) return
      var SPEC = { '710000': 1, '810000': 2, '820000': 2 }
      var ntl = this.data.textList.slice()
      item.brother = this.data.dataList
      ntl[this.data.currentIndex] = item

      var max = SPEC[item.adcode]
      if (max !== undefined) {
        ntl.splice(max, ntl.length - max)
        this.setData({ textList: ntl.filter(function (i) { return i.adcode }), hasFinish: true })
        this.confirmSelection()
        return
      }

      var newIdx = this.data.currentIndex + 1
      if (this.data.currentIndex < this.data.mapLevel - 1) {
        ntl[newIdx] = { adcode: '', name: '' }
        ntl.splice(newIdx + 1)
      }
      this.setData({ currentIndex: newIdx, textList: ntl.slice(0, this.data.mapLevel) })

      var filled = ntl.filter(function (i) { return i.adcode })
      if (filled.length >= this.data.mapLevel) {
        this.setData({ hasFinish: true })
        this.confirmSelection()
        return
      }

      var that = this
      var cached = that._listMap[item.adcode]
      if (cached) { that.setData({ dataList: cached }) }
      else { that.linkageSearch(item.adcode) }
    },

    // ─── 对标 Vue selectCrumb ────────────────────────────────
    selectCrumb: function (e) {
      var index = e.currentTarget.dataset.index
      var truncated = this.data.textList.slice(0, index + 1)
      if (!truncated[index].adcode) truncated[index] = { adcode: '', name: '请选择' }
      this.setData({ currentIndex: index, hasFinish: false, textList: truncated })

      var item = truncated[index]
      if (item && item.adcode && item.brother) {
        this.setData({ dataList: item.brother })
      } else {
        var pc = index > 0 ? truncated[index - 1].adcode : 'root'
        var cached = this._listMap[pc]
        if (cached) { this.setData({ dataList: cached }) }
        else { this.linkageSearch(pc) }
      }
    },

    // ─── 对标 Vue confirmSelection ───────────────────────────
    confirmSelection: function () {
      var selected = this.data.textList.filter(function (i) { return i.adcode })
      if (selected.length === 0) return
      var result = selected.map(function (i) { return { code: i.adcode, name: i.name } })
      var addr = { showValue: '' }
      result.forEach(function (item, idx) {
        addr.showValue += item.name
        if (idx === 0) { addr.province_code = item.code; addr.province = item.name }
        if (idx === 1) { addr.city_code = item.code; addr.city = item.name }
        if (idx === 2) { addr.country_code = item.code; addr.country = item.name }
      })
      this.setData({ displayText: addr.showValue, showPanel: false })
      this.triggerEvent('change', { value: result, eventType: 'pickChange', province: addr.province, province_code: addr.province_code, city: addr.city, city_code: addr.city_code, country: addr.country, country_code: addr.country_code, showValue: addr.showValue })
    },
  },

  lifetimes: {
    attached: function () { this._listMap = {} },
  },
})
