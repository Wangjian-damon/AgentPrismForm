var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// <stdin>
var stdin_exports = {};
__export(stdin_exports, {
  applyAiIntakeGovernanceAutofix: () => applyAiIntakeGovernanceAutofix,
  auditAiIntakeReadiness: () => auditAiIntakeReadiness,
  suggestAiIntakeGovernancePatches: () => suggestAiIntakeGovernancePatches,
  validateFormSchemaGovernance: () => validateFormSchemaGovernance
});
module.exports = __toCommonJS(stdin_exports);

// packages/form-authoring/src/schema-governance/validate.ts
var KNOWN_RENDERER_CONTROL_TYPES = /* @__PURE__ */ new Set([
  "input",
  "textarea",
  "number",
  "phone",
  "idcard",
  "bankCard",
  "select",
  "search",
  "address",
  "address5",
  "addressPinyin",
  "cascader",
  "date",
  "dateRange",
  "agreement",
  "imageUpload",
  "fileUpload",
  "slider",
  "switch",
  "radioGroup",
  "checkboxGroup",
  "stepper",
  "rate",
  "verifyCode",
  "task",
  "signature",
  "list",
  "custom"
]);
function checkItemControlAndKeys(items, groupKey, seenKeys, allKeys, diagnostics, isSubItemScope = false) {
  const localSeen = isSubItemScope ? /* @__PURE__ */ new Set() : seenKeys;
  for (const item of items) {
    const key = typeof item?.key === "string" ? item.key.trim() : "";
    if (!key) {
      diagnostics.push({
        code: "INVALID_FIELD_KEY",
        severity: "error",
        message: `\u5206\u7EC4\u300C${groupKey}\u300D\u5B58\u5728\u7A7A\u5B57\u6BB5 key`,
        groupKey
      });
    } else {
      if (localSeen.has(key)) {
        diagnostics.push({
          code: "DUPLICATE_FIELD_KEY",
          severity: "error",
          message: `\u5B57\u6BB5 key\u300C${key}\u300D\u91CD\u590D`,
          groupKey,
          fieldKey: key
        });
      }
      localSeen.add(key);
      allKeys.add(key);
    }
    const ctrlType = typeof item?.type === "string" ? item.type : "";
    if (!KNOWN_RENDERER_CONTROL_TYPES.has(ctrlType)) {
      diagnostics.push({
        code: "UNSUPPORTED_CONTROL_TYPE",
        severity: "error",
        message: `\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\u7684\u63A7\u4EF6\u7C7B\u578B\u300C${ctrlType || "(\u7A7A)"}\u300D\u4E0D\u5728\u6E32\u67D3\u5668\u652F\u6301\u5217\u8868\u4E2D`,
        groupKey,
        fieldKey: key || void 0
      });
    }
    if (ctrlType === "list" && Array.isArray(item.subItems)) {
      checkItemControlAndKeys(
        item.subItems,
        groupKey,
        seenKeys,
        allKeys,
        diagnostics,
        true
      );
    }
  }
}
function collectTopLevelKeys(schema) {
  const keys = /* @__PURE__ */ new Set();
  for (const group of schema?.groups || []) {
    for (const item of group?.items || []) {
      const k = typeof item?.key === "string" ? item.key.trim() : "";
      if (k) keys.add(k);
    }
  }
  return keys;
}
function checkRelationsAndApis(items, groupKey, allKeys, declaredApiIds, apiSeverity, diagnostics) {
  for (const item of items) {
    const key = typeof item?.key === "string" ? item.key.trim() : "";
    for (const rel of item?.relations || []) {
      const target = typeof rel?.target === "string" ? rel.target.trim() : "";
      if (!target) continue;
      if (target === key) {
        diagnostics.push({
          code: "RELATION_SELF_LOOP",
          severity: "error",
          message: `\u5B57\u6BB5\u300C${key}\u300D\u7684\u8054\u52A8\u76EE\u6807\u4E0D\u80FD\u6307\u5411\u81EA\u8EAB`,
          groupKey,
          fieldKey: key,
          relationTarget: target
        });
      } else if (!allKeys.has(target)) {
        diagnostics.push({
          code: "RELATION_TARGET_MISSING",
          severity: "error",
          message: `\u5B57\u6BB5\u300C${key}\u300D\u8054\u52A8\u6307\u5411\u4E86\u4E0D\u5B58\u5728\u7684\u5B57\u6BB5\u300C${target}\u300D`,
          groupKey,
          fieldKey: key,
          relationTarget: target
        });
      }
    }
    const apiRefs = [
      item?.serverValidate,
      item?.props?.searchApi,
      item?.props?.uploadApi,
      item?.props?.verifyApi
    ];
    for (const ref of apiRefs) {
      if (typeof ref === "string" && ref.trim() && !declaredApiIds.has(ref.trim())) {
        diagnostics.push({
          code: "API_REF_UNDECLARED",
          severity: apiSeverity,
          message: `\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\u5F15\u7528\u7684\u63A5\u53E3\u300C${ref}\u300D\u672A\u5728 schema.apis \u4E2D\u58F0\u660E`,
          groupKey,
          fieldKey: key || void 0,
          apiId: ref.trim()
        });
      }
    }
    if (item?.type === "list" && Array.isArray(item.subItems)) {
      checkRelationsAndApis(
        item.subItems,
        groupKey,
        allKeys,
        declaredApiIds,
        apiSeverity,
        diagnostics
      );
    }
  }
}
var PLACEHOLDER_LABELS = /* @__PURE__ */ new Set(["\u8F93\u5165\u6846\u6807\u9898", "\u5B57\u6BB5\u6807\u9898", "\u672A\u547D\u540D\u5B57\u6BB5", "Untitled"]);
var LABEL_OPTIONAL_TYPES = /* @__PURE__ */ new Set(["agreement", "signature", "slider", "divider", "section", "html"]);
var OPTION_DRIVEN_TYPES = /* @__PURE__ */ new Set(["select", "radioGroup", "checkboxGroup", "cascader"]);
function extractItemStaticOptions(item) {
  const raw = item?.initOptions || item?.options || item?.props?.options;
  return Array.isArray(raw) ? raw : [];
}
function checkAiIntakeGovernance(schema, diagnostics) {
  const labelCounts = /* @__PURE__ */ new Map();
  const visibleItems = [];
  const hiddenItems = [];
  const visibleRelationTargets = /* @__PURE__ */ new Set();
  for (const group of schema?.groups || []) {
    const groupKey = group?.key || "";
    for (const item of group?.items || []) {
      if (!item) continue;
      for (const rel of item.relations || []) {
        if (rel?.effect === "visible" && typeof rel.target === "string" && rel.target.trim()) {
          visibleRelationTargets.add(rel.target.trim());
        }
      }
      const label = typeof item.label === "string" ? item.label.trim() : "";
      if (item.visible === false) {
        hiddenItems.push({ groupKey, item, label });
        continue;
      }
      visibleItems.push({ groupKey, item, label });
      if (label) {
        labelCounts.set(label, (labelCounts.get(label) || 0) + 1);
      }
    }
  }
  for (const { groupKey, item, label } of hiddenItems) {
    const key = typeof item.key === "string" ? item.key.trim() : "";
    if (!key || !label) continue;
    if (item.extractable === false) continue;
    if (visibleRelationTargets.has(key)) continue;
    if ((labelCounts.get(label) || 0) >= 1) {
      diagnostics.push({
        code: "HIDDEN_MIRROR_LABEL_COLLISION",
        severity: "warning",
        message: `\u9690\u85CF\u955C\u50CF\u5B57\u6BB5\u300C${key}\u300D\u4E0E\u53EF\u89C1\u5B57\u6BB5\u5171\u4EAB\u6807\u7B7E\u300C${label}\u300D\u4E14\u672A\u6807\u8BB0 extractable: false\uFF0C\u5EFA\u8BAE\u663E\u5F0F\u9694\u79BB\u907F\u514D AI \u62BD\u69FD\u4E0E\u8BC4\u6D4B\u5F52\u56E0\u6B67\u4E49`,
        groupKey,
        fieldKey: key
      });
    }
  }
  for (const { groupKey, item, label } of visibleItems) {
    const key = typeof item.key === "string" ? item.key.trim() : "";
    const ctrlType = typeof item.type === "string" ? item.type : "";
    if (label && (labelCounts.get(label) || 0) > 1) {
      diagnostics.push({
        code: "DUPLICATE_FIELD_LABEL",
        severity: "warning",
        message: `\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\u7684\u6807\u7B7E\u300C${label}\u300D\u5728\u540C\u4E00\u8868\u5355\u5185\u91CD\u590D\u51FA\u73B0\uFF0C\u5EFA\u8BAE\u8865\u5145\u6216\u5C55\u793A\u5206\u7EC4\u524D\u7F00\uFF08groupTitle\uFF09\u6D88\u6B67`,
        groupKey,
        fieldKey: key || void 0
      });
    }
    if (PLACEHOLDER_LABELS.has(label) || item.required === true && !LABEL_OPTIONAL_TYPES.has(ctrlType) && !label) {
      diagnostics.push({
        code: "EMPTY_OR_PLACEHOLDER_LABEL",
        severity: "warning",
        message: `\u53EF\u89C1\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\u7F3A\u5C11\u6709\u6548\u8BED\u4E49\u6807\u7B7E\uFF08\u5F53\u524D\u4E3A\u300C${label || "\u7A7A"}\u300D\uFF09\uFF0C\u4F1A\u5F71\u54CD\u4EA4\u4E92\u53EF\u8BBF\u95EE\u6027\u4E0E AI \u610F\u56FE\u62BD\u53D6`,
        groupKey,
        fieldKey: key || void 0
      });
    }
    const staticOptions = extractItemStaticOptions(item);
    if (OPTION_DRIVEN_TYPES.has(ctrlType) && staticOptions.length === 0) {
      diagnostics.push({
        code: "REMOTE_DICT_NO_STATIC_OPTIONS",
        severity: "warning",
        message: `\u9009\u9879\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\uFF08${ctrlType}\uFF09\u672A\u5185\u8054\u9759\u6001 options\uFF0CAI \u586B\u8868\u5C06\u81EA\u52A8\u964D\u7EA7\u4E3A mention_only \u539F\u8BDD\u6682\u5B58`,
        groupKey,
        fieldKey: key || void 0
      });
    }
    if (/(credit_?code|usci|tax_?no)/i.test(key) && ctrlType === "verifyCode" || ctrlType === "slider" && item.extractable !== false && (!label || /(auth|captcha|verify)/i.test(key))) {
      diagnostics.push({
        code: "SEMANTIC_TYPE_MISMATCH",
        severity: "warning",
        message: `\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\u7684\u63A7\u4EF6\u7C7B\u578B\u300C${ctrlType}\u300D\u4E0E\u4E1A\u52A1\u8BED\u4E49\u6216\u98CE\u63A7\u7528\u9014\u5B58\u5728\u6B67\u4E49\uFF0C\u5EFA\u8BAE\u663E\u5F0F\u6807\u6CE8\u6216\u6539\u7528\u5339\u914D\u63A7\u4EF6`,
        groupKey,
        fieldKey: key || void 0
      });
    }
    if (staticOptions.length > 50) {
      diagnostics.push({
        code: "OVERSIZED_STATIC_OPTIONS",
        severity: "warning",
        message: `\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\u5305\u542B ${staticOptions.length} \u4E2A\u9759\u6001\u9009\u9879\uFF0C\u4F1A\u663E\u8457\u589E\u52A0\u63D0\u793A\u8BCD\u957F\u5EA6\uFF0C\u5EFA\u8BAE\u5207\u6362\u52A8\u6001\u5B57\u5178\u6216\u6458\u8981\u5339\u914D`,
        groupKey,
        fieldKey: key || void 0
      });
    }
    const keyboardType = String(item?.props?.keyboardType || "").trim().toLowerCase();
    if (ctrlType === "input" && (keyboardType === "number" || keyboardType === "digit")) {
      const rules = Array.isArray(item.rules) ? item.rules : [];
      const hasRegexRule = rules.some((r) => r && r.type === "regex" && typeof r.regex === "string" && r.regex.trim());
      if (!hasRegexRule) {
        diagnostics.push({
          code: "UNCONSTRAINED_NUMERIC_INPUT",
          severity: "warning",
          message: `\u6570\u5B57\u952E\u76D8\u8F93\u5165\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\uFF08keyboardType=${keyboardType}\uFF09\u7F3A\u5C11 regex \u683C\u5F0F\u7EA6\u675F\uFF0C\u53EF\u80FD\u5BFC\u81F4 AI \u586B\u8868\u6216\u4EBA\u5DE5\u5F55\u5165\u6DF7\u5165\u975E\u6570\u5B57\u6587\u672C`,
          groupKey,
          fieldKey: key || void 0
        });
      }
    }
  }
}
function validateFormSchemaGovernance(schema, options = {}) {
  const diagnostics = [];
  const topLevelSeen = /* @__PURE__ */ new Set();
  const allKeys = /* @__PURE__ */ new Set();
  for (const group of schema?.groups || []) {
    checkItemControlAndKeys(
      group?.items || [],
      group?.key || "",
      topLevelSeen,
      allKeys,
      diagnostics,
      false
    );
  }
  const protectedKeys = /* @__PURE__ */ new Set();
  if (options.publishedBaseline) {
    for (const k of collectTopLevelKeys(options.publishedBaseline)) protectedKeys.add(k);
  }
  if (Array.isArray(options.publishedKeys)) {
    for (const rawKey of options.publishedKeys) {
      const k = typeof rawKey === "string" ? rawKey.trim() : "";
      if (k) protectedKeys.add(k);
    }
  }
  for (const publishedKey of protectedKeys) {
    if (!topLevelSeen.has(publishedKey)) {
      diagnostics.push({
        code: "PUBLISHED_KEY_REMOVED",
        severity: "error",
        message: `\u5DF2\u53D1\u5E03\u5B57\u6BB5\u952E\u300C${publishedKey}\u300D\u4E0D\u53EF\u5728\u8349\u7A3F\u4FEE\u6539\u4E2D\u5220\u9664\u6216\u91CD\u547D\u540D`,
        fieldKey: publishedKey
      });
    }
  }
  const declaredApiIds = /* @__PURE__ */ new Set();
  for (const api of schema?.apis || []) {
    if (api && typeof api.id === "string" && api.id.trim()) {
      declaredApiIds.add(api.id.trim());
    }
  }
  const apiSeverity = options.strictApiRefs ? "error" : "warning";
  if (typeof schema?.submitApi === "string" && schema.submitApi.trim() && !declaredApiIds.has(schema.submitApi.trim())) {
    diagnostics.push({
      code: "API_REF_UNDECLARED",
      severity: apiSeverity,
      message: `\u8868\u5355\u63D0\u4EA4\u63A5\u53E3\u300C${schema.submitApi}\u300D\u672A\u5728 schema.apis \u4E2D\u58F0\u660E`,
      apiId: schema.submitApi.trim()
    });
  }
  for (const group of schema?.groups || []) {
    checkRelationsAndApis(
      group?.items || [],
      group?.key || "",
      allKeys,
      declaredApiIds,
      apiSeverity,
      diagnostics
    );
  }
  checkAiIntakeGovernance(schema, diagnostics);
  if (options.authoringMode === "new") {
    const IMPERATIVE_RE = /^\s*(?:var|let|const|if|for|while|switch|try|function)\b|;\s*\S/;
    for (const group of schema?.groups || []) {
      for (const item of group?.items || []) {
        const key = typeof item?.key === "string" ? item.key.trim() : "";
        for (const rule of item?.rules || []) {
          if (rule?.type === "logic" && typeof rule.logic === "string" && IMPERATIVE_RE.test(rule.logic)) {
            diagnostics.push({
              code: "IMPERATIVE_LOGIC_STRING",
              severity: "warning",
              message: `\u65B0\u8868\u5B57\u6BB5\u300C${key}\u300D\u4F7F\u7528\u4E86\u547D\u4EE4\u5F0F\u591A\u8BED\u53E5 JS \u6821\u9A8C\u811A\u672C\uFF0C\u5EFA\u8BAE\u6539\u7528\u58F0\u660E\u5F0F RuleMacro \u7F16\u8BD1\u4E3A safe-v1 \u8868\u8FBE\u5F0F`,
              groupKey: group?.key,
              fieldKey: key || void 0
            });
          }
        }
        for (const rel of item?.relations || []) {
          if (typeof rel?.logic === "string" && IMPERATIVE_RE.test(rel.logic)) {
            diagnostics.push({
              code: "IMPERATIVE_LOGIC_STRING",
              severity: "warning",
              message: `\u65B0\u8868\u5B57\u6BB5\u300C${key}\u300D\u4F7F\u7528\u4E86\u547D\u4EE4\u5F0F\u591A\u8BED\u53E5 JS \u8054\u52A8\u811A\u672C\uFF0C\u5EFA\u8BAE\u6539\u7528\u58F0\u660E\u5F0F RuleMacro \u7F16\u8BD1\u4E3A safe-v1 \u8868\u8FBE\u5F0F`,
              groupKey: group?.key,
              fieldKey: key || void 0,
              relationTarget: rel?.target
            });
          }
        }
      }
    }
  }
  const errors = diagnostics.filter((d) => d.severity === "error");
  const warnings = diagnostics.filter((d) => d.severity === "warning");
  return {
    valid: errors.length === 0,
    errors,
    warnings,
    diagnostics
  };
}

// packages/form-authoring/src/schema-governance/snippets.ts
var FORM_SCHEMA_SNIPPETS = {
  "basic-identity": {
    id: "basic-identity",
    version: "1.0.0",
    title: "\u4E2A\u4EBA\u57FA\u672C\u8EAB\u4EFD",
    description: "\u5305\u542B\u59D3\u540D\u3001\u624B\u673A\u53F7\u4E0E\u8EAB\u4EFD\u8BC1\u53F7\u7684\u6807\u51C6\u4E2A\u4EBA\u8EAB\u4EFD\u4FE1\u606F\u91C7\u96C6\u5757\u3002",
    groupTitle: "\u57FA\u672C\u4FE1\u606F",
    items: [
      {
        key: "name",
        type: "input",
        label: "\u59D3\u540D",
        required: true,
        placeholder: "\u8BF7\u8F93\u5165\u771F\u5B9E\u59D3\u540D",
        rules: [{ type: "required", message: "\u8BF7\u8F93\u5165\u59D3\u540D" }]
      },
      {
        key: "mobile",
        type: "phone",
        label: "\u624B\u673A\u53F7",
        required: true,
        placeholder: "\u8BF7\u8F93\u516511\u4F4D\u624B\u673A\u53F7",
        props: { keyboardType: "number", maxlength: 11 },
        rules: [
          { type: "required", message: "\u8BF7\u8F93\u5165\u624B\u673A\u53F7" },
          { type: "regex", regex: "^1\\d{10}$", message: "\u8BF7\u8F93\u5165\u6709\u6548\u624B\u673A\u53F7", trigger: "blur" }
        ]
      },
      {
        key: "id_card",
        type: "idcard",
        label: "\u8EAB\u4EFD\u8BC1\u53F7",
        required: true,
        placeholder: "\u8BF7\u8F93\u516518\u4F4D\u8EAB\u4EFD\u8BC1\u53F7",
        props: { keyboardType: "idcard", maxlength: 18 },
        rules: [
          { type: "required", message: "\u8BF7\u8F93\u5165\u8EAB\u4EFD\u8BC1\u53F7" },
          { type: "regex", regex: "^\\d{17}[\\dXx]$", message: "\u8BF7\u8F93\u5165\u6709\u6548\u8EAB\u4EFD\u8BC1\u53F7", trigger: "blur" }
        ]
      }
    ]
  },
  "work-income": {
    id: "work-income",
    version: "1.0.0",
    title: "\u5DE5\u4F5C\u4E0E\u6536\u5165\u4FE1\u606F",
    description: "\u5305\u542B\u5C31\u4E1A\u72B6\u6001\u3001\u5355\u4F4D\u540D\u79F0\u4E0E\u6708\u6536\u5165\uFF08\u8054\u52A8\u53EF\u89C1\u6027\uFF09\u7684\u6807\u51C6\u91C7\u96C6\u5757\u3002",
    groupTitle: "\u5DE5\u4F5C\u4E0E\u6536\u5165",
    items: [
      {
        key: "employment_status",
        type: "select",
        label: "\u5C31\u4E1A\u72B6\u6001",
        required: true,
        valueType: "string",
        initOptions: [
          { code: "employed", name: "\u5728\u804C" },
          { code: "self_employed", name: "\u81EA\u96C7/\u4E2A\u4F53" },
          { code: "unemployed", name: "\u6682\u672A\u5C31\u4E1A" }
        ],
        rules: [{ type: "required", message: "\u8BF7\u9009\u62E9\u5C31\u4E1A\u72B6\u6001" }],
        relations: [
          { target: "company_name", effect: "visible", type: "local", logic: "value !== 'unemployed'" },
          { target: "monthly_income", effect: "visible", type: "local", logic: "value !== 'unemployed'" }
        ]
      },
      {
        key: "company_name",
        type: "input",
        label: "\u5355\u4F4D\u540D\u79F0",
        required: true,
        placeholder: "\u8BF7\u8F93\u5165\u5DE5\u4F5C\u5355\u4F4D\u6216\u7ECF\u8425\u4E3B\u4F53\u540D\u79F0",
        rules: [{ type: "required", message: "\u8BF7\u8F93\u5165\u5355\u4F4D\u540D\u79F0" }]
      },
      {
        key: "monthly_income",
        type: "number",
        label: "\u7A0E\u540E\u6708\u6536\u5165(\u5143)",
        required: false,
        emptyValuePolicy: "preserve",
        props: { keyboardType: "digit" }
      }
    ]
  },
  "emergency-contact-list": {
    id: "emergency-contact-list",
    version: "1.0.0",
    title: "\u53EF\u91CD\u590D\u7D27\u6025\u8054\u7CFB\u4EBA",
    description: "\u6807\u51C6 list \u63A7\u4EF6\u6A21\u677F\uFF0C\u542B\u81F3\u5C11 1 \u4F4D\u8054\u7CFB\u4EBA\u4E0E\u552F\u4E00\u6027\u914D\u7F6E\u793A\u4F8B\u3002",
    groupTitle: "\u7D27\u6025\u8054\u7CFB\u4EBA",
    items: [
      {
        key: "emergency_contacts",
        type: "list",
        label: "\u7D27\u6025\u8054\u7CFB\u4EBA\u5217\u8868",
        listMeta: {
          minItems: 1,
          maxItems: 3,
          addButtonText: "+ \u6DFB\u52A0\u8054\u7CFB\u4EBA",
          removable: true
        },
        defaultValue: [{}],
        subItems: [
          {
            key: "contact_name",
            type: "input",
            label: "\u8054\u7CFB\u4EBA\u59D3\u540D",
            required: true,
            placeholder: "\u8BF7\u8F93\u5165\u8054\u7CFB\u4EBA\u59D3\u540D",
            rules: [{ type: "required", message: "\u8BF7\u8F93\u5165\u8054\u7CFB\u4EBA\u59D3\u540D" }]
          },
          {
            key: "contact_relation",
            type: "select",
            label: "\u4E0E\u672C\u4EBA\u5173\u7CFB",
            required: true,
            valueType: "string",
            initOptions: [
              { code: "spouse", name: "\u914D\u5076" },
              { code: "parent", name: "\u7236\u6BCD" },
              { code: "friend", name: "\u670B\u53CB/\u540C\u4E8B" }
            ],
            rules: [{ type: "required", message: "\u8BF7\u9009\u62E9\u5173\u7CFB" }]
          },
          {
            key: "contact_phone",
            type: "phone",
            label: "\u8054\u7CFB\u4EBA\u7535\u8BDD",
            required: true,
            placeholder: "\u8BF7\u8F93\u516511\u4F4D\u624B\u673A\u53F7",
            props: { keyboardType: "number", maxlength: 11 },
            rules: [
              { type: "required", message: "\u8BF7\u8F93\u5165\u8054\u7CFB\u4EBA\u7535\u8BDD" },
              { type: "regex", regex: "^1\\d{10}$", message: "\u8BF7\u8F93\u5165\u6709\u6548\u624B\u673A\u53F7", trigger: "blur" }
            ]
          }
        ]
      }
    ]
  },
  "agreement-consent": {
    id: "agreement-consent",
    version: "1.0.0",
    title: "\u534F\u8BAE\u52FE\u9009\u786E\u8BA4",
    description: '\u5BF9\u9F50\u5B58\u91CF true_value/false_value\uFF08"1"/"0"\uFF09\u4E0E\u591A\u534F\u8BAE\u6587\u672C\u786E\u8BA4\u3002',
    groupTitle: "\u534F\u8BAE\u786E\u8BA4",
    coverageNote: "\u8DE8 4 \u7C7B\u4EA7\u54C1 / 60 \u5F20\u552F\u4E00\u8868 / 9 \u4E2A\u79DF\u6237\u73AF\u5883",
    items: [
      {
        key: "agreement",
        type: "agreement",
        label: "",
        required: true,
        props: {
          guideText: "\u6211\u5DF2\u9605\u8BFB\u5E76\u540C\u610F\u76F8\u5173\u6388\u4FE1\u4E0E\u4E2A\u4EBA\u4FE1\u606F\u6388\u6743\u534F\u8BAE"
        },
        extra: {
          nodeProps: {
            true_value: "1",
            false_value: "0",
            agreementlist: [
              { title: "\u4E2A\u4EBA\u4FE1\u606F\u6388\u6743\u4E66" },
              { title: "\u5F81\u4FE1\u67E5\u8BE2\u6388\u6743\u534F\u8BAE" }
            ]
          }
        },
        rules: [{ type: "required", message: "\u8BF7\u5148\u9605\u8BFB\u5E76\u52FE\u9009\u540C\u610F\u534F\u8BAE" }]
      }
    ]
  },
  "shared-contact-group": {
    id: "shared-contact-group",
    version: "1.0.0",
    title: "\u5B58\u91CF\u5171\u7528\uFF1A\u7D27\u6025\u8054\u7CFB\u4EBA\u7EC4",
    description: "\u6D88\u8D39\u8D37\u4E0E\u7ECF\u8425\u8D37 19 \u4EFD\u914D\u7F6E\u4E2D\u7ED3\u6784\u5B8C\u5168\u540C\u6784\u7684\u56FA\u5B9A\u7D27\u6025\u8054\u7CFB\u4EBA\u533A\u5757\uFF08\u542B\u5173\u7CFB+\u59D3\u540D+\u624B\u673A\u952E\u76D8\uFF09\u3002",
    groupTitle: "\u7D27\u6025\u8054\u7CFB\u4EBA",
    coverageNote: "\u6D88\u8D39\u8D37/\u7ECF\u8425\u8D37 3 \u5957\u540C\u6784\u6A21\u677F\uFF08\u5408\u8BA1 19 \u4EFD\u591A\u79DF\u6237\u914D\u7F6E\uFF09",
    items: [
      {
        key: "contact_type",
        type: "select",
        label: "\u9009\u62E9\u8054\u7CFB\u4EBA\u5173\u7CFB",
        required: true,
        valueType: "string",
        initOptions: [
          { code: "spouse", name: "\u914D\u5076" },
          { code: "parent", name: "\u7236\u6BCD" },
          { code: "child", name: "\u5B50\u5973" },
          { code: "friend", name: "\u670B\u53CB/\u540C\u4E8B" }
        ],
        props: { isSingle: true, dialogTitle: "\u8BF7\u9009\u62E9\u8054\u7CFB\u4EBA\u5173\u7CFB", confirmText: "\u786E\u8BA4", cancelText: "\u53D6\u6D88" },
        rules: [{ type: "required", message: "\u8BF7\u9009\u62E9\u8054\u7CFB\u4EBA\u5173\u7CFB" }]
      },
      {
        key: "contact_name",
        type: "input",
        label: "\u59D3\u540D",
        required: true,
        placeholder: "\u8BF7\u8F93\u5165\u8054\u7CFB\u4EBA\u59D3\u540D",
        props: { maxlength: 100, keyboardType: "text", clearable: true },
        rules: [{ type: "required", message: "\u8BF7\u8F93\u5165\u8054\u7CFB\u4EBA\u59D3\u540D" }]
      },
      {
        key: "contact_mobile",
        type: "input",
        label: "\u7535\u8BDD",
        required: true,
        placeholder: "\u8BF7\u8F93\u516511\u4F4D\u624B\u673A\u53F7",
        props: { maxlength: 11, keyboardType: "number", clearable: true },
        rules: [
          { type: "required", message: "\u8BF7\u8F93\u5165\u8054\u7CFB\u4EBA\u7535\u8BDD" },
          { type: "regex", regex: "^1\\d{10}$", message: "\u8BF7\u8F93\u5165\u6709\u6548\u624B\u673A\u53F7", trigger: "blur" }
        ]
      }
    ]
  },
  "shared-basic-info-group": {
    id: "shared-basic-info-group",
    version: "1.0.0",
    title: "\u5B58\u91CF\u5171\u7528\uFF1A\u4E2A\u4EBA\u57FA\u672C\u4FE1\u606F\u7EC4",
    description: "\u901A\u7528\u4E2A\u4EBA\u57FA\u672C\u4FE1\u606F\u7EC4\u5408\uFF08\u5355\u4F4D+\u5B66\u5386+\u5A5A\u59FB+\u5C45\u4F4F\u7701\u5E02\u533A+\u8BE6\u7EC6\u5730\u5740+\u90AE\u7BB1\uFF09\u3002",
    groupTitle: "\u57FA\u672C\u4FE1\u606F",
    coverageNote: "\u6D88\u8D39\u8D37/\u7ECF\u8425\u8D37 3 \u5957\u540C\u6784\u6A21\u677F\uFF08\u5408\u8BA1 12 \u4EFD\u591A\u79DF\u6237\u914D\u7F6E\uFF09",
    items: [
      {
        key: "company",
        type: "search",
        label: "\u516C\u53F8\u540D\u79F0",
        required: true,
        placeholder: "\u8F93\u5165\u5173\u952E\u8BCD\u641C\u7D22\u5355\u4F4D\u540D\u79F0",
        props: { searchApi: "61a5c37a90eee90006f751b0", searchType: "company", maxlength: 500 },
        rules: [{ type: "required", message: "\u8BF7\u8F93\u5165\u516C\u53F8\u540D\u79F0" }]
      },
      {
        key: "edu",
        type: "select",
        label: "\u6700\u9AD8\u5B66\u5386",
        required: true,
        valueType: "string",
        initOptions: [
          { code: "bachelor", name: "\u5927\u5B66\u672C\u79D1" },
          { code: "college", name: "\u5927\u5B66\u4E13\u79D1" },
          { code: "master", name: "\u7855\u58EB\u53CA\u4EE5\u4E0A" },
          { code: "highschool", name: "\u9AD8\u4E2D/\u4E2D\u4E13\u53CA\u4EE5\u4E0B" }
        ],
        rules: [{ type: "required", message: "\u8BF7\u9009\u62E9\u6700\u9AD8\u5B66\u5386" }]
      },
      {
        key: "marriage",
        type: "select",
        label: "\u5A5A\u59FB\u72B6\u51B5",
        required: true,
        valueType: "string",
        initOptions: [
          { code: "married", name: "\u5DF2\u5A5A" },
          { code: "unmarried", name: "\u672A\u5A5A" },
          { code: "divorced", name: "\u79BB\u5F02" }
        ],
        rules: [{ type: "required", message: "\u8BF7\u9009\u62E9\u5A5A\u59FB\u72B6\u51B5" }]
      },
      {
        key: "address",
        type: "address",
        label: "\u5C45\u4F4F\u5730\u5740",
        required: true,
        props: { mapLevel: 3, taskType: "map" },
        rules: [{ type: "required", message: "\u8BF7\u9009\u62E9\u5C45\u4F4F\u5730\u5740" }]
      },
      {
        key: "detail_address",
        type: "search",
        label: "\u8BE6\u7EC6\u5730\u5740",
        required: true,
        placeholder: "\u8F93\u5165\u5C0F\u533A\u6216\u8857\u9053\u8054\u60F3\u8BE6\u60C5\u5730\u5740",
        props: {
          searchApi: "61a87e1090eee90006f75228",
          searchType: "address",
          reqExtraKeys: [{ key: "city", sourcePath: "address", type: "address" }],
          maxlength: 500
        },
        rules: [{ type: "required", message: "\u8BF7\u8F93\u5165\u8BE6\u7EC6\u5730\u5740" }]
      },
      {
        key: "email",
        type: "input",
        label: "\u5E38\u7528\u90AE\u7BB1",
        required: true,
        placeholder: "\u8BF7\u8F93\u5165\u5E38\u7528\u90AE\u7BB1",
        props: { maxlength: 100, keyboardType: "text", clearable: true },
        rules: [
          { type: "required", message: "\u8BF7\u8F93\u5165\u5E38\u7528\u90AE\u7BB1" },
          { type: "regex", regex: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$", message: "\u8BF7\u8F93\u5165\u6709\u6548\u90AE\u7BB1", trigger: "blur" }
        ]
      }
    ]
  },
  "shared-enterprise-group": {
    id: "shared-enterprise-group",
    version: "1.0.0",
    title: "\u5B58\u91CF\u5171\u7528\uFF1A\u4F01\u4E1A\u8BA4\u8BC1\u4E0E\u7A0E\u52A1\u533A\u5757",
    description: "\u7ECF\u8425\u8D37\u4E0E\u623F\u62B5\u5E38\u7528\u7684\u4F01\u4E1A\u6388\u4FE1\u7EC4\u5408\uFF1A\u4F01\u4E1A\u67E5\u8BE2 + \u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801 + \u8425\u4E1A\u6267\u7167\u4E0A\u4F20 + \u5355\u4F4D\u5730\u5740 + \u7A0E\u52A1\u6388\u6743\u4EFB\u52A1\u3002",
    groupTitle: "\u4F01\u4E1A\u4E0E\u7ECF\u8425\u4FE1\u606F",
    coverageNote: "\u7ECF\u8425\u8D37/\u623F\u62B5\u8DE8 6+ \u73AF\u5883\u9AD8\u9891\u7ECF\u8425\u533A\u5757",
    items: [
      {
        key: "company",
        type: "search",
        label: "\u4F01\u4E1A\u5168\u79F0",
        required: true,
        props: {
          searchApi: "61a5c37a90eee90006f751b0",
          searchType: "company",
          extraResKeys: ["creditCode"]
        },
        rules: [{ type: "required", message: "\u8BF7\u8F93\u5165\u4F01\u4E1A\u540D\u79F0" }]
      },
      {
        key: "credit_code",
        type: "input",
        label: "\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801",
        required: true,
        props: { clearable: true, maxlength: 18 },
        rules: [
          { type: "required", message: "\u8BF7\u8F93\u5165\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801" },
          { type: "regex", regex: "^[0-9A-HJ-NPQRTUWXY]{2}\\d{6}[0-9A-HJ-NPQRTUWXY]{10}$", message: "\u8BF7\u8F93\u516518\u4F4D\u6709\u6548\u4FE1\u7528\u4EE3\u7801", trigger: "blur" }
        ]
      },
      {
        key: "business_license",
        type: "imageUpload",
        label: "\u8425\u4E1A\u6267\u7167\u4E0A\u4F20",
        required: true,
        props: { maxCount: 1, sourceType: ["camera", "album"], uploadApi: "616fbb3090eee90006f74ac1" },
        rules: [{ type: "required", message: "\u8BF7\u4E0A\u4F20\u8425\u4E1A\u6267\u7167" }]
      },
      {
        key: "company_areaCode",
        type: "address",
        label: "\u5B9E\u9645\u7ECF\u8425\u5730\u533A",
        required: true,
        props: { mapLevel: 3, taskType: "map" },
        rules: [{ type: "required", message: "\u8BF7\u9009\u62E9\u5B9E\u9645\u7ECF\u8425\u5730\u533A" }]
      },
      {
        key: "taxLink",
        type: "input",
        label: "\u4F01\u4E1A\u7A0E\u52A1\u6388\u6743",
        required: false,
        props: { taskType: "taxLink" }
      }
    ]
  }
};
function prefixItemKeys(items, prefix, snippetId, snippetVersion, topLevelOldKeys) {
  return items.map((raw) => {
    const item = JSON.parse(JSON.stringify(raw));
    if (prefix) item.key = `${prefix}${item.key}`;
    if (Array.isArray(item.relations)) {
      item.relations = item.relations.map((rel) => ({
        ...rel,
        target: prefix && topLevelOldKeys.has(rel.target) ? `${prefix}${rel.target}` : rel.target
      }));
    }
    item.extra = {
      ...item.extra || {},
      provenance: {
        snippetId,
        snippetVersion
      }
    };
    if (Array.isArray(item.subItems)) {
      item.subItems = prefixItemKeys(
        item.subItems,
        "",
        snippetId,
        snippetVersion,
        topLevelOldKeys
      );
    }
    return item;
  });
}
function instantiateSnippet(snippetId, opts) {
  const tpl = FORM_SCHEMA_SNIPPETS[snippetId];
  if (!tpl) return null;
  const prefix = opts?.keyPrefix ? String(opts.keyPrefix) : "";
  const topKeys = new Set(tpl.items.map((it) => it.key));
  return {
    key: opts?.groupKey || `${snippetId.replace(/[^a-zA-Z0-9_]/g, "_")}`,
    title: tpl.groupTitle,
    items: prefixItemKeys(tpl.items, prefix, tpl.id, tpl.version, topKeys)
  };
}

// packages/form-authoring/src/schema-governance/patch.ts
function findFieldLocation(schema, fieldKey) {
  for (let gi = 0; gi < (schema.groups || []).length; gi++) {
    const items = schema.groups[gi].items || [];
    for (let ii = 0; ii < items.length; ii++) {
      if (items[ii].key === fieldKey) {
        return { groupIndex: gi, itemIndex: ii, item: items[ii] };
      }
    }
  }
  return null;
}
function clampIndex(index, length) {
  if (typeof index !== "number" || !Number.isFinite(index)) return length;
  return Math.max(0, Math.min(length, Math.trunc(index)));
}
function applyFormSchemaPatch(schema, operations, options = {}) {
  const next = JSON.parse(JSON.stringify(schema));
  if (!Array.isArray(next.groups)) next.groups = [];
  const opErrors = [];
  for (const op of operations) {
    switch (op.type) {
      case "SET_FORM_META": {
        const meta = op.patch || op;
        if (!meta || typeof meta !== "object") {
          opErrors.push({
            code: "INVALID_FIELD_KEY",
            severity: "error",
            message: 'SET_FORM_META \u9700\u8981 patch \u5BF9\u8C61\uFF0C\u4F8B\u5982 { "type": "SET_FORM_META", "patch": { "title": "...", "storageKey": "..." } }'
          });
          break;
        }
        if (meta.title !== void 0) next.title = meta.title;
        if (meta.description !== void 0) next.description = meta.description;
        if (meta.submitApi !== void 0) next.submitApi = meta.submitApi;
        if (meta.storageKey !== void 0) next.storageKey = meta.storageKey;
        break;
      }
      case "ADD_GROUP": {
        const grp = op.group || (op.key ? { key: op.key, title: op.title || "", items: op.items || [] } : null);
        if (!grp || typeof grp !== "object" || !grp.key) {
          opErrors.push({
            code: "GROUP_NOT_FOUND",
            severity: "error",
            message: 'ADD_GROUP \u9700\u8981 group \u5BF9\u8C61\u4E14\u542B key\uFF0C\u4F8B\u5982 { "type": "ADD_GROUP", "group": { "key": "group_info", "title": "\u57FA\u672C\u4FE1\u606F", "items": [] } }'
          });
          break;
        }
        const idx = clampIndex(op.index, next.groups.length);
        next.groups.splice(idx, 0, JSON.parse(JSON.stringify(grp)));
        break;
      }
      case "UPDATE_GROUP": {
        const g = next.groups.find((entry) => entry.key === op.groupKey);
        if (!g) {
          opErrors.push({
            code: "GROUP_NOT_FOUND",
            severity: "error",
            message: `\u627E\u4E0D\u5230\u5206\u7EC4\u300C${op.groupKey}\u300D`,
            groupKey: op.groupKey
          });
          break;
        }
        const gPatch = op.patch || {};
        if (gPatch.title !== void 0) g.title = gPatch.title;
        if (gPatch.description !== void 0) g.description = gPatch.description;
        if (gPatch.visible !== void 0) g.visible = gPatch.visible;
        break;
      }
      case "REMOVE_GROUP": {
        const gi = next.groups.findIndex((entry) => entry.key === op.groupKey);
        if (gi < 0) {
          opErrors.push({
            code: "GROUP_NOT_FOUND",
            severity: "error",
            message: `\u627E\u4E0D\u5230\u5206\u7EC4\u300C${op.groupKey}\u300D`,
            groupKey: op.groupKey
          });
          break;
        }
        next.groups.splice(gi, 1);
        break;
      }
      case "ADD_FIELD": {
        if (!op.item || typeof op.item !== "object") {
          opErrors.push({
            code: "INVALID_PATCH_OP",
            severity: "error",
            message: "ADD_FIELD \u9700\u8981\u63D0\u4F9B\u6709\u6548\u7684 item \u5BF9\u8C61",
            groupKey: op.groupKey
          });
          break;
        }
        const g = next.groups.find((entry) => entry.key === op.groupKey);
        if (!g) {
          opErrors.push({
            code: "GROUP_NOT_FOUND",
            severity: "error",
            message: `\u627E\u4E0D\u5230\u76EE\u6807\u5206\u7EC4\u300C${op.groupKey}\u300D`,
            groupKey: op.groupKey,
            fieldKey: op.item?.key
          });
          break;
        }
        if (!Array.isArray(g.items)) g.items = [];
        const idx = clampIndex(op.index, g.items.length);
        g.items.splice(idx, 0, JSON.parse(JSON.stringify(op.item)));
        break;
      }
      case "PATCH_FIELD": {
        if (!op.patch || typeof op.patch !== "object") {
          opErrors.push({
            code: "INVALID_PATCH_OP",
            severity: "error",
            message: `PATCH_FIELD \u7F3A\u5C11\u6709\u6548\u7684 patch \u5BF9\u8C61\uFF08fieldKey="${op.fieldKey || ""}"\uFF09`,
            fieldKey: op.fieldKey
          });
          break;
        }
        const loc = findFieldLocation(next, op.fieldKey);
        if (!loc) {
          opErrors.push({
            code: "FIELD_NOT_FOUND",
            severity: "error",
            message: `\u627E\u4E0D\u5230\u5B57\u6BB5\u300C${op.fieldKey}\u300D`,
            fieldKey: op.fieldKey
          });
          break;
        }
        const mergedProps = op.patch.props ? { ...loc.item.props || {}, ...op.patch.props } : loc.item.props;
        next.groups[loc.groupIndex].items[loc.itemIndex] = {
          ...loc.item,
          ...JSON.parse(JSON.stringify(op.patch)),
          ...mergedProps ? { props: mergedProps } : {}
        };
        break;
      }
      case "REMOVE_FIELD": {
        const loc = findFieldLocation(next, op.fieldKey);
        if (!loc) {
          opErrors.push({
            code: "FIELD_NOT_FOUND",
            severity: "error",
            message: `\u627E\u4E0D\u5230\u5B57\u6BB5\u300C${op.fieldKey}\u300D`,
            fieldKey: op.fieldKey
          });
          break;
        }
        next.groups[loc.groupIndex].items.splice(loc.itemIndex, 1);
        break;
      }
      case "MOVE_FIELD": {
        const from = findFieldLocation(next, op.fieldKey);
        const targetGroup = next.groups.find((entry) => entry.key === op.targetGroupKey);
        if (!from || !targetGroup) {
          opErrors.push({
            code: !from ? "FIELD_NOT_FOUND" : "GROUP_NOT_FOUND",
            severity: "error",
            message: !from ? `\u627E\u4E0D\u5230\u5B57\u6BB5\u300C${op.fieldKey}\u300D` : `\u627E\u4E0D\u5230\u76EE\u6807\u5206\u7EC4\u300C${op.targetGroupKey}\u300D`,
            fieldKey: op.fieldKey,
            groupKey: op.targetGroupKey
          });
          break;
        }
        const [moved] = next.groups[from.groupIndex].items.splice(from.itemIndex, 1);
        if (!Array.isArray(targetGroup.items)) targetGroup.items = [];
        const idx = clampIndex(op.index, targetGroup.items.length);
        targetGroup.items.splice(idx, 0, moved);
        break;
      }
      case "UPSERT_RELATION": {
        if (!op.relation || typeof op.relation !== "object" || !op.relation.target) {
          opErrors.push({
            code: "INVALID_PATCH_OP",
            severity: "error",
            message: `UPSERT_RELATION \u7F3A\u5C11\u6709\u6548\u7684 relation \u5BF9\u8C61\u53CA target\uFF08sourceKey="${op.sourceKey || ""}"\uFF09`,
            fieldKey: op.sourceKey
          });
          break;
        }
        const loc = findFieldLocation(next, op.sourceKey);
        if (!loc) {
          opErrors.push({
            code: "FIELD_NOT_FOUND",
            severity: "error",
            message: `\u627E\u4E0D\u5230\u8054\u52A8\u6E90\u5B57\u6BB5\u300C${op.sourceKey}\u300D`,
            fieldKey: op.sourceKey
          });
          break;
        }
        const existing = Array.isArray(loc.item.relations) ? [...loc.item.relations] : [];
        const matchIdx = existing.findIndex(
          (r) => r.target === op.relation.target && r.effect === op.relation.effect
        );
        const clonedRel = JSON.parse(JSON.stringify(op.relation));
        if (matchIdx >= 0) existing[matchIdx] = clonedRel;
        else existing.push(clonedRel);
        loc.item.relations = existing;
        break;
      }
      case "REMOVE_RELATION": {
        const loc = findFieldLocation(next, op.sourceKey);
        if (!loc) {
          opErrors.push({
            code: "FIELD_NOT_FOUND",
            severity: "error",
            message: `\u627E\u4E0D\u5230\u8054\u52A8\u6E90\u5B57\u6BB5\u300C${op.sourceKey}\u300D`,
            fieldKey: op.sourceKey
          });
          break;
        }
        loc.item.relations = (loc.item.relations || []).filter(
          (r) => !(r.target === op.targetKey && (op.effect === void 0 || r.effect === op.effect))
        );
        break;
      }
      case "INSERT_SNIPPET": {
        const group = instantiateSnippet(op.snippetId, {
          groupKey: op.groupKey,
          keyPrefix: op.keyPrefix
        });
        if (!group) {
          opErrors.push({
            code: "SNIPPET_NOT_FOUND",
            severity: "error",
            message: `\u627E\u4E0D\u5230\u4E1A\u52A1\u7247\u6BB5\u300C${op.snippetId}\u300D`
          });
          break;
        }
        const idx = clampIndex(op.index, next.groups.length);
        next.groups.splice(idx, 0, group);
        break;
      }
      default: {
        const rawType = op?.type;
        opErrors.push({
          code: "UNKNOWN_PATCH_OP",
          severity: "error",
          message: `\u4E0D\u652F\u6301\u7684 Patch \u64CD\u4F5C\u7C7B\u578B\u300C${String(rawType ?? "")}\u300D\uFF1B\u652F\u6301\u7684\u64CD\u4F5C\u7C7B\u578B\uFF1ASET_FORM_META / ADD_GROUP / UPDATE_GROUP / REMOVE_GROUP / ADD_FIELD / PATCH_FIELD / REMOVE_FIELD / MOVE_FIELD / UPSERT_RELATION / REMOVE_RELATION / INSERT_SNIPPET`
        });
        break;
      }
    }
  }
  const validation = validateFormSchemaGovernance(next, options);
  const diagnostics = [...opErrors, ...validation.diagnostics];
  const hasErrors = diagnostics.some((d) => d.severity === "error");
  if (hasErrors) {
    return {
      ok: false,
      schema,
      diagnostics
    };
  }
  return {
    ok: true,
    schema: next,
    diagnostics
  };
}

// packages/form-authoring/src/schema-governance/controlRecommender.ts
var CORE_DECISION_RE = /(期数|term|还款方式|repay|资金用途|贷款用途|purpose|婚姻|marriage)/i;
var TERM_FIELD_RE = /(期数|term)/i;
var COUNT_SEMANTIC_RE = /(数量|套数|人数|门店|成员|份数|年限|次数|count|qty|num)/i;
var AMOUNT_SEMANTIC_RE = /(金额|额度|年收入|月收入|借款额|贷款额|amount|limit|income)/i;
function getStaticOptions(item) {
  if (Array.isArray(item.initOptions)) return item.initOptions;
  if (Array.isArray(item.props?.options)) return item.props.options;
  return [];
}
function buildTermOptions(item) {
  const existing = getStaticOptions(item);
  if (existing.length >= 2 && existing.length <= 5) return existing;
  const unit = String(item.props?.unit || "\u671F");
  const standards = [3, 6, 12, 24, 36];
  return standards.map((m) => ({ code: String(m), name: `${m}${unit}` }));
}
function recommendControlMorphology(schema) {
  const out = [];
  for (const group of schema?.groups || []) {
    const gKey = group?.key;
    for (const item of group?.items || []) {
      if (!item || !item.key) continue;
      const labelAndKey = `${item.label || ""} ${item.key}`;
      const opts = getStaticOptions(item);
      const isCoreDecision = CORE_DECISION_RE.test(labelAndKey);
      if (item.type === "stepper" && isCoreDecision) {
        const nextOpts = TERM_FIELD_RE.test(labelAndKey) ? buildTermOptions(item) : opts;
        out.push({
          fieldKey: item.key,
          groupKey: gKey,
          currentType: item.type,
          recommendedType: "radioGroup",
          code: "PREFER_RADIO_GROUP_FOR_SHORT_DECISION",
          reason: `\u6838\u5FC3\u51B3\u7B56\u5B57\u6BB5\u300C${item.label || item.key}\u300D\u5C5E\u4E8E\u56FA\u5B9A\u6863\u4F4D\u9009\u62E9\uFF0C\u4F7F\u7528\u5E73\u94FA radioGroup \u80F6\u56CA\u6BD4\u6B65\u8FDB\u5668\u66F4\u9AD8\u6548\u4E14\u907F\u514D\u9009\u51FA\u975E\u6807\u51C6\u6863\u4F4D`,
          patchOp: {
            type: "PATCH_FIELD",
            fieldKey: item.key,
            patch: {
              type: "radioGroup",
              valueType: "string",
              ...nextOpts.length > 0 ? { initOptions: nextOpts } : {}
            }
          }
        });
        continue;
      }
      if (item.type === "select" && isCoreDecision && opts.length >= 2 && opts.length <= 5) {
        out.push({
          fieldKey: item.key,
          groupKey: gKey,
          currentType: item.type,
          recommendedType: "radioGroup",
          code: "PREFER_RADIO_GROUP_FOR_SHORT_DECISION",
          reason: `\u6838\u5FC3\u51B3\u7B56\u5B57\u6BB5\u300C${item.label || item.key}\u300D\u4EC5\u6709 ${opts.length} \u4E2A\u56FA\u5B9A\u9009\u9879\uFF0C\u63A8\u8350\u6539\u4E3A\u5E73\u94FA radioGroup \u51CF\u5C11\u5F39\u7A97\u6B65\u9AA4`,
          patchOp: {
            type: "PATCH_FIELD",
            fieldKey: item.key,
            patch: { type: "radioGroup" }
          }
        });
        continue;
      }
      if (item.type === "radioGroup" && opts.length >= 6) {
        out.push({
          fieldKey: item.key,
          groupKey: gKey,
          currentType: item.type,
          recommendedType: "select",
          code: "PREFER_SELECT_FOR_LONG_OPTIONS",
          reason: `\u5B57\u6BB5\u300C${item.label || item.key}\u300D\u5305\u542B ${opts.length} \u4E2A\u9009\u9879\uFF0C\u63A8\u8350\u6539\u4E3A select \u4E0B\u62C9\u5F39\u7A97\u907F\u514D\u5360\u7528\u8FC7\u591A\u9996\u5C4F\u7A7A\u95F4`,
          patchOp: {
            type: "PATCH_FIELD",
            fieldKey: item.key,
            patch: { type: "select" }
          }
        });
        continue;
      }
      if (item.type === "stepper" && !COUNT_SEMANTIC_RE.test(labelAndKey)) {
        out.push({
          fieldKey: item.key,
          groupKey: gKey,
          currentType: item.type,
          recommendedType: "number",
          code: "PREFER_NUMBER_FOR_NON_COUNT_STEPPER",
          reason: `stepper \u6B65\u8FDB\u5668\u9002\u5408\u5C0F\u8303\u56F4\u8FDE\u7EED\u6574\u6570\u8BA1\u6570\uFF08\u6570\u91CF/\u5957\u6570/\u4EBA\u6570/\u95E8\u5E97\u6570\uFF09\uFF0C\u300C${item.label || item.key}\u300D\u5EFA\u8BAE\u6539\u4E3A number \u6570\u5B57\u8F93\u5165`,
          patchOp: {
            type: "PATCH_FIELD",
            fieldKey: item.key,
            patch: { type: "number", props: { keyboardType: "digit" } }
          }
        });
        continue;
      }
      if ((item.type === "number" || item.type === "input" && AMOUNT_SEMANTIC_RE.test(labelAndKey)) && item.props?.keyboardType !== "digit" && AMOUNT_SEMANTIC_RE.test(labelAndKey)) {
        out.push({
          fieldKey: item.key,
          groupKey: gKey,
          currentType: item.type,
          recommendedType: item.type,
          code: "ENSURE_DIGIT_KEYBOARD_FOR_AMOUNT",
          reason: `\u91D1\u989D\u5B57\u6BB5\u300C${item.label || item.key}\u300D\u5EFA\u8BAE\u914D\u7F6E keyboardType: "digit" \u5524\u8D77\u5C0F\u6570\u952E\u76D8`,
          patchOp: {
            type: "PATCH_FIELD",
            fieldKey: item.key,
            patch: { props: { keyboardType: "digit" } }
          }
        });
      }
    }
  }
  return out;
}

// packages/form-authoring/src/schema-governance/autofix.ts
function inferRecommendedDictionarySlot(item) {
  const meta = `${String(item?.key || "")} ${String(item?.label || "")}`;
  if (/(?:contact_?type|relation|关系|亲属)/i.test(meta)) return "contact_relation";
  if (/(?:^|\b)(?:edu|education|学历)(?:\b|$)|学历/i.test(meta)) return "education_level";
  if (/(?:marriage|marital|婚姻)/i.test(meta)) return "marital_status";
  if (/(?:house|housing|living|居住状况|居住情况|住房)/i.test(meta)) return "housing_status";
  if (/(?:job|occupation|industry|duty|职业|行业|职务)/i.test(meta)) return "occupation_category";
  if (/(?:country|nationality|国籍|居住国|国家)/i.test(meta)) return "country_region";
  if (/(?:branch|outlet|agency|网点|支行|机构)/i.test(meta)) return "branch_catalog";
  return "custom_remote_dict";
}
var KNOWN_EMPTY_LABEL_FALLBACKS = {
  home_detail_address: "\u623F\u4EA7\u8BE6\u7EC6\u5730\u5740",
  business_agency: "\u5408\u4F5C\u673A\u6784",
  tax_record_query: "\u7A0E\u52A1\u67E5\u8BE2\u6388\u6743"
};
function cleanPlaceholderToLabel(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim().replace(/^(?:请(?:输入|填写|选择|上传|勾选)?|enter\s+|select\s+)/i, "").trim();
  if (!trimmed || /^(?:输入框标题|字段标题|未命名字段|Untitled)$/i.test(trimmed)) return "";
  return trimmed;
}
function humanizeFieldKey(key) {
  return KNOWN_EMPTY_LABEL_FALLBACKS[key] || key.replace(/[_-]+/g, " ").trim();
}
function collectAllFieldRecords(schema) {
  const out = [];
  for (const group of schema?.groups || []) {
    for (const item of group?.items || []) {
      if (!item) continue;
      out.push({ group, item });
    }
  }
  return out;
}
function buildDisambiguatedLabel(key, oldLabel, grpTitle, withinSameGroupCount, usedNewLabels) {
  let candidate = "";
  if (grpTitle && withinSameGroupCount <= 1) {
    candidate = `${grpTitle}-${oldLabel}`;
  } else if (/(?:company|org|corp|work|biz)_/i.test(key) && !oldLabel.startsWith("\u516C\u53F8")) {
    candidate = `\u516C\u53F8${oldLabel}`;
  } else if (/(?:home|living|resid)_/i.test(key) && !oldLabel.startsWith("\u5C45\u4F4F")) {
    candidate = `\u5C45\u4F4F${oldLabel}`;
  } else if (/^spouse_/i.test(key) && !oldLabel.startsWith("\u914D\u5076")) {
    candidate = `\u914D\u5076${oldLabel}`;
  } else if (/(?:_0?2|2)$/.test(key) && !oldLabel.includes("2") && !oldLabel.includes("\u4E8C")) {
    candidate = `\u7B2C\u4E8C${oldLabel}`;
  } else {
    candidate = `${oldLabel}(${key})`;
  }
  if (usedNewLabels.has(candidate)) {
    candidate = `${candidate}(${key})`;
  }
  usedNewLabels.add(candidate);
  return candidate;
}
function buildNumericConstraintRule(item) {
  const keyboardType = String(item?.props?.keyboardType || "").trim().toLowerCase();
  const meta = `${String(item?.key || "")} ${String(item?.label || "")}`;
  const isPhoneLike = /(?:phone|mobile|tel|电话|手机|座机)/i.test(meta);
  if (isPhoneLike) {
    return {
      type: "regex",
      regex: "^[+]?[\\d\\s\\-()]{7,20}$",
      message: `\u8BF7\u8F93\u5165\u6709\u6548\u7684${item.label || "\u7535\u8BDD\u53F7\u7801"}`,
      trigger: "blur"
    };
  }
  if (keyboardType === "digit") {
    return {
      type: "regex",
      regex: "^-?\\d+(?:\\.\\d+)?$",
      message: `\u8BF7\u8F93\u5165\u6709\u6548\u7684${item.label || "\u6570\u503C"}`,
      trigger: "blur"
    };
  }
  return {
    type: "regex",
    regex: "^\\d+(?:\\.\\d+)?$",
    message: `\u8BF7\u8F93\u5165\u6709\u6548\u7684${item.label || "\u6570\u5B57"}`,
    trigger: "blur"
  };
}
function suggestAiIntakeGovernancePatches(schema, options = {}) {
  const validation = validateFormSchemaGovernance(schema);
  const records = collectAllFieldRecords(schema);
  const byKey = /* @__PURE__ */ new Map();
  const sameGroupLabelCount = /* @__PURE__ */ new Map();
  for (const rec of records) {
    const key = typeof rec.item.key === "string" ? rec.item.key.trim() : "";
    if (key) byKey.set(key, rec);
    if (rec.item.visible === false) continue;
    const grpTitle = String(rec.group?.title || rec.group?.key || "").trim();
    const lbl = typeof rec.item.label === "string" ? rec.item.label.trim() : "";
    if (lbl) {
      const k = `${grpTitle}::${lbl}`;
      sameGroupLabelCount.set(k, (sameGroupLabelCount.get(k) || 0) + 1);
    }
  }
  const usedNewLabels = /* @__PURE__ */ new Set();
  const suggestions = [];
  const seenOp = /* @__PURE__ */ new Set();
  for (const w of validation.warnings) {
    const rec = w.fieldKey ? byKey.get(w.fieldKey) : void 0;
    if (!rec || !w.fieldKey) continue;
    const { group, item } = rec;
    const key = w.fieldKey;
    const oldLabel = typeof item.label === "string" ? item.label.trim() : "";
    const grpTitle = String(group?.title || group?.key || "").trim();
    if (w.code === "DUPLICATE_FIELD_LABEL" && oldLabel) {
      const dedupId = `${w.code}:${key}`;
      if (seenOp.has(dedupId)) continue;
      seenOp.add(dedupId);
      const withinSameGroupCount = sameGroupLabelCount.get(`${grpTitle}::${oldLabel}`) || 0;
      const candidate = buildDisambiguatedLabel(key, oldLabel, grpTitle, withinSameGroupCount, usedNewLabels);
      suggestions.push({
        code: w.code,
        fieldKey: key,
        groupKey: w.groupKey,
        kind: "patch",
        summary: `\u4E3A\u91CD\u540D\u5B57\u6BB5\u300C${key}\u300D\u8865\u5145\u6D88\u6B67\u6807\u7B7E\u300C${candidate}\u300D`,
        patchOp: {
          type: "PATCH_FIELD",
          fieldKey: key,
          patch: { label: candidate }
        }
      });
      continue;
    }
    if (w.code === "HIDDEN_MIRROR_LABEL_COLLISION") {
      const dedupId = `${w.code}:${key}`;
      if (seenOp.has(dedupId)) continue;
      seenOp.add(dedupId);
      suggestions.push({
        code: w.code,
        fieldKey: key,
        groupKey: w.groupKey,
        kind: "patch",
        summary: `\u5C06\u9690\u85CF\u955C\u50CF\u5B57\u6BB5\u300C${key}\u300D\u6807\u8BB0\u4E3A extractable: false\uFF0C\u907F\u514D\u4E0E\u53EF\u89C1\u5B57\u6BB5\u91CD\u540D\u51B2\u7A81`,
        patchOp: {
          type: "PATCH_FIELD",
          fieldKey: key,
          patch: { extractable: false }
        }
      });
      continue;
    }
    if (w.code === "EMPTY_OR_PLACEHOLDER_LABEL") {
      const dedupId = `${w.code}:${key}`;
      if (seenOp.has(dedupId)) continue;
      seenOp.add(dedupId);
      const candidate = cleanPlaceholderToLabel(item.placeholder) || cleanPlaceholderToLabel(item.description) || humanizeFieldKey(key);
      suggestions.push({
        code: w.code,
        fieldKey: key,
        groupKey: w.groupKey,
        kind: "patch",
        summary: `\u4E3A\u7A7A/\u5360\u4F4D\u6807\u7B7E\u5B57\u6BB5\u300C${key}\u300D\u8865\u9F50\u8BED\u4E49\u6807\u7B7E\u300C${candidate}\u300D`,
        patchOp: {
          type: "PATCH_FIELD",
          fieldKey: key,
          patch: { label: candidate }
        }
      });
      continue;
    }
    if (w.code === "SEMANTIC_TYPE_MISMATCH") {
      const dedupId = `${w.code}:${key}`;
      if (seenOp.has(dedupId)) continue;
      seenOp.add(dedupId);
      if (/(credit_?code|usci|tax_?no)/i.test(key) && item.type === "verifyCode") {
        suggestions.push({
          code: w.code,
          fieldKey: key,
          groupKey: w.groupKey,
          kind: "patch",
          summary: `\u5C06\u7EDF\u4E00\u4EE3\u7801\u5B57\u6BB5\u300C${key}\u300D\u7684\u63A7\u4EF6\u7C7B\u578B\u4ECE verifyCode \u4FEE\u6B63\u4E3A input`,
          patchOp: {
            type: "PATCH_FIELD",
            fieldKey: key,
            patch: { type: "input" }
          }
        });
      } else if (item.type === "slider") {
        suggestions.push({
          code: w.code,
          fieldKey: key,
          groupKey: w.groupKey,
          kind: "patch",
          summary: `\u5C06\u98CE\u63A7/\u65E0\u6807\u9898\u6ED1\u5757\u300C${key}\u300D\u6807\u8BB0\u4E3A extractable: false\uFF08\u7981\u6B62 AI \u586B\u8868\u5199\u5165\uFF09`,
          patchOp: {
            type: "PATCH_FIELD",
            fieldKey: key,
            patch: { extractable: false }
          }
        });
      }
      continue;
    }
    if (w.code === "UNCONSTRAINED_NUMERIC_INPUT") {
      const dedupId = `${w.code}:${key}`;
      if (seenOp.has(dedupId)) continue;
      seenOp.add(dedupId);
      const existingRules = Array.isArray(item.rules) ? [...item.rules] : [];
      const newRule = buildNumericConstraintRule(item);
      suggestions.push({
        code: w.code,
        fieldKey: key,
        groupKey: w.groupKey,
        kind: "patch",
        summary: `\u4E3A\u6570\u5B57\u952E\u76D8\u8F93\u5165\u5B57\u6BB5\u300C${key}\u300D\u8865\u5145\u6B63\u5219\u683C\u5F0F\u7EA6\u675F\uFF08${newRule.regex}\uFF09`,
        patchOp: {
          type: "PATCH_FIELD",
          fieldKey: key,
          patch: { rules: [...existingRules, newRule] }
        }
      });
      continue;
    }
    if (w.code === "REMOTE_DICT_NO_STATIC_OPTIONS") {
      const dedupId = `${w.code}:${key}`;
      if (seenOp.has(dedupId)) continue;
      seenOp.add(dedupId);
      const slot = inferRecommendedDictionarySlot(item);
      const rawBound = options.dictionaryBindings?.[key] || options.dictionaryBindings?.[slot];
      const normalizedBound = Array.isArray(rawBound) ? rawBound.filter((o) => o && String(o.code ?? "").trim()).map((o) => ({ code: String(o.code).trim(), name: String(o.name ?? o.code).trim() })) : [];
      if (normalizedBound.length > 0) {
        suggestions.push({
          code: w.code,
          fieldKey: key,
          groupKey: w.groupKey,
          kind: "patch",
          recommendedDictSlot: slot,
          summary: `\u4E3A\u8FDC\u7A0B\u5B57\u5178\u5B57\u6BB5\u300C${key}\u300D\u5185\u8054\u7ED1\u5B9A ${normalizedBound.length} \u9879\u6807\u51C6\u9009\u9879\uFF08\u69FD\u4F4D\uFF1A${slot}\uFF09`,
          patchOp: {
            type: "PATCH_FIELD",
            fieldKey: key,
            patch: { initOptions: normalizedBound }
          }
        });
      } else {
        suggestions.push({
          code: w.code,
          fieldKey: key,
          groupKey: w.groupKey,
          kind: "host_binding",
          recommendedDictSlot: slot,
          summary: `\u8FDC\u7A0B\u5B57\u5178\u5B57\u6BB5\u300C${key}\u300D\uFF08\u63A8\u8350\u69FD\u4F4D\uFF1A${slot}\uFF09\u9700\u5728\u8FD0\u884C\u65F6\u4F20\u5165 DictionaryBundle \u6216\u901A\u8FC7 dictionaryBindings \u5185\u8054\u7ED1\u5B9A\u7801\u8868`,
          recommendation: `\u5728\u8C03\u7528 CognitiveIntakeSession / slicer \u65F6\u901A\u8FC7 options.dictionaryBundle.dictionaries["${key}"] \u6CE8\u5165\u52A8\u6001\u5B57\u5178\uFF0C\u6216\u5728\u6CBB\u7406\u9636\u6BB5\u4F20\u5165 dictionaryBindings["${key}" | "${slot}"] \u81EA\u52A8\u95ED\u5408\u3002`
        });
      }
      continue;
    }
    if (w.code === "OVERSIZED_STATIC_OPTIONS") {
      suggestions.push({
        code: w.code,
        fieldKey: key,
        groupKey: w.groupKey,
        kind: "host_binding",
        recommendedDictSlot: inferRecommendedDictionarySlot(item),
        summary: `\u8D85\u5927\u9759\u6001\u679A\u4E3E\u300C${key}\u300D\u5EFA\u8BAE\u542F\u7528\u4E0A\u4E0B\u6587\u88C1\u526A\u6216\u6302\u63A5\u8FDC\u7A0B\u641C\u7D22\u5B57\u5178`,
        recommendation: `\u5728\u610F\u56FE\u62BD\u53D6\u5207\u7247\u9636\u6BB5\u4FDD\u7559\u9AD8\u9891\u524D 10 \u9879\u5E76\u6309\u7528\u6237\u8F93\u5165\u52A8\u6001\u53EC\u56DE\u5019\u9009\uFF0C\u6216\u6539\u9020\u4E3A\u8FDC\u7A0B\u68C0\u7D22\u5B57\u5178\u3002`
      });
    }
  }
  for (const hint of recommendControlMorphology(schema)) {
    const dedupId = `MORPHOLOGY:${hint.fieldKey}:${hint.code}`;
    if (seenOp.has(dedupId)) continue;
    seenOp.add(dedupId);
    suggestions.push({
      code: "SEMANTIC_TYPE_MISMATCH",
      fieldKey: hint.fieldKey,
      groupKey: hint.groupKey,
      kind: "patch",
      summary: hint.reason,
      patchOp: hint.patchOp
    });
  }
  return suggestions;
}
function applyAiIntakeGovernanceAutofix(schema, options = {}) {
  const before = validateFormSchemaGovernance(schema, options);
  const allSuggestions = suggestAiIntakeGovernancePatches(schema, options);
  const appliedSuggestions = allSuggestions.filter((s) => s.kind === "patch" && Boolean(s.patchOp));
  const manualSuggestions = allSuggestions.filter((s) => s.kind !== "patch");
  const ops = appliedSuggestions.map((s) => s.patchOp).filter(Boolean);
  if (ops.length === 0) {
    return {
      schema: JSON.parse(JSON.stringify(schema)),
      appliedSuggestions: [],
      manualSuggestions,
      beforeWarnings: before.warnings,
      afterWarnings: before.warnings
    };
  }
  const patched = applyFormSchemaPatch(schema, ops, options);
  if (!patched.ok) {
    return {
      schema: JSON.parse(JSON.stringify(schema)),
      appliedSuggestions: [],
      manualSuggestions: allSuggestions,
      beforeWarnings: before.warnings,
      afterWarnings: before.warnings
    };
  }
  const after = validateFormSchemaGovernance(patched.schema, options);
  return {
    schema: patched.schema,
    appliedSuggestions,
    manualSuggestions,
    beforeWarnings: before.warnings,
    afterWarnings: after.warnings
  };
}
function auditAiIntakeReadiness(schema, options = {}) {
  const validation = validateFormSchemaGovernance(schema, options);
  const suggestions = suggestAiIntakeGovernancePatches(schema, options);
  const records = collectAllFieldRecords(schema);
  const labelByKey = /* @__PURE__ */ new Map();
  for (const { item } of records) {
    if (typeof item.key === "string" && item.key.trim()) {
      labelByKey.set(item.key.trim(), String(item.label || item.key).trim());
    }
  }
  const countCode = (code) => validation.warnings.filter((w) => w.code === code).length;
  const gapBreakdown = {
    duplicateLabels: countCode("DUPLICATE_FIELD_LABEL"),
    emptyOrPlaceholderLabels: countCode("EMPTY_OR_PLACEHOLDER_LABEL"),
    remoteDictNoStaticOptions: countCode("REMOTE_DICT_NO_STATIC_OPTIONS"),
    semanticTypeMismatches: countCode("SEMANTIC_TYPE_MISMATCH"),
    oversizedStaticOptions: countCode("OVERSIZED_STATIC_OPTIONS"),
    hiddenMirrorLabelCollisions: countCode("HIDDEN_MIRROR_LABEL_COLLISION"),
    unconstrainedNumericInputs: countCode("UNCONSTRAINED_NUMERIC_INPUT")
  };
  const penalty = validation.errors.length * 25 + gapBreakdown.duplicateLabels * 8 + gapBreakdown.emptyOrPlaceholderLabels * 10 + gapBreakdown.remoteDictNoStaticOptions * 8 + gapBreakdown.semanticTypeMismatches * 10 + gapBreakdown.oversizedStaticOptions * 4 + gapBreakdown.hiddenMirrorLabelCollisions * 5 + gapBreakdown.unconstrainedNumericInputs * 5;
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : "D";
  const autoFixableCount = suggestions.filter((s) => s.kind === "patch" && Boolean(s.patchOp)).length;
  const hostBindingRequiredCount = suggestions.filter((s) => s.kind === "host_binding").length;
  const requiredDictionarySlots = suggestions.filter((s) => s.code === "REMOTE_DICT_NO_STATIC_OPTIONS" && s.kind === "host_binding" && s.fieldKey).map((s) => ({
    fieldKey: s.fieldKey,
    label: labelByKey.get(s.fieldKey) || s.fieldKey,
    recommendedDictSlot: s.recommendedDictSlot || "custom_remote_dict"
  }));
  return {
    score,
    grade,
    valid: validation.valid,
    errorCount: validation.errors.length,
    warningCount: validation.warnings.length,
    autoFixableCount,
    hostBindingRequiredCount,
    gapBreakdown,
    requiredDictionarySlots,
    diagnostics: validation.diagnostics,
    suggestions
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  applyAiIntakeGovernanceAutofix,
  auditAiIntakeReadiness,
  suggestAiIntakeGovernancePatches,
  validateFormSchemaGovernance
});
