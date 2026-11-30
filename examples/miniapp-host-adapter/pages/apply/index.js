// Consume form.bundle.json fetched from your backend or synced via preview-miniapp
Page({
  data: {
    schema: null,
    themeConfig: { skin: 'fin-minimal', submitText: '提交表单' },
    submitting: false,
  },

  onLoad() {
    // Replace with your real CDN/API endpoint returning form.bundle.json
    wx.request({
      url: 'https://api.example.com/forms/onboarding/form.bundle.json',
      success: (res) => {
        if (res.statusCode === 200 && res.data && res.data.schema) {
          this.setData({
            schema: res.data.schema,
            themeConfig: res.data.themeConfig || this.data.themeConfig,
          })
          this.wireHostHandlers()
        }
      },
    })
  },

  wireHostHandlers() {
    const comp = this.selectComponent('#prismForm')
    if (!comp || typeof comp.setHostHandlers !== 'function') return
    comp.setHostHandlers({
      sendVerifyCode: ({ mobile }) =>
        new Promise((resolve, reject) => {
          wx.request({
            url: 'https://api.example.com/sms/send',
            method: 'POST',
            data: { mobile },
            success: resolve,
            fail: reject,
          })
        }),
      uploadFile: ({ path }) =>
        new Promise((resolve, reject) => {
          wx.uploadFile({
            url: 'https://api.example.com/files/upload',
            filePath: path,
            name: 'file',
            success: (r) => resolve(JSON.parse(r.data)),
            fail: reject,
          })
        }),
      launchTask: ({ taskType }) => {
        if (taskType === 'map') {
          return new Promise((resolve, reject) => {
            wx.chooseLocation({
              success: (loc) => resolve([{ code: 'map', name: loc.address || loc.name }]),
              fail: reject,
            })
          })
        }
        return Promise.resolve({ code: 'done', name: '已完成' })
      },
    })
  },

  onTapSubmit() {
    const comp = this.selectComponent('#prismForm')
    if (comp && typeof comp.submit === 'function') comp.submit()
  },

  onFormSubmit(ev) {
    const payload = ev.detail
    this.setData({ submitting: true })
    wx.request({
      url: (this.data.schema && this.data.schema.submitApi) || 'https://api.example.com/forms/submit',
      method: 'POST',
      header: { 'Idempotency-Key': 'wx_' + Date.now() },
      data: payload,
      success: () => wx.showToast({ title: '提交成功', icon: 'success' }),
      fail: () => wx.showToast({ title: '提交失败，请重试', icon: 'none' }),
      complete: () => this.setData({ submitting: false }),
    })
  },
})
