import { defineComponent as Be, inject as W, computed as g, unref as X, ref as N, watch as Ee, openBlock as o, createBlock as fe, Teleport as Ot, createElementBlock as u, withModifiers as ie, createElementVNode as c, toDisplayString as y, createCommentVNode as h, renderSlot as wn, createVNode as Ge, Transition as Tn, withCtx as Ie, normalizeClass as R, Fragment as F, renderList as Y, createTextVNode as oe, nextTick as Fn, onBeforeUnmount as An, normalizeStyle as Ia, resolveDynamicComponent as Ea, withDirectives as Mn, vShow as Dn } from "vue";
const ts = [
  { id: "default", label: "金融蓝", brandColor: "#0F52BA", brandSoft: "#EEF4FF" },
  { id: "bank-red", label: "银行红", brandColor: "#C81E32", brandSoft: "#FEF2F2" },
  { id: "gov-navy", label: "政务深蓝", brandColor: "#1E3A8A", brandSoft: "#EFF6FF" },
  { id: "emerald", label: "普惠青绿", brandColor: "#047857", brandSoft: "#ECFDF5" }
], ge = {
  "fin-minimal": {
    id: "fin-minimal",
    name: "A · 现代金融极简风",
    shortName: "A 金融极简",
    tagline: "大留白、微标签上置、零折行、呼吸感卡片与底部抽屉",
    inspiration: "Apple HIG Inset Grouped + Stripe / Wise",
    defaultLabelAlign: "top",
    vars: {
      "--fs-page-bg": "#F5F6FA",
      "--fs-card-bg": "#FFFFFF",
      "--fs-card-radius": "16px",
      "--fs-card-border": "1px solid rgba(15, 23, 42, 0.06)",
      "--fs-card-shadow": "0 2px 12px rgba(15, 23, 42, 0.035)",
      "--fs-brand": "#0F52BA",
      "--fs-brand-soft": "#EEF4FF",
      "--fs-brand-ring": "rgba(15, 82, 186, 0.14)",
      "--fs-error": "#DC2626",
      "--fs-error-soft": "#FEF2F2",
      "--fs-warning": "#D97706",
      "--fs-warning-soft": "#FFFBEB",
      "--fs-success": "#059669",
      "--fs-success-soft": "#ECFDF5",
      "--fs-text": "#0F172A",
      "--fs-text-sub": "#475569",
      "--fs-text-muted": "#94A3B8",
      "--fs-divider": "rgba(15, 23, 42, 0.07)",
      "--fs-input-bg": "transparent",
      "--fs-input-border": "transparent",
      "--fs-input-radius": "0px",
      "--fs-field-py": "14px"
    }
  },
  "clean-outline": {
    id: "clean-outline",
    name: "B · 极简线框高效风",
    shortName: "B 极简线框",
    tagline: "独立细框输入域 + 聚焦蓝环，高信息密度，PC/移动一致",
    inspiration: "Stripe Elements + shadcn / Linear",
    defaultLabelAlign: "top",
    vars: {
      "--fs-page-bg": "#F8FAFC",
      "--fs-card-bg": "#FFFFFF",
      "--fs-card-radius": "12px",
      "--fs-card-border": "1px solid #E2E8F0",
      "--fs-card-shadow": "0 1px 2px rgba(15, 23, 42, 0.04)",
      "--fs-brand": "#2563EB",
      "--fs-brand-soft": "#EFF6FF",
      "--fs-brand-ring": "rgba(37, 99, 235, 0.16)",
      "--fs-error": "#DC2626",
      "--fs-error-soft": "#FEF2F2",
      "--fs-warning": "#D97706",
      "--fs-warning-soft": "#FFFBEB",
      "--fs-success": "#059669",
      "--fs-success-soft": "#ECFDF5",
      "--fs-text": "#09090B",
      "--fs-text-sub": "#3F3F46",
      "--fs-text-muted": "#A1A1AA",
      "--fs-divider": "#F1F5F9",
      "--fs-input-bg": "#FFFFFF",
      "--fs-input-border": "#CBD5E1",
      "--fs-input-radius": "8px",
      "--fs-field-py": "10px"
    }
  },
  "bank-card": {
    id: "bank-card",
    name: "C · 国民银行卡片风",
    shortName: "C 国民银行",
    tagline: "左粗标右对齐、安全加密信任背书、大触控热区、零学习成本",
    inspiration: "Vant 4 Inset + 招行 / 支付宝金融表单",
    defaultLabelAlign: "left",
    showTrustBar: !0,
    vars: {
      "--fs-page-bg": "#F4F5F7",
      "--fs-card-bg": "#FFFFFF",
      "--fs-card-radius": "14px",
      "--fs-card-border": "1px solid rgba(0, 0, 0, 0.04)",
      "--fs-card-shadow": "0 2px 8px rgba(0, 0, 0, 0.03)",
      "--fs-brand": "#1677FF",
      "--fs-brand-soft": "#E6F4FF",
      "--fs-brand-ring": "rgba(22, 119, 255, 0.15)",
      "--fs-error": "#FF4D4F",
      "--fs-error-soft": "#FFF2F0",
      "--fs-warning": "#FA8C16",
      "--fs-warning-soft": "#FFF7E6",
      "--fs-success": "#00B578",
      "--fs-success-soft": "#E8FFF3",
      "--fs-text": "#111827",
      "--fs-text-sub": "#4B5563",
      "--fs-text-muted": "#9CA3AF",
      "--fs-divider": "#F0F1F3",
      "--fs-input-bg": "transparent",
      "--fs-input-border": "transparent",
      "--fs-input-radius": "0px",
      "--fs-field-py": "14px"
    }
  }
}, as = [
  ge["fin-minimal"],
  ge["clean-outline"],
  ge["bank-card"]
];
function Ta(t, e) {
  const l = t.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!l) return `rgba(15, 82, 186, ${e})`;
  const r = parseInt(l[1], 16), i = r >> 16 & 255, d = r >> 8 & 255, m = r & 255;
  return `rgba(${i}, ${d}, ${m}, ${e})`;
}
function $n(t, e) {
  const r = { ...(ge[t] || ge["fin-minimal"]).vars };
  if (!e) return r;
  if (e.brandColor && e.brandColor.trim()) {
    const i = e.brandColor.trim();
    r["--fs-brand"] = i, r["--fs-brand-soft"] = e.brandSoft || Ta(i, 0.09), r["--fs-brand-ring"] = Ta(i, 0.16);
  } else e.brandSoft && (r["--fs-brand-soft"] = e.brandSoft);
  return e.cardRadius && (r["--fs-card-radius"] = e.cardRadius), e.density === "compact" ? r["--fs-field-py"] = "9px" : e.density === "comfortable" && (r["--fs-field-py"] = "15px"), r;
}
function Ln(t, e) {
  return typeof (e == null ? void 0 : e.showTrustBar) == "boolean" ? e.showTrustBar : !!(ge[t] || ge["fin-minimal"]).showTrustBar;
}
function Ba(t) {
  return t === !0 ? !0 : Array.isArray(t) ? t.length > 0 : t && typeof t == "object" ? Object.values(t).some(
    (e) => e != null && String(e).trim() !== ""
  ) : typeof t == "string" ? t.trim() !== "" : typeof t == "number" ? Number.isFinite(t) : !1;
}
function ns(t, e) {
  let l = 0, r = 0, i = 0, d = 0;
  const m = [], b = [];
  for (const p of t || []) {
    let k = 0, S = 0, v = 0, $ = 0;
    const z = [];
    for (const U of p.items || []) {
      const M = e == null ? void 0 : e[U.key];
      if (M && M.visible === !1) continue;
      k += 1, l += 1;
      const I = Ba(M == null ? void 0 : M.value);
      I && (S += 1, r += 1), (typeof (M == null ? void 0 : M.required) == "boolean" ? M.required : U.required === !0 || Array.isArray(U.rules) && U.rules.some((x) => (x == null ? void 0 : x.type) === "required")) && (v += 1, i += 1, I ? ($ += 1, d += 1) : (z.push(U.key), m.push(U.key)));
    }
    b.push({
      groupKey: p.key,
      title: p.title || p.key,
      total: k,
      filled: S,
      requiredTotal: v,
      requiredFilled: $,
      missingRequiredKeys: z
    });
  }
  const w = l > 0 ? Math.round(r / l * 100) : 0;
  return {
    total: l,
    filled: r,
    percent: w,
    requiredTotal: i,
    requiredFilled: d,
    missingRequiredKeys: m,
    firstMissingRequiredKey: m[0] || null,
    groups: b
  };
}
function In(t, e) {
  const l = String(t ?? "").trim();
  if (!l || !/^-?\d+(\.\d+)?$/.test(l)) return "";
  const r = Number(l);
  if (!Number.isFinite(r) || r <= 0) return "";
  const i = String(e || "");
  if (!/金额|额度|收入|资产|负债|流水|租金|年薪|月薪|估值|房价|贷款|元/.test(i)) return "";
  const m = r.toLocaleString("zh-CN", { maximumFractionDigits: 2 });
  if (/万元/.test(i))
    return `约 ${m} 万元`;
  if (r >= 1e4) {
    const b = (r / 1e4).toLocaleString("zh-CN", { maximumFractionDigits: 2 });
    return `千分位：${m}（约 ${b} 万）`;
  }
  return `千分位：${m}`;
}
function Ne(t) {
  const e = String(t || "").trim().toLowerCase();
  return e === "en" || e.startsWith("en-") || e.startsWith("en_") ? "en-US" : "zh-CN";
}
const En = {
  cancel: "取消",
  confirm: "确认",
  close: "关闭",
  clear: "清空",
  delete: "删除",
  done: "完成",
  searchPlaceholder: "输入关键词快速筛选…",
  inputPlaceholder: "请输入",
  selectPlaceholder: "请选择",
  selectAddressPlaceholder: "请选择省市区",
  selectRegionTitle: "请选择地区",
  searchInputPlaceholder: "请输入关键词搜索",
  verifyCodePlaceholder: "请输入验证码",
  verifyCodeLabel: "短信验证码",
  verifyCodeButton: "获取验证码",
  loadingOptions: "加载选项中…",
  noOptions: "暂无可选项",
  loadingRegion: "加载下级地区中…",
  regionLoadFailed: "加载下级地区失败，可点击重试",
  searching: "联想检索中…",
  defaultGroupTitle: "表单分组",
  trustBarText: "信息采用银行级加密传输，仅用于本次业务审核",
  groupErrorBadge: (t) => `${t} 项待完善`,
  systemKeyboard: "系统键盘",
  switchToSoftKeyboard: "切软键盘",
  switchToSoftKeyboardTitle: "切换回内置安全软键盘",
  keyboardTapHint: "点击下方按键输入",
  keyboardTitleIdcard: "身份证安全数字键盘",
  keyboardBadgeIdcard: "身份证键盘 · X",
  keyboardTitleDigit: "金额 / 小数数字键盘",
  keyboardBadgeDigit: "小数键盘 · .",
  keyboardTitleNumber: "纯数字安全键盘",
  keyboardBadgeNumber: "纯数字键盘",
  keyboardTitleDefault: "标准键盘",
  keyboardHintWithSystem: (t) => `${t}（点击可切系统键盘）`,
  signatureTitle: "电子手写签名",
  signatureConfirm: "确认签署",
  signatureHint: "请在下方签名区内使用手指或鼠标正楷签署本人姓名",
  signatureWatermark: "签名区",
  signatureClear: "重写签名",
  signatureReadyTip: "已书写，点击右上角「确认签署」回写表单",
  signatureEmptyTip: "请先书写签名",
  signatureDoneName: "已手写电子签名",
  signatureAltPreview: "电子签名预览",
  signatureAltSigned: "已签署签名",
  taskGoDefault: "去办理",
  taskGoSignature: "去签名",
  taskGoMap: "去选点",
  taskCompleted: "已完成",
  agreementDetailTitle: "协议详情",
  agreementDefaultText: "请阅读并同意相关协议",
  agreementChecked: "已阅读并同意",
  agreementUnchecked: "未勾选",
  dateStart: "开始日期",
  dateEnd: "结束日期",
  dateTo: "至",
  dateLongTerm: "长期",
  dateLongTermValue: "长期",
  dateRangeBounds: (t, e) => `可选范围：${t} ～ ${e}`,
  dateUnlimited: "不限",
  dateYearHead: "年",
  dateMonthHead: "月",
  dateDayHead: "日",
  dateYearOption: (t) => `${t}年`,
  dateMonthOption: (t) => `${t}月`,
  dateDayOption: (t) => `${t}日`,
  datePlaceholderDay: "请选择日期",
  datePlaceholderMonth: "请选择年月",
  datePlaceholderYear: "请选择年份",
  uploadImageAlt: "已上传",
  uploadAddText: "上传资料",
  uploadLightboxAlt: "图片预览",
  uploadFileAdd: (t) => `+ 选择附件（单文件 ≤ ${t}MB）`,
  uploadGuardFallback: "文件不符合上传要求",
  switchOn: "已开启",
  switchOff: "未开启",
  mapPicker: "地图选点",
  minSelectError: (t) => `至少需选择 ${t} 项`,
  maxSelectError: (t) => `最多只能选择 ${t} 项`,
  listEmpty: "暂无条目，点击下方按钮添加",
  listItemTitle: (t) => `第 ${t} 项`,
  listAddDefault: "+ 添加一条",
  listMinError: (t, e) => `请至少填写 ${t} 条${e || "记录"}`,
  listSubRequired: (t) => `请完善${t}`,
  listSubRegex: (t) => `${t}格式有误`,
  listSubDuplicate: (t, e) => `${t}不能与第 ${e} 项重复`,
  reviewEmpty: "未填写",
  reviewNotUploaded: "未上传",
  reviewNoItems: "暂无条目",
  reviewReveal: "查看原文",
  reviewHide: "隐藏脱敏",
  fallbackControl: (t) => `扩展控件 (${t})`,
  valIdcardFormat: "请输入18位有效身份证号",
  valIdcardBirthInvalid: "身份证出生日期不合法",
  valIdcardBirthNonexistent: "身份证出生日期不存在",
  valIdcardChecksum: "身份证校验位不正确，请核对末位数字或X",
  valBankCardLength: "请输入15至19位有效银行卡号",
  valBankCardLuhn: "银行卡号校验未通过，请核对卡号是否输错",
  valMobileInvalid: "请输入11位有效中国大陆手机号",
  valMobileRequiredBeforeCode: "请先填写有效的手机号再获取验证码",
  valNumberInvalid: "请输入有效数值",
  valNumberNegative: "数值不能为负数",
  valNumberMin: (t) => `数值不能小于 ${t}`,
  valNumberMax: (t) => `数值不能大于 ${t}`,
  valDateBeforeMin: (t) => `开始日期不能早于 ${t}`,
  valDateNoLongTerm: "该日期区间不支持长期有效",
  valDateAfterMax: (t) => `结束日期不能晚于 ${t}`,
  valDateEndBeforeStart: "结束日期不能早于开始日期",
  valFileSizeExceeded: (t) => `单个文件不能超过 ${t}MB`,
  valFileTypeNotAllowed: (t) => `仅支持以下格式：${t}`
}, Bn = {
  cancel: "Cancel",
  confirm: "Confirm",
  close: "Close",
  clear: "Clear",
  delete: "Remove",
  done: "Done",
  searchPlaceholder: "Filter options…",
  inputPlaceholder: "Enter value",
  selectPlaceholder: "Select",
  selectAddressPlaceholder: "Select region",
  selectRegionTitle: "Select Region",
  searchInputPlaceholder: "Type keyword to search",
  verifyCodePlaceholder: "Enter code",
  verifyCodeLabel: "Verification Code",
  verifyCodeButton: "Send Code",
  loadingOptions: "Loading options…",
  noOptions: "No options available",
  loadingRegion: "Loading sub-regions…",
  regionLoadFailed: "Failed to load regions. Tap to retry.",
  searching: "Searching…",
  defaultGroupTitle: "Section",
  trustBarText: "Encrypted end-to-end for verification only",
  groupErrorBadge: (t) => `${t} issue${t > 1 ? "s" : ""}`,
  systemKeyboard: "System KB",
  switchToSoftKeyboard: "Keypad",
  switchToSoftKeyboardTitle: "Switch to built-in secure keypad",
  keyboardTapHint: "Tap keys below to enter",
  keyboardTitleIdcard: "Secure ID Keypad",
  keyboardBadgeIdcard: "ID Keypad · X",
  keyboardTitleDigit: "Decimal Keypad",
  keyboardBadgeDigit: "Decimal · .",
  keyboardTitleNumber: "Secure Numeric Keypad",
  keyboardBadgeNumber: "Numeric Keypad",
  keyboardTitleDefault: "Standard Keyboard",
  keyboardHintWithSystem: (t) => `${t} (tap for system keyboard)`,
  signatureTitle: "Electronic Signature",
  signatureConfirm: "Sign & Save",
  signatureHint: "Sign your full name in the box below using finger or mouse",
  signatureWatermark: "Sign Here",
  signatureClear: "Clear",
  signatureReadyTip: 'Signed — tap "Sign & Save" to apply',
  signatureEmptyTip: "Please draw your signature first",
  signatureDoneName: "Signed Electronically",
  signatureAltPreview: "Signature preview",
  signatureAltSigned: "Signed signature",
  taskGoDefault: "Start",
  taskGoSignature: "Sign",
  taskGoMap: "Pick Location",
  taskCompleted: "Completed",
  agreementDetailTitle: "Agreement Details",
  agreementDefaultText: "Please read and accept the agreement",
  agreementChecked: "Accepted",
  agreementUnchecked: "Not accepted",
  dateStart: "Start Date",
  dateEnd: "End Date",
  dateTo: "to",
  dateLongTerm: "Long-term",
  dateLongTermValue: "long_term",
  dateRangeBounds: (t, e) => `Range: ${t} – ${e}`,
  dateUnlimited: "Any",
  dateYearHead: "Year",
  dateMonthHead: "Month",
  dateDayHead: "Day",
  dateYearOption: (t) => `${t}`,
  dateMonthOption: (t) => String(t).padStart(2, "0"),
  dateDayOption: (t) => String(t).padStart(2, "0"),
  datePlaceholderDay: "Select date",
  datePlaceholderMonth: "Select month",
  datePlaceholderYear: "Select year",
  uploadImageAlt: "Uploaded",
  uploadAddText: "Upload",
  uploadLightboxAlt: "Image preview",
  uploadFileAdd: (t) => `+ Attach File (≤ ${t}MB each)`,
  uploadGuardFallback: "File does not meet upload requirements",
  switchOn: "On",
  switchOff: "Off",
  mapPicker: "Map Pin",
  minSelectError: (t) => `Select at least ${t} option${t > 1 ? "s" : ""}`,
  maxSelectError: (t) => `Select at most ${t} option${t > 1 ? "s" : ""}`,
  listEmpty: "No items yet. Tap the button below to add one.",
  listItemTitle: (t) => `Item #${t}`,
  listAddDefault: "+ Add Item",
  listMinError: (t, e) => `Please add at least ${t} ${e || "entry"}`,
  listSubRequired: (t) => `Please complete ${t}`,
  listSubRegex: (t) => `Invalid format for ${t}`,
  listSubDuplicate: (t, e) => `${t} duplicates item #${e}`,
  reviewEmpty: "Not provided",
  reviewNotUploaded: "Not uploaded",
  reviewNoItems: "No items",
  reviewReveal: "Show",
  reviewHide: "Mask",
  fallbackControl: (t) => `Custom Control (${t})`,
  valIdcardFormat: "Please enter a valid 18-digit ID number",
  valIdcardBirthInvalid: "Invalid birth date in ID number",
  valIdcardBirthNonexistent: "Non-existent calendar date in ID number",
  valIdcardChecksum: "ID checksum mismatch — please check the last character",
  valBankCardLength: "Please enter a valid 15–19 digit card number",
  valBankCardLuhn: "Card number failed Luhn check — please verify digits",
  valMobileInvalid: "Please enter a valid phone number",
  valMobileRequiredBeforeCode: "Please enter a valid phone number before requesting a code",
  valNumberInvalid: "Please enter a valid number",
  valNumberNegative: "Value cannot be negative",
  valNumberMin: (t) => `Value must be at least ${t}`,
  valNumberMax: (t) => `Value must be at most ${t}`,
  valDateBeforeMin: (t) => `Start date cannot be earlier than ${t}`,
  valDateNoLongTerm: "Long-term option is not allowed for this field",
  valDateAfterMax: (t) => `End date cannot be later than ${t}`,
  valDateEndBeforeStart: "End date cannot be earlier than start date",
  valFileSizeExceeded: (t) => `Each file must be under ${t}MB`,
  valFileTypeNotAllowed: (t) => `Allowed formats: ${t}`
};
function ee(t) {
  return Ne(t) === "en-US" ? Bn : En;
}
function Nn(t, e) {
  var i;
  if (!t || !e) return null;
  if (e.key && t[e.key]) return t[e.key];
  if (e.type && t[e.type]) return t[e.type];
  const l = typeof e.render == "string" ? e.render : "";
  if (l && t[l]) return t[l];
  const r = typeof ((i = e.props) == null ? void 0 : i.customControl) == "string" ? e.props.customControl : "";
  return r && t[r] ? t[r] : null;
}
function Rn(t) {
  var i;
  if (!t) return "text";
  const e = String(t.type || "").toLowerCase(), l = String(((i = t.props) == null ? void 0 : i.keyboardType) || "").toLowerCase(), r = String(t.key || "").toLowerCase();
  return e === "idcard" || l === "idcard" ? "idcard" : l === "digit" || e === "number" ? "digit" : e === "phone" || e === "bankcard" || e === "verifycode" || l === "number" ? "number" : /id_?card|cert_?no/.test(r) && e === "input" ? "idcard" : "text";
}
function Pn(t, e = "auto") {
  return t === "text" || e === "native-only" ? !1 : e === "always-custom" ? !0 : t === "idcard";
}
function Na(t, e) {
  const l = ee(e);
  switch (t) {
    case "idcard":
      return { title: l.keyboardTitleIdcard, badge: l.keyboardBadgeIdcard, extraKey: "X" };
    case "digit":
      return { title: l.keyboardTitleDigit, badge: l.keyboardBadgeDigit, extraKey: "." };
    case "number":
      return { title: l.keyboardTitleNumber, badge: l.keyboardBadgeNumber, extraKey: "" };
    default:
      return { title: l.keyboardTitleDefault, badge: "", extraKey: "" };
  }
}
function Fa(t, e, l) {
  const r = String(t ?? ""), i = typeof (l == null ? void 0 : l.maxlength) == "number" && l.maxlength > 0 ? l.maxlength : void 0;
  if (e === "idcard") {
    const d = r.replace(/[^0-9xX]/g, "").toUpperCase();
    let m = "";
    for (let b = 0; b < d.length; b++) {
      const w = d[b];
      if (w === "X" ? m.length === 17 && (m += "X") : m += w, m.length >= (i ?? 18)) break;
    }
    return m;
  }
  if (e === "number") {
    const d = r.replace(/\D/g, "");
    return i ? d.slice(0, i) : d;
  }
  if (e === "digit") {
    const d = typeof (l == null ? void 0 : l.decimalPlaces) == "number" ? l.decimalPlaces : 2;
    let m = r.replace(/[^0-9.]/g, "");
    m.startsWith(".") && (m = `0${m}`);
    const b = m.indexOf(".");
    if (b >= 0) {
      const w = m.slice(0, b), p = m.slice(b + 1).replace(/\./g, "").slice(0, Math.max(0, d));
      m = `${w}.${p}`;
    }
    return i ? m.slice(0, i) : m;
  }
  return i ? r.slice(0, i) : r;
}
function Aa(t, e) {
  const l = String(t ?? "").trim();
  if (!l || !e) return l;
  const r = String(e.type || "").toLowerCase(), i = String(e.key || "").toLowerCase();
  if (r === "phone" || /phone|mobile/.test(i) && /^1\d{3,10}$/.test(l)) {
    const d = l.replace(/\D/g, "").slice(0, 11);
    return d.length <= 3 ? d : d.length <= 7 ? `${d.slice(0, 3)} ${d.slice(3)}` : `${d.slice(0, 3)} ${d.slice(3, 7)} ${d.slice(7)}`;
  }
  if (r === "bankcard" || /bank_?card/.test(i))
    return l.replace(/\D/g, "").replace(/(.{4})(?=.)/g, "$1 ");
  if (r === "idcard" || /id_?card|cert_?no/.test(i)) {
    const d = l.replace(/\s+/g, "").toUpperCase();
    return d.length <= 6 ? d : d.length <= 14 ? `${d.slice(0, 6)} ${d.slice(6)}` : `${d.slice(0, 6)} ${d.slice(6, 14)} ${d.slice(14)}`;
  }
  return l;
}
function On(t, e) {
  return e === "text" ? t : String(t ?? "").replace(/\s+/g, "");
}
function Kn(t) {
  if (!t) return !1;
  const e = String(t.type || "").toLowerCase(), l = String(t.key || "").toLowerCase(), r = String(t.label || "");
  return !!(e === "phone" || e === "idcard" || e === "bankcard" || /phone|mobile|id_?card|cert_?no|bank_?card/.test(l) || /手机号|联系电话|身份证|证件号|银行卡/.test(r));
}
function Vn(t, e) {
  const l = String(t ?? "").trim().replace(/\s+/g, "");
  if (!l || !e) return l;
  const r = String(e.type || "").toLowerCase(), i = String(e.key || "").toLowerCase(), d = String(e.label || "");
  return r === "phone" || /phone|mobile/.test(i) || /手机|电话/.test(d) ? l.length >= 7 ? `${l.slice(0, 3)}****${l.slice(-4)}` : l : r === "idcard" || /id_?card|cert_?no/.test(i) || /身份证|证件号/.test(d) ? l.length >= 10 ? `${l.slice(0, 4)}${"*".repeat(Math.max(4, l.length - 8))}${l.slice(-4)}` : l : (r === "bankcard" || /bank_?card/.test(i) || /银行卡/.test(d)) && l.length >= 8 ? `${l.slice(0, 4)} **** **** ${l.slice(-4)}` : l;
}
const Un = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2], jn = ["1", "0", "X", "9", "8", "7", "6", "5", "4", "3", "2"];
function Yn(t, e) {
  const l = ee(e == null ? void 0 : e.locale), r = String(t ?? "").trim().replace(/\s+/g, "").toUpperCase();
  if (!r) return { valid: !0 };
  if (!/^[1-9]\d{16}[\dX]$/.test(r))
    return { valid: !1, reason: l.valIdcardFormat };
  const i = Number(r.slice(6, 10)), d = Number(r.slice(10, 12)), m = Number(r.slice(12, 14));
  if (i < 1900 || i > 2099 || d < 1 || d > 12 || m < 1 || m > 31)
    return { valid: !1, reason: l.valIdcardBirthInvalid };
  const b = new Date(i, d - 1, m);
  if (b.getFullYear() !== i || b.getMonth() !== d - 1 || b.getDate() !== m)
    return { valid: !1, reason: l.valIdcardBirthNonexistent };
  let w = 0;
  for (let k = 0; k < 17; k++)
    w += Number(r[k]) * Un[k];
  const p = jn[w % 11];
  return r[17] !== p ? { valid: !1, reason: l.valIdcardChecksum } : { valid: !0 };
}
function qn(t, e) {
  const l = ee(e == null ? void 0 : e.locale), r = String(t ?? "").trim().replace(/\s+/g, "");
  if (!r) return { valid: !0 };
  if (!/^\d{15,19}$/.test(r))
    return { valid: !1, reason: l.valBankCardLength };
  let i = 0, d = !1;
  for (let m = r.length - 1; m >= 0; m--) {
    let b = Number(r[m]);
    d && (b *= 2, b > 9 && (b -= 9)), i += b, d = !d;
  }
  return i % 10 !== 0 ? { valid: !1, reason: l.valBankCardLuhn } : { valid: !0 };
}
function Ra(t, e) {
  const l = ee(e == null ? void 0 : e.locale), r = String(t ?? "").trim().replace(/[\s-]/g, "");
  return r ? e != null && e.allowInternational && /^\+\d{7,15}$/.test(r) ? { valid: !0 } : /^1[3-9]\d{9}$/.test(r) ? { valid: !0 } : { valid: !1, reason: l.valMobileInvalid } : { valid: !0 };
}
function zn(t, e) {
  const l = ee(e == null ? void 0 : e.locale), r = String(t ?? "").trim();
  if (!r) return { valid: !0 };
  const i = Number(r);
  return Number.isFinite(i) ? (e == null ? void 0 : e.allowNegative) === !1 && i < 0 ? { valid: !1, reason: l.valNumberNegative } : typeof (e == null ? void 0 : e.min) == "number" && i < e.min ? { valid: !1, reason: l.valNumberMin(e.min) } : typeof (e == null ? void 0 : e.max) == "number" && i > e.max ? { valid: !1, reason: l.valNumberMax(e.max) } : { valid: !0 } : { valid: !1, reason: l.valNumberInvalid };
}
function Gn(t, e) {
  const l = ee(e == null ? void 0 : e.locale);
  if (!t) return { valid: !0 };
  let r = "", i = "";
  if (Array.isArray(t))
    r = String(t[0] || "").trim(), i = String(t[1] || "").trim();
  else if (typeof t == "object") {
    const m = t;
    r = String(m.start || "").trim(), i = String(m.end || "").trim();
  }
  if (!r && !i) return { valid: !0 };
  if (r && (e != null && e.minDate) && r < e.minDate)
    return { valid: !1, reason: l.valDateBeforeMin(e.minDate) };
  const d = i === "long_term" || i === "长期" || i === "Long-term";
  return d && (e == null ? void 0 : e.allowLongTerm) === !1 ? { valid: !1, reason: l.valDateNoLongTerm } : i && !d && (e != null && e.maxDate) && i > e.maxDate ? { valid: !1, reason: l.valDateAfterMax(e.maxDate) } : r && i && !d && r > i ? { valid: !1, reason: l.valDateEndBeforeStart } : { valid: !0 };
}
function Hn(t, e) {
  const l = ee(e == null ? void 0 : e.locale), r = typeof (e == null ? void 0 : e.maxSizeMB) == "number" && e.maxSizeMB > 0 ? e.maxSizeMB : 10;
  if (typeof t.size == "number" && t.size > r * 1024 * 1024)
    return { valid: !1, reason: l.valFileSizeExceeded(r) };
  if (Array.isArray(e == null ? void 0 : e.accept) && e.accept.length > 0 && t.name) {
    const i = t.name.toLowerCase(), d = e.accept.map((b) => b.toLowerCase().trim()).filter(Boolean);
    if (!d.some((b) => b.startsWith(".") ? i.endsWith(b) : b.endsWith("/*") && t.type ? t.type.toLowerCase().startsWith(b.slice(0, -1)) : i.endsWith(`.${b}`)))
      return { valid: !1, reason: l.valFileTypeNotAllowed(d.join(" / ")) };
  }
  return { valid: !0 };
}
function Wn(t, e, l) {
  if (e == null || e === "") return { valid: !0 };
  const r = String(t.type || ""), i = t.props || {};
  return r === "idcard" || i.validateAlgorithm === "cn-idcard" ? Yn(String(e), { locale: l }) : r === "bankCard" || i.validateAlgorithm === "luhn" ? qn(String(e), { locale: l }) : r === "phone" || i.validateAlgorithm === "cn-mobile" ? Ra(String(e), { allowInternational: !!i.allowInternational, locale: l }) : r === "number" || r === "stepper" ? zn(e, {
    min: typeof i.min == "number" ? i.min : void 0,
    max: typeof i.max == "number" ? i.max : void 0,
    allowNegative: i.allowNegative,
    locale: l
  }) : r === "dateRange" ? Gn(e, {
    minDate: i.minDate,
    maxDate: i.maxDate,
    allowLongTerm: i.allowLongTerm,
    locale: l
  }) : { valid: !0 };
}
function ls() {
  const t = /* @__PURE__ */ new Map(), e = /* @__PURE__ */ new Set();
  return {
    async run(l, r) {
      const i = (t.get(l) || 0) + 1;
      t.set(l, i), e.add(l);
      try {
        const d = await r(), m = t.get(l) !== i;
        return m || e.delete(l), { stale: m, seq: i, value: d };
      } catch (d) {
        const m = t.get(l) !== i;
        return m || e.delete(l), { stale: m, seq: i, error: d };
      }
    },
    invalidate(l) {
      t.set(l, (t.get(l) || 0) + 1), e.delete(l);
    },
    isValidating(l) {
      return e.has(l);
    },
    getValidatingKeys() {
      return Array.from(e);
    }
  };
}
function Ma(t, e) {
  const l = t == null ? void 0 : t[e];
  return l && typeof l == "object" ? String(l.code ?? l.name ?? "").trim() : l == null ? "" : String(l).trim();
}
function Xn(t, e, l) {
  var z, U;
  const r = ee(l), i = Array.isArray(e) ? e : [], d = t.subItems || ((z = t.props) == null ? void 0 : z.subItems) || [], m = t.listMeta || ((U = t.props) == null ? void 0 : U.listMeta) || {}, b = {};
  let w = "", p = null;
  const k = typeof m.minItems == "number" ? m.minItems : 0;
  i.length < k && (w = r.listMinError(k, t.label || ""));
  const S = (M, I, L) => {
    b[M] || (b[M] = {}), b[M][I] || (b[M][I] = L, p || (p = { rowIndex: M, subKey: I }));
  };
  for (let M = 0; M < i.length; M++) {
    const I = i[M] || {};
    for (const L of d) {
      const x = Ma(I, L.key), E = Array.isArray(L.rules) ? L.rules : [], j = E.find((ne) => ne.type === "required");
      if ((L.required || j) && !x) {
        S(M, L.key, (j == null ? void 0 : j.message) || r.listSubRequired(L.label || L.key));
        continue;
      }
      if (x) {
        for (const ne of E)
          if (ne.type === "regex" && ne.regex)
            try {
              if (!new RegExp(ne.regex).test(x)) {
                S(M, L.key, ne.message || r.listSubRegex(L.label || L.key));
                break;
              }
            } catch {
            }
      }
    }
  }
  const v = Array.isArray(m.uniqueKeys) && m.uniqueKeys.length > 0 ? m.uniqueKeys : d.filter((M) => M.type === "phone" || M.type === "idcard" || /phone|mobile|id_?card/i.test(M.key)).map((M) => M.key);
  for (const M of v) {
    const I = /* @__PURE__ */ new Map(), L = d.find((x) => x.key === M);
    for (let x = 0; x < i.length; x++) {
      const E = Ma(i[x], M);
      E && (I.has(E) ? S(x, M, r.listSubDuplicate((L == null ? void 0 : L.label) || M, I.get(E) + 1)) : I.set(E, x));
    }
  }
  return { valid: !w && Object.keys(b).length === 0, listError: w, rowErrors: b, firstErrorPath: p };
}
function ft(t) {
  if (t === "" || t === null || t === void 0) return null;
  const e = Number(String(t).replace(/,/g, "").trim());
  return Number.isFinite(e) ? e : null;
}
function rs(t, e) {
  return (t || []).map((l) => {
    var b, w, p;
    const r = typeof l.precision == "number" ? l.precision : 2, i = l.unit || "";
    let d = null;
    if (l.op === "sum" || l.op === "avg") {
      const k = [];
      for (const S of l.keys || []) {
        const v = e == null ? void 0 : e[S];
        if (v && v.visible === !1) continue;
        const $ = ft(v == null ? void 0 : v.value);
        $ !== null && k.push($);
      }
      if (k.length > 0) {
        const S = k.reduce((v, $) => v + $, 0);
        d = l.op === "avg" ? S / k.length : S;
      }
    } else if (l.op === "ratio" && l.keys.length >= 2) {
      const k = ft((b = e == null ? void 0 : e[l.keys[0]]) == null ? void 0 : b.value), S = ft((w = e == null ? void 0 : e[l.keys[1]]) == null ? void 0 : w.value);
      k !== null && S !== null && S !== 0 && (d = k / S * 100);
    } else if (l.op === "listSum" && l.keys.length >= 2) {
      const [k, S] = l.keys, v = (p = e == null ? void 0 : e[k]) == null ? void 0 : p.value;
      if (Array.isArray(v) && v.length > 0) {
        let $ = 0, z = 0;
        for (const U of v) {
          const M = ft(U == null ? void 0 : U[S]);
          M !== null && ($ += M, z += 1);
        }
        z > 0 && (d = $);
      }
    }
    const m = d === null ? "—" : `${Number(d.toFixed(r)).toLocaleString("zh-CN", {
      maximumFractionDigits: r
    })}${i}`;
    return {
      id: l.id,
      label: l.label,
      value: d === null ? null : Number(d.toFixed(r)),
      formatted: m
    };
  });
}
function is() {
  const t = [], e = {};
  let l = 0, r = 0, i = 0;
  const d = (p) => (e[p] || (e[p] = { fieldKey: p, focusCount: 0, totalDwellMs: 0, errorCount: 0 }), e[p]);
  return { events: t, record: (p) => {
    if (t.push(p), p.fieldKey) {
      const k = d(p.fieldKey);
      p.type === "field_focus" && (k.focusCount += 1), p.type === "field_blur" && typeof p.durationMs == "number" && p.durationMs >= 0 && (k.totalDwellMs += p.durationMs), p.type === "field_error" && (k.errorCount += 1, p.errorMessage && (k.lastError = p.errorMessage));
    }
    p.type === "step_change" && (i += 1), p.type === "submit_blocked" && (l += 1), p.type === "submit_passed" && (r += 1);
  }, getSummary: () => {
    const p = Object.values(e).filter((k) => k.errorCount > 0).sort((k, S) => S.errorCount - k.errorCount).slice(0, 5);
    return {
      totalEvents: t.length,
      submitBlockedCount: l,
      submitPassedCount: r,
      stepChanges: i,
      topErrorFields: p,
      byField: { ...e }
    };
  }, clear: () => {
    t.length = 0;
    for (const p of Object.keys(e)) delete e[p];
    l = 0, r = 0, i = 0;
  } };
}
const Qn = "formUiHostHandlers", Jn = "formUiLayout", Kt = {
  labelAlign: "left",
  labelWidth: "81px",
  contentAlign: "left"
};
function Zn(t, e) {
  if (t === "top") return "top";
  if (t === "left")
    return (e == null ? void 0 : e.labelAlign) === "right" ? "right" : "left";
  const l = e == null ? void 0 : e.labelAlign;
  return l === "left" || l === "right" || l === "top" ? l : Kt.labelAlign;
}
function os(t) {
  return t === "top" ? "vertical" : "horizontal";
}
function ss(t, e) {
  return e === "right" ? "right" : e === "left" ? "left" : t === "right" ? "right" : "left";
}
function el(t, e) {
  const l = t ?? (e == null ? void 0 : e.labelWidth) ?? Kt.labelWidth;
  return typeof l == "number" ? `${l}px` : String(l);
}
function us(t) {
  if (t === "top") return "top";
  if (t === "left") return "left";
}
function tl(t) {
  var l, r, i;
  const e = String(
    ((l = t == null ? void 0 : t.props) == null ? void 0 : l.fields) || ((i = (r = t == null ? void 0 : t.extra) == null ? void 0 : r.nodeProps) == null ? void 0 : i.fields) || ""
  ).trim().toLowerCase();
  return e === "year" ? {
    granularity: "year",
    tdMode: "year",
    format: "YYYY",
    nativeFields: "year",
    placeholder: (t == null ? void 0 : t.placeholder) || "请选择年份"
  } : e === "month" ? {
    granularity: "month",
    tdMode: "month",
    format: "YYYY-MM",
    nativeFields: "month",
    placeholder: (t == null ? void 0 : t.placeholder) || "请选择年月"
  } : {
    granularity: "day",
    tdMode: "date",
    format: "YYYY-MM-DD",
    nativeFields: "day",
    placeholder: (t == null ? void 0 : t.placeholder) || "请选择日期"
  };
}
function al(t) {
  var i, d, m, b, w, p;
  const e = [], l = (i = t == null ? void 0 : t.props) == null ? void 0 : i.agreements;
  if (Array.isArray(l)) {
    for (const k of l)
      if (typeof k == "string" && k.trim())
        e.push({ title: k.trim() });
      else if (k && typeof k == "object") {
        const S = String(k.title || k.name || k.label || "").trim();
        S && e.push({
          title: S,
          url: k.url || k.link ? String(k.url || k.link) : void 0,
          content: k.content ? String(k.content) : void 0
        });
      }
  }
  const r = (m = (d = t == null ? void 0 : t.extra) == null ? void 0 : d.nodeProps) == null ? void 0 : m.agreementlist;
  if (Array.isArray(r)) {
    for (const k of r)
      if (typeof k == "string" && k.trim())
        e.push({ title: k.trim() });
      else if (k && typeof k == "object") {
        const S = String(k.title || k.name || k.label || "").trim();
        S && e.push({
          title: S,
          url: k.url || k.link ? String(k.url || k.link) : void 0,
          content: k.content ? String(k.content) : void 0
        });
      }
  } else typeof r == "string" && r.trim() && e.length === 0 && ((b = t == null ? void 0 : t.props) != null && b.agreementLink && typeof t.props.agreementLink == "string" ? e.push({ title: "相关服务协议", url: t.props.agreementLink }) : e.push({
    title: "相关服务协议",
    content: (t == null ? void 0 : t.label) || ((w = t == null ? void 0 : t.props) == null ? void 0 : w.guideText) || "请阅读并同意相关服务协议。"
  }));
  return (p = t == null ? void 0 : t.props) != null && p.agreementLink && typeof t.props.agreementLink == "string" && e.length === 0 && e.push({ title: "查看协议", url: t.props.agreementLink }), e;
}
function nl(t, e) {
  var S, v;
  const l = ((S = t == null ? void 0 : t.extra) == null ? void 0 : S.nodeProps) || {}, r = Object.prototype.hasOwnProperty.call(l, "true_value") && l.true_value !== void 0, i = Object.prototype.hasOwnProperty.call(l, "false_value") && l.false_value !== void 0, d = r || i, m = r ? l.true_value : !0, b = e && "defaultFalseValue" in e ? e.defaultFalseValue : !1, w = i ? l.false_value : b, p = al(t), k = (t == null ? void 0 : t.label) && String(t.label).trim() || ((v = t == null ? void 0 : t.props) == null ? void 0 : v.guideText) && String(t.props.guideText).trim() || "请阅读并同意相关协议";
  return {
    hasCustomValues: d,
    trueValue: m,
    falseValue: w,
    displayLabel: k,
    agreements: p,
    hasAgreementLinks: p.length > 0
  };
}
function ll(t, e) {
  return e.hasCustomValues && (t === e.trueValue || e.trueValue != null && t != null && t !== "" && String(t) === String(e.trueValue)) ? !0 : t === !0 || t === "true" || t === "1" || t === 1;
}
const Vt = {
  debounceMs: 300,
  minChars: 1,
  allowFreeText: !0,
  shape: "square"
};
function cs(t) {
  const e = t == null ? void 0 : t.debounceMs;
  return typeof e == "number" && e >= 0 ? e : Vt.debounceMs;
}
function ds(t) {
  const e = t == null ? void 0 : t.minChars;
  return typeof e == "number" && e >= 0 ? e : Vt.minChars;
}
function rl(t) {
  if (Array.isArray(t)) return t;
  if (t && typeof t == "object") {
    const e = t;
    if (Array.isArray(e.data)) return e.data;
    if (Array.isArray(e.list)) return e.list;
    if (e.data && typeof e.data == "object" && Array.isArray(e.data.list))
      return e.data.list;
  }
  return [];
}
function il(t, e) {
  const l = (e == null ? void 0 : e.valueCustomKey) || "name";
  return rl(t).map((r) => {
    if (r == null) return null;
    if (typeof r == "string")
      return { code: r, name: r, raw: { name: r, code: r } };
    if (typeof r != "object") return null;
    const i = r, d = String(i[l] ?? i.name ?? i.label ?? ""), m = String(i.code ?? i.value ?? i.id ?? d);
    return !d && !m ? null : { code: m || d, name: d || m, raw: i };
  }).filter(Boolean);
}
function ol(t, e) {
  const l = { code: t.code, name: t.name }, r = t.raw || {};
  for (const i of e || [])
    i === "code" || i === "name" || i in r && (l[i] = r[i]);
  return l;
}
function sl(t) {
  const e = (t || "").trim();
  return e ? { name: e, code: e } : "";
}
function vs(t, e, l) {
  const r = { keywords: t };
  e != null && e.searchType && (r.searchType = e.searchType);
  for (const i of (e == null ? void 0 : e.reqExtraKeys) || []) {
    const d = i == null ? void 0 : i.key;
    if (!d) continue;
    const m = i.sourcePath || d, b = l == null ? void 0 : l[m];
    if (b) {
      if (i.type === "address") {
        const w = b.value, p = b.city || Array.isArray(w) && w[1] && typeof w[1] == "object" && w[1].name || Array.isArray(w) && w[0] && typeof w[0] == "object" && w[0].name || b.showValue || (typeof w == "string" ? w : "");
        p && (r[d] = p);
        continue;
      }
      b.value !== void 0 && (r[d] = b.value);
    }
  }
  return r;
}
function ul(t) {
  return t && typeof t.allowFreeText == "boolean" ? t.allowFreeText : Vt.allowFreeText;
}
const cl = /* @__PURE__ */ new Set(["address", "address5", "addressPinyin"]), mt = {
  signature: "手写签名",
  business_agency: "业务办理机构",
  taxLink: "税务授权",
  taxLInk: "税务授权",
  tianxun_paas_auth: "天讯授权",
  standard_tianxun_paas_auth: "天讯授权",
  re_credit_living: "活体检测",
  face_verify_sign: "人脸核身签署",
  company_seal: "公司印章",
  houseDataSource: "房产数据源授权",
  owner_list: "关联方信息",
  navigate_h5_tax_copy: "复制税务链接",
  inqure_tax_administartion: "税务查询",
  h5_jump: "H5 跳转",
  xinge_authorize: "信鸽授权",
  business_info: "经营信息",
  contact_info: "联系人信息",
  card_info_auth: "身份证认证",
  outside_authorize: "外部授权",
  subForm: "子表单",
  checkCard: "绑卡验卡",
  wxBill: "微信账单",
  signDoc: "签章签署",
  auth_contract: "授权签署",
  bank_bill_files: "流水采集",
  map: "地图选点"
}, dl = new Set(
  Object.keys(mt).filter((t) => t !== "map")
);
function Rt(t) {
  return t === "re_credit_living" || t === "face_verify_sign" ? "CUSTOMER_TASK" : t === "navigate_h5_tax_copy" ? "inline" : "TASKS";
}
function vl(t) {
  if (!t) return null;
  const e = String(t.type || "");
  if (cl.has(e)) return null;
  const l = t.props || {}, r = typeof l.taskType == "string" ? l.taskType.trim() : "", i = typeof l.taskCategory == "string" ? l.taskCategory.trim() : "", d = String(t.key || "");
  if (e === "task" || e === "signature") {
    const m = r || (e === "signature" ? "signature" : d || "subForm");
    return {
      isTask: !0,
      taskType: m,
      taskCategory: i || Rt(m),
      label: mt[m] || "外跳任务"
    };
  }
  if (r || i) {
    const m = r || d || "subForm";
    return {
      isTask: !0,
      taskType: m,
      taskCategory: i || Rt(m),
      label: mt[m] || "外跳任务"
    };
  }
  return d && dl.has(d) ? {
    isTask: !0,
    taskType: d,
    taskCategory: Rt(d),
    label: mt[d] || "外跳任务"
  } : null;
}
function Pa(t) {
  if (!t) return !1;
  const e = t.value;
  return e === !0 ? !0 : typeof e == "string" ? e.trim().length > 0 : typeof e == "number" ? Number.isFinite(e) : Array.isArray(e) ? e.length > 0 : e && typeof e == "object" ? Object.values(e).some(
    (l) => l != null && String(l).trim().length > 0
  ) : !!(t.showValue && String(t.showValue).trim());
}
function fl(t, e, l) {
  const r = ee(l);
  return e != null && e.showValue && String(e.showValue).trim() ? String(e.showValue).trim() : e != null && e.value && typeof e.value == "object" && e.value.name && String(e.value.name).trim() ? String(e.value.name).trim() : Pa(e) ? r.taskCompleted : t.taskType === "signature" ? r.taskGoSignature : t.taskType === "map" ? r.taskGoMap : r.taskGoDefault;
}
const Oa = {
  maxCount: 3,
  quality: 0.8
};
function ml(t) {
  const e = t == null ? void 0 : t.maxCount;
  return typeof e == "number" && e > 0 ? e : Oa.maxCount;
}
function fs(t) {
  const e = t == null ? void 0 : t.quality;
  return typeof e == "number" && e > 0 && e <= 1 ? e : Oa.quality;
}
function ms(t) {
  return (Array.isArray(t) ? t : t ? [t] : []).map((l, r) => typeof l == "string" && l ? { url: l, name: `file-${r}`, status: "done" } : l && typeof l == "object" && l.url ? {
    url: String(l.url),
    name: String(l.name || `file-${r}`),
    status: l.status || "done"
  } : null).filter(Boolean);
}
function gs(t) {
  return (t || []).map((e) => typeof e == "string" ? e : e.url || e.name || "").filter(Boolean);
}
function ys(t) {
  const e = t == null ? void 0 : t.sourceType;
  return Array.isArray(e) && e.length ? e.map(String) : ["album", "camera"];
}
const Ut = {
  countTime: 60,
  maxlength: 6,
  verifyText: "获取验证码"
};
function gl(t) {
  const e = t == null ? void 0 : t.countTime;
  return typeof e == "number" && e > 0 ? e : Ut.countTime;
}
function yl(t) {
  const e = t == null ? void 0 : t.maxlength;
  return typeof e == "number" && e > 0 ? e : Ut.maxlength;
}
function hl(t) {
  const e = t == null ? void 0 : t.verifyText;
  return typeof e == "string" && e.trim() ? e.trim() : Ut.verifyText;
}
const pl = [
  "input",
  "textarea",
  "number",
  "idcard",
  "phone",
  "bankCard",
  "select",
  "cascader",
  "search",
  "address",
  "address5",
  "addressPinyin",
  "agreement",
  "date",
  "dateRange",
  "slider",
  "verifyCode",
  "imageUpload",
  "fileUpload",
  "switch",
  "radioGroup",
  "checkboxGroup",
  "stepper",
  "rate"
], bl = [
  "custom",
  "signature",
  "task",
  "list"
], kl = new Set(pl), _l = new Set(bl);
function Sl(t) {
  return kl.has(t);
}
function Cl(t) {
  return _l.has(t);
}
const xl = /* @__PURE__ */ new Set([
  "input",
  "textarea",
  "number",
  "idcard",
  "phone",
  "bankCard"
]), wl = /* @__PURE__ */ new Set(["address", "address5", "addressPinyin"]);
function Tl(t) {
  if (!Sl(t))
    return Cl(t) ? {
      controlId: "_unsupported",
      type: t,
      supported: !1,
      reason: "explicitly_unsupported"
    } : {
      controlId: "_unsupported",
      type: t,
      supported: !1,
      reason: "unknown_type"
    };
  let e = "input-control";
  return t === "select" ? e = "select-control" : t === "cascader" ? e = "cascader-control" : t === "search" ? e = "search-control" : wl.has(t) ? e = "address-control" : t === "agreement" ? e = "agreement-control" : t === "date" ? e = "date-control" : t === "dateRange" ? e = "date-range-control" : t === "slider" ? e = "slider-control" : t === "verifyCode" ? e = "verify-code-control" : t === "imageUpload" ? e = "image-upload-control" : t === "fileUpload" ? e = "file-upload-control" : t === "switch" ? e = "switch-control" : t === "radioGroup" ? e = "radio-group-control" : t === "checkboxGroup" ? e = "checkbox-group-control" : t === "stepper" ? e = "stepper-control" : t === "rate" ? e = "rate-control" : xl.has(t) || (e = "input-control"), {
    controlId: e,
    type: t,
    supported: !0,
    supportedType: t
  };
}
const Fl = {
  71e4: 1,
  81e4: 2,
  82e4: 2
};
function Al(t, e = 3) {
  return Fl[t] ?? e;
}
function Da(t, e) {
  if (!(t != null && t.length)) return [];
  const l = (e == null ? void 0 : e.lazy) !== !1, r = (e == null ? void 0 : e.level) ?? 1, i = (e == null ? void 0 : e.maxLevel) ?? 3;
  return t.map((d) => {
    const m = String(d.adcode), b = Al(m, i), w = r < b && r < i, p = {
      label: d.name,
      value: m
    };
    return w && l && (p.children = !0), p;
  });
}
function Ml(t) {
  return {
    province_code: t[0] ? String(t[0].value) : "",
    city_code: t[1] ? String(t[1].value) : "",
    district_code: t[2] ? String(t[2].value) : "",
    town_code: t[3] ? String(t[3].value) : ""
  };
}
function $a(t, e) {
  if (t)
    return {
      mode: "host",
      fetchRoot: async (r, i) => (await t(null, { url: r, level: 1, path: [] })).map((m) => ({
        ...m,
        children: m.children === !0 || Array.isArray(m.children) && m.children.length ? m.children : !0
      })),
      loadChild: async (r, i) => {
        const d = [...i.path, { value: r.value, label: String(r.label || "") }];
        return t(
          { value: r.value, label: r.label },
          { url: i.url, level: d.length + 1, path: d }
        );
      }
    };
  const l = e == null ? void 0 : e._linkageFetcher;
  return l ? {
    mode: "fetcher",
    fetchRoot: async (r, i) => {
      const d = await l(
        { province_code: "", city_code: "", district_code: "" },
        r
      );
      return Da(d.data, { lazy: !0, level: 1, maxLevel: i });
    },
    loadChild: async (r, i) => {
      const d = [...i.path, { value: r.value, label: String(r.label || "") }], m = Ml(d), b = await l(m, i.url);
      return b.data === null ? [] : Da(b.data, {
        lazy: !0,
        level: d.length + 1,
        maxLevel: i.maxLevel
      });
    }
  } : {
    mode: "sample",
    fetchRoot: async () => [],
    loadChild: async () => []
  };
}
const Pt = [
  {
    label: "Guangdong",
    value: "440000",
    children: [
      {
        label: "Shenzhen",
        value: "440300",
        children: [
          { label: "Nanshan", value: "440305" },
          { label: "Futian", value: "440304" }
        ]
      }
    ]
  },
  {
    label: "California",
    value: "US-CA",
    children: [
      {
        label: "San Francisco",
        value: "US-CA-SF",
        children: [{ label: "SoMa", value: "US-CA-SF-SOMA" }]
      }
    ]
  }
], Dl = [
  "Acme Cloud Technologies Inc.",
  "Northstar Digital Labs LLC",
  "Prism Open Systems Ltd."
], Ka = Symbol("formRenderModernSkin"), $l = Symbol("formRenderModernThemeOverride"), Ll = Symbol("formRenderModernCollapsible"), Il = Symbol("formRenderModernKeyboardPolicy"), El = Symbol("formRenderModernReadonly"), Bl = Symbol("formRenderModernTelemetry"), We = Symbol("formRenderModernLocale"), Nl = Symbol("formRenderModernCustomControls"), Rl = ["aria-label"], Pl = { class: "fs-sheet__header" }, Ol = { class: "fs-sheet__title" }, Kl = {
  key: 1,
  class: "fs-sheet__spacer"
}, Vl = {
  key: 0,
  class: "fs-sheet__search-wrap"
}, Ul = ["value", "placeholder"], jl = { class: "fs-sheet__body" }, Yl = /* @__PURE__ */ Be({
  __name: "ModernBottomSheet",
  props: {
    visible: { type: Boolean },
    title: {},
    confirmText: {},
    cancelText: {},
    showConfirm: { type: Boolean },
    searchable: { type: Boolean },
    searchPlaceholder: {}
  },
  emits: ["update:visible", "confirm", "cancel", "search"],
  setup(t, { emit: e }) {
    const l = t, r = W(We, "zh-CN"), i = g(() => ee(Ne(X(r)))), d = e, m = N("");
    Ee(
      () => l.visible,
      (S) => {
        S || (m.value = "", d("search", ""));
      }
    );
    function b(S) {
      const v = S.target.value;
      m.value = v, d("search", v);
    }
    function w() {
      d("update:visible", !1), d("cancel");
    }
    function p() {
      d("confirm");
    }
    const k = g(() => l.showConfirm === !0);
    return (S, v) => (o(), fe(Ot, { to: "body" }, [
      t.visible ? (o(), u("div", {
        key: 0,
        class: "fs-sheet-mask",
        onClick: ie(w, ["self"])
      }, [
        c("div", {
          class: "fs-sheet",
          role: "dialog",
          "aria-label": t.title
        }, [
          v[0] || (v[0] = c(
            "div",
            { class: "fs-sheet__handle" },
            null,
            -1
            /* CACHED */
          )),
          c("div", Pl, [
            c(
              "button",
              {
                type: "button",
                class: "fs-sheet__action",
                onClick: w
              },
              y(t.cancelText || i.value.cancel),
              1
              /* TEXT */
            ),
            c(
              "div",
              Ol,
              y(t.title),
              1
              /* TEXT */
            ),
            k.value ? (o(), u(
              "button",
              {
                key: 0,
                type: "button",
                class: "fs-sheet__action fs-sheet__action--primary",
                onClick: p
              },
              y(t.confirmText || i.value.confirm),
              1
              /* TEXT */
            )) : (o(), u("span", Kl))
          ]),
          t.searchable ? (o(), u("div", Vl, [
            c("input", {
              value: m.value,
              type: "search",
              class: "fs-sheet__search",
              placeholder: t.searchPlaceholder || i.value.searchPlaceholder,
              onInput: b
            }, null, 40, Ul)
          ])) : h("v-if", !0),
          c("div", jl, [
            wn(S.$slots, "default", {}, void 0, !0)
          ])
        ], 8, Rl)
      ])) : h("v-if", !0)
    ]));
  }
}), Xe = (t, e) => {
  const l = t.__vccOpts || t;
  for (const [r, i] of e)
    l[r] = i;
  return l;
}, He = /* @__PURE__ */ Xe(Yl, [["__scopeId", "data-v-66dbdab1"]]), ql = ["data-keyboard-kind"], zl = ["aria-label"], Gl = { class: "fs-kb-head" }, Hl = { class: "fs-kb-head__left" }, Wl = { class: "fs-kb-title" }, Xl = {
  key: 0,
  class: "fs-kb-field"
}, Ql = { class: "fs-kb-head__right" }, Jl = { class: "fs-kb-preview" }, Zl = {
  key: 0,
  class: "fs-kb-preview__len"
}, er = { class: "fs-kb-grid" }, tr = ["data-kb-key", "onClick"], ar = /* @__PURE__ */ Be({
  __name: "ModernNumberKeyboard",
  props: {
    visible: { type: Boolean },
    kind: {},
    label: { default: "" },
    displayValue: { default: "" },
    maxlength: { default: void 0 }
  },
  emits: ["update:visible", "key", "backspace", "clear", "done", "switch-native"],
  setup(t, { emit: e }) {
    const l = t, r = e, i = W(We, "zh-CN"), d = g(() => Ne(X(i))), m = g(() => ee(d.value)), b = g(() => Na(l.kind, d.value)), w = g(() => [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      b.value.extraKey || "__clear__",
      "0",
      "__del__"
    ]);
    function p(S) {
      S === "__del__" ? r("backspace") : S === "__clear__" ? r("clear") : r("key", S);
    }
    function k() {
      r("done"), r("update:visible", !1);
    }
    return (S, v) => (o(), fe(Ot, { to: "body" }, [
      Ge(Tn, { name: "fs-kb-slide" }, {
        default: Ie(() => [
          t.visible ? (o(), u("div", {
            key: 0,
            class: "fs-kb-wrap",
            "data-testid": "modern-number-keyboard",
            "data-keyboard-kind": t.kind
          }, [
            c("div", {
              class: "fs-kb-backdrop",
              onClick: k
            }),
            c("div", {
              class: "fs-kb-panel",
              role: "dialog",
              "aria-label": b.value.title
            }, [
              c("div", Gl, [
                c("div", Hl, [
                  v[2] || (v[2] = c(
                    "span",
                    { class: "fs-kb-shield" },
                    "🛡",
                    -1
                    /* CACHED */
                  )),
                  c(
                    "span",
                    Wl,
                    y(b.value.title),
                    1
                    /* TEXT */
                  ),
                  t.label ? (o(), u(
                    "span",
                    Xl,
                    "· " + y(t.label),
                    1
                    /* TEXT */
                  )) : h("v-if", !0)
                ]),
                c("div", Ql, [
                  c(
                    "button",
                    {
                      type: "button",
                      class: "fs-kb-native",
                      "data-testid": "modern-kb-switch-native",
                      onClick: v[0] || (v[0] = ($) => r("switch-native"))
                    },
                    y(m.value.systemKeyboard),
                    1
                    /* TEXT */
                  ),
                  c(
                    "button",
                    {
                      type: "button",
                      class: "fs-kb-done",
                      onClick: k
                    },
                    y(m.value.done),
                    1
                    /* TEXT */
                  )
                ])
              ]),
              c("div", Jl, [
                c(
                  "span",
                  {
                    class: R(["fs-kb-preview__val", { "is-empty": !t.displayValue }])
                  },
                  y(t.displayValue || m.value.keyboardTapHint),
                  3
                  /* TEXT, CLASS */
                ),
                t.maxlength ? (o(), u(
                  "span",
                  Zl,
                  y(t.displayValue.replace(/\s+/g, "").length) + "/" + y(t.maxlength),
                  1
                  /* TEXT */
                )) : h("v-if", !0)
              ]),
              c("div", er, [
                (o(!0), u(
                  F,
                  null,
                  Y(w.value, ($) => (o(), u("button", {
                    key: $,
                    type: "button",
                    class: R(["fs-kb-key", {
                      "is-fn": $ === "__del__" || $ === "__clear__" || $ === "X" || $ === "."
                    }]),
                    "data-kb-key": $,
                    onMousedown: v[1] || (v[1] = ie(() => {
                    }, ["prevent"])),
                    onClick: (z) => p($)
                  }, [
                    $ === "__del__" ? (o(), u(
                      F,
                      { key: 0 },
                      [
                        oe("⌫")
                      ],
                      64
                      /* STABLE_FRAGMENT */
                    )) : $ === "__clear__" ? (o(), u(
                      F,
                      { key: 1 },
                      [
                        oe(
                          y(m.value.clear),
                          1
                          /* TEXT */
                        )
                      ],
                      64
                      /* STABLE_FRAGMENT */
                    )) : (o(), u(
                      F,
                      { key: 2 },
                      [
                        oe(
                          y($),
                          1
                          /* TEXT */
                        )
                      ],
                      64
                      /* STABLE_FRAGMENT */
                    ))
                  ], 42, tr))),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ])
            ], 8, zl)
          ], 8, ql)) : h("v-if", !0)
        ]),
        _: 1
        /* STABLE */
      })
    ]));
  }
}), La = /* @__PURE__ */ Xe(ar, [["__scopeId", "data-v-9318ee74"]]), nr = {
  class: "fs-sig",
  "data-testid": "modern-signature-pad"
}, lr = { class: "fs-sig__hint" }, rr = { class: "fs-sig__box" }, ir = {
  key: 0,
  class: "fs-sig__watermark"
}, or = { class: "fs-sig__actions" }, sr = { class: "fs-sig__tip" }, ur = /* @__PURE__ */ Be({
  __name: "ModernSignaturePad",
  props: {
    visible: { type: Boolean },
    title: { default: "" }
  },
  emits: ["update:visible", "confirm"],
  setup(t, { emit: e }) {
    const l = t, r = W(We, "zh-CN"), i = g(() => ee(Ne(X(r)))), d = e, m = N(null), b = N(!1);
    let w = !1, p = null;
    function k() {
      const I = m.value;
      if (!I) return;
      const L = I.getBoundingClientRect(), x = Math.max(window.devicePixelRatio || 1, 2), E = Math.max(280, Math.round(L.width || 320)), j = 190;
      I.width = E * x, I.height = j * x, p = I.getContext("2d"), p && (p.scale(x, x), p.fillStyle = "#FFFFFF", p.fillRect(0, 0, E, j), p.strokeStyle = "#0F172A", p.lineWidth = 2.6, p.lineCap = "round", p.lineJoin = "round", b.value = !1);
    }
    Ee(
      () => l.visible,
      async (I) => {
        I && (await Fn(), k());
      }
    );
    function S(I) {
      const x = m.value.getBoundingClientRect();
      return { x: I.clientX - x.left, y: I.clientY - x.top };
    }
    function v(I) {
      var x, E;
      if (!p || !m.value) return;
      (E = (x = m.value).setPointerCapture) == null || E.call(x, I.pointerId), w = !0;
      const L = S(I);
      p.beginPath(), p.moveTo(L.x, L.y), p.lineTo(L.x + 0.1, L.y + 0.1), p.stroke(), b.value = !0;
    }
    function $(I) {
      if (!w || !p) return;
      const L = S(I);
      p.lineTo(L.x, L.y), p.stroke();
    }
    function z() {
      w = !1;
    }
    function U() {
      k();
    }
    function M() {
      if (!m.value || !b.value) return;
      const I = m.value.toDataURL("image/png");
      d("confirm", I), d("update:visible", !1);
    }
    return (I, L) => (o(), fe(He, {
      visible: t.visible,
      title: t.title || i.value.signatureTitle,
      "show-confirm": !0,
      "confirm-text": i.value.signatureConfirm,
      "onUpdate:visible": L[0] || (L[0] = (x) => d("update:visible", x)),
      onConfirm: M
    }, {
      default: Ie(() => [
        c("div", nr, [
          c(
            "div",
            lr,
            y(i.value.signatureHint),
            1
            /* TEXT */
          ),
          c("div", rr, [
            c(
              "canvas",
              {
                ref_key: "canvasRef",
                ref: m,
                class: "fs-sig__canvas",
                onPointerdown: v,
                onPointermove: $,
                onPointerup: z,
                onPointercancel: z
              },
              null,
              544
              /* NEED_HYDRATION, NEED_PATCH */
            ),
            b.value ? h("v-if", !0) : (o(), u(
              "span",
              ir,
              y(i.value.signatureWatermark),
              1
              /* TEXT */
            ))
          ]),
          c("div", or, [
            c(
              "button",
              {
                type: "button",
                class: "fs-sig__clear",
                onClick: U
              },
              y(i.value.signatureClear),
              1
              /* TEXT */
            ),
            c(
              "span",
              sr,
              y(b.value ? i.value.signatureReadyTip : i.value.signatureEmptyTip),
              1
              /* TEXT */
            )
          ])
        ])
      ]),
      _: 1
      /* STABLE */
    }, 8, ["visible", "title", "confirm-text"]));
  }
}), cr = /* @__PURE__ */ Xe(ur, [["__scopeId", "data-v-8f0f3275"]]), dr = ["data-modern-skin", "data-field-key", "data-has-error"], vr = {
  key: 0,
  class: "fs-review",
  "data-testid": "modern-review-row"
}, fr = { class: "fs-review__head" }, mr = { class: "fs-review__label" }, gr = {
  key: 0,
  class: "fs-review__val-row"
}, yr = ["src", "alt"], hr = {
  key: 1,
  class: "fs-review__val-row"
}, pr = {
  key: 0,
  class: "fs-upload-grid"
}, br = ["src", "alt"], kr = {
  key: 1,
  class: "fs-review__empty"
}, _r = {
  key: 2,
  class: "fs-review__list"
}, Sr = {
  key: 0,
  class: "fs-review__empty"
}, Cr = { class: "fs-review__subhead" }, xr = { class: "fs-review__subk" }, wr = { class: "fs-review__subv" }, Tr = { class: "fs-task-row__left" }, Fr = {
  key: 0,
  viewBox: "0 0 16 16",
  fill: "none"
}, Ar = {
  key: 1,
  viewBox: "0 0 16 16",
  fill: "none"
}, Mr = { class: "fs-task-row__meta" }, Dr = { class: "fs-task-row__label" }, $r = {
  key: 0,
  class: "fs-req"
}, Lr = { class: "fs-task-row__sub" }, Ir = { class: "fs-task-row__right" }, Er = ["src", "alt"], Br = {
  key: 0,
  class: "fs-chevron"
}, Nr = { class: "fs-agree" }, Rr = ["disabled"], Pr = {
  key: 0,
  viewBox: "0 0 14 14",
  fill: "none"
}, Or = { class: "fs-agree__body" }, Kr = {
  key: 0,
  class: "fs-req"
}, Vr = {
  key: 0,
  class: "fs-agree__links"
}, Ur = ["onClick"], jr = { class: "fs-doc-body" }, Yr = { class: "fs-row" }, qr = { class: "fs-label" }, zr = {
  key: 0,
  class: "fs-req"
}, Gr = { class: "fs-control-wrap" }, Hr = {
  key: 0,
  class: "fs-custom-control",
  "data-custom-control": "1"
}, Wr = { class: "fs-input-box fs-input-box--area" }, Xr = ["value", "placeholder", "disabled", "maxlength"], Qr = {
  key: 0,
  class: "fs-counter"
}, Jr = {
  key: 0,
  class: "fs-affix fs-affix--prefix"
}, Zr = ["value", "type", "inputmode", "readonly", "placeholder", "disabled", "maxlength", "data-keyboard-kind"], ei = {
  key: 1,
  class: "fs-affix fs-affix--suffix"
}, ti = ["title"], ai = ["title"], ni = ["aria-label"], li = {
  key: 0,
  class: "fs-fintech-hint"
}, ri = {
  key: 0,
  class: "fs-sheet-empty"
}, ii = {
  key: 1,
  class: "fs-sheet-empty"
}, oi = {
  key: 2,
  class: "fs-opt-list"
}, si = ["onClick"], ui = {
  key: 0,
  class: "fs-opt-check"
}, ci = { class: "fs-cascader-tabs" }, di = ["onClick"], vi = {
  key: 0,
  class: "fs-sheet-empty"
}, fi = {
  key: 1,
  class: "fs-sheet-empty is-err"
}, mi = {
  key: 2,
  class: "fs-opt-list"
}, gi = ["onClick"], yi = {
  key: 0,
  class: "fs-opt-check"
}, hi = { class: "fs-search-wrap" }, pi = { class: "fs-input-box fs-input-box--search" }, bi = ["value", "placeholder", "disabled"], ki = {
  key: 0,
  class: "fs-search-pop"
}, _i = {
  key: 0,
  class: "fs-search-pop__empty"
}, Si = ["onMousedown"], Ci = {
  key: 0,
  class: "fs-daterange",
  "data-testid": "modern-daterange-control"
}, xi = ["disabled"], wi = { class: "fs-daterange__sep" }, Ti = ["disabled"], Fi = {
  key: 0,
  class: "fs-date-bounds"
}, Ai = { class: "fs-date-cols" }, Mi = { class: "fs-date-col" }, Di = { class: "fs-date-col__head" }, $i = { class: "fs-date-col__list" }, Li = ["onClick"], Ii = {
  key: 0,
  class: "fs-date-col"
}, Ei = { class: "fs-date-col__head" }, Bi = { class: "fs-date-col__list" }, Ni = ["onClick"], Ri = {
  key: 1,
  class: "fs-date-col"
}, Pi = { class: "fs-date-col__head" }, Oi = { class: "fs-date-col__list" }, Ki = ["onClick"], Vi = ["value", "inputmode", "readonly", "placeholder", "maxlength", "disabled"], Ui = ["disabled"], ji = { class: "fs-upload-grid" }, Yi = ["src", "alt", "onClick"], qi = ["onClick"], zi = {
  key: 0,
  class: "fs-upload-add"
}, Gi = ["accept"], Hi = { class: "fs-upload-add__txt" }, Wi = ["src", "alt"], Xi = {
  class: "fs-files",
  "data-testid": "modern-file-upload"
}, Qi = { class: "fs-file-row__name" }, Ji = ["onClick"], Zi = {
  key: 0,
  class: "fs-file-add"
}, eo = ["accept"], to = {
  class: "fs-switch-row",
  "data-testid": "modern-switch-control"
}, ao = ["aria-checked", "disabled"], no = { class: "fs-switch__txt" }, lo = {
  class: "fs-chips",
  "data-testid": "modern-radio-group"
}, ro = ["disabled", "onClick"], io = {
  class: "fs-chips",
  "data-testid": "modern-checkbox-group"
}, oo = ["disabled", "onClick"], so = {
  key: 0,
  class: "fs-chip__chk"
}, uo = {
  class: "fs-stepper-ctrl",
  "data-testid": "modern-stepper-control"
}, co = ["disabled"], vo = { class: "fs-stepper-num" }, fo = {
  key: 0,
  style: { "font-size": "12px", color: "#64748b", "margin-left": "3px", "font-weight": "400" }
}, mo = ["disabled"], go = {
  class: "fs-rate",
  "data-testid": "modern-rate-control"
}, yo = ["disabled", "onClick"], ho = {
  key: 0,
  class: "fs-rate-txt"
}, po = { class: "fs-slider-row" }, bo = ["value", "min", "max", "step", "disabled"], ko = { class: "fs-slider-val" }, _o = {
  class: "fs-list",
  "data-testid": "modern-list-control"
}, So = {
  key: 0,
  class: "fs-list__empty"
}, Co = ["data-list-index"], xo = { class: "fs-list__card-head" }, wo = { class: "fs-list__card-title" }, To = ["onClick"], Fo = { class: "fs-list__subfields" }, Ao = { class: "fs-list__sublabel" }, Mo = {
  key: 0,
  class: "fs-req"
}, Do = ["value", "disabled", "onChange"], $o = { value: "" }, Lo = ["value"], Io = {
  key: 1,
  class: "fs-chips"
}, Eo = ["disabled", "onClick"], Bo = ["disabled", "onClick"], No = ["value", "disabled", "onInput"], Ro = ["value", "type", "inputmode", "maxlength", "placeholder", "disabled", "onInput"], Po = {
  key: 5,
  class: "fs-list__suberr",
  "data-testid": "modern-list-suberr"
}, Oo = { class: "fs-trigger-box" }, Ko = { class: "fs-trigger-val is-placeholder" }, Vo = {
  key: 1,
  class: "fs-help"
}, Uo = /* @__PURE__ */ Be({
  __name: "ModernFormItem",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const e = t, l = W(Jn, void 0), r = W(Qn, void 0), i = W(Ka, "fin-minimal"), d = W(Il, "auto"), m = W(El, !1), b = W(Bl, null), w = W(We, "zh-CN"), p = W(Nl, null), k = W("customControls", void 0), S = g(() => Ne(X(w))), v = g(() => ee(S.value)), $ = g(() => {
      const a = X(k) || {}, n = X(p) || {};
      return Nn({ ...a, ...n }, e.item);
    });
    function z(a, n) {
      q.value = "";
      const s = re.value === "error";
      B(a, n, n ? void 0 : { skipVerify: !s });
    }
    function U(a) {
      var s;
      const n = a !== void 0 ? a : (s = e.field) == null ? void 0 : s.value;
      B(n, "inputBlur");
    }
    const M = g(() => {
      const a = X(i);
      return a && ge[a] ? a : "fin-minimal";
    }), I = g(
      () => X(d) || "auto"
    ), L = g(() => !!X(m)), x = g(() => {
      const a = X(b);
      return typeof a == "function" ? a : null;
    });
    let E = 0;
    function j(a, n) {
      var s;
      (s = x.value) == null || s.call(x, {
        type: a,
        timestamp: Date.now(),
        fieldKey: e.item.key,
        fieldType: e.item.type,
        ...n
      });
    }
    const ne = g(() => Kn(e.item)), Re = N(!1), Q = g(
      () => r ? X(r) : null
    ), jt = g(
      () => l ? X(l) : Kt
    ), P = g(() => Tl(e.item.type)), Z = g(() => vl(e.item)), _ = g(() => e.item.props || {}), T = g(() => {
      var a;
      return !!((a = e.field) != null && a.disabled || e.item.disabled);
    }), gt = g(() => {
      var a, n;
      return typeof ((a = e.field) == null ? void 0 : a.required) == "boolean" ? e.field.required : e.item.required === !0 || ((n = e.item.rules) == null ? void 0 : n.some((s) => s.type === "required"));
    }), Ua = g(
      () => Zn(e.item.labelPosition, jt.value)
    ), Yt = g(() => e.item.type === "textarea" || e.item.type === "imageUpload" || e.item.type === "fileUpload" || e.item.type === "agreement" || e.item.type === "list" || e.item.type === "radioGroup" || e.item.type === "checkboxGroup" || e.item.type === "dateRange" ? !0 : Ua.value === "top"), ja = g(
      () => el(e.item.labelWidth, jt.value)
    ), q = N(""), te = N(!1), se = N(!1), le = N(!1), qt = g(() => {
      var n, s;
      if ((n = e.field) != null && n.errMsg || q.value || te.value && le.value && !se.value) return "";
      const a = Wn(e.item, (s = e.field) == null ? void 0 : s.value, S.value);
      return a.valid ? "" : a.reason || "";
    }), re = g(() => {
      var a, n;
      return (a = e.field) != null && a.errMsg || q.value || qt.value ? "error" : (n = e.field) != null && n.warningMsg ? "warning" : "default";
    });
    function Ya(a) {
      return a ? /共用业务|高频独立|fieldKey=|语料|绑定\s*\d+\s*个字段/.test(a) : !1;
    }
    const yt = g(() => {
      const a = String(e.item.help || "").trim();
      return !a || Ya(a) ? "" : a;
    }), Qe = g(() => {
      var n, s;
      const a = ((n = e.field) == null ? void 0 : n.errMsg) || q.value || qt.value || ((s = e.field) == null ? void 0 : s.warningMsg) || "";
      return S.value === "en-US" && a === "字段不能为空" ? "This field is required" : a;
    }), V = N("");
    Ee(
      () => {
        var a;
        return (a = e.field) == null ? void 0 : a.value;
      },
      (a) => {
        a && typeof a == "object" && "name" in a ? V.value = String(a.name ?? "") : V.value = a == null ? "" : String(a);
      },
      { immediate: !0 }
    );
    function B(a, n, s) {
      e.formCore.setControlData(e.item.key, a, {
        eventType: n,
        ...s != null && s.skipVerify ? { skipVerify: !0 } : {},
        ...s != null && s.skipRelation ? { skipRelation: !0 } : {}
      }), j("field_change");
    }
    Ee(
      () => {
        var a;
        return (a = e.field) == null ? void 0 : a.errMsg;
      },
      (a, n) => {
        a && a !== n && j("field_error", { errorMessage: String(a) });
      }
    );
    const Se = g(() => Rn(e.item)), ht = g(() => Na(Se.value, S.value)), Je = N(!1), zt = N(null), Gt = g(
      () => !T.value && !L.value && Pn(Se.value, I.value)
    ), ae = g(
      () => Gt.value && !Je.value
    );
    function pt() {
      le.value = !1, Je.value = !0, setTimeout(() => {
        var a;
        (a = zt.value) == null || a.focus();
      }, 30);
    }
    function qa() {
      Je.value = !1, te.value = !0, le.value = !0;
    }
    const za = g(() => {
      const a = String(_.value.keyboardType || "").toLowerCase();
      return a === "number" || a === "digit" ? "text" : e.item.type === "phone" ? "tel" : "text";
    }), Ga = g(() => {
      if (ae.value) return "none";
      const a = String(_.value.keyboardType || "").toLowerCase();
      return a === "digit" ? "decimal" : a === "number" ? "numeric" : e.item.type === "number" ? "decimal" : e.item.type === "phone" || e.item.type === "bankCard" ? "numeric" : "text";
    }), Ce = g(
      () => typeof _.value.maxlength == "number" ? _.value.maxlength : void 0
    ), Ht = g(
      () => typeof _.value.decimalPlaces == "number" ? _.value.decimalPlaces : 2
    ), Ha = g(() => _.value.clearable !== !1), Wt = g(
      () => In(V.value, e.item.label)
    ), Xt = g(() => te.value && !ae.value ? V.value : Aa(V.value, e.item));
    function Qt() {
      se.value = re.value === "error", te.value = !0, E = Date.now(), j("field_focus"), ae.value && (le.value = !0);
    }
    function Jt() {
      ae.value && (te.value || (se.value = re.value === "error"), te.value = !0, E || (E = Date.now(), j("field_focus")), le.value = !0);
    }
    function bt(a) {
      const n = a.target;
      if (e.item.type === "textarea") {
        V.value = n.value, (re.value === "error" || se.value) && (q.value = "", B(n.value, void 0, { skipRelation: !0 }));
        return;
      }
      const s = On(n.value, Se.value), C = Fa(s, Se.value, {
        maxlength: Ce.value,
        decimalPlaces: Ht.value
      });
      V.value = C, n.value !== C && (n.value = C), (re.value === "error" || se.value) && (q.value = "", B(C, void 0, { skipRelation: !0 }));
    }
    function kt() {
      le.value || (te.value = !1, se.value = !1, q.value = "", E && (j("field_blur", { durationMs: Date.now() - E }), E = 0), B((V.value || "").trim(), "inputBlur"));
    }
    function _t() {
      V.value = "", q.value = "", B("", "inputBlur");
    }
    function Zt(a) {
      const n = Fa(`${V.value}${a}`, Se.value, {
        maxlength: Ce.value,
        decimalPlaces: Ht.value
      });
      V.value = n, q.value = "";
      const s = re.value === "error" || se.value;
      B(n, void 0, { skipVerify: !s, skipRelation: !0 });
    }
    function ea() {
      const a = V.value.slice(0, -1);
      V.value = a, q.value = "";
      const n = re.value === "error" || se.value;
      B(a, void 0, { skipVerify: !n, skipRelation: !0 });
    }
    function ta() {
      V.value = "", q.value = "";
      const a = re.value === "error" || se.value;
      B("", void 0, { skipVerify: !a, skipRelation: !0 });
    }
    function aa() {
      le.value = !1, te.value = !1, se.value = !1, E && (j("field_blur", { durationMs: Date.now() - E }), E = 0), B((V.value || "").trim(), "inputBlur");
    }
    const Pe = g(() => Pa(e.field)), na = g(
      () => Z.value ? fl(Z.value, e.field, S.value) : v.value.taskGoDefault
    ), Ze = N(!1), et = g(() => {
      var n;
      const a = (n = e.field) == null ? void 0 : n.value;
      return a && typeof a == "object" && typeof a.signatureDataUrl == "string" ? String(a.signatureDataUrl) : "";
    });
    function Wa(a) {
      B(
        {
          code: "signed",
          name: v.value.signatureDoneName,
          signatureDataUrl: a
        },
        "pickChange"
      );
    }
    async function Xa() {
      var n;
      if (T.value || L.value || !Z.value) return;
      const a = (n = Q.value) == null ? void 0 : n.launchTask;
      if (typeof a == "function") {
        try {
          const s = await a({
            key: e.item.key,
            taskType: Z.value.taskType,
            taskCategory: Z.value.taskCategory,
            item: e.item,
            field: e.field
          });
          if (s && typeof s == "object" && s.useBuiltInSignaturePad) {
            Ze.value = !0;
            return;
          }
          s !== void 0 && B(s, "pickChange");
        } catch {
        }
        return;
      }
      Z.value.taskType === "signature" && (Ze.value = !0);
    }
    const la = N([]), St = N(!1), Oe = N(!1), ra = N(""), ye = N([]), tt = g(
      () => _.value.isSingle === !1 || _.value.multiple === !0
    ), he = g(() => {
      var s;
      const a = (s = e.field) == null ? void 0 : s.options;
      if (Array.isArray(a) && a.length) return a;
      const n = e.item.initOptions;
      return Array.isArray(n) && n.length ? n : la.value;
    }), ia = g(() => {
      const a = ra.value.trim().toLowerCase();
      return a ? he.value.filter(
        (n) => String(n.name || "").toLowerCase().includes(a) || String(n.code || "").toLowerCase().includes(a)
      ) : he.value;
    }), Ct = g(() => {
      var n;
      const a = (n = e.field) == null ? void 0 : n.value;
      if (Array.isArray(a))
        return a.map((s) => {
          if (s && typeof s == "object") return s.name || s.code;
          const C = he.value.find((O) => String(O.code) === String(s));
          return C ? C.name : s;
        }).filter(Boolean).join(S.value === "en-US" ? ", " : "、");
      if (a && typeof a == "object" && "name" in a) return String(a.name || "");
      if (a != null && a !== "") {
        const s = he.value.find((C) => String(C.code) === String(a));
        return String(s ? s.name : a);
      }
      return "";
    });
    async function Qa() {
      var a, n;
      if (!T.value) {
        if (!he.value.length && typeof ((a = Q.value) == null ? void 0 : a.loadSelectOptions) == "function") {
          St.value = !0;
          try {
            const s = await Q.value.loadSelectOptions({
              key: e.item.key,
              item: e.item,
              formCore: e.formCore
            });
            Array.isArray(s) && (la.value = s);
          } finally {
            St.value = !1;
          }
        }
        if (tt.value) {
          const s = (n = e.field) == null ? void 0 : n.value;
          ye.value = Array.isArray(s) ? s.map((C) => String(C && typeof C == "object" ? C.code : C)).filter(Boolean) : [];
        }
        Oe.value = !0;
      }
    }
    function oa(a) {
      var C;
      if (tt.value) return ye.value.includes(String(a));
      const n = (C = e.field) == null ? void 0 : C.value, s = n && typeof n == "object" ? n.code : n;
      return s != null && String(s) === String(a);
    }
    function Ja(a) {
      if (tt.value) {
        const s = String(a.code);
        ye.value.includes(s) ? ye.value = ye.value.filter((C) => C !== s) : ye.value = [...ye.value, s];
        return;
      }
      const n = e.item.valueType === "object" ? { code: a.code, name: a.name } : String(a.code);
      B(n, "pickChange"), Oe.value = !1;
    }
    function Za() {
      const a = he.value.filter(
        (s) => ye.value.includes(String(s.code))
      ), n = e.item.valueType === "object" ? a.map((s) => ({ code: s.code, name: s.name })) : a.map((s) => String(s.code));
      B(n, "pickChange"), Oe.value = !1;
    }
    const at = N(!1), Ke = N(!1), Ve = N(""), pe = N([]), ue = N([]), ce = N(0), en = g(
      () => P.value.controlId === "address-control" && _.value.taskType === "map"
    ), xt = g(() => {
      var n;
      const a = (n = e.field) == null ? void 0 : n.value;
      return Array.isArray(a) && a.length ? a.map((s) => s && typeof s == "object" ? s.name || s.code : s).join(" / ") : a && typeof a == "object" && "name" in a ? String(a.name || "") : typeof a == "string" ? a : "";
    });
    function be(a) {
      return (a || []).map((n) => ({
        code: String(n.value ?? n.code ?? n.adcode ?? n.name ?? n.label ?? ""),
        name: String(n.label ?? n.name ?? n.value ?? n.code ?? ""),
        child: Array.isArray(n.children) ? be(n.children) : Array.isArray(n.child) ? be(n.child) : void 0
      }));
    }
    async function tn() {
      var n;
      if (T.value) return;
      at.value = !0, Ve.value = "", pe.value = [], ce.value = 0;
      const a = e.item.initOptions;
      if (Array.isArray(a) && a.length) {
        ue.value = [be(a)];
        return;
      }
      if (P.value.controlId === "address-control") {
        const s = $a(
          e.formCore,
          (n = Q.value) != null && n.loadAddressChildren ? (C, O) => Q.value.loadAddressChildren(C, { ...O, item: e.item }) : void 0
        );
        if (s.mode !== "sample") {
          Ke.value = !0;
          try {
            const C = await s.fetchRoot(String(_.value.url || ""), Number(_.value.mapLevel || 3));
            ue.value = [C.length ? be(C) : be(Pt)];
          } catch {
            ue.value = [be(Pt)];
          } finally {
            Ke.value = !1;
          }
          return;
        }
      }
      ue.value = [be(Pt)];
    }
    async function an(a) {
      var O;
      const n = ce.value, s = [...pe.value.slice(0, n), { code: a.code, name: a.name }];
      pe.value = s;
      const C = Number(_.value.mapLevel || 3);
      if (Array.isArray(a.child) && a.child.length) {
        ue.value = [...ue.value.slice(0, n + 1), a.child], ce.value = n + 1;
        return;
      }
      if (P.value.controlId === "address-control" && s.length < C) {
        const G = $a(
          e.formCore,
          (O = Q.value) != null && O.loadAddressChildren ? (K, H) => Q.value.loadAddressChildren(K, { ...H, item: e.item }) : void 0
        );
        if (G.mode !== "sample") {
          Ke.value = !0, Ve.value = "";
          try {
            const K = await G.loadChild(
              { value: a.code, label: a.name },
              {
                url: String(_.value.url || ""),
                path: s.slice(0, -1).map((Ae) => ({ value: Ae.code, label: Ae.name })),
                maxLevel: C
              }
            ), H = be(K);
            if (H.length) {
              ue.value = [...ue.value.slice(0, n + 1), H], ce.value = n + 1;
              return;
            }
          } catch {
            Ve.value = v.value.regionLoadFailed;
            return;
          } finally {
            Ke.value = !1;
          }
        }
      }
      B(s, "pickChange"), at.value = !1;
    }
    async function nn() {
      var n;
      if (T.value) return;
      const a = (n = Q.value) == null ? void 0 : n.launchTask;
      if (typeof a == "function")
        try {
          const s = await a({
            key: e.item.key,
            taskType: "map",
            taskCategory: "TASKS",
            item: e.item,
            field: e.field
          });
          s !== void 0 && B(s, "pickChange");
        } catch {
        }
    }
    const xe = N([]), nt = N(!1), Me = N(!1);
    let Ue = null;
    function ln(a) {
      const n = a.target.value;
      V.value = n, Ue && clearTimeout(Ue);
      const s = n.trim();
      if (!s) {
        xe.value = [], Me.value = !1;
        return;
      }
      Me.value = !0, Ue = setTimeout(async () => {
        var C;
        nt.value = !0;
        try {
          if (typeof ((C = Q.value) == null ? void 0 : C.searchSuggest) == "function") {
            const O = await Q.value.searchSuggest(s, { item: e.item });
            xe.value = il(O, _.value.valueCustomKey);
          } else
            xe.value = Dl.filter((O) => O.includes(s)).map((O, G) => ({
              code: `SAMPLE_${G}`,
              name: O,
              raw: { code: `SAMPLE_${G}`, name: O }
            }));
        } finally {
          nt.value = !1;
        }
      }, 180);
    }
    function rn(a) {
      V.value = a.name, Me.value = !1, xe.value = [], B(ol(a, _.value.extraResKeys), "searchChange");
    }
    function on() {
      te.value = !1, setTimeout(() => {
        Me.value = !1;
      }, 160), ul(_.value) && B(sl(V.value), "searchChange");
    }
    const we = g(() => tl(e.item)), je = N(!1), wt = N("single"), Tt = /* @__PURE__ */ new Date(), Te = N(Tt.getFullYear()), De = N(Tt.getMonth() + 1), lt = N(Tt.getDate()), rt = g(() => String(_.value.minDate || "").trim()), it = g(() => String(_.value.maxDate || "").trim()), sa = g(() => !!(_.value.allowLongTerm ?? e.item.type === "dateRange")), de = g(() => {
      var n;
      const a = (n = e.field) == null ? void 0 : n.value;
      return Array.isArray(a) ? [String(a[0] || ""), String(a[1] || "")] : a && typeof a == "object" ? [String(a.start || ""), String(a.end || "")] : ["", ""];
    }), sn = g(() => {
      const a = (/* @__PURE__ */ new Date()).getFullYear(), n = rt.value && Number(rt.value.slice(0, 4)) || a - 60, s = it.value && Number(it.value.slice(0, 4)) || a + 20, C = [];
      for (let O = s; O >= n; O--) C.push(O);
      return C;
    }), un = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], cn = g(() => {
      const a = new Date(Te.value, De.value, 0).getDate();
      return Array.from({ length: a }, (n, s) => s + 1);
    });
    function Ft(a = "single") {
      var C;
      if (T.value) return;
      wt.value = a;
      const s = (a === "start" ? de.value[0] : a === "end" ? de.value[1] : String(((C = e.field) == null ? void 0 : C.value) || "")).match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/);
      s && (Te.value = Number(s[1]), s[2] && (De.value = Number(s[2])), s[3] && (lt.value = Number(s[3]))), je.value = !0;
    }
    function dn() {
      const a = (s) => String(s).padStart(2, "0");
      let n = `${Te.value}-${a(De.value)}-${a(lt.value)}`;
      we.value.granularity === "year" ? n = String(Te.value) : we.value.granularity === "month" && (n = `${Te.value}-${a(De.value)}`), wt.value === "start" ? B([n, de.value[1]], "pickChange") : wt.value === "end" ? B([de.value[0], n], "pickChange") : B(n, "pickChange"), je.value = !1;
    }
    const ua = g(() => e.item.placeholder ? e.item.placeholder : S.value === "en-US" ? we.value.granularity === "year" ? v.value.datePlaceholderYear : we.value.granularity === "month" ? v.value.datePlaceholderMonth : v.value.datePlaceholderDay : we.value.placeholder);
    function At(a) {
      return a === "长期" || a === "long_term" || a === "Long-term";
    }
    function Mt(a, n = "") {
      return a ? At(a) ? v.value.dateLongTerm : a : n;
    }
    function ca() {
      if (T.value) return;
      const a = v.value.dateLongTermValue;
      e.item.type === "dateRange" ? B([de.value[0], a], "pickChange") : B(a, "pickChange"), je.value = !1;
    }
    const ke = g(
      () => nl(e.item, { defaultFalseValue: "" })
    ), ot = g(
      () => {
        var a;
        return ll((a = e.field) == null ? void 0 : a.value, ke.value);
      }
    ), $e = N(null), da = g({
      get: () => !!$e.value,
      set: (a) => {
        a || ($e.value = null);
      }
    });
    function va() {
      T.value || B(
        ot.value ? ke.value.falseValue : ke.value.trueValue,
        "pickChange"
      );
    }
    const Dt = g(() => {
      var a;
      return Number(((a = e.field) == null ? void 0 : a.value) ?? _.value.min ?? 0);
    });
    function vn(a) {
      B(Number(a.target.value), "pickChange");
    }
    const st = g(() => ({
      countdownSeconds: gl(_.value),
      maxlength: yl(_.value),
      buttonText: _.value.verifyText || _.value.btnText || _.value.sendText ? hl(_.value) : v.value.verifyCodeButton
    })), Fe = N(0);
    let Le = null;
    async function fn() {
      var C, O;
      if (T.value || Fe.value > 0) return;
      q.value = "";
      const a = _.value.mobileKey || _.value.bindMobileKey || _.value.phoneFieldKey, n = ((C = e.formCore) == null ? void 0 : C.fields) || {}, s = a || (n.mobile ? "mobile" : n.phone ? "phone" : "");
      if (s && n[s]) {
        const G = String(n[s].value ?? "").trim(), K = G ? Ra(G, {
          allowInternational: !!(_.value.allowInternational || S.value === "en-US"),
          locale: S.value
        }) : { valid: !1, reason: v.value.valMobileRequiredBeforeCode };
        if (!K.valid) {
          q.value = K.reason || v.value.valMobileRequiredBeforeCode;
          return;
        }
      }
      typeof ((O = Q.value) == null ? void 0 : O.sendVerifyCode) == "function" && await Q.value.sendVerifyCode({
        item: e.item
      }), Fe.value = st.value.countdownSeconds, Le = setInterval(() => {
        Fe.value -= 1, Fe.value <= 0 && Le && (clearInterval(Le), Le = null);
      }, 1e3);
    }
    const me = g(() => ({
      maxCount: ml(_.value),
      maxSizeMB: typeof _.value.maxSizeMB == "number" ? _.value.maxSizeMB : 10,
      accept: Array.isArray(_.value.accept) ? _.value.accept : typeof _.value.accept == "string" ? _.value.accept.split(",").map((a) => a.trim()).filter(Boolean) : void 0
    })), ut = N(""), _e = g(() => {
      var n;
      const a = (n = e.field) == null ? void 0 : n.value;
      return Array.isArray(a) ? a.map(
        (s) => typeof s == "string" ? { url: s } : { url: s.url || s.path || "", name: s.name, size: s.size }
      ) : [];
    });
    async function fa(a) {
      var G, K;
      const n = a.target, s = (G = n.files) == null ? void 0 : G[0];
      if (n.value = "", !s || T.value) return;
      q.value = "";
      const C = Hn(
        { name: s.name, size: s.size, type: s.type },
        { maxSizeMB: me.value.maxSizeMB, accept: me.value.accept, locale: S.value }
      );
      if (!C.valid) {
        q.value = C.reason || v.value.uploadGuardFallback;
        return;
      }
      let O = URL.createObjectURL(s);
      if (typeof ((K = Q.value) == null ? void 0 : K.uploadFile) == "function") {
        const H = await Q.value.uploadFile(
          { name: s.name, size: s.size, raw: s },
          { item: e.item }
        );
        H != null && H.url && (O = H.url);
      }
      B([..._e.value, { url: O, name: s.name, size: s.size }], "pickChange");
    }
    function ma(a) {
      T.value || (q.value = "", B(
        _e.value.filter((n, s) => s !== a),
        "pickChange"
      ));
    }
    const ga = g(() => _.value.activeValue !== void 0 ? _.value.activeValue : !0), mn = g(() => _.value.inactiveValue !== void 0 ? _.value.inactiveValue : !1), ct = g(() => {
      var a;
      return ((a = e.field) == null ? void 0 : a.value) === ga.value;
    });
    function gn() {
      T.value || B(ct.value ? mn.value : ga.value, "pickChange");
    }
    const $t = g(
      () => he.value
    );
    function yn(a) {
      if (T.value || a.disabled) return;
      const n = e.item.valueType === "object" ? { code: a.code, name: a.name } : String(a.code);
      B(n, "pickChange");
    }
    function hn(a) {
      var C;
      const n = (C = e.field) == null ? void 0 : C.value, s = n && typeof n == "object" ? n.code : n;
      return s != null && String(s) === String(a);
    }
    const Lt = g(() => {
      var n;
      const a = (n = e.field) == null ? void 0 : n.value;
      return Array.isArray(a) ? a.map((s) => String(s && typeof s == "object" ? s.code : s)).filter(Boolean) : [];
    });
    function pn(a) {
      if (T.value || a.disabled) return;
      q.value = "";
      const n = String(a.code), s = Lt.value;
      let C;
      if (s.includes(n)) {
        const K = typeof _.value.minSelect == "number" ? _.value.minSelect : 0;
        if (s.length - 1 < K) {
          q.value = v.value.minSelectError(K);
          return;
        }
        C = s.filter((H) => H !== n);
      } else {
        const K = typeof _.value.maxSelect == "number" ? _.value.maxSelect : 999;
        if (s.length >= K) {
          q.value = v.value.maxSelectError(K);
          return;
        }
        C = [...s, n];
      }
      const O = $t.value.filter((K) => C.includes(String(K.code))), G = e.item.valueType === "object" ? O.map((K) => ({ code: K.code, name: K.name })) : O.map((K) => String(K.code));
      B(G, "pickChange");
    }
    const dt = g(() => typeof _.value.min == "number" ? _.value.min : 0), ya = g(() => typeof _.value.max == "number" ? _.value.max : 9999), ha = g(() => typeof _.value.step == "number" && _.value.step > 0 ? _.value.step : 1), vt = g(() => {
      var s;
      const a = (s = e.field) == null ? void 0 : s.value;
      if (a == null || a === "") return dt.value;
      const n = Number(a);
      return Number.isFinite(n) ? n : dt.value;
    });
    function pa(a) {
      if (T.value) return;
      const n = Math.min(ya.value, Math.max(dt.value, vt.value + a));
      B(n, "pickChange");
    }
    const ba = g(() => {
      const a = typeof _.value.max == "number" ? _.value.max : _.value.count;
      return typeof a == "number" && a > 0 ? a : 5;
    }), It = g(() => {
      var n;
      const a = Number((n = e.field) == null ? void 0 : n.value);
      return Number.isFinite(a) ? a : 0;
    });
    function bn(a) {
      T.value || B(a, "pickChange");
    }
    const Et = g(() => {
      var n;
      const a = e.item.subItems || ((n = e.item.props) == null ? void 0 : n.subItems);
      return Array.isArray(a) ? a : [];
    }), Ye = g(
      () => {
        var a;
        return e.item.listMeta || ((a = e.item.props) == null ? void 0 : a.listMeta) || {};
      }
    ), ve = g(
      () => {
        var a;
        return Array.isArray((a = e.field) == null ? void 0 : a.value) ? e.field.value : [];
      }
    ), kn = g(() => Number(Ye.value.minItems ?? 0)), _n = g(
      () => Ye.value.maxItems != null ? Number(Ye.value.maxItems) : 20
    ), ka = g(
      () => !T.value && ve.value.length < _n.value
    ), _a = g(
      () => !T.value && Ye.value.removable !== !1 && ve.value.length > kn.value
    ), Sa = g(
      () => Xn(e.item, ve.value, S.value)
    );
    function qe(a, n) {
      const s = a == null ? void 0 : a[n.key];
      return s && typeof s == "object" ? String(s.code ?? s.name ?? "") : s == null ? "" : String(s);
    }
    function ze(a, n, s) {
      const C = ve.value.map((O, G) => {
        if (G !== a) return O;
        let K = s;
        if (n.type === "select" && Array.isArray(n.initOptions) && n.valueType === "object") {
          const H = n.initOptions.find((Ae) => String(Ae.code) === String(s));
          K = H ? { code: H.code, name: H.name } : s;
        }
        return { ...O || {}, [n.key]: K };
      });
      B(C, "inputBlur");
    }
    function Sn() {
      if (!ka.value) return;
      const a = {};
      for (const n of Et.value)
        n.defaultValue !== void 0 && (a[n.key] = n.defaultValue);
      B([...ve.value, a], "pickChange");
    }
    function Cn(a) {
      _a.value && B(
        ve.value.filter((n, s) => s !== a),
        "pickChange"
      );
    }
    const Bt = g(() => {
      if (P.value.controlId === "select-control") return Ct.value;
      if (P.value.controlId === "address-control" || P.value.controlId === "cascader-control")
        return xt.value;
      if (P.value.controlId === "agreement-control")
        return ot.value ? v.value.agreementChecked : v.value.agreementUnchecked;
      if (P.value.controlId === "slider-control")
        return String(Dt.value);
      const a = V.value.trim();
      return a ? Aa(a, e.item) : "";
    }), xn = g(() => {
      const a = Bt.value;
      return a ? ne.value && !Re.value ? Vn(V.value, e.item) : a : v.value.reviewEmpty;
    });
    return An(() => {
      Ue && clearTimeout(Ue), Le && clearInterval(Le);
    }), (a, n) => {
      var s, C, O, G, K, H, Ae, Ca, xa;
      return o(), u("div", {
        class: R(["fs-field", [
          Yt.value ? "fs-field--top" : "fs-field--inline",
          `fs-field--${re.value}`,
          { "is-focused": te.value, "is-disabled": T.value }
        ]]),
        "data-modern-skin": M.value,
        "data-field-key": t.item.key,
        "data-has-error": re.value === "error" ? "1" : void 0,
        style: Ia({ "--fs-label-width": ja.value })
      }, [
        h(" 0. 只读审阅与脱敏态（Review Mode：高对比度，适合信贷复核与确认页） "),
        L.value ? (o(), u("div", vr, [
          c("div", fr, [
            c(
              "span",
              mr,
              y(t.item.label || ((s = Z.value) == null ? void 0 : s.label) || ke.value.displayLabel),
              1
              /* TEXT */
            ),
            ne.value && Bt.value ? (o(), u(
              "button",
              {
                key: 0,
                type: "button",
                class: "fs-review__eye",
                "data-testid": "review-mask-toggle",
                onClick: n[0] || (n[0] = (f) => Re.value = !Re.value)
              },
              y(Re.value ? v.value.reviewHide : v.value.reviewReveal),
              1
              /* TEXT */
            )) : h("v-if", !0)
          ]),
          Z.value ? (o(), u("div", gr, [
            et.value ? (o(), u("img", {
              key: 0,
              src: et.value,
              class: "fs-sig-thumb",
              alt: v.value.signatureAltSigned
            }, null, 8, yr)) : h("v-if", !0),
            c(
              "span",
              {
                class: R(["fs-task-pill", { "is-done": Pe.value }])
              },
              y(na.value),
              3
              /* TEXT, CLASS */
            )
          ])) : P.value.controlId === "image-upload-control" ? (o(), u("div", hr, [
            _e.value.length ? (o(), u("div", pr, [
              (o(!0), u(
                F,
                null,
                Y(_e.value, (f, D) => (o(), u("div", {
                  key: f.url + D,
                  class: "fs-upload-thumb"
                }, [
                  c("img", {
                    src: f.url,
                    alt: f.name || v.value.uploadImageAlt
                  }, null, 8, br)
                ]))),
                128
                /* KEYED_FRAGMENT */
              ))
            ])) : (o(), u(
              "span",
              kr,
              y(v.value.reviewNotUploaded),
              1
              /* TEXT */
            ))
          ])) : t.item.type === "list" || P.value.controlId === "list-control" ? (o(), u("div", _r, [
            ve.value.length ? h("v-if", !0) : (o(), u(
              "div",
              Sr,
              y(v.value.reviewNoItems),
              1
              /* TEXT */
            )),
            (o(!0), u(
              F,
              null,
              Y(ve.value, (f, D) => (o(), u("div", {
                key: D,
                class: "fs-review__subcard"
              }, [
                c(
                  "div",
                  Cr,
                  y(v.value.listItemTitle(D + 1)),
                  1
                  /* TEXT */
                ),
                (o(!0), u(
                  F,
                  null,
                  Y(Et.value, (A) => (o(), u("div", {
                    key: A.key,
                    class: "fs-review__subline"
                  }, [
                    c(
                      "span",
                      xr,
                      y(A.label || A.key),
                      1
                      /* TEXT */
                    ),
                    c(
                      "span",
                      wr,
                      y(qe(f, A) || "—"),
                      1
                      /* TEXT */
                    )
                  ]))),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ]))),
              128
              /* KEYED_FRAGMENT */
            ))
          ])) : (o(), u(
            "div",
            {
              key: 3,
              class: R(["fs-review__val", { "is-empty": !Bt.value }])
            },
            y(xn.value),
            3
            /* TEXT, CLASS */
          ))
        ])) : Z.value && !$.value ? (o(), u(
          F,
          { key: 1 },
          [
            h(" 1. 外跳任务与签名：金融级状态卡片行（支持内置 Canvas 手写签名板；若宿主通过 customControls 显式覆写则让位） "),
            c("div", {
              class: "fs-task-row",
              onClick: Xa
            }, [
              c("div", Tr, [
                c(
                  "span",
                  {
                    class: R(["fs-task-row__icon", { "is-done": Pe.value }])
                  },
                  [
                    Pe.value ? (o(), u("svg", Fr, [...n[21] || (n[21] = [
                      c(
                        "path",
                        {
                          d: "M3.5 8.5L6.5 11.5L12.5 4.8",
                          stroke: "currentColor",
                          "stroke-width": "1.8",
                          "stroke-linecap": "round",
                          "stroke-linejoin": "round"
                        },
                        null,
                        -1
                        /* CACHED */
                      )
                    ])])) : (o(), u("svg", Ar, [...n[22] || (n[22] = [
                      c(
                        "rect",
                        {
                          x: "2.5",
                          y: "2.5",
                          width: "11",
                          height: "11",
                          rx: "2.5",
                          stroke: "currentColor",
                          "stroke-width": "1.4"
                        },
                        null,
                        -1
                        /* CACHED */
                      ),
                      c(
                        "path",
                        {
                          d: "M5.5 8h5M8 5.5v5",
                          stroke: "currentColor",
                          "stroke-width": "1.4",
                          "stroke-linecap": "round"
                        },
                        null,
                        -1
                        /* CACHED */
                      )
                    ])]))
                  ],
                  2
                  /* CLASS */
                ),
                c("div", Mr, [
                  c("div", Dr, [
                    gt.value ? (o(), u("span", $r, "*")) : h("v-if", !0),
                    oe(
                      y(t.item.label || Z.value.label),
                      1
                      /* TEXT */
                    )
                  ]),
                  c(
                    "div",
                    Lr,
                    y(Z.value.taskCategory) + " · " + y(Z.value.taskType),
                    1
                    /* TEXT */
                  )
                ])
              ]),
              c("div", Ir, [
                et.value ? (o(), u("img", {
                  key: 0,
                  src: et.value,
                  class: "fs-sig-thumb",
                  alt: v.value.signatureAltPreview
                }, null, 8, Er)) : h("v-if", !0),
                c(
                  "span",
                  {
                    class: R(["fs-task-pill", { "is-done": Pe.value }])
                  },
                  [
                    oe(
                      y(na.value) + " ",
                      1
                      /* TEXT */
                    ),
                    !Pe.value && !T.value ? (o(), u("span", Br, "›")) : h("v-if", !0)
                  ],
                  2
                  /* CLASS */
                )
              ]),
              Z.value.taskType === "signature" ? (o(), fe(cr, {
                key: 0,
                visible: Ze.value,
                "onUpdate:visible": n[1] || (n[1] = (f) => Ze.value = f),
                title: t.item.label || v.value.signatureTitle,
                onConfirm: Wa
              }, null, 8, ["visible", "title"])) : h("v-if", !0)
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )) : P.value.controlId === "agreement-control" && !$.value ? (o(), u(
          F,
          { key: 2 },
          [
            h(" 2. 协议确认（若宿主通过 customControls 显式覆写则让位） "),
            c("div", Nr, [
              c("button", {
                type: "button",
                class: R(["fs-agree__check", { "is-checked": ot.value }]),
                disabled: T.value,
                onClick: va
              }, [
                ot.value ? (o(), u("svg", Pr, [...n[23] || (n[23] = [
                  c(
                    "path",
                    {
                      d: "M3 7.2L5.8 10L11 4.2",
                      stroke: "currentColor",
                      "stroke-width": "1.8",
                      "stroke-linecap": "round",
                      "stroke-linejoin": "round"
                    },
                    null,
                    -1
                    /* CACHED */
                  )
                ])])) : h("v-if", !0)
              ], 10, Rr),
              c("div", Or, [
                c("div", {
                  class: "fs-agree__text",
                  onClick: va
                }, [
                  gt.value ? (o(), u("span", Kr, "*")) : h("v-if", !0),
                  oe(
                    y(ke.value.displayLabel),
                    1
                    /* TEXT */
                  )
                ]),
                ke.value.hasAgreementLinks ? (o(), u("div", Vr, [
                  (o(!0), u(
                    F,
                    null,
                    Y(ke.value.agreements, (f) => (o(), u("button", {
                      key: f.title,
                      type: "button",
                      class: "fs-agree__link",
                      onClick: (D) => $e.value = f
                    }, y(S.value === "en-US" ? f.title : `《${f.title}》`), 9, Ur))),
                    128
                    /* KEYED_FRAGMENT */
                  ))
                ])) : h("v-if", !0)
              ]),
              Ge(He, {
                visible: da.value,
                "onUpdate:visible": n[2] || (n[2] = (f) => da.value = f),
                title: ((C = $e.value) == null ? void 0 : C.title) || v.value.agreementDetailTitle,
                "cancel-text": v.value.close
              }, {
                default: Ie(() => {
                  var f, D;
                  return [
                    c(
                      "div",
                      jr,
                      y(((f = $e.value) == null ? void 0 : f.content) || ((D = $e.value) == null ? void 0 : D.url) || ke.value.displayLabel),
                      1
                      /* TEXT */
                    )
                  ];
                }),
                _: 1
                /* STABLE */
              }, 8, ["visible", "title", "cancel-text"])
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )) : (o(), u(
          F,
          { key: 3 },
          [
            h(" 3. 常规表单行（label + control） "),
            c("div", Yr, [
              c("label", qr, [
                gt.value ? (o(), u("span", zr, "*")) : h("v-if", !0),
                oe(
                  y(t.item.label),
                  1
                  /* TEXT */
                )
              ]),
              c("div", Gr, [
                h(" 3.0 宿主自定义控件插槽（按 item.key → item.type → item.render 优先匹配） "),
                $.value ? (o(), u("div", Hr, [
                  (o(), fe(Ea($.value), {
                    item: t.item,
                    field: t.field,
                    value: (O = t.field) == null ? void 0 : O.value,
                    "model-value": (G = t.field) == null ? void 0 : G.value,
                    disabled: T.value,
                    readonly: L.value,
                    "err-msg": Qe.value,
                    locale: S.value,
                    "form-core": t.formCore,
                    "host-handlers": Q.value,
                    "on-change": z,
                    "on-blur": U,
                    "onUpdate:modelValue": n[3] || (n[3] = (f) => z(f)),
                    onChange: n[4] || (n[4] = (f, D) => z(f, D)),
                    onBlur: n[5] || (n[5] = (f) => U(f))
                  }, null, 40, ["item", "field", "value", "model-value", "disabled", "readonly", "err-msg", "locale", "form-core", "host-handlers"]))
                ])) : P.value.controlId === "input-control" && t.item.type === "textarea" ? (o(), u(
                  F,
                  { key: 1 },
                  [
                    h(" 3a. Textarea "),
                    c("div", Wr, [
                      c("textarea", {
                        value: V.value,
                        class: "fs-textarea",
                        rows: "3",
                        placeholder: t.item.placeholder || v.value.inputPlaceholder,
                        disabled: T.value,
                        maxlength: Ce.value,
                        onFocus: n[6] || (n[6] = (f) => te.value = !0),
                        onInput: bt,
                        onBlur: kt
                      }, null, 40, Xr),
                      Ce.value ? (o(), u(
                        "div",
                        Qr,
                        y(V.value.length) + "/" + y(Ce.value),
                        1
                        /* TEXT */
                      )) : h("v-if", !0)
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "input-control" ? (o(), u(
                  F,
                  { key: 2 },
                  [
                    h(" 3b. Input / Number / Phone / Idcard / BankCard (支持前后缀单位槽) "),
                    c("div", {
                      class: "fs-input-box",
                      onClick: Jt
                    }, [
                      _.value.prefix ? (o(), u(
                        "span",
                        Jr,
                        y(_.value.prefix),
                        1
                        /* TEXT */
                      )) : h("v-if", !0),
                      c("input", {
                        ref_key: "inputElRef",
                        ref: zt,
                        value: Xt.value,
                        type: za.value,
                        inputmode: Ga.value,
                        readonly: ae.value,
                        class: R(["fs-input", { "is-custom-kb": ae.value }]),
                        placeholder: t.item.placeholder || v.value.inputPlaceholder,
                        disabled: T.value,
                        maxlength: ae.value ? void 0 : Ce.value,
                        "data-keyboard-kind": Se.value,
                        onFocus: Qt,
                        onInput: bt,
                        onBlur: kt
                      }, null, 42, Zr),
                      _.value.suffix || _.value.unit ? (o(), u(
                        "span",
                        ei,
                        y(_.value.suffix || _.value.unit),
                        1
                        /* TEXT */
                      )) : h("v-if", !0),
                      ae.value && ht.value.badge ? (o(), u("button", {
                        key: 2,
                        type: "button",
                        class: "fs-kb-tag",
                        title: v.value.keyboardHintWithSystem(ht.value.title),
                        onClick: ie(pt, ["stop"])
                      }, y(ht.value.badge), 9, ti)) : Gt.value && Je.value ? (o(), u("button", {
                        key: 3,
                        type: "button",
                        class: "fs-kb-tag",
                        title: v.value.switchToSoftKeyboardTitle,
                        onClick: ie(qa, ["stop"])
                      }, y(v.value.switchToSoftKeyboard), 9, ai)) : h("v-if", !0),
                      Ha.value && V.value && !T.value ? (o(), u("button", {
                        key: 4,
                        type: "button",
                        class: "fs-clear-btn",
                        "aria-label": v.value.clear,
                        onMousedown: ie(_t, ["prevent"]),
                        onClick: ie(_t, ["stop"])
                      }, " × ", 40, ni)) : h("v-if", !0)
                    ]),
                    Wt.value ? (o(), u(
                      "div",
                      li,
                      y(Wt.value),
                      1
                      /* TEXT */
                    )) : h("v-if", !0),
                    ae.value ? (o(), fe(La, {
                      key: 1,
                      visible: le.value,
                      "onUpdate:visible": n[7] || (n[7] = (f) => le.value = f),
                      kind: Se.value,
                      label: t.item.label,
                      "display-value": Xt.value,
                      maxlength: Ce.value,
                      onKey: Zt,
                      onBackspace: ea,
                      onClear: ta,
                      onDone: aa,
                      onSwitchNative: pt
                    }, null, 8, ["visible", "kind", "label", "display-value", "maxlength"])) : h("v-if", !0)
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "select-control" ? (o(), u(
                  F,
                  { key: 3 },
                  [
                    h(" 3c. Select (single / multi) "),
                    c("div", {
                      class: "fs-trigger-box",
                      onClick: Qa
                    }, [
                      c(
                        "span",
                        {
                          class: R(["fs-trigger-val", { "is-placeholder": !Ct.value }])
                        },
                        y(Ct.value || t.item.placeholder || v.value.selectPlaceholder),
                        3
                        /* TEXT, CLASS */
                      ),
                      n[24] || (n[24] = c(
                        "span",
                        { class: "fs-chevron" },
                        "›",
                        -1
                        /* CACHED */
                      ))
                    ]),
                    Ge(He, {
                      visible: Oe.value,
                      "onUpdate:visible": n[8] || (n[8] = (f) => Oe.value = f),
                      title: _.value.dialogTitle || t.item.label || v.value.selectPlaceholder,
                      "show-confirm": tt.value,
                      searchable: he.value.length > 6,
                      onSearch: n[9] || (n[9] = (f) => ra.value = f),
                      onConfirm: Za
                    }, {
                      default: Ie(() => [
                        St.value ? (o(), u(
                          "div",
                          ri,
                          y(v.value.loadingOptions),
                          1
                          /* TEXT */
                        )) : ia.value.length ? (o(), u("div", oi, [
                          (o(!0), u(
                            F,
                            null,
                            Y(ia.value, (f) => (o(), u("button", {
                              key: String(f.code),
                              type: "button",
                              class: R(["fs-opt-item", { "is-active": oa(f.code) }]),
                              onClick: (D) => Ja(f)
                            }, [
                              c(
                                "span",
                                null,
                                y(f.name),
                                1
                                /* TEXT */
                              ),
                              oa(f.code) ? (o(), u("span", ui, "✓")) : h("v-if", !0)
                            ], 10, si))),
                            128
                            /* KEYED_FRAGMENT */
                          ))
                        ])) : (o(), u(
                          "div",
                          ii,
                          y(v.value.noOptions),
                          1
                          /* TEXT */
                        ))
                      ]),
                      _: 1
                      /* STABLE */
                    }, 8, ["visible", "title", "show-confirm", "searchable"])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "address-control" || P.value.controlId === "cascader-control" ? (o(), u(
                  F,
                  { key: 4 },
                  [
                    h(" 3d. Address & Cascader "),
                    c("div", {
                      class: "fs-trigger-box",
                      onClick: tn
                    }, [
                      c(
                        "span",
                        {
                          class: R(["fs-trigger-val", { "is-placeholder": !xt.value }])
                        },
                        y(xt.value || t.item.placeholder || (P.value.controlId === "address-control" ? v.value.selectAddressPlaceholder : v.value.selectPlaceholder)),
                        3
                        /* TEXT, CLASS */
                      ),
                      en.value ? (o(), u(
                        "button",
                        {
                          key: 0,
                          type: "button",
                          class: "fs-map-pill",
                          onClick: ie(nn, ["stop"])
                        },
                        y(v.value.mapPicker),
                        1
                        /* TEXT */
                      )) : h("v-if", !0),
                      n[25] || (n[25] = c(
                        "span",
                        { class: "fs-chevron" },
                        "›",
                        -1
                        /* CACHED */
                      ))
                    ]),
                    Ge(He, {
                      visible: at.value,
                      "onUpdate:visible": n[11] || (n[11] = (f) => at.value = f),
                      title: _.value.dialogTitle || t.item.label || v.value.selectRegionTitle
                    }, {
                      default: Ie(() => [
                        c("div", ci, [
                          (o(!0), u(
                            F,
                            null,
                            Y(pe.value, (f, D) => (o(), u("button", {
                              key: f.code,
                              type: "button",
                              class: R(["fs-ctab", { "is-active": ce.value === D }]),
                              onClick: (A) => ce.value = D
                            }, y(f.name), 11, di))),
                            128
                            /* KEYED_FRAGMENT */
                          )),
                          ue.value.length > pe.value.length ? (o(), u(
                            "button",
                            {
                              key: 0,
                              type: "button",
                              class: "fs-ctab is-active",
                              onClick: n[10] || (n[10] = (f) => ce.value = pe.value.length)
                            },
                            y(v.value.selectPlaceholder),
                            1
                            /* TEXT */
                          )) : h("v-if", !0)
                        ]),
                        Ke.value ? (o(), u(
                          "div",
                          vi,
                          y(v.value.loadingRegion),
                          1
                          /* TEXT */
                        )) : Ve.value ? (o(), u(
                          "div",
                          fi,
                          y(Ve.value),
                          1
                          /* TEXT */
                        )) : (o(), u("div", mi, [
                          (o(!0), u(
                            F,
                            null,
                            Y(ue.value[ce.value] || [], (f) => {
                              var D, A;
                              return o(), u("button", {
                                key: f.code,
                                type: "button",
                                class: R(["fs-opt-item", { "is-active": ((D = pe.value[ce.value]) == null ? void 0 : D.code) === f.code }]),
                                onClick: (Nt) => an(f)
                              }, [
                                c(
                                  "span",
                                  null,
                                  y(f.name),
                                  1
                                  /* TEXT */
                                ),
                                ((A = pe.value[ce.value]) == null ? void 0 : A.code) === f.code ? (o(), u("span", yi, " ✓ ")) : h("v-if", !0)
                              ], 10, gi);
                            }),
                            128
                            /* KEYED_FRAGMENT */
                          ))
                        ]))
                      ]),
                      _: 1
                      /* STABLE */
                    }, 8, ["visible", "title"])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "search-control" ? (o(), u(
                  F,
                  { key: 5 },
                  [
                    h(" 3e. Search "),
                    c("div", hi, [
                      c("div", pi, [
                        n[26] || (n[26] = c(
                          "svg",
                          {
                            class: "fs-search-icon",
                            viewBox: "0 0 16 16",
                            fill: "none"
                          },
                          [
                            c("circle", {
                              cx: "7.2",
                              cy: "7.2",
                              r: "4.8",
                              stroke: "currentColor",
                              "stroke-width": "1.4"
                            }),
                            c("path", {
                              d: "M11 11l3 3",
                              stroke: "currentColor",
                              "stroke-width": "1.4",
                              "stroke-linecap": "round"
                            })
                          ],
                          -1
                          /* CACHED */
                        )),
                        c("input", {
                          value: V.value,
                          type: "text",
                          class: "fs-input",
                          placeholder: t.item.placeholder || v.value.searchInputPlaceholder,
                          disabled: T.value,
                          onFocus: n[12] || (n[12] = (f) => {
                            te.value = !0, xe.value.length && (Me.value = !0);
                          }),
                          onInput: ln,
                          onBlur: on
                        }, null, 40, bi),
                        V.value && !T.value ? (o(), u(
                          "button",
                          {
                            key: 0,
                            type: "button",
                            class: "fs-clear-btn",
                            onMousedown: ie(_t, ["prevent"])
                          },
                          " × ",
                          32
                          /* NEED_HYDRATION */
                        )) : h("v-if", !0)
                      ]),
                      Me.value && (nt.value || xe.value.length) ? (o(), u("div", ki, [
                        nt.value ? (o(), u(
                          "div",
                          _i,
                          y(v.value.searching),
                          1
                          /* TEXT */
                        )) : h("v-if", !0),
                        (o(!0), u(
                          F,
                          null,
                          Y(xe.value, (f) => (o(), u("button", {
                            key: f.code,
                            type: "button",
                            class: "fs-search-pop__item",
                            onMousedown: ie((D) => rn(f), ["prevent"])
                          }, y(f.name), 41, Si))),
                          128
                          /* KEYED_FRAGMENT */
                        ))
                      ])) : h("v-if", !0)
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "date-control" || P.value.controlId === "date-range-control" ? (o(), u(
                  F,
                  { key: 6 },
                  [
                    h(" 3f. Date & DateRange (含 minDate/maxDate 与“长期有效”快捷项) "),
                    P.value.controlId === "date-range-control" ? (o(), u("div", Ci, [
                      c("button", {
                        type: "button",
                        class: "fs-daterange__btn",
                        disabled: T.value,
                        onClick: n[13] || (n[13] = (f) => Ft("start"))
                      }, [
                        c(
                          "span",
                          {
                            class: R({ "is-placeholder": !de.value[0] })
                          },
                          y(Mt(de.value[0], v.value.dateStart)),
                          3
                          /* TEXT, CLASS */
                        )
                      ], 8, xi),
                      c(
                        "span",
                        wi,
                        y(v.value.dateTo),
                        1
                        /* TEXT */
                      ),
                      c("button", {
                        type: "button",
                        class: "fs-daterange__btn",
                        disabled: T.value,
                        onClick: n[14] || (n[14] = (f) => Ft("end"))
                      }, [
                        c(
                          "span",
                          {
                            class: R({ "is-placeholder": !de.value[1] })
                          },
                          y(Mt(de.value[1], v.value.dateEnd)),
                          3
                          /* TEXT, CLASS */
                        )
                      ], 8, Ti),
                      sa.value && !T.value ? (o(), u(
                        "button",
                        {
                          key: 0,
                          type: "button",
                          class: R(["fs-longterm-btn", { "is-active": At(de.value[1]) }]),
                          "data-testid": "modern-date-longterm",
                          onClick: ca
                        },
                        y(v.value.dateLongTerm),
                        3
                        /* TEXT, CLASS */
                      )) : h("v-if", !0)
                    ])) : (o(), u("div", {
                      key: 1,
                      class: "fs-trigger-box",
                      onClick: n[15] || (n[15] = (f) => Ft("single"))
                    }, [
                      c(
                        "span",
                        {
                          class: R(["fs-trigger-val", { "is-placeholder": !((K = t.field) != null && K.value) }])
                        },
                        y(Mt((H = t.field) != null && H.value ? String(t.field.value) : "", ua.value)),
                        3
                        /* TEXT, CLASS */
                      ),
                      sa.value && !T.value ? (o(), u(
                        "button",
                        {
                          key: 0,
                          type: "button",
                          class: R(["fs-longterm-btn", { "is-active": At(String(((Ae = t.field) == null ? void 0 : Ae.value) || "")) }]),
                          onClick: ie(ca, ["stop"])
                        },
                        y(v.value.dateLongTerm),
                        3
                        /* TEXT, CLASS */
                      )) : h("v-if", !0),
                      n[27] || (n[27] = c(
                        "span",
                        { class: "fs-chevron" },
                        "›",
                        -1
                        /* CACHED */
                      ))
                    ])),
                    Ge(He, {
                      visible: je.value,
                      "onUpdate:visible": n[16] || (n[16] = (f) => je.value = f),
                      title: t.item.label || ua.value,
                      "show-confirm": !0,
                      onConfirm: dn
                    }, {
                      default: Ie(() => [
                        rt.value || it.value ? (o(), u(
                          "div",
                          Fi,
                          y(v.value.dateRangeBounds(rt.value || v.value.dateUnlimited, it.value || v.value.dateUnlimited)),
                          1
                          /* TEXT */
                        )) : h("v-if", !0),
                        c("div", Ai, [
                          c("div", Mi, [
                            c(
                              "div",
                              Di,
                              y(v.value.dateYearHead),
                              1
                              /* TEXT */
                            ),
                            c("div", $i, [
                              (o(!0), u(
                                F,
                                null,
                                Y(sn.value, (f) => (o(), u("button", {
                                  key: f,
                                  type: "button",
                                  class: R(["fs-date-opt", { "is-active": Te.value === f }]),
                                  onClick: (D) => Te.value = f
                                }, y(v.value.dateYearOption(f)), 11, Li))),
                                128
                                /* KEYED_FRAGMENT */
                              ))
                            ])
                          ]),
                          we.value.granularity !== "year" ? (o(), u("div", Ii, [
                            c(
                              "div",
                              Ei,
                              y(v.value.dateMonthHead),
                              1
                              /* TEXT */
                            ),
                            c("div", Bi, [
                              (o(), u(
                                F,
                                null,
                                Y(un, (f) => c("button", {
                                  key: f,
                                  type: "button",
                                  class: R(["fs-date-opt", { "is-active": De.value === f }]),
                                  onClick: (D) => De.value = f
                                }, y(v.value.dateMonthOption(f)), 11, Ni)),
                                64
                                /* STABLE_FRAGMENT */
                              ))
                            ])
                          ])) : h("v-if", !0),
                          we.value.granularity === "day" ? (o(), u("div", Ri, [
                            c(
                              "div",
                              Pi,
                              y(v.value.dateDayHead),
                              1
                              /* TEXT */
                            ),
                            c("div", Oi, [
                              (o(!0), u(
                                F,
                                null,
                                Y(cn.value, (f) => (o(), u("button", {
                                  key: f,
                                  type: "button",
                                  class: R(["fs-date-opt", { "is-active": lt.value === f }]),
                                  onClick: (D) => lt.value = f
                                }, y(v.value.dateDayOption(f)), 11, Ki))),
                                128
                                /* KEYED_FRAGMENT */
                              ))
                            ])
                          ])) : h("v-if", !0)
                        ])
                      ]),
                      _: 1
                      /* STABLE */
                    }, 8, ["visible", "title"])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "verify-code-control" ? (o(), u(
                  F,
                  { key: 7 },
                  [
                    h(" 3g. VerifyCode "),
                    c("div", {
                      class: "fs-input-box",
                      onClick: Jt
                    }, [
                      c("input", {
                        value: V.value,
                        type: "tel",
                        inputmode: ae.value ? "none" : "numeric",
                        readonly: ae.value,
                        autocomplete: "one-time-code",
                        class: "fs-input",
                        placeholder: t.item.placeholder || v.value.verifyCodePlaceholder,
                        maxlength: st.value.maxlength,
                        disabled: T.value,
                        onFocus: Qt,
                        onInput: bt,
                        onBlur: kt
                      }, null, 40, Vi),
                      c("button", {
                        type: "button",
                        class: "fs-code-btn",
                        disabled: T.value || Fe.value > 0,
                        onClick: ie(fn, ["stop"])
                      }, y(Fe.value > 0 ? `${Fe.value}s` : st.value.buttonText), 9, Ui)
                    ]),
                    ae.value ? (o(), fe(La, {
                      key: 0,
                      visible: le.value,
                      "onUpdate:visible": n[17] || (n[17] = (f) => le.value = f),
                      kind: "number",
                      label: t.item.label || v.value.verifyCodeLabel,
                      "display-value": V.value,
                      maxlength: st.value.maxlength,
                      onKey: Zt,
                      onBackspace: ea,
                      onClear: ta,
                      onDone: aa,
                      onSwitchNative: pt
                    }, null, 8, ["visible", "label", "display-value", "maxlength"])) : h("v-if", !0)
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "image-upload-control" ? (o(), u(
                  F,
                  { key: 8 },
                  [
                    h(" 3h. ImageUpload (支持点击大图预览与大小/格式前端拦截) "),
                    c("div", ji, [
                      (o(!0), u(
                        F,
                        null,
                        Y(_e.value, (f, D) => (o(), u("div", {
                          key: f.url + D,
                          class: "fs-upload-thumb"
                        }, [
                          c("img", {
                            src: f.url,
                            alt: f.name || v.value.uploadImageAlt,
                            onClick: (A) => ut.value = f.url
                          }, null, 8, Yi),
                          T.value ? h("v-if", !0) : (o(), u("button", {
                            key: 0,
                            type: "button",
                            class: "fs-upload-del",
                            onClick: (A) => ma(D)
                          }, " × ", 8, qi))
                        ]))),
                        128
                        /* KEYED_FRAGMENT */
                      )),
                      !T.value && _e.value.length < me.value.maxCount ? (o(), u("label", zi, [
                        c("input", {
                          type: "file",
                          accept: me.value.accept ? me.value.accept.join(",") : "image/*",
                          hidden: "",
                          onChange: fa
                        }, null, 40, Gi),
                        n[28] || (n[28] = c(
                          "span",
                          { class: "fs-upload-add__plus" },
                          "+",
                          -1
                          /* CACHED */
                        )),
                        c(
                          "span",
                          Hi,
                          y(v.value.uploadAddText),
                          1
                          /* TEXT */
                        )
                      ])) : h("v-if", !0)
                    ]),
                    (o(), fe(Ot, { to: "body" }, [
                      ut.value ? (o(), u("div", {
                        key: 0,
                        class: "fs-lightbox",
                        onClick: n[18] || (n[18] = (f) => ut.value = "")
                      }, [
                        c("img", {
                          src: ut.value,
                          alt: v.value.uploadLightboxAlt
                        }, null, 8, Wi)
                      ])) : h("v-if", !0)
                    ]))
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "file-upload-control" ? (o(), u(
                  F,
                  { key: 9 },
                  [
                    h(" 3h2. FileUpload (PDF/Word/Excel 通用附件上传) "),
                    c("div", Xi, [
                      (o(!0), u(
                        F,
                        null,
                        Y(_e.value, (f, D) => (o(), u("div", {
                          key: f.url + D,
                          class: "fs-file-row"
                        }, [
                          c(
                            "span",
                            Qi,
                            "📄 " + y(f.name || f.url),
                            1
                            /* TEXT */
                          ),
                          T.value ? h("v-if", !0) : (o(), u("button", {
                            key: 0,
                            type: "button",
                            class: "fs-list__del",
                            onClick: (A) => ma(D)
                          }, y(v.value.delete), 9, Ji))
                        ]))),
                        128
                        /* KEYED_FRAGMENT */
                      )),
                      !T.value && _e.value.length < me.value.maxCount ? (o(), u("label", Zi, [
                        c("input", {
                          type: "file",
                          accept: me.value.accept ? me.value.accept.join(",") : ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg",
                          hidden: "",
                          onChange: fa
                        }, null, 40, eo),
                        c(
                          "span",
                          null,
                          y(v.value.uploadFileAdd(me.value.maxSizeMB)),
                          1
                          /* TEXT */
                        )
                      ])) : h("v-if", !0)
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "switch-control" ? (o(), u(
                  F,
                  { key: 10 },
                  [
                    h(" 3i. Switch (开关) "),
                    c("div", to, [
                      c("button", {
                        type: "button",
                        role: "switch",
                        "aria-checked": ct.value,
                        class: R(["fs-switch", { "is-on": ct.value }]),
                        disabled: T.value,
                        onClick: gn
                      }, [...n[29] || (n[29] = [
                        c(
                          "span",
                          { class: "fs-switch__thumb" },
                          null,
                          -1
                          /* CACHED */
                        )
                      ])], 10, ao),
                      c(
                        "span",
                        no,
                        y(ct.value ? _.value.activeText || v.value.switchOn : _.value.inactiveText || v.value.switchOff),
                        1
                        /* TEXT */
                      )
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "radio-group-control" ? (o(), u(
                  F,
                  { key: 11 },
                  [
                    h(" 3i2. RadioGroup (平铺单选标签组) "),
                    c("div", lo, [
                      (o(!0), u(
                        F,
                        null,
                        Y($t.value, (f) => (o(), u("button", {
                          key: String(f.code),
                          type: "button",
                          class: R(["fs-chip", { "is-active": hn(f.code) }]),
                          disabled: T.value || f.disabled,
                          onClick: (D) => yn(f)
                        }, y(f.name), 11, ro))),
                        128
                        /* KEYED_FRAGMENT */
                      ))
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "checkbox-group-control" ? (o(), u(
                  F,
                  { key: 12 },
                  [
                    h(" 3i3. CheckboxGroup (平铺多选标签组) "),
                    c("div", io, [
                      (o(!0), u(
                        F,
                        null,
                        Y($t.value, (f) => (o(), u("button", {
                          key: String(f.code),
                          type: "button",
                          class: R(["fs-chip", { "is-active": Lt.value.includes(String(f.code)) }]),
                          disabled: T.value || f.disabled,
                          onClick: (D) => pn(f)
                        }, [
                          Lt.value.includes(String(f.code)) ? (o(), u("span", so, "✓")) : h("v-if", !0),
                          oe(
                            " " + y(f.name),
                            1
                            /* TEXT */
                          )
                        ], 10, oo))),
                        128
                        /* KEYED_FRAGMENT */
                      ))
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "stepper-control" ? (o(), u(
                  F,
                  { key: 13 },
                  [
                    h(" 3i4. Stepper (步进器) "),
                    c("div", uo, [
                      c("button", {
                        type: "button",
                        class: "fs-stepper-btn",
                        disabled: T.value || vt.value <= dt.value,
                        onClick: n[19] || (n[19] = (f) => pa(-ha.value))
                      }, "−", 8, co),
                      c("span", vo, [
                        oe(
                          y(vt.value),
                          1
                          /* TEXT */
                        ),
                        _.value.unit ? (o(), u(
                          "span",
                          fo,
                          y(_.value.unit),
                          1
                          /* TEXT */
                        )) : h("v-if", !0)
                      ]),
                      c("button", {
                        type: "button",
                        class: "fs-stepper-btn",
                        disabled: T.value || vt.value >= ya.value,
                        onClick: n[20] || (n[20] = (f) => pa(ha.value))
                      }, "+", 8, mo)
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "rate-control" ? (o(), u(
                  F,
                  { key: 14 },
                  [
                    h(" 3i5. Rate (星级评分) "),
                    c("div", go, [
                      (o(!0), u(
                        F,
                        null,
                        Y(ba.value, (f) => (o(), u("button", {
                          key: f,
                          type: "button",
                          class: R(["fs-rate-star", { "is-on": f <= It.value }]),
                          disabled: T.value,
                          onClick: (D) => bn(f)
                        }, " ★ ", 10, yo))),
                        128
                        /* KEYED_FRAGMENT */
                      )),
                      It.value > 0 ? (o(), u(
                        "span",
                        ho,
                        y(It.value) + " / " + y(ba.value),
                        1
                        /* TEXT */
                      )) : h("v-if", !0)
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : P.value.controlId === "slider-control" ? (o(), u(
                  F,
                  { key: 15 },
                  [
                    h(" 3i6. Slider "),
                    c("div", po, [
                      c("input", {
                        type: "range",
                        class: "fs-slider",
                        value: Dt.value,
                        min: _.value.min ?? 0,
                        max: _.value.max ?? 100,
                        step: _.value.step ?? 1,
                        disabled: T.value,
                        onInput: vn
                      }, null, 40, bo),
                      c(
                        "span",
                        ko,
                        y(Dt.value),
                        1
                        /* TEXT */
                      )
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : t.item.type === "list" || P.value.controlId === "list-control" ? (o(), u(
                  F,
                  { key: 16 },
                  [
                    h(" 3j. Repeatable List (紧急联系人/共借人/多条记录) "),
                    c("div", _o, [
                      ve.value.length ? h("v-if", !0) : (o(), u(
                        "div",
                        So,
                        y(v.value.listEmpty),
                        1
                        /* TEXT */
                      )),
                      (o(!0), u(
                        F,
                        null,
                        Y(ve.value, (f, D) => (o(), u("div", {
                          key: D,
                          class: "fs-list__card",
                          "data-list-index": D
                        }, [
                          c("div", xo, [
                            c(
                              "span",
                              wo,
                              y(v.value.listItemTitle(D + 1)),
                              1
                              /* TEXT */
                            ),
                            _a.value ? (o(), u("button", {
                              key: 0,
                              type: "button",
                              class: "fs-list__del",
                              onClick: (A) => Cn(D)
                            }, y(v.value.delete), 9, To)) : h("v-if", !0)
                          ]),
                          c("div", Fo, [
                            (o(!0), u(
                              F,
                              null,
                              Y(Et.value, (A) => {
                                var Nt, wa;
                                return o(), u("div", {
                                  key: A.key,
                                  class: "fs-list__subrow"
                                }, [
                                  c("label", Ao, [
                                    A.required ? (o(), u("span", Mo, "*")) : h("v-if", !0),
                                    oe(
                                      y(A.label || A.key),
                                      1
                                      /* TEXT */
                                    )
                                  ]),
                                  A.type === "select" && Array.isArray(A.initOptions) ? (o(), u("select", {
                                    key: 0,
                                    class: "fs-list__subselect",
                                    value: qe(f, A),
                                    disabled: T.value,
                                    onChange: (J) => ze(D, A, J.target.value)
                                  }, [
                                    c(
                                      "option",
                                      $o,
                                      y(A.placeholder || v.value.selectPlaceholder),
                                      1
                                      /* TEXT */
                                    ),
                                    (o(!0), u(
                                      F,
                                      null,
                                      Y(A.initOptions, (J) => (o(), u("option", {
                                        key: String(J.code),
                                        value: String(J.code)
                                      }, y(J.name), 9, Lo))),
                                      128
                                      /* KEYED_FRAGMENT */
                                    ))
                                  ], 40, Do)) : A.type === "radioGroup" && Array.isArray(A.initOptions) ? (o(), u("div", Io, [
                                    (o(!0), u(
                                      F,
                                      null,
                                      Y(A.initOptions, (J) => (o(), u("button", {
                                        key: String(J.code),
                                        type: "button",
                                        class: R(["fs-chip fs-chip--sm", { "is-active": qe(f, A) === String(J.code) }]),
                                        disabled: T.value,
                                        onClick: (Zo) => ze(D, A, String(J.code))
                                      }, y(J.name), 11, Eo))),
                                      128
                                      /* KEYED_FRAGMENT */
                                    ))
                                  ])) : A.type === "switch" ? (o(), u("button", {
                                    key: 2,
                                    type: "button",
                                    class: R(["fs-switch", { "is-on": !!(f != null && f[A.key]) }]),
                                    disabled: T.value,
                                    onClick: (J) => ze(D, A, f != null && f[A.key] ? "" : "1")
                                  }, [...n[30] || (n[30] = [
                                    c(
                                      "span",
                                      { class: "fs-switch__thumb" },
                                      null,
                                      -1
                                      /* CACHED */
                                    )
                                  ])], 10, Bo)) : A.type === "date" ? (o(), u("input", {
                                    key: 3,
                                    class: "fs-list__subinput",
                                    type: "date",
                                    value: qe(f, A),
                                    disabled: T.value,
                                    onInput: (J) => ze(D, A, J.target.value)
                                  }, null, 40, No)) : (o(), u("input", {
                                    key: 4,
                                    class: "fs-list__subinput",
                                    value: qe(f, A),
                                    type: A.type === "phone" ? "tel" : "text",
                                    inputmode: A.type === "phone" ? "numeric" : A.type === "number" ? "decimal" : "text",
                                    maxlength: (Nt = A.props) == null ? void 0 : Nt.maxlength,
                                    placeholder: A.placeholder || v.value.inputPlaceholder,
                                    disabled: T.value,
                                    onInput: (J) => ze(D, A, J.target.value)
                                  }, null, 40, Ro)),
                                  (wa = Sa.value.rowErrors[D]) != null && wa[A.key] ? (o(), u(
                                    "p",
                                    Po,
                                    y(Sa.value.rowErrors[D][A.key]),
                                    1
                                    /* TEXT */
                                  )) : h("v-if", !0)
                                ]);
                              }),
                              128
                              /* KEYED_FRAGMENT */
                            ))
                          ])
                        ], 8, Co))),
                        128
                        /* KEYED_FRAGMENT */
                      )),
                      ka.value ? (o(), u(
                        "button",
                        {
                          key: 1,
                          type: "button",
                          class: "fs-list__add",
                          "data-testid": "modern-list-add-btn",
                          onClick: Sn
                        },
                        y(Ye.value.addButtonText || v.value.listAddDefault),
                        1
                        /* TEXT */
                      )) : h("v-if", !0)
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                )) : (o(), u(
                  F,
                  { key: 17 },
                  [
                    h(" 3k. Fallback "),
                    c("div", Oo, [
                      c(
                        "span",
                        Ko,
                        y(((Ca = t.field) == null ? void 0 : Ca.showValue) || ((xa = t.field) == null ? void 0 : xa.value) || v.value.fallbackControl(t.item.type)),
                        1
                        /* TEXT */
                      )
                    ])
                  ],
                  64
                  /* STABLE_FRAGMENT */
                ))
              ])
            ])
          ],
          2112
          /* STABLE_FRAGMENT, DEV_ROOT_FRAGMENT */
        )),
        h(" 统一三层反馈槽：报错 / 软提示 / 帮助说明互不覆盖（只读审阅态隐藏） "),
        !L.value && (Qe.value || yt.value) ? (o(), u(
          "div",
          {
            key: 4,
            class: R(["fs-feedback", { "is-inline": !Yt.value && !Z.value && P.value.controlId !== "agreement-control" }])
          },
          [
            Qe.value ? (o(), u(
              "p",
              {
                key: 0,
                class: R(["fs-msg", `is-${re.value}`])
              },
              [
                n[31] || (n[31] = c(
                  "span",
                  { class: "fs-msg__dot" },
                  null,
                  -1
                  /* CACHED */
                )),
                oe(
                  y(Qe.value),
                  1
                  /* TEXT */
                )
              ],
              2
              /* CLASS */
            )) : h("v-if", !0),
            yt.value ? (o(), u(
              "p",
              Vo,
              y(yt.value),
              1
              /* TEXT */
            )) : h("v-if", !0)
          ],
          2
          /* CLASS */
        )) : h("v-if", !0)
      ], 14, dr);
    };
  }
}), jo = /* @__PURE__ */ Xe(Uo, [["__scopeId", "data-v-f2f5db3f"]]), Va = /* @__PURE__ */ Be({
  __name: "ModernFormItemBridge",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const e = t, l = g(() => {
      const r = e.item;
      return (r == null ? void 0 : r.raw) || r;
    });
    return (r, i) => (o(), fe(jo, {
      item: l.value,
      field: t.field,
      formCore: t.formCore
    }, null, 8, ["item", "field", "formCore"]));
  }
}), Yo = ["data-modern-skin", "data-group-key"], qo = {
  key: 0,
  class: "fs-trust-bar"
}, zo = { class: "fs-group__title-wrap" }, Go = { class: "fs-group__title" }, Ho = {
  key: 0,
  class: "fs-group__err-badge"
}, Wo = { class: "fs-group__head-right" }, Xo = { class: "fs-group__card" }, Qo = /* @__PURE__ */ Be({
  __name: "ModernFormGroup",
  props: {
    group: {},
    fields: {},
    formCore: {}
  },
  setup(t) {
    const e = t, l = W(
      "FormItemComponent",
      void 0
    ), r = W(Ka, "fin-minimal"), i = W($l, null), d = W(Ll, !1), m = W(We, "zh-CN"), b = g(() => ee(Ne(X(m)))), w = g(() => {
      const x = X(r);
      return x && ge[x] ? x : "fin-minimal";
    }), p = g(() => {
      const x = X(i);
      return x && typeof x == "object" ? x : null;
    }), k = g(() => $n(w.value, p.value)), S = g(() => Ln(w.value, p.value)), v = g(() => !!X(d)), $ = N(!1), z = g(
      () => l ? X(l) : Va
    ), U = g(
      () => e.group.items.filter((x) => {
        const E = e.fields[x.key];
        return !E || E.visible !== !1;
      })
    ), M = g(() => {
      var E;
      let x = 0;
      for (const j of U.value)
        Ba((E = e.fields[j.key]) == null ? void 0 : E.value) && (x += 1);
      return x;
    }), I = g(() => {
      var E;
      let x = 0;
      for (const j of U.value)
        (E = e.fields[j.key]) != null && E.errMsg && (x += 1);
      return x;
    });
    Ee(I, (x) => {
      x > 0 && $.value && ($.value = !1);
    }), Ee(v, (x) => {
      x || ($.value = !1);
    });
    function L() {
      v.value && ($.value = !$.value);
    }
    return (x, E) => U.value.length > 0 ? (o(), u("section", {
      key: 0,
      class: R(["fs-group", { "is-collapsed": $.value }]),
      "data-modern-skin": w.value,
      "data-group-key": t.group.key,
      style: Ia(k.value)
    }, [
      S.value ? (o(), u("div", qo, [
        E[0] || (E[0] = c(
          "svg",
          {
            class: "fs-trust-bar__icon",
            viewBox: "0 0 16 16",
            fill: "none"
          },
          [
            c("path", {
              d: "M8 1.5L2.5 3.8v4.1c0 3.3 2.3 6 5.5 6.8 3.2-.8 5.5-3.5 5.5-6.8V3.8L8 1.5z",
              stroke: "currentColor",
              "stroke-width": "1.4",
              "stroke-linejoin": "round"
            }),
            c("path", {
              d: "M5.6 8.1L7.3 9.7L10.6 6.4",
              stroke: "currentColor",
              "stroke-width": "1.4",
              "stroke-linecap": "round",
              "stroke-linejoin": "round"
            })
          ],
          -1
          /* CACHED */
        )),
        c(
          "span",
          null,
          y(b.value.trustBarText),
          1
          /* TEXT */
        )
      ])) : h("v-if", !0),
      t.group.title || v.value ? (o(), u(
        "header",
        {
          key: 1,
          class: R(["fs-group__head", { "is-collapsible": v.value }]),
          onClick: L
        },
        [
          c("div", zo, [
            c(
              "span",
              Go,
              y(t.group.title || b.value.defaultGroupTitle),
              1
              /* TEXT */
            ),
            I.value > 0 ? (o(), u(
              "span",
              Ho,
              y(b.value.groupErrorBadge(I.value)),
              1
              /* TEXT */
            )) : h("v-if", !0)
          ]),
          c("div", Wo, [
            c(
              "span",
              {
                class: R(["fs-group__progress", { "is-done": M.value === U.value.length }])
              },
              y(M.value) + "/" + y(U.value.length),
              3
              /* TEXT, CLASS */
            ),
            v.value ? (o(), u(
              "span",
              {
                key: 0,
                class: R(["fs-group__chevron", { "is-folded": $.value }]),
                "aria-hidden": "true"
              },
              " ▾ ",
              2
              /* CLASS */
            )) : h("v-if", !0)
          ])
        ],
        2
        /* CLASS */
      )) : h("v-if", !0),
      Mn(c(
        "div",
        Xo,
        [
          (o(!0), u(
            F,
            null,
            Y(U.value, (j, ne) => (o(), fe(Ea(z.value), {
              key: j.key,
              item: j,
              field: t.fields[j.key],
              formCore: t.formCore,
              "data-last-item": ne === U.value.length - 1 ? "1" : void 0
            }, null, 8, ["item", "field", "formCore", "data-last-item"]))),
            128
            /* KEYED_FRAGMENT */
          ))
        ],
        512
        /* NEED_PATCH */
      ), [
        [Dn, !$.value]
      ])
    ], 14, Yo)) : h("v-if", !0);
  }
}), Jo = /* @__PURE__ */ Xe(Qo, [["__scopeId", "data-v-f77b79db"]]);
function hs() {
  return {
    FormGroupComponent: Jo,
    FormItemComponent: Va
  };
}
export {
  ts as BRAND_THEME_PRESETS,
  Kt as FORM_LAYOUT_DEFAULTS,
  Qn as FORM_UI_HOST_HANDLERS_KEY,
  Jn as FORM_UI_LAYOUT_KEY,
  dl as KNOWN_TASK_KEYS,
  Ll as MODERN_COLLAPSIBLE_KEY,
  Nl as MODERN_CUSTOM_CONTROLS_KEY,
  Il as MODERN_KEYBOARD_POLICY_KEY,
  We as MODERN_LOCALE_KEY,
  El as MODERN_READONLY_KEY,
  Ka as MODERN_SHELL_SKIN_KEY,
  ge as MODERN_SKINS,
  as as MODERN_SKIN_LIST,
  Bl as MODERN_TELEMETRY_KEY,
  $l as MODERN_THEME_OVERRIDE_KEY,
  He as ModernBottomSheet,
  Jo as ModernFormGroup,
  jo as ModernFormItem,
  Va as ModernFormItemBridge,
  La as ModernNumberKeyboard,
  cr as ModernSignaturePad,
  Vt as SEARCH_DEFAULTS,
  pl as SUPPORTED_CONTROL_TYPES,
  mt as TASK_TYPE_LABELS,
  bl as UNSUPPORTED_CONTROL_TYPES,
  Oa as UPLOAD_DEFAULTS,
  Ut as VERIFY_DEFAULTS,
  vs as buildSearchFetchInjects,
  ns as computeFormProgress,
  ls as createAsyncValidationGuard,
  is as createFormTelemetryCollector,
  rs as evaluateDerivedSummaries,
  rl as extractSearchList,
  In as formatFintechNumberPreview,
  Aa as formatInputDisplayValue,
  fl as formatTaskStatusText,
  Na as getKeyboardMeta,
  ee as getModernMessages,
  hs as getModernShellComponents,
  ll as isAgreementChecked,
  Cl as isExplicitlyUnsupported,
  Ba as isFieldFilledValue,
  Kn as isSensitiveField,
  Sl as isSupportedControlType,
  Pa as isTaskValueCompleted,
  us as labelPositionToAlign,
  sl as mapFreeTextToSearchValue,
  ol as mapSearchPickToValue,
  Vn as maskSensitiveValue,
  Ne as normalizeModernLocale,
  il as normalizeSearchResults,
  nl as resolveAgreementConfig,
  ul as resolveAllowFreeText,
  Nn as resolveCustomControl,
  tl as resolveDateGranularity,
  el as resolveLabelWidth,
  Rn as resolveModernKeyboardKind,
  $n as resolveModernThemeVars,
  cs as resolveSearchDebounceMs,
  ds as resolveSearchMinChars,
  Ln as resolveShowTrustBar,
  ys as resolveSourceTypes,
  vl as resolveTaskMeta,
  Zn as resolveTdLabelAlign,
  ml as resolveUploadMaxCount,
  fs as resolveUploadQuality,
  gl as resolveVerifyCountTime,
  yl as resolveVerifyMaxlength,
  hl as resolveVerifyText,
  Wn as runFieldAlgorithmCheck,
  Fa as sanitizeByKeyboardKind,
  Pn as shouldUseCustomKeyboard,
  On as stripDisplayFormatting,
  ss as toInputContentAlign,
  os as toInputLayout,
  gs as uploadFilesToUrls,
  ms as urlsToUploadFiles,
  qn as validateBankCardLuhn,
  Yn as validateCnIdcardChecksum,
  Ra as validateCnMobile,
  Gn as validateDateRangeValue,
  Xn as validateListSubItems,
  zn as validateNumericRange,
  Hn as validateUploadFile
};
