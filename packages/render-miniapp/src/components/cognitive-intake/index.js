/**
 * 微信小程序 CIP 2.0 认知信息搜集通用组件（零耦合协议视图层）
 * - 直接消费标准 SurfaceDirective + 字段元数据，支持全部 4 种动态显影形态与 5 类底部半屏抽屉；
 * - 原生集成 wx.chooseMedia 多图连拍、wx.getRecorderManager 按住说话/上滑取消、Canvas 2D 手写签名；
 * - 所有状态变更以事件向上抛出，兼容端侧离线 CognitiveIntakeSession 或远程/本地 CIP HTTP 服务。
 */
Component({
  properties: {
    viewState: {
      type: Object,
      value: null,
      observer: 'onViewStateChange',
    },
    busyLabel: { type: String, value: '' },
    isEnriching: { type: Boolean, value: false },
  },

  data: {
    scene: {},
    directive: {
      mode: 'evidence_canvas',
      topicHints: [],
      suggestedArtifacts: [],
      verifiedClaims: [],
      pendingHypotheses: [],
      weakSuggestions: [],
      conflicts: [],
      missingExceptions: [],
      validationErrors: [],
      sovereignActions: [],
      evidenceList: [],
      recallCount: 0,
      progress: { percent: 0 },
      canFinalize: false,
    },
    forceAllFieldsView: false,
    hasSavedProfile: false,
    scenes: [],
    finalized: null,
    finalizedLedger: [],
    finalizedLedgerCount: 0,
    dossierFields: [],
    directGroups: [],
    exceptionFields: [],
    agreeFields: [],
    sigFields: [],
    verifiedRows: [],
    evidenceChips: [],
    suggestedArtifactsText: '名片 / 证件 / 截图',
    verifiedPreviewText: '',
    remainingHint: '',
    progressWidth: 18,
    canOneClickAdvance: false,
    microSubmitLabel: '确认并提交',

    showFullPii: false,
    ledgerExpanded: false,
    activeSheet: '',
    sheetTitle: '',
    editingKey: '',
    editingField: null,
    editingFieldIsHyp: false,
    pasteDraft: '',
    recording: false,
    voiceSlideCancel: false,
  },

  lifetimes: {
    attached: function () {
      this._draftInputs = {}
      this._sigCtx = null
      this._sigCanvas = null
      this._sigDrawing = false
      this._sigHasInk = false
      this._voiceStartY = 0
      this._voiceCancelNext = false
    },
  },

  methods: {
    onViewStateChange: function (vs) {
      if (!vs || !vs.directive) return
      var d = vs.directive
      var allGroups = vs.allGroups || []
      var allFields = []
      var fieldMap = {}
      for (var g = 0; g < allGroups.length; g += 1) {
        var gf = allGroups[g].fields || []
        for (var i = 0; i < gf.length; i += 1) {
          var f = gf[i]
          var enriched = Object.assign({}, f, {
            strValue: f.value === undefined || f.value === null ? '' : String(f.value),
            boolOn: f.value === true || f.value === 'true' || f.value === 1,
            boolOff: f.value === false || f.value === 'false' || f.value === 0,
            activeText: (f.props && f.props.activeText) || '是',
            inactiveText: (f.props && f.props.inactiveText) || '否',
            minVal: (f.props && f.props.min) !== undefined ? f.props.min : 1,
            checked: f.value === true || f.value === 1 || f.value === '1',
            agreeText: (f.props && f.props.text) || f.label,
          })
          allFields.push(enriched)
          fieldMap[enriched.key] = enriched
        }
      }

      var directGroups = []
      for (var gi = 0; gi < allGroups.length; gi += 1) {
        var visibleNonSov = []
        var items = allGroups[gi].fields || []
        for (var fi = 0; fi < items.length; fi += 1) {
          var ef = fieldMap[items[fi].key]
          if (ef && !ef.isSovereign && ef.visible) visibleNonSov.push(ef)
        }
        if (visibleNonSov.length > 0) {
          directGroups.push({ key: allGroups[gi].key, title: allGroups[gi].title, fields: visibleNonSov })
        }
      }

      var exKeys = {}
      var exceptionFields = []
      var errAndMiss = (d.validationErrors || []).concat(d.missingExceptions || [])
      for (var ei = 0; ei < errAndMiss.length; ei += 1) {
        var ek = errAndMiss[ei].key
        if (!exKeys[ek] && fieldMap[ek]) {
          exKeys[ek] = true
          exceptionFields.push(fieldMap[ek])
        }
      }

      var sov = vs.sovereignFields || []
      var agreeFields = []
      var sigFields = []
      for (var si = 0; si < sov.length; si += 1) {
        var sf = fieldMap[sov[si].key] || sov[si]
        if (sf.type === 'agreement') agreeFields.push(sf)
        else if (sf.type === 'signature') sigFields.push(sf)
      }

      var facts = d.verifiedClaims || []
      var verifiedRows = []
      var previewParts = []
      for (var vi = 0; vi < facts.length; vi += 1) {
        var fc = facts[vi]
        var fm = fieldMap[fc.key]
        var row = {
          key: fc.key,
          label: fc.label,
          displayValue: fm ? fm.displayValue : fc.displayValue,
          maskedValue: fm ? fm.maskedValue : fc.displayValue,
          sourceTag: fc.sourceTag || '已核验',
        }
        verifiedRows.push(row)
        if (vi < 3) previewParts.push(this.data.showFullPii ? row.displayValue : row.maskedValue)
      }

      var evChips = []
      var evList = d.evidenceList || []
      for (var evi = 0; evi < evList.length; evi += 1) {
        if (evList[evi].kind !== 'manual_edit') {
          evChips.push({
            evidenceId: evList[evi].evidenceId,
            icon: evList[evi].kind === 'image' ? '📷' : '💬',
            summary: evList[evi].summary,
          })
        }
      }

      var hyps = d.pendingHypotheses || []
      var conflicts = d.conflicts || []
      var remainingHint = conflicts.length > 0
        ? '待裁决 ' + conflicts.length + ' 处冲突'
        : exceptionFields.length > 0
          ? '已收齐 ' + (facts.length + hyps.length) + ' 项 · 剩 ' + exceptionFields.length + ' 项'
          : '待确认 ' + hyps.length + ' 项推演'

      var fin = vs.finalized || null
      var finLedger = []
      if (fin && Array.isArray(fin.provenanceLedger)) {
        for (var li = 0; li < fin.provenanceLedger.length; li += 1) {
          var le = fin.provenanceLedger[li]
          var lf = fieldMap[le.key]
          finLedger.push({
            key: le.key,
            label: le.label,
            displayVal: lf ? (this.data.showFullPii ? lf.displayValue : lf.maskedValue) : String((fin.data || {})[le.key] || ''),
            sourceSummary: le.sourceSummary,
            reason: le.reason,
          })
        }
      }

      var submitCta = (vs.scene && vs.scene.submitCta) || '确认并提交'
      var microSubmitLabel = hyps.length > 0
        ? '确认推演并' + submitCta.replace(/^确认并?/, '')
        : submitCta

      var nextEditingField = this.data.editingKey ? fieldMap[this.data.editingKey] || null : null
      var editingIsHyp = Boolean(
        nextEditingField && hyps.some(function (h) { return h.key === nextEditingField.key }),
      )

      var self = this
      this.setData(
        {
          scene: vs.scene || {},
          directive: d,
          forceAllFieldsView: Boolean(vs.forceAllFieldsView),
          hasSavedProfile: Boolean(vs.hasSavedProfile),
          scenes: vs.scenes || [],
          finalized: fin,
          finalizedLedger: finLedger,
          finalizedLedgerCount: finLedger.length,
          dossierFields: vs.dossierFields || [],
          directGroups: directGroups,
          exceptionFields: exceptionFields,
          agreeFields: agreeFields,
          sigFields: sigFields,
          verifiedRows: verifiedRows,
          evidenceChips: evChips,
          suggestedArtifactsText: (d.suggestedArtifacts && d.suggestedArtifacts.length > 0)
            ? d.suggestedArtifacts.join('、')
            : '名片 / 证件 / 截图',
          verifiedPreviewText: previewParts.join(' · '),
          remainingHint: remainingHint,
          progressWidth: Math.max(18, (d.progress && d.progress.percent) || 0),
          canOneClickAdvance: conflicts.length === 0 && exceptionFields.length === 0 && hyps.length > 0,
          microSubmitLabel: microSubmitLabel,
          editingField: nextEditingField,
          editingFieldIsHyp: editingIsHyp,
        },
        function () {
          if (d.mode === 'sovereign_signoff' && sigFields.length > 0) {
            self.initSignatureCanvas()
          }
        },
      )
    },

    onStopBubble: function () {},

    onOpenSheet: function (e) {
      var ds = e.currentTarget.dataset || {}
      var sheet = ds.sheet || ''
      var key = ds.key || ''
      var titleMap = {
        scene: '切换填写场景',
        facts: '已核验事实 (' + (this.data.verifiedRows.length || 0) + ' 项)',
        paste: this.data.directive.mode === 'evidence_canvas' ? '贴一段文字或自我介绍' : '补充一句或粘贴新材料',
      }
      var editingField = null
      var editingIsHyp = false
      if (sheet === 'edit' && key && this.properties.viewState) {
        var groups = this.properties.viewState.allGroups || []
        for (var i = 0; i < groups.length; i += 1) {
          var fields = groups[i].fields || []
          for (var j = 0; j < fields.length; j += 1) {
            if (fields[j].key === key) {
              editingField = Object.assign({}, fields[j], {
                strValue: fields[j].value === undefined || fields[j].value === null ? '' : String(fields[j].value),
              })
            }
          }
        }
        editingIsHyp = (this.data.directive.pendingHypotheses || []).some(function (h) { return h.key === key })
      }
      this.setData({
        activeSheet: sheet,
        sheetTitle: sheet === 'edit' && editingField ? '修改「' + editingField.label + '」' : (titleMap[sheet] || ''),
        editingKey: key,
        editingField: editingField,
        editingFieldIsHyp: editingIsHyp,
      })
    },

    onCloseSheet: function () {
      this.setData({ activeSheet: '', editingKey: '', editingField: null })
    },

    onPickScene: function (e) {
      var id = (e.currentTarget.dataset || {}).id
      this.setData({ activeSheet: '', ledgerExpanded: false })
      if (id) this.triggerEvent('switchScene', { sceneId: id })
    },

    onToggleAll: function (e) {
      var force = (e.currentTarget.dataset || {}).force === 'true'
      this.triggerEvent('toggleAllFields', { forceAllFieldsView: force })
    },

    onTogglePii: function () {
      this.setData({ showFullPii: !this.data.showFullPii })
    },

    onToggleLedger: function () {
      this.setData({ ledgerExpanded: !this.data.ledgerExpanded })
    },

    onApplyRecall: function () {
      this.triggerEvent('applyRecall', {})
    },

    onClearProfile: function () {
      this.setData({ activeSheet: '' })
      this.triggerEvent('clearProfile', {})
    },

    onUseSample: function () {
      var txt = this.data.scene && this.data.scene.samplePasteText
      this.setData({ activeSheet: '', pasteDraft: '' })
      if (txt) this.triggerEvent('ingestText', { text: txt, summary: '口述示例' })
    },

    onPasteInput: function (e) {
      this.setData({ pasteDraft: (e.detail && e.detail.value) || '' })
    },

    onSubmitPaste: function () {
      var txt = (this.data.pasteDraft || '').trim()
      if (!txt) return
      this.setData({ activeSheet: '', pasteDraft: '' })
      this.triggerEvent('ingestText', { text: txt, summary: '口述/文本' })
    },

    onChooseImages: function () {
      var self = this
      if (typeof wx === 'undefined' || typeof wx.chooseMedia !== 'function') {
        this.triggerEvent('ingestImages', { files: [] })
        return
      }
      wx.chooseMedia({
        count: 3,
        mediaType: ['image'],
        sourceType: ['camera', 'album'],
        success: function (res) {
          var files = (res.tempFiles || []).map(function (f, idx) {
            return {
              tempFilePath: f.tempFilePath,
              fileName: '拍摄材料_' + (idx + 1) + '.jpg',
              mimeType: 'image/jpeg',
            }
          })
          if (files.length > 0) self.triggerEvent('ingestImages', { files: files })
        },
      })
    },

    onConfirmAllHyps: function () {
      this.triggerEvent('confirmHypotheses', {})
    },

    onAdoptWeak: function (e) {
      var key = (e.currentTarget.dataset || {}).key
      if (key) this.triggerEvent('confirmHypotheses', { keys: [key] })
    },

    onRejectHyp: function (e) {
      var key = (e.currentTarget.dataset || {}).key
      if (this.data.activeSheet === 'edit' && this.data.editingKey === key) {
        this.setData({ activeSheet: '', editingKey: '', editingField: null })
      }
      if (key) this.triggerEvent('rejectHypothesis', { key: key })
    },

    onResolveConflict: function (e) {
      var ds = e.currentTarget.dataset || {}
      var key = ds.key
      var idx = Number(ds.idx)
      var conflict = (this.data.directive.conflicts || []).find(function (c) { return c.key === key })
      if (!conflict || !conflict.alternatives || !conflict.alternatives[idx]) return
      this.triggerEvent('resolveConflict', { key: key, value: conflict.alternatives[idx].value })
    },

    onSelectOption: function (e) {
      var ds = e.currentTarget.dataset || {}
      if (this.data.activeSheet === 'edit') this.setData({ activeSheet: '', editingKey: '', editingField: null })
      this.triggerEvent('editField', { key: ds.key, value: ds.val })
    },

    onSelectBool: function (e) {
      var ds = e.currentTarget.dataset || {}
      this.triggerEvent('editField', { key: ds.key, value: ds.val === 'true' })
    },

    onStepDelta: function (e) {
      var ds = e.currentTarget.dataset || {}
      var key = ds.key
      var delta = Number(ds.delta || 0)
      var groups = (this.properties.viewState && this.properties.viewState.allGroups) || []
      for (var i = 0; i < groups.length; i += 1) {
        var fields = groups[i].fields || []
        for (var j = 0; j < fields.length; j += 1) {
          if (fields[j].key === key) {
            var min = fields[j].props && fields[j].props.min !== undefined ? Number(fields[j].props.min) : 1
            var max = fields[j].props && fields[j].props.max !== undefined ? Number(fields[j].props.max) : 10
            var cur = fields[j].value !== undefined && fields[j].value !== '' ? Number(fields[j].value) : min
            var next = Math.max(min, Math.min(max, cur + delta))
            this.triggerEvent('editField', { key: key, value: next })
            return
          }
        }
      }
    },

    onFieldInput: function (e) {
      var key = (e.currentTarget.dataset || {}).key
      if (key) this._draftInputs[key] = (e.detail && e.detail.value) || ''
    },

    onFieldCommit: function (e) {
      var key = (e.currentTarget.dataset || {}).key
      if (!key) return
      var val = e.detail && e.detail.value !== undefined ? e.detail.value : this._draftInputs[key]
      if (val === undefined) return
      delete this._draftInputs[key]
      if (this.data.activeSheet === 'edit') this.setData({ activeSheet: '', editingKey: '', editingField: null })
      this.triggerEvent('editField', { key: key, value: val })
    },

    onFieldCommitTap: function (e) {
      var key = (e.currentTarget.dataset || {}).key
      if (!key) return
      var val = this._draftInputs[key]
      if (val === undefined && this.data.editingField && this.data.editingField.key === key) {
        val = this.data.editingField.strValue
      }
      delete this._draftInputs[key]
      if (this.data.activeSheet === 'edit') this.setData({ activeSheet: '', editingKey: '', editingField: null })
      if (val !== undefined) this.triggerEvent('editField', { key: key, value: val })
    },

    onToggleAgree: function (e) {
      var key = (e.currentTarget.dataset || {}).key
      var af = (this.data.agreeFields || []).find(function (a) { return a.key === key })
      this.triggerEvent('editField', { key: key, value: !(af && af.checked) })
    },

    // ─── 微信原生按住说话 + 上滑取消手势 ─────────────────────────────
    _startWxRecorder: function () {
      var self = this
      this._voiceCancelNext = false
      this.setData({ recording: true, voiceSlideCancel: false })
      if (typeof wx === 'undefined' || typeof wx.getRecorderManager !== 'function') return
      var rm = wx.getRecorderManager()
      this._recorder = rm
      rm.onStop(function (res) {
        var canceled = self._voiceCancelNext
        self._voiceCancelNext = false
        self.setData({ recording: false, voiceSlideCancel: false })
        if (canceled) {
          if (typeof wx.showToast === 'function') wx.showToast({ title: '已取消录音', icon: 'none' })
          return
        }
        if (res && res.tempFilePath) {
          self.triggerEvent('ingestVoice', { tempFilePath: res.tempFilePath })
        }
      })
      rm.start({ format: 'mp3', duration: 60000 })
    },

    _stopWxRecorder: function (cancel) {
      this._voiceCancelNext = Boolean(cancel)
      this.setData({ recording: false, voiceSlideCancel: false })
      if (this._recorder && typeof this._recorder.stop === 'function') {
        try { this._recorder.stop() } catch (e) {}
      }
    },

    onVoiceTouchStart: function (e) {
      var t = e.touches && e.touches[0]
      this._voiceStartY = t ? t.clientY : 0
      this._startWxRecorder()
    },

    onVoiceTouchMove: function (e) {
      if (!this.data.recording) return
      var t = e.touches && e.touches[0]
      if (!t) return
      var slideCancel = this._voiceStartY - t.clientY > 48
      if (slideCancel !== this.data.voiceSlideCancel) {
        this.setData({ voiceSlideCancel: slideCancel })
        if (slideCancel && typeof wx !== 'undefined' && typeof wx.vibrateShort === 'function') {
          wx.vibrateShort({ type: 'light' })
        }
      }
    },

    onVoiceTouchEnd: function () {
      if (!this.data.recording) return
      this._stopWxRecorder(this.data.voiceSlideCancel)
    },

    onVoiceTouchCancel: function () {
      if (!this.data.recording) return
      this._stopWxRecorder(true)
    },

    onToggleVoiceTap: function () {
      if (this.data.recording) this._stopWxRecorder(false)
      else this._startWxRecorder()
    },

    // ─── 微信原生 Canvas 2D 手写签名板 ───────────────────────────────
    initSignatureCanvas: function () {
      var self = this
      if (typeof wx === 'undefined' || typeof wx.createSelectorQuery !== 'function') return
      wx.createSelectorQuery()
        .in(this)
        .select('#cipSigCanvas')
        .fields({ node: true, size: true })
        .exec(function (res) {
          var hit = res && res[0]
          if (!hit || !hit.node) return
          var canvas = hit.node
          var ctx = canvas.getContext('2d')
          var dpr = (wx.getWindowInfo && wx.getWindowInfo().pixelRatio) || 2
          canvas.width = hit.width * dpr
          canvas.height = hit.height * dpr
          ctx.scale(dpr, dpr)
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.lineWidth = 2.6
          ctx.strokeStyle = '#18181b'
          self._sigCanvas = canvas
          self._sigCtx = ctx
          self._sigWidth = hit.width
          self._sigHeight = hit.height
        })
    },

    onSigStart: function (e) {
      if (!this._sigCtx) return
      var t = e.touches && e.touches[0]
      if (!t) return
      this._sigDrawing = true
      this._sigHasInk = true
      this._sigCtx.beginPath()
      this._sigCtx.moveTo(t.x, t.y)
    },

    onSigMove: function (e) {
      if (!this._sigDrawing || !this._sigCtx) return
      var t = e.touches && e.touches[0]
      if (!t) return
      this._sigCtx.lineTo(t.x, t.y)
      this._sigCtx.stroke()
    },

    onSigEnd: function (e) {
      if (!this._sigDrawing) return
      this._sigDrawing = false
      var key = (e.currentTarget.dataset || {}).key || 'signature'
      if (!this._sigHasInk) return
      var dataUrl = this._sigCanvas && typeof this._sigCanvas.toDataURL === 'function'
        ? this._sigCanvas.toDataURL('image/png')
        : 'wx://signature/' + Date.now()
      this.triggerEvent('editField', { key: key, value: dataUrl })
    },

    onClearSig: function (e) {
      var key = (e.currentTarget.dataset || {}).key || 'signature'
      if (this._sigCtx) {
        this._sigCtx.clearRect(0, 0, this._sigWidth || 400, this._sigHeight || 200)
      }
      this._sigHasInk = false
      this.triggerEvent('editField', { key: key, value: '' })
    },

    onFinalize: function () {
      this.triggerEvent('finalize', { confirmPendingHypotheses: false })
    },

    onFinalizeMicro: function () {
      this.triggerEvent('finalize', { confirmPendingHypotheses: true })
    },

    onRestart: function () {
      this.setData({ ledgerExpanded: false, activeSheet: '' })
      this.triggerEvent('restart', {})
    },
  },
})
