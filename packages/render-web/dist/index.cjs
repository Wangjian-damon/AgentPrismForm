"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/index.ts
var src_exports = {};
__export(src_exports, {
  CONTROL_MAP: () => CONTROL_MAP,
  FormGroup: () => FormGroup,
  FormItem: () => FormItem,
  FormRender: () => FormRender,
  FormThemeCssVarsContext: () => FormThemeCssVarsContext,
  FormWebHostHandlersContext: () => FormWebHostHandlersContext,
  FormWebLocaleContext: () => FormWebLocaleContext,
  PrismForm: () => PrismForm_default,
  WEB_MODERN_SKIN_LIST: () => WEB_MODERN_SKIN_LIST,
  bankRedTheme: () => import_render2.bankRedTheme,
  buildWebSearchInjects: () => buildWebSearchInjects,
  computeWebFormProgress: () => computeWebFormProgress,
  createFetchHostHandlers: () => import_render4.createFetchHostHandlers,
  createPreviewAddressFetcher: () => createPreviewAddressFetcher,
  createPreviewHostHandlers: () => createPreviewHostHandlers,
  defaultFormTheme: () => import_render2.defaultFormTheme,
  filterVisibleItems: () => filterVisibleItems,
  formatWebInputDisplay: () => formatWebInputDisplay,
  formatWebReviewValue: () => formatWebReviewValue,
  formatWebTaskStatusText: () => formatWebTaskStatusText,
  getOptions: () => getOptions,
  getPlaceholder: () => getPlaceholder,
  getRightIcon: () => getRightIcon,
  getSubItems: () => getSubItems,
  getWebMessages: () => getWebMessages,
  govDarkTheme: () => import_render2.govDarkTheme,
  isWebAgreementChecked: () => isWebAgreementChecked,
  isWebFieldFilled: () => isWebFieldFilled,
  isWebSensitiveField: () => isWebSensitiveField,
  isWebTaskCompleted: () => isWebTaskCompleted,
  maskWebSensitiveValue: () => maskWebSensitiveValue,
  normalizeWebLocale: () => normalizeWebLocale,
  normalizeWebSearchOption: () => normalizeWebSearchOption,
  resolveWebAgreementConfig: () => resolveWebAgreementConfig,
  resolveWebControlName: () => resolveWebControlName,
  resolveWebCustomControl: () => resolveWebCustomControl,
  resolveWebDateGranularity: () => resolveWebDateGranularity,
  resolveWebKeyboardKind: () => resolveWebKeyboardKind,
  resolveWebModernCssVars: () => resolveWebModernCssVars,
  resolveWebShowTrustBar: () => resolveWebShowTrustBar,
  resolveWebTaskMeta: () => resolveWebTaskMeta,
  runWebAlgorithmCheck: () => runWebAlgorithmCheck,
  sanitizeWebInput: () => sanitizeWebInput,
  shouldHideLabel: () => shouldHideLabel,
  stripWebDisplayFormatting: () => stripWebDisplayFormatting,
  tdesignMobileTheme: () => import_render2.tdesignMobileTheme,
  themeToCssVars: () => import_render2.themeToCssVars,
  useFormRender: () => useFormRender,
  useFormThemeCssVars: () => useFormThemeCssVars,
  useFormWebHostHandlers: () => useFormWebHostHandlers,
  useWebLocale: () => useWebLocale,
  useWebMessages: () => useWebMessages,
  validateWebBankCardLuhn: () => validateWebBankCardLuhn,
  validateWebCnIdcardChecksum: () => validateWebCnIdcardChecksum,
  validateWebCnMobile: () => validateWebCnMobile,
  validateWebDateRangeValue: () => validateWebDateRangeValue,
  validateWebNumericRange: () => validateWebNumericRange,
  validateWebUploadFile: () => validateWebUploadFile
});
module.exports = __toCommonJS(src_exports);

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/PrismForm.tsx
var import_react21 = require("react");
var import_core = require("@agentprismform/core");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/FormRender.tsx
var import_react20 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/FormGroup.tsx
var import_react19 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/FormItem.tsx
var import_react18 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/InputControl.tsx
var import_react2 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/i18nMessages.ts
function normalizeWebLocale(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "en" || s.startsWith("en-") || s.startsWith("en_")) return "en-US";
  return "zh-CN";
}
var ZH_MESSAGES = {
  progressLabel: (p, rf, rt) => `\u586B\u5199\u8FDB\u5EA6 ${p}%\uFF08\u5FC5\u586B ${rf}/${rt}\uFF09`,
  jumpToNextRequired: "\u5B9A\u4F4D\u672A\u586B \u203A",
  stepFallback: (n) => `\u7B2C${n}\u6B65`,
  prevStep: "\u4E0A\u4E00\u6B65",
  nextStep: "\u4E0B\u4E00\u6B65",
  submitDefault: "\u63D0\u4EA4\u8868\u5355",
  submitting: "\u63D0\u4EA4\u4E2D\u2026",
  trustBarText: "\u4FE1\u606F\u91C7\u7528\u94F6\u884C\u7EA7\u52A0\u5BC6\u4F20\u8F93\uFF0C\u4EC5\u7528\u4E8E\u672C\u6B21\u4E1A\u52A1\u5BA1\u6838",
  defaultGroupTitle: "\u8868\u5355\u5206\u7EC4",
  groupErrorBadge: (c) => `${c} \u9879\u5F85\u5B8C\u5584`,
  emptyGroupText: "\u8BE5\u5206\u7EC4\u6682\u65E0\u5B57\u6BB5",
  reviewEmpty: "\u672A\u586B\u5199",
  reviewReveal: "\u67E5\u770B\u539F\u6587",
  reviewHide: "\u9690\u85CF\u8131\u654F",
  agreementChecked: "\u5DF2\u9605\u8BFB\u5E76\u540C\u610F",
  agreementUnchecked: "\u672A\u52FE\u9009",
  switchOn: "\u5DF2\u5F00\u542F",
  switchOff: "\u5DF2\u5173\u95ED",
  rateScore: (v, max) => `${v} / ${max} \u5206`,
  listCount: (n) => `\u5171 ${n} \u6761\u8BB0\u5F55`,
  imageUploadedCount: (n) => `\u5DF2\u4E0A\u4F20 ${n} \u5F20`,
  fileUploadedCount: (n) => `\u5DF2\u4E0A\u4F20 ${n} \u4E2A\u9644\u4EF6`,
  selectPlaceholder: "\u8BF7\u9009\u62E9",
  inputPlaceholder: (label) => `\u8BF7\u8F93\u5165${label || ""}`,
  selectPlaceholderWithLabel: (label) => `\u8BF7\u9009\u62E9${label || ""}`,
  searchPlaceholder: (label) => `\u8BF7\u8F93\u5165\u5173\u952E\u8BCD\u641C\u7D22${label || ""}`,
  searching: "\u641C\u7D22\u4E2D\u2026",
  confirm: "\u786E\u5B9A",
  cancel: "\u53D6\u6D88",
  clear: "\u6E05\u9664",
  delete: "\u5220\u9664",
  remove: "\u79FB\u9664",
  retry: "\u91CD\u8BD5",
  loading: "\u52A0\u8F7D\u4E2D...",
  noOptions: "\u6682\u65E0\u9009\u9879",
  noData: "\u6682\u65E0\u6570\u636E",
  selectAddressPlaceholder: "\u8BF7\u9009\u62E9\u7701\u5E02\u533A",
  selectAddressTitle: "\u9009\u62E9\u5730\u5740",
  mapPicker: "\u5730\u56FE\u9009\u70B9",
  addressLoadFailed: "\u5730\u5740\u52A0\u8F7D\u5931\u8D25\u3002",
  dateStart: "\u5F00\u59CB\u65E5\u671F",
  dateEnd: "\u7ED3\u675F\u65E5\u671F",
  dateTo: "\u81F3",
  dateLongTerm: "\u957F\u671F",
  dateUnselected: "\u672A\u9009",
  dateSelectTitle: (label) => `\u9009\u62E9${label || "\u65E5\u671F"}`,
  dateLabelFallback: "\u65E5\u671F",
  datePlaceholderYear: "\u8BF7\u9009\u62E9\u5E74\u4EFD",
  datePlaceholderMonth: "\u8BF7\u9009\u62E9\u5E74\u6708",
  datePlaceholderDay: "\u8BF7\u9009\u62E9\u65E5\u671F",
  dateYearAria: "\u5E74\u4EFD",
  dateMonthAria: "\u6708\u4EFD",
  dateDayAria: "\u65E5\u671F",
  dateYearOption: (y) => `${y}\u5E74`,
  dateMonthOption: (m) => `${m}\u6708`,
  dateDayOption: (d) => `${d}\u65E5`,
  verifyCodeButton: "\u83B7\u53D6\u9A8C\u8BC1\u7801",
  verifyCodeSending: "\u53D1\u9001\u4E2D",
  verifyCodePlaceholder: "\u8BF7\u8F93\u5165\u9A8C\u8BC1\u7801",
  verifyMobileRequired: "\u8BF7\u5148\u586B\u5199\u624B\u673A\u53F7\u518D\u83B7\u53D6\u9A8C\u8BC1\u7801",
  verifyMobileInvalid: "\u8BF7\u5148\u8F93\u5165\u6709\u6548\u624B\u673A\u53F7",
  verifySendFailed: "\u53D1\u9001\u5931\u8D25",
  uploadText: "\u4E0A\u4F20",
  uploadMissingUrl: "\u4E0A\u4F20\u672A\u8FD4\u56DE url",
  uploadFailed: "\u4E0A\u4F20\u5931\u8D25",
  uploadImageInvalid: "\u56FE\u7247\u4E0D\u7B26\u5408\u4E0A\u4F20\u8981\u6C42",
  uploadFileInvalid: "\u6587\u4EF6\u4E0D\u7B26\u5408\u8981\u6C42",
  uploadFileFailed: "\u9644\u4EF6\u4E0A\u4F20\u5931\u8D25",
  uploadDeleteAria: "\u5220\u9664\u56FE\u7247",
  uploadPreviewAria: "\u56FE\u7247\u5927\u56FE\u9884\u89C8",
  uploadPreviewAlt: "\u5927\u56FE\u9884\u89C8",
  uploadFileFallbackName: "\u9644\u4EF6",
  minSelectError: (min) => `\u81F3\u5C11\u9009\u62E9 ${min} \u9879`,
  maxSelectError: (max) => `\u6700\u591A\u9009\u62E9 ${max} \u9879`,
  decreaseAria: "\u51CF\u5C11",
  increaseAria: "\u589E\u52A0",
  starAria: (s) => `${s}\u661F`,
  sliderFallbackAria: "\u6ED1\u5757",
  listAddDefault: "+ \u6DFB\u52A0",
  listNoSubItems: "\u5B50\u8868\u5355\u672A\u5B9A\u4E49\u5B57\u6BB5",
  agreementDefaultTitle: "\u76F8\u5173\u670D\u52A1\u534F\u8BAE",
  agreementViewTitle: "\u67E5\u770B\u534F\u8BAE",
  agreementDefaultContent: "\u8BF7\u9605\u8BFB\u5E76\u540C\u610F\u76F8\u5173\u670D\u52A1\u534F\u8BAE\u3002",
  agreementDefaultText: "\u540C\u610F\u534F\u8BAE",
  extensionSignatureHint: "\u5BBF\u4E3B\u6269\u5C55\u58F3 \xB7 \u624B\u5199\u7B7E\u540D",
  extensionTaskHint: "\u5BBF\u4E3B\u6269\u5C55\u58F3 \xB7 \u5916\u8DF3\u4EFB\u52A1\uFF08form-render-task\uFF09",
  extensionCustomHint: "\u5BBF\u4E3B\u63D2\u69FD \xB7 \u7531\u4E1A\u52A1\u6CE8\u518C\u8868\u6E32\u67D3",
  extensionDefaultHint: "\u5BBF\u4E3B\u6269\u5C55\u58F3 \xB7 \u6682\u4E0D\u652F\u6301\u76F4\u63A5\u7F16\u8F91",
  extensionLaunchedNote: (label, taskType) => `\u5DF2\u89E6\u53D1\u5916\u8DF3\u4EFB\u52A1\uFF1A${label}\uFF08${taskType}\uFF09`,
  valRequired: "\u5B57\u6BB5\u4E0D\u80FD\u4E3A\u7A7A",
  valIdcardFormat: "\u8BF7\u8F93\u516518\u4F4D\u6709\u6548\u8EAB\u4EFD\u8BC1\u53F7",
  valIdcardBirthInvalid: "\u8EAB\u4EFD\u8BC1\u51FA\u751F\u65E5\u671F\u683C\u5F0F\u5F02\u5E38",
  valIdcardBirthNonexistent: "\u8EAB\u4EFD\u8BC1\u51FA\u751F\u65E5\u671F\u4E0D\u5B58\u5728\uFF0C\u8BF7\u6838\u5BF9",
  valIdcardChecksum: "\u8EAB\u4EFD\u8BC1\u53F7\u6821\u9A8C\u4F4D\u9519\u8BEF\uFF0C\u8BF7\u6838\u5BF9\u6700\u540E\u4E00\u4F4D",
  valBankCardLength: "\u8BF7\u8F93\u516512\uFF5E19\u4F4D\u6709\u6548\u94F6\u884C\u5361\u53F7",
  valBankCardLuhn: "\u94F6\u884C\u5361\u53F7\u6821\u9A8C\u4E0D\u901A\u8FC7\uFF08Luhn\uFF09\uFF0C\u8BF7\u6838\u5BF9\u5361\u53F7",
  valMobileInvalid: "\u8BF7\u8F93\u516511\u4F4D\u6709\u6548\u624B\u673A\u53F7",
  valNumberInvalid: "\u8BF7\u8F93\u5165\u6709\u6548\u6570\u5B57",
  valNumberNegative: "\u6570\u503C\u4E0D\u80FD\u5C0F\u4E8E 0",
  valNumberMin: (min) => `\u6570\u503C\u4E0D\u80FD\u5C0F\u4E8E ${min}`,
  valNumberMax: (max) => `\u6570\u503C\u4E0D\u80FD\u5927\u4E8E ${max}`,
  valDateBeforeMin: (min) => `\u65E5\u671F\u4E0D\u80FD\u65E9\u4E8E ${min}`,
  valDateNoLongTerm: "\u8BE5\u65E5\u671F\u5B57\u6BB5\u4E0D\u652F\u6301\u201C\u957F\u671F\u201D\u9009\u9879",
  valDateAfterMax: (max) => `\u65E5\u671F\u4E0D\u80FD\u665A\u4E8E ${max}`,
  valDateEndBeforeStart: "\u7ED3\u675F\u65E5\u671F\u4E0D\u80FD\u65E9\u4E8E\u5F00\u59CB\u65E5\u671F",
  valFileSizeExceeded: (maxMB) => `\u5355\u4E2A\u6587\u4EF6\u5927\u5C0F\u4E0D\u80FD\u8D85\u8FC7 ${maxMB}MB`,
  valFileTypeNotAllowed: (allowed) => `\u4EC5\u652F\u6301 ${allowed} \u683C\u5F0F\u6587\u4EF6`
};
var EN_MESSAGES = {
  progressLabel: (p, rf, rt) => `Progress ${p}% (Required ${rf}/${rt})`,
  jumpToNextRequired: "Next required \u203A",
  stepFallback: (n) => `Step ${n}`,
  prevStep: "Previous",
  nextStep: "Next",
  submitDefault: "Submit Form",
  submitting: "Submitting\u2026",
  trustBarText: "Encrypted transmission \xB7 Used solely for this submission",
  defaultGroupTitle: "Section",
  groupErrorBadge: (c) => c === 1 ? "1 issue" : `${c} issues`,
  emptyGroupText: "No fields in this section",
  reviewEmpty: "Not provided",
  reviewReveal: "Show",
  reviewHide: "Mask",
  agreementChecked: "Agreed",
  agreementUnchecked: "Not checked",
  switchOn: "Enabled",
  switchOff: "Disabled",
  rateScore: (v, max) => `${v} / ${max}`,
  listCount: (n) => `${n} item${n === 1 ? "" : "s"}`,
  imageUploadedCount: (n) => `${n} image${n === 1 ? "" : "s"} uploaded`,
  fileUploadedCount: (n) => `${n} file${n === 1 ? "" : "s"} uploaded`,
  selectPlaceholder: "Select",
  inputPlaceholder: (label) => label && !/[\u4e00-\u9fff]/.test(label) ? `Enter ${label}` : "Enter value",
  selectPlaceholderWithLabel: (label) => label && !/[\u4e00-\u9fff]/.test(label) ? `Select ${label}` : "Select",
  searchPlaceholder: (label) => label && !/[\u4e00-\u9fff]/.test(label) ? `Search ${label}` : "Search\u2026",
  searching: "Searching\u2026",
  confirm: "Confirm",
  cancel: "Cancel",
  clear: "Clear",
  delete: "Delete",
  remove: "Remove",
  retry: "Retry",
  loading: "Loading\u2026",
  noOptions: "No options available",
  noData: "No data",
  selectAddressPlaceholder: "Select region",
  selectAddressTitle: "Select Region",
  mapPicker: "Pick on map",
  addressLoadFailed: "Failed to load regions.",
  dateStart: "Start date",
  dateEnd: "End date",
  dateTo: "to",
  dateLongTerm: "Long-term",
  dateUnselected: "Unset",
  dateSelectTitle: (label) => label ? `Select ${label}` : "Select Date",
  dateLabelFallback: "Date",
  datePlaceholderYear: "Select year",
  datePlaceholderMonth: "Select month",
  datePlaceholderDay: "Select date",
  dateYearAria: "Year",
  dateMonthAria: "Month",
  dateDayAria: "Day",
  dateYearOption: (y) => String(y),
  dateMonthOption: (m) => String(m).padStart(2, "0"),
  dateDayOption: (d) => String(d).padStart(2, "0"),
  verifyCodeButton: "Send Code",
  verifyCodeSending: "Sending\u2026",
  verifyCodePlaceholder: "Enter verification code",
  verifyMobileRequired: "Please enter a mobile number first",
  verifyMobileInvalid: "Please enter a valid mobile number first",
  verifySendFailed: "Failed to send code",
  uploadText: "Upload",
  uploadMissingUrl: "Upload response missing url",
  uploadFailed: "Upload failed",
  uploadImageInvalid: "Image does not meet upload requirements",
  uploadFileInvalid: "File does not meet upload requirements",
  uploadFileFailed: "Attachment upload failed",
  uploadDeleteAria: "Delete image",
  uploadPreviewAria: "Image preview",
  uploadPreviewAlt: "Preview",
  uploadFileFallbackName: "Attachment",
  minSelectError: (min) => `Select at least ${min} option${min === 1 ? "" : "s"}`,
  maxSelectError: (max) => `Select at most ${max} option${max === 1 ? "" : "s"}`,
  decreaseAria: "Decrease",
  increaseAria: "Increase",
  starAria: (s) => `${s} star${s === 1 ? "" : "s"}`,
  sliderFallbackAria: "Slider",
  listAddDefault: "+ Add",
  listNoSubItems: "No sub-fields configured",
  agreementDefaultTitle: "Terms & Agreement",
  agreementViewTitle: "View Agreement",
  agreementDefaultContent: "Please read and accept the service agreement.",
  agreementDefaultText: "Accept agreement",
  extensionSignatureHint: "Host extension \xB7 Signature",
  extensionTaskHint: "Host extension \xB7 External task (form-render-task)",
  extensionCustomHint: "Host slot \xB7 Rendered via customControls",
  extensionDefaultHint: "Host extension \xB7 Direct editing unavailable",
  extensionLaunchedNote: (label, taskType) => `Launched task: ${label} (${taskType})`,
  valRequired: "This field is required",
  valIdcardFormat: "Please enter a valid 18-digit ID number",
  valIdcardBirthInvalid: "Invalid birth date in ID number",
  valIdcardBirthNonexistent: "Birth date in ID number does not exist",
  valIdcardChecksum: "ID number checksum mismatch (Mod-11)",
  valBankCardLength: "Please enter a 12\u201319 digit bank card number",
  valBankCardLuhn: "Bank card number failed Luhn checksum",
  valMobileInvalid: "Please enter a valid 11-digit mobile number",
  valNumberInvalid: "Please enter a valid number",
  valNumberNegative: "Value cannot be negative",
  valNumberMin: (min) => `Value cannot be less than ${min}`,
  valNumberMax: (max) => `Value cannot exceed ${max}`,
  valDateBeforeMin: (min) => `Date cannot be earlier than ${min}`,
  valDateNoLongTerm: "Long-term is not allowed for this field",
  valDateAfterMax: (max) => `Date cannot be later than ${max}`,
  valDateEndBeforeStart: "End date cannot be earlier than start date",
  valFileSizeExceeded: (maxMB) => `File size cannot exceed ${maxMB}MB`,
  valFileTypeNotAllowed: (allowed) => `Only ${allowed} files are supported`
};
function getWebMessages(locale) {
  return normalizeWebLocale(locale) === "en-US" ? EN_MESSAGES : ZH_MESSAGES;
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/inputExperience.ts
function resolveWebKeyboardKind(item) {
  if (!item) return "text";
  const t = String(item.type || "").toLowerCase();
  const kb = String(item.props?.keyboardType || "").toLowerCase();
  const key = String(item.key || "").toLowerCase();
  if (t === "idcard" || kb === "idcard") return "idcard";
  if (kb === "digit" || t === "number") return "digit";
  if (t === "phone" || t === "bankcard" || t === "verifycode" || kb === "number") return "number";
  if (/id_?card|cert_?no/.test(key) && t === "input") return "idcard";
  return "text";
}
function sanitizeWebInput(raw, kind, opts) {
  const s = String(raw ?? "");
  const maxLen = typeof opts?.maxlength === "number" && opts.maxlength > 0 ? opts.maxlength : void 0;
  if (kind === "idcard") {
    const cleaned = s.replace(/[^0-9xX]/g, "").toUpperCase();
    let out = "";
    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (ch === "X") {
        if (out.length === 17) out += "X";
      } else {
        out += ch;
      }
      if (out.length >= (maxLen ?? 18)) break;
    }
    return out;
  }
  if (kind === "number") {
    const digits = s.replace(/\D/g, "");
    return maxLen ? digits.slice(0, maxLen) : digits;
  }
  if (kind === "digit") {
    const decLimit = typeof opts?.decimalPlaces === "number" ? opts.decimalPlaces : 2;
    let cleaned = s.replace(/[^0-9.]/g, "");
    if (cleaned.startsWith(".")) cleaned = `0${cleaned}`;
    const firstDot = cleaned.indexOf(".");
    if (firstDot >= 0) {
      const intPart = cleaned.slice(0, firstDot);
      const fracPart = cleaned.slice(firstDot + 1).replace(/\./g, "").slice(0, Math.max(0, decLimit));
      cleaned = `${intPart}.${fracPart}`;
    }
    return maxLen ? cleaned.slice(0, maxLen) : cleaned;
  }
  return maxLen ? s.slice(0, maxLen) : s;
}
function formatWebInputDisplay(raw, item) {
  const s = String(raw ?? "").trim();
  if (!s || !item) return s;
  const t = String(item.type || "").toLowerCase();
  const key = String(item.key || "").toLowerCase();
  if (t === "phone" || /phone|mobile/.test(key) && /^1\d{3,10}$/.test(s)) {
    const digits = s.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 7) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
  }
  if (t === "bankcard" || /bank_?card/.test(key)) {
    const digits = s.replace(/\D/g, "");
    return digits.replace(/(.{4})(?=.)/g, "$1 ");
  }
  if (t === "idcard" || /id_?card|cert_?no/.test(key)) {
    const clean = s.replace(/\s+/g, "").toUpperCase();
    if (clean.length <= 6) return clean;
    if (clean.length <= 14) return `${clean.slice(0, 6)} ${clean.slice(6)}`;
    return `${clean.slice(0, 6)} ${clean.slice(6, 14)} ${clean.slice(14)}`;
  }
  return s;
}
function stripWebDisplayFormatting(formatted, kind) {
  if (kind === "text") return formatted;
  return String(formatted ?? "").replace(/\s+/g, "");
}
function isWebSensitiveField(item) {
  if (!item) return false;
  const t = String(item.type || "").toLowerCase();
  const key = String(item.key || "").toLowerCase();
  const label = String(item.label || "");
  if (t === "phone" || t === "idcard" || t === "bankcard") return true;
  if (/phone|mobile|id_?card|cert_?no|bank_?card/.test(key)) return true;
  if (/手机号|联系电话|身份证|证件号|银行卡/.test(label)) return true;
  return false;
}
function maskWebSensitiveValue(raw, item) {
  const s = String(raw ?? "").trim().replace(/\s+/g, "");
  if (!s || !item) return s;
  const t = String(item.type || "").toLowerCase();
  const key = String(item.key || "").toLowerCase();
  const label = String(item.label || "");
  if (t === "phone" || /phone|mobile/.test(key) || /手机|电话/.test(label)) {
    return s.length >= 7 ? `${s.slice(0, 3)}****${s.slice(-4)}` : s;
  }
  if (t === "idcard" || /id_?card|cert_?no/.test(key) || /身份证|证件号/.test(label)) {
    return s.length >= 10 ? `${s.slice(0, 4)}${"*".repeat(Math.max(4, s.length - 8))}${s.slice(-4)}` : s;
  }
  if (t === "bankcard" || /bank_?card/.test(key) || /银行卡/.test(label)) {
    return s.length >= 8 ? `${s.slice(0, 4)} **** **** ${s.slice(-4)}` : s;
  }
  return s;
}
function formatWebReviewValue(item, field, locale) {
  const msg = getWebMessages(locale);
  if (field?.showValue) return String(field.showValue);
  const v = field?.value;
  if (v === void 0 || v === null || v === "") return "";
  if (item.type === "agreement") {
    return v === true || v === "1" || v === 1 ? msg.agreementChecked : msg.agreementUnchecked;
  }
  if (item.type === "switch") {
    const on = v === true || v === "1" || v === 1 || v === item.props?.trueValue;
    return on ? String(item.props?.activeText || msg.switchOn) : String(item.props?.inactiveText || msg.switchOff);
  }
  if (item.type === "rate") {
    const max = typeof item.props?.max === "number" ? item.props.max : 5;
    return msg.rateScore(v, max);
  }
  if (item.type === "stepper") {
    const unit = item.props?.unit ? String(item.props.unit) : "";
    return `${v}${unit}`;
  }
  if (item.type === "dateRange") {
    if (Array.isArray(v)) {
      const s = v[0] || "";
      const e = v[1] === "long_term" ? msg.dateLongTerm : v[1] || "";
      return s || e ? `${s || msg.dateUnselected} ${msg.dateTo} ${e || msg.dateUnselected}` : "";
    }
    if (typeof v === "object") {
      const obj = v;
      const s = obj.start || "";
      const e = obj.end === "long_term" ? msg.dateLongTerm : obj.end || "";
      return s || e ? `${s || msg.dateUnselected} ${msg.dateTo} ${e || msg.dateUnselected}` : "";
    }
  }
  if (Array.isArray(v)) {
    if (!v.length) return "";
    if (item.type === "list") return msg.listCount(v.length);
    if (item.type === "imageUpload") return msg.imageUploadedCount(v.length);
    if (item.type === "fileUpload") return msg.fileUploadedCount(v.length);
    if (item.type === "checkboxGroup" && Array.isArray(item.initOptions)) {
      return v.map((code) => item.initOptions?.find((o) => String(o.code) === String(code))?.name || String(code)).join(locale === "en-US" ? ", " : "\u3001");
    }
    return v.map((x) => x && typeof x === "object" ? x.name || x.label || x.code : x).filter(Boolean).join(" / ");
  }
  if (typeof v === "object") {
    const obj = v;
    return String(obj.name ?? obj.label ?? obj.code ?? "");
  }
  if ((item.type === "select" || item.type === "radioGroup") && Array.isArray(item.initOptions)) {
    const hit = item.initOptions.find((o) => String(o.code) === String(v));
    if (hit) return hit.name;
  }
  const formatted = formatWebInputDisplay(String(v), item);
  const suffix = item.props?.suffix || item.props?.unit;
  return suffix ? `${formatted} ${suffix}` : formatted;
}
var IDCARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
var IDCARD_CHECK_CODES = ["1", "0", "X", "9", "8", "7", "6", "5", "4", "3", "2"];
function validateWebCnIdcardChecksum(raw, locale) {
  const msg = getWebMessages(locale);
  const id = String(raw ?? "").trim().replace(/\s+/g, "").toUpperCase();
  if (!id) return { valid: true };
  if (!/^[1-9]\d{16}[\dX]$/.test(id)) {
    return { valid: false, reason: msg.valIdcardFormat };
  }
  const y = Number(id.slice(6, 10));
  const m = Number(id.slice(10, 12));
  const d = Number(id.slice(12, 14));
  if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1 || d > 31) {
    return { valid: false, reason: msg.valIdcardBirthInvalid };
  }
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return { valid: false, reason: msg.valIdcardBirthNonexistent };
  }
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += Number(id[i]) * IDCARD_WEIGHTS[i];
  }
  if (id[17] !== IDCARD_CHECK_CODES[sum % 11]) {
    return { valid: false, reason: msg.valIdcardChecksum };
  }
  return { valid: true };
}
function validateWebBankCardLuhn(raw, locale) {
  const msg = getWebMessages(locale);
  const digits = String(raw ?? "").trim().replace(/\s+/g, "");
  if (!digits) return { valid: true };
  if (!/^\d{15,19}$/.test(digits)) {
    return { valid: false, reason: msg.valBankCardLength };
  }
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (shouldDouble) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    shouldDouble = !shouldDouble;
  }
  if (sum % 10 !== 0) {
    return { valid: false, reason: msg.valBankCardLuhn };
  }
  return { valid: true };
}
function validateWebCnMobile(raw, opts) {
  const msg = getWebMessages(opts?.locale);
  const s = String(raw ?? "").trim().replace(/[\s-]/g, "");
  if (!s) return { valid: true };
  if (opts?.allowInternational && /^\+\d{7,15}$/.test(s)) {
    return { valid: true };
  }
  if (!/^1[3-9]\d{9}$/.test(s)) {
    return { valid: false, reason: msg.valMobileInvalid };
  }
  return { valid: true };
}
function validateWebNumericRange(raw, opts) {
  const msg = getWebMessages(opts?.locale);
  const s = String(raw ?? "").trim();
  if (!s) return { valid: true };
  const n = Number(s);
  if (!Number.isFinite(n)) return { valid: false, reason: msg.valNumberInvalid };
  if (opts?.allowNegative === false && n < 0) return { valid: false, reason: msg.valNumberNegative };
  if (typeof opts?.min === "number" && n < opts.min) {
    return { valid: false, reason: msg.valNumberMin(opts.min) };
  }
  if (typeof opts?.max === "number" && n > opts.max) {
    return { valid: false, reason: msg.valNumberMax(opts.max) };
  }
  return { valid: true };
}
function validateWebDateRangeValue(raw, opts) {
  const msg = getWebMessages(opts?.locale);
  if (!raw) return { valid: true };
  let start = "";
  let end = "";
  if (Array.isArray(raw)) {
    start = String(raw[0] || "").trim();
    end = String(raw[1] || "").trim();
  } else if (typeof raw === "object") {
    const obj = raw;
    start = String(obj.start || "").trim();
    end = String(obj.end || "").trim();
  }
  if (!start && !end) return { valid: true };
  if (start && opts?.minDate && start < opts.minDate) {
    return { valid: false, reason: msg.valDateBeforeMin(opts.minDate) };
  }
  const isLongTerm = end === "long_term" || end === "\u957F\u671F";
  if (isLongTerm && opts?.allowLongTerm === false) {
    return { valid: false, reason: msg.valDateNoLongTerm };
  }
  if (end && !isLongTerm && opts?.maxDate && end > opts.maxDate) {
    return { valid: false, reason: msg.valDateAfterMax(opts.maxDate) };
  }
  if (start && end && !isLongTerm && start > end) {
    return { valid: false, reason: msg.valDateEndBeforeStart };
  }
  return { valid: true };
}
function validateWebUploadFile(file, opts) {
  const msg = getWebMessages(opts?.locale);
  const maxMB = typeof opts?.maxSizeMB === "number" && opts.maxSizeMB > 0 ? opts.maxSizeMB : 10;
  if (typeof file.size === "number" && file.size > maxMB * 1024 * 1024) {
    return { valid: false, reason: msg.valFileSizeExceeded(maxMB) };
  }
  if (Array.isArray(opts?.accept) && opts.accept.length > 0 && file.name) {
    const lower = file.name.toLowerCase();
    const allowed = opts.accept.map((ext) => ext.toLowerCase().trim()).filter(Boolean);
    const matched = allowed.some((rule) => {
      if (rule.startsWith(".")) return lower.endsWith(rule);
      if (rule.endsWith("/*") && file.type) return file.type.toLowerCase().startsWith(rule.slice(0, -1));
      return lower.endsWith(`.${rule}`);
    });
    if (!matched) {
      return { valid: false, reason: msg.valFileTypeNotAllowed(allowed.join(" / ")) };
    }
  }
  return { valid: true };
}
function runWebAlgorithmCheck(item, value, locale) {
  if (!item || value === void 0 || value === null || value === "") return { valid: true };
  const t = String(item.type || "");
  const p = item.props || {};
  if (t === "idcard" || p.validateAlgorithm === "cn-idcard") {
    return validateWebCnIdcardChecksum(String(value), locale);
  }
  if (t === "bankCard" || p.validateAlgorithm === "luhn") {
    return validateWebBankCardLuhn(String(value), locale);
  }
  if (t === "phone" || p.validateAlgorithm === "cn-mobile") {
    return validateWebCnMobile(String(value), { allowInternational: Boolean(p.allowInternational), locale });
  }
  if (t === "number" || t === "stepper") {
    return validateWebNumericRange(value, {
      min: typeof p.min === "number" ? p.min : void 0,
      max: typeof p.max === "number" ? p.max : void 0,
      allowNegative: p.allowNegative,
      locale
    });
  }
  if (t === "dateRange") {
    return validateWebDateRangeValue(value, {
      minDate: p.minDate,
      maxDate: p.maxDate,
      allowLongTerm: p.allowLongTerm,
      locale
    });
  }
  return { valid: true };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/i18n.ts
var import_react = __toESM(require("react"));
var FormWebLocaleContext = import_react.default.createContext("zh-CN");
function useWebLocale() {
  return normalizeWebLocale((0, import_react.useContext)(FormWebLocaleContext));
}
function useWebMessages() {
  return getWebMessages(useWebLocale());
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/InputControl.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function InputControl({ item, field, onChange, onFocus, onBlur }) {
  const msg = useWebMessages();
  const [val, setVal] = (0, import_react2.useState)("");
  const [focused, setFocused] = (0, import_react2.useState)(false);
  (0, import_react2.useEffect)(() => {
    const v = field && field.value;
    if (v == null || v === "") setVal("");
    else setVal(String(v));
  }, [field && field.value]);
  const isTextarea = item.type === "textarea";
  const keyboardType = String(item.props?.keyboardType || "").toLowerCase();
  const keyboardKind = resolveWebKeyboardKind(item);
  const inputType = item.type === "phone" ? "tel" : item.type === "date" ? "date" : "text";
  const inputMode = keyboardKind === "digit" ? "decimal" : keyboardKind === "number" ? item.type === "phone" ? "tel" : "numeric" : void 0;
  const maxLen = item.props && item.props.maxlength || -1;
  const decimalPlaces = typeof item.props?.decimalPlaces === "number" ? item.props.decimalPlaces : 2;
  const disabled = !!(field && field.disabled) || !!item.disabled;
  const readonly = !!item.readonly;
  const clearable = !isTextarea && item.props?.clearable !== false && !disabled && !readonly;
  const placeholder = item.placeholder || msg.inputPlaceholder(item.label);
  const prefixText = item.props?.prefix ? String(item.props.prefix) : "";
  const suffixText = item.props?.suffix ? String(item.props.suffix) : item.props?.unit ? String(item.props.unit) : "";
  const handleChange = (e) => {
    if (readonly || disabled) return;
    const raw = e.currentTarget.value;
    const value = isTextarea ? raw : sanitizeWebInput(stripWebDisplayFormatting(raw, keyboardKind), keyboardKind, {
      maxlength: maxLen > 0 ? maxLen : void 0,
      decimalPlaces
    });
    setVal(value);
    onChange?.(value, "change");
  };
  const displayVal = !isTextarea && !focused ? formatWebInputDisplay(val, item) : val;
  const baseStyle = {
    width: "100%",
    boxSizing: "border-box",
    border: "none",
    outline: "none",
    background: "transparent",
    color: "var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))",
    fontSize: "var(--fs-control-font-size, var(--td-font-size-body-large, 16px))",
    lineHeight: "24px",
    padding: 0,
    minHeight: "var(--fs-control-height, 24px)"
  };
  if (isTextarea) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "textarea",
      {
        value: val,
        placeholder,
        disabled,
        readOnly: readonly,
        maxLength: maxLen > 0 ? maxLen : void 0,
        onFocus: () => {
          setFocused(true);
          onFocus?.();
        },
        onBlur: () => {
          setFocused(false);
          onBlur?.();
        },
        onChange: handleChange,
        style: {
          ...baseStyle,
          height: 60,
          resize: "none",
          lineHeight: "24px",
          padding: "2px 0",
          background: disabled ? "var(--fs-control-disabled-bg, transparent)" : "transparent",
          color: disabled ? "var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))" : "var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))"
        }
      }
    );
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 6, width: "100%" }, children: [
    prefixText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "span",
      {
        style: {
          flexShrink: 0,
          fontSize: 14,
          fontWeight: 500,
          color: "var(--td-text-color-secondary, #64748B)"
        },
        children: prefixText
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "input",
      {
        type: inputType,
        inputMode,
        "data-keyboard-type": keyboardType || void 0,
        "data-keyboard-kind": keyboardKind,
        value: displayVal,
        placeholder,
        disabled,
        readOnly: readonly,
        maxLength: focused && maxLen > 0 ? maxLen : void 0,
        onFocus: () => {
          setFocused(true);
          onFocus?.();
        },
        onBlur: () => {
          setFocused(false);
          onBlur?.();
        },
        onChange: handleChange,
        style: {
          ...baseStyle,
          flex: 1,
          minWidth: 0,
          background: disabled ? "var(--fs-control-disabled-bg, transparent)" : "transparent",
          color: disabled ? "var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))" : "var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))"
        }
      }
    ),
    clearable && val.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        type: "button",
        "aria-label": msg.clear,
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => {
          setVal("");
          onChange?.("", "change");
        },
        style: {
          width: 16,
          height: 16,
          borderRadius: "50%",
          border: 0,
          padding: 0,
          flexShrink: 0,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: "var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))",
          color: "#fff",
          cursor: "pointer"
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { width: "10", height: "10", viewBox: "0 0 10 10", fill: "none", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "path",
          {
            d: "M2.5 2.5L7.5 7.5M7.5 2.5L2.5 7.5",
            stroke: "currentColor",
            strokeWidth: "1.5",
            strokeLinecap: "round"
          }
        ) })
      }
    ),
    suffixText ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "span",
      {
        style: {
          flexShrink: 0,
          fontSize: 14,
          fontWeight: 500,
          color: "var(--td-text-color-secondary, #64748B)"
        },
        children: suffixText
      }
    ) : null
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/SelectControl.tsx
var import_react6 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/helpers.ts
function getRightIcon(type) {
  switch (type) {
    case "select":
    case "cascader":
    case "address":
    case "address5":
    case "addressPinyin":
    case "date":
    case "dateRange":
      return "arrow";
    case "search":
      return "search";
    default:
      return null;
  }
}
function shouldHideLabel(item) {
  return item.type === "task" || item.type === "agreement" || item.type === "list" || !item.label;
}
function filterVisibleItems(items, fields) {
  return items.filter((item) => {
    const f = fields[item.key];
    return !f || f.visible !== false;
  });
}
function getOptions(item) {
  if (item.initOptions && item.initOptions.length) return item.initOptions;
  const opts = item.props?.options;
  if (Array.isArray(opts)) return opts;
  return [];
}
function getSubItems(item) {
  if (Array.isArray(item.subItems)) return item.subItems;
  return [];
}
function getPlaceholder(item) {
  return item.placeholder || `\u8BF7\u8F93\u5165${item.label || ""}`;
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/hostHandlers.ts
var import_react3 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/previewHostHandlers.ts
function createPreviewHostHandlers(options) {
  return {
    uploadFile: async (file) => {
      const raw = file.raw;
      const blob = typeof File !== "undefined" && raw instanceof File ? raw : raw?.raw && typeof File !== "undefined" && raw.raw instanceof File ? raw.raw : raw?.file && typeof File !== "undefined" && raw.file instanceof File ? raw.file : null;
      if (blob) {
        const url = typeof URL !== "undefined" && typeof URL.createObjectURL === "function" ? URL.createObjectURL(blob) : `blob:preview-local/${encodeURIComponent(blob.name || "file")}`;
        return { url, name: blob.name };
      }
      if (file.path && /^(https?:|blob:|data:)/.test(file.path)) {
        return { url: file.path, name: file.name };
      }
      const name = file.name || "local-preview.png";
      return {
        url: file.path || `blob:preview-local/${encodeURIComponent(name)}`,
        name
      };
    },
    sendVerifyCode: async (ctx) => {
      if (options?.onSendVerifyCode) {
        await options.onSendVerifyCode(ctx);
        return;
      }
      if (typeof console !== "undefined" && console.info) {
        console.info(
          "[form-render-web] sendVerifyCode\uFF08\u9884\u89C8\u94A9\u5B50\uFF0C\u672A\u8C03\u751F\u4EA7\u53D1\u7801\uFF09",
          ctx.item?.key,
          ctx.mobile || ""
        );
      }
    }
  };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/hostHandlers.ts
var FormWebHostHandlersContext = (0, import_react3.createContext)(null);
function useFormWebHostHandlers() {
  return (0, import_react3.useContext)(FormWebHostHandlersContext);
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/BottomPopup.tsx
var import_react5 = require("react");
var import_react_dom = require("react-dom");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/theme/index.ts
var import_react4 = require("react");
var import_render = require("@agentprismform/render");
var import_render2 = require("@agentprismform/render");
var FormThemeCssVarsContext = (0, import_react4.createContext)(
  (0, import_render.themeToCssVars)(import_render.tdesignMobileTheme)
);
function useFormThemeCssVars() {
  return (0, import_react4.useContext)(FormThemeCssVarsContext);
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/BottomPopup.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function RightChevron({ disabled }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    "svg",
    {
      width: "16",
      height: "16",
      viewBox: "0 0 16 16",
      fill: "none",
      "aria-hidden": "true",
      style: {
        flexShrink: 0,
        marginLeft: 8,
        color: disabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : "var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))"
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
        "path",
        {
          d: "M6 3.5L10.5 8L6 12.5",
          stroke: "currentColor",
          strokeWidth: "1.5",
          strokeLinecap: "round",
          strokeLinejoin: "round"
        }
      )
    }
  );
}
function BottomPopup({
  open,
  onClose,
  title,
  onConfirm,
  confirmText,
  cancelText,
  confirmVisible = true,
  ariaLabel,
  dataTestId,
  children
}) {
  const themeCssVars = useFormThemeCssVars();
  const msg = useWebMessages();
  const resolvedTitle = title ?? msg.selectPlaceholder;
  const resolvedConfirm = confirmText ?? msg.confirm;
  const resolvedCancel = cancelText ?? msg.cancel;
  (0, import_react5.useEffect)(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "div",
      {
        onClick: onClose,
        style: {
          ...themeCssVars,
          position: "fixed",
          inset: 0,
          zIndex: 1e4,
          background: "rgba(0, 0, 0, 0.6)",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center"
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "div",
          {
            role: "dialog",
            "aria-modal": "true",
            "aria-label": ariaLabel || resolvedTitle,
            "data-testid": dataTestId,
            onClick: (e) => e.stopPropagation(),
            style: {
              width: "100%",
              maxWidth: 500,
              maxHeight: "72vh",
              background: "var(--td-bg-color-container, #FFFFFF)",
              borderRadius: "12px 12px 0 0",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "0 -4px 20px rgba(0, 0, 0, 0.12)"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
                "div",
                {
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0 16px",
                    height: 52,
                    flexShrink: 0,
                    borderBottom: "1px solid var(--td-component-stroke, #E7E7E7)"
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                      "button",
                      {
                        type: "button",
                        onClick: onClose,
                        style: {
                          border: "none",
                          background: "transparent",
                          fontSize: 16,
                          color: "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))",
                          cursor: "pointer",
                          padding: "4px 0"
                        },
                        children: resolvedCancel
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                      "span",
                      {
                        style: {
                          fontSize: 17,
                          fontWeight: 600,
                          color: "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))"
                        },
                        children: resolvedTitle
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
                      "button",
                      {
                        type: "button",
                        onClick: () => confirmVisible && onConfirm?.(),
                        style: {
                          border: "none",
                          background: "transparent",
                          fontSize: 16,
                          fontWeight: 600,
                          color: "var(--td-brand-color, #0052D9)",
                          cursor: confirmVisible ? "pointer" : "default",
                          padding: "4px 0",
                          visibility: confirmVisible && onConfirm ? "visible" : "hidden"
                        },
                        children: resolvedConfirm
                      }
                    )
                  ]
                }
              ),
              children,
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { style: { height: "env(safe-area-inset-bottom, 0px)", flexShrink: 0 } })
            ]
          }
        )
      }
    ),
    document.body
  );
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/SelectControl.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
function SelectControl({ item, field, onChange }) {
  const locale = useWebLocale();
  const msg = useWebMessages();
  const host = useFormWebHostHandlers();
  const [dynamicOptions, setDynamicOptions] = (0, import_react6.useState)([]);
  const staticOptions = getOptions(item);
  const options = Array.isArray(field?.options) && field.options.length > 0 ? field.options : staticOptions.length > 0 ? staticOptions : dynamicOptions;
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly;
  const isMulti = item.props?.isSingle === false;
  const [open, setOpen] = (0, import_react6.useState)(false);
  const [selected, setSelected] = (0, import_react6.useState)(field?.value);
  const [draft, setDraft] = (0, import_react6.useState)(field?.value);
  (0, import_react6.useEffect)(() => {
    let cancelled = false;
    if (Array.isArray(field?.options) && field.options.length > 0 || staticOptions.length > 0 || dynamicOptions.length > 0 || !host?.loadSelectOptions) {
      return;
    }
    Promise.resolve(host.loadSelectOptions({ item })).then((rows) => {
      if (cancelled || !Array.isArray(rows) || rows.length === 0) return;
      setDynamicOptions(
        rows.map((r) => ({ code: String(r.code), name: String(r.name) }))
      );
    }).catch(() => {
    });
    return () => {
      cancelled = true;
    };
  }, [dynamicOptions.length, field?.options, host, item, staticOptions.length]);
  (0, import_react6.useEffect)(() => {
    setSelected(field?.value);
  }, [field?.value]);
  (0, import_react6.useEffect)(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  const openPicker = () => {
    if (disabled) return;
    setDraft(
      isMulti ? Array.isArray(selected) ? [...selected] : [] : selected ?? options[0]?.code ?? ""
    );
    setOpen(true);
  };
  const placeholder = item.placeholder || msg.selectPlaceholderWithLabel(item.label);
  const displayText = (() => {
    if (selected == null || selected === "" || Array.isArray(selected) && selected.length === 0) {
      return "";
    }
    if (Array.isArray(selected)) {
      return selected.map((v) => options.find((o) => o.code === v)?.name || v).join(locale === "en-US" ? ", " : "\u3001");
    }
    const opt = options.find((o) => o.code === selected);
    return opt ? opt.name : String(selected);
  })();
  const handleTapOption = (code) => {
    if (disabled) return;
    if (isMulti) {
      const arr = Array.isArray(draft) ? [...draft] : [];
      setDraft(arr.includes(code) ? arr.filter((c) => c !== code) : [...arr, code]);
    } else {
      setDraft(code);
    }
  };
  const handleConfirm = () => {
    setSelected(draft);
    setOpen(false);
    onChange?.(draft, "select");
  };
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      "button",
      {
        type: "button",
        disabled,
        "aria-expanded": open,
        "aria-haspopup": "dialog",
        onClick: openPicker,
        style: {
          width: "100%",
          minHeight: "var(--fs-control-height, 24px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "transparent",
          border: 0,
          padding: 0,
          textAlign: "left",
          cursor: disabled ? "not-allowed" : "pointer",
          fontSize: "var(--fs-control-font-size, var(--td-font-size-body-large, 16px))",
          lineHeight: "24px"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "span",
            {
              style: {
                flex: 1,
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                color: disabled ? "var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))" : displayText ? "var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))" : "var(--fs-control-placeholder-color, var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4)))"
              },
              children: displayText || placeholder
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(RightChevron, { disabled })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      BottomPopup,
      {
        open,
        onClose: () => setOpen(false),
        title: item.props?.dialogTitle || item.label || msg.selectPlaceholder,
        ariaLabel: item.props?.dialogTitle || msg.selectPlaceholderWithLabel(item.label),
        confirmText: item.props?.confirmText || msg.confirm,
        cancelText: item.props?.cancelText || msg.cancel,
        onConfirm: handleConfirm,
        confirmVisible: options.length > 0,
        dataTestId: "select-dropdown-portal",
        children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { style: { overflowY: "auto", maxHeight: 260, padding: "8px 0" }, children: options.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
          "div",
          {
            style: {
              padding: "32px 16px",
              textAlign: "center",
              color: "var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))",
              fontSize: 14
            },
            children: msg.noOptions
          }
        ) : options.map((opt) => {
          const isActive = isMulti ? Array.isArray(draft) && draft.includes(opt.code) : draft === opt.code;
          return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
            "button",
            {
              type: "button",
              "aria-pressed": isActive,
              onClick: () => handleTapOption(opt.code),
              style: {
                width: "100%",
                minHeight: 44,
                border: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 20px",
                fontSize: 16,
                lineHeight: "24px",
                cursor: "pointer",
                background: isActive ? "var(--td-brand-color-light, #f2f3ff)" : "transparent",
                color: isActive ? "var(--td-brand-color, #0052D9)" : "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))",
                fontWeight: isActive ? 600 : 400
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: opt.name }),
                isActive ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { "aria-hidden": "true", children: "\u2713" }) : null
              ]
            },
            opt.code
          );
        }) })
      }
    )
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/CascaderControl.tsx
var import_react7 = require("react");
var import_jsx_runtime4 = require("react/jsx-runtime");
function CascaderControl({ item, field, onChange }) {
  const msg = useWebMessages();
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly;
  const [open, setOpen] = (0, import_react7.useState)(false);
  const [path, setPath] = (0, import_react7.useState)([]);
  const roots = item.initOptions || [];
  const current = path.length ? path[path.length - 1]?.child || [] : roots;
  const display = (0, import_react7.useMemo)(() => {
    const val = field?.value;
    if (!val) return "";
    if (Array.isArray(val)) {
      return val.map((v) => v && typeof v === "object" ? v.name : String(v)).join(" / ");
    }
    if (typeof val === "object" && val !== null) {
      if (Array.isArray(val.pathNames)) return val.pathNames.join(" / ");
      if (val.name) return String(val.name);
    }
    if (field?.showValue) return String(field.showValue);
    return String(val);
  }, [field?.value, field?.showValue]);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      "button",
      {
        type: "button",
        disabled,
        "aria-expanded": open,
        "aria-haspopup": "dialog",
        onClick: () => {
          if (disabled) return;
          setPath([]);
          setOpen(true);
        },
        style: {
          width: "100%",
          minHeight: "var(--fs-control-height, 24px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "transparent",
          border: 0,
          padding: 0,
          textAlign: "left",
          fontSize: "var(--fs-control-font-size, var(--td-font-size-body-large, 16px))",
          lineHeight: "24px",
          cursor: disabled ? "not-allowed" : "pointer"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "span",
            {
              style: {
                flex: 1,
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                color: disabled ? "var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))" : display ? "var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))" : "var(--fs-control-placeholder-color, var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4)))"
              },
              children: display || item.placeholder || msg.selectPlaceholder
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(RightChevron, { disabled })
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
      BottomPopup,
      {
        open,
        onClose: () => setOpen(false),
        title: item.props?.dialogTitle || item.label || msg.selectPlaceholder,
        confirmVisible: false,
        dataTestId: "cascader-dropdown-portal",
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "8px 16px",
                minHeight: 40,
                borderBottom: "1px solid var(--td-component-stroke, #E7E7E7)",
                overflowX: "auto",
                whiteSpace: "nowrap"
              },
              children: [
                path.map((p, idx) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "button",
                  {
                    type: "button",
                    onClick: () => setPath(path.slice(0, idx)),
                    style: {
                      border: 0,
                      background: "transparent",
                      padding: 0,
                      fontSize: 14,
                      fontWeight: 500,
                      color: "var(--td-text-color-primary, rgba(0,0,0,0.9))",
                      cursor: "pointer"
                    },
                    children: p.name
                  },
                  p.code
                )),
                /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                  "span",
                  {
                    style: {
                      fontSize: 14,
                      fontWeight: 600,
                      color: "var(--td-brand-color, #0052D9)",
                      borderBottom: "2px solid var(--td-brand-color, #0052D9)",
                      paddingBottom: 4
                    },
                    children: msg.selectPlaceholder
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { style: { overflowY: "auto", maxHeight: 280, padding: "4px 0" }, children: [
            current.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
              "button",
              {
                type: "button",
                onClick: () => {
                  const next = [...path, opt];
                  if (opt.child?.length) {
                    setPath(next);
                    return;
                  }
                  onChange?.(
                    {
                      code: opt.code,
                      name: opt.name,
                      pathCodes: next.map((n) => n.code),
                      pathNames: next.map((n) => n.name)
                    },
                    "pickChange"
                  );
                  setOpen(false);
                },
                style: {
                  display: "flex",
                  width: "100%",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: "transparent",
                  border: 0,
                  padding: "12px 20px",
                  cursor: "pointer",
                  textAlign: "left",
                  fontSize: 16,
                  lineHeight: "24px",
                  color: "var(--td-text-color-primary, rgba(0,0,0,0.9))"
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: opt.name }),
                  !!opt.child?.length && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(RightChevron, {})
                ]
              },
              opt.code
            )),
            !current.length && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              "div",
              {
                style: {
                  textAlign: "center",
                  color: "var(--td-text-color-placeholder, rgba(0,0,0,0.4))",
                  fontSize: 14,
                  padding: "28px 0"
                },
                children: msg.noOptions
              }
            )
          ] })
        ]
      }
    )
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/AddressControl.tsx
var import_react8 = __toESM(require("react"));

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/addressMock.ts
var MOCK = {
  root: [
    { adcode: "110000", name: "\u5317\u4EAC\u5E02" },
    { adcode: "310000", name: "\u4E0A\u6D77\u5E02" },
    { adcode: "440000", name: "\u5E7F\u4E1C\u7701" },
    { adcode: "710000", name: "\u53F0\u6E7E\u7701" },
    { adcode: "810000", name: "\u9999\u6E2F\u7279\u522B\u884C\u653F\u533A" }
  ],
  "110000": [{ adcode: "110100", name: "\u5317\u4EAC\u5E02" }],
  "110100": [
    { adcode: "110101", name: "\u4E1C\u57CE\u533A" },
    { adcode: "110105", name: "\u671D\u9633\u533A" },
    { adcode: "110108", name: "\u6D77\u6DC0\u533A" }
  ],
  "310000": [{ adcode: "310100", name: "\u4E0A\u6D77\u5E02" }],
  "310100": [
    { adcode: "310101", name: "\u9EC4\u6D66\u533A" },
    { adcode: "310104", name: "\u5F90\u6C47\u533A" }
  ],
  "440000": [
    { adcode: "440100", name: "\u5E7F\u5DDE\u5E02" },
    { adcode: "440300", name: "\u6DF1\u5733\u5E02" }
  ],
  "440100": [
    { adcode: "440103", name: "\u8354\u6E7E\u533A" },
    { adcode: "440106", name: "\u5929\u6CB3\u533A" }
  ],
  "440300": [
    { adcode: "440303", name: "\u7F57\u6E56\u533A" },
    { adcode: "440305", name: "\u5357\u5C71\u533A" }
  ],
  // 台湾一级截断；港澳二级截断
  "710000": [],
  "810000": [{ adcode: "810001", name: "\u9999\u6E2F\u5C9B" }],
  "810001": []
};
function createPreviewAddressFetcher(options) {
  const tree = {};
  function indexOptions(parent, children) {
    tree[parent] = children.map((option) => ({ adcode: String(option.code), name: option.name }));
    for (const option of children) {
      if (option.child?.length) indexOptions(String(option.code), option.child);
    }
  }
  if (options?.length) indexOptions("root", options);
  return async (params) => {
    await new Promise((r) => setTimeout(r, 80));
    const parent = params.district_code || params.city_code || params.province_code || "root";
    const list = (options?.length ? tree : MOCK)[parent];
    if (!list || list.length === 0) return { data: null };
    return { data: list };
  };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/AddressControl.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var SPEC_CUT = { "710000": 1, "810000": 2, "820000": 2 };
function displayFromField(field) {
  const val = field?.value;
  if (Array.isArray(val) && val.length) return val.map((v) => v.name).join("");
  if (field?.showValue) return String(field.showValue);
  if (val && typeof val === "object") {
    const parts = [val.province, val.city, val.country].filter(Boolean);
    if (parts.length) return parts.join("");
  }
  if (field?.province) {
    return [field.province, field.city, field.country].filter(Boolean).join("");
  }
  if (typeof val === "string" && val) return val;
  return "";
}
function AddressControl({ item, field, onChange, formCore }) {
  const host = useFormWebHostHandlers();
  const msg = useWebMessages();
  const disabled = !!field?.disabled || !!item.disabled || !!item.readonly;
  const hasMapShortcut = item.props?.taskType === "map";
  const mapLevel = Number(item.props?.mapLevel) || 3;
  const url = item.props?.linkageUrl || "service/geo_code";
  const [open, setOpen] = (0, import_react8.useState)(false);
  const [loading, setLoading] = (0, import_react8.useState)(false);
  const [failedRequest, setFailedRequest] = (0, import_react8.useState)(null);
  const [hasFinish, setHasFinish] = (0, import_react8.useState)(false);
  const [currentIndex, setCurrentIndex] = (0, import_react8.useState)(0);
  const [dataList, setDataList] = (0, import_react8.useState)([]);
  const [textList, setTextList] = (0, import_react8.useState)([{ adcode: "", name: "\u8BF7\u9009\u62E9" }]);
  const listMap = (0, import_react8.useRef)(/* @__PURE__ */ new Map());
  const requestSequence = (0, import_react8.useRef)(0);
  const previewFetcher = (0, import_react8.useMemo)(() => createPreviewAddressFetcher(item.initOptions), [item.initOptions]);
  const display = displayFromField(field);
  const crumbs = textList.slice(0, mapLevel);
  function getFetcher() {
    if (formCore?._linkageFetcher) return formCore._linkageFetcher;
    if (host?.loadAddressChildren) {
      return async (params, reqUrl) => {
        const parentCode = params.town_code || params.district_code || params.city_code || params.province_code || "";
        const level = params.district_code ? 3 : params.city_code ? 2 : params.province_code ? 1 : 0;
        const rows = await host.loadAddressChildren(
          parentCode ? { value: parentCode } : null,
          { item, url: reqUrl || url, level, path: [] }
        );
        return {
          data: (rows || []).map((r) => ({ adcode: String(r.value), name: String(r.label) }))
        };
      };
    }
    return previewFetcher;
  }
  async function loadOptions(parentCode, trail) {
    const requestId = ++requestSequence.current;
    setFailedRequest(null);
    const cached = listMap.current.get(parentCode);
    if (cached) {
      setDataList(cached);
      setLoading(false);
      return;
    }
    setDataList([]);
    setLoading(true);
    const selected = trail.filter((i) => i.adcode);
    const params = {
      province_code: selected[0]?.adcode || "",
      city_code: selected[1]?.adcode || "",
      district_code: selected[2]?.adcode || ""
    };
    try {
      const res = await getFetcher()(params, url);
      if (requestId !== requestSequence.current) return;
      if (res.data === null && selected.length) {
        confirmSelection(selected);
        return;
      }
      const list = res.data || [];
      setDataList(list);
      if (list.length > 0) listMap.current.set(parentCode, list);
    } catch {
      if (requestId === requestSequence.current) setFailedRequest({ parentCode, trail });
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }
  function closePanel() {
    requestSequence.current++;
    setOpen(false);
  }
  function openPanel() {
    if (disabled) return;
    setCurrentIndex(0);
    const val = field?.value;
    if (Array.isArray(val) && val.length && val[0]?.code) {
      const next = val.map((v) => ({ adcode: v.code, name: v.name }));
      setTextList(next);
      setHasFinish(next.length >= 2);
    } else {
      setTextList([{ adcode: "", name: "\u8BF7\u9009\u62E9" }]);
      setHasFinish(false);
    }
    setOpen(true);
    void loadOptions("root", []);
  }
  function confirmSelection(selectedOverride) {
    const selected = (selectedOverride || textList).filter((i) => i.adcode);
    if (selected.length === 0) return;
    const result = selected.map((i) => ({ code: i.adcode, name: i.name }));
    const addr = { showValue: "", province_code: "", province: "", city_code: "", city: "", country_code: "", country: "" };
    result.forEach((row, idx) => {
      addr.showValue += row.name;
      if (idx === 0) {
        addr.province_code = row.code;
        addr.province = row.name;
      }
      if (idx === 1) {
        addr.city_code = row.code;
        addr.city = row.name;
      }
      if (idx === 2) {
        addr.country_code = row.code;
        addr.country = row.name;
      }
    });
    onChange?.(result, "pickChange", addr);
    closePanel();
  }
  function selectItem(opt) {
    if (loading || !opt.adcode) return;
    const ntl = [...textList];
    ntl[currentIndex] = opt;
    const limit = Math.min(mapLevel, SPEC_CUT[ntl[0]?.adcode] ?? mapLevel);
    if (currentIndex < limit - 1) {
      ntl[currentIndex + 1] = { adcode: "", name: "" };
      ntl.splice(currentIndex + 2);
    }
    const nextIndex = currentIndex + 1;
    const sliced = ntl.slice(0, limit);
    setCurrentIndex(nextIndex);
    setTextList(sliced);
    const filled = sliced.filter((i) => i.adcode);
    if (filled.length >= limit) {
      setHasFinish(true);
      confirmSelection(filled);
      return;
    }
    void loadOptions(opt.adcode, sliced);
  }
  function selectCrumb(index) {
    setCurrentIndex(index);
    setHasFinish(false);
    const truncated = textList.slice(0, index + 1);
    if (!truncated[index].adcode) truncated[index] = { adcode: "", name: "\u8BF7\u9009\u62E9" };
    setTextList(truncated);
    const parent = truncated.slice(0, index);
    void loadOptions(parent[index - 1]?.adcode || "root", parent);
  }
  async function triggerMapShortcut(event) {
    event.stopPropagation();
    if (disabled) return;
    const payload = {
      key: item.key,
      taskType: "map",
      taskCategory: String(item.props?.taskCategory || "TASKS"),
      item,
      field
    };
    formCore?.emit?.("controlJump", payload);
    if (host?.launchTask) {
      try {
        const res = await host.launchTask(payload);
        if (res !== void 0) {
          if (typeof formCore?.setControlData === "function") {
            formCore.setControlData(item.key, res, { skipJump: true });
          } else {
            onChange?.(res, "pickChange");
          }
        }
      } catch {
      }
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "button",
        {
          type: "button",
          disabled,
          "aria-expanded": open,
          "aria-haspopup": "dialog",
          onClick: openPanel,
          style: {
            background: "transparent",
            border: 0,
            padding: 0,
            textAlign: "left",
            flex: 1,
            minWidth: 0,
            minHeight: "var(--fs-control-height, 24px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "var(--fs-control-font-size, var(--td-font-size-body-large, 16px))",
            lineHeight: "24px",
            cursor: disabled ? "not-allowed" : "pointer"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "span",
              {
                style: {
                  flex: 1,
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  color: disabled ? "var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))" : display ? "var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))" : "var(--fs-control-placeholder-color, var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4)))"
                },
                children: display || item.placeholder || msg.selectAddressPlaceholder
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(RightChevron, { disabled })
          ]
        }
      ),
      hasMapShortcut && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          disabled,
          onClick: (event) => void triggerMapShortcut(event),
          style: {
            flexShrink: 0,
            border: 0,
            borderRadius: 4,
            padding: "2px 8px",
            fontSize: 12,
            lineHeight: "20px",
            background: "var(--td-brand-color-light, #f2f3ff)",
            color: disabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : "var(--td-brand-color, var(--fs-color-primary, #0052D9))",
            cursor: disabled ? "not-allowed" : "pointer"
          },
          children: msg.mapPicker
        }
      )
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
      BottomPopup,
      {
        open,
        onClose: closePanel,
        title: msg.selectAddressTitle,
        ariaLabel: msg.selectAddressTitle,
        onConfirm: () => hasFinish && confirmSelection(),
        confirmVisible: hasFinish,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                padding: "6px 16px",
                minHeight: 40,
                borderBottom: "1px solid var(--td-component-stroke, #E7E7E7)",
                overflowX: "auto",
                whiteSpace: "nowrap",
                flexShrink: 0
              },
              children: crumbs.map((t, idx) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_react8.default.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "span",
                  {
                    style: {
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: idx === currentIndex || !t.adcode || idx >= currentIndex ? "#fff" : "var(--td-brand-color, #0052D9)",
                      border: "1px solid var(--td-brand-color, #0052D9)",
                      flexShrink: 0
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "button",
                  {
                    type: "button",
                    onClick: () => t.adcode && selectCrumb(idx),
                    style: {
                      border: "none",
                      background: "transparent",
                      fontSize: 14,
                      fontWeight: 500,
                      margin: "0 4px",
                      color: idx === currentIndex ? "var(--td-brand-color, #0052D9)" : t.adcode ? "var(--td-text-color-primary, rgba(0,0,0,0.9))" : "var(--td-text-color-placeholder, rgba(0,0,0,0.4))",
                      cursor: t.adcode ? "pointer" : "default",
                      maxWidth: 80,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      padding: 0
                    },
                    children: t.adcode ? t.name : msg.selectPlaceholder
                  }
                ),
                idx < crumbs.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                  "span",
                  {
                    style: {
                      width: 14,
                      height: 1,
                      background: t.adcode && idx < currentIndex ? "var(--td-brand-color, #0052D9)" : "var(--td-component-stroke, #E7E7E7)",
                      flexShrink: 0
                    }
                  }
                )
              ] }, idx))
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { style: { overflowY: "auto", flex: 1, position: "relative", minHeight: 160 }, children: [
            loading && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "div",
              {
                style: {
                  position: "absolute",
                  inset: 0,
                  zIndex: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(255,255,255,0.75)",
                  color: "var(--td-brand-color, #0052D9)",
                  fontSize: 13
                },
                children: msg.loading
              }
            ),
            dataList.map((opt) => {
              const selected = textList[currentIndex]?.adcode === opt.adcode;
              return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
                "button",
                {
                  type: "button",
                  onClick: () => selectItem(opt),
                  style: {
                    display: "flex",
                    width: "100%",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "14px 20px",
                    border: "none",
                    background: selected ? "var(--td-brand-color-light, #f2f3ff)" : "transparent",
                    fontSize: 15,
                    lineHeight: "22px",
                    cursor: "pointer",
                    color: selected ? "var(--td-brand-color, #0052D9)" : "var(--td-text-color-primary, rgba(0,0,0,0.9))",
                    fontWeight: selected ? 600 : 400,
                    textAlign: "left"
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: opt.name }),
                    selected ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { "aria-hidden": "true", children: "\u2713" }) : null
                  ]
                },
                opt.adcode
              );
            }),
            failedRequest && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { role: "alert", style: { padding: 16, fontSize: 14, color: "var(--td-error-color, #D54941)" }, children: [
              msg.addressLoadFailed,
              " ",
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "button",
                {
                  type: "button",
                  onClick: () => void loadOptions(failedRequest.parentCode, failedRequest.trail),
                  style: {
                    border: "1px solid var(--td-brand-color, #0052D9)",
                    background: "transparent",
                    color: "var(--td-brand-color, #0052D9)",
                    borderRadius: 4,
                    padding: "2px 10px",
                    cursor: "pointer"
                  },
                  children: msg.retry
                }
              )
            ] }),
            !loading && !failedRequest && dataList.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "div",
              {
                style: {
                  padding: "30px 0",
                  textAlign: "center",
                  color: "var(--td-text-color-placeholder, rgba(0,0,0,0.4))",
                  fontSize: 14
                },
                children: msg.noData
              }
            )
          ] })
        ]
      }
    )
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/AgreementControl.tsx
var import_react9 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/agreementHelpers.ts
function resolveWebAgreementConfig(item) {
  const nodeProps = item?.extra?.nodeProps || {};
  const hasTrue = Object.prototype.hasOwnProperty.call(nodeProps, "true_value") && nodeProps.true_value !== void 0;
  const hasFalse = Object.prototype.hasOwnProperty.call(nodeProps, "false_value") && nodeProps.false_value !== void 0;
  const hasCustomValues = hasTrue || hasFalse;
  const trueValue = hasTrue ? nodeProps.true_value : true;
  const falseValue = hasFalse ? nodeProps.false_value : false;
  const docs = [];
  if (Array.isArray(item?.props?.agreements)) {
    for (const entry of item.props.agreements) {
      if (typeof entry === "string" && entry.trim()) docs.push({ title: entry.trim() });
      else if (entry && typeof entry === "object") {
        const title = String(entry.title || entry.name || entry.label || "").trim();
        if (title) {
          docs.push({
            title,
            url: entry.url || entry.link ? String(entry.url || entry.link) : void 0,
            content: entry.content ? String(entry.content) : void 0
          });
        }
      }
    }
  }
  const nodeList = nodeProps.agreementlist;
  if (Array.isArray(nodeList)) {
    for (const entry of nodeList) {
      if (typeof entry === "string" && entry.trim()) docs.push({ title: entry.trim() });
      else if (entry && typeof entry === "object") {
        const title = String(entry.title || entry.name || entry.label || "").trim();
        if (title) {
          docs.push({
            title,
            url: entry.url || entry.link ? String(entry.url || entry.link) : void 0,
            content: entry.content ? String(entry.content) : void 0
          });
        }
      }
    }
  } else if (typeof nodeList === "string" && nodeList.trim() && docs.length === 0) {
    if (item?.props?.agreementLink && typeof item.props.agreementLink === "string") {
      docs.push({ title: "\u76F8\u5173\u670D\u52A1\u534F\u8BAE", url: item.props.agreementLink });
    } else {
      docs.push({
        title: "\u76F8\u5173\u670D\u52A1\u534F\u8BAE",
        content: item?.label || item?.props?.guideText || "\u8BF7\u9605\u8BFB\u5E76\u540C\u610F\u76F8\u5173\u670D\u52A1\u534F\u8BAE\u3002"
      });
    }
  }
  if (item?.props?.agreementLink && typeof item.props.agreementLink === "string" && docs.length === 0) {
    docs.push({ title: "\u67E5\u770B\u534F\u8BAE", url: item.props.agreementLink });
  }
  const displayLabel = item?.label && String(item.label).trim() || item?.props?.guideText && String(item.props.guideText).trim() || "\u540C\u610F\u534F\u8BAE";
  return {
    hasCustomValues,
    trueValue,
    falseValue,
    displayLabel,
    agreements: docs,
    hasAgreementLinks: docs.length > 0
  };
}
function isWebAgreementChecked(value, config) {
  if (config.hasCustomValues) {
    if (value === config.trueValue) return true;
    if (config.trueValue != null && value != null && value !== "" && String(value) === String(config.trueValue)) {
      return true;
    }
  }
  return value === true || value === "true" || value === "1" || value === 1;
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/AgreementControl.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
function AgreementControl({ item, field, onChange }) {
  const [activeDoc, setActiveDoc] = (0, import_react9.useState)(null);
  const config = resolveWebAgreementConfig(item);
  const checked = isWebAgreementChecked(field?.value, config);
  const disabled = !!field?.disabled || !!item.disabled || !!item.readonly;
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
    "div",
    {
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 6,
        fontSize: 14,
        lineHeight: "22px"
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
          "label",
          {
            style: {
              position: "relative",
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              cursor: disabled ? "not-allowed" : "pointer",
              color: disabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : "var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                "input",
                {
                  type: "checkbox",
                  checked,
                  disabled,
                  onChange: (event) => {
                    const next = event.currentTarget.checked;
                    onChange?.(next ? config.trueValue : config.falseValue, "agreement");
                  },
                  style: {
                    position: "absolute",
                    opacity: 0,
                    width: 20,
                    height: 20,
                    margin: 0,
                    cursor: disabled ? "not-allowed" : "pointer"
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                "span",
                {
                  "aria-hidden": "true",
                  style: {
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    flexShrink: 0,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxSizing: "border-box",
                    border: checked ? "none" : "1.5px solid var(--td-component-stroke, #DCDCDC)",
                    background: checked ? disabled ? "var(--td-brand-color-disabled, #b5c7ff)" : "var(--td-brand-color, var(--fs-color-primary, #0052D9))" : disabled ? "var(--td-bg-color-page, #F3F3F3)" : "transparent",
                    transition: "background 0.15s, border-color 0.15s"
                  },
                  children: checked && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("svg", { width: "11", height: "11", viewBox: "0 0 12 12", fill: "none", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                    "path",
                    {
                      d: "M2.5 6.2L5 8.7L9.5 3.5",
                      stroke: "#FFFFFF",
                      strokeWidth: "1.8",
                      strokeLinecap: "round",
                      strokeLinejoin: "round"
                    }
                  ) })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { children: config.displayLabel })
            ]
          }
        ),
        config.hasAgreementLinks && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, paddingLeft: 28 }, children: config.agreements.map((doc) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
          "button",
          {
            type: "button",
            onClick: (e) => {
              e.stopPropagation();
              setActiveDoc(doc);
            },
            style: {
              border: 0,
              background: "transparent",
              padding: 0,
              fontSize: 13,
              color: "var(--td-brand-color, var(--fs-color-primary, #0052D9))",
              cursor: "pointer"
            },
            children: [
              "\u300A",
              doc.title,
              "\u300B"
            ]
          },
          doc.title
        )) }),
        activeDoc && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
          "div",
          {
            onClick: () => setActiveDoc(null),
            style: {
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.6)",
              zIndex: 1e4,
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
              "div",
              {
                onClick: (e) => e.stopPropagation(),
                style: {
                  background: "var(--td-bg-color-container, #fff)",
                  width: "80%",
                  maxWidth: 400,
                  maxHeight: "70vh",
                  overflow: "auto",
                  borderRadius: "var(--td-radius-large, 9px)",
                  padding: 16
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { style: { fontWeight: 600, marginBottom: 8, fontSize: 16 }, children: activeDoc.title }),
                  /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                    "div",
                    {
                      style: {
                        fontSize: 14,
                        lineHeight: 1.6,
                        color: "var(--td-text-color-secondary, rgba(0,0,0,0.6))"
                      },
                      children: activeDoc.content || activeDoc.url || config.displayLabel
                    }
                  )
                ]
              }
            )
          }
        )
      ]
    }
  );
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/ListControl.tsx
var import_react12 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/DateControl.tsx
var import_react10 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/dateHelpers.ts
function resolveWebDateGranularity(item, locale) {
  const msg = getWebMessages(locale);
  const raw = String(item?.props?.fields || item?.extra?.nodeProps?.fields || "").trim().toLowerCase();
  if (raw === "year") {
    return {
      granularity: "year",
      format: "YYYY",
      placeholder: item?.placeholder || msg.datePlaceholderYear
    };
  }
  if (raw === "month") {
    return {
      granularity: "month",
      format: "YYYY-MM",
      placeholder: item?.placeholder || msg.datePlaceholderMonth
    };
  }
  return {
    granularity: "day",
    format: "YYYY-MM-DD",
    placeholder: item?.placeholder || msg.datePlaceholderDay
  };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/DateControl.tsx
var import_jsx_runtime7 = require("react/jsx-runtime");
function normalizeRange(v) {
  if (Array.isArray(v)) return [String(v[0] || ""), String(v[1] || "")];
  if (v && typeof v === "object") {
    const obj = v;
    return [String(obj.start || ""), String(obj.end || "")];
  }
  return ["", ""];
}
function parseDateParts(raw) {
  const ym = raw.match(/^(\d{4})-(\d{1,2})$/);
  if (ym) {
    return [Number(ym[1]), Number(ym[2]), 1];
  }
  const yOnly = raw.match(/^(\d{4})$/);
  if (yOnly) {
    return [Number(yOnly[1]), 1, 1];
  }
  const m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) {
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }
  const now = /* @__PURE__ */ new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()];
}
function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}
function formatDate(year, month, day, granularity) {
  const y = String(year).padStart(4, "0");
  if (granularity === "year") return y;
  const m = String(month).padStart(2, "0");
  if (granularity === "month") return `${y}-${m}`;
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
var DEFAULT_YEARS = Array.from({ length: 101 }, (_, i) => 1950 + i);
var MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
function resolveYearOptions(minDate, maxDate) {
  const minY = minDate ? Number(String(minDate).slice(0, 4)) : 1950;
  const maxY = maxDate ? Number(String(maxDate).slice(0, 4)) : 2050;
  const start = Number.isFinite(minY) && minY >= 1900 && minY <= 2100 ? minY : 1950;
  const end = Number.isFinite(maxY) && maxY >= start && maxY <= 2100 ? maxY : 2050;
  if (start === 1950 && end === 2050) return DEFAULT_YEARS;
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}
function DateControl({ item, field, onChange }) {
  const locale = useWebLocale();
  const msg = useWebMessages();
  const disabled = !!field?.disabled || !!item.disabled || !!item.readonly;
  const isRange = item.type === "dateRange";
  const allowLongTerm = Boolean(item.props?.allowLongTerm);
  const years = (0, import_react10.useMemo)(
    () => resolveYearOptions(item.props?.minDate, item.props?.maxDate),
    [item.props?.minDate, item.props?.maxDate]
  );
  const dateConfig = (0, import_react10.useMemo)(() => resolveWebDateGranularity(item, locale), [item, locale]);
  const [single, setSingle] = (0, import_react10.useState)(field?.value == null ? "" : String(field.value));
  const [start, setStart] = (0, import_react10.useState)(normalizeRange(field?.value)[0]);
  const [end, setEnd] = (0, import_react10.useState)(normalizeRange(field?.value)[1]);
  const [activeTarget, setActiveTarget] = (0, import_react10.useState)(null);
  const [draftYear, setDraftYear] = (0, import_react10.useState)(2026);
  const [draftMonth, setDraftMonth] = (0, import_react10.useState)(1);
  const [draftDay, setDraftDay] = (0, import_react10.useState)(1);
  const yearColRef = (0, import_react10.useRef)(null);
  const monthColRef = (0, import_react10.useRef)(null);
  const dayColRef = (0, import_react10.useRef)(null);
  (0, import_react10.useEffect)(() => {
    if (isRange) {
      const [s, e] = normalizeRange(field?.value);
      setStart(s);
      setEnd(e);
    } else {
      setSingle(field?.value == null || field?.value === "" ? "" : String(field.value));
    }
  }, [field?.value, isRange]);
  (0, import_react10.useEffect)(() => {
    if (disabled) setActiveTarget(null);
  }, [disabled]);
  const openPicker = (target, current) => {
    if (disabled) return;
    const [y, m, d] = parseDateParts(current);
    setDraftYear(y);
    setDraftMonth(m);
    setDraftDay(Math.min(d, daysInMonth(y, m)));
    setActiveTarget(target);
  };
  (0, import_react10.useEffect)(() => {
    if (!activeTarget) return;
    const scrollActive = (container) => {
      const el = container?.querySelector('[aria-pressed="true"]');
      if (el && container) {
        container.scrollTop = Math.max(0, el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2);
      }
    };
    const id = requestAnimationFrame(() => {
      scrollActive(yearColRef.current);
      scrollActive(monthColRef.current);
      scrollActive(dayColRef.current);
    });
    return () => cancelAnimationFrame(id);
  }, [activeTarget]);
  const maxDay = (0, import_react10.useMemo)(() => daysInMonth(draftYear, draftMonth), [draftYear, draftMonth]);
  const days = (0, import_react10.useMemo)(() => Array.from({ length: maxDay }, (_, i) => i + 1), [maxDay]);
  const clampedDay = Math.min(draftDay, maxDay);
  const handleConfirm = () => {
    const formatted = formatDate(draftYear, draftMonth, clampedDay, dateConfig.granularity);
    if (activeTarget === "single") {
      setSingle(formatted);
      onChange?.(formatted, "pickChange");
    } else if (activeTarget === "start") {
      setStart(formatted);
      onChange?.(formatted || end ? [formatted, end] : "", "pickChange");
    } else if (activeTarget === "end") {
      setEnd(formatted);
      onChange?.(start || formatted ? [start, formatted] : "", "pickChange");
    }
    setActiveTarget(null);
  };
  const renderTrigger = (value, placeholder, ariaLabel, target) => /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(
    "button",
    {
      type: "button",
      disabled,
      "aria-label": ariaLabel,
      "aria-haspopup": "dialog",
      "aria-expanded": activeTarget === target,
      onClick: () => openPicker(target, value),
      style: {
        width: "100%",
        minHeight: "var(--fs-control-height, 24px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "transparent",
        border: 0,
        padding: 0,
        textAlign: "left",
        cursor: disabled ? "not-allowed" : "pointer",
        fontSize: "var(--fs-control-font-size, var(--td-font-size-body-large, 16px))",
        lineHeight: "24px"
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
          "span",
          {
            style: {
              color: disabled ? "var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))" : value ? "var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))" : "var(--fs-control-placeholder-color, var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4)))"
            },
            children: value || placeholder
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(RightChevron, { disabled })
      ]
    }
  );
  const colStyle = {
    flex: 1,
    height: 220,
    overflowY: "auto",
    position: "relative"
  };
  const colItemStyle = (active) => ({
    width: "100%",
    height: 40,
    border: 0,
    background: active ? "var(--td-brand-color-light, #f2f3ff)" : "transparent",
    color: active ? "var(--td-brand-color, #0052D9)" : "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))",
    fontWeight: active ? 600 : 400,
    fontSize: active ? 16 : 15,
    cursor: "pointer",
    textAlign: "center"
  });
  const toggleLongTerm = () => {
    if (disabled) return;
    if (isRange) {
      const nextEnd = end === "long_term" ? "" : "long_term";
      setEnd(nextEnd);
      onChange?.(start || nextEnd ? [start, nextEnd] : "", "pickChange");
    } else {
      const next = single === "long_term" ? "" : "long_term";
      setSingle(next);
      onChange?.(next, "pickChange");
    }
  };
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { children: [
    isRange ? /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { flex: 1, minWidth: 110 }, children: renderTrigger(start, msg.dateStart, `${item.label || msg.dateLabelFallback} ${msg.dateStart}`, "start") }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("span", { style: { fontSize: 13, color: "var(--td-text-color-secondary, rgba(0,0,0,0.6))" }, children: msg.dateTo }),
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { flex: 1, minWidth: 110 }, children: renderTrigger(
        end === "long_term" ? msg.dateLongTerm : end,
        msg.dateEnd,
        `${item.label || msg.dateLabelFallback} ${msg.dateEnd}`,
        "end"
      ) }),
      allowLongTerm ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "button",
        {
          type: "button",
          disabled,
          "aria-pressed": end === "long_term",
          onClick: toggleLongTerm,
          style: {
            padding: "3px 10px",
            borderRadius: 999,
            border: end === "long_term" ? "1px solid var(--fs-brand, var(--td-brand-color, #0052D9))" : "1px solid var(--td-component-stroke, #CBD5E1)",
            background: end === "long_term" ? "var(--fs-brand-soft, var(--td-brand-color-light, #EEF4FF))" : "#FFFFFF",
            color: end === "long_term" ? "var(--fs-brand, var(--td-brand-color, #0052D9))" : "#475569",
            fontSize: 12,
            fontWeight: end === "long_term" ? 600 : 400,
            cursor: disabled ? "not-allowed" : "pointer"
          },
          children: msg.dateLongTerm
        }
      ) : null
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { style: { flex: 1, minWidth: 0 }, children: renderTrigger(
        single === "long_term" ? msg.dateLongTerm : single,
        dateConfig.placeholder,
        item.label || msg.dateLabelFallback,
        "single"
      ) }),
      allowLongTerm ? /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
        "button",
        {
          type: "button",
          disabled,
          "aria-pressed": single === "long_term",
          onClick: toggleLongTerm,
          style: {
            padding: "3px 10px",
            borderRadius: 999,
            border: single === "long_term" ? "1px solid var(--fs-brand, var(--td-brand-color, #0052D9))" : "1px solid var(--td-component-stroke, #CBD5E1)",
            background: single === "long_term" ? "var(--fs-brand-soft, var(--td-brand-color-light, #EEF4FF))" : "#FFFFFF",
            color: single === "long_term" ? "var(--fs-brand, var(--td-brand-color, #0052D9))" : "#475569",
            fontSize: 12,
            cursor: disabled ? "not-allowed" : "pointer"
          },
          children: msg.dateLongTerm
        }
      ) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
      BottomPopup,
      {
        open: activeTarget !== null,
        onClose: () => setActiveTarget(null),
        title: msg.dateSelectTitle(item.label),
        onConfirm: handleConfirm,
        dataTestId: "date-picker-portal",
        children: /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)("div", { style: { display: "flex", padding: "4px 8px" }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { ref: yearColRef, style: colStyle, "aria-label": msg.dateYearAria, children: years.map((y) => {
            const active = y === draftYear;
            return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "button",
              {
                type: "button",
                "aria-pressed": active,
                onClick: () => setDraftYear(y),
                style: colItemStyle(active),
                children: msg.dateYearOption(y)
              },
              y
            );
          }) }),
          dateConfig.granularity !== "year" && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { ref: monthColRef, style: colStyle, "aria-label": msg.dateMonthAria, children: MONTHS.map((m) => {
            const active = m === draftMonth;
            return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "button",
              {
                type: "button",
                "aria-pressed": active,
                onClick: () => setDraftMonth(m),
                style: colItemStyle(active),
                children: msg.dateMonthOption(m)
              },
              m
            );
          }) }),
          dateConfig.granularity === "day" && /* @__PURE__ */ (0, import_jsx_runtime7.jsx)("div", { ref: dayColRef, style: colStyle, "aria-label": msg.dateDayAria, children: days.map((d) => {
            const active = d === clampedDay;
            return /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(
              "button",
              {
                type: "button",
                "aria-pressed": active,
                onClick: () => setDraftDay(d),
                style: colItemStyle(active),
                children: msg.dateDayOption(d)
              },
              d
            );
          }) })
        ] })
      }
    )
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/UniversalControls.tsx
var import_react11 = require("react");
var import_jsx_runtime8 = require("react/jsx-runtime");
function normalizeOptions(item) {
  const raw = Array.isArray(item?.initOptions) ? item.initOptions : Array.isArray(item?.props?.options) ? item.props.options : [];
  return raw.map((o) => ({
    code: String(o?.code ?? o?.value ?? o?.id ?? ""),
    name: String(o?.name ?? o?.label ?? o?.title ?? o?.code ?? ""),
    disabled: Boolean(o?.disabled)
  }));
}
function SwitchControl({ item, field, onChange }) {
  const msg = useWebMessages();
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly;
  const trueVal = item.props?.trueValue ?? true;
  const falseVal = item.props?.falseValue ?? false;
  const checked = field?.value === trueVal || field?.value === true || field?.value === "1" || field?.value === 1;
  const toggle = () => {
    if (disabled) return;
    onChange?.(checked ? falseVal : trueVal, "change");
  };
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { style: { fontSize: 13, color: "var(--td-text-color-secondary, #64748B)" }, children: checked ? item.props?.activeText || msg.switchOn : item.props?.inactiveText || msg.switchOff }),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "button",
      {
        type: "button",
        role: "switch",
        "aria-checked": checked,
        disabled,
        onClick: toggle,
        style: {
          width: 46,
          height: 26,
          borderRadius: 999,
          border: 0,
          padding: 2,
          background: checked ? "var(--fs-brand, var(--td-brand-color, #0052D9))" : "#CBD5E1",
          position: "relative",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.55 : 1,
          transition: "background 0.18s ease"
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
          "span",
          {
            style: {
              display: "block",
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: "#FFFFFF",
              boxShadow: "0 1px 3px rgba(15, 23, 42, 0.25)",
              transform: checked ? "translateX(20px)" : "translateX(0)",
              transition: "transform 0.18s ease"
            }
          }
        )
      }
    )
  ] });
}
function ChoiceGroupControl({ item, field, onChange }) {
  const msg = useWebMessages();
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly;
  const isMulti = item.type === "checkboxGroup";
  const options = normalizeOptions(item);
  const [guardMsg, setGuardMsg] = (0, import_react11.useState)("");
  const maxSelect = typeof item.props?.maxSelect === "number" ? item.props.maxSelect : void 0;
  const minSelect = typeof item.props?.minSelect === "number" ? item.props.minSelect : void 0;
  const currentMulti = Array.isArray(field?.value) ? field.value.map((x) => String(x)) : typeof field?.value === "string" && field.value ? field.value.split(",").filter(Boolean) : [];
  const currentSingle = field?.value == null ? "" : String(field.value);
  const handleToggle = (code, optDisabled) => {
    if (disabled || optDisabled) return;
    setGuardMsg("");
    if (!isMulti) {
      onChange?.(code, "pickChange");
      return;
    }
    const exists = currentMulti.includes(code);
    let next;
    if (exists) {
      if (minSelect && currentMulti.length <= minSelect) {
        setGuardMsg(msg.minSelectError(minSelect));
        return;
      }
      next = currentMulti.filter((c) => c !== code);
    } else {
      if (maxSelect && currentMulti.length >= maxSelect) {
        setGuardMsg(msg.maxSelectError(maxSelect));
        return;
      }
      next = [...currentMulti, code];
    }
    onChange?.(next, "pickChange");
  };
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { width: "100%" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { display: "flex", flexWrap: "wrap", gap: 8 }, children: options.map((opt) => {
      const active = isMulti ? currentMulti.includes(opt.code) : currentSingle === opt.code;
      const isOptDisabled = disabled || opt.disabled;
      return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        "button",
        {
          type: "button",
          disabled: isOptDisabled,
          "aria-pressed": active,
          onClick: () => handleToggle(opt.code, opt.disabled),
          style: {
            padding: "6px 12px",
            borderRadius: 999,
            border: active ? "1px solid var(--fs-brand, var(--td-brand-color, #0052D9))" : "1px solid var(--td-component-stroke, #CBD5E1)",
            background: active ? "var(--fs-brand-soft, var(--td-brand-color-light, #EEF4FF))" : "#FFFFFF",
            color: active ? "var(--fs-brand, var(--td-brand-color, #0052D9))" : "var(--td-text-color-primary, #1E293B)",
            fontSize: 13,
            fontWeight: active ? 600 : 400,
            cursor: isOptDisabled ? "not-allowed" : "pointer",
            opacity: isOptDisabled ? 0.5 : 1,
            transition: "all 0.15s ease"
          },
          children: isMulti ? `${active ? "\u2713 " : ""}${opt.name}` : opt.name
        },
        opt.code
      );
    }) }),
    guardMsg ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { fontSize: 12, color: "var(--td-error-color, #D54941)", marginTop: 4 }, children: guardMsg }) : null
  ] });
}
function StepperControl({ item, field, onChange }) {
  const msg = useWebMessages();
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly;
  const min = typeof item.props?.min === "number" ? item.props.min : 0;
  const max = typeof item.props?.max === "number" ? item.props.max : 9999;
  const step = typeof item.props?.step === "number" && item.props.step > 0 ? item.props.step : 1;
  const current = field?.value !== void 0 && field?.value !== null && field?.value !== "" ? Number(field.value) : min;
  const update = (next) => {
    if (disabled) return;
    const clamped = Math.max(min, Math.min(max, Number(next.toFixed(6))));
    onChange?.(clamped, "change");
  };
  const btnStyle = (isOff) => ({
    width: 30,
    height: 30,
    borderRadius: 8,
    border: "1px solid var(--td-component-stroke, #CBD5E1)",
    background: isOff ? "#F1F5F9" : "#FFFFFF",
    color: isOff ? "#94A3B8" : "var(--td-text-color-primary, #0F172A)",
    fontSize: 16,
    fontWeight: 600,
    cursor: isOff ? "not-allowed" : "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0
  });
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "inline-flex", alignItems: "center", gap: 10 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "button",
      {
        type: "button",
        "aria-label": msg.decreaseAria,
        disabled: disabled || current <= min,
        onClick: () => update(current - step),
        style: btnStyle(disabled || current <= min),
        children: "\u2212"
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
      "span",
      {
        style: {
          minWidth: 32,
          textAlign: "center",
          fontSize: 15,
          fontWeight: 600,
          color: "var(--td-text-color-primary, #0F172A)"
        },
        children: [
          current,
          item.props?.unit ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { style: { fontSize: 12, color: "#64748B", marginLeft: 2 }, children: item.props.unit }) : null
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "button",
      {
        type: "button",
        "aria-label": msg.increaseAria,
        disabled: disabled || current >= max,
        onClick: () => update(current + step),
        style: btnStyle(disabled || current >= max),
        children: "+"
      }
    )
  ] });
}
function RateControl({ item, field, onChange }) {
  const msg = useWebMessages();
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly;
  const max = typeof item.props?.max === "number" && item.props.max > 0 ? item.props.max : 5;
  const score = Number(field?.value) || 0;
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { display: "inline-flex", alignItems: "center", gap: 6 }, children: [
    Array.from({ length: max }, (_, idx) => {
      const star = idx + 1;
      const active = star <= score;
      return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
        "button",
        {
          type: "button",
          "aria-label": msg.starAria(star),
          "aria-pressed": active,
          disabled,
          onClick: () => !disabled && onChange?.(star, "change"),
          style: {
            border: 0,
            background: "transparent",
            padding: "0 2px",
            fontSize: 22,
            lineHeight: 1,
            color: active ? "#F59E0B" : "#CBD5E1",
            cursor: disabled ? "not-allowed" : "pointer",
            transition: "transform 0.12s ease"
          },
          children: "\u2605"
        },
        star
      );
    }),
    score > 0 ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("span", { style: { fontSize: 13, color: "#64748B", marginLeft: 4 }, children: msg.rateScore(score, max) }) : null
  ] });
}
function normalizeFileRecords(v, fallbackName) {
  if (!Array.isArray(v)) return [];
  return v.map((entry) => {
    if (typeof entry === "string") return { name: entry.split("/").pop() || entry, url: entry };
    if (entry && typeof entry === "object") {
      return {
        name: String(entry.name || entry.url || fallbackName),
        url: String(entry.url || ""),
        size: typeof entry.size === "number" ? entry.size : void 0
      };
    }
    return null;
  }).filter(Boolean);
}
function FileUploadControl({ item, field, onChange }) {
  const locale = useWebLocale();
  const msg = useWebMessages();
  const host = useFormWebHostHandlers();
  const disabled = !!(field && field.disabled) || !!item.disabled || !!item.readonly;
  const maxCount = Number(item.props?.maxCount) || 3;
  const maxSizeMB = typeof item.props?.maxSizeMB === "number" ? item.props.maxSizeMB : 10;
  const acceptList = Array.isArray(item.props?.accept) ? item.props.accept : typeof item.props?.accept === "string" && item.props.accept ? item.props.accept.split(",").map((s) => s.trim()).filter(Boolean) : [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".png", ".jpg", ".jpeg"];
  const [busy, setBusy] = (0, import_react11.useState)(false);
  const [guardError, setGuardError] = (0, import_react11.useState)("");
  const inputRef = (0, import_react11.useRef)(null);
  const records = normalizeFileRecords(field?.value, msg.uploadFileFallbackName);
  const canAdd = records.length < maxCount && !disabled && !busy;
  async function handleFiles(files) {
    if (!files.length || disabled) return;
    setGuardError("");
    const room = maxCount - records.length;
    const slice = files.slice(0, Math.max(0, room));
    for (const file of slice) {
      const check = validateWebUploadFile(
        { name: file.name, size: file.size, type: file.type },
        { maxSizeMB, accept: acceptList, locale }
      );
      if (!check.valid) {
        setGuardError(check.reason || msg.uploadFileInvalid);
        return;
      }
    }
    setBusy(true);
    try {
      const added = [];
      for (const file of slice) {
        if (host?.uploadFile) {
          const res = await host.uploadFile(
            { name: file.name, size: file.size, raw: file },
            { item }
          );
          if (!res?.url) throw new Error(msg.uploadMissingUrl);
          added.push({ name: file.name, url: res.url, size: file.size });
        } else {
          added.push({ name: file.name, url: URL.createObjectURL(file), size: file.size });
        }
      }
      onChange?.([...records, ...added], "pickChange");
    } catch (e) {
      setGuardError(e?.message || msg.uploadFileFailed);
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("div", { style: { width: "100%", paddingTop: 2 }, children: [
    records.map((rec, idx) => /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: "7px 10px",
          marginBottom: 6,
          borderRadius: 8,
          background: "#F8FAFC",
          border: "1px solid #E2E8F0",
          fontSize: 13
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: [
            "\u{1F4CE} ",
            rec.name,
            typeof rec.size === "number" ? /* @__PURE__ */ (0, import_jsx_runtime8.jsxs)("span", { style: { color: "#94A3B8", marginLeft: 6, fontSize: 11 }, children: [
              "(",
              (rec.size / 1024).toFixed(0),
              " KB)"
            ] }) : null
          ] }),
          !disabled ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
            "button",
            {
              type: "button",
              onClick: () => onChange?.(records.filter((_, i) => i !== idx), "pickChange"),
              style: {
                border: 0,
                background: "transparent",
                color: "#EF4444",
                fontSize: 12,
                cursor: "pointer",
                flexShrink: 0
              },
              children: msg.remove
            }
          ) : null
        ]
      },
      `${rec.name}-${idx}`
    )),
    canAdd ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "button",
      {
        type: "button",
        onClick: () => inputRef.current?.click(),
        style: {
          width: "100%",
          padding: "9px 12px",
          borderRadius: 8,
          border: "1px dashed var(--td-component-stroke, #CBD5E1)",
          background: "#F8FAFC",
          color: "var(--fs-brand, var(--td-brand-color, #0052D9))",
          fontSize: 13,
          fontWeight: 500,
          cursor: "pointer",
          textAlign: "center"
        },
        children: busy ? locale === "en-US" ? "Uploading\u2026" : "\u4E0A\u4F20\u4E2D..." : locale === "en-US" ? `+ Upload file (\u2264${maxSizeMB}MB, max ${maxCount})` : `+ \u9009\u62E9\u9644\u4EF6\uFF08\u2264${maxSizeMB}MB\uFF0C\u6700\u591A ${maxCount} \u4E2A\uFF09`
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
      "input",
      {
        ref: inputRef,
        type: "file",
        accept: acceptList.join(","),
        multiple: maxCount > 1,
        hidden: true,
        onChange: (e) => {
          const files = Array.from(e.currentTarget.files || []);
          e.currentTarget.value = "";
          void handleFiles(files);
        }
      }
    ),
    guardError ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)("div", { style: { fontSize: 12, color: "var(--td-error-color, #D54941)", marginTop: 4 }, children: guardError }) : null
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/ListControl.tsx
var import_jsx_runtime9 = require("react/jsx-runtime");
function ListControl({ item, field, onChange }) {
  const msg = useWebMessages();
  const subItems = getSubItems(item);
  const listMeta = item.listMeta || {};
  const minItems = listMeta.minItems || 1;
  const maxItems = listMeta.maxItems || 99;
  const addText = listMeta.addButtonText || msg.listAddDefault;
  const removable = listMeta.removable !== false;
  const disabled = !!(field && field.disabled) || !!item.disabled;
  const rows = Array.isArray(field?.value) ? field.value : [{}];
  const [expanded, setExpanded] = (0, import_react12.useState)({});
  const updateRow = (rowIdx, key, val) => {
    const next = rows.map(
      (row, i) => i === rowIdx ? { ...row, [key]: val } : row
    );
    if (onChange) onChange(next, "list");
  };
  const addRow = () => {
    if (rows.length >= maxItems) return;
    const next = [...rows, {}];
    if (onChange) onChange(next, "list");
  };
  const removeRow = (rowIdx) => {
    if (rows.length <= minItems) return;
    const next = rows.filter((_, i) => i !== rowIdx);
    if (onChange) onChange(next, "list");
  };
  const toggleExpand = (idx) => {
    setExpanded((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };
  return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { children: [
    subItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { fontSize: 12, color: "var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))" }, children: msg.listNoSubItems }) : rows.map((row, ri) => /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
      "div",
      {
        style: {
          marginBottom: 10,
          border: "1px solid var(--td-component-stroke, #E7E7E7)",
          borderRadius: "var(--td-radius-large, 9px)",
          background: "var(--td-bg-color-container, #FFFFFF)",
          overflow: "hidden"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
            "div",
            {
              onClick: () => toggleExpand(ri),
              style: {
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 12px",
                cursor: "pointer",
                background: "var(--td-bg-color-page, #F3F3F3)",
                fontSize: 13,
                color: "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))"
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("span", { children: [
                  "#",
                  ri + 1,
                  " ",
                  row[subItems[0]?.key] ? `- ${row[subItems[0]?.key]}` : ""
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
                  removable && rows.length > minItems && !disabled && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
                    "button",
                    {
                      type: "button",
                      onClick: (e) => {
                        e.stopPropagation();
                        removeRow(ri);
                      },
                      style: {
                        border: 0,
                        background: "transparent",
                        padding: 0,
                        fontSize: 12,
                        color: "var(--td-error-color, #D54941)",
                        cursor: "pointer"
                      },
                      children: msg.delete
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
                    "span",
                    {
                      style: {
                        transform: expanded[ri] ? "rotate(180deg)" : "none",
                        transition: "transform 0.2s"
                      },
                      children: "\u25BE"
                    }
                  )
                ] })
              ]
            }
          ),
          expanded[ri] !== false && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { padding: "4px 12px" }, children: subItems.map((sub, si) => {
            const subField = { value: row[sub.key], disabled: sub.disabled };
            const handleSubChange = (val) => updateRow(ri, sub.key, val);
            return /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
              "div",
              {
                style: {
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 0",
                  borderBottom: si === subItems.length - 1 ? "none" : "1px solid var(--td-component-stroke, #E7E7E7)",
                  gap: 8
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsxs)(
                    "span",
                    {
                      style: {
                        width: 84,
                        flexShrink: 0,
                        fontSize: 15,
                        color: "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))",
                        textAlign: "left"
                      },
                      children: [
                        sub.required && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { style: { color: "var(--td-error-color, #D54941)", marginRight: 2 }, children: "*" }),
                        sub.label || sub.key
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("div", { style: { flex: 1, minWidth: 0 }, children: sub.type === "select" || sub.type === "cascader" ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(SelectControl, { item: sub, field: subField, onChange: handleSubChange }) : sub.type === "date" || sub.type === "dateRange" ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(DateControl, { item: sub, field: subField, onChange: handleSubChange }) : sub.type === "switch" ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(SwitchControl, { item: sub, field: subField, onChange: handleSubChange }) : sub.type === "radioGroup" || sub.type === "checkboxGroup" ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(ChoiceGroupControl, { item: sub, field: subField, onChange: handleSubChange }) : sub.type === "stepper" ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(StepperControl, { item: sub, field: subField, onChange: handleSubChange }) : sub.type === "rate" ? /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(RateControl, { item: sub, field: subField, onChange: handleSubChange }) : /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(InputControl, { item: { ...sub }, field: subField, onChange: handleSubChange }) })
                ]
              },
              sub.key
            );
          }) })
        ]
      },
      ri
    )),
    !disabled && rows.length < maxItems && /* @__PURE__ */ (0, import_jsx_runtime9.jsx)(
      "button",
      {
        type: "button",
        onClick: addRow,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          border: 0,
          background: "transparent",
          fontSize: 14,
          fontWeight: 500,
          color: "var(--td-brand-color, var(--fs-color-primary, #0052D9))",
          cursor: "pointer",
          padding: "6px 0"
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime9.jsx)("span", { children: addText })
      }
    )
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/SearchControl.tsx
var import_react13 = require("react");
var import_react_dom2 = require("react-dom");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/searchHelpers.ts
function buildWebSearchInjects(keyword, itemProps, fields) {
  const injects = { keywords: keyword };
  if (itemProps?.searchType) injects.searchType = itemProps.searchType;
  const reqKeys = Array.isArray(itemProps?.reqExtraKeys) ? itemProps.reqExtraKeys : [];
  for (const ek of reqKeys) {
    if (!ek || !ek.key) continue;
    const sourceKey = ek.sourcePath || ek.key;
    const f = fields?.[sourceKey];
    if (!f) continue;
    if (ek.type === "address") {
      const val = f.value;
      const city = f.city || Array.isArray(val) && val[1] && typeof val[1] === "object" && val[1].name || Array.isArray(val) && val[0] && typeof val[0] === "object" && val[0].name || f.showValue || (typeof val === "string" ? val : "");
      if (city) injects[ek.key] = city;
      continue;
    }
    if (f.value !== void 0) injects[ek.key] = f.value;
  }
  return injects;
}
function normalizeWebSearchOption(option, valueCustomKey) {
  if (typeof option === "string") {
    return { code: option, name: option, raw: { code: option, name: option } };
  }
  const raw = option && typeof option === "object" ? option : {};
  const nameKey = valueCustomKey || "name";
  const name = String(raw[nameKey] ?? raw.name ?? raw.value ?? raw.label ?? "");
  const code = String(raw.code ?? raw.creditCode ?? raw.id ?? raw.value ?? name);
  return { code: code || name, name: name || code, raw };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/SearchControl.tsx
var import_jsx_runtime10 = require("react/jsx-runtime");
function SearchControl({ item, field, formCore, onChange }) {
  const themeCssVars = useFormThemeCssVars();
  const host = useFormWebHostHandlers();
  const msg = useWebMessages();
  const [inputValue, setInputValue] = (0, import_react13.useState)("");
  const [results, setResults] = (0, import_react13.useState)([]);
  const [open, setOpen] = (0, import_react13.useState)(false);
  const [loading, setLoading] = (0, import_react13.useState)(false);
  const [menuBox, setMenuBox] = (0, import_react13.useState)(null);
  const editing = (0, import_react13.useRef)(false);
  const timer = (0, import_react13.useRef)(null);
  const triggerRef = (0, import_react13.useRef)(null);
  const menuRef = (0, import_react13.useRef)(null);
  (0, import_react13.useEffect)(() => {
    if (editing.current) return;
    const value = field?.value;
    if (value && typeof value === "object" && value.name) setInputValue(value.name);
    else setInputValue(value == null ? "" : String(value));
  }, [field?.value]);
  const updateMenuPosition = (0, import_react13.useCallback)(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMenuBox({ top: rect.bottom + 4, left: rect.left, width: rect.width });
  }, []);
  const search = (0, import_react13.useCallback)(async (keyword) => {
    const apiId = item.props?.searchApi;
    const canFetchApi = Boolean(apiId && formCore?.fetchApi);
    const canHostSearch = Boolean(host?.searchSuggest);
    if (!canFetchApi && !canHostSearch) return;
    setLoading(true);
    try {
      let rawData = [];
      if (canFetchApi) {
        const injects = buildWebSearchInjects(keyword, item.props, formCore.fields);
        const response = await formCore.fetchApi(apiId, injects);
        rawData = Array.isArray(response) ? response : response?.data?.list || response?.data || response?.list || [];
      } else if (host?.searchSuggest) {
        rawData = await host.searchSuggest(keyword, { item }) || [];
      }
      const normalized = Array.isArray(rawData) ? rawData.map((row) => normalizeWebSearchOption(row, item.props?.valueCustomKey)).filter((row) => Boolean(row.name || row.code)) : [];
      setResults(normalized);
      if (normalized.length > 0) {
        updateMenuPosition();
        setOpen(true);
      } else {
        setOpen(false);
      }
    } catch {
      setResults([]);
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }, [formCore, item.props, updateMenuPosition]);
  (0, import_react13.useEffect)(() => {
    if (!open) return;
    const onOutside = (event) => {
      const target = event.target;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onViewportChange = () => updateMenuPosition();
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("scroll", onViewportChange, true);
    window.addEventListener("resize", onViewportChange);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("scroll", onViewportChange, true);
      window.removeEventListener("resize", onViewportChange);
    };
  }, [open, updateMenuPosition]);
  (0, import_react13.useEffect)(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const disabled = Boolean(field?.disabled || item.disabled || item.readonly);
  const selectResult = (option) => {
    const normalized = option && option.raw ? option : normalizeWebSearchOption(option, item.props?.valueCustomKey);
    const label = normalized.name;
    setInputValue(label);
    editing.current = false;
    setOpen(false);
    setResults([]);
    const extraResKeys = Array.isArray(item.props?.extraResKeys) ? item.props.extraResKeys.filter(Boolean) : [];
    if (extraResKeys.length > 0) {
      const nextValue = { code: normalized.code, name: label };
      const extraFields = {};
      for (const k of extraResKeys) {
        if (k in normalized.raw) {
          nextValue[k] = normalized.raw[k];
          extraFields[k] = normalized.raw[k];
        }
      }
      onChange?.(
        nextValue,
        "searchChange",
        Object.keys(extraFields).length > 0 ? extraFields : void 0
      );
      return;
    }
    onChange?.(label, "searchChange");
  };
  const menu = open && menuBox && typeof document !== "undefined" ? (0, import_react_dom2.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
      "div",
      {
        ref: menuRef,
        "data-testid": "search-dropdown-portal",
        style: {
          ...themeCssVars,
          position: "fixed",
          top: menuBox.top,
          left: menuBox.left,
          width: menuBox.width,
          zIndex: 1e4,
          maxHeight: 240,
          overflowY: "auto",
          background: "var(--td-bg-color-container, #FFFFFF)",
          border: "1px solid var(--td-component-stroke, #E7E7E7)",
          borderRadius: "var(--td-radius-default, 6px)",
          boxShadow: "0 6px 20px rgba(0, 0, 0, 0.12)"
        },
        children: results.map((option, index) => /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
          "div",
          {
            onMouseDown: (event) => event.preventDefault(),
            onClick: () => selectResult(option),
            style: {
              padding: "10px 12px",
              cursor: "pointer",
              borderBottom: index === results.length - 1 ? "none" : "1px solid var(--td-component-stroke, #E7E7E7)",
              fontSize: 14,
              lineHeight: "20px"
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("div", { style: { color: "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))" }, children: option.name || option.value }),
              (option.code || option.creditCode) && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("small", { style: { color: "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))", fontSize: 12 }, children: option.code || option.creditCode })
            ]
          },
          `${option.code || option.creditCode || option.name || "option"}-${index}`
        ))
      }
    ),
    document.body
  ) : null;
  return /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(import_jsx_runtime10.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
      "div",
      {
        ref: triggerRef,
        style: {
          position: "relative",
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 10px",
          borderRadius: "var(--td-radius-default, 6px)",
          background: "var(--td-bg-color-page, #F3F3F3)"
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime10.jsxs)(
            "svg",
            {
              width: "16",
              height: "16",
              viewBox: "0 0 16 16",
              fill: "none",
              "aria-hidden": "true",
              style: { flexShrink: 0, color: "var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))" },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("circle", { cx: "7.2", cy: "7.2", r: "4.7", stroke: "currentColor", strokeWidth: "1.4" }),
                /* @__PURE__ */ (0, import_jsx_runtime10.jsx)("path", { d: "M10.8 10.8L13.5 13.5", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round" })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            "input",
            {
              type: "text",
              value: inputValue,
              placeholder: item.placeholder || msg.searchPlaceholder(item.label),
              disabled,
              maxLength: item.props?.maxlength > 0 ? item.props.maxlength : void 0,
              onChange: (event) => {
                const value = event.target.value;
                setInputValue(value);
                editing.current = true;
                if (timer.current) clearTimeout(timer.current);
                if (!value.trim()) {
                  setResults([]);
                  setOpen(false);
                  return;
                }
                timer.current = setTimeout(() => void search(value.trim()), 180);
              },
              onFocus: () => {
                if (results.length > 0 && inputValue) {
                  updateMenuPosition();
                  setOpen(true);
                }
              },
              onBlur: () => {
                window.setTimeout(() => {
                  if (editing.current) onChange?.(inputValue.trim(), "inputBlur");
                  editing.current = false;
                  setOpen(false);
                }, 150);
              },
              style: {
                flex: 1,
                minWidth: 0,
                boxSizing: "border-box",
                border: "none",
                outline: "none",
                background: "transparent",
                color: disabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))",
                fontSize: "var(--fs-control-font-size, var(--td-font-size-body-large, 16px))",
                lineHeight: "24px",
                padding: 0,
                minHeight: "var(--fs-control-height, 24px)"
              }
            }
          ),
          loading && /* @__PURE__ */ (0, import_jsx_runtime10.jsx)(
            "span",
            {
              style: {
                flexShrink: 0,
                color: "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))",
                fontSize: 12
              },
              children: msg.searching
            }
          )
        ]
      }
    ),
    menu
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/VerifyCodeControl.tsx
var import_react14 = require("react");
var import_jsx_runtime11 = require("react/jsx-runtime");
function VerifyCodeControl({ item, field, onChange, formCore }) {
  const locale = useWebLocale();
  const msg = useWebMessages();
  const host = useFormWebHostHandlers();
  const disabled = !!(field && field.disabled) || !!item.disabled;
  const [val, setVal] = (0, import_react14.useState)(field?.value == null ? "" : String(field.value));
  const [remain, setRemain] = (0, import_react14.useState)(0);
  const [sending, setSending] = (0, import_react14.useState)(false);
  const [hostError, setHostError] = (0, import_react14.useState)("");
  const countTime = Number(item.props?.countTime) || 60;
  const verifyText = item.props?.verifyText || item.props?.reVerifyText || msg.verifyCodeButton;
  (0, import_react14.useEffect)(() => {
    setVal(field?.value == null || field?.value === "" ? "" : String(field.value));
  }, [field?.value]);
  (0, import_react14.useEffect)(() => {
    if (remain <= 0) return void 0;
    const timer = setInterval(() => {
      setRemain((n) => n <= 1 ? 0 : n - 1);
    }, 1e3);
    return () => clearInterval(timer);
  }, [remain > 0]);
  function resolveBoundMobile() {
    const fields = formCore?.fields || {};
    const explicitKey = item.props?.mobileKey || item.props?.bindMobileKey || item.props?.phoneFieldKey;
    if (explicitKey && explicitKey in fields) {
      return { hasBoundField: true, value: String(fields[explicitKey]?.value ?? "").trim() };
    }
    const candidateKeys = ["mobile", "phone", "phoneNumber", "mobileNo", "phone_number"];
    for (const k of candidateKeys) {
      if (k in fields) {
        return { hasBoundField: true, value: String(fields[k]?.value ?? "").trim() };
      }
    }
    return { hasBoundField: false, value: "" };
  }
  async function onSend() {
    if (disabled || remain > 0 || sending) return;
    setHostError("");
    const bound = resolveBoundMobile();
    if (bound.hasBoundField) {
      if (!bound.value) {
        setHostError(msg.verifyMobileRequired);
        return;
      }
      const check = validateWebCnMobile(bound.value, {
        allowInternational: Boolean(item.props?.allowInternational),
        locale
      });
      if (!check.valid) {
        setHostError(check.reason || msg.verifyMobileInvalid);
        return;
      }
    }
    setSending(true);
    try {
      if (host?.sendVerifyCode) {
        await host.sendVerifyCode({
          item,
          mobile: bound.value || void 0
        });
      }
      setRemain(countTime);
    } catch (e) {
      setHostError(e?.message || msg.verifySendFailed);
    } finally {
      setSending(false);
    }
  }
  const btnDisabled = disabled || remain > 0 || sending;
  return /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { style: { width: "100%" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime11.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 12, width: "100%" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        "input",
        {
          type: "text",
          inputMode: "numeric",
          value: val,
          placeholder: item.placeholder || msg.verifyCodePlaceholder,
          disabled,
          maxLength: Number(item.props?.maxlength) || 6,
          onChange: (e) => setVal(e.currentTarget.value),
          onBlur: () => onChange?.(val.trim(), "inputBlur"),
          style: {
            flex: 1,
            minWidth: 0,
            border: "none",
            outline: "none",
            background: "transparent",
            color: disabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))",
            fontSize: "var(--fs-control-font-size, var(--td-font-size-body-large, 16px))",
            lineHeight: "24px"
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        "span",
        {
          "aria-hidden": "true",
          style: {
            width: 1,
            height: 16,
            background: "var(--td-component-stroke, #E7E7E7)",
            flexShrink: 0
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
        "button",
        {
          type: "button",
          disabled: btnDisabled,
          onClick: () => {
            void onSend();
          },
          style: {
            flexShrink: 0,
            border: "none",
            background: "transparent",
            color: btnDisabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : "var(--td-brand-color, var(--fs-color-primary, #0052D9))",
            fontSize: 16,
            lineHeight: "24px",
            cursor: btnDisabled ? "not-allowed" : "pointer",
            padding: 0
          },
          children: remain > 0 ? `${remain}s` : sending ? msg.verifyCodeSending : verifyText
        }
      )
    ] }),
    hostError ? /* @__PURE__ */ (0, import_jsx_runtime11.jsx)(
      "div",
      {
        style: {
          fontSize: "var(--td-font-size-body-small, 12px)",
          color: "var(--td-error-color, #D54941)",
          marginTop: 4
        },
        children: hostError
      }
    ) : null
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/ImageUploadControl.tsx
var import_react15 = require("react");
var import_jsx_runtime12 = require("react/jsx-runtime");
function normalizeUrls(v) {
  if (Array.isArray(v)) return v.map(String).filter(Boolean);
  if (typeof v === "string" && v) return [v];
  return [];
}
function ImageUploadControl({ item, field, onChange }) {
  const locale = useWebLocale();
  const msg = useWebMessages();
  const host = useFormWebHostHandlers();
  const disabled = !!(field && field.disabled) || !!item.disabled;
  const maxCount = Number(item.props?.maxCount) || 1;
  const maxSizeMB = typeof item.props?.maxSizeMB === "number" ? item.props.maxSizeMB : 10;
  const acceptList = Array.isArray(item.props?.accept) ? item.props.accept : typeof item.props?.accept === "string" && item.props.accept ? item.props.accept.split(",").map((s) => s.trim()).filter(Boolean) : void 0;
  const [urls, setUrls] = (0, import_react15.useState)(normalizeUrls(field?.value));
  const [busy, setBusy] = (0, import_react15.useState)(false);
  const [hostError, setHostError] = (0, import_react15.useState)("");
  const [lightboxUrl, setLightboxUrl] = (0, import_react15.useState)(null);
  const inputRef = (0, import_react15.useRef)(null);
  (0, import_react15.useEffect)(() => {
    setUrls(normalizeUrls(field?.value));
  }, [field?.value]);
  const canAdd = urls.length < maxCount && !disabled && !busy;
  async function applyFiles(files) {
    if (!files.length || disabled) return;
    setHostError("");
    const room = maxCount - urls.length;
    const slice = files.slice(0, Math.max(0, room));
    if (!slice.length) return;
    for (const file of slice) {
      const check = validateWebUploadFile(
        { name: file.name, size: file.size, type: file.type },
        { maxSizeMB, accept: acceptList, locale }
      );
      if (!check.valid) {
        setHostError(check.reason || msg.uploadImageInvalid);
        return;
      }
    }
    setBusy(true);
    try {
      let nextUrls;
      if (host?.uploadFile) {
        const uploaded = [];
        for (const file of slice) {
          const res = await host.uploadFile(
            { name: file.name, size: file.size, raw: file },
            { item }
          );
          if (!res?.url) throw new Error(msg.uploadMissingUrl);
          uploaded.push(res.url);
        }
        nextUrls = [...urls, ...uploaded];
      } else {
        nextUrls = [...urls, ...slice.map((file) => URL.createObjectURL(file))];
      }
      setUrls(nextUrls);
      onChange?.(nextUrls, "pickChange");
    } catch (e) {
      setHostError(e?.message || msg.uploadFailed);
    } finally {
      setBusy(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { style: { width: "100%", paddingTop: 4 }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)("div", { style: { display: "flex", flexWrap: "wrap", gap: 8 }, children: [
      urls.map((url, index) => /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
        "div",
        {
          style: {
            position: "relative",
            width: 80,
            height: 80,
            borderRadius: "var(--td-radius-default, 6px)",
            overflow: "hidden",
            background: "var(--td-bg-color-page, #F3F3F3)"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              "img",
              {
                src: url,
                alt: "",
                onClick: () => setLightboxUrl(url),
                style: { width: "100%", height: "100%", objectFit: "cover", display: "block", cursor: "zoom-in" }
              }
            ),
            !disabled && /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
              "button",
              {
                type: "button",
                "aria-label": msg.uploadDeleteAria,
                onClick: () => {
                  const next = urls.filter((_, i) => i !== index);
                  setUrls(next);
                  onChange?.(next, "pickChange");
                },
                style: {
                  position: "absolute",
                  top: 0,
                  right: 0,
                  width: 20,
                  height: 20,
                  border: "none",
                  borderRadius: "0 0 0 6px",
                  background: "rgba(0,0,0,.55)",
                  color: "#fff",
                  fontSize: 13,
                  lineHeight: "20px",
                  cursor: "pointer",
                  padding: 0
                },
                children: "\xD7"
              }
            )
          ]
        },
        `${url}-${index}`
      )),
      canAdd && /* @__PURE__ */ (0, import_jsx_runtime12.jsxs)(
        "button",
        {
          type: "button",
          onClick: () => inputRef.current?.click(),
          style: {
            width: 80,
            height: 80,
            border: 0,
            borderRadius: "var(--td-radius-default, 6px)",
            background: "var(--td-bg-color-page, #F3F3F3)",
            color: "var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))",
            fontSize: 24,
            cursor: "pointer",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { style: { lineHeight: 1 }, children: "+" }),
            /* @__PURE__ */ (0, import_jsx_runtime12.jsx)("span", { style: { fontSize: 12, lineHeight: 1 }, children: busy ? "\u2026" : item.placeholder || msg.uploadText })
          ]
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
        "input",
        {
          ref: inputRef,
          type: "file",
          accept: "image/*",
          multiple: maxCount > 1,
          hidden: true,
          onChange: (e) => {
            const files = Array.from(e.currentTarget.files || []);
            e.currentTarget.value = "";
            void applyFiles(files);
          }
        }
      )
    ] }),
    hostError ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      "div",
      {
        style: {
          fontSize: "var(--td-font-size-body-small, 12px)",
          color: "var(--td-error-color, #D54941)",
          marginTop: 4
        },
        children: hostError
      }
    ) : null,
    lightboxUrl ? /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
      "div",
      {
        role: "dialog",
        "aria-label": msg.uploadPreviewAria,
        onClick: () => setLightboxUrl(null),
        style: {
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.85)",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime12.jsx)(
          "img",
          {
            src: lightboxUrl,
            alt: msg.uploadPreviewAlt,
            style: { maxWidth: "100%", maxHeight: "85vh", borderRadius: 10, objectFit: "contain" }
          }
        )
      }
    ) : null
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/SliderControl.tsx
var import_react16 = require("react");
var import_jsx_runtime13 = require("react/jsx-runtime");
function SliderControl({ item, field, onChange }) {
  const msg = useWebMessages();
  const disabled = !!(field && field.disabled) || !!item.disabled;
  const min = Number(item.props?.min ?? 0);
  const max = Number(item.props?.max ?? 100);
  const step = Number(item.props?.step ?? 1);
  const toNumber = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : min;
  };
  const [val, setVal] = (0, import_react16.useState)(toNumber(field?.value));
  (0, import_react16.useEffect)(() => {
    setVal(toNumber(field?.value));
  }, [field?.value]);
  return /* @__PURE__ */ (0, import_jsx_runtime13.jsxs)("div", { style: { display: "flex", alignItems: "center", gap: 12, width: "100%" }, children: [
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
      "input",
      {
        type: "range",
        min,
        max,
        step,
        value: val,
        disabled,
        "aria-label": item.label || msg.sliderFallbackAria,
        onChange: (e) => setVal(Number(e.currentTarget.value)),
        onMouseUp: (e) => onChange?.(Number(e.target.value), "pickChange"),
        onTouchEnd: (e) => onChange?.(Number(e.target.value), "pickChange"),
        onBlur: (e) => onChange?.(Number(e.currentTarget.value), "pickChange"),
        style: {
          flex: 1,
          minWidth: 0,
          accentColor: "var(--td-brand-color, var(--fs-color-primary, #0052D9))"
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime13.jsx)(
      "span",
      {
        style: {
          flexShrink: 0,
          minWidth: 32,
          textAlign: "right",
          fontSize: "var(--td-font-size-body-large, 16px)",
          color: disabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))"
        },
        children: val
      }
    )
  ] });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/ExtensionControl.tsx
var import_react17 = require("react");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/taskRouting.ts
var ADDRESS_TYPES = /* @__PURE__ */ new Set(["address", "address5", "addressPinyin"]);
var WEB_TASK_TYPE_LABELS = {
  signature: "\u624B\u5199\u7B7E\u540D",
  business_agency: "\u4E1A\u52A1\u529E\u7406\u673A\u6784",
  taxLink: "\u7A0E\u52A1\u6388\u6743",
  taxLInk: "\u7A0E\u52A1\u6388\u6743",
  tianxun_paas_auth: "\u5929\u8BAF\u6388\u6743",
  standard_tianxun_paas_auth: "\u5929\u8BAF\u6388\u6743",
  re_credit_living: "\u6D3B\u4F53\u68C0\u6D4B",
  face_verify_sign: "\u4EBA\u8138\u6838\u8EAB\u7B7E\u7F72",
  company_seal: "\u516C\u53F8\u5370\u7AE0",
  houseDataSource: "\u623F\u4EA7\u6570\u636E\u6E90\u6388\u6743",
  owner_list: "\u5173\u8054\u65B9\u4FE1\u606F",
  navigate_h5_tax_copy: "\u590D\u5236\u7A0E\u52A1\u94FE\u63A5",
  inqure_tax_administartion: "\u7A0E\u52A1\u67E5\u8BE2",
  h5_jump: "H5 \u8DF3\u8F6C",
  xinge_authorize: "\u4FE1\u9E3D\u6388\u6743",
  business_info: "\u7ECF\u8425\u4FE1\u606F",
  contact_info: "\u8054\u7CFB\u4EBA\u4FE1\u606F",
  card_info_auth: "\u8EAB\u4EFD\u8BC1\u8BA4\u8BC1",
  outside_authorize: "\u5916\u90E8\u6388\u6743",
  subForm: "\u5B50\u8868\u5355",
  checkCard: "\u7ED1\u5361\u9A8C\u5361",
  wxBill: "\u5FAE\u4FE1\u8D26\u5355",
  signDoc: "\u7B7E\u7AE0\u7B7E\u7F72",
  auth_contract: "\u6388\u6743\u7B7E\u7F72",
  bank_bill_files: "\u6D41\u6C34\u91C7\u96C6",
  map: "\u5730\u56FE\u9009\u70B9"
};
var KNOWN_TASK_KEYS = new Set(
  Object.keys(WEB_TASK_TYPE_LABELS).filter((k) => k !== "map")
);
function inferCategory(taskType) {
  if (taskType === "re_credit_living" || taskType === "face_verify_sign") return "CUSTOMER_TASK";
  if (taskType === "navigate_h5_tax_copy") return "inline";
  return "TASKS";
}
function resolveWebTaskMeta(item) {
  if (!item) return null;
  const type = String(item.type || "");
  if (ADDRESS_TYPES.has(type)) return null;
  const props = item.props || {};
  const propTaskType = typeof props.taskType === "string" ? props.taskType.trim() : "";
  const propTaskCategory = typeof props.taskCategory === "string" ? props.taskCategory.trim() : "";
  const key = String(item.key || "");
  if (type === "task" || type === "signature") {
    const taskType = propTaskType || (type === "signature" ? "signature" : key || "subForm");
    return {
      isTask: true,
      taskType,
      taskCategory: propTaskCategory || inferCategory(taskType),
      label: WEB_TASK_TYPE_LABELS[taskType] || "\u5916\u8DF3\u4EFB\u52A1"
    };
  }
  if (propTaskType || propTaskCategory) {
    const taskType = propTaskType || key || "subForm";
    return {
      isTask: true,
      taskType,
      taskCategory: propTaskCategory || inferCategory(taskType),
      label: WEB_TASK_TYPE_LABELS[taskType] || "\u5916\u8DF3\u4EFB\u52A1"
    };
  }
  if (key && KNOWN_TASK_KEYS.has(key)) {
    return {
      isTask: true,
      taskType: key,
      taskCategory: inferCategory(key),
      label: WEB_TASK_TYPE_LABELS[key] || "\u5916\u8DF3\u4EFB\u52A1"
    };
  }
  return null;
}
function isWebTaskCompleted(field) {
  if (!field) return false;
  const v = field.value;
  if (v === true) return true;
  if (typeof v === "string") return v.trim().length > 0;
  if (typeof v === "number") return Number.isFinite(v);
  if (Array.isArray(v)) return v.length > 0;
  if (v && typeof v === "object") {
    return Object.values(v).some(
      (val) => val !== void 0 && val !== null && String(val).trim().length > 0
    );
  }
  return Boolean(field.showValue && String(field.showValue).trim());
}
function formatWebTaskStatusText(meta, field) {
  if (field?.showValue && String(field.showValue).trim()) return String(field.showValue).trim();
  if (field?.value && typeof field.value === "object" && field.value.name && String(field.value.name).trim()) {
    return String(field.value.name).trim();
  }
  if (isWebTaskCompleted(field)) return "\u5DF2\u5B8C\u6210";
  if (meta.taskType === "signature") return "\u53BB\u7B7E\u540D";
  if (meta.taskType === "map") return "\u53BB\u9009\u70B9";
  return "\u53BB\u529E\u7406";
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/controls/ExtensionControl.tsx
var import_jsx_runtime14 = require("react/jsx-runtime");
function resolveExtensionNote(type, msg) {
  if (type === "signature") return msg.extensionSignatureHint;
  if (type === "task") return msg.extensionTaskHint;
  if (type === "custom") return msg.extensionCustomHint;
  return msg.extensionDefaultHint;
}
function ExtensionControl({ item, field, onChange, formCore }) {
  const host = useFormWebHostHandlers();
  const msg = useWebMessages();
  const [launchedNote, setLaunchedNote] = (0, import_react17.useState)("");
  const disabled = !!(field && field.disabled) || !!item?.disabled;
  const taskMeta = resolveWebTaskMeta(item);
  if (taskMeta) {
    const completed = isWebTaskCompleted(field);
    const statusText = formatWebTaskStatusText(taskMeta, field);
    const handleLaunch = async () => {
      if (disabled) return;
      const payload = {
        key: item.key,
        taskType: taskMeta.taskType,
        taskCategory: taskMeta.taskCategory,
        item,
        field
      };
      if (formCore && typeof formCore.emit === "function") {
        formCore.emit("controlJump", payload);
      }
      if (host?.launchTask) {
        try {
          const result = await host.launchTask(payload);
          if (result !== void 0) {
            onChange?.(result, "taskComplete");
            setLaunchedNote("");
            return;
          }
        } catch {
          return;
        }
      }
      setLaunchedNote(msg.extensionLaunchedNote(taskMeta.label, taskMeta.taskType));
    };
    return /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)("div", { style: { width: "100%" }, children: [
      /* @__PURE__ */ (0, import_jsx_runtime14.jsxs)(
        "button",
        {
          type: "button",
          disabled,
          "data-testid": `task-trigger-${taskMeta.taskType}`,
          onClick: () => void handleLaunch(),
          style: {
            width: "100%",
            minHeight: "var(--fs-control-height, 24px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "transparent",
            border: 0,
            padding: 0,
            textAlign: "left",
            cursor: disabled ? "not-allowed" : "pointer",
            fontSize: "var(--fs-control-font-size, var(--td-font-size-body-large, 16px))",
            lineHeight: "24px"
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
              "span",
              {
                style: {
                  flex: 1,
                  color: disabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : completed ? "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))" : "var(--td-brand-color, var(--fs-color-primary, #0052D9))"
                },
                children: statusText
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(RightChevron, { disabled })
          ]
        }
      ),
      launchedNote ? /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
        "div",
        {
          style: {
            marginTop: 4,
            fontSize: "var(--td-font-size-body-small, 12px)",
            color: "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))",
            lineHeight: "18px"
          },
          children: launchedNote
        }
      ) : null
    ] });
  }
  const note = resolveExtensionNote(String(item?.type || ""), msg);
  return /* @__PURE__ */ (0, import_jsx_runtime14.jsx)(
    "div",
    {
      "data-testid": `extension-placeholder-${item?.type || "unknown"}`,
      style: {
        padding: "8px 12px",
        borderRadius: "var(--td-radius-default, 6px)",
        background: "var(--td-bg-color-page, #F3F3F3)",
        color: "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))",
        fontSize: "var(--td-font-size-body-small, 12px)",
        lineHeight: "18px"
      },
      children: note
    }
  );
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/FormItem.tsx
var import_render3 = require("@agentprismform/render");

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/controlMap.ts
var CONTROL_MAP = {
  input: "InputControl",
  textarea: "InputControl",
  number: "InputControl",
  idcard: "InputControl",
  phone: "InputControl",
  bankCard: "InputControl",
  custom: "ExtensionControl",
  signature: "ExtensionControl",
  task: "ExtensionControl",
  select: "SelectControl",
  cascader: "CascaderControl",
  address: "AddressControl",
  address5: "AddressControl",
  addressPinyin: "AddressControl",
  search: "SearchControl",
  agreement: "AgreementControl",
  list: "ListControl",
  date: "DateControl",
  dateRange: "DateControl",
  verifyCode: "VerifyCodeControl",
  imageUpload: "ImageUploadControl",
  fileUpload: "FileUploadControl",
  slider: "SliderControl",
  switch: "SwitchControl",
  radioGroup: "ChoiceGroupControl",
  checkboxGroup: "ChoiceGroupControl",
  stepper: "StepperControl",
  rate: "RateControl"
};
function resolveWebControlName(type) {
  return CONTROL_MAP[type] || "InputControl";
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/customControls.ts
function resolveWebCustomControl(customControls, item) {
  if (!customControls || !item) return null;
  if (item.key && customControls[item.key]) return customControls[item.key];
  if (item.type && customControls[item.type]) return customControls[item.type];
  const renderName = typeof item.render === "string" ? item.render : "";
  if (renderName && customControls[renderName]) return customControls[renderName];
  const propName = typeof item.props?.customControl === "string" ? item.props.customControl : "";
  if (propName && customControls[propName]) return customControls[propName];
  return null;
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/FormItem.tsx
var import_jsx_runtime15 = require("react/jsx-runtime");
var COMPONENT_REGISTRY = {
  InputControl,
  SelectControl,
  CascaderControl,
  AddressControl,
  SearchControl,
  AgreementControl,
  ListControl,
  DateControl,
  VerifyCodeControl,
  ImageUploadControl,
  FileUploadControl,
  SliderControl,
  SwitchControl,
  ChoiceGroupControl,
  StepperControl,
  RateControl,
  ExtensionControl
};
var ALWAYS_HIDE_LABEL_TYPES = /* @__PURE__ */ new Set(["agreement", "list"]);
var AUTO_TOP_WHEN_DEFAULT_LEFT = /* @__PURE__ */ new Set([
  "textarea",
  "imageUpload",
  "fileUpload",
  "radioGroup",
  "checkboxGroup",
  "dateRange"
]);
function readThemeLabelPosition() {
  if (typeof document === "undefined") return null;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--fs-label-position").trim();
  return raw === "top" || raw === "left" ? raw : null;
}
function FormItem({
  item,
  field,
  onFieldChange,
  isLast,
  selected,
  onSelect,
  themeLabelPosition,
  formCore,
  readOnly = false,
  onTelemetry,
  customControls,
  renderControl
}) {
  const [revealSensitive, setRevealSensitive] = (0, import_react18.useState)(false);
  const focusStartRef = (0, import_react18.useRef)(0);
  const prevErrRef = (0, import_react18.useRef)("");
  const locale = useWebLocale();
  const msg = useWebMessages();
  const hostHandlers = useFormWebHostHandlers();
  const taskMeta = resolveWebTaskMeta(item);
  const CustomControl = resolveWebCustomControl(customControls, item);
  const Control = taskMeta ? COMPONENT_REGISTRY.ExtensionControl : COMPONENT_REGISTRY[resolveWebControlName(item.type)];
  const algoCheck = runWebAlgorithmCheck(item, field?.value, locale);
  const rawFieldErr = field?.errMsg || (!algoCheck.valid ? algoCheck.reason || "" : "");
  const effectiveErrMsg = locale === "en-US" && rawFieldErr === "\u5B57\u6BB5\u4E0D\u80FD\u4E3A\u7A7A" ? msg.valRequired : rawFieldErr;
  const hasError = !!effectiveErrMsg;
  const isDisabled = !!(field && field.disabled) || !!item.disabled;
  const isRequired = typeof field?.required === "boolean" ? field.required : Boolean(item.required);
  const isVisible = typeof field?.visible === "boolean" ? field.visible : item.visible !== false;
  const hideLabel = ALWAYS_HIDE_LABEL_TYPES.has(item.type) || !item.label;
  const themePos = themeLabelPosition ?? readThemeLabelPosition();
  const defaultFallback = themePos === "top" ? "top" : AUTO_TOP_WHEN_DEFAULT_LEFT.has(item.type) ? "top" : themePos ?? "left";
  const labelPosition = (0, import_render3.resolveLabelPosition)(item.labelPosition, defaultFallback);
  const isTop = labelPosition === "top";
  (0, import_react18.useEffect)(() => {
    const nextErr = effectiveErrMsg ? String(effectiveErrMsg) : "";
    if (nextErr && nextErr !== prevErrRef.current) {
      onTelemetry?.({
        type: "field_error",
        timestamp: Date.now(),
        fieldKey: item.key,
        fieldType: item.type,
        errorMessage: nextErr
      });
    }
    prevErrRef.current = nextErr;
  }, [effectiveErrMsg, item.key, item.type, onTelemetry]);
  if (!isVisible) return null;
  const handleChange = (value, eventType, extraFields) => {
    onTelemetry?.({
      type: "field_change",
      timestamp: Date.now(),
      fieldKey: item.key,
      fieldType: item.type
    });
    if (onFieldChange) {
      onFieldChange({ key: item.key, value, eventType, extraFields });
    }
  };
  const handleFocus = () => {
    focusStartRef.current = Date.now();
    onTelemetry?.({
      type: "field_focus",
      timestamp: focusStartRef.current,
      fieldKey: item.key,
      fieldType: item.type
    });
  };
  const handleBlur = () => {
    const durationMs = focusStartRef.current ? Date.now() - focusStartRef.current : 0;
    focusStartRef.current = 0;
    onTelemetry?.({
      type: "field_blur",
      timestamp: Date.now(),
      fieldKey: item.key,
      fieldType: item.type,
      durationMs
    });
  };
  if (readOnly) {
    const sensitive = isWebSensitiveField(item);
    const rawReview = formatWebReviewValue(item, field, locale);
    const displayReview = !rawReview ? msg.reviewEmpty : sensitive && !revealSensitive ? maskWebSensitiveValue(String(field?.value ?? rawReview), item) : rawReview;
    return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
      "div",
      {
        "data-field-key": item.key,
        "data-testid": "web-review-row",
        style: {
          padding: `var(--fs-spacing-item-padding-y, 14px) var(--fs-spacing-item-padding-x, 16px)`,
          borderBottom: isLast ? "none" : "1px solid var(--td-component-stroke, var(--fs-color-divider, #E7E7E7))",
          display: "flex",
          flexDirection: "column",
          gap: 4
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { style: { fontSize: 12.5, color: "var(--fs-label-color, #475569)", fontWeight: 500 }, children: item.label || taskMeta?.label || item.key }),
            sensitive && rawReview ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
              "button",
              {
                type: "button",
                "data-testid": "web-review-mask-toggle",
                onClick: () => setRevealSensitive((v) => !v),
                style: {
                  border: 0,
                  borderRadius: 999,
                  padding: "2px 8px",
                  fontSize: 11,
                  fontWeight: 600,
                  background: "var(--fs-brand-soft, #EEF4FF)",
                  color: "var(--fs-brand, #0F52BA)",
                  cursor: "pointer"
                },
                children: revealSensitive ? msg.reviewHide : msg.reviewReveal
              }
            ) : null
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            "div",
            {
              style: {
                fontSize: 15,
                fontWeight: rawReview ? 500 : 400,
                color: rawReview ? "var(--td-text-color-primary, #0F172A)" : "#94A3B8",
                lineHeight: "22px",
                wordBreak: "break-all"
              },
              children: displayReview
            }
          )
        ]
      }
    );
  }
  const customCtx = {
    item,
    field,
    value: field?.value,
    disabled: isDisabled,
    readOnly,
    errMsg: effectiveErrMsg,
    formCore,
    hostHandlers: hostHandlers ?? null,
    onChange: handleChange,
    onFocus: handleFocus,
    onBlur: handleBlur
  };
  const renderedByFn = renderControl ? renderControl(customCtx) : void 0;
  return /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)(
    "div",
    {
      "data-field-key": item.key,
      "data-has-error": hasError ? "1" : void 0,
      "data-custom-control": renderedByFn !== void 0 || CustomControl ? "1" : void 0,
      "data-label-position": labelPosition,
      onClick: () => onSelect && onSelect(item.key),
      style: {
        display: "flex",
        flexDirection: isTop ? "column" : "row",
        alignItems: isTop ? "stretch" : "flex-start",
        padding: `var(--fs-spacing-item-padding-y, 16px) var(--fs-spacing-item-padding-x, 16px)`,
        minHeight: "var(--fs-spacing-item-min-height, 56px)",
        boxSizing: "border-box",
        gap: isTop ? 6 : 0,
        borderBottom: isLast ? "none" : "1px solid var(--td-component-stroke, var(--fs-color-divider, #E7E7E7))",
        background: selected ? "var(--td-brand-color-light, #f2f3ff)" : "transparent",
        cursor: onSelect ? "pointer" : "default",
        borderLeft: selected ? "3px solid var(--td-brand-color, var(--fs-color-primary, #0052D9))" : "3px solid transparent",
        transition: "background 0.15s, border-color 0.15s"
      },
      children: [
        !hideLabel && /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { style: {
          width: isTop ? "100%" : "var(--fs-label-width, 96px)",
          flexShrink: 0,
          fontSize: "var(--fs-label-font-size, var(--td-font-size-body-large, 16px))",
          color: isDisabled ? "var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))" : "var(--fs-label-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))",
          textAlign: "left",
          lineHeight: "24px",
          paddingRight: isTop ? 0 : 12,
          marginBottom: isTop ? 2 : 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: isTop ? "normal" : "nowrap"
        }, children: [
          isRequired && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("span", { style: { color: "var(--fs-label-required-color, var(--td-error-color, #D54941))", marginRight: 2 }, children: "*" }),
          item.label
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime15.jsxs)("div", { style: { flex: 1, minWidth: 0, width: isTop ? "100%" : void 0 }, children: [
          renderedByFn !== void 0 ? renderedByFn : CustomControl ? /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(CustomControl, { ...customCtx }) : /* @__PURE__ */ (0, import_jsx_runtime15.jsx)(
            Control,
            {
              item,
              field,
              onChange: handleChange,
              onFocus: handleFocus,
              onBlur: handleBlur,
              formCore
            }
          ),
          hasError && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { style: { fontSize: "var(--td-font-size-body-small, 12px)", color: "var(--td-error-color, var(--fs-color-error, #D54941))", marginTop: 4, lineHeight: "20px" }, children: effectiveErrMsg }),
          !hasError && field?.warningMsg && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { style: { fontSize: "var(--td-font-size-body-small, 12px)", color: "var(--td-warning-color, #ED7B2F)", marginTop: 4, lineHeight: "20px" }, children: field.warningMsg }),
          item.help && !hasError && /* @__PURE__ */ (0, import_jsx_runtime15.jsx)("div", { style: { fontSize: "var(--td-font-size-body-small, 12px)", color: "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))", marginTop: 4, lineHeight: "20px" }, children: item.help })
        ] })
      ]
    }
  );
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/modernSkin.ts
var WEB_MODERN_SKIN_LIST = [
  {
    id: "fin-minimal",
    name: "A \xB7 \u73B0\u4EE3\u91D1\u878D\u6781\u7B80\u98CE",
    shortName: "A \u91D1\u878D\u6781\u7B80",
    defaultLabelPosition: "top"
  },
  {
    id: "clean-outline",
    name: "B \xB7 \u6781\u7B80\u7EBF\u6846\u9AD8\u6548\u98CE",
    shortName: "B \u6781\u7B80\u7EBF\u6846",
    defaultLabelPosition: "top"
  },
  {
    id: "bank-card",
    name: "C \xB7 \u56FD\u6C11\u94F6\u884C\u5361\u7247\u98CE",
    shortName: "C \u56FD\u6C11\u94F6\u884C",
    defaultLabelPosition: "left",
    showTrustBar: true
  }
];
function hexToRgba(hex, alpha) {
  const m = hex.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (!m) return `rgba(15, 82, 186, ${alpha})`;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${alpha})`;
}
function resolveWebModernCssVars(skin = "tdesign", override) {
  if (!skin || skin === "tdesign") return {};
  const presets = {
    "fin-minimal": {
      "--fs-container-bg": "#F5F6FA",
      "--fs-color-card-bg": "#FFFFFF",
      "--fs-group-radius": "16px",
      "--fs-card-border": "1px solid rgba(15, 23, 42, 0.06)",
      "--fs-card-shadow": "0 2px 12px rgba(15, 23, 42, 0.035)",
      "--td-brand-color": "#0F52BA",
      "--fs-color-primary": "#0F52BA",
      "--fs-brand": "#0F52BA",
      "--fs-brand-soft": "#EEF4FF",
      "--fs-color-divider": "rgba(15, 23, 42, 0.07)",
      "--td-component-stroke": "rgba(15, 23, 42, 0.07)",
      "--fs-label-font-size": "13px",
      "--fs-label-color": "#475569",
      "--fs-spacing-item-padding-y": "14px",
      "--fs-spacing-item-min-height": "52px"
    },
    "clean-outline": {
      "--fs-container-bg": "#F8FAFC",
      "--fs-color-card-bg": "#FFFFFF",
      "--fs-group-radius": "12px",
      "--fs-card-border": "1px solid #E2E8F0",
      "--fs-card-shadow": "0 1px 2px rgba(15, 23, 42, 0.04)",
      "--td-brand-color": "#2563EB",
      "--fs-color-primary": "#2563EB",
      "--fs-brand": "#2563EB",
      "--fs-brand-soft": "#EFF6FF",
      "--fs-color-divider": "#F1F5F9",
      "--td-component-stroke": "#F1F5F9",
      "--fs-label-font-size": "13px",
      "--fs-label-color": "#3F3F46",
      "--fs-spacing-item-padding-y": "11px",
      "--fs-spacing-item-min-height": "48px"
    },
    "bank-card": {
      "--fs-container-bg": "#F4F5F7",
      "--fs-color-card-bg": "#FFFFFF",
      "--fs-group-radius": "14px",
      "--fs-card-border": "1px solid rgba(0, 0, 0, 0.04)",
      "--fs-card-shadow": "0 2px 8px rgba(0, 0, 0, 0.03)",
      "--td-brand-color": "#1677FF",
      "--fs-color-primary": "#1677FF",
      "--fs-brand": "#1677FF",
      "--fs-brand-soft": "#E6F4FF",
      "--fs-color-divider": "#F0F1F3",
      "--td-component-stroke": "#F0F1F3",
      "--fs-label-font-size": "15px",
      "--fs-label-color": "#111827",
      "--fs-spacing-item-padding-y": "14px",
      "--fs-spacing-item-min-height": "54px"
    }
  };
  const vars = { ...presets[skin] };
  if (override?.brandColor && override.brandColor.trim()) {
    const c = override.brandColor.trim();
    vars["--td-brand-color"] = c;
    vars["--fs-color-primary"] = c;
    vars["--fs-brand"] = c;
    vars["--fs-brand-soft"] = override.brandSoft || hexToRgba(c, 0.09);
  }
  if (override?.cardRadius) {
    vars["--fs-group-radius"] = override.cardRadius;
  }
  if (override?.density === "compact") {
    vars["--fs-spacing-item-padding-y"] = "9px";
    vars["--fs-spacing-item-min-height"] = "44px";
  } else if (override?.density === "comfortable") {
    vars["--fs-spacing-item-padding-y"] = "15px";
  }
  return vars;
}
function resolveWebShowTrustBar(skin = "tdesign", override) {
  if (typeof override?.showTrustBar === "boolean") return override.showTrustBar;
  return skin === "bank-card";
}
function isWebFieldFilled(v) {
  if (v === true) return true;
  if (Array.isArray(v)) return v.length > 0;
  if (v && typeof v === "object") {
    return Object.values(v).some(
      (x) => x !== void 0 && x !== null && String(x).trim() !== ""
    );
  }
  if (typeof v === "string") return v.trim() !== "";
  if (typeof v === "number") return Number.isFinite(v);
  return false;
}
function computeWebFormProgress(groups, fields) {
  let total = 0;
  let filled = 0;
  let requiredTotal = 0;
  let requiredFilled = 0;
  let firstMissingRequiredKey = null;
  for (const g of groups || []) {
    for (const item of g.items || []) {
      const f = fields?.[item.key];
      const isVis = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
      if (!isVis) continue;
      total += 1;
      const ok = isWebFieldFilled(f?.value);
      if (ok) filled += 1;
      const isReq = item.required === true || Array.isArray(item.rules) && item.rules.some((r) => r?.type === "required");
      if (isReq) {
        requiredTotal += 1;
        if (ok) requiredFilled += 1;
        else if (!firstMissingRequiredKey) firstMissingRequiredKey = item.key;
      }
    }
  }
  return {
    total,
    filled,
    percent: total > 0 ? Math.round(filled / total * 100) : 0,
    requiredTotal,
    requiredFilled,
    firstMissingRequiredKey
  };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/FormGroup.tsx
var import_jsx_runtime16 = require("react/jsx-runtime");
function FormGroup({
  group,
  fields,
  onFieldChange,
  selectedKey,
  onSelect,
  themeLabelPosition,
  formCore,
  skin = "tdesign",
  collapsible = false,
  showTrustBar = false,
  readOnly = false,
  onTelemetry,
  customControls,
  renderControl
}) {
  const msg = useWebMessages();
  const items = group.items || [];
  const isModern = skin !== "tdesign";
  const [collapsed, setCollapsed] = (0, import_react19.useState)(false);
  const visibleItems = items.filter((item) => {
    const f = fields[item.key];
    return typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
  });
  const filledCount = visibleItems.filter((it) => isWebFieldFilled(fields[it.key]?.value)).length;
  const errorCount = visibleItems.filter((it) => Boolean(fields[it.key]?.errMsg)).length;
  (0, import_react19.useEffect)(() => {
    if (errorCount > 0 && collapsed) setCollapsed(false);
  }, [errorCount, collapsed]);
  (0, import_react19.useEffect)(() => {
    if (!collapsible && collapsed) setCollapsed(false);
  }, [collapsible, collapsed]);
  if (!onSelect && visibleItems.length === 0) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
    "div",
    {
      "data-group-key": group.key,
      style: { margin: `0 var(--fs-group-margin-x, 16px) var(--fs-group-margin-y, 12px)` },
      children: [
        showTrustBar && /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
          "div",
          {
            "data-testid": "web-modern-trust-bar",
            style: {
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 12px",
              marginBottom: 10,
              borderRadius: 10,
              background: "var(--fs-brand-soft, #E6F4FF)",
              color: "var(--fs-brand, #1677FF)",
              fontSize: 12,
              lineHeight: "16px"
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { children: msg.trustBarText })
          }
        ),
        (group.title || collapsible) && /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
          "div",
          {
            "data-group-title-layout": themeLabelPosition === "top" ? "vertical" : "horizontal",
            onClick: collapsible ? () => setCollapsed((c) => !c) : void 0,
            style: {
              padding: "12px 0 8px",
              display: "flex",
              flexDirection: themeLabelPosition === "top" && !isModern ? "column" : "row",
              alignItems: themeLabelPosition === "top" && !isModern ? "flex-start" : "center",
              justifyContent: "space-between",
              gap: themeLabelPosition === "top" ? 4 : 8,
              fontSize: "var(--fs-group-title-font-size, 14px)",
              color: "var(--fs-group-title-color, var(--td-text-color-secondary, rgba(0, 0, 0, 0.6)))",
              lineHeight: "22px",
              fontWeight: isModern ? 600 : 400,
              cursor: collapsible ? "pointer" : "default",
              userSelect: collapsible ? "none" : void 0
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 6 }, children: [
                /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { children: group.title || msg.defaultGroupTitle }),
                errorCount > 0 && isModern ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                  "span",
                  {
                    style: {
                      fontSize: 11,
                      fontWeight: 600,
                      padding: "1px 6px",
                      borderRadius: 999,
                      background: "#FEF2F2",
                      color: "#DC2626"
                    },
                    children: msg.groupErrorBadge(errorCount)
                  }
                ) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)("span", { style: { display: "inline-flex", alignItems: "center", gap: 6 }, children: [
                group.description ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("span", { style: { fontSize: 12, color: "var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))" }, children: group.description }) : null,
                isModern && visibleItems.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime16.jsxs)(
                  "span",
                  {
                    style: {
                      fontSize: 11,
                      padding: "1px 7px",
                      borderRadius: 999,
                      background: filledCount === visibleItems.length ? "#ECFDF5" : "rgba(15, 23, 42, 0.05)",
                      color: filledCount === visibleItems.length ? "#059669" : "#64748B"
                    },
                    children: [
                      filledCount,
                      "/",
                      visibleItems.length
                    ]
                  }
                ) : null,
                collapsible ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                  "span",
                  {
                    "aria-hidden": "true",
                    style: {
                      fontSize: 13,
                      color: "#94A3B8",
                      transform: collapsed ? "rotate(-90deg)" : "rotate(0deg)",
                      transition: "transform 0.16s ease",
                      display: "inline-block"
                    },
                    children: "\u25BE"
                  }
                ) : null
              ] })
            ]
          }
        ),
        !collapsed && /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
          "div",
          {
            style: {
              background: "var(--fs-color-card-bg, var(--td-bg-color-container, #fff))",
              borderRadius: "var(--fs-group-radius, var(--td-radius-large, 9px))",
              border: isModern ? "var(--fs-card-border, 1px solid rgba(15, 23, 42, 0.06))" : void 0,
              boxShadow: isModern ? "var(--fs-card-shadow, 0 2px 12px rgba(15, 23, 42, 0.035))" : void 0,
              overflow: "hidden"
            },
            children: items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime16.jsx)("div", { style: { padding: "20px 16px", textAlign: "center", color: "var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))", fontSize: 12 }, children: msg.emptyGroupText }) : items.map((item, i) => {
              const field = fields[item.key];
              return /* @__PURE__ */ (0, import_jsx_runtime16.jsx)(
                FormItem,
                {
                  item,
                  field,
                  onFieldChange,
                  isLast: i === items.length - 1,
                  selected: selectedKey === item.key,
                  onSelect,
                  themeLabelPosition,
                  formCore,
                  readOnly,
                  onTelemetry,
                  customControls,
                  renderControl
                },
                item.key || i
              );
            })
          }
        )
      ]
    }
  );
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/FormRender.tsx
var import_jsx_runtime17 = require("react/jsx-runtime");
function FormRender({
  schema,
  fields = {},
  onFieldChange,
  selectedKey,
  onSelect,
  footer,
  formCore,
  hostHandlers = null,
  theme = import_render2.tdesignMobileTheme,
  title,
  labelPosition,
  labelAlign,
  skin = "tdesign",
  themeOverride = null,
  formMode = "flat",
  showProgressBar = false,
  readOnly = false,
  onTelemetry,
  customControls,
  renderControl,
  locale = "zh-CN"
}) {
  const effectiveLocale = normalizeWebLocale(locale);
  const msg = getWebMessages(effectiveLocale);
  const [activeStep, setActiveStep] = (0, import_react20.useState)(0);
  const changeStep = (0, import_react20.useCallback)(
    (nextStep, totalSteps) => {
      setActiveStep(nextStep);
      onTelemetry?.({
        type: "step_change",
        timestamp: Date.now(),
        stepIndex: nextStep,
        stepCount: totalSteps
      });
    },
    [onTelemetry]
  );
  const effectiveLabelPosition = labelAlign || labelPosition || theme.label.position || "left";
  const effectiveTheme = (0, import_react20.useMemo)(
    () => effectiveLabelPosition === theme.label.position ? theme : {
      ...theme,
      label: { ...theme.label, position: effectiveLabelPosition }
    },
    [theme, effectiveLabelPosition]
  );
  const baseCssVars = (0, import_react20.useMemo)(() => (0, import_render2.themeToCssVars)(effectiveTheme), [effectiveTheme]);
  const modernVars = (0, import_react20.useMemo)(
    () => resolveWebModernCssVars(skin, themeOverride),
    [skin, themeOverride]
  );
  const cssVars = (0, import_react20.useMemo)(
    () => ({ ...baseCssVars, ...modernVars }),
    [baseCssVars, modernVars]
  );
  const showTrustBar = (0, import_react20.useMemo)(
    () => resolveWebShowTrustBar(skin, themeOverride),
    [skin, themeOverride]
  );
  const groups = schema?.groups || [];
  const progress = (0, import_react20.useMemo)(
    () => showProgressBar ? computeWebFormProgress(groups, fields) : null,
    [showProgressBar, groups, fields]
  );
  if (!schema || !schema.groups) return null;
  const isStepMode = formMode === "step" && groups.length > 1;
  const safeStep = Math.min(activeStep, Math.max(0, groups.length - 1));
  const visibleGroups = isStepMode ? [groups[safeStep]] : groups;
  const resolvedTitle = (title ?? schema.title ?? "").trim();
  const singleGroupSameTitle = groups.length === 1 && Boolean(resolvedTitle) && String(groups[0]?.title || "").trim() === resolvedTitle;
  return /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(FormWebLocaleContext.Provider, { value: effectiveLocale, children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(FormThemeCssVarsContext.Provider, { value: cssVars, children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(FormWebHostHandlersContext.Provider, { value: hostHandlers, children: /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
    "div",
    {
      className: "fs-form-render-root",
      "data-locale": effectiveLocale,
      "data-label-align": effectiveLabelPosition,
      "data-modern-skin": skin !== "tdesign" ? skin : void 0,
      style: {
        ...cssVars,
        width: "100%",
        maxWidth: "var(--fs-container-max-width, 375px)",
        background: "var(--fs-container-bg, var(--td-bg-color-page, #F3F3F3))",
        margin: "0 auto",
        borderRadius: 0,
        overflow: "visible",
        minHeight: "100%",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box"
      },
      children: [
        resolvedTitle ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
          "div",
          {
            "data-testid": "form-title-header",
            "data-title-layout": "vertical",
            style: {
              padding: "16px 16px 4px",
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 4
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                "div",
                {
                  style: {
                    fontSize: 18,
                    fontWeight: 600,
                    lineHeight: "26px",
                    color: "var(--td-text-color-primary, rgba(0, 0, 0, 0.9))"
                  },
                  children: resolvedTitle
                }
              ),
              schema.description ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                "div",
                {
                  style: {
                    fontSize: 13,
                    lineHeight: "20px",
                    color: "var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))"
                  },
                  children: schema.description
                }
              ) : null
            ]
          }
        ) : null,
        progress && progress.total > 0 ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
          "div",
          {
            "data-testid": "web-form-progress",
            style: { padding: "8px 16px 4px", display: "flex", flexDirection: "column", gap: 5 },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
                "div",
                {
                  style: {
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: 12,
                    color: "#475569"
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime17.jsx)("span", { children: msg.progressLabel(progress.percent, progress.requiredFilled, progress.requiredTotal) }),
                    progress.firstMissingRequiredKey ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                      "button",
                      {
                        type: "button",
                        onClick: () => {
                          const target = progress.firstMissingRequiredKey;
                          if (isStepMode) {
                            const idx = groups.findIndex(
                              (g) => (g.items || []).some((it) => it.key === target)
                            );
                            if (idx >= 0) setActiveStep(idx);
                          }
                          if (typeof document !== "undefined") {
                            const el = document.querySelector(`[data-field-key="${target}"]`);
                            if (el && typeof el.scrollIntoView === "function") {
                              el.scrollIntoView({ behavior: "smooth", block: "center" });
                            }
                          }
                        },
                        style: {
                          border: 0,
                          borderRadius: 999,
                          padding: "2px 8px",
                          fontSize: 11,
                          fontWeight: 600,
                          background: "var(--fs-brand-soft, #EEF4FF)",
                          color: "var(--fs-brand, #0F52BA)",
                          cursor: "pointer"
                        },
                        children: msg.jumpToNextRequired
                      }
                    ) : null
                  ]
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                "div",
                {
                  style: {
                    height: 5,
                    borderRadius: 999,
                    background: "#E2E8F0",
                    overflow: "hidden"
                  },
                  children: /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                    "div",
                    {
                      style: {
                        width: `${progress.percent}%`,
                        height: "100%",
                        background: "var(--fs-brand, #0F52BA)",
                        transition: "width 0.2s ease"
                      }
                    }
                  )
                }
              )
            ]
          }
        ) : null,
        isStepMode ? /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
          "div",
          {
            "data-testid": "web-step-tabs",
            style: {
              display: "flex",
              gap: 6,
              padding: "8px 16px 4px",
              overflowX: "auto"
            },
            children: groups.map((grp, idx) => /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
              "button",
              {
                type: "button",
                onClick: () => changeStep(idx, groups.length),
                style: {
                  border: `1px solid ${safeStep === idx ? "var(--fs-brand, #0F52BA)" : "#E2E8F0"}`,
                  background: safeStep === idx ? "var(--fs-brand, #0F52BA)" : "#FFFFFF",
                  color: safeStep === idx ? "#FFFFFF" : "#475569",
                  borderRadius: 999,
                  padding: "4px 10px",
                  fontSize: 12,
                  fontWeight: safeStep === idx ? 600 : 400,
                  whiteSpace: "nowrap",
                  cursor: "pointer"
                },
                children: [
                  idx + 1,
                  ". ",
                  grp.title || msg.stepFallback(idx + 1)
                ]
              },
              grp.key || idx
            ))
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("div", { style: { flex: 1, paddingTop: 4, paddingBottom: 12 }, children: [
          visibleGroups.map((group, gi) => /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
            FormGroup,
            {
              group: singleGroupSameTitle ? { ...group, title: "" } : group,
              fields,
              onFieldChange,
              selectedKey,
              onSelect,
              themeLabelPosition: effectiveLabelPosition,
              formCore,
              skin,
              collapsible: formMode === "collapsible",
              showTrustBar: showTrustBar && gi === 0,
              readOnly,
              onTelemetry,
              customControls,
              renderControl
            },
            group.key || gi
          )),
          isStepMode ? /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)(
            "div",
            {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "4px 16px 8px"
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                  "button",
                  {
                    type: "button",
                    disabled: safeStep <= 0,
                    onClick: () => changeStep(Math.max(0, safeStep - 1), groups.length),
                    style: {
                      border: "1px solid #CBD5E1",
                      background: "#FFFFFF",
                      color: "#334155",
                      borderRadius: 8,
                      padding: "6px 14px",
                      fontSize: 12,
                      cursor: safeStep <= 0 ? "not-allowed" : "pointer",
                      opacity: safeStep <= 0 ? 0.45 : 1
                    },
                    children: msg.prevStep
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime17.jsxs)("span", { style: { fontSize: 12, color: "#64748B" }, children: [
                  safeStep + 1,
                  " / ",
                  groups.length
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime17.jsx)(
                  "button",
                  {
                    type: "button",
                    disabled: safeStep >= groups.length - 1,
                    onClick: () => changeStep(Math.min(groups.length - 1, safeStep + 1), groups.length),
                    style: {
                      border: "1px solid var(--fs-brand, #0F52BA)",
                      background: "var(--fs-brand, #0F52BA)",
                      color: "#FFFFFF",
                      borderRadius: 8,
                      padding: "6px 14px",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: safeStep >= groups.length - 1 ? "not-allowed" : "pointer",
                      opacity: safeStep >= groups.length - 1 ? 0.45 : 1
                    },
                    children: msg.nextStep
                  }
                )
              ]
            }
          ) : null
        ] }),
        footer
      ]
    }
  ) }) }) });
}
function useFormRender() {
  const [fields, setFields] = (0, import_react20.useState)({});
  const onFieldChange = (0, import_react20.useCallback)((payload) => {
    setFields((prev) => ({
      ...prev,
      [payload.key]: { ...prev[payload.key] || {}, value: payload.value }
    }));
  }, []);
  const setFieldState = (0, import_react20.useCallback)((key, state) => {
    setFields((prev) => ({
      ...prev,
      [key]: { ...prev[key] || {}, ...state }
    }));
  }, []);
  return { fields, onFieldChange, setFieldState };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/components/PrismForm.tsx
var import_jsx_runtime18 = require("react/jsx-runtime");
function createMemoryStorage() {
  const mem = /* @__PURE__ */ new Map();
  return {
    get: (k) => mem.get(k),
    set: (k, v) => mem.set(k, v),
    remove: (k) => mem.delete(k)
  };
}
var PrismForm = (0, import_react21.forwardRef)(function PrismForm2({
  schema = null,
  bundle = null,
  themeConfig = null,
  initialValues,
  skin,
  themeOverride,
  formMode,
  showProgressBar,
  readOnly,
  locale,
  hostHandlers = null,
  customControls,
  renderControl,
  onTelemetry,
  storageAdapter,
  submitText,
  showSubmit = true,
  submitting: externalSubmitting,
  maxWidth = 680,
  footer,
  onSubmit,
  onChange,
  onValidateError
}, ref) {
  const resolvedSchema = schema || bundle?.schema || null;
  const mergedTheme = (0, import_react21.useMemo)(
    () => ({ ...bundle?.themeConfig || {}, ...themeConfig || {} }),
    [bundle?.themeConfig, themeConfig]
  );
  const effectiveSkin = skin || mergedTheme.skin || "fin-minimal";
  const effectiveOverride = themeOverride ?? mergedTheme.override ?? null;
  const effectiveFormMode = formMode || mergedTheme.formMode || "flat";
  const effectiveShowProgress = typeof showProgressBar === "boolean" ? showProgressBar : typeof mergedTheme.showProgressBar === "boolean" ? mergedTheme.showProgressBar : true;
  const effectiveReadOnly = typeof readOnly === "boolean" ? readOnly : Boolean(mergedTheme.readOnly);
  const effectiveLocale = normalizeWebLocale(locale || mergedTheme.locale || "zh-CN");
  const msg = getWebMessages(effectiveLocale);
  const rootRef = (0, import_react21.useRef)(null);
  const coreRef = (0, import_react21.useRef)(null);
  const onChangeRef = (0, import_react21.useRef)(onChange);
  onChangeRef.current = onChange;
  const [fields, setFields] = (0, import_react21.useState)({});
  const [internalSubmitting, setInternalSubmitting] = (0, import_react21.useState)(false);
  const syncFromCore = (0, import_react21.useCallback)((c, notify = false) => {
    if (!c) {
      setFields({});
      return;
    }
    const next = {};
    for (const k of Object.keys(c.fields)) next[k] = { ...c.fields[k] };
    setFields(next);
    if (notify && onChangeRef.current) {
      onChangeRef.current({ values: c.collectFormData({ skipVerify: true }), fields: next });
    }
  }, []);
  const mountCore = (0, import_react21.useCallback)(
    async (targetSchema, initVals) => {
      if (!targetSchema) {
        coreRef.current = null;
        setFields({});
        return;
      }
      const cloned = JSON.parse(JSON.stringify(targetSchema));
      const c = new import_core.FormCore(cloned, storageAdapter || createMemoryStorage());
      coreRef.current = c;
      await c.init(initVals ? { ...initVals } : {});
      syncFromCore(c, false);
    },
    [storageAdapter, syncFromCore]
  );
  (0, import_react21.useEffect)(() => {
    let active = true;
    let boundCore = null;
    const handleAfterChange = () => {
      if (active && boundCore) syncFromCore(boundCore, true);
    };
    if (!resolvedSchema) {
      coreRef.current = null;
      setFields({});
      return void 0;
    }
    const cloned = JSON.parse(JSON.stringify(resolvedSchema));
    const c = new import_core.FormCore(cloned, storageAdapter || createMemoryStorage());
    boundCore = c;
    coreRef.current = c;
    c.init(initialValues ? { ...initialValues } : {}).then(() => {
      if (!active) return;
      c.on("afterChange", handleAfterChange);
      syncFromCore(c, false);
    });
    return () => {
      active = false;
      c.off("afterChange", handleAfterChange);
    };
  }, [resolvedSchema, storageAdapter, syncFromCore]);
  const collectErrors = (0, import_react21.useCallback)(
    (c) => {
      const errors = {};
      let firstErrorKey = null;
      for (const grp of resolvedSchema?.groups || []) {
        for (const item of grp.items || []) {
          const err = c.fields[item.key]?.errMsg;
          if (err) {
            errors[item.key] = String(err);
            if (!firstErrorKey) firstErrorKey = item.key;
          }
        }
      }
      return { firstErrorKey, errors };
    },
    [resolvedSchema]
  );
  const scrollToError = (0, import_react21.useCallback)((key) => {
    if (typeof document === "undefined") return;
    const scope = rootRef.current || document;
    const el = (key ? scope.querySelector(`[data-field-key="${key}"]`) : null) || scope.querySelector('[data-has-error="1"]');
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    const input = el?.querySelector("input, textarea, select");
    input?.focus?.({ preventScroll: true });
  }, []);
  const validate = (0, import_react21.useCallback)(() => {
    const c = coreRef.current;
    if (!c) return false;
    let ok = c.validateAll();
    for (const grp of resolvedSchema?.groups || []) {
      for (const item of grp.items || []) {
        const f = c.fields[item.key];
        if (!f || f.visible === false) continue;
        if (item.type === "agreement" && !f.errMsg) {
          const req = typeof f.required === "boolean" ? f.required : item.required === true || Array.isArray(item.rules) && item.rules.some((r) => r.type === "required");
          const checked = f.value === true || f.value === "1" || f.value === 1 || f.value === "true";
          if (req && !checked) {
            const ruleMsg = Array.isArray(item.rules) ? item.rules.find((r) => r.type === "required")?.message : "";
            const clean = String(item.label || "").trim();
            const fallback = effectiveLocale === "en-US" ? clean && /^(I have read|I agree|Agree)/i.test(clean) ? `Please accept "${clean}"` : `Please read and accept ${clean || "the agreement"}` : clean && /^(我已|已)?阅读并同意/.test(clean) ? `\u8BF7\u5148\u52FE\u9009\u300C${clean}\u300D` : `\u8BF7\u5148\u9605\u8BFB\u5E76\u540C\u610F${clean || "\u76F8\u5173\u534F\u8BAE"}`;
            f.errMsg = String(ruleMsg || fallback);
            ok = false;
          }
        }
      }
    }
    syncFromCore(c, false);
    if (!ok) {
      const errInfo = collectErrors(c);
      onValidateError?.(errInfo);
      scrollToError(errInfo.firstErrorKey);
    }
    return ok;
  }, [collectErrors, effectiveLocale, onValidateError, resolvedSchema, scrollToError, syncFromCore]);
  const getValues = (0, import_react21.useCallback)(() => {
    return coreRef.current ? coreRef.current.collectFormData({ skipVerify: true }) : {};
  }, []);
  const setValue = (0, import_react21.useCallback)(
    (key, value, options) => {
      coreRef.current?.setControlData(key, value, options);
    },
    []
  );
  const reset = (0, import_react21.useCallback)(
    async (nextInitialValues) => {
      const prev = coreRef.current;
      await mountCore(resolvedSchema, nextInitialValues ?? initialValues);
      const nextCore = coreRef.current;
      if (nextCore && nextCore !== prev) {
        nextCore.on("afterChange", () => syncFromCore(nextCore, true));
      }
    },
    [initialValues, mountCore, resolvedSchema, syncFromCore]
  );
  (0, import_react21.useImperativeHandle)(
    ref,
    () => ({
      validate,
      getValues,
      setValue,
      reset,
      getCore: () => coreRef.current
    }),
    [validate, getValues, setValue, reset]
  );
  const handleFieldChange = (0, import_react21.useCallback)(
    ({
      key,
      value,
      eventType
    }) => {
      const c = coreRef.current;
      if (!c) return;
      const hadError = Boolean(c.fields[key]?.errMsg);
      c.setControlData(key, value, {
        eventType: eventType === "inputChange" ? void 0 : eventType,
        ...eventType === "inputChange" && !hadError ? { skipVerify: true } : {}
      });
    },
    []
  );
  const isBusy = Boolean(externalSubmitting || internalSubmitting);
  const handleSubmitClick = (0, import_react21.useCallback)(async () => {
    if (isBusy || effectiveReadOnly) return;
    if (!validate()) return;
    const payload = getValues();
    if (!onSubmit) return;
    setInternalSubmitting(true);
    try {
      await onSubmit(payload);
    } finally {
      setInternalSubmitting(false);
    }
  }, [effectiveReadOnly, getValues, isBusy, onSubmit, validate]);
  if (!resolvedSchema) return null;
  const submitLabel = submitText || mergedTheme.submitText || msg.submitDefault;
  const renderedFooter = footer !== void 0 ? footer : showSubmit && !effectiveReadOnly ? /* @__PURE__ */ (0, import_jsx_runtime18.jsx)("div", { style: { padding: "12px 16px 20px" }, children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    "button",
    {
      type: "button",
      disabled: isBusy,
      onClick: handleSubmitClick,
      style: {
        width: "100%",
        height: 44,
        border: 0,
        borderRadius: 10,
        background: effectiveOverride?.brandColor || "var(--fs-brand, #0F52BA)",
        color: "#FFFFFF",
        fontSize: 15,
        fontWeight: 600,
        cursor: isBusy ? "not-allowed" : "pointer",
        opacity: isBusy ? 0.65 : 1
      },
      children: isBusy ? msg.submitting : submitLabel
    }
  ) }) : null;
  return /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
    "div",
    {
      ref: rootRef,
      style: {
        width: "100%",
        maxWidth: typeof maxWidth === "number" ? `${maxWidth}px` : maxWidth,
        margin: "0 auto",
        ["--fs-container-max-width"]: typeof maxWidth === "number" ? `${maxWidth}px` : maxWidth
      },
      children: /* @__PURE__ */ (0, import_jsx_runtime18.jsx)(
        FormRender,
        {
          schema: resolvedSchema,
          fields,
          formCore: coreRef.current,
          skin: effectiveSkin,
          themeOverride: effectiveOverride,
          formMode: effectiveFormMode,
          showProgressBar: effectiveShowProgress,
          readOnly: effectiveReadOnly,
          locale: effectiveLocale,
          hostHandlers,
          customControls,
          renderControl,
          onTelemetry,
          onFieldChange: handleFieldChange,
          footer: renderedFooter
        }
      )
    }
  );
});
var PrismForm_default = PrismForm;

// output/oss-release/agentprismform-2.0.0-stage/packages/render-web/src/index.ts
var import_render4 = require("@agentprismform/render");
