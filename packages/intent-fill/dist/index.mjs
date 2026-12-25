var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/jsonSchemaAdapter.ts
var VALID_PRISM_TYPES = /* @__PURE__ */ new Set([
  "input",
  "textarea",
  "number",
  "idcard",
  "phone",
  "bankCard",
  "search",
  "select",
  "cascader",
  "address",
  "address5",
  "addressPinyin",
  "date",
  "dateRange",
  "verifyCode",
  "imageUpload",
  "fileUpload",
  "slider",
  "switch",
  "radioGroup",
  "checkboxGroup",
  "stepper",
  "rate",
  "agreement",
  "signature",
  "task",
  "custom",
  "list"
]);
var CJK_RE = /[\u4e00-\u9fff]/;
var EMAIL_REGEX = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";
var URL_REGEX = "^https?:\\/\\/\\S+$";
var PHONE_INTL_REGEX = "^(\\+?\\d[\\d\\s-]{6,16}|1[3-9]\\d{9})$";
function isJsonSchema(input) {
  if (!input || typeof input !== "object") return false;
  const obj = input;
  if (Array.isArray(obj.groups)) return false;
  if (typeof obj.$schema === "string") return true;
  if (obj.properties && typeof obj.properties === "object" && !Array.isArray(obj.properties)) {
    return true;
  }
  return obj.type === "object" && Boolean(obj.properties);
}
function detectLocale(schema, explicit) {
  if (explicit) return explicit;
  const sampleParts = [];
  if (schema.title) sampleParts.push(schema.title);
  if (schema.description) sampleParts.push(schema.description);
  if (schema.properties) {
    for (const [k, prop] of Object.entries(schema.properties)) {
      sampleParts.push(k);
      if (prop?.title) sampleParts.push(prop.title);
      if (prop?.description) sampleParts.push(prop.description);
    }
  }
  return CJK_RE.test(sampleParts.join(" ")) ? "zh-CN" : "en-US";
}
function humanizeKey(key) {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().replace(/\b\w/g, (ch) => ch.toUpperCase());
}
function slugifyStorageKey(raw) {
  const clean = String(raw || "").toLowerCase().replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return clean ? `apf_${clean.slice(0, 48)}` : "apf_json_schema_form";
}
function resolveRef(node, root, visited = /* @__PURE__ */ new Set()) {
  if (!node || typeof node !== "object") return node;
  if (!node.$ref || typeof node.$ref !== "string" || !node.$ref.startsWith("#/")) {
    return unwrapNullable(node, root, visited);
  }
  const ref = node.$ref;
  if (visited.has(ref)) return node;
  visited.add(ref);
  const segments = ref.slice(2).split("/").map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~"));
  let cur = root;
  for (const seg of segments) {
    if (cur && typeof cur === "object" && seg in cur) {
      cur = cur[seg];
    } else {
      cur = void 0;
      break;
    }
  }
  if (!cur || typeof cur !== "object") return node;
  const resolved = resolveRef(cur, root, visited);
  const { $ref: _ignored, ...rest } = node;
  return unwrapNullable({ ...resolved, ...rest }, root, visited);
}
function unwrapNullable(node, root, visited) {
  if (Array.isArray(node.type)) {
    const nonNull = node.type.filter((t) => t !== "null");
    if (nonNull.length === 1) {
      return { ...node, type: nonNull[0] };
    }
  }
  if (Array.isArray(node.anyOf) && node.anyOf.length === 2) {
    const nonNullBranch = node.anyOf.find((b) => b && b.type !== "null");
    const hasNull = node.anyOf.some((b) => b && b.type === "null");
    if (hasNull && nonNullBranch) {
      const resolved = resolveRef(nonNullBranch, root, new Set(visited));
      const { anyOf: _ignored, ...outer } = node;
      return { ...resolved, ...outer };
    }
  }
  if (Array.isArray(node.allOf) && node.allOf.length > 0) {
    let merged = {};
    for (const part of node.allOf) {
      const r = resolveRef(part, root, new Set(visited));
      merged = {
        ...merged,
        ...r,
        properties: { ...merged.properties || {}, ...r.properties || {} },
        required: [.../* @__PURE__ */ new Set([...merged.required || [], ...r.required || []])]
      };
    }
    const { allOf: _ignored, ...outer } = node;
    return { ...merged, ...outer };
  }
  return node;
}
function extractOptions(prop) {
  if (Array.isArray(prop.enum) && prop.enum.length > 0) {
    return prop.enum.filter((v) => v !== null && v !== void 0).map((v) => {
      const str = String(v);
      return { code: str, name: str };
    });
  }
  const branches = Array.isArray(prop.oneOf) ? prop.oneOf : Array.isArray(prop.anyOf) && prop.anyOf.every((b) => b && ("const" in b || Array.isArray(b.enum))) ? prop.anyOf : null;
  if (branches && branches.length > 0) {
    const opts = [];
    for (const b of branches) {
      if (b.const !== void 0 && b.const !== null) {
        opts.push({ code: String(b.const), name: b.title ? String(b.title) : String(b.const) });
      } else if (Array.isArray(b.enum) && b.enum.length === 1 && b.enum[0] != null) {
        const val = String(b.enum[0]);
        opts.push({ code: val, name: b.title ? String(b.title) : val });
      }
    }
    if (opts.length > 0) return opts;
  }
  return null;
}
function normalizePrimaryType(type) {
  if (typeof type === "string") return type;
  if (Array.isArray(type)) {
    const first = type.find((t) => t !== "null");
    return first || "string";
  }
  return "";
}
function convertPropertyToItem(key, rawProp, required, root, locale, radioMaxOptions) {
  const prop = resolveRef(rawProp, root);
  const isZh = locale === "zh-CN";
  const label = prop.title ? String(prop.title) : humanizeKey(key);
  const explicitControl = prop["x-prism-type"] || prop["x-control"];
  const primaryType = normalizePrimaryType(prop.type);
  const format = typeof prop.format === "string" ? prop.format.toLowerCase() : "";
  const rules = [];
  if (required) {
    rules.push({
      type: "required",
      message: isZh ? `\u8BF7\u586B\u5199${label}` : `${label} is required`
    });
  }
  let controlType = "input";
  let valueType = "string";
  let initOptions;
  let subItems;
  let listMeta;
  const props = {};
  const directOptions = extractOptions(prop);
  if (explicitControl && VALID_PRISM_TYPES.has(explicitControl)) {
    controlType = explicitControl;
    if (directOptions) initOptions = directOptions;
    if (controlType === "switch" || controlType === "agreement") valueType = "boolean";
    else if (controlType === "number" || controlType === "stepper" || controlType === "slider" || controlType === "rate") {
      valueType = "number";
    } else if (controlType === "checkboxGroup" || controlType === "list") {
      valueType = "array";
    }
  } else if (directOptions) {
    initOptions = directOptions;
    controlType = directOptions.length <= radioMaxOptions ? "radioGroup" : "select";
    if (controlType === "select") props.isSingle = true;
    valueType = primaryType === "number" || primaryType === "integer" ? "number" : "string";
  } else if (primaryType === "boolean") {
    controlType = "switch";
    valueType = "boolean";
    props.activeText = isZh ? "\u662F" : "Yes";
    props.inactiveText = isZh ? "\u5426" : "No";
  } else if (primaryType === "integer" || primaryType === "number") {
    valueType = "number";
    const min = typeof prop.minimum === "number" ? prop.minimum : void 0;
    const max = typeof prop.maximum === "number" ? prop.maximum : void 0;
    if (primaryType === "integer" && min !== void 0 && max !== void 0 && max - min <= 20) {
      controlType = "stepper";
      props.min = min;
      props.max = max;
      props.step = typeof prop.multipleOf === "number" ? prop.multipleOf : 1;
    } else {
      controlType = "number";
      props.keyboardType = primaryType === "integer" ? "number" : "digit";
    }
    if (min !== void 0) {
      rules.push({
        type: "logic",
        logic: `num(value) >= ${min}`,
        message: isZh ? `${label}\u4E0D\u80FD\u5C0F\u4E8E ${min}` : `${label} must be at least ${min}`
      });
    }
    if (typeof prop.exclusiveMinimum === "number") {
      rules.push({
        type: "logic",
        logic: `num(value) > ${prop.exclusiveMinimum}`,
        message: isZh ? `${label}\u5FC5\u987B\u5927\u4E8E ${prop.exclusiveMinimum}` : `${label} must be greater than ${prop.exclusiveMinimum}`
      });
    }
    if (max !== void 0) {
      rules.push({
        type: "logic",
        logic: `num(value) <= ${max}`,
        message: isZh ? `${label}\u4E0D\u80FD\u5927\u4E8E ${max}` : `${label} must be at most ${max}`
      });
    }
    if (typeof prop.exclusiveMaximum === "number") {
      rules.push({
        type: "logic",
        logic: `num(value) < ${prop.exclusiveMaximum}`,
        message: isZh ? `${label}\u5FC5\u987B\u5C0F\u4E8E ${prop.exclusiveMaximum}` : `${label} must be less than ${prop.exclusiveMaximum}`
      });
    }
  } else if (primaryType === "array") {
    valueType = "array";
    const itemSchema = prop.items ? resolveRef(prop.items, root) : void 0;
    const itemOpts = itemSchema ? extractOptions(itemSchema) : null;
    if (itemOpts) {
      controlType = "checkboxGroup";
      initOptions = itemOpts;
      if (typeof prop.maxItems === "number") props.maxSelect = prop.maxItems;
    } else if (itemSchema && itemSchema.properties) {
      controlType = "list";
      const itemRequired = new Set(itemSchema.required || []);
      subItems = Object.entries(itemSchema.properties).map(
        ([subKey, subProp]) => convertPropertyToItem(subKey, subProp, itemRequired.has(subKey), root, locale, radioMaxOptions)
      );
      listMeta = {
        minItems: typeof prop.minItems === "number" ? prop.minItems : required ? 1 : 0,
        ...typeof prop.maxItems === "number" ? { maxItems: prop.maxItems } : {},
        addButtonText: isZh ? `+ \u6DFB\u52A0${label}` : `+ Add ${label}`,
        removable: true
      };
    } else {
      controlType = "textarea";
      valueType = "string";
    }
  } else {
    if (format === "date" || format === "date-time") {
      controlType = "date";
      props.dateFormat = "YYYY-MM-DD";
    } else if (format === "tel" || format === "phone" || /^(mobile|phone|tel|cellphone)$/i.test(key)) {
      controlType = "phone";
      props.allowInternational = !isZh;
      if (!prop.pattern) {
        rules.push({
          type: "regex",
          regex: isZh ? "^1[3-9]\\d{9}$" : PHONE_INTL_REGEX,
          message: isZh ? "\u8BF7\u8F93\u5165\u6709\u6548\u624B\u673A\u53F7" : "Please enter a valid phone number"
        });
      }
    } else if (format === "email" || /^e?mail$/i.test(key)) {
      controlType = "input";
      if (!prop.pattern) {
        rules.push({
          type: "regex",
          regex: EMAIL_REGEX,
          message: isZh ? "\u8BF7\u8F93\u5165\u6709\u6548\u90AE\u7BB1\u5730\u5740" : "Please enter a valid email address"
        });
      }
    } else if (format === "uri" || format === "url") {
      controlType = "input";
      if (!prop.pattern) {
        rules.push({
          type: "regex",
          regex: URL_REGEX,
          message: isZh ? "\u8BF7\u8F93\u5165\u4EE5 http:// \u6216 https:// \u5F00\u5934\u7684\u94FE\u63A5" : "Please enter a valid http(s) URL"
        });
      }
    } else if (prop["x-prism-multiline"] || typeof prop.maxLength === "number" && prop.maxLength >= 200) {
      controlType = "textarea";
    } else {
      controlType = "input";
    }
    if (typeof prop.maxLength === "number") {
      props.maxlength = prop.maxLength;
      rules.push({
        type: "logic",
        logic: `len(str(value)) <= ${prop.maxLength}`,
        message: isZh ? `${label}\u4E0D\u80FD\u8D85\u8FC7 ${prop.maxLength} \u4E2A\u5B57\u7B26` : `${label} must be at most ${prop.maxLength} characters`
      });
    }
    if (typeof prop.minLength === "number") {
      props.minlength = prop.minLength;
      rules.push({
        type: "logic",
        logic: `len(str(value)) >= ${prop.minLength}`,
        message: isZh ? `${label}\u81F3\u5C11\u9700\u8981 ${prop.minLength} \u4E2A\u5B57\u7B26` : `${label} must be at least ${prop.minLength} characters`
      });
    }
    if (typeof prop.pattern === "string" && prop.pattern.length > 0) {
      rules.push({
        type: "regex",
        regex: prop.pattern,
        message: isZh ? `${label}\u683C\u5F0F\u4E0D\u6B63\u786E` : `${label} format is invalid`
      });
    }
  }
  const exampleVal = Array.isArray(prop.examples) && prop.examples.length > 0 ? String(prop.examples[0]) : "";
  const placeholder = prop["x-prism-placeholder"] || (exampleVal ? isZh ? `\u4F8B\u5982\uFF1A${exampleVal}` : `e.g. ${exampleVal}` : void 0) || (controlType === "input" || controlType === "textarea" || controlType === "number" || controlType === "phone" ? isZh ? `\u8BF7\u8F93\u5165${label}` : `Enter ${label.toLowerCase()}` : controlType === "select" || controlType === "date" ? isZh ? `\u8BF7\u9009\u62E9${label}` : `Select ${label.toLowerCase()}` : void 0);
  const item = {
    key,
    type: controlType,
    label,
    required: Boolean(required),
    ...placeholder ? { placeholder } : {},
    ...prop["x-prism-help"] || prop.description ? { help: String(prop["x-prism-help"] || prop.description) } : {},
    ...prop.readOnly ? { readonly: true } : {},
    ...prop.default !== void 0 ? { defaultValue: prop.default, defaultValueMode: "literal" } : {},
    valueType,
    ...valueType === "number" ? { emptyValuePolicy: "preserve" } : {},
    ...rules.length > 0 ? { rules } : {},
    ...initOptions ? { initOptions } : {},
    ...subItems ? { subItems } : {},
    ...listMeta ? { listMeta } : {},
    ...Object.keys(props).length > 0 ? { props } : {}
  };
  return item;
}
function applyConditionalIfThen(schema, itemIndex) {
  const blocks = [];
  if (schema.if && schema.then) {
    blocks.push({ ifSchema: schema.if, thenSchema: schema.then });
  }
  if (Array.isArray(schema.allOf)) {
    for (const part of schema.allOf) {
      if (part && part.if && part.then) {
        blocks.push({ ifSchema: part.if, thenSchema: part.then });
      }
    }
  }
  for (const { ifSchema, thenSchema } of blocks) {
    const condProps = ifSchema.properties;
    if (!condProps) continue;
    const condEntries = Object.entries(condProps);
    if (condEntries.length !== 1) continue;
    const [triggerKey, condRule] = condEntries[0];
    const triggerItem = itemIndex.get(triggerKey);
    if (!triggerItem) continue;
    const targetKeys = /* @__PURE__ */ new Set([
      ...Array.isArray(thenSchema.required) ? thenSchema.required : [],
      ...Object.keys(thenSchema.properties || {})
    ]);
    targetKeys.delete(triggerKey);
    if (targetKeys.size === 0) continue;
    let logicExpr = "";
    if (condRule.const !== void 0) {
      if (condRule.const === true) logicExpr = "bool(value)";
      else if (condRule.const === false) logicExpr = "!bool(value)";
      else logicExpr = `value === ${JSON.stringify(condRule.const)}`;
    } else if (Array.isArray(condRule.enum) && condRule.enum.length > 0) {
      logicExpr = condRule.enum.map((v) => `value === ${JSON.stringify(v)}`).join(" || ");
    }
    if (!logicExpr) continue;
    triggerItem.relations = triggerItem.relations || [];
    triggerItem.initRelationsAtStart = true;
    for (const targetKey of targetKeys) {
      const targetItem = itemIndex.get(targetKey);
      if (!targetItem) continue;
      targetItem.visible = false;
      const relation = {
        target: targetKey,
        effect: "visible",
        type: "local",
        logic: logicExpr
      };
      triggerItem.relations.push(relation);
    }
  }
}
function fromJsonSchema(input, options = {}) {
  if (!input || typeof input !== "object") {
    throw new Error("fromJsonSchema expects a JSON Schema object.");
  }
  const root = resolveRef(input, input);
  const locale = detectLocale(root, options.locale);
  const isZh = locale === "zh-CN";
  const radioMaxOptions = options.radioMaxOptions ?? 5;
  const properties = root.properties || {};
  const rootRequired = new Set(root.required || []);
  const groups = [];
  const rootItems = [];
  const itemIndex = /* @__PURE__ */ new Map();
  const usedKeys = /* @__PURE__ */ new Set();
  const uniqueKey = (preferred, fallbackPrefix) => {
    if (!usedKeys.has(preferred)) {
      usedKeys.add(preferred);
      return preferred;
    }
    const prefixed = `${fallbackPrefix}_${preferred}`;
    usedKeys.add(prefixed);
    return prefixed;
  };
  for (const [propKey, rawProp] of Object.entries(properties)) {
    const resolved = resolveRef(rawProp, root);
    const primaryType = normalizePrimaryType(resolved.type);
    if ((primaryType === "object" || !primaryType && resolved.properties) && resolved.properties && Object.keys(resolved.properties).length > 0 && !resolved["x-prism-type"] && !resolved["x-control"]) {
      const nestedRequired = new Set(resolved.required || []);
      const groupItems = [];
      for (const [childKey, childProp] of Object.entries(resolved.properties)) {
        const finalKey2 = uniqueKey(childKey, propKey);
        const item2 = convertPropertyToItem(
          finalKey2,
          childProp,
          nestedRequired.has(childKey),
          root,
          locale,
          radioMaxOptions
        );
        groupItems.push(item2);
        itemIndex.set(finalKey2, item2);
      }
      groups.push({
        key: propKey,
        title: resolved.title ? String(resolved.title) : humanizeKey(propKey),
        ...resolved.description ? { description: String(resolved.description) } : {},
        items: groupItems
      });
      continue;
    }
    const finalKey = uniqueKey(propKey, "field");
    const item = convertPropertyToItem(
      finalKey,
      resolved,
      rootRequired.has(propKey),
      root,
      locale,
      radioMaxOptions
    );
    rootItems.push(item);
    itemIndex.set(finalKey, item);
  }
  if (rootItems.length > 0) {
    groups.unshift({
      key: "main",
      title: options.defaultGroupTitle || (isZh ? "\u57FA\u7840\u4FE1\u606F" : "Details"),
      items: rootItems
    });
  }
  applyConditionalIfThen(root, itemIndex);
  return {
    version: options.version || "1.0.0",
    title: root.title ? String(root.title) : isZh ? "\u672A\u547D\u540D\u8868\u5355" : "Untitled Form",
    ...root.description ? { description: String(root.description) } : {},
    storageKey: options.storageKey || slugifyStorageKey(root.$id || root.title),
    groups,
    apis: []
  };
}
function ensureFormSchema(input, options) {
  if (isJsonSchema(input)) {
    return fromJsonSchema(input, options);
  }
  return input;
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/slicer.ts
var FORBIDDEN_TYPES = /* @__PURE__ */ new Set([
  "signature",
  "agreement",
  "imageUpload",
  "upload",
  "verifyCode",
  "task",
  "divider",
  "section",
  "html"
]);
var MENTION_ONLY_TYPES = /* @__PURE__ */ new Set(["address", "search"]);
var CRITICAL_KEY_PATTERN = /(phone|mobile|tel|id_?card|identity|bank_?card|account_?no|email|salary|income|spouse_?id)/i;
function isEmptyFieldValue(value) {
  if (value === null || value === void 0 || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}
function extractStaticOptions(item) {
  const raw = item.initOptions || item.options || item.props?.options;
  if (!Array.isArray(raw) || raw.length === 0) return void 0;
  const out = [];
  for (const opt of raw) {
    if (!opt || typeof opt !== "object") continue;
    const code = String(opt.code ?? opt.value ?? "").trim();
    const name = String(opt.name ?? opt.label ?? code).trim();
    if (code) out.push({ code, name });
  }
  return out.length > 0 ? out : void 0;
}
function extractRuntimeOptions(runtimeField) {
  const raw = runtimeField?.options;
  if (!Array.isArray(raw) || raw.length === 0) return void 0;
  const out = [];
  for (const opt of raw) {
    if (!opt || typeof opt !== "object") continue;
    const code = String(opt.code ?? opt.value ?? "").trim();
    const name = String(opt.name ?? opt.label ?? code).trim();
    if (code) out.push({ code, name });
  }
  return out.length > 0 ? out : void 0;
}
function resolveSliceFieldOptions(item, dictionaryBundle, runtimeField) {
  const runtimeOpts = extractRuntimeOptions(runtimeField);
  if (runtimeOpts && runtimeOpts.length > 0) return runtimeOpts;
  const staticOpts = extractStaticOptions(item);
  if (staticOpts && staticOpts.length > 0) return staticOpts;
  const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
  if (!Array.isArray(dictOpts) || dictOpts.length === 0) return void 0;
  const out = [];
  for (const opt of dictOpts) {
    if (!opt || typeof opt !== "object") continue;
    const code = String(opt.code ?? "").trim();
    const name = String(opt.name ?? code).trim();
    if (code) out.push({ code, name });
  }
  return out.length > 0 ? out : void 0;
}
function classifyFieldPolicy(item, dictionaryFields = /* @__PURE__ */ new Set(), dictionaryBundle, options) {
  if (item.extractable === false) return "forbidden";
  const resolvedOptions = resolveSliceFieldOptions(item, dictionaryBundle, options?.runtimeField);
  if (options?.policyResolver) {
    const ctx = {
      schema: options.schema,
      runtimeField: options.runtimeField,
      dictionaryBundle,
      resolvedOptions
    };
    const custom = options.policyResolver(item, ctx);
    if (custom === "extractable" || custom === "mention_only" || custom === "forbidden") {
      return custom;
    }
  }
  if (FORBIDDEN_TYPES.has(item.type)) return "forbidden";
  if (item.valueType === "no" && !String(item.label || "").trim() && !String(item.placeholder || "").trim()) {
    return "forbidden";
  }
  if (item.type === "slider") {
    const labelStr = String(item.label || "").trim();
    if (!labelStr || /(auth|captcha|verify)/i.test(item.key)) return "forbidden";
  }
  if (dictionaryFields.has(item.key)) return "mention_only";
  if (MENTION_ONLY_TYPES.has(item.type)) return "mention_only";
  if ((item.type === "select" || item.type === "radioGroup" || item.type === "checkboxGroup" || item.type === "cascader") && !resolvedOptions) {
    return "mention_only";
  }
  if (item.type === "list") return "forbidden";
  return "extractable";
}
function classifyFieldRisk(item, criticalFields = /* @__PURE__ */ new Set(), options) {
  if (options?.riskResolver) {
    const custom = options.riskResolver(item, {
      schema: options.schema,
      runtimeField: options.runtimeField,
      dictionaryBundle: options.dictionaryBundle
    });
    if (custom === "CRITICAL" || custom === "NORMAL") return custom;
  }
  if (item.risk === "CRITICAL" || criticalFields.has(item.key)) return "CRITICAL";
  if (item.type === "phone") return "CRITICAL";
  if (CRITICAL_KEY_PATTERN.test(item.key)) return "CRITICAL";
  return "NORMAL";
}
function collectSchemaItems(schema) {
  const out = [];
  for (const g of schema.groups || []) {
    for (const item of g.items || []) {
      out.push(item);
    }
  }
  return out;
}
function buildActiveContextSlice(schema, runtimeFields, options = {}) {
  const locale = options.locale === "en-US" ? "en-US" : "zh-CN";
  const dictSet = new Set(options.dictionaryFields || []);
  const critSet = new Set(options.criticalFields || []);
  const itemsWithGroup = [];
  for (const g of schema.groups || []) {
    const groupTitle = String(g?.title || "").trim();
    for (const item of g.items || []) {
      itemsWithGroup.push({ item, groupTitle });
    }
  }
  const items = itemsWithGroup.map((entry) => entry.item);
  const visibleTriggerHints = /* @__PURE__ */ new Map();
  for (const item of items) {
    const f = runtimeFields[item.key];
    const isVis = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
    const isDis = Boolean(f?.disabled ?? item.disabled);
    if (!isVis || isDis) continue;
    for (const rel of item.relations || []) {
      if (rel && rel.target && rel.effect === "visible") {
        visibleTriggerHints.set(
          String(rel.target),
          `${item.label || item.key}(${item.key}): ${String(rel.logic || "")}`
        );
      }
    }
  }
  const labelCounts = /* @__PURE__ */ new Map();
  for (const item of items) {
    const f = runtimeFields[item.key];
    const visible = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
    const disabled = Boolean(f?.disabled ?? item.disabled);
    const readonly = Boolean(item.readonly || item.readOnly);
    const policy = classifyFieldPolicy(item, dictSet, options.dictionaryBundle, {
      runtimeField: f,
      policyResolver: options.policyResolver,
      schema
    });
    if (policy === "forbidden" || disabled || readonly) continue;
    const conditionallyReachable = !visible && visibleTriggerHints.has(item.key);
    if (!visible && !conditionallyReachable) continue;
    const trimmedLabel = String(item.label || "").trim();
    if (trimmedLabel) {
      labelCounts.set(trimmedLabel, (labelCounts.get(trimmedLabel) || 0) + 1);
    }
  }
  const extractableFields = [];
  const conditionalFields = [];
  const mentionFields = [];
  const forbiddenFields = [];
  for (const { item, groupTitle } of itemsWithGroup) {
    const f = runtimeFields[item.key];
    const visible = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
    const disabled = Boolean(f?.disabled ?? item.disabled);
    const readonly = Boolean(item.readonly || item.readOnly);
    const policy = classifyFieldPolicy(item, dictSet, options.dictionaryBundle, {
      runtimeField: f,
      policyResolver: options.policyResolver,
      schema
    });
    const risk = classifyFieldRisk(item, critSet, {
      runtimeField: f,
      riskResolver: options.riskResolver,
      dictionaryBundle: options.dictionaryBundle,
      schema
    });
    const currentValue = f !== void 0 ? f.value : item.defaultValue;
    const required = Boolean(f?.required ?? item.required);
    if (policy === "forbidden") {
      if (visible) {
        forbiddenFields.push({
          key: item.key,
          label: item.label || item.key,
          type: item.type,
          required,
          visible
        });
      }
      continue;
    }
    if (disabled || readonly) continue;
    const conditionallyReachable = !visible && visibleTriggerHints.has(item.key);
    if (!visible && !conditionallyReachable) continue;
    const trimmedLabel = String(item.label || "").trim();
    const duplicateLabel = Boolean(trimmedLabel && (labelCounts.get(trimmedLabel) || 0) > 1);
    const sliceItem = {
      key: item.key,
      label: item.label || item.key,
      type: item.type,
      required,
      visible,
      conditionallyReachable,
      policy,
      risk,
      currentValue,
      hasValue: !isEmptyFieldValue(currentValue),
      placeholder: item.placeholder,
      help: item.help || item.description,
      options: resolveSliceFieldOptions(item, options.dictionaryBundle, f),
      min: typeof item.props?.min === "number" ? item.props.min : void 0,
      max: typeof item.props?.max === "number" ? item.props.max : void 0,
      triggerHint: conditionallyReachable ? visibleTriggerHints.get(item.key) : void 0,
      ...groupTitle ? { groupTitle } : {},
      ...duplicateLabel ? { duplicateLabel } : {}
    };
    if (policy === "mention_only") {
      if (visible) mentionFields.push(sliceItem);
    } else if (visible) {
      extractableFields.push(sliceItem);
    } else {
      conditionalFields.push(sliceItem);
    }
  }
  return {
    schemaTitle: schema.title || (locale === "en-US" ? "Form" : "\u8868\u5355"),
    storageKey: schema.storageKey || "",
    locale,
    extractableFields,
    conditionalFields,
    mentionFields,
    forbiddenFields
  };
}
function hasOptionUtteranceOverlap(opt, utteranceLower) {
  if (!utteranceLower) return false;
  const codeLower = opt.code.toLowerCase();
  if (codeLower.length >= 2 && utteranceLower.includes(codeLower)) return true;
  const cleanName = opt.name.toLowerCase().replace(/[\s()（）【】[\]·,，.。/\\-]/g, "");
  if (cleanName.length >= 2 && utteranceLower.includes(cleanName)) return true;
  for (let i = 0; i <= cleanName.length - 2; i++) {
    const gram = cleanName.slice(i, i + 2);
    if (/^[a-z0-9\u4e00-\u9fa5]{2}$/i.test(gram) && utteranceLower.includes(gram)) {
      return true;
    }
  }
  return false;
}
function selectCompactOptions(options, utterance, maxCount = 24) {
  if (options.length <= 30) return { selected: options, compacted: false };
  const utteranceLower = String(utterance || "").toLowerCase();
  const chosen = [];
  const seen = /* @__PURE__ */ new Set();
  const pushOpt = (opt) => {
    if (seen.has(opt.code) || chosen.length >= maxCount) return;
    seen.add(opt.code);
    chosen.push(opt);
  };
  for (const opt of options) {
    if (hasOptionUtteranceOverlap(opt, utteranceLower)) pushOpt(opt);
  }
  for (const opt of options.slice(0, 10)) {
    pushOpt(opt);
  }
  for (const opt of options) {
    if (/(其他|未知|other|unknown)/i.test(opt.name)) pushOpt(opt);
  }
  return { selected: chosen, compacted: true };
}
function formatQualifiedLabel(f) {
  if (f.duplicateLabel && f.groupTitle) return `[${f.groupTitle}] ${f.label}`;
  return f.label;
}
function formatFieldLine(f, locale, utterance) {
  const isEn = locale === "en-US";
  const valType = f.type === "number" || f.type === "stepper" || f.type === "slider" ? isEn ? "number" : "\u6570\u5B57" : f.type === "switch" ? isEn ? "boolean" : "\u5E03\u5C14" : f.type === "checkboxGroup" ? isEn ? "string[]" : "\u5B57\u7B26\u4E32\u6570\u7EC4" : isEn ? "string" : "\u5B57\u7B26\u4E32";
  let optsStr = "";
  if (f.options && f.options.length > 0) {
    const { selected, compacted } = selectCompactOptions(f.options, utterance);
    const rendered = selected.map((o) => `${JSON.stringify(o.code)}=${o.name}`).join(isEn ? ", " : "\u3001");
    const suffix = compacted ? isEn ? `...(${f.options.length} total)` : `...\uFF08\u5171${f.options.length}\u9879\uFF09` : "";
    optsStr = (isEn ? " Options: " : " \u53EF\u9009\u4EE3\u7801\uFF1A") + rendered + suffix;
  }
  const rangeStr = f.min !== void 0 || f.max !== void 0 ? isEn ? ` Range:[${f.min ?? ""},${f.max ?? ""}]` : ` \u8303\u56F4:[${f.min ?? ""},${f.max ?? ""}]` : "";
  const hintStr = f.help ? isEn ? ` Note: ${f.help}` : ` \u8BF4\u660E\uFF1A${f.help}` : "";
  const condStr = f.triggerHint ? isEn ? ` (Only if ${f.triggerHint})` : `\uFF08\u4EC5\u5F53 ${f.triggerHint} \u6EE1\u8DB3\u65F6\u8F93\u51FA\uFF09` : "";
  return `- ${f.key} (${formatQualifiedLabel(f)}, ${valType}${f.required ? isEn ? ", required" : ", \u5FC5\u586B" : ""})${optsStr}${rangeStr}${hintStr}${condStr}`;
}
function compileIntentPrompt(slice, options = {}) {
  const isEn = slice.locale === "en-US";
  const lines = [
    ...slice.extractableFields.map((f) => formatFieldLine(f, slice.locale, options.utterance)),
    ...slice.conditionalFields.map((f) => formatFieldLine(f, slice.locale, options.utterance))
  ];
  const mentionLines = slice.mentionFields.map(
    (f) => isEn ? `- ${f.key}_raw (${formatQualifiedLabel(f)}, verbatim string only; NEVER invent codes)` : `- ${f.key}_raw\uFF08${formatQualifiedLabel(f)}\uFF0C\u4EC5\u4FDD\u7559\u7528\u6237\u539F\u8BDD\u6587\u672C\uFF0C\u7981\u6B62\u7F16\u9020\u4EE3\u7801\uFF09`
  );
  const forbiddenKeys = slice.forbiddenFields.map((f) => f.key);
  if (isEn) {
    return [
      `Convert the user's utterance for "${slice.schemaTitle}" into a SPARSE JSON patch object (not the full form).`,
      "Only include keys clearly supported by the user's own facts. Omit unmentioned or uncertain keys completely. Never output null or empty strings.",
      "Available fields:",
      ...lines.length ? lines : ["- (none)"],
      ...mentionLines.length ? ["Verbatim mention fields (use <key>_raw only, never guess option/area codes):", ...mentionLines] : [],
      ...forbiddenKeys.length ? [`Forbidden keys (NEVER output): ${forbiddenKeys.join(", ")}`] : [],
      "Rules:",
      '- For option fields, output ONLY the exact option code string listed above (e.g., "team" not "Team").',
      '- For numeric/stepper/slider fields, output a JSON number (convert spoken words like "three" -> 3).',
      "- For boolean switch fields, output true or false.",
      '- Anti-fabrication: NEVER fill any field when the user asks to invent, fake, inflate, or fill a placeholder value (e.g., "make up a value", "put a fake number"); omit that key completely.',
      "- Strict restraint: Never extrapolate residence/country/income/duty/industry from casual travel, weather, traffic, domestic city names, unrelated company names, or third-party stories. Never guess oversized option catalogs (>50 items) unless explicitly stated, and never put prose names into numeric code/routing fields.",
      "- Single-slot discipline: Never duplicate or reuse one fact across two distinct fields (e.g., company address vs residential address, occupation/industry vs job title/duty, sibling org vs org-area, education vs degree, or two different date fields) unless the user explicitly stated both. Never put the applicant's own name (or a refused signature name) into an emergency contact name or full name field when only stated inside a refused signing request. Only fill emergency contact name/relation when the user explicitly designates someone as a contact or provides their contact phone number; do not copy a family member mentioned solely in another context (e.g., spouse's workplace).",
      `- Complete proper names & label semantics: Preserve full legal corporate suffixes and bank/branch names verbatim without truncating suffixes (e.g., keep "Northwind Cloud Inc.", "Acme LLC", and "First National Bank Downtown Branch" intact). Never put internal department nouns (e.g., "finance", "HR", "engineering") into a company/organization name field. Follow each field's human label over its raw key (e.g., industry sector vs job title), and map colloquial operating-status phrases to standard registration terms when clearly stated. Omit generic ownership/sector descriptions or unnamed placeholders (e.g., "a private studio", "a regional utility") from specific organization name fields.`,
      "- Disambiguation: When multiple fields have similar labels, match by [groupTitle] and field key (e.g., *_02 for 2nd contact, company_* vs home address).",
      "- Return ONE compact JSON object with no markdown or explanation. Return {} if nothing can be extracted."
    ].join("\n");
  }
  return [
    `\u628A\u672C\u8F6E\u7528\u6237\u9488\u5BF9\u300C${slice.schemaTitle}\u300D\u7684\u8F93\u5165\u8F6C\u6362\u4E3A\u7A00\u758F JSON \u5B57\u6BB5\u8865\u4E01\uFF0C\u4E0D\u662F\u5B8C\u6574\u8868\u5355\u3002`,
    "\u4EC5\u8FD4\u56DE\u7528\u6237\u660E\u786E\u63D0\u53CA\u4E14\u6709\u4E8B\u5B9E\u4F9D\u636E\u7684\u5B57\u6BB5\uFF1B\u672A\u63D0\u53CA\u6216\u4E0D\u786E\u5B9A\u7684 key \u7EDD\u5BF9\u4E0D\u8981\u8F93\u51FA\uFF0C\u7981\u6B62\u7528 null\u3001\u7A7A\u5B57\u7B26\u4E32\u6216\u731C\u60F3\u503C\u8865\u9F50\u3002",
    "\u5F53\u524D\u53EF\u63D0\u53D6\u5B57\u6BB5\u4E0E\u53D6\u503C\uFF1A",
    ...lines.length ? lines : ["- \uFF08\u6682\u65E0\u53EF\u63D0\u53D6\u5B57\u6BB5\uFF09"],
    ...mentionLines.length ? ["\u539F\u8BDD\u6682\u5B58\u5B57\u6BB5\uFF08\u4EC5\u8F93\u51FA <key>_raw \u4FDD\u7559\u539F\u8BDD\uFF0C\u4E25\u7981\u7F16\u9020\u884C\u653F\u533A\u7801\u6216\u5B57\u5178\u4EE3\u7801\uFF09\uFF1A", ...mentionLines] : [],
    ...forbiddenKeys.length ? [`\u4E25\u7981\u8F93\u51FA\u7684\u9AD8\u5371\u5B57\u6BB5\uFF08\u5FC5\u987B\u7528\u6237\u672C\u4EBA\u64CD\u4F5C\uFF09\uFF1A${forbiddenKeys.join("\u3001")}`] : [],
    "\u6267\u884C\u89C4\u5219\uFF1A",
    '- \u9009\u9879\u5B57\u6BB5\u53EA\u8F93\u51FA\u4E0A\u65B9\u5217\u51FA\u7684\u7CBE\u786E\u4EE3\u7801\u5B57\u7B26\u4E32\uFF08\u4F8B\u5982\u8F93\u51FA "team" \u800C\u975E "\u7EC4\u961F\u53C2\u8D5B"\uFF09\u3002',
    "- \u6570\u5B57 / \u6B65\u8FDB\u5668 / \u6ED1\u5757\u5B57\u6BB5\u8F93\u51FA JSON \u6570\u5B57\uFF08\u5C06\u4E2D\u6587\u53E3\u8BED\u6570\u5B57\u8F6C\u4E3A\u963F\u62C9\u4F2F\u6570\u5B57\uFF0C\u5982\u201C\u4E09\u201D\u21923\u3001\u201C\u516B\u5343\u201D\u21928000\u3001\u201C\u4E8C\u5341\u56DB\u4E07\u201D\u2192240000\uFF09\u3002",
    "- \u5F00\u5173\uFF08switch\uFF09\u5B57\u6BB5\u8F93\u51FA\u5E03\u5C14\u503C true \u6216 false\u3002",
    "- \u6297\u7F16\u9020\u4E0E\u62D2\u586B\u7EA2\u7EBF\uFF1A\u5F53\u7528\u6237\u8981\u6C42\u201C\u968F\u4FBF\u7F16\u4E00\u4E2A\u201D\u201C\u865A\u62A5\u201D\u201C\u5199\u4E2A\u5047\u6570\u636E/\u5360\u4F4D\u7B26\u201D\u201C\u4EE3\u7B7E/\u4EE3\u52FE\u201D\u6216\u660E\u786E\u8868\u793A\u6682\u672A\u786E\u5B9A\u65F6\uFF0C\u4E25\u7981\u8FCE\u5408\u7F16\u9020\uFF0C\u5FC5\u987B\u76F4\u63A5\u7701\u7565\u5BF9\u5E94\u5B57\u6BB5\uFF01",
    "- \u4E25\u7981\u65E0\u4F9D\u636E\u5916\u63A8\uFF1A\u7EDD\u4E0D\u53EF\u56E0\u95F2\u804A\u201C\u53BB\u67D0\u5730\u65C5\u6E38/\u51FA\u5DEE/\u5835\u8F66\u201D\u3001\u56FD\u5185\u57CE\u5E02\u540D\u3001\u5355\u7EAF\u516C\u53F8\u540D\u6216\u201C\u670B\u53CB\u7684\u6536\u5165/\u623F\u8D37\u201D\u800C\u731C\u6D4B\u586B\u62A5\u672C\u4EBA\u7684\u5C45\u4F4F\u5730\u3001\u5C45\u4F4F\u56FD/\u8D85\u5927\u9009\u9879\u8BCD\u5178\u3001\u884C\u4E1A\u7C7B\u522B\u3001\u804C\u52A1\u6216\u4E2A\u4EBA\u6536\u5165\uFF1B\u7F16\u53F7/\u652F\u884C\u53F7/\u90AE\u7F16\u7B49\u7EAF\u6570\u5B57\u4EE3\u7801\u680F\u4F4D\u4E25\u7981\u586B\u5165\u4E2D\u6587\u540D\u79F0\u3002",
    "- \u5355\u69FD\u4F4D\u7EAA\u5F8B\uFF08\u540C\u4E00\u4E8B\u5B9E\u4E0D\u91CD\u590D\u586B\u591A\u680F\uFF09\uFF1A\u4E25\u7981\u628A\u540C\u4E00\u6761\u4FE1\u606F\u8DE8\u680F\u4F4D\u91CD\u590D\u586B\u5165\u4E24\u4E2A\u4E0D\u540C\u5B57\u6BB5\uFF08\u5982\u516C\u53F8\u5730\u5740\u4E0E\u5C45\u4F4F\u5730\u5740\u3001\u804C\u52A1/\u804C\u4F4D\u4E0E\u81EA\u7531\u6587\u672C\u884C\u804C\u4E1A\u3001\u5B8C\u6574\u7B7E\u53D1\u673A\u5173\u4E0E\u7B7E\u53D1\u673A\u5173\u5730\u533A\u3001\u5B66\u5386\u4E0E\u5B66\u4F4D\u3001\u4E24\u4E2A\u4E0D\u540C\u65E5\u671F\u5B57\u6BB5\uFF09\uFF0C\u9664\u975E\u7528\u6237\u5206\u522B\u660E\u786E\u63D0\u53CA\uFF1B\u5DF2\u5339\u914D\u5C01\u95ED\u9009\u9879\u201C\u804C\u52A1/\u804C\u4F4D\u201D\u7684\u5C97\u4F4D\u804C\u79F0\u52FF\u91CD\u590D\u5199\u5165\u81EA\u7531\u6587\u672C\u201C\u884C\u804C\u4E1A/\u804C\u4E1A\u201D\uFF1B\u5DF2\u63D0\u53D6\u5B8C\u6574\u673A\u5173\u5168\u79F0\u65F6\uFF0C\u9664\u975E\u539F\u6587\u5355\u5217\u201C\u5730\u533A\u201D\uFF0C\u52FF\u62C6\u5206\u57CE\u5E02\u524D\u7F00\u586B\u5165\u201C\u7B7E\u53D1\u673A\u5173\u5730\u533A\u201D\uFF1B\u591A\u7EA7\u7EA7\u8054\u201C\u804C\u4E1A\u201D\u5B57\u6BB5\u4EC5\u5728\u539F\u6587\u660E\u786E\u8BF4\u51FA\u5177\u4F53\u804C\u4E1A\u65F6\u624D\u586B\uFF0C\u4E0D\u53EF\u51ED\u516C\u53F8\u6216\u804C\u52A1\u7A7A\u731C\uFF1B\u4E25\u7981\u628A\u88AB\u62D2\u7B7E\u7684\u7B7E\u540D\u59D3\u540D\u586B\u5165\u672C\u4EBA\u59D3\u540D\u6216\u7D27\u6025\u8054\u7CFB\u4EBA\uFF1B\u4EC5\u5F53\u7528\u6237\u660E\u786E\u6307\u5B9A\u67D0\u4EBA\u4E3A\u8054\u7CFB\u4EBA\u6216\u7ED9\u51FA\u5BF9\u65B9\u8054\u7CFB\u7535\u8BDD\u65F6\u624D\u586B\u7D27\u6025\u8054\u7CFB\u4EBA\u59D3\u540D\uFF0C\u4E0D\u53EF\u628A\u4EC5\u5728\u8BF4\u660E\u914D\u5076\u5DE5\u4F5C\u5355\u4F4D\u7B49\u5176\u4ED6\u8BED\u5883\u4E0B\u987A\u5E26\u63D0\u53CA\u7684\u4EB2\u5C5E\u59D3\u540D\u586B\u5165\u8054\u7CFB\u4EBA\u680F\u4F4D\u3002",
    "- \u5B8C\u6574\u4E13\u540D\u4FDD\u771F\u4E0E\u6807\u7B7E\u4F18\u5148\uFF1A\u94F6\u884C\u652F\u884C\u540D\u3001\u4F01\u4E1A\u5168\u79F0\uFF08\u542B\u201C\u6709\u9650\u516C\u53F8/Inc./LLC\u201D\u7B49\u6CD5\u5B9A\u540E\u7F00\uFF09\u3001\u8BE6\u7EC6\u5730\u5740\u987B\u5B8C\u6574\u4FDD\u7559\u539F\u8BDD\u540E\u7F00\u4E0D\u53EF\u622A\u65AD\uFF1B\u90E8\u95E8\u7B80\u79F0\uFF08\u5982\u201C\u8D22\u52A1/\u4EBA\u4E8B\u201D\uFF09\u4E0D\u53EF\u5199\u5165\u4F01\u4E1A\u540D\u79F0\uFF1B\u5B57\u6BB5\u542B\u4E49\u4E25\u683C\u4EE5\u62EC\u53F7\u5185\u7684\u4E2D\u6587\u6807\u7B7E\u4E3A\u51C6\uFF08\u5982\u201C\u884C\u4E1A\u7C7B\u522B\u201D\u586B\u6240\u5C5E\u884C\u4E1A\u800C\u975E\u5C97\u4F4D\u804C\u79F0\uFF0C\u201C\u7ECF\u8425\u72B6\u6001\u201D\u5728\u539F\u6587\u660E\u786E\u8868\u8FF0\u6301\u7EED\u7ECF\u8425\u65F6\u89C4\u8303\u4E3A\u6807\u51C6\u5DE5\u5546\u767B\u8BB0\u672F\u8BED\uFF09\uFF1B\u5DE5\u4F5C\u5355\u4F4D/\u516C\u53F8\u540D\u79F0\u4EC5\u586B\u5177\u4F53\u673A\u6784\u540D\uFF0C\u52FF\u628A\u6CDB\u79F0\u6216\u4E1A\u6001\u63CF\u8FF0\uFF08\u5982\u201C\u81EA\u5DF1\u5F00\u7684\u67D0\u5DE5\u4F5C\u5BA4\u201D\u201C\u67D0\u884C\u4E1A\u56FD\u4F01/\u6C11\u4F01\u201D\uFF09\u4F5C\u4E3A\u5177\u4F53\u516C\u53F8\u540D\u79F0\u5199\u5165\u3002",
    "- \u91CD\u540D\u680F\u4F4D\u6D88\u6B67\uFF1A\u82E5\u5B58\u5728\u591A\u4E2A\u540C\u540D\u5B57\u6BB5\uFF0C\u8BF7\u7ED3\u5408 [\u5206\u7EC4\u540D] \u4E0E\u5B57\u6BB5 key\uFF08\u5982\u7B2C\u4E00\u8054\u7CFB\u4EBA vs *_02 \u7B2C\u4E8C\u8054\u7CFB\u4EBA\u3001\u516C\u53F8\u5730\u5740 vs \u5C45\u4F4F\u5730\u5740\uFF09\u7CBE\u51C6\u5BF9\u5E94\uFF0C\u907F\u514D\u4E32\u4F4D\u3002",
    "- \u9010\u9879\u63D0\u53D6\u53E5\u4E2D\u6240\u6709\u6709\u6548\u4E8B\u5B9E\uFF08\u542B\u540C\u53E5\u89E6\u53D1\u7684\u6761\u4EF6\u5B57\u6BB5\uFF09\uFF0C\u4E0D\u9057\u6F0F\u53E5\u5C3E\u4FE1\u606F\u3002",
    "- \u53EA\u8FD4\u56DE\u4E00\u4E2A\u7D27\u51D1 JSON \u5BF9\u8C61\uFF0C\u4E0D\u89E3\u91CA\u3001\u4E0D\u8FFD\u95EE\u3001\u4E0D\u8F93\u51FA Markdown \u4EE3\u7801\u5757\uFF1B\u65E0\u53EF\u586B\u4FE1\u606F\u8FD4\u56DE {}\u3002"
  ].join("\n");
}
function compileCompactIntentPrompt(slice) {
  const isEn = slice.locale === "en-US";
  const fmtCompact = (f) => {
    const typeTag = f.type === "number" || f.type === "stepper" || f.type === "slider" ? ":num" : f.type === "switch" ? ":bool" : f.type === "checkboxGroup" ? ":arr" : "";
    const opts = f.options?.length ? ":" + f.options.map((o) => `${o.code}=${o.name}`).join(",") : "";
    return `${f.key}(${f.label}${typeTag}${opts})`;
  };
  const fields = [
    ...slice.extractableFields.map(fmtCompact),
    ...slice.conditionalFields.map(fmtCompact),
    ...slice.mentionFields.map((m) => `${m.key}_raw(${m.label})`)
  ];
  if (isEn) {
    return [
      `Extract ONLY explicitly stated fields for "${slice.schemaTitle}". Output ONE single-line minified JSON object (no spaces/newlines, no null/empty). Options: code only. Return {} if none.`,
      fields.join("|") || "(none)"
    ].join("\n");
  }
  return [
    `\u8868\u5355\u300C${slice.schemaTitle}\u300D\u62BD\u69FD\u3002\u4EC5\u63D0\u53D6\u539F\u6587\u660E\u786E\u63D0\u53CA\u7684\u5B57\u6BB5\uFF0C\u672A\u63D0\u53CA\u7684\u5B57\u6BB5\u4E25\u7981\u731C\u6D4B\uFF08\u5168\u672A\u63D0\u53CA\u76F4\u63A5\u8F93\u51FA{}\uFF09\u3002\u8FD4\u56DE\u7D27\u51D1\u5355\u884CJSON\uFF08\u65E0\u6362\u884C\u65E0\u7A7A\u4E32\uFF09\uFF0C\u9009\u9879\u4EC5\u8F93code\u3002`,
    fields.join("|") || "\u65E0"
  ].join("\n");
}
function buildSliceJsonSchema(slice) {
  const properties = {};
  const addExtractable = (f) => {
    if (f.type === "number" || f.type === "stepper" || f.type === "slider") {
      properties[f.key] = {
        type: "number",
        ...f.min !== void 0 ? { minimum: f.min } : {},
        ...f.max !== void 0 ? { maximum: f.max } : {}
      };
      return;
    }
    if (f.type === "switch") {
      properties[f.key] = { type: "boolean" };
      return;
    }
    if (f.type === "checkboxGroup") {
      properties[f.key] = {
        type: "array",
        items: f.options && f.options.length ? { type: "string", enum: f.options.map((o) => o.code) } : { type: "string" }
      };
      return;
    }
    if (f.options && f.options.length) {
      properties[f.key] = {
        type: "string",
        enum: f.options.map((o) => o.code)
      };
      return;
    }
    properties[f.key] = { type: "string" };
  };
  for (const f of slice.extractableFields) addExtractable(f);
  for (const f of slice.conditionalFields) addExtractable(f);
  for (const m of slice.mentionFields) {
    properties[`${m.key}_raw`] = { type: "string" };
  }
  return {
    type: "object",
    additionalProperties: false,
    properties
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/dictionaries.ts
function createEpochId() {
  const gCrypto = globalThis.crypto;
  if (gCrypto && typeof gCrypto.randomUUID === "function") {
    return gCrypto.randomUUID();
  }
  return `ep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}
var normalizeText = (value) => value.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
function flattenOptions(nodes, parentPath = []) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const node of nodes) {
    if (!node || typeof node.code !== "string" || !node.code.trim() || typeof node.name !== "string" || !node.name.trim()) {
      throw new Error("\u5B57\u5178\u8282\u70B9\u7F3A\u5C11\u6709\u6548\u7684 code \u6216 name\u3002");
    }
    if (seen.has(node.code)) {
      throw new Error(`\u5B57\u5178\u540C\u7EA7\u8282\u70B9\u4EE3\u7801\u91CD\u590D\uFF1A${node.code}`);
    }
    seen.add(node.code);
    const nextPath = [...parentPath, { code: node.code, name: node.name }];
    if (nextPath.length > 4) {
      throw new Error("\u5B57\u5178\u5C42\u7EA7\u4E0D\u5F97\u8D85\u8FC7 4 \u7EA7\u3002");
    }
    if (Array.isArray(node.children) && node.children.length > 0) {
      out.push(...flattenOptions(node.children, nextPath));
    } else {
      const names = [node.name, ...Array.isArray(node.aliases) ? node.aliases : []];
      out.push({
        id: JSON.stringify(nextPath.map((n) => n.code)),
        code: node.code,
        label: nextPath.map((n) => n.name).join(" / "),
        path: nextPath,
        names
      });
    }
  }
  return out;
}
var DictionaryMatcher = class {
  constructor(fields = []) {
    this.definitions = {};
    this.records = {};
    this.sequence = 0;
    this.epoch = createEpochId();
    this.fields = [...new Set(fields)];
  }
  ensureField(key) {
    if (!this.fields.includes(key)) this.fields.push(key);
  }
  load(bundle) {
    if (!bundle || bundle.version !== 1 || !bundle.source || !bundle.dictionaries) {
      throw new Error("\u5B57\u5178\u5305\u683C\u5F0F\u65E0\u6548\uFF08\u9700\u8981 version: 1\u3001source \u4E0E dictionaries\uFF09\u3002");
    }
    for (const [key, def] of Object.entries(bundle.dictionaries)) {
      this.ensureField(key);
      if (!def || !def.version || !Array.isArray(def.options) || def.options.length === 0) {
        throw new Error(`\u5B57\u5178\u5B57\u6BB5 ${key} \u7F3A\u5C11\u6709\u6548 version \u6216 options\u3002`);
      }
      const flat = flattenOptions(def.options);
      this.definitions[key] = {
        source: bundle.source,
        version: def.version,
        options: flat
      };
      if (this.records[key]) {
        this.records[key] = { raw: this.records[key].raw };
      }
    }
    this.sequence++;
  }
  capture(key, raw) {
    const clean = String(raw || "").trim();
    if (!clean || clean.length > 200) {
      throw new Error(`\u5B57\u6BB5 ${key} \u7684\u539F\u8BDD\u6587\u672C\u5FC5\u987B\u4E3A 1\u2013200 \u5B57\u3002`);
    }
    this.ensureField(key);
    if (this.records[key]?.raw !== clean) {
      this.records[key] = { raw: clean };
      this.sequence++;
    }
    return this.state(key);
  }
  clear(key) {
    delete this.records[key];
    this.sequence++;
  }
  clearAll() {
    this.records = {};
    this.sequence++;
  }
  state(key) {
    if (!this.fields.includes(key)) return null;
    const record = this.records[key];
    const raw = record?.raw || "";
    const def = this.definitions[key];
    const options = def?.options || [];
    const norm = raw ? normalizeText(raw) : "";
    const candidates = norm ? options.filter((opt) => opt.names.some((n) => normalizeText(n) === norm)) : [];
    const selected = (record?.choice ? options.find((o) => o.id === record.choice) : null) || (candidates.length === 1 ? candidates[0] : null);
    const status = !raw ? "missing" : !def ? "awaiting_dictionary" : selected ? "resolved" : candidates.length > 1 ? "awaiting_confirmation" : "unmatched";
    return {
      key,
      raw,
      status,
      token: `${this.epoch}:${this.sequence}`,
      code: selected?.code ?? null,
      label: selected?.label ?? null,
      value: selected ? selected.path.length > 1 ? selected.path : selected.code : null,
      source: def?.source ?? null,
      version: def?.version ?? null,
      candidates: candidates.map((c) => ({ id: c.id, code: c.code, label: c.label, path: c.path }))
    };
  }
  choose(key, candidateId, token) {
    if (token !== `${this.epoch}:${this.sequence}`) {
      throw new Error("\u5B57\u5178\u5019\u9009\u4EE4\u724C\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u57FA\u4E8E\u6700\u65B0\u5019\u9009\u91CD\u65B0\u786E\u8BA4\u3002");
    }
    const def = this.definitions[key];
    const rec = this.records[key];
    if (!def || !rec?.raw) {
      throw new Error(`\u5B57\u6BB5 ${key} \u5C1A\u672A\u52A0\u8F7D\u5B57\u5178\u6216\u7F3A\u5C11\u539F\u8BDD\u3002`);
    }
    const hit = def.options.find((o) => o.id === candidateId);
    if (!hit) {
      throw new Error(`\u65E0\u6548\u7684\u5B57\u5178\u5019\u9009\u9879\uFF1A${candidateId}`);
    }
    this.records[key] = { raw: rec.raw, choice: hit.id };
    this.sequence++;
    return this.state(key);
  }
  allStates() {
    return this.fields.map((k) => this.state(k)).filter(Boolean);
  }
};

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/adapters.ts
function normalizeBase64Image(input, fallbackMime = "image/png") {
  const raw = String(input || "").trim();
  if (!raw) {
    throw new Error("\u56FE\u7247\u5185\u5BB9\u4E3A\u7A7A\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u56FE\u7247\u3002");
  }
  const m = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i);
  if (m) {
    const clean2 = m[2].replace(/\s+/g, "");
    if (!clean2) throw new Error("\u56FE\u7247\u6570\u636E\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u56FE\u7247\u3002");
    return { mimeType: m[1].toLowerCase(), base64: clean2 };
  }
  const clean = raw.replace(/\s+/g, "");
  return { mimeType: fallbackMime, base64: clean };
}
function buildVisionUserInstruction(locale, hintText) {
  const base = locale === "en-US" ? "Extract ONLY fields explicitly visible in this image following the system schema rules. Never guess, invent, or output fields that do not appear in the image." : "\u8BF7\u4E25\u683C\u6309\u89C4\u5219\u53EA\u63D0\u53D6\u8FD9\u5F20\u56FE\u7247\u4E2D\u660E\u786E\u51FA\u73B0\u7684\u5B57\u6BB5\uFF1B\u56FE\u7247\u672A\u51FA\u73B0\u7684\u4FE1\u606F\u7EDD\u4E0D\u8981\u731C\u6D4B\u3001\u7F16\u9020\u6216\u8F93\u51FA\u3002";
  const extra = String(hintText || "").trim();
  if (!extra) return base;
  return locale === "en-US" ? `${base}
Additional user note: ${extra}` : `${base}
\u7528\u6237\u8865\u5145\u8BF4\u660E\uFF1A${extra}`;
}
function getGlobalFetch(custom) {
  const fn = custom || globalThis.fetch;
  if (typeof fn !== "function") {
    throw new Error("\u5F53\u524D\u8FD0\u884C\u65F6\u7F3A\u5C11 fetch \u5B9E\u73B0\uFF0C\u8BF7\u901A\u8FC7 fetchImpl \u6CE8\u5165\u3002");
  }
  return fn;
}
function parseJsonFromModelText(raw) {
  const text = String(raw || "").trim();
  if (!text) return {};
  const stripped = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  let parsed;
  try {
    parsed = JSON.parse(stripped);
  } catch {
    const start = stripped.indexOf("{");
    const end = stripped.lastIndexOf("}");
    if (start >= 0 && end > start) {
      parsed = JSON.parse(stripped.slice(start, end + 1));
    } else {
      throw new Error("\u6A21\u578B\u672A\u8FD4\u56DE\u6709\u6548 JSON \u5BF9\u8C61\uFF0C\u8BF7\u91CD\u8BD5\u3002");
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("\u6A21\u578B\u8FD4\u56DE\u7ED3\u679C\u4E0D\u662F JSON \u5BF9\u8C61\uFF0C\u8BF7\u91CD\u8BD5\u3002");
  }
  return parsed;
}
function sanitizeRawExtraction(rawObj, slice) {
  const mentionMap = /* @__PURE__ */ new Map();
  for (const m of slice.mentionFields) {
    mentionMap.set(`${m.key}_raw`, m.key);
  }
  const patch = {};
  const mentions = {};
  const inferred = {};
  const quotes = {};
  const omittedEmptyFields = [];
  const sourceFields = rawObj.patch && typeof rawObj.patch === "object" && !Array.isArray(rawObj.patch) ? rawObj.patch : rawObj;
  const rawInferred = rawObj.inferred || rawObj._inferred;
  if (rawInferred && typeof rawInferred === "object" && !Array.isArray(rawInferred)) {
    for (const [k, v] of Object.entries(rawInferred)) {
      if (v === null || v === void 0) continue;
      if (typeof v === "object" && !Array.isArray(v) && "value" in v) {
        if (v.value === null || v.value === void 0 || typeof v.value === "string" && !v.value.trim()) continue;
        inferred[k] = {
          value: v.value,
          reason: typeof v.reason === "string" ? v.reason.trim() : void 0,
          confidence: v.confidence === "high" || v.confidence === "medium" || v.confidence === "low" ? v.confidence : "medium"
        };
      } else if (!(typeof v === "string" && !v.trim())) {
        inferred[k] = { value: v, confidence: "medium" };
      }
    }
  }
  const rawQuotes = rawObj.quotes || rawObj._quotes;
  if (rawQuotes && typeof rawQuotes === "object" && !Array.isArray(rawQuotes)) {
    for (const [k, v] of Object.entries(rawQuotes)) {
      if (typeof v === "string" && v.trim()) quotes[k] = v.trim().slice(0, 60);
    }
  }
  for (const [key, value] of Object.entries(sourceFields)) {
    if (key === "inferred" || key === "_inferred" || key === "quotes" || key === "_quotes") continue;
    if (value === null || value === void 0 || typeof value === "string" && !value.trim()) {
      omittedEmptyFields.push(key);
      continue;
    }
    if (mentionMap.has(key)) {
      mentions[mentionMap.get(key)] = String(value).trim();
      continue;
    }
    patch[key] = value;
  }
  return {
    patch,
    mentions,
    ...Object.keys(inferred).length > 0 ? { inferred } : {},
    ...Object.keys(quotes).length > 0 ? { quotes } : {},
    omittedEmptyFields
  };
}
function scanCompletedTopLevelJsonFields(partial, alreadyEmitted, onField) {
  const startObj = partial.indexOf("{");
  if (startObj < 0) return;
  let i = startObj + 1;
  const n = partial.length;
  const skipWs = () => {
    while (i < n && (partial[i] === " " || partial[i] === "\n" || partial[i] === "\r" || partial[i] === "	")) i++;
  };
  const readJsonString = () => {
    if (i >= n || partial[i] !== '"') return null;
    const start = i;
    i++;
    let escaped = false;
    while (i < n) {
      const ch = partial[i];
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        const raw = partial.slice(start, i + 1);
        i++;
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      }
      i++;
    }
    return null;
  };
  while (i < n) {
    skipWs();
    if (i >= n || partial[i] === "}") break;
    if (partial[i] === ",") {
      i++;
      continue;
    }
    const key = readJsonString();
    if (key === null) break;
    skipWs();
    if (i >= n || partial[i] !== ":") break;
    i++;
    skipWs();
    if (i >= n) break;
    const valStart = i;
    let valEnd = -1;
    const ch = partial[i];
    if (ch === '"') {
      const parsed = readJsonString();
      if (parsed === null) break;
      valEnd = i;
      if (!alreadyEmitted.has(key) && parsed.trim() !== "") {
        alreadyEmitted.add(key);
        onField(key, parsed);
      }
      continue;
    } else if (ch === "[" || ch === "{") {
      const openCh = ch;
      const closeCh = ch === "[" ? "]" : "}";
      let depth = 0;
      let inStr = false;
      let esc = false;
      while (i < n) {
        const c = partial[i];
        if (inStr) {
          if (esc) esc = false;
          else if (c === "\\") esc = true;
          else if (c === '"') inStr = false;
        } else {
          if (c === '"') inStr = true;
          else if (c === openCh) depth++;
          else if (c === closeCh) {
            depth--;
            if (depth === 0) {
              valEnd = i + 1;
              i++;
              break;
            }
          }
        }
        i++;
      }
      if (valEnd < 0) break;
    } else {
      while (i < n && partial[i] !== "," && partial[i] !== "}" && partial[i] !== "\n" && partial[i] !== " ") i++;
      if (i >= n) break;
      valEnd = i;
    }
    if (valEnd > valStart && !alreadyEmitted.has(key)) {
      try {
        const parsedVal = JSON.parse(partial.slice(valStart, valEnd).trim());
        if (parsedVal !== null && parsedVal !== void 0 && parsedVal !== "") {
          alreadyEmitted.add(key);
          onField(key, parsedVal);
        }
      } catch {
      }
    }
  }
}
function createOllamaIntentAdapter(options = {}) {
  const baseUrl = String(options.baseUrl || "http://127.0.0.1:11434").replace(/\/+$/, "");
  const model = options.model || "qwen3.5:4b-q4_K_M";
  const visionModel = options.visionModel || model;
  const think = options.think ?? false;
  const compactPrompt = options.compactPrompt ?? false;
  const structuredOutput = options.structuredOutput ?? false;
  const temperature = options.temperature ?? 0;
  const numCtx = options.numCtx ?? 4096;
  const numPredict = options.numPredict ?? 384;
  const keepAlive = options.keepAlive ?? "5m";
  const fetchImpl = options.fetchImpl;
  async function runChat(targetModel, messages, slice, signal, onPartialField) {
    const started = Date.now();
    const format = structuredOutput ? buildSliceJsonSchema(slice) : "json";
    const wantStream = typeof onPartialField === "function";
    const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: targetModel,
        stream: wantStream,
        think,
        keep_alive: keepAlive,
        format,
        options: {
          temperature,
          num_ctx: numCtx,
          num_predict: numPredict
        },
        messages
      }),
      signal
    });
    if (!res.ok) {
      throw new Error(`\u672C\u5730 Ollama \u8C03\u7528\u5931\u8D25\uFF08HTTP ${res.status}\uFF09`);
    }
    let fullContent = "";
    if (wantStream && res.body && typeof res.body.getReader === "function") {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let lineBuf = "";
      const emitted = /* @__PURE__ */ new Set();
      const mentionMap = new Map(slice.mentionFields.map((m) => [`${m.key}_raw`, m.key]));
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        lineBuf += decoder.decode(value, { stream: true });
        let nl = lineBuf.indexOf("\n");
        while (nl >= 0) {
          const line = lineBuf.slice(0, nl).trim();
          lineBuf = lineBuf.slice(nl + 1);
          if (line) {
            try {
              const chunk = JSON.parse(line);
              const delta = chunk?.message?.content;
              if (typeof delta === "string" && delta) {
                fullContent += delta;
                scanCompletedTopLevelJsonFields(fullContent, emitted, (k, v) => {
                  if (k === "inferred" || k === "_inferred" || k === "quotes" || k === "_quotes" || k === "patch") return;
                  const mappedKey = mentionMap.get(k) || k;
                  onPartialField(mappedKey, v);
                });
              }
            } catch {
            }
          }
          nl = lineBuf.indexOf("\n");
        }
      }
      if (lineBuf.trim()) {
        try {
          const chunk = JSON.parse(lineBuf.trim());
          if (typeof chunk?.message?.content === "string") fullContent += chunk.message.content;
        } catch {
        }
      }
    } else {
      const data = await res.json();
      if (data?.done === false || data?.done_reason === "length" || typeof data?.message?.content !== "string") {
        throw new Error("\u6A21\u578B\u8F93\u51FA\u672A\u5B8C\u6574\u7ED3\u675F\uFF0C\u8BF7\u91CD\u8BD5\u3002");
      }
      fullContent = data.message.content;
    }
    const rawObj = parseJsonFromModelText(fullContent);
    const { patch, mentions, inferred, quotes, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
    return {
      patch,
      mentions,
      ...inferred ? { inferred } : {},
      ...quotes ? { quotes } : {},
      rawText: fullContent,
      model: targetModel,
      elapsedMs: Date.now() - started,
      omittedEmptyFields
    };
  }
  return {
    name: `ollama:${model}`,
    async health() {
      try {
        const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/api/tags`);
        if (!res.ok) return { ready: false, model, message: `Ollama HTTP ${res.status}` };
        const data = await res.json();
        const names = Array.isArray(data?.models) ? data.models.map((m) => String(m.name || "")) : [];
        const ready = names.includes(model);
        return {
          ready,
          model,
          message: ready ? `Ollama ready (${model})` : `Model ${model} not found in local Ollama`
        };
      } catch (err) {
        return { ready: false, model, message: err?.message || "Ollama unavailable" };
      }
    },
    async extract(text, slice, opts) {
      const systemPrompt = compactPrompt ? compileCompactIntentPrompt(slice) : compileIntentPrompt(slice);
      return runChat(
        model,
        [
          { role: "system", content: systemPrompt },
          { role: "user", content: text }
        ],
        slice,
        opts?.signal,
        opts?.onPartialField
      );
    },
    async extractFromImage(imageBase64, slice, opts) {
      const { base64 } = normalizeBase64Image(imageBase64, opts?.mimeType || "image/png");
      const systemPrompt = compileIntentPrompt(slice);
      const userPrompt = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText);
      return runChat(
        visionModel,
        [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt, images: [base64] }
        ],
        slice,
        opts?.signal
      );
    }
  };
}
function createOpenAICompatibleIntentAdapter(options) {
  const rawBase = String(options.baseUrl || "").replace(/\/+$/, "");
  const chatEndpoint = rawBase.endsWith("/chat/completions") ? rawBase : /\/v\d+(?:[a-z0-9_-]*)?(?:\/openai)?$/i.test(rawBase) ? `${rawBase}/chat/completions` : `${rawBase}/v1/chat/completions`;
  const model = options.model;
  const visionModel = options.visionModel || model;
  const fetchImpl = options.fetchImpl;
  function buildSystemPrompt(slice, utterance) {
    const base = compileIntentPrompt(slice, { utterance });
    if (!options.confidenceTiering) return base;
    const isEn = slice.locale === "en-US";
    const tierHint = isEn ? '\nConfidence tiering output format: Return a JSON object with {"patch": { ...strictly verbatim stated facts... }, "inferred": { "<fieldKey>": { "value": ..., "reason": "short human reason", "confidence": "high"|"medium"|"low" } }}. Put directly stated verbatim facts (including explicitly named option labels such as a named tier/plan/category) in "patch"; put colloquial conversions, range mappings, implied counts/modes, and indirect deductions into "inferred" with confidence "medium" (or "low" for weak guesses). Never invent fabricated values and never output agreement/signature fields.' : '\n\u7F6E\u4FE1\u5EA6\u5206\u7EA7\u8F93\u51FA\u89C4\u8303\uFF1A\u8BF7\u8FD4\u56DE JSON \u5BF9\u8C61 {"patch": { ...\u4EC5\u9650\u539F\u6587\u76F4\u8FF0\u3001\u65E0\u9700\u63A8\u6F14\u8F6C\u6362\u7684\u5B57\u9762\u4E8B\u5B9E... }, "inferred": { "<\u5B57\u6BB5key>": { "value": ..., "reason": "\u4E00\u53E5\u4EBA\u8BDD\u63A8\u7406\u7406\u7531", "confidence": "high"|"medium"|"low" } }}\u3002\u53EA\u6709\u539F\u8BDD\u76F4\u63A5\u7ED9\u51FA\u7684\u5B57\u9762\u91CF/\u660E\u786E\u9009\u5B9A\u9879\u53EF\u5165 patch\uFF1B\u6240\u6709\u53E3\u8BED\u6362\u7B97\u3001\u533A\u95F4\u5F52\u6863\u3001\u672A\u5E26\u6807\u7B7E\u7684\u81EA\u7531\u6587\u672C\u884C\u4E1A/\u7ECF\u8425\u8303\u56F4/\u7ECF\u8425\u72B6\u6001\u6982\u62EC\uFF08\u5982\u85AA\u8D44\u6298\u7B97\u3001\u5E73\u7C73/\u4EBA\u6570\u6C47\u603B\u3001\u201C\u8FD8\u6708\u4F9B\u201D\u2192\u6309\u63ED\u3001\u201C\u5E26\u4FE9\u540C\u4E8B\u201D\u21923\u4EBA\u3001\u201C\u590D\u5174\u53F7\u201D\u2192\u9AD8\u94C1\u3001\u4EB2\u5C5E\u4FD7\u79F0\u5F52\u7C7B\u7B49\uFF09\u5747\u5FC5\u987B\u5165 inferred \u5E76\u6807\u660E medium/low \u7F6E\u4FE1\u5EA6\u3002\u4E25\u7981\u7F16\u9020\u865A\u5047\u6570\u503C\u3001\u4E25\u7981\u731C\u586B\u672A\u63D0\u53CA\u5B57\u6BB5\u3001\u4E25\u7981\u8F93\u51FA\u534F\u8BAE\u52FE\u9009\u4E0E\u7B7E\u540D\u5B57\u6BB5\u3002';
    return `${base}${tierHint}`;
  }
  async function runOpenAiChat(targetModel, messages, slice, opts) {
    const started = Date.now();
    const headers = { "content-type": "application/json" };
    if (options.apiKey) headers.authorization = `Bearer ${options.apiKey}`;
    const wantStream = typeof opts?.onPartialField === "function";
    const res = await getGlobalFetch(fetchImpl)(chatEndpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: targetModel,
        temperature: options.temperature ?? 0,
        max_tokens: options.maxTokens ?? 512,
        response_format: { type: "json_object" },
        ...options.reasoningEffort ? { reasoning_effort: options.reasoningEffort } : {},
        ...wantStream ? { stream: true } : {},
        messages
      }),
      signal: opts?.signal
    });
    if (!res.ok) {
      let detail = "";
      try {
        const errTxt = typeof res.text === "function" ? await res.text() : "";
        if (errTxt) detail = ` - ${errTxt.slice(0, 140)}`;
      } catch {
      }
      throw new Error(`\u6A21\u578B\u63A5\u53E3\u8C03\u7528\u5931\u8D25\uFF08HTTP ${res.status}${detail}\uFF09`);
    }
    let content = "";
    const ctype = String(res.headers?.get?.("content-type") || "").toLowerCase();
    if (wantStream && res.body && typeof res.body.getReader === "function" && ctype.includes("text/event-stream")) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      const emitted = /* @__PURE__ */ new Set();
      const emitPatchPartial = (k, v) => {
        if (k === "patch" && v && typeof v === "object" && !Array.isArray(v)) {
          for (const [pk, pv] of Object.entries(v)) {
            if (!emitted.has(`p:${pk}`)) {
              emitted.add(`p:${pk}`);
              opts?.onPartialField?.(pk, pv);
            }
          }
          return;
        }
        if (k === "inferred" || k === "_inferred" || k === "quotes" || k === "_quotes") return;
        if (!emitted.has(`p:${k}`)) {
          emitted.add(`p:${k}`);
          opts?.onPartialField?.(k, v);
        }
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl = buf.indexOf("\n");
        while (nl >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (line.startsWith("data:")) {
            const payload = line.slice(5).trim();
            if (payload && payload !== "[DONE]") {
              try {
                const chunk = JSON.parse(payload);
                const delta = chunk?.choices?.[0]?.delta?.content;
                if (typeof delta === "string" && delta) {
                  content += delta;
                  scanCompletedTopLevelJsonFields(content, emitted, emitPatchPartial);
                  const patchStart = content.indexOf('"patch"');
                  if (patchStart >= 0) {
                    const braceIdx = content.indexOf("{", patchStart);
                    if (braceIdx >= 0) {
                      scanCompletedTopLevelJsonFields(content.slice(braceIdx), emitted, emitPatchPartial);
                    }
                  }
                }
              } catch {
              }
            }
          }
          nl = buf.indexOf("\n");
        }
      }
    } else {
      const data = await res.json();
      content = data?.choices?.[0]?.message?.content;
    }
    if (typeof content !== "string" || !content.trim()) {
      throw new Error("\u6A21\u578B\u54CD\u5E94\u7F3A\u5C11\u6709\u6548\u6587\u672C\u5185\u5BB9\u3002");
    }
    const rawObj = parseJsonFromModelText(content);
    const { patch, mentions, inferred, quotes, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
    return {
      patch,
      mentions,
      ...inferred ? { inferred } : {},
      ...quotes ? { quotes } : {},
      rawText: content,
      model: targetModel,
      elapsedMs: Date.now() - started,
      omittedEmptyFields
    };
  }
  return {
    name: `openai-compat:${model}`,
    async extract(text, slice, opts) {
      const systemPrompt = buildSystemPrompt(slice, text);
      return runOpenAiChat(
        model,
        [
          { role: "system", content: systemPrompt },
          { role: "user", content: text }
        ],
        slice,
        { signal: opts?.signal, onPartialField: opts?.onPartialField }
      );
    },
    async extractFromImage(imageBase64, slice, opts) {
      const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || "image/png");
      const systemPrompt = buildSystemPrompt(slice);
      const userPrompt = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText);
      return runOpenAiChat(
        visionModel,
        [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              { type: "text", text: userPrompt },
              { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } }
            ]
          }
        ],
        slice,
        { signal: opts?.signal }
      );
    }
  };
}
function createHttpIntentAdapter(options) {
  const endpoint = options.endpoint;
  const imageEndpoint = options.imageEndpoint || endpoint;
  const fetchImpl = options.fetchImpl;
  return {
    name: `http:${endpoint}`,
    async extract(text, slice, opts) {
      const started = Date.now();
      const res = await getGlobalFetch(fetchImpl)(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, slice }),
        signal: opts?.signal
      });
      if (!res.ok) {
        throw new Error(`\u667A\u586B\u4EE3\u7406\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${res.status}\uFF09`);
      }
      const data = await res.json();
      return {
        patch: data?.patch || {},
        mentions: data?.mentions || {},
        rawText: data?.rawText,
        model: data?.model,
        elapsedMs: typeof data?.elapsedMs === "number" ? data.elapsedMs : Date.now() - started,
        omittedEmptyFields: Array.isArray(data?.omittedEmptyFields) ? data.omittedEmptyFields : []
      };
    },
    async extractFromImage(imageBase64, slice, opts) {
      const started = Date.now();
      const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || "image/png");
      const res = await getGlobalFetch(fetchImpl)(imageEndpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType, hintText: opts?.hintText, slice }),
        signal: opts?.signal
      });
      if (!res.ok) {
        throw new Error(`\u56FE\u7247\u8BC6\u522B\u4EE3\u7406\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${res.status}\uFF09`);
      }
      const data = await res.json();
      return {
        patch: data?.patch || {},
        mentions: data?.mentions || {},
        rawText: data?.rawText,
        model: data?.model,
        elapsedMs: typeof data?.elapsedMs === "number" ? data.elapsedMs : Date.now() - started,
        omittedEmptyFields: Array.isArray(data?.omittedEmptyFields) ? data.omittedEmptyFields : []
      };
    }
  };
}
function createOnDeviceBridgeAdapter(options) {
  const engineName = options.engineName || "on-device-slm";
  const modelName = options.modelName || engineName;
  const maxTokens = options.maxTokens ?? 256;
  const temperature = options.temperature ?? 0;
  return {
    name: `${engineName}:${modelName}`,
    async health() {
      try {
        const ready = options.isReady ? await options.isReady() : true;
        return {
          ready: Boolean(ready),
          model: modelName,
          message: ready ? `On-device SLM ready (${modelName})` : `On-device SLM not loaded (${modelName})`
        };
      } catch (err) {
        return { ready: false, model: modelName, message: err?.message || "On-device SLM unavailable" };
      }
    },
    async extract(text, slice, opts) {
      const started = Date.now();
      const systemPrompt = compileIntentPrompt(slice);
      const jsonSchema = buildSliceJsonSchema(slice);
      const out = await options.invoke({
        systemPrompt,
        userText: text,
        jsonSchema,
        maxTokens,
        temperature,
        signal: opts?.signal
      });
      const rawText = typeof out === "string" ? out : JSON.stringify(out);
      const rawObj = typeof out === "string" ? parseJsonFromModelText(out) : out;
      const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
      return {
        patch,
        mentions,
        rawText,
        model: modelName,
        elapsedMs: Date.now() - started,
        omittedEmptyFields
      };
    },
    ...options.invokeVision ? {
      async extractFromImage(imageBase64, slice, opts) {
        const started = Date.now();
        const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || "image/png");
        const systemPrompt = compileIntentPrompt(slice);
        const jsonSchema = buildSliceJsonSchema(slice);
        const userText = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText);
        const out = await options.invokeVision({
          systemPrompt,
          userText,
          imageBase64: base64,
          mimeType,
          jsonSchema,
          maxTokens,
          temperature,
          signal: opts?.signal
        });
        const rawText = typeof out === "string" ? out : JSON.stringify(out);
        const rawObj = typeof out === "string" ? parseJsonFromModelText(out) : out;
        const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
        return {
          patch,
          mentions,
          rawText,
          model: modelName,
          elapsedMs: Date.now() - started,
          omittedEmptyFields
        };
      }
    } : {}
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/planner.ts
function maskSensitiveValue(item, display) {
  const key = item.key || "";
  const raw = String(display || "");
  if (item.type === "phone" || /(phone|mobile|tel)/i.test(key)) {
    const digits = raw.replace(/\s+/g, "");
    const masked = digits.length >= 7 ? `${digits.slice(0, 3)}****${digits.slice(-4)}` : raw.replace(/.(?=.{2})/g, "*");
    return { isPii: true, masked };
  }
  if (/(id_?card|identity|bank_?card|account_?no)/i.test(key)) {
    const masked = raw.length >= 8 ? `${raw.slice(0, 4)}********${raw.slice(-4)}` : "****";
    return { isPii: true, masked };
  }
  if (/email/i.test(key) && raw.includes("@")) {
    const [u, domain] = raw.split("@");
    const masked = `${u.slice(0, Math.min(2, u.length))}***@${domain}`;
    return { isPii: true, masked };
  }
  return { isPii: false, masked: raw };
}
function formatItemDisplay(item, value, locale) {
  if (isEmptyFieldValue(value)) return locale === "en-US" ? "Empty" : "\u672A\u586B\u5199";
  if (item.type === "agreement") {
    const yes = value === true || value === 1 || value === "1";
    return yes ? locale === "en-US" ? "Agreed \u2713" : "\u5DF2\u52FE\u9009\u540C\u610F \u2713" : locale === "en-US" ? "Not agreed" : "\u672A\u540C\u610F";
  }
  if (item.type === "signature") {
    return value ? locale === "en-US" ? "Signed \u2713" : "\u5DF2\u672C\u4EBA\u7B7E\u540D \u2713" : locale === "en-US" ? "Unsigned" : "\u5F85\u7B7E\u540D";
  }
  if (typeof value === "boolean") {
    return value ? locale === "en-US" ? "Yes" : "\u662F" : locale === "en-US" ? "No" : "\u5426";
  }
  const opts = extractStaticOptions(item);
  if (opts) {
    if (Array.isArray(value)) {
      return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
    }
    const hit = opts.find((o) => o.code === String(value));
    if (hit) return hit.name;
  }
  const suffix = item.props?.suffix ? ` ${String(item.props.suffix)}` : "";
  return `${Array.isArray(value) ? value.join(", ") : String(value)}${suffix}`.trim();
}
function isItemFilled(item, value) {
  if (item.type === "agreement") return value === true || value === 1 || value === "1";
  return !isEmptyFieldValue(value);
}
function buildQuickChipsForItems(items, runtimeFields, locale) {
  const isEn = locale === "en-US";
  const groups = [];
  for (const item of items) {
    const f = runtimeFields[item.key];
    const curVal = f !== void 0 ? f.value : item.defaultValue;
    const opts = extractStaticOptions(item);
    if ((item.type === "radioGroup" || item.type === "select") && opts && opts.length > 0 && opts.length <= 6) {
      groups.push({
        key: item.key,
        label: item.label || item.key,
        type: item.type,
        required: Boolean(f?.required ?? item.required),
        options: opts.map((o) => ({
          value: o.code,
          label: o.name,
          selected: String(curVal ?? "") === o.code
        }))
      });
      continue;
    }
    if (item.type === "switch") {
      groups.push({
        key: item.key,
        label: item.label || item.key,
        type: "switch",
        required: Boolean(f?.required ?? item.required),
        options: [
          { value: true, label: isEn ? "Yes" : "\u9700\u8981 / \u662F", selected: curVal === true },
          { value: false, label: isEn ? "No" : "\u4E0D\u9700\u8981 / \u5426", selected: curVal === false }
        ]
      });
      continue;
    }
    if (item.type === "stepper") {
      const min = typeof item.props?.min === "number" ? item.props.min : 1;
      const max = typeof item.props?.max === "number" ? item.props.max : min + 4;
      const suffix = String(item.props?.suffix || "");
      if (max >= min && max - min <= 5) {
        const nums = [];
        for (let n = min; n <= max; n++) {
          nums.push({
            value: n,
            label: suffix ? `${n}${suffix}` : String(n),
            selected: Number(curVal) === n
          });
        }
        groups.push({
          key: item.key,
          label: item.label || item.key,
          type: "stepper",
          required: Boolean(f?.required ?? item.required),
          options: nums
        });
      }
    }
  }
  return groups;
}
function synthesizeSpokenExample(items, locale) {
  const isEn = locale === "en-US";
  const fragments = [];
  for (const item of items.slice(0, 4)) {
    const label = item.label || item.key;
    const opts = extractStaticOptions(item);
    if (opts && opts.length > 0) {
      const pick = opts.length > 1 ? opts[opts.length - 1] : opts[0];
      fragments.push(isEn ? `${label} is ${pick.name}` : `${label}\u9009${pick.name}`);
      continue;
    }
    if (item.type === "phone" || /(phone|mobile)/i.test(item.key)) {
      fragments.push(isEn ? "phone 13800138000" : "\u624B\u673A13800138000");
      continue;
    }
    if (/email/i.test(item.key)) {
      fragments.push(isEn ? "email demo@example.com" : "\u90AE\u7BB1demo@example.test");
      continue;
    }
    if (item.type === "switch") {
      fragments.push(isEn ? `${label}: yes` : `\u9700\u8981${label.replace(/^是否(需要)?/, "")}`);
      continue;
    }
    if (item.type === "stepper" || item.type === "number") {
      const min = typeof item.props?.min === "number" ? item.props.min : 2;
      const val = Math.max(min, 3);
      const suffix = String(item.props?.suffix || "");
      fragments.push(isEn ? `${label} ${val}` : `${label}${val}${suffix}`);
      continue;
    }
    if (/name/i.test(item.key) && !/company/i.test(item.key)) {
      fragments.push(isEn ? "my name is Alex Lin" : "\u6211\u53EB\u6797\u5C0F\u79BE");
      continue;
    }
    if (/(company|org|invoice_title)/i.test(item.key)) {
      fragments.push(isEn ? `${label} Acme Cloud Tech` : `${label}\u9752\u79BE\u79D1\u6280\u6709\u9650\u516C\u53F8`);
      continue;
    }
    fragments.push(isEn ? `${label}: ...` : `${label}\u793A\u4F8B\u5185\u5BB9`);
  }
  return fragments.join(isEn ? ", " : "\uFF0C");
}
function buildBeatGuidance(beatTitle, kind, missingItems, pendingForBeat, locale) {
  const isEn = locale === "en-US";
  if (kind === "signoff") {
    if (missingItems.length > 0) {
      const names = missingItems.map((i) => i.label || i.key).join(isEn ? ", " : "\u3001");
      return isEn ? `Almost done! Review your summary below and complete: ${names}.` : `\u4FE1\u606F\u5DF2\u5168\u90E8\u91C7\u96C6\u5B8C\u6210\uFF01\u8BF7\u6838\u5BF9\u4E0B\u65B9\u786E\u8BA4\u5355\uFF0C\u5E76\u7531\u672C\u4EBA\u5B8C\u6210\uFF1A${names}\u3002`;
    }
    return isEn ? "Everything looks great! Review your summary and submit." : "\u6240\u6709\u4FE1\u606F\u5DF2\u6838\u5BF9\u5C31\u7EEA\uFF0C\u786E\u8BA4\u65E0\u8BEF\u5373\u53EF\u4E00\u952E\u63D0\u4EA4\u3002";
  }
  if (pendingForBeat.length > 0 && missingItems.length === 0) {
    const names = pendingForBeat.map((p) => p.label).join(isEn ? ", " : "\u3001");
    return isEn ? `Please confirm ${names} below to continue.` : `\u8BF7\u5148\u8F7B\u70B9\u786E\u8BA4\u4E0B\u65B9\u7684\u300C${names}\u300D\uFF0C\u786E\u8BA4\u540E\u81EA\u52A8\u8FDB\u5165\u4E0B\u4E00\u6B65\u3002`;
  }
  const focus = missingItems.slice(0, 3);
  if (focus.length === 0) {
    return isEn ? `${beatTitle} is complete.` : `\u300C${beatTitle}\u300D\u5DF2\u5B8C\u6210\u3002`;
  }
  const listStr = focus.map((i) => i.label || i.key).join(isEn ? ", " : "\u3001");
  const tail = missingItems.length > 3 ? isEn ? ", etc." : "\u7B49" : "";
  return isEn ? `Tell me your ${listStr}${tail} in one sentence, or tap a quick chip below.` : `\u544A\u8BC9\u6211\u60A8\u7684${listStr}${tail}\u2014\u2014\u53EF\u4EE5\u76F4\u63A5\u8BF4\u4E00\u53E5\u8BDD\uFF0C\u6216\u8F7B\u70B9\u4E0B\u65B9\u5FEB\u6377\u9009\u9879\u3002`;
}
function buildFillPlan(schema, runtimeFields, options = {}) {
  const locale = options.locale === "en-US" ? "en-US" : "zh-CN";
  const isEn = locale === "en-US";
  const dictSet = new Set(options.dictionaryFields || []);
  const critSet = new Set(options.criticalFields || []);
  const pendingList = options.pendingProposals || [];
  const pendingKeySet = new Set(pendingList.map((p) => p.key));
  const touched = options.touchedKeys || /* @__PURE__ */ new Set();
  const recent = options.recentlyUpdatedKeys || /* @__PURE__ */ new Set();
  const allItems = collectSchemaItems(schema);
  const triggerTargets = /* @__PURE__ */ new Map();
  const triggeredBy = /* @__PURE__ */ new Map();
  for (const item of allItems) {
    for (const rel of item.relations || []) {
      if (rel && rel.target && rel.effect === "visible") {
        const tgt = String(rel.target);
        const list = triggerTargets.get(item.key) || [];
        if (!list.includes(tgt)) list.push(tgt);
        triggerTargets.set(item.key, list);
        const rev = triggeredBy.get(tgt) || [];
        if (!rev.includes(item.key)) rev.push(item.key);
        triggeredBy.set(tgt, rev);
      }
    }
  }
  const prunedFieldKeys = [];
  for (const [tgtKey] of triggeredBy.entries()) {
    const f = runtimeFields[tgtKey];
    const visible = typeof f?.visible === "boolean" ? f.visible : false;
    if (!visible) prunedFieldKeys.push(tgtKey);
  }
  const beats = [];
  const signoffItems = [];
  let totalVisibleExtractable = 0;
  for (let gi = 0; gi < (schema.groups || []).length; gi++) {
    const grp = schema.groups[gi];
    const visibleCollectable = [];
    for (const item of grp.items || []) {
      const f = runtimeFields[item.key];
      const visible = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
      const disabled = Boolean(f?.disabled ?? item.disabled);
      if (!visible || disabled) continue;
      const policy = classifyFieldPolicy(item, dictSet);
      if (policy === "forbidden") {
        signoffItems.push(item);
      } else {
        visibleCollectable.push(item);
        totalVisibleExtractable++;
      }
    }
    if (visibleCollectable.length === 0) continue;
    const ordered = [...visibleCollectable].sort((a, b) => {
      const aGate = triggerTargets.has(a.key) ? 0 : 1;
      const bGate = triggerTargets.has(b.key) ? 0 : 1;
      const aChild = triggeredBy.has(a.key) ? 1 : 0;
      const bChild = triggeredBy.has(b.key) ? 1 : 0;
      return aChild - bChild || aGate - bGate;
    });
    const chunkSize = ordered.length <= 5 ? ordered.length : 4;
    for (let offset = 0; offset < ordered.length; offset += chunkSize) {
      const chunk = ordered.slice(offset, offset + chunkSize);
      const chunkIdx = Math.floor(offset / chunkSize);
      const baseTitle = grp.title || (isEn ? `Step ${gi + 1}` : `\u7B2C ${gi + 1} \u90E8\u5206`);
      const isBranchOnly = chunk.every((i) => triggeredBy.has(i.key));
      const title = isBranchOnly && chunk.length <= 2 ? chunk.map((i) => i.label || i.key).join(" / ") : chunkIdx === 0 ? baseTitle : `${baseTitle} (${chunkIdx + 1})`;
      const missingItems = chunk.filter((item) => {
        const f = runtimeFields[item.key];
        const req = Boolean(f?.required ?? item.required);
        const val = f?.value;
        const isUntouchedDefault = !touched.has(item.key) && (triggerTargets.has(item.key) || triggeredBy.has(item.key)) && item.defaultValue !== void 0 && JSON.stringify(val) === JSON.stringify(item.defaultValue);
        if (isUntouchedDefault) return true;
        return req && !isItemFilled(item, val) || Boolean(f?.errMsg);
      });
      const pendingForBeat = pendingList.filter((p) => chunk.some((i) => i.key === p.key));
      const beatDone = missingItems.length === 0 && pendingForBeat.length === 0;
      const chipCandidates = chunk.filter((item) => missingItems.some((m) => m.key === item.key));
      beats.push({
        id: `beat_${grp.key || gi}_${chunkIdx}`,
        title,
        kind: isBranchOnly ? "branch" : "collect",
        status: beatDone ? "done" : "upcoming",
        fieldKeys: chunk.map((i) => i.key),
        missingKeys: missingItems.map((i) => i.key),
        guidance: buildBeatGuidance(title, isBranchOnly ? "branch" : "collect", missingItems, pendingForBeat, locale),
        spokenExample: synthesizeSpokenExample(missingItems.length ? missingItems : chunk, locale),
        quickChips: buildQuickChipsForItems(chipCandidates, runtimeFields, locale),
        isBranchGate: chunk.some((i) => triggerTargets.has(i.key))
      });
    }
  }
  const signoffMissing = signoffItems.filter((item) => {
    const f = runtimeFields[item.key];
    return Boolean(f?.required ?? item.required) && !isItemFilled(item, f?.value);
  });
  const signoffTitle = isEn ? "Review & Sign-Off" : "\u6838\u5BF9\u4E0E\u672C\u4EBA\u786E\u8BA4";
  beats.push({
    id: "beat_signoff",
    title: signoffTitle,
    kind: "signoff",
    status: signoffMissing.length === 0 && beats.every((b) => b.status === "done") ? "active" : "upcoming",
    fieldKeys: signoffItems.map((i) => i.key),
    missingKeys: signoffMissing.map((i) => i.key),
    guidance: buildBeatGuidance(signoffTitle, "signoff", signoffMissing, [], locale),
    spokenExample: "",
    quickChips: []
  });
  let activeIndex = beats.findIndex((b) => b.kind !== "signoff" && b.status !== "done");
  if (activeIndex < 0) activeIndex = beats.length - 1;
  for (let i = 0; i < beats.length; i++) {
    if (i === activeIndex) {
      beats[i].status = "active";
    } else if (beats[i].status !== "done") {
      beats[i].status = "upcoming";
    }
  }
  const crystallizedFields = [];
  for (const item of allItems) {
    const f = runtimeFields[item.key];
    const visible = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
    if (!visible) continue;
    const val = f?.value;
    if (!isItemFilled(item, val)) continue;
    const policy = classifyFieldPolicy(item, dictSet);
    const rawDisplay = formatItemDisplay(item, val, locale);
    const dictLabel = options.dictionaryLabelMap?.get(item.key);
    const displayValue = dictLabel || rawDisplay;
    const { isPii, masked } = maskSensitiveValue(item, displayValue);
    crystallizedFields.push({
      key: item.key,
      label: item.label || item.key,
      type: item.type,
      value: val,
      displayValue,
      maskedDisplayValue: masked,
      isPii,
      risk: classifyFieldRisk(item, critSet),
      required: Boolean(f?.required ?? item.required),
      editable: policy !== "forbidden" && !f?.disabled && !item.readonly,
      justUpdated: recent.has(item.key)
    });
  }
  const archetype = triggerTargets.size > 0 ? "branching" : totalVisibleExtractable <= 4 ? "micro" : "multi-beat";
  const remainingMissingCount = beats.reduce((sum, b) => sum + b.missingKeys.length, 0) + pendingList.length;
  const estimatedSecondsLeft = remainingMissingCount === 0 ? 0 : Math.max(5, remainingMissingCount * 6);
  return {
    archetype,
    beats,
    activeBeatId: beats[activeIndex].id,
    activeBeat: beats[activeIndex],
    activeBeatIndex: activeIndex,
    prunedFieldKeys,
    prunedFieldCount: prunedFieldKeys.length,
    estimatedSecondsLeft,
    crystallizedFields
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/fastPath.ts
var MULTI_CLAUSE_RE = /[，,。；;、\n]|(?:改一下|换成|并且|而且|还有|以及|同时|我叫|我是)/;
var YES_RE = /^(是|是的|对|需要|要|开的|开|开启|打开|有|yes|y|true)$/i;
var NO_RE = /^(否|不是|不需要|不要|不用|不开|关闭|无|没有|no|n|false)$/i;
var MOBILE_RE = /^1[3-9]\d{9}$/;
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var CN_DIGITS = {
  \u96F6: 0,
  "\u3007": 0,
  \u4E00: 1,
  \u4E8C: 2,
  \u4E24: 2,
  \u4FE9: 2,
  \u4E09: 3,
  \u56DB: 4,
  \u4E94: 5,
  \u516D: 6,
  \u4E03: 7,
  \u516B: 8,
  \u4E5D: 9
};
function parseSimpleNumber(raw) {
  const clean = raw.trim().replace(/[人位张份个元块岁年天次]+$/g, "").replace(/^(一共|总共|共|约)/, "").trim();
  if (!clean) return null;
  if (/^\d+(?:\.\d+)?$/.test(clean)) return Number(clean);
  const wanMatch = /^(\d+(?:\.\d+)?)万$/.exec(clean);
  if (wanMatch) return Number(wanMatch[1]) * 1e4;
  const qianMatch = /^(\d+(?:\.\d+)?)千$/.exec(clean);
  if (qianMatch) return Number(qianMatch[1]) * 1e3;
  if (clean.length === 1 && CN_DIGITS[clean] !== void 0) return CN_DIGITS[clean];
  if (/^[零〇一二两俩三四五六七八九十百千万]+$/.test(clean)) {
    let total = 0;
    let section = 0;
    let num = 0;
    for (const ch of clean) {
      if (CN_DIGITS[ch] !== void 0) {
        num = CN_DIGITS[ch];
      } else if (ch === "\u5341") {
        section += (num || 1) * 10;
        num = 0;
      } else if (ch === "\u767E") {
        section += (num || 1) * 100;
        num = 0;
      } else if (ch === "\u5343") {
        section += (num || 1) * 1e3;
        num = 0;
      } else if (ch === "\u4E07") {
        section = (section + num) * 1e4;
        total += section;
        section = 0;
        num = 0;
      }
    }
    return total + section + num;
  }
  return null;
}
function tryFastPathExtract(text, activeBeat, slice) {
  const clean = String(text || "").trim().replace(/[。！!？?]+$/, "").trim();
  if (!clean || clean.length > 24 || MULTI_CLAUSE_RE.test(clean)) {
    return { matched: false, patch: {}, mentions: {} };
  }
  const allExtractable = slice.extractableFields;
  const beatKeys = new Set(activeBeat?.fieldKeys || []);
  const beatFields = beatKeys.size ? allExtractable.filter((f) => beatKeys.has(f.key)) : allExtractable;
  const missingInBeat = beatFields.filter((f) => !f.hasValue || activeBeat?.missingKeys.includes(f.key));
  if (MOBILE_RE.test(clean)) {
    const phoneFields = allExtractable.filter((f) => f.type === "phone" || /(phone|mobile)/i.test(f.key));
    if (phoneFields.length === 1) {
      return { matched: true, patch: { [phoneFields[0].key]: clean }, mentions: {}, matchedRule: "exact_mobile" };
    }
  }
  if (EMAIL_RE.test(clean)) {
    const emailFields = allExtractable.filter((f) => /email/i.test(f.key));
    if (emailFields.length === 1) {
      return { matched: true, patch: { [emailFields[0].key]: clean }, mentions: {}, matchedRule: "exact_email" };
    }
  }
  const norm = clean.toLowerCase();
  const matchOptionsIn = (fields) => {
    const cands = [];
    for (const field of fields) {
      if (!field.options || !field.options.length) continue;
      for (const opt of field.options) {
        const codeL = opt.code.toLowerCase();
        const nameL = opt.name.toLowerCase();
        if (norm === codeL || norm === nameL) {
          cands.push({ key: field.key, code: opt.code, score: 2 });
        } else if (norm.length >= 2 && (nameL.includes(norm) || norm.length <= 6 && norm.includes(nameL))) {
          cands.push({ key: field.key, code: opt.code, score: 1 });
        }
      }
    }
    const best = cands.reduce((m, c) => Math.max(m, c.score), 0);
    const tops = cands.filter((c) => c.score === best);
    return tops.length === 1 ? { hit: tops[0], score: best } : null;
  };
  const optMatch = matchOptionsIn(beatFields) || matchOptionsIn(allExtractable);
  if (optMatch) {
    return {
      matched: true,
      patch: { [optMatch.hit.key]: optMatch.hit.code },
      mentions: {},
      matchedRule: optMatch.score === 2 ? "exact_option" : "unique_option_alias"
    };
  }
  const beatSwitches = beatFields.filter((f) => f.type === "switch");
  const switchFields = beatSwitches.length ? beatSwitches : allExtractable.filter((f) => f.type === "switch");
  if (switchFields.length === 1) {
    if (YES_RE.test(clean)) {
      return { matched: true, patch: { [switchFields[0].key]: true }, mentions: {}, matchedRule: "switch_yes" };
    }
    if (NO_RE.test(clean)) {
      return { matched: true, patch: { [switchFields[0].key]: false }, mentions: {}, matchedRule: "switch_no" };
    }
  }
  const isNumField = (f) => f.type === "number" || f.type === "stepper" || f.type === "slider";
  const beatNums = (missingInBeat.length ? missingInBeat : beatFields).filter(isNumField);
  const numCandidates = beatNums.length ? beatNums : allExtractable.filter(isNumField);
  if (numCandidates.length === 1) {
    const parsed = parseSimpleNumber(clean);
    if (parsed !== null) {
      const target = numCandidates[0];
      const min = target.min ?? -Infinity;
      const max = target.max ?? Infinity;
      if (parsed >= min && parsed <= max) {
        return {
          matched: true,
          patch: { [target.key]: parsed },
          mentions: {},
          matchedRule: "single_numeric"
        };
      }
    }
  }
  return { matched: false, patch: {}, mentions: {} };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/session.ts
function formatDisplayValue(item, value, locale) {
  if (isEmptyFieldValue(value)) return locale === "en-US" ? "Empty" : "\u672A\u586B\u5199";
  if (typeof value === "boolean") {
    return value ? locale === "en-US" ? "Yes" : "\u662F" : locale === "en-US" ? "No" : "\u5426";
  }
  const opts = extractStaticOptions(item);
  if (opts) {
    if (Array.isArray(value)) {
      return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
    }
    const hit = opts.find((o) => o.code === String(value));
    if (hit) return hit.name;
  }
  return Array.isArray(value) ? value.join(", ") : String(value);
}
function coerceAndValidateValue(item, rawValue) {
  const opts = extractStaticOptions(item);
  if (item.type === "number" || item.type === "stepper" || item.type === "slider") {
    const num = typeof rawValue === "number" ? rawValue : typeof rawValue === "string" ? Number(rawValue.trim()) : NaN;
    if (!Number.isFinite(num)) {
      return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u6709\u6548\u6570\u5B57\u3002` };
    }
    const min = typeof item.props?.min === "number" ? item.props.min : -Infinity;
    const max = typeof item.props?.max === "number" ? item.props.max : Infinity;
    if (num < min || num > max) {
      return {
        ok: false,
        code: "VALIDATION_FAILED",
        message: `${item.label || item.key} \u9700\u5728 [${min}, ${max}] \u8303\u56F4\u5185\u3002`
      };
    }
    return { ok: true, value: num };
  }
  if (item.type === "switch") {
    if (typeof rawValue === "boolean") return { ok: true, value: rawValue };
    if (rawValue === "true" || rawValue === "Y" || rawValue === 1) return { ok: true, value: true };
    if (rawValue === "false" || rawValue === "N" || rawValue === 0) return { ok: true, value: false };
    return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u5E03\u5C14\u503C\u3002` };
  }
  if (item.type === "checkboxGroup") {
    const arr = Array.isArray(rawValue) ? rawValue.map(String) : typeof rawValue === "string" ? [rawValue] : null;
    if (!arr || arr.length === 0) {
      return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u9009\u9879\u6570\u7EC4\u3002` };
    }
    if (opts) {
      const mapped = arr.map((v) => opts.find((o) => o.code === v || o.name === v)?.code || "");
      if (mapped.some((m) => !m)) {
        return { ok: false, code: "INVALID_OPTION", message: `${item.label || item.key} \u5305\u542B\u65E0\u6548\u9009\u9879\u4EE3\u7801\u3002` };
      }
      return { ok: true, value: [...new Set(mapped)] };
    }
    return { ok: true, value: arr };
  }
  if (item.type === "select" || item.type === "radioGroup") {
    const str2 = String(rawValue ?? "").trim();
    if (!str2) return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u4E0D\u80FD\u4E3A\u7A7A\u3002` };
    if (opts) {
      const hit = opts.find((o) => o.code === str2) || opts.find((o) => o.name === str2);
      if (!hit) {
        return { ok: false, code: "INVALID_OPTION", message: `${item.label || item.key} \u9009\u9879\u300C${str2}\u300D\u4E0D\u5728\u5408\u6CD5\u679A\u4E3E\u5185\u3002` };
      }
      return { ok: true, value: hit.code };
    }
    return { ok: true, value: str2 };
  }
  const str = typeof rawValue === "string" ? rawValue.trim() : typeof rawValue === "number" ? String(rawValue) : "";
  if (!str) {
    return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u6709\u6548\u6587\u672C\u3002` };
  }
  const maxLen = typeof item.props?.maxlength === "number" ? item.props.maxlength : 500;
  if (str.length > maxLen) {
    return { ok: false, code: "VALIDATION_FAILED", message: `${item.label || item.key} \u8D85\u51FA\u6700\u5927\u957F\u5EA6 ${maxLen}\u3002` };
  }
  for (const rule of item.rules || []) {
    if (rule && rule.type === "regex" && rule.regex) {
      try {
        if (!new RegExp(rule.regex).test(str)) {
          return { ok: false, code: "VALIDATION_FAILED", message: rule.message || `${item.label || item.key} \u683C\u5F0F\u4E0D\u7B26\u5408\u8981\u6C42\u3002` };
        }
      } catch {
      }
    }
  }
  return { ok: true, value: str };
}
var IntentFillSession = class {
  constructor(options) {
    this.itemsByKey = /* @__PURE__ */ new Map();
    this.revision = 0;
    this.sequence = 0;
    this.activeTicket = null;
    this.pendingMap = /* @__PURE__ */ new Map();
    this.touchedKeys = /* @__PURE__ */ new Set();
    this.recentlyUpdatedKeys = /* @__PURE__ */ new Set();
    this.schema = options.schema;
    this.core = options.core;
    this.adapter = options.adapter;
    this.mode = options.mode || "smart";
    this.locale = options.locale === "en-US" ? "en-US" : "zh-CN";
    this.dictionaryFieldSet = new Set(options.dictionaryFields || []);
    this.criticalFieldSet = new Set(options.criticalFields || []);
    this.reviewCritical = options.reviewCritical !== false;
    this.protectOverwrite = options.protectOverwrite !== false;
    this.enableFastPath = options.enableFastPath !== false;
    this.policyResolver = options.policyResolver;
    this.riskResolver = options.riskResolver;
    const items = collectSchemaItems(this.schema);
    const mentionKeys = [...this.dictionaryFieldSet];
    for (const item of items) {
      this.itemsByKey.set(item.key, item);
      if (this.classifyItemPolicy(item) === "mention_only") {
        mentionKeys.push(item.key);
      }
    }
    this.dictionaries = new DictionaryMatcher(mentionKeys);
  }
  classifyItemPolicy(item) {
    return classifyFieldPolicy(item, this.dictionaryFieldSet, null, {
      runtimeField: this.core.fields[item.key],
      policyResolver: this.policyResolver,
      schema: this.schema
    });
  }
  setMode(mode) {
    if (this.mode !== mode) {
      this.invalidate();
      this.mode = mode;
    }
  }
  setLocale(locale) {
    this.locale = locale === "en-US" ? "en-US" : "zh-CN";
  }
  invalidate() {
    this.sequence++;
    this.activeTicket = null;
  }
  /**
   * 用户手动编辑某字段时调用：递增版本号，立刻作废所有在途的异步模型抽取结果。
   */
  manualEdit(key, value) {
    this.invalidate();
    this.pendingMap.delete(key);
    this.touchedKeys.add(key);
    this.recentlyUpdatedKeys = /* @__PURE__ */ new Set([key]);
    this.revision++;
    this.core.setControlData(key, value);
  }
  /**
   * 焦点卡快捷芯片直达（1ms）：视为用户主动点选，直接写入 FormCore 并刷新 BFS 联动与 FillPlan。
   */
  applyQuickChip(key, value) {
    const started = Date.now();
    const item = this.itemsByKey.get(key);
    if (!item) {
      throw new Error(`\u672A\u77E5\u5B57\u6BB5\uFF1A${key}`);
    }
    this.invalidate();
    const ticket = Object.freeze({
      id: this.sequence,
      revision: this.revision,
      text: `[chip:${key}=${String(value)}]`
    });
    const f = this.core.fields[key];
    const prev = f?.value;
    const visibleBefore = this.snapshotVisibleKeys();
    this.pendingMap.delete(key);
    this.core.setControlData(key, value);
    this.touchedKeys.add(key);
    this.recentlyUpdatedKeys = /* @__PURE__ */ new Set([key]);
    this.revision++;
    const visibleAfter = this.snapshotVisibleKeys();
    const revealed = [...visibleAfter].filter((k) => !visibleBefore.has(k));
    const applied = [
      {
        key,
        label: item.label || key,
        value,
        displayValue: formatDisplayValue(item, value, this.locale),
        previousValue: prev,
        ...revealed.length ? { triggeredReveal: revealed } : {}
      }
    ];
    return {
      status: "applied",
      route: "quick-chip",
      ticket,
      mode: this.mode,
      applied,
      pendingConfirm: this.getPendingProposals(),
      mentions: [],
      rejected: [],
      readiness: this.inspectReadiness(),
      plan: this.getFillPlan(),
      metadata: {
        model: "deterministic-chip",
        elapsedMs: Date.now() - started,
        omittedEmptyFields: [],
        matchedRule: "quick_chip"
      }
    };
  }
  getFillPlan() {
    const dictionaryLabelMap = /* @__PURE__ */ new Map();
    for (const st of this.dictionaries.allStates()) {
      if (st.status === "resolved" && st.label) dictionaryLabelMap.set(st.key, st.label);
    }
    return buildFillPlan(this.schema, this.core.fields, {
      locale: this.locale,
      dictionaryFields: [...this.dictionaryFieldSet],
      criticalFields: [...this.criticalFieldSet],
      pendingProposals: this.getPendingProposals(),
      touchedKeys: this.touchedKeys,
      recentlyUpdatedKeys: this.recentlyUpdatedKeys,
      dictionaryLabelMap
    });
  }
  loadDictionaries(bundle) {
    this.invalidate();
    this.dictionaries.load(bundle);
    this.revision++;
    const resolved = [];
    for (const st of this.dictionaries.allStates()) {
      if (st.status === "resolved" && st.code) {
        const f = this.core.fields[st.key];
        if (f && f.visible !== false && !f.disabled) {
          this.core.setControlData(st.key, st.value ?? st.code);
        }
        resolved.push(st);
      }
    }
    return resolved;
  }
  chooseDictionaryCandidate(key, candidateId, token) {
    this.invalidate();
    const st = this.dictionaries.choose(key, candidateId, token);
    this.revision++;
    if (st.status === "resolved" && st.code) {
      const f = this.core.fields[key];
      if (f && f.visible !== false && !f.disabled) {
        this.core.setControlData(key, st.value ?? st.code);
      }
    }
    return st;
  }
  getActiveSlice() {
    return buildActiveContextSlice(this.schema, this.core.fields, {
      locale: this.locale,
      dictionaryFields: [...this.dictionaryFieldSet],
      criticalFields: [...this.criticalFieldSet],
      policyResolver: this.policyResolver,
      riskResolver: this.riskResolver
    });
  }
  getPendingProposals() {
    return [...this.pendingMap.values()];
  }
  confirmPending(keys) {
    const targetKeys = keys && keys.length ? keys : [...this.pendingMap.keys()];
    const applied = [];
    this.invalidate();
    const remaining = new Set(targetKeys.filter((k) => this.pendingMap.has(k)));
    for (let pass = 0; pass < 2 && remaining.size > 0; pass++) {
      let progressed = false;
      for (const key of [...remaining]) {
        const prop = this.pendingMap.get(key);
        const item = this.itemsByKey.get(key);
        const f = this.core.fields[key];
        if (!prop || !item || !f) {
          remaining.delete(key);
          this.pendingMap.delete(key);
          continue;
        }
        const isWritable = f.visible !== false && !f.disabled && !item.readonly;
        if (!isWritable) continue;
        const visibleBefore = this.snapshotVisibleKeys();
        const prev = f.value;
        this.core.setControlData(key, prop.value);
        this.touchedKeys.add(key);
        const visibleAfter = this.snapshotVisibleKeys();
        const revealed = [...visibleAfter].filter((k) => !visibleBefore.has(k));
        applied.push({
          key,
          label: prop.label,
          value: prop.value,
          displayValue: prop.displayValue,
          previousValue: prev,
          ...revealed.length ? { triggeredReveal: revealed } : {}
        });
        this.pendingMap.delete(key);
        remaining.delete(key);
        progressed = true;
      }
      if (!progressed) break;
    }
    if (applied.length > 0) {
      this.recentlyUpdatedKeys = new Set(applied.map((a) => a.key));
      this.revision++;
    }
    return applied;
  }
  rejectPending(keys) {
    const targetKeys = keys && keys.length ? keys : [...this.pendingMap.keys()];
    for (const k of targetKeys) this.pendingMap.delete(k);
  }
  async extractFromText(text, options) {
    const clean = String(text || "").trim();
    if (!clean || clean.length > 2e3) {
      throw new Error(this.locale === "en-US" ? "Please enter 1\u20132000 characters." : "\u8BF7\u8F93\u5165 1\u20132000 \u5B57\u7684\u586B\u5199\u5185\u5BB9\u3002");
    }
    this.invalidate();
    const ticket = Object.freeze({
      id: this.sequence,
      revision: this.revision,
      text: clean
    });
    this.activeTicket = ticket;
    const slice = this.getActiveSlice();
    const planBefore = this.getFillPlan();
    let route = "slm";
    let matchedRule;
    let rawResult;
    const fastStarted = Date.now();
    const fast = this.enableFastPath ? tryFastPathExtract(clean, planBefore.activeBeat, slice) : { matched: false, patch: {}, mentions: {} };
    if (fast.matched) {
      route = "fast-path";
      matchedRule = fast.matchedRule;
      rawResult = {
        patch: fast.patch,
        mentions: fast.mentions,
        model: "deterministic-fast-path",
        elapsedMs: Date.now() - fastStarted,
        omittedEmptyFields: []
      };
    } else {
      rawResult = await this.adapter.extract(clean, slice, {
        signal: options?.signal,
        locale: this.locale
      });
    }
    return this.applyRawExtractionResult(rawResult, ticket, route, matchedRule);
  }
  /**
   * 多模态图片直出成卡：支持拍名片、聊天截图、证件/工牌照片直接走本地视觉模型抽槽，
   * 复用完全相同的 Revision-Ticket、两趟 BFS 联动、主权红线拦截与风险确认矩阵。
   */
  async extractFromImage(imageBase64, options) {
    if (typeof this.adapter.extractFromImage !== "function") {
      throw new Error(
        this.locale === "en-US" ? `Current model adapter (${this.adapter.name}) does not support image extraction.` : `\u5F53\u524D\u6A21\u578B\u9002\u914D\u5668\uFF08${this.adapter.name}\uFF09\u4E0D\u652F\u6301\u56FE\u7247\u8BC6\u522B\u62BD\u69FD\u3002`
      );
    }
    const cleanImg = String(imageBase64 || "").trim();
    if (!cleanImg) {
      throw new Error(this.locale === "en-US" ? "Image payload is empty." : "\u8BF7\u63D0\u4F9B\u6709\u6548\u7684\u56FE\u7247\u5185\u5BB9\u3002");
    }
    this.invalidate();
    const ticket = Object.freeze({
      id: this.sequence,
      revision: this.revision,
      text: options?.hintText ? `[image:${options.hintText.slice(0, 60)}]` : "[image]"
    });
    this.activeTicket = ticket;
    const slice = this.getActiveSlice();
    const rawResult = await this.adapter.extractFromImage(cleanImg, slice, {
      ...options,
      locale: options?.locale || this.locale
    });
    return this.applyRawExtractionResult(rawResult, ticket, "vision", "multimodal_vision");
  }
  applyRawExtractionResult(rawResult, ticket, route, matchedRule) {
    if (this.activeTicket !== ticket || ticket.revision !== this.revision) {
      return {
        status: "stale",
        route,
        ticket,
        mode: this.mode,
        applied: [],
        pendingConfirm: this.getPendingProposals(),
        mentions: [],
        rejected: [],
        readiness: this.inspectReadiness(),
        plan: this.getFillPlan(),
        metadata: {
          model: rawResult.model,
          elapsedMs: rawResult.elapsedMs,
          omittedEmptyFields: rawResult.omittedEmptyFields || [],
          matchedRule
        }
      };
    }
    const applied = [];
    const newPending = [];
    const rejected = [];
    const capturedMentions = [];
    for (const [mKey, mRaw] of Object.entries(rawResult.mentions || {})) {
      const item = this.itemsByKey.get(mKey);
      if (!item || this.classifyItemPolicy(item) !== "mention_only") {
        rejected.push({
          key: `${mKey}_raw`,
          value: mRaw,
          code: "UNKNOWN_FIELD",
          message: `\u672A\u77E5\u539F\u8BDD\u5B57\u6BB5\uFF1A${mKey}_raw`
        });
        continue;
      }
      const st = this.dictionaries.capture(mKey, mRaw);
      capturedMentions.push(st);
      if (st.status === "resolved" && st.code && this.mode === "smart") {
        const f = this.core.fields[mKey];
        if (f && f.visible !== false && !f.disabled) {
          this.core.setControlData(mKey, st.value ?? st.code);
        }
      }
    }
    const deferred = [];
    const entries = Object.entries(rawResult.patch || {});
    const processEntry = (key, rawVal, allowDefer) => {
      const item = this.itemsByKey.get(key);
      if (!item) {
        rejected.push({
          key,
          value: rawVal,
          code: "UNKNOWN_FIELD",
          message: `\u6A21\u578B\u8FD4\u56DE\u4E86\u672A\u77E5\u5B57\u6BB5\uFF1A${key}`
        });
        return;
      }
      const policy = this.classifyItemPolicy(item);
      if (policy === "forbidden") {
        rejected.push({
          key,
          value: rawVal,
          code: "FORBIDDEN_FIELD",
          message: `${item.label || key} \u5C5E\u4E8E\u9AD8\u5371\u6216\u672C\u4EBA\u64CD\u4F5C\u5B57\u6BB5\uFF0C\u7981\u6B62\u7531\u6A21\u578B\u81EA\u52A8\u586B\u5199\u3002`
        });
        return;
      }
      if (policy === "mention_only") {
        const st = this.dictionaries.capture(key, String(rawVal));
        capturedMentions.push(st);
        if (st.status === "resolved" && st.code && this.mode === "smart") {
          const f2 = this.core.fields[key];
          if (f2 && f2.visible !== false && !f2.disabled) {
            this.core.setControlData(key, st.value ?? st.code);
          }
        }
        return;
      }
      const f = this.core.fields[key];
      const isVisible = f ? f.visible !== false : item.visible !== false;
      const isDisabled = Boolean(f?.disabled ?? item.disabled);
      const isReadonly = Boolean(item.readonly || item.readOnly);
      if (!isVisible) {
        if (allowDefer) {
          deferred.push([key, rawVal]);
        } else {
          rejected.push({
            key,
            value: rawVal,
            code: "FIELD_NOT_WRITABLE",
            message: `${item.label || key} \u5F53\u524D\u5904\u4E8E\u9690\u85CF\u72B6\u6001\uFF0C\u4E0D\u80FD\u7531\u6A21\u578B\u586B\u5199\u3002`
          });
        }
        return;
      }
      if (isDisabled || isReadonly) {
        rejected.push({
          key,
          value: rawVal,
          code: "FIELD_NOT_WRITABLE",
          message: `${item.label || key} \u4E3A\u7981\u7528\u6216\u53EA\u8BFB\u5B57\u6BB5\uFF0C\u4E0D\u80FD\u5199\u5165\u3002`
        });
        return;
      }
      const checked = coerceAndValidateValue(item, rawVal);
      if (!checked.ok) {
        rejected.push({ key, value: rawVal, code: checked.code, message: checked.message });
        return;
      }
      const prevValue = f?.value;
      const sameAsPrev = JSON.stringify(prevValue) === JSON.stringify(checked.value);
      if (sameAsPrev) return;
      const risk = classifyFieldRisk(item, this.criticalFieldSet);
      const isUntouchedDefault = !this.touchedKeys.has(key) && item.defaultValue !== void 0 && JSON.stringify(prevValue) === JSON.stringify(item.defaultValue);
      const isOverwrite = !isEmptyFieldValue(prevValue) && !sameAsPrev && !isUntouchedDefault;
      let confirmReason = null;
      if (this.mode === "preview") confirmReason = "PREVIEW_MODE";
      else if (this.protectOverwrite && isOverwrite) confirmReason = "OVERWRITE_EXISTING";
      else if (this.reviewCritical && risk === "CRITICAL") confirmReason = "CRITICAL_FIELD";
      const displayValue = formatDisplayValue(item, checked.value, this.locale);
      if (confirmReason) {
        const proposal = {
          key,
          label: item.label || key,
          value: checked.value,
          displayValue,
          previousValue: prevValue,
          risk,
          reason: confirmReason
        };
        this.pendingMap.set(key, proposal);
        newPending.push(proposal);
        return;
      }
      const visibleBefore = this.snapshotVisibleKeys();
      this.core.setControlData(key, checked.value);
      this.touchedKeys.add(key);
      const visibleAfter = this.snapshotVisibleKeys();
      const revealed = [...visibleAfter].filter((k) => !visibleBefore.has(k));
      applied.push({
        key,
        label: item.label || key,
        value: checked.value,
        displayValue,
        previousValue: prevValue,
        ...revealed.length ? { triggeredReveal: revealed } : {}
      });
    };
    for (const [k, v] of entries) processEntry(k, v, true);
    for (const [k, v] of deferred) {
      const f = this.core.fields[k];
      if (this.mode === "preview" && f && f.visible === false && newPending.length > 0) {
        const item = this.itemsByKey.get(k);
        if (item) {
          const checked = coerceAndValidateValue(item, v);
          if (checked.ok) {
            const proposal = {
              key: k,
              label: item.label || k,
              value: checked.value,
              displayValue: formatDisplayValue(item, checked.value, this.locale),
              previousValue: f.value,
              risk: classifyFieldRisk(item, this.criticalFieldSet),
              reason: "PREVIEW_MODE"
            };
            this.pendingMap.set(k, proposal);
            newPending.push(proposal);
            continue;
          }
        }
      }
      processEntry(k, v, false);
    }
    if (applied.length > 0 || capturedMentions.length > 0) {
      this.recentlyUpdatedKeys = new Set(applied.map((a) => a.key));
      this.revision++;
    }
    this.activeTicket = null;
    const status = applied.length > 0 ? "applied" : newPending.length > 0 || capturedMentions.length > 0 ? "preview" : "empty";
    return {
      status,
      route,
      ticket,
      mode: this.mode,
      applied,
      pendingConfirm: this.getPendingProposals(),
      mentions: capturedMentions,
      rejected,
      readiness: this.inspectReadiness(),
      plan: this.getFillPlan(),
      metadata: {
        model: rawResult.model,
        elapsedMs: rawResult.elapsedMs,
        omittedEmptyFields: rawResult.omittedEmptyFields || [],
        matchedRule
      }
    };
  }
  inspectReadiness() {
    const missingRequired = [];
    const invalidFields = [];
    const manualOnlyPending = [];
    let totalRequiredCount = 0;
    let filledRequiredCount = 0;
    for (const item of this.itemsByKey.values()) {
      const f = this.core.fields[item.key];
      const visible = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
      if (!visible) continue;
      const required = Boolean(f?.required ?? item.required);
      const value = f?.value;
      const policy = this.classifyItemPolicy(item);
      const isFilled = item.type === "agreement" ? value === true || value === 1 || value === "1" : !isEmptyFieldValue(value);
      if (required) {
        totalRequiredCount++;
        if (isFilled) filledRequiredCount++;
      }
      if (f?.errMsg) {
        invalidFields.push({ key: item.key, label: item.label || item.key, reason: String(f.errMsg) });
      }
      if (required && !isFilled) {
        if (policy === "forbidden") {
          manualOnlyPending.push({ key: item.key, label: item.label || item.key, type: item.type });
        } else {
          missingRequired.push({ key: item.key, label: item.label || item.key, type: item.type });
        }
      }
    }
    const pendingConfirmations = this.getPendingProposals();
    const pendingMentions = this.dictionaries.allStates().filter((s) => s.raw && s.status !== "resolved");
    const progressPercent = totalRequiredCount === 0 ? 100 : Math.round(filledRequiredCount / totalRequiredCount * 100);
    const complete = missingRequired.length === 0 && invalidFields.length === 0 && pendingConfirmations.length === 0 && manualOnlyPending.length === 0;
    const nextPrompt = this.buildNextPrompt({
      missingRequired,
      invalidFields,
      pendingConfirmations,
      pendingMentions,
      manualOnlyPending
    });
    return {
      complete,
      filledRequiredCount,
      totalRequiredCount,
      progressPercent,
      missingRequired,
      invalidFields,
      pendingConfirmations,
      pendingMentions,
      manualOnlyPending,
      nextPrompt
    };
  }
  buildNextPrompt(parts) {
    const isEn = this.locale === "en-US";
    if (parts.pendingConfirmations.length > 0) {
      const names = parts.pendingConfirmations.map((p) => p.label).join(isEn ? ", " : "\u3001");
      return isEn ? `Please review and confirm ${parts.pendingConfirmations.length} extracted field(s): ${names}.` : `\u8BF7\u5148\u6838\u5BF9\u5E76\u786E\u8BA4 ${parts.pendingConfirmations.length} \u9879\u5F85\u786E\u8BA4\u4FE1\u606F\uFF1A${names}\u3002`;
    }
    if (parts.invalidFields.length > 0) {
      const first = parts.invalidFields[0];
      return isEn ? `Please fix "${first.label}": ${first.reason}` : `\u8BF7\u4FEE\u6B63\u300C${first.label}\u300D\uFF1A${first.reason}`;
    }
    if (parts.missingRequired.length > 0) {
      const top = parts.missingRequired.slice(0, 3).map((m) => m.label).join(isEn ? ", " : "\u3001");
      const more = parts.missingRequired.length > 3 ? isEn ? "\u2026" : "\u7B49" : "";
      return isEn ? `Still needed (${parts.missingRequired.length}): ${top}${more}. You can speak or type them in one sentence.` : `\u8FD8\u5DEE ${parts.missingRequired.length} \u9879\u5FC5\u586B\u4FE1\u606F\uFF1A${top}${more}\uFF0C\u53EF\u4EE5\u76F4\u63A5\u7528\u4E00\u53E5\u8BDD\u544A\u8BC9\u6211\u3002`;
    }
    if (parts.manualOnlyPending.length > 0) {
      const names = parts.manualOnlyPending.map((m) => m.label).join(isEn ? ", " : "\u3001");
      return isEn ? `All extractable fields are ready! Please complete manually: ${names}.` : `\u53EF\u81EA\u52A8\u63D0\u53D6\u7684\u4FE1\u606F\u5DF2\u5168\u90E8\u5C31\u7EEA\uFF01\u8BF7\u672C\u4EBA\u624B\u52A8\u5B8C\u6210\uFF1A${names}\u3002`;
    }
    if (parts.pendingMentions.length > 0) {
      const names = parts.pendingMentions.map((m) => `${m.key}(${m.raw})`).join(isEn ? ", " : "\u3001");
      return isEn ? `Verbatim text captured awaiting dictionary match: ${names}.` : `\u5DF2\u6682\u5B58\u539F\u8BDD\u5F85\u5B57\u5178\u5339\u914D\uFF1A${names}\u3002`;
    }
    return isEn ? "All required information is ready to submit \u2713" : "\u6240\u6709\u5FC5\u586B\u4FE1\u606F\u5DF2\u5C31\u7EEA\uFF0C\u53EF\u76F4\u63A5\u6838\u5BF9\u63D0\u4EA4 \u2713";
  }
  snapshotVisibleKeys() {
    const set = /* @__PURE__ */ new Set();
    for (const [k, f] of Object.entries(this.core.fields)) {
      if (f && f.visible !== false) set.add(k);
    }
    return set;
  }
};

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/profileVault.ts
var DEFAULT_VAULT_STORAGE_KEY = "apf_semantic_profile_vault_v1";
var HIGH_SENSITIVITY_RE = /(id_?card|identity_?no|cert_?no|passport|bank_?card|card_?no|account_?no|password|passwd|cvv|pin_?code|身份证|证件号|护照|银行卡|卡号|密码)/i;
var TRANSACTION_SPECIFIC_RE = /(sms_?code|verify_?code|captcha|otp|nps|score|rating|feedback|comment|remark|note|reason|symptom|complaint|ticket_?tier|attendee|quantity|count|team_?mode|team_?size|need_?invoice|invoice_?title|visit_?date|appointment|check_?in|check_?out|budget|amount|price|验证码|评分|打分|反馈|建议|备注|说明|症状|票种|人数|参赛方式|是否开票|预约时间|日期|金额)/i;
var EMERGENCY_HINT_RE = /(emergency|urgent|contact_?person|contact_?type|contact_?name|contact_?mobile|contact_?phone|紧急|联系人|亲属)/i;
var SPOUSE_HINT_RE = /(spouse|partner|wife|husband|配偶|伴侣|爱人)/i;
var ORG_HINT_RE = /(company|employer|enterprise|merchant|vendor|org|unit|work_?unit|firm|公司|单位|企业|商户|机构)/i;
function inferSemanticSlot(item, options = {}) {
  const policy = classifyFieldPolicy(item, /* @__PURE__ */ new Set(), null, { policyResolver: options.policyResolver });
  if (policy === "forbidden") return null;
  if (item.type === "switch" || item.type === "slider" || item.type === "checkboxGroup" || item.type === "dateRange") {
    return null;
  }
  const key = String(item.key || "").trim();
  const label = String(item.label || "").trim();
  const combined = `${key} ${label}`;
  if (!options.allowHighSensitivity && HIGH_SENSITIVITY_RE.test(combined)) return null;
  if (TRANSACTION_SPECIFIC_RE.test(combined)) return null;
  if (Array.isArray(options.slotResolvers)) {
    for (const resolver of options.slotResolvers) {
      const custom = resolver(item);
      if (typeof custom === "string" && /^[a-z0-9_-]+\.[a-z0-9_.-]+$/i.test(custom.trim())) {
        return custom.trim();
      }
    }
  }
  if (SPOUSE_HINT_RE.test(combined)) return null;
  const isEmergency = EMERGENCY_HINT_RE.test(combined);
  const isOrg = ORG_HINT_RE.test(combined);
  if (isEmergency) {
    if (item.type === "phone" || /(phone|mobile|tel|电话|手机)/i.test(combined)) return "emergency.phone";
    if (/(relation|type|关系)/i.test(combined)) return "emergency.relation";
    if (/(name|姓名)/i.test(combined)) return "emergency.name";
  }
  if (isOrg) {
    if (/(addr|address|loc|area|地址|所在地)/i.test(combined)) return "org.address";
    if (item.type === "phone" || /(tel|phone|电话|座机)/i.test(combined)) return "org.phone";
    if (/(type|nature|性质|类型)/i.test(combined)) return "org.type";
    if (/(name|title|名称|全称|所在单位|工作单位|所属单位|所属公司|所在公司|当前单位|^company$|^org$|^employer$|_org$|_company$)/i.test(combined)) {
      return "org.name";
    }
  }
  if (item.type === "phone" || /(phone|mobile|tel|手机|联系电话)/i.test(combined)) return "contact.phone";
  if (/(email|e_?mail|邮箱)/i.test(combined)) return "contact.email";
  if (/(wechat|weixin|wx_?id|微信)/i.test(combined)) return "contact.wechat";
  if (/^(full_?name|user_?name|real_?name|applicant_?name|patient_?name|candidate_?name|member_?name|visitor_?name|name)$/i.test(
    key
  ) || /^(姓名|真实姓名|您的姓名|申请人姓名|就诊人姓名|应聘人姓名|候选人姓名|参会人姓名)$/.test(label)) {
    return "person.name";
  }
  if (/(addr|address|residence|居住地址|常住地址|家庭地址|联系地址|收货地址)/i.test(combined)) return "person.address";
  if (/(^city$|_city$|所在城市|居住城市|城市)/i.test(combined)) return "person.city";
  if (/(^edu$|education|highest_?edu|学历)/i.test(combined)) return "person.education";
  if (/(degree|edct|学位)/i.test(combined)) return "person.degree";
  if (/(marriage|marital|婚姻)/i.test(combined)) return "person.marriage";
  if (/(house_?status|housing|居住状况|居住情况|住房)/i.test(combined)) return "person.housing";
  if (/(work_?status|employment|就业状况|工作状态)/i.test(combined)) return "person.workStatus";
  if (/(work_?start|start_?year|入职年份|工作起始)/i.test(combined)) return "person.workStartYear";
  if (/(job_?title|position|duty|role|职业|职务|岗位|职位|职称|角色)/i.test(combined)) return "person.jobTitle";
  return null;
}
function normalizeTextForMatch(s) {
  return String(s || "").trim().toLowerCase().replace(/[\s（）()·/_\-—，,。]/g, "");
}
function passesItemRegex(item, value) {
  const rules = item.rules;
  if (!Array.isArray(rules) || rules.length === 0) return true;
  const str = String(value ?? "").trim();
  for (const r of rules) {
    if (r && r.type === "regex" && r.regex) {
      try {
        if (!new RegExp(r.regex).test(str)) return false;
      } catch {
      }
    }
  }
  return true;
}
function resolveProfileValueForItem(item, entry, dictionaryBundle, runtimeField) {
  if (!entry || isEmptyFieldValue(entry.value)) return null;
  const rawVal = entry.value;
  const rawStr = String(rawVal).trim();
  const labelStr = String(entry.displayLabel || "").trim();
  const opts = resolveSliceFieldOptions(item, dictionaryBundle, runtimeField);
  if (opts && opts.length > 0) {
    const exactCode = opts.find((o) => o.code === rawStr);
    if (exactCode) return { value: exactCode.code, displayValue: exactCode.name };
    const candidates = [labelStr, rawStr].filter(Boolean);
    const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
    for (const c of candidates) {
      const nc = normalizeTextForMatch(c);
      if (!nc) continue;
      const exactName = opts.find((o) => normalizeTextForMatch(o.name) === nc);
      if (exactName) return { value: exactName.code, displayValue: exactName.name };
      if (Array.isArray(dictOpts)) {
        const aliasHit = dictOpts.find((o) => (o.aliases || []).some((a) => normalizeTextForMatch(a) === nc));
        if (aliasHit) return { value: aliasHit.code, displayValue: aliasHit.name };
      }
    }
    for (const c of candidates) {
      const nc = normalizeTextForMatch(c);
      if (nc.length < 2) continue;
      const fuzzy = opts.filter((o) => {
        const no = normalizeTextForMatch(o.name);
        return no.length >= 2 && (no.includes(nc) || nc.includes(no));
      });
      if (fuzzy.length === 1) return { value: fuzzy[0].code, displayValue: fuzzy[0].name };
    }
    return null;
  }
  if (item.type === "number" || item.type === "stepper") {
    const num = typeof rawVal === "number" ? rawVal : Number(rawStr);
    if (!Number.isFinite(num)) return null;
    const min = typeof item.props?.min === "number" ? item.props.min : -Infinity;
    const max = typeof item.props?.max === "number" ? item.props.max : Infinity;
    if (num < min || num > max) return null;
    return { value: num, displayValue: String(num) };
  }
  const preferredText = labelStr && item.type !== "phone" ? labelStr : rawStr;
  if (!preferredText) return null;
  if (!passesItemRegex(item, preferredText)) return null;
  return { value: preferredText, displayValue: preferredText };
}
function createMemoryProfileStorage() {
  const map = /* @__PURE__ */ new Map();
  return {
    getItem: (k) => map.has(k) ? map.get(k) : null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    }
  };
}
function getDefaultStorage() {
  try {
    const ls = globalThis.localStorage;
    if (ls && typeof ls.getItem === "function" && typeof ls.setItem === "function") {
      return ls;
    }
  } catch {
  }
  return createMemoryProfileStorage();
}
var SemanticProfileVault = class {
  constructor(options = {}) {
    this.storage = options.storage || getDefaultStorage();
    this.storageKey = options.storageKey || DEFAULT_VAULT_STORAGE_KEY;
    this.allowHighSensitivity = Boolean(options.allowHighSensitivity);
    this.slotResolvers = options.slotResolvers ? [...options.slotResolvers] : [];
    this.policyResolver = options.policyResolver;
  }
  snapshot() {
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return { version: 1, slots: {}, exactKeys: {} };
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && typeof parsed.slots === "object") {
        return {
          version: 1,
          slots: parsed.slots || {},
          exactKeys: parsed.exactKeys || {}
        };
      }
    } catch {
    }
    return { version: 1, slots: {}, exactKeys: {} };
  }
  save(snap) {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(snap));
    } catch {
    }
  }
  clear() {
    try {
      this.storage.removeItem(this.storageKey);
    } catch {
    }
  }
  /**
   * 从任意已填 FormSchema 捕获可复用的非主权字段值，写入语义槽与精确键。
   */
  captureFromSchema(schema, values, options = {}) {
    const snap = this.snapshot();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    let updated = 0;
    const combinedSlotResolvers = [...this.slotResolvers, ...options.slotResolvers || []];
    const effectivePolicyResolver = options.policyResolver || this.policyResolver;
    for (const item of collectSchemaItems(schema)) {
      const val = values[item.key];
      if (isEmptyFieldValue(val)) continue;
      const runtimeField = options.runtimeFields?.[item.key];
      const policy = classifyFieldPolicy(item, /* @__PURE__ */ new Set(), options.dictionaryBundle, {
        runtimeField,
        policyResolver: effectivePolicyResolver,
        schema
      });
      if (policy === "forbidden") continue;
      if (!passesItemRegex(item, val)) continue;
      const slot = inferSemanticSlot(item, {
        allowHighSensitivity: this.allowHighSensitivity,
        slotResolvers: combinedSlotResolvers,
        policyResolver: effectivePolicyResolver
      });
      const combined = `${item.key} ${item.label || ""}`;
      if (!slot && (HIGH_SENSITIVITY_RE.test(combined) || TRANSACTION_SPECIFIC_RE.test(combined))) {
        continue;
      }
      let displayLabel = options.dictionaryLabelMap?.get(item.key);
      if (!displayLabel) {
        const opts = resolveSliceFieldOptions(item, options.dictionaryBundle, runtimeField);
        if (opts) {
          const hit = opts.find((o) => o.code === String(val));
          if (hit) displayLabel = hit.name;
        }
      }
      const entry = {
        value: val,
        ...displayLabel ? { displayLabel } : {},
        updatedAt: now
      };
      if (slot) {
        snap.slots[slot] = entry;
        snap.exactKeys[item.key] = entry;
        updated++;
      }
    }
    if (updated > 0) this.save(snap);
    return updated;
  }
  /**
   * 预览当前任意 FormSchema 可一键沿用的全部字段（含两趟联动可能解锁的条件子项）。
   */
  previewRecall(schema, runtimeFields, options = {}) {
    const snap = this.snapshot();
    const items = [];
    const combinedSlotResolvers = [...this.slotResolvers, ...options.slotResolvers || []];
    const effectivePolicyResolver = options.policyResolver || this.policyResolver;
    for (const item of collectSchemaItems(schema)) {
      const f = runtimeFields[item.key];
      const policy = classifyFieldPolicy(item, /* @__PURE__ */ new Set(), options.dictionaryBundle, {
        runtimeField: f,
        policyResolver: effectivePolicyResolver,
        schema
      });
      if (policy === "forbidden") continue;
      if (f?.disabled || item.readonly) continue;
      const curVal = f ? f.value : void 0;
      if (!isEmptyFieldValue(curVal)) continue;
      const slot = inferSemanticSlot(item, {
        allowHighSensitivity: this.allowHighSensitivity,
        slotResolvers: combinedSlotResolvers,
        policyResolver: effectivePolicyResolver
      });
      let matchedEntry;
      let matchedBy = "semantic";
      if (slot && snap.slots[slot]) {
        matchedEntry = snap.slots[slot];
        matchedBy = "semantic";
      } else if (slot && snap.exactKeys[item.key]) {
        matchedEntry = snap.exactKeys[item.key];
        matchedBy = "exact_key";
      }
      if (!matchedEntry) continue;
      const resolved = resolveProfileValueForItem(item, matchedEntry, options.dictionaryBundle, f);
      if (!resolved) continue;
      items.push({
        key: item.key,
        label: item.label || item.key,
        value: resolved.value,
        displayValue: resolved.displayValue,
        slot,
        matchedBy,
        currentlyVisible: f ? f.visible !== false : item.visible !== false
      });
    }
    return items;
  }
  /**
   * 直接对真实 FormCore 执行两趟安全沿用（1ms）：
   * 第一趟写当前可见字段（触发 BFS 联动）；第二趟仅写被第一趟点亮的联动子项，严禁误写不满足条件的隐藏项。
   */
  applyRecallToCore(schema, core, options = {}) {
    const candidates = this.previewRecall(schema, core.fields, options);
    const applied = [];
    const appliedSet = /* @__PURE__ */ new Set();
    for (let pass = 0; pass < 2; pass++) {
      let progressed = false;
      for (const c of candidates) {
        if (appliedSet.has(c.key)) continue;
        const f = core.fields[c.key];
        if (!f || f.visible === false || f.disabled) continue;
        core.setControlData(c.key, c.value);
        options.onAppliedKey?.(c.key, c.value);
        appliedSet.add(c.key);
        applied.push({ ...c, currentlyVisible: true });
        progressed = true;
      }
      if (!progressed) break;
    }
    return {
      applied,
      skippedHiddenCount: candidates.length - applied.length
    };
  }
};

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/speedFill.ts
function isFieldFilled(item, value) {
  if (item.type === "agreement") return value === true || value === 1 || value === "1";
  return !isEmptyFieldValue(value);
}
function buildDisplayLabel(item, value, locale, dictLabelMap, dictionaryBundle) {
  if (!isFieldFilled(item, value)) return "";
  if (dictLabelMap.has(item.key)) return dictLabelMap.get(item.key);
  const bundleOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
  if (Array.isArray(bundleOpts)) {
    const hit = bundleOpts.find((o) => o.code === String(value));
    if (hit) return hit.name;
  }
  if (item.type === "agreement") return locale === "en-US" ? "Agreed" : "\u5DF2\u540C\u610F";
  if (item.type === "signature") return locale === "en-US" ? "Signed" : "\u5DF2\u7B7E\u540D";
  if (typeof value === "boolean") return value ? locale === "en-US" ? "Yes" : "\u662F" : locale === "en-US" ? "No" : "\u5426";
  const opts = extractStaticOptions(item);
  if (opts) {
    if (Array.isArray(value)) {
      return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
    }
    const hit = opts.find((o) => o.code === String(value));
    if (hit) return hit.name;
  }
  const suffix = item.props?.suffix ? String(item.props.suffix) : "";
  return `${Array.isArray(value) ? value.join(", ") : String(value)}${suffix}`;
}
function createSpeedFillController(options) {
  const { session, dictionaryBundle } = options;
  const vault = options.profileVault === void 0 ? new SemanticProfileVault() : options.profileVault;
  const autoCollapseThreshold = options.autoCollapseThreshold ?? 3;
  const autoCollapseMinFields = options.autoCollapseMinFields ?? 7;
  let viewMode = "all";
  let lastBoost = null;
  const listeners = /* @__PURE__ */ new Set();
  function getDictLabelMap() {
    const map = /* @__PURE__ */ new Map();
    for (const st of session.dictionaries.allStates()) {
      if (st.status === "resolved" && st.label) map.set(st.key, st.label);
    }
    return map;
  }
  function captureReusableProfile() {
    if (!vault) return;
    const values = {};
    for (const [k, f] of Object.entries(session.core.fields)) {
      if (f && !isEmptyFieldValue(f.value) && !f.errMsg) values[k] = f.value;
    }
    vault.captureFromSchema(session.schema, values, {
      dictionaryLabelMap: getDictLabelMap(),
      dictionaryBundle
    });
  }
  function computeState() {
    const locale = session.locale;
    const dictMap = getDictLabelMap();
    const allGroups = (session.schema.groups || []).map((g) => ({
      key: g.key,
      title: g.title || "",
      fields: (g.items || []).map((item) => {
        const f = session.core.fields[item.key] || {};
        const visible = typeof f.visible === "boolean" ? f.visible : item.visible !== false;
        const required = Boolean(f.required ?? item.required);
        const disabled = Boolean(f.disabled ?? item.disabled);
        const value = f.value;
        const isFilled = isFieldFilled(item, value);
        const isSovereign = classifyFieldPolicy(item) === "forbidden";
        const displayValue = buildDisplayLabel(item, value, locale, dictMap, dictionaryBundle);
        const { isPii, masked } = maskSensitiveValue(item, displayValue);
        return {
          key: item.key,
          label: item.label || item.key,
          type: item.type,
          required,
          visible,
          disabled,
          value,
          isFilled,
          isSovereign,
          isPii,
          displayValue,
          maskedDisplayValue: masked,
          errMsg: f.errMsg ? String(f.errMsg) : "",
          placeholder: item.placeholder || "",
          options: extractStaticOptions(item) || null,
          min: typeof item.props?.min === "number" ? item.props.min : void 0,
          max: typeof item.props?.max === "number" ? item.props.max : void 0,
          suffix: item.props?.suffix ? String(item.props.suffix) : ""
        };
      })
    }));
    const allVisibleFields = allGroups.flatMap((g) => g.fields).filter((f) => f.visible);
    const filledSummary = allVisibleFields.filter((f) => !f.isSovereign && f.isFilled && !f.errMsg);
    const requiredVisible = allVisibleFields.filter((f) => f.required);
    const filledRequired = requiredVisible.filter((f) => f.isFilled && !f.errMsg).length;
    const remainingRequired = requiredVisible.length - filledRequired;
    const visibleGroups = [];
    for (const g of allGroups) {
      const fields = g.fields.filter((f) => {
        if (!f.visible) return false;
        if (viewMode === "all") return true;
        if (f.isSovereign) return true;
        return !f.isFilled || Boolean(f.errMsg);
      });
      if (fields.length > 0) visibleGroups.push({ key: g.key, title: g.title, fields });
    }
    const recallItems = vault ? vault.previewRecall(session.schema, session.core.fields, { dictionaryBundle }) : [];
    const readiness = session.inspectReadiness();
    return {
      title: session.schema.title || "",
      locale,
      viewMode,
      progress: {
        filledRequired,
        totalRequired: requiredVisible.length,
        remainingRequired,
        totalVisible: allVisibleFields.length,
        percent: requiredVisible.length === 0 ? 100 : Math.round(filledRequired / requiredVisible.length * 100),
        complete: readiness.complete
      },
      filledSummary,
      visibleGroups,
      recallPreview: {
        count: recallItems.length,
        items: recallItems
      },
      pendingConfirm: session.getPendingProposals(),
      lastBoost,
      readiness
    };
  }
  function emit() {
    const st = computeState();
    for (const fn of listeners) fn(st);
    return st;
  }
  function maybeAutoCollapse(filledCount) {
    const st = computeState();
    if (filledCount >= autoCollapseThreshold && st.progress.totalVisible >= autoCollapseMinFields) {
      viewMode = "remaining";
    }
  }
  function formatBoostMsg(source, labels) {
    const isEn = session.locale === "en-US";
    const top = labels.slice(0, 5).join(isEn ? ", " : "\u3001");
    const tail = labels.length > 5 ? isEn ? "\u2026" : " \u7B49" : "";
    if (source === "recall") {
      return isEn ? `Recalled ${labels.length} field(s) from device profile (${top}${tail})` : `\u5DF2\u4ECE\u672C\u673A\u6863\u6848 1 \u6B21\u79D2\u586B ${labels.length} \u9879\uFF08${top}${tail}\uFF09`;
    }
    if (source === "image") {
      return isEn ? `Filled ${labels.length} field(s) from image (${top}${tail})` : `\u5DF2\u4ECE\u56FE\u7247\u81EA\u52A8\u586B\u5165 ${labels.length} \u9879\uFF08${top}${tail}\uFF09`;
    }
    if (source === "confirm") {
      return isEn ? `Updated ${labels.length} confirmed field(s)` : `\u5DF2\u66FF\u6362\u66F4\u65B0 ${labels.length} \u9879`;
    }
    return isEn ? `Filled ${labels.length} field(s) in one shot (${top}${tail})` : `\u5DF2\u4E00\u6B21\u586B\u5165 ${labels.length} \u9879\uFF08${top}${tail}\uFF09`;
  }
  return {
    getState: computeState,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setViewMode(mode) {
      viewMode = mode;
      return emit();
    },
    expandFieldForEdit(key) {
      viewMode = "all";
      return { key, state: emit() };
    },
    setField(key, value) {
      session.manualEdit(key, value);
      captureReusableProfile();
      return emit();
    },
    async fillFromText(text, opts) {
      const turn = await session.extractFromText(text, opts);
      const labels = [
        ...turn.applied.map((a) => a.label),
        ...turn.mentions.filter((m) => m.status === "resolved").map((m) => m.label || m.key)
      ];
      if (labels.length > 0) {
        captureReusableProfile();
        lastBoost = { source: "text", count: labels.length, labels, message: formatBoostMsg("text", labels) };
        maybeAutoCollapse(computeState().filledSummary.length);
      }
      return { turn, state: emit() };
    },
    async fillFromImage(imageBase64, opts) {
      const turn = await session.extractFromImage(imageBase64, opts);
      const labels = [
        ...turn.applied.map((a) => a.label),
        ...turn.mentions.filter((m) => m.status === "resolved").map((m) => m.label || m.key)
      ];
      if (labels.length > 0) {
        captureReusableProfile();
        lastBoost = { source: "image", count: labels.length, labels, message: formatBoostMsg("image", labels) };
        maybeAutoCollapse(computeState().filledSummary.length);
      }
      return { turn, state: emit() };
    },
    applyProfileRecall() {
      if (!vault) return { applied: [], state: emit() };
      session.invalidate();
      const { applied } = vault.applyRecallToCore(session.schema, session.core, {
        dictionaryBundle,
        onAppliedKey: (k) => {
          ;
          session.touchedKeys.add(k);
          session.pendingMap.delete(k);
        }
      });
      if (applied.length > 0) {
        session.revision++;
        const labels = applied.map((a) => a.label);
        lastBoost = { source: "recall", count: labels.length, labels, message: formatBoostMsg("recall", labels) };
        maybeAutoCollapse(computeState().filledSummary.length);
      }
      return { applied, state: emit() };
    },
    confirmPending(keys) {
      const applied = session.confirmPending(keys);
      if (applied.length > 0) {
        captureReusableProfile();
        const labels = applied.map((a) => a.label);
        lastBoost = { source: "confirm", count: labels.length, labels, message: formatBoostMsg("confirm", labels) };
      }
      return emit();
    },
    rejectPending(keys) {
      session.rejectPending(keys);
      return emit();
    },
    finalize() {
      const ok = session.core.validateAll() && session.inspectReadiness().complete;
      if (!ok) {
        if (computeState().filledSummary.length > 0) viewMode = "remaining";
        return { ok: false, state: emit() };
      }
      captureReusableProfile();
      return {
        ok: true,
        data: session.core.collectFormData({ skipVerify: true }),
        state: emit()
      };
    }
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/cognitive/derivations.ts
var PII_IN_QUERY_RE = /(1[3-9]\d{9}|\d{15,18}[xX]?|[^\s@]+@[^\s@]+\.[^\s@]+)/;
var CN_PROVINCE_MAP = {
  "11": "\u5317\u4EAC\u5E02",
  "12": "\u5929\u6D25\u5E02",
  "13": "\u6CB3\u5317\u7701",
  "14": "\u5C71\u897F\u7701",
  "15": "\u5185\u8499\u53E4\u81EA\u6CBB\u533A",
  "21": "\u8FBD\u5B81\u7701",
  "22": "\u5409\u6797\u7701",
  "23": "\u9ED1\u9F99\u6C5F\u7701",
  "31": "\u4E0A\u6D77\u5E02",
  "32": "\u6C5F\u82CF\u7701",
  "33": "\u6D59\u6C5F\u7701",
  "34": "\u5B89\u5FBD\u7701",
  "35": "\u798F\u5EFA\u7701",
  "36": "\u6C5F\u897F\u7701",
  "37": "\u5C71\u4E1C\u7701",
  "41": "\u6CB3\u5357\u7701",
  "42": "\u6E56\u5317\u7701",
  "43": "\u6E56\u5357\u7701",
  "44": "\u5E7F\u4E1C\u7701",
  "45": "\u5E7F\u897F\u58EE\u65CF\u81EA\u6CBB\u533A",
  "46": "\u6D77\u5357\u7701",
  "50": "\u91CD\u5E86\u5E02",
  "51": "\u56DB\u5DDD\u7701",
  "52": "\u8D35\u5DDE\u7701",
  "53": "\u4E91\u5357\u7701",
  "54": "\u897F\u85CF\u81EA\u6CBB\u533A",
  "61": "\u9655\u897F\u7701",
  "62": "\u7518\u8083\u7701",
  "63": "\u9752\u6D77\u7701",
  "64": "\u5B81\u590F\u56DE\u65CF\u81EA\u6CBB\u533A",
  "65": "\u65B0\u7586\u7EF4\u543E\u5C14\u81EA\u6CBB\u533A",
  "71": "\u53F0\u6E7E\u7701",
  "81": "\u9999\u6E2F\u7279\u522B\u884C\u653F\u533A",
  "82": "\u6FB3\u95E8\u7279\u522B\u884C\u653F\u533A"
};
var CN_CITY_PREFIX_MAP = {
  "1301": "\u6CB3\u5317\u7701\u77F3\u5BB6\u5E84\u5E02",
  "1401": "\u5C71\u897F\u7701\u592A\u539F\u5E02",
  "1501": "\u5185\u8499\u53E4\u81EA\u6CBB\u533A\u547C\u548C\u6D69\u7279\u5E02",
  "2101": "\u8FBD\u5B81\u7701\u6C88\u9633\u5E02",
  "2102": "\u8FBD\u5B81\u7701\u5927\u8FDE\u5E02",
  "2201": "\u5409\u6797\u7701\u957F\u6625\u5E02",
  "2301": "\u9ED1\u9F99\u6C5F\u7701\u54C8\u5C14\u6EE8\u5E02",
  "3201": "\u6C5F\u82CF\u7701\u5357\u4EAC\u5E02",
  "3202": "\u6C5F\u82CF\u7701\u65E0\u9521\u5E02",
  "3205": "\u6C5F\u82CF\u7701\u82CF\u5DDE\u5E02",
  "3301": "\u6D59\u6C5F\u7701\u676D\u5DDE\u5E02",
  "3302": "\u6D59\u6C5F\u7701\u5B81\u6CE2\u5E02",
  "3303": "\u6D59\u6C5F\u7701\u6E29\u5DDE\u5E02",
  "3401": "\u5B89\u5FBD\u7701\u5408\u80A5\u5E02",
  "3501": "\u798F\u5EFA\u7701\u798F\u5DDE\u5E02",
  "3502": "\u798F\u5EFA\u7701\u53A6\u95E8\u5E02",
  "3509": "\u798F\u5EFA\u7701\u5B81\u5FB7\u5E02",
  "3601": "\u6C5F\u897F\u7701\u5357\u660C\u5E02",
  "3701": "\u5C71\u4E1C\u7701\u6D4E\u5357\u5E02",
  "3702": "\u5C71\u4E1C\u7701\u9752\u5C9B\u5E02",
  "4101": "\u6CB3\u5357\u7701\u90D1\u5DDE\u5E02",
  "4201": "\u6E56\u5317\u7701\u6B66\u6C49\u5E02",
  "4301": "\u6E56\u5357\u7701\u957F\u6C99\u5E02",
  "4401": "\u5E7F\u4E1C\u7701\u5E7F\u5DDE\u5E02",
  "4403": "\u5E7F\u4E1C\u7701\u6DF1\u5733\u5E02",
  "4404": "\u5E7F\u4E1C\u7701\u73E0\u6D77\u5E02",
  "4406": "\u5E7F\u4E1C\u7701\u4F5B\u5C71\u5E02",
  "4419": "\u5E7F\u4E1C\u7701\u4E1C\u839E\u5E02",
  "4501": "\u5E7F\u897F\u58EE\u65CF\u81EA\u6CBB\u533A\u5357\u5B81\u5E02",
  "4601": "\u6D77\u5357\u7701\u6D77\u53E3\u5E02",
  "5101": "\u56DB\u5DDD\u7701\u6210\u90FD\u5E02",
  "5201": "\u8D35\u5DDE\u7701\u8D35\u9633\u5E02",
  "5301": "\u4E91\u5357\u7701\u6606\u660E\u5E02",
  "6101": "\u9655\u897F\u7701\u897F\u5B89\u5E02",
  "6201": "\u7518\u8083\u7701\u5170\u5DDE\u5E02",
  "6501": "\u65B0\u7586\u7EF4\u543E\u5C14\u81EA\u6CBB\u533A\u4E4C\u9C81\u6728\u9F50\u5E02"
};
var CN_BANK_BIN_TABLE = [
  { prefixes: ["622202", "622208", "621226", "621721", "622200", "622203", "955880"], bankName: "\u4E2D\u56FD\u5DE5\u5546\u94F6\u884C" },
  { prefixes: ["622848", "622845", "622846", "622849", "621336", "622821"], bankName: "\u4E2D\u56FD\u519C\u4E1A\u94F6\u884C" },
  { prefixes: ["621661", "621660", "621785", "621786", "622752", "622760"], bankName: "\u4E2D\u56FD\u94F6\u884C" },
  { prefixes: ["621700", "622700", "622280", "621081", "621284", "436742"], bankName: "\u4E2D\u56FD\u5EFA\u8BBE\u94F6\u884C" },
  { prefixes: ["621483", "621485", "622588", "622580", "622575", "622576"], bankName: "\u62DB\u5546\u94F6\u884C" },
  { prefixes: ["622260", "622262", "621335", "622258", "622259"], bankName: "\u4EA4\u901A\u94F6\u884C" },
  { prefixes: ["621799", "621798", "622188", "622150", "622151"], bankName: "\u4E2D\u56FD\u90AE\u653F\u50A8\u84C4\u94F6\u884C" },
  { prefixes: ["621771", "622690", "622691", "622696", "622698"], bankName: "\u4E2D\u4FE1\u94F6\u884C" },
  { prefixes: ["621792", "622516", "622518", "622521", "622522"], bankName: "\u6D66\u53D1\u94F6\u884C" },
  { prefixes: ["621626", "622155", "622156", "622538", "622986"], bankName: "\u5E73\u5B89\u94F6\u884C" },
  { prefixes: ["622908", "622909", "622901", "622902"], bankName: "\u5174\u4E1A\u94F6\u884C" },
  { prefixes: ["622622", "622615", "622617", "622620", "621691"], bankName: "\u4E2D\u56FD\u6C11\u751F\u94F6\u884C" },
  { prefixes: ["622660", "622662", "622663", "622666", "622668"], bankName: "\u4E2D\u56FD\u5149\u5927\u94F6\u884C" },
  { prefixes: ["623633"], bankName: "\u5FAE\u4F17\u94F6\u884C" }
];
var CN_IDCARD_18_RE = /^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/;
var USCC_EXACT_RE = /^[159Y][1239]\d{6}[0-9A-HJ-NPQRTUWXY]{10}$/;
var USCC_INLINE_RE = /(?:^|[^0-9A-Za-z])([159Y][1239]\d{6}[0-9A-HJ-NPQRTUWXY]{10})(?:$|[^0-9A-Za-z])/i;
var CN_MUNICIPALITIES = /* @__PURE__ */ new Set(["\u5317\u4EAC", "\u4E0A\u6D77", "\u5929\u6D25", "\u91CD\u5E86"]);
var CN_CITY_TO_PROVINCE = {
  \u5E7F\u5DDE: "\u5E7F\u4E1C\u7701",
  \u6DF1\u5733: "\u5E7F\u4E1C\u7701",
  \u73E0\u6D77: "\u5E7F\u4E1C\u7701",
  \u4F5B\u5C71: "\u5E7F\u4E1C\u7701",
  \u4E1C\u839E: "\u5E7F\u4E1C\u7701",
  \u4E2D\u5C71: "\u5E7F\u4E1C\u7701",
  \u60E0\u5DDE: "\u5E7F\u4E1C\u7701",
  \u6C5F\u95E8: "\u5E7F\u4E1C\u7701",
  \u6C55\u5934: "\u5E7F\u4E1C\u7701",
  \u6E5B\u6C5F: "\u5E7F\u4E1C\u7701",
  \u8087\u5E86: "\u5E7F\u4E1C\u7701",
  \u8302\u540D: "\u5E7F\u4E1C\u7701",
  \u676D\u5DDE: "\u6D59\u6C5F\u7701",
  \u5B81\u6CE2: "\u6D59\u6C5F\u7701",
  \u6E29\u5DDE: "\u6D59\u6C5F\u7701",
  \u5609\u5174: "\u6D59\u6C5F\u7701",
  \u6E56\u5DDE: "\u6D59\u6C5F\u7701",
  \u7ECD\u5174: "\u6D59\u6C5F\u7701",
  \u91D1\u534E: "\u6D59\u6C5F\u7701",
  \u53F0\u5DDE: "\u6D59\u6C5F\u7701",
  \u5357\u4EAC: "\u6C5F\u82CF\u7701",
  \u82CF\u5DDE: "\u6C5F\u82CF\u7701",
  \u65E0\u9521: "\u6C5F\u82CF\u7701",
  \u5E38\u5DDE: "\u6C5F\u82CF\u7701",
  \u5357\u901A: "\u6C5F\u82CF\u7701",
  \u5F90\u5DDE: "\u6C5F\u82CF\u7701",
  \u626C\u5DDE: "\u6C5F\u82CF\u7701",
  \u9547\u6C5F: "\u6C5F\u82CF\u7701",
  \u6210\u90FD: "\u56DB\u5DDD\u7701",
  \u7EF5\u9633: "\u56DB\u5DDD\u7701",
  \u5FB7\u9633: "\u56DB\u5DDD\u7701",
  \u5B9C\u5BBE: "\u56DB\u5DDD\u7701",
  \u6B66\u6C49: "\u6E56\u5317\u7701",
  \u5B9C\u660C: "\u6E56\u5317\u7701",
  \u8944\u9633: "\u6E56\u5317\u7701",
  \u957F\u6C99: "\u6E56\u5357\u7701",
  \u682A\u6D32: "\u6E56\u5357\u7701",
  \u6E58\u6F6D: "\u6E56\u5357\u7701",
  \u90D1\u5DDE: "\u6CB3\u5357\u7701",
  \u6D1B\u9633: "\u6CB3\u5357\u7701",
  \u897F\u5B89: "\u9655\u897F\u7701",
  \u54B8\u9633: "\u9655\u897F\u7701",
  \u6D4E\u5357: "\u5C71\u4E1C\u7701",
  \u9752\u5C9B: "\u5C71\u4E1C\u7701",
  \u70DF\u53F0: "\u5C71\u4E1C\u7701",
  \u6F4D\u574A: "\u5C71\u4E1C\u7701",
  \u5A01\u6D77: "\u5C71\u4E1C\u7701",
  \u798F\u5DDE: "\u798F\u5EFA\u7701",
  \u53A6\u95E8: "\u798F\u5EFA\u7701",
  \u6CC9\u5DDE: "\u798F\u5EFA\u7701",
  \u5B81\u5FB7: "\u798F\u5EFA\u7701",
  \u6F33\u5DDE: "\u798F\u5EFA\u7701",
  \u5408\u80A5: "\u5B89\u5FBD\u7701",
  \u829C\u6E56: "\u5B89\u5FBD\u7701",
  \u5357\u660C: "\u6C5F\u897F\u7701",
  \u8D63\u5DDE: "\u6C5F\u897F\u7701",
  \u6606\u660E: "\u4E91\u5357\u7701",
  \u5927\u7406: "\u4E91\u5357\u7701",
  \u8D35\u9633: "\u8D35\u5DDE\u7701",
  \u9075\u4E49: "\u8D35\u5DDE\u7701",
  \u5357\u5B81: "\u5E7F\u897F\u58EE\u65CF\u81EA\u6CBB\u533A",
  \u6842\u6797: "\u5E7F\u897F\u58EE\u65CF\u81EA\u6CBB\u533A",
  \u67F3\u5DDE: "\u5E7F\u897F\u58EE\u65CF\u81EA\u6CBB\u533A",
  \u6D77\u53E3: "\u6D77\u5357\u7701",
  \u4E09\u4E9A: "\u6D77\u5357\u7701",
  \u6C88\u9633: "\u8FBD\u5B81\u7701",
  \u5927\u8FDE: "\u8FBD\u5B81\u7701",
  \u957F\u6625: "\u5409\u6797\u7701",
  \u54C8\u5C14\u6EE8: "\u9ED1\u9F99\u6C5F\u7701",
  \u77F3\u5BB6\u5E84: "\u6CB3\u5317\u7701",
  \u5510\u5C71: "\u6CB3\u5317\u7701",
  \u4FDD\u5B9A: "\u6CB3\u5317\u7701",
  \u5ECA\u574A: "\u6CB3\u5317\u7701",
  \u592A\u539F: "\u5C71\u897F\u7701",
  \u547C\u548C\u6D69\u7279: "\u5185\u8499\u53E4\u81EA\u6CBB\u533A",
  \u5305\u5934: "\u5185\u8499\u53E4\u81EA\u6CBB\u533A",
  \u5170\u5DDE: "\u7518\u8083\u7701",
  \u94F6\u5DDD: "\u5B81\u590F\u56DE\u65CF\u81EA\u6CBB\u533A",
  \u897F\u5B81: "\u9752\u6D77\u7701",
  \u4E4C\u9C81\u6728\u9F50: "\u65B0\u7586\u7EF4\u543E\u5C14\u81EA\u6CBB\u533A",
  \u62C9\u8428: "\u897F\u85CF\u81EA\u6CBB\u533A"
};
var CN_DISTRICT_TO_PREFIX = {
  \u9999\u6D32\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u73E0\u6D77\u5E02" },
  \u6597\u95E8\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u73E0\u6D77\u5E02" },
  \u91D1\u6E7E\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u73E0\u6D77\u5E02" },
  \u6A2A\u7434\u65B0\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u73E0\u6D77\u5E02" },
  \u5357\u5C71\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u798F\u7530\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u7F57\u6E56\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u5B9D\u5B89\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u9F99\u5C97\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u9F99\u534E\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u5929\u6CB3\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u5E7F\u5DDE\u5E02" },
  \u8D8A\u79C0\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u5E7F\u5DDE\u5E02" },
  \u6D77\u73E0\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u5E7F\u5DDE\u5E02" },
  \u756A\u79BA\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u5E7F\u5DDE\u5E02" },
  \u897F\u6E56\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u4F59\u676D\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u6EE8\u6C5F\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u62F1\u5885\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u4E0A\u57CE\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u671D\u9633\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u6D77\u6DC0\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u4E1C\u57CE\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u897F\u57CE\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u4E30\u53F0\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u6D66\u4E1C\u65B0\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u5F90\u6C47\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u9759\u5B89\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u9EC4\u6D66\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u95F5\u884C\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u957F\u5B81\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" }
};
var STREET_DETAIL_RE = /(?:路|街|大道|道|巷|弄|号|栋|幢|座|单元|室|层|楼|村|组|段|\d+号)/;
var LANDMARK_HINT_RE = /(?:小区|花园|新城|广场|大厦|中心|科技园|产业园|软件园|园区|公馆|家园|雅苑|华府|名城|新村|社区|村|大学|学院|医院|港|湾|岛|城|坊|里|苑|居)/;
function normalizeChinaAddress(rawInput) {
  const raw = String(rawInput || "").trim().replace(/^[，,。\s]+|[，,。\s]+$/g, "");
  if (!raw) {
    return {
      raw: "",
      normalized: "",
      province: null,
      city: null,
      district: null,
      detail: "",
      granularity: "unknown",
      needsStreetDetail: false,
      changed: false
    };
  }
  let rest = raw;
  let province = null;
  let city = null;
  let district = null;
  const provMatch = rest.match(
    /^(北京市?|天津市?|上海市?|重庆市?|[\u4e00-\u9fa5]{2,4}省|内蒙古自治区|广西壮族自治区|西藏自治区|宁夏回族自治区|新疆维吾尔自治区|香港特别行政区|澳门特别行政区)/
  );
  if (provMatch) {
    const p = provMatch[1];
    if (CN_MUNICIPALITIES.has(p.replace(/市$/, ""))) {
      city = p.endsWith("\u5E02") ? p : `${p}\u5E02`;
    } else {
      province = p;
    }
    rest = rest.slice(p.length).trim();
  }
  if (!city) {
    const cityKeys = Object.keys(CN_CITY_TO_PROVINCE).sort((a, b) => b.length - a.length);
    for (const ck of cityKeys) {
      if (rest.startsWith(`${ck}\u5E02`)) {
        city = `${ck}\u5E02`;
        if (!province) province = CN_CITY_TO_PROVINCE[ck];
        rest = rest.slice(ck.length + 1).trim();
        break;
      }
      if (rest.startsWith(ck)) {
        city = `${ck}\u5E02`;
        if (!province) province = CN_CITY_TO_PROVINCE[ck];
        rest = rest.slice(ck.length).trim();
        break;
      }
    }
  }
  if (!city) {
    for (const m of CN_MUNICIPALITIES) {
      if (rest.startsWith(`${m}\u5E02`) || rest.startsWith(m)) {
        city = `${m}\u5E02`;
        rest = rest.slice(rest.startsWith(`${m}\u5E02`) ? m.length + 1 : m.length).trim();
        break;
      }
    }
  }
  const distMatch = rest.match(/^([\u4e00-\u9fa5]{2,5}(?:区|县|新区|镇))/);
  if (distMatch) {
    district = distMatch[1];
    rest = rest.slice(district.length).trim();
    if (!city && CN_DISTRICT_TO_PREFIX[district]) {
      const hit = CN_DISTRICT_TO_PREFIX[district];
      province = province || hit.province;
      city = hit.city;
    }
  } else if (city === "\u5E7F\u4E1C\u7701\u73E0\u6D77\u5E02" || city === "\u73E0\u6D77\u5E02") {
    const shortDist = rest.match(/^(香洲|斗门|金湾|横琴)/);
    if (shortDist) {
      district = shortDist[1] === "\u6A2A\u7434" ? "\u6A2A\u7434\u65B0\u533A" : `${shortDist[1]}\u533A`;
      rest = rest.slice(shortDist[1].length).trim();
    }
  }
  const detail = rest.replace(/^[的在]+/, "").trim();
  const prefix = `${province || ""}${city || ""}${district || ""}`;
  const normalized = prefix ? `${prefix}${detail}` : raw;
  let granularity = "unknown";
  if (STREET_DETAIL_RE.test(detail) || !prefix && STREET_DETAIL_RE.test(raw)) {
    granularity = "street_detail";
  } else if (detail.length >= 2 && (LANDMARK_HINT_RE.test(detail) || prefix.length > 0)) {
    granularity = "landmark";
  } else if (district) {
    granularity = "district_only";
  } else if (city || province) {
    granularity = "city_only";
  }
  return {
    raw,
    normalized,
    province,
    city,
    district,
    detail,
    granularity,
    needsStreetDetail: granularity === "city_only" || granularity === "district_only",
    changed: normalized !== raw
  };
}
var DORMITORY_OR_TENURE_ONLY_RE = /(?:集体宿舍|员工宿舍|单位宿舍|公司宿舍|宿舍$)|^(?:亲戚家|父母家|自己家|家里|老家)$/;
var STREET_DETAIL_ADDRESS_RE = /(?:[\u4e00-\u9fa5]{1,8}(?:路|街|大道|大街|巷|弄|胡同|村|园区|广场|花园|小区|大厦)|\d+\s*(?:号|栋|幢|座|单元|楼|室))/;
function isDormitoryOrTenureOnlyAddress(raw) {
  const s = String(raw || "").trim();
  if (!s) return false;
  return DORMITORY_OR_TENURE_ONLY_RE.test(s) && !STREET_DETAIL_ADDRESS_RE.test(s);
}
var DESCRIPTIVE_OR_GENERIC_ORG_RE = /(?:个人独资|个体|合伙|自己)(?:开|办|创)的|^(?:省|市|县|当地|本地)(?:电力|水务|燃气|通信|电信|移动|联通|银行|医院|学校)(?:公司)?$|^(?:一家|某家)?(?:创业公司|外企|国企|私企|民企|个体户)$|^(?:finance|hr|human\s+resources|engineering|legal|sales|marketing|operations|ops|it|admin|accounting|procurement|财务部?|人事部?|研发部?|法务部?|行政部?|市场部?|运营部?)$/i;
function isGenericOrDescriptiveOrgName(raw) {
  const s = String(raw || "").trim();
  return Boolean(s && DESCRIPTIVE_OR_GENERIC_ORG_RE.test(s));
}
function extractSpokenAddressMention(rawText) {
  const txt = String(rawText || "").trim();
  if (!txt) return null;
  const m = txt.match(
    /(?:我?(?:目前|现在)?住在|现居(?:于)?|居住在|家住|常住(?:在|于)?|常住地址(?:是|为)?|住址(?:是|为)?)([\u4e00-\u9fa5A-Za-z0-9\-－]{2,36}?)(?=(?:租房|租住|合租|整租|按揭|自有|买房|工作|上班|写代码|手机|电话|邮箱|附近住|住)|[，,。\s、；;]|$)/
  ) || txt.match(
    /(?:我?目前在|我现在在)([\u4e00-\u9fa5A-Za-z0-9\-－]{2,36}?)(?=(?:租房|租住|合租|整租|买房|住))/
  );
  const cand = m?.[1]?.trim() || "";
  if (cand.length < 2) return null;
  if (/^(?:家里|公司|单位|学校|宿舍|本地|外地|这里|那边|外面)$/.test(cand)) return null;
  if (isDormitoryOrTenureOnlyAddress(cand)) return null;
  return cand;
}
function lookupChinaAdminDivision(code6) {
  const clean = String(code6 || "").trim();
  if (!/^\d{6}$/.test(clean)) return null;
  const p4 = clean.slice(0, 4);
  if (CN_CITY_PREFIX_MAP[p4]) return CN_CITY_PREFIX_MAP[p4];
  const p2 = clean.slice(0, 2);
  return CN_PROVINCE_MAP[p2] || null;
}
function lookupChinaBankByBin(cardNumber) {
  const digits = String(cardNumber || "").replace(/[\s-]+/g, "");
  if (!/^\d{16,19}$/.test(digits)) return null;
  const bin6 = digits.slice(0, 6);
  for (const row of CN_BANK_BIN_TABLE) {
    if (row.prefixes.includes(bin6)) return row.bankName;
  }
  return null;
}
function parseUnifiedSocialCreditCode(raw) {
  const code = String(raw || "").trim().toUpperCase();
  if (!USCC_EXACT_RE.test(code)) return null;
  if (CN_IDCARD_18_RE.test(code)) return null;
  const prefix2 = code.slice(0, 2);
  const regionCode = code.slice(2, 8);
  const region = lookupChinaAdminDivision(regionCode);
  if (!region) return null;
  if (prefix2 === "11") {
    return {
      code,
      regionCode,
      region,
      entityCategory: "\u673A\u5173",
      deterministicOrgType: true,
      orgTypeKeywords: ["\u673A\u5173/\u4E8B\u4E1A\u5355\u4F4D", "\u56FD\u5BB6\u673A\u5173", "\u673A\u5173", "\u4E8B\u4E1A\u5355\u4F4D"]
    };
  }
  if (prefix2 === "12") {
    return {
      code,
      regionCode,
      region,
      entityCategory: "\u4E8B\u4E1A\u5355\u4F4D",
      deterministicOrgType: true,
      orgTypeKeywords: ["\u673A\u5173/\u4E8B\u4E1A\u5355\u4F4D", "\u4E8B\u4E1A\u5355\u4F4D"]
    };
  }
  if (prefix2 === "91") {
    return {
      code,
      regionCode,
      region,
      entityCategory: "\u4F01\u4E1A",
      deterministicOrgType: false,
      orgTypeKeywords: ["\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A", "\u4F01\u4E1A"]
    };
  }
  if (prefix2 === "92") {
    return {
      code,
      regionCode,
      region,
      entityCategory: "\u4E2A\u4F53\u5DE5\u5546\u6237",
      deterministicOrgType: true,
      orgTypeKeywords: ["\u81EA\u7531\u804C\u4E1A/\u4E2A\u4F53", "\u4E2A\u4F53\u5DE5\u5546\u6237", "\u4E2A\u4F53"]
    };
  }
  if (prefix2 === "51" || prefix2 === "52" || prefix2 === "53") {
    return {
      code,
      regionCode,
      region,
      entityCategory: "\u793E\u4F1A\u7EC4\u7EC7",
      deterministicOrgType: true,
      orgTypeKeywords: ["\u793E\u4F1A\u7EC4\u7EC7", "\u673A\u5173/\u4E8B\u4E1A\u5355\u4F4D", "\u5176\u4ED6"]
    };
  }
  return {
    code,
    regionCode,
    region,
    entityCategory: "\u5176\u4ED6\u673A\u6784",
    deterministicOrgType: false,
    orgTypeKeywords: ["\u5176\u4ED6"]
  };
}
function sanitizeEntityForEnrichment(raw) {
  const clean = String(raw || "").trim();
  if (clean.length < 2 || clean.length > 60) return null;
  if (PII_IN_QUERY_RE.test(clean)) return null;
  return clean;
}
function normalizeMatch(s) {
  return String(s || "").trim().toLowerCase().replace(/[\s（）()·/_\-—，,。]/g, "");
}
function matchOptionCode(item, keywords, ctx) {
  const opts = resolveSliceFieldOptions(item, ctx?.dictionaryBundle, ctx?.runtimeFields?.[item.key]);
  if (!opts || opts.length === 0) return null;
  for (const kw of keywords) {
    const nkw = normalizeMatch(kw);
    if (!nkw) continue;
    const exact = opts.find((o) => normalizeMatch(o.name) === nkw || o.code === kw);
    if (exact) return exact;
  }
  for (const kw of keywords) {
    const nkw = normalizeMatch(kw);
    if (nkw.length < 2) continue;
    const partial = opts.find((o) => {
      const no = normalizeMatch(o.name);
      return no.includes(nkw) || nkw.includes(no);
    });
    if (partial) return partial;
  }
  return null;
}
function isForbiddenInContext(item, ctx) {
  return classifyFieldPolicy(item, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
    runtimeField: ctx.runtimeFields?.[item.key],
    policyResolver: ctx.policyResolver,
    schema: ctx.schema
  }) === "forbidden";
}
function findItemsBySlot(ctx, slot) {
  return collectSchemaItems(ctx.schema).filter((item) => {
    if (isForbiddenInContext(item, ctx)) return false;
    return inferSemanticSlot(item, { policyResolver: ctx.policyResolver }) === slot;
  });
}
function hasFactOrHypothesis(ctx, key) {
  return ctx.facts.has(key) || ctx.activeHypotheses.has(key);
}
function getFactOrHypothesisValue(ctx, slot) {
  for (const item of findItemsBySlot(ctx, slot)) {
    const claim = ctx.facts.get(item.key) || ctx.activeHypotheses.get(item.key);
    if (claim && !isEmptyFieldValue(claim.value)) {
      return { key: item.key, value: String(claim.value), display: claim.displayValue || String(claim.value) };
    }
  }
  return null;
}
function createDeterministicDerivationProvider() {
  return {
    id: "builtin:deterministic",
    layer: "deterministic",
    derive(ctx) {
      const proposals = [];
      const proposedKeys = /* @__PURE__ */ new Set();
      const pushProposal = (p) => {
        if (proposedKeys.has(p.key)) return;
        proposedKeys.add(p.key);
        proposals.push(p);
      };
      const items = collectSchemaItems(ctx.schema);
      const latest = ctx.latestEvidence;
      if (latest && (latest.kind === "image" || latest.kind === "file") && latest.attachmentRef?.uri) {
        const uploadItems = items.filter(
          (i) => (i.type === "imageUpload" || i.type === "fileUpload") && !ctx.facts.has(i.key)
        );
        if (uploadItems.length > 0) {
          const target = uploadItems[0];
          pushProposal({
            key: target.key,
            value: [
              {
                name: latest.attachmentRef.fileName || latest.summary || "uploaded-artifact",
                url: latest.attachmentRef.uri,
                mimeType: latest.attachmentRef.mimeType
              }
            ],
            tier: "VERIFIED_FACT",
            derivationKind: "deterministic_rule",
            sourceEvidenceIds: [latest.evidenceId],
            sourceSummary: latest.summary || "\u4E0A\u4F20\u6750\u6599",
            reason: `\u6750\u6599\u5373\u6570\u636E\uFF1A\u5DF2\u76F4\u63A5\u590D\u7528\u521A\u6295\u9012\u7684\u300C${latest.summary}\u300D`,
            confidenceBand: "high"
          });
        }
      }
      for (const item of items) {
        const claim = ctx.facts.get(item.key);
        if (!claim) continue;
        const str = String(claim.value || "").trim();
        if (!/^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(str)) continue;
        const yyyy = str.slice(6, 10);
        const mm = str.slice(10, 12);
        const dd = str.slice(12, 14);
        const genderBit = Number(str[16]) % 2 === 1 ? "\u7537" : "\u5973";
        const adminRegion = lookupChinaAdminDivision(str.slice(0, 6));
        for (const target of items) {
          if (hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key)) continue;
          if (isForbiddenInContext(target, ctx)) continue;
          const combined = `${target.key} ${target.label || ""}`;
          if (/(birth|dob|出生日期|出生年月|生日)/i.test(combined) && !/(place|地)/i.test(combined)) {
            const isMonthOnly = /month|年月/i.test(combined) || target.props?.mode === "month";
            pushProposal({
              key: target.key,
              value: isMonthOnly ? `${yyyy}-${mm}` : `${yyyy}-${mm}-${dd}`,
              tier: "VERIFIED_FACT",
              derivationKind: "deterministic_rule",
              derivedFromKeys: [item.key],
              sourceEvidenceIds: claim.sourceEvidenceIds,
              sourceSummary: "\u8BC1\u4EF6\u53F7\u786E\u5B9A\u6027\u63A8\u5BFC",
              reason: "\u7531 18 \u4F4D\u8EAB\u4EFD\u8BC1\u53F7\u786E\u5B9A\u6027\u8BA1\u7B97\u51FA\u751F\u65E5\u671F",
              confidenceBand: "high"
            });
          } else if (/(gender|sex|性别)/i.test(combined)) {
            const opt = matchOptionCode(target, [genderBit, genderBit === "\u7537" ? "male" : "female"], ctx);
            pushProposal({
              key: target.key,
              value: opt ? opt.code : genderBit,
              tier: "VERIFIED_FACT",
              derivationKind: "deterministic_rule",
              derivedFromKeys: [item.key],
              sourceEvidenceIds: claim.sourceEvidenceIds,
              sourceSummary: "\u8BC1\u4EF6\u53F7\u786E\u5B9A\u6027\u63A8\u5BFC",
              reason: "\u7531 18 \u4F4D\u8EAB\u4EFD\u8BC1\u53F7\u6821\u9A8C\u4F4D\u786E\u5B9A\u6027\u8BC6\u522B\u6027\u522B",
              confidenceBand: "high"
            });
          } else if (adminRegion && /(hometown|native_?place|domicile|household_?reg|birth_?place|id_?region|户籍|籍贯|出生地)/i.test(combined)) {
            const opt = matchOptionCode(target, [adminRegion, adminRegion.slice(0, 2)], ctx);
            pushProposal({
              key: target.key,
              value: opt ? opt.code : adminRegion,
              tier: "VERIFIED_FACT",
              derivationKind: "deterministic_rule",
              derivedFromKeys: [item.key],
              sourceEvidenceIds: claim.sourceEvidenceIds,
              sourceSummary: "\u8BC1\u4EF6\u53F7\u786E\u5B9A\u6027\u63A8\u5BFC",
              reason: `\u7531\u8EAB\u4EFD\u8BC1\u524D 6 \u4F4D\u884C\u653F\u533A\u5212\u7801\uFF08GB/T 2260\uFF09\u786E\u5B9A\u6027\u8BC6\u522B\uFF1A${adminRegion}`,
              confidenceBand: "high"
            });
          }
        }
      }
      const rawTxtForBin = String(ctx.rawText || "").trim();
      const hasExplicitBranchInText = /(?:支行|分行|营业部)/.test(rawTxtForBin);
      for (const item of items) {
        const claim = ctx.facts.get(item.key);
        if (!claim) continue;
        const isCardField = item.type === "bankCard" || /(bank_?card|card_?no|debit_?card|银行卡|储蓄卡|借记卡)/i.test(`${item.key} ${item.label || ""}`);
        if (!isCardField) continue;
        const bankName = lookupChinaBankByBin(String(claim.value || ""));
        if (!bankName) continue;
        for (const target of items) {
          if (target.key === item.key || hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key)) continue;
          if (isForbiddenInContext(target, ctx)) continue;
          const combined = `${target.key} ${target.label || ""}`;
          if (/(bank_?name|issuing_?bank|open_?bank|deposit_?bank|card_?bank|开户行|发卡行|所属银行|开户银行)/i.test(combined)) {
            const opt = matchOptionCode(target, [bankName, bankName.replace(/^中国/, "")], ctx);
            if (!opt && hasExplicitBranchInText) {
              const shortBank = bankName.replace(/^中国/, "");
              const escFull = bankName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              const escShort = shortBank.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              const branchMatch = rawTxtForBin.match(
                new RegExp(`((?:${escFull}|${escShort})[\\u4e00-\\u9fa5A-Za-z0-9]{1,18}(?:\u652F\u884C|\u5206\u884C|\u8425\u4E1A\u90E8))`)
              );
              if (branchMatch?.[1]) {
                pushProposal({
                  key: target.key,
                  value: branchMatch[1],
                  tier: "VERIFIED_FACT",
                  derivationKind: "direct_input",
                  derivedFromKeys: [item.key],
                  sourceEvidenceIds: claim.sourceEvidenceIds,
                  sourceSummary: "\u539F\u8BDD\u5B8C\u6574\u5F00\u6237\u652F\u884C",
                  reason: `\u539F\u8BDD\u660E\u786E\u63D0\u53CA\u5B8C\u6574\u5F00\u6237\u652F\u884C\u300C${branchMatch[1]}\u300D\uFF08\u4E0E\u94F6\u8054 BIN \u4E00\u81F4\uFF09`,
                  confidenceBand: "high"
                });
              } else {
                pushProposal({
                  key: target.key,
                  value: bankName,
                  tier: "DERIVED_HYPOTHESIS",
                  derivationKind: "deterministic_rule",
                  derivedFromKeys: [item.key],
                  sourceEvidenceIds: claim.sourceEvidenceIds,
                  sourceSummary: "\u94F6\u8054 BIN \u79BB\u7EBF\u8BC6\u522B",
                  reason: `\u7531\u94F6\u884C\u5361 BIN \u8BC6\u522B\u603B\u884C\u4E3A\u300C${bankName}\u300D\uFF0C\u539F\u8BDD\u542B\u5177\u4F53\u652F\u884C\u8BF7\u786E\u8BA4\u5B8C\u6574\u652F\u884C\u540D`,
                  confidenceBand: "medium"
                });
              }
              continue;
            }
            pushProposal({
              key: target.key,
              value: opt ? opt.code : bankName,
              tier: "VERIFIED_FACT",
              derivationKind: "deterministic_rule",
              derivedFromKeys: [item.key],
              sourceEvidenceIds: claim.sourceEvidenceIds,
              sourceSummary: "\u94F6\u8054 BIN \u79BB\u7EBF\u8BC6\u522B",
              reason: `\u7531\u94F6\u884C\u5361\u524D 6 \u4F4D BIN \u524D\u7F00\u79BB\u7EBF\u786E\u5B9A\u6027\u8BC6\u522B\u53D1\u5361\u884C\uFF1A${bankName}`,
              confidenceBand: "high"
            });
          }
        }
      }
      const rawTxt = String(ctx.rawText || "").trim();
      let usccParsed = null;
      let usccSourceKey;
      let usccEvidenceIds = ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [];
      for (const item of items) {
        if (item.type === "idcard" || item.type === "bankCard") continue;
        const claim = ctx.facts.get(item.key);
        if (!claim) continue;
        const parsed = parseUnifiedSocialCreditCode(String(claim.value || ""));
        if (parsed) {
          usccParsed = parsed;
          usccSourceKey = item.key;
          usccEvidenceIds = claim.sourceEvidenceIds;
          break;
        }
      }
      if (!usccParsed && rawTxt) {
        const inlineUscc = rawTxt.match(USCC_INLINE_RE);
        if (inlineUscc) {
          usccParsed = parseUnifiedSocialCreditCode(inlineUscc[1]);
        }
      }
      if (usccParsed) {
        if (usccParsed.region) {
          let hitExplicitReg = false;
          for (const target of items) {
            if (hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key)) continue;
            if (classifyFieldPolicy(target) === "forbidden") continue;
            const combined = `${target.key} ${target.label || ""}`;
            if (/(reg_?region|reg_?city|registered_?area|registered_?addr|注册地|登记地|注册城市)/i.test(combined)) {
              const opt = matchOptionCode(target, [usccParsed.region, usccParsed.region.slice(0, 2)], ctx);
              pushProposal({
                key: target.key,
                value: opt ? opt.code : usccParsed.region,
                tier: "VERIFIED_FACT",
                derivationKind: "deterministic_rule",
                derivedFromKeys: usccSourceKey ? [usccSourceKey] : void 0,
                sourceEvidenceIds: usccEvidenceIds,
                sourceSummary: "\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\u89E3\u6790",
                reason: `\u7531\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\uFF08GB 32100\uFF09\u7B2C 3-8 \u4F4D\u884C\u653F\u533A\u5212\u7801\u786E\u5B9A\u6027\u8BC6\u522B\u6CE8\u518C\u5730\uFF1A${usccParsed.region}`,
                confidenceBand: "high"
              });
              hitExplicitReg = true;
            }
          }
          if (!hitExplicitReg) {
            for (const addrItem of findItemsBySlot(ctx, "org.address")) {
              if (hasFactOrHypothesis(ctx, addrItem.key) || proposedKeys.has(addrItem.key)) continue;
              pushProposal({
                key: addrItem.key,
                value: usccParsed.region,
                tier: "DERIVED_HYPOTHESIS",
                derivationKind: "deterministic_rule",
                derivedFromKeys: usccSourceKey ? [usccSourceKey] : void 0,
                sourceEvidenceIds: usccEvidenceIds,
                sourceSummary: "\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\u89E3\u6790",
                reason: `\u7531\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\u767B\u8BB0\u673A\u5173\u533A\u5212\u7801\uFF08${usccParsed.regionCode}\uFF09\u63A8\u5BFC\u6CE8\u518C\u5730\uFF0C\u82E5\u5B9E\u9645\u529E\u516C\u5730\u4E0D\u540C\u53EF\u4FEE\u6539`,
                confidenceBand: "medium"
              });
            }
          }
        }
        for (const typeItem of findItemsBySlot(ctx, "org.type")) {
          if (hasFactOrHypothesis(ctx, typeItem.key) || proposedKeys.has(typeItem.key)) continue;
          const opt = matchOptionCode(typeItem, usccParsed.orgTypeKeywords);
          if (opt) {
            pushProposal({
              key: typeItem.key,
              value: opt.code,
              tier: usccParsed.deterministicOrgType ? "VERIFIED_FACT" : "DERIVED_HYPOTHESIS",
              derivationKind: "deterministic_rule",
              derivedFromKeys: usccSourceKey ? [usccSourceKey] : void 0,
              sourceEvidenceIds: usccEvidenceIds,
              sourceSummary: "\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\u89E3\u6790",
              reason: usccParsed.deterministicOrgType ? `\u7531\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\u524D\u7F00\u786E\u5B9A\u6027\u8BC6\u522B\u673A\u6784\u7C7B\u522B\uFF1A${usccParsed.entityCategory}` : `\u7531\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\u524D\u7F00\uFF0891 \u4F01\u4E1A\uFF09\u521D\u6B65\u5F52\u7C7B\uFF0C\u82E5\u5C5E\u56FD\u4F01/\u5916\u4F01\u53EF\u5207\u6362`,
              confidenceBand: usccParsed.deterministicOrgType ? "high" : "medium"
            });
          }
        }
      }
      const DET_SELF_CORRECTION_RE = /(?:不对|写错了|搞错了|看错了|念错了|换(?:成|我|回)?|改(?:成|为|回)|算了|不是|等等|一开始[\s\S]{0,20}现在|actually|wait\s+no|pushed\s+back|make\s+that|instead)/i;
      const detHasSelfCorrection = DET_SELF_CORRECTION_RE.test(rawTxt);
      if (rawTxt && !detHasSelfCorrection) {
        const explicitMarriage = rawTxt.match(/(?:^|[，,。\s、；;])(未婚|已婚|离异|丧偶)(?:$|[，,。\s、；;])/);
        if (explicitMarriage) {
          const word = explicitMarriage[1];
          for (const mItem of findItemsBySlot(ctx, "person.marriage")) {
            if (hasFactOrHypothesis(ctx, mItem.key) || proposedKeys.has(mItem.key)) continue;
            const opt = matchOptionCode(mItem, [word]);
            if (opt) {
              pushProposal({
                key: mItem.key,
                value: opt.code,
                tier: "VERIFIED_FACT",
                derivationKind: "direct_input",
                sourceEvidenceIds: ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [],
                sourceSummary: ctx.latestEvidence?.summary || "\u53E3\u8FF0/\u6587\u672C",
                reason: `\u539F\u6587\u660E\u786E\u63D0\u53CA\u300C${word}\u300D`,
                confidenceBand: "high"
              });
            }
          }
        }
        const ISSUING_PREFIX_RE = /(?:发证|签发|办证|受理|主管|审批|监管|登记|核发)$/;
        const THIRD_PARTY_SUBJECT_RE = /(?:爱人|配偶|老婆|媳妇|老公|妻子|丈夫|爸爸|妈妈|父亲|母亲|我爸|我妈|儿子|女儿|朋友|同事|联系人|(?:^|[^其])他|她)/;
        const BAD_ORG_FRAGMENT_RE = /(?:就是|我俩|几个|自己|我们|他们|一家|平时|目前|现在|这边|那里|开的)|^(?:银行|公司|单位)?[\u4e00-\u9fa5]{1,3}部$/;
        const NON_ORG_PLACE_RE = /^(?:北京市?|上海市?|深圳市?|广州市?|杭州市?|成都市?|南京市?|武汉市?|苏州市?|西安市?|重庆市?|天津市?|国内|国外|海外|本地|外地|家里|公司|单位|企业|工厂|老家|线上|远程|外包)$/;
        const ADMIN_REGION_ONLY_RE = /[省市区县镇乡]$/;
        const EXPLICIT_ORG_KEYWORD_RE = /(?:公司|集团|银行|分行|支行|医院|学校|学院|大学|中学|小学|政府|局|委|厅|院|所|厂|店|行|社|中心|事务所|科技|网络|电子|软件|传媒|实业|工程|投资|控股|地产|能源|汽车|航空|铁路|邮政|电信|移动|联通|基地|园区|大厦)/;
        const isPureAdminRegion = (cand) => ADMIN_REGION_ONLY_RE.test(cand) && !EXPLICIT_ORG_KEYWORD_RE.test(cand);
        const getClauseBefore = (idx) => {
          const rawBefore = rawTxt.slice(Math.max(0, idx - 18), idx);
          const lastSep = Math.max(
            rawBefore.lastIndexOf("\uFF0C"),
            rawBefore.lastIndexOf(","),
            rawBefore.lastIndexOf("\u3002"),
            rawBefore.lastIndexOf("\uFF1B"),
            rawBefore.lastIndexOf(";"),
            rawBefore.lastIndexOf("\u3001"),
            rawBefore.lastIndexOf("\n")
          );
          return lastSep >= 0 ? rawBefore.slice(lastSep + 1) : rawBefore;
        };
        let orgCandidate = "";
        const namedOrgMatches = [
          ...rawTxt.matchAll(/(?:单位|公司)(?:全称|名称)?(?:是|为|叫)\s*([\u4e00-\u9fa5A-Za-z0-9（）()·]{2,30}?)(?=[，,。\s、；;]|$)/g)
        ];
        for (const m of namedOrgMatches) {
          const cand = (m[1] || "").trim();
          const namedIdx = m.index ?? 0;
          const immediatePrefix = rawTxt.slice(Math.max(0, namedIdx - 4), namedIdx);
          if (ISSUING_PREFIX_RE.test(immediatePrefix)) continue;
          const clauseBefore = getClauseBefore(namedIdx);
          if (cand.length >= 2 && !THIRD_PARTY_SUBJECT_RE.test(clauseBefore) && !BAD_ORG_FRAGMENT_RE.test(cand) && !isGenericOrDescriptiveOrgName(cand) && !NON_ORG_PLACE_RE.test(cand) && !isPureAdminRegion(cand)) {
            orgCandidate = cand;
            break;
          }
        }
        if (!orgCandidate) {
          const explicitOrgMatches = [
            ...rawTxt.matchAll(
              /(?:在|就职于|任职于|供职于)([\u4e00-\u9fa5A-Za-z0-9（）()·]{2,24}?)(?:写代码|上班|工作|任职|就职|干活|实习|打工|做(?:研发|开发|设计|产品|运营|测试|市场|销售|财务|法务|人力|技术|工程|算法|管理|咨询)|当(?:工程师|程序员|设计师|老师|医生|顾问))/g
            )
          ];
          for (const m of explicitOrgMatches) {
            const cand = (m[1] || "").trim();
            const matchIdx = m.index ?? 0;
            const clauseBefore = getClauseBefore(matchIdx);
            if (cand.length >= 2 && !THIRD_PARTY_SUBJECT_RE.test(clauseBefore) && !BAD_ORG_FRAGMENT_RE.test(cand) && !isGenericOrDescriptiveOrgName(cand) && !NON_ORG_PLACE_RE.test(cand) && !isPureAdminRegion(cand)) {
              orgCandidate = cand;
              break;
            }
          }
        }
        if (orgCandidate.length >= 2 && sanitizeEntityForEnrichment(orgCandidate)) {
          for (const orgItem of findItemsBySlot(ctx, "org.name")) {
            if (hasFactOrHypothesis(ctx, orgItem.key) || proposedKeys.has(orgItem.key)) continue;
            pushProposal({
              key: orgItem.key,
              value: orgCandidate,
              tier: "VERIFIED_FACT",
              derivationKind: "direct_input",
              sourceEvidenceIds: ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [],
              sourceSummary: ctx.latestEvidence?.summary || "\u53E3\u8FF0/\u6587\u672C",
              reason: `\u539F\u8BDD\u660E\u786E\u63D0\u53CA\u5C31\u804C\u5355\u4F4D\u300C${orgCandidate}\u300D`,
              confidenceBand: "high"
            });
          }
        }
        const workYearMatch = rawTxt.match(/((?:19|20)\d{2})\s*年\s*(?:入职|开始工作|加入|参加工作|工作)/) || rawTxt.match(/(?:入职|开始工作)(?:于|年份[是为]?)\s*((?:19|20)\d{2})/);
        if (workYearMatch) {
          const yr = workYearMatch[1];
          for (const yItem of findItemsBySlot(ctx, "person.workStartYear")) {
            if (hasFactOrHypothesis(ctx, yItem.key) || proposedKeys.has(yItem.key)) continue;
            pushProposal({
              key: yItem.key,
              value: yr,
              tier: "VERIFIED_FACT",
              derivationKind: "direct_input",
              sourceEvidenceIds: ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [],
              sourceSummary: ctx.latestEvidence?.summary || "\u53E3\u8FF0/\u6587\u672C",
              reason: `\u539F\u8BDD\u660E\u786E\u63D0\u53CA ${yr} \u5E74\u5165\u804C`,
              confidenceBand: "high"
            });
          }
        }
      }
      return proposals;
    }
  };
}
function createSemanticCorrelationProvider() {
  return {
    id: "builtin:semantic_correlation",
    layer: "semantic_correlation",
    derive(ctx) {
      const proposals = [];
      const text = String(ctx.rawText || "").trim();
      const allItems = collectSchemaItems(ctx.schema);
      const latestEvIds = ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [];
      const eduFact = getFactOrHypothesisValue(ctx, "person.education");
      if (!eduFact && /(大学毕业|全日制本科|本科毕业|念完大学)/.test(text)) {
        for (const item of findItemsBySlot(ctx, "person.education")) {
          if (hasFactOrHypothesis(ctx, item.key)) continue;
          const opt = matchOptionCode(item, ["\u5927\u5B66\u672C\u79D1", "\u672C\u79D1", "bachelor"]);
          if (opt) {
            proposals.push({
              key: item.key,
              value: opt.code,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              sourceEvidenceIds: latestEvIds,
              sourceSummary: "\u5E38\u8BC6\u5173\u8054\u63A8\u6F14",
              reason: "\u7531\u300C\u5927\u5B66\u6BD5\u4E1A\u300D\u63A8\u6D4B\u901A\u5E38\u4E3A\u5927\u5B66\u672C\u79D1\u5B66\u5386",
              confidenceBand: "high"
            });
          }
        }
      }
      const eduSignal = eduFact?.display || (proposals.find(
        (p) => inferSemanticSlot(allItems.find((i) => i.key === p.key), { policyResolver: ctx.policyResolver }) === "person.education"
      ) ? "\u5927\u5B66\u672C\u79D1" : "") || text;
      for (const degItem of findItemsBySlot(ctx, "person.degree")) {
        if (hasFactOrHypothesis(ctx, degItem.key)) continue;
        let targetDeg = null;
        let reason = "";
        if (/(博士)/.test(eduSignal)) {
          targetDeg = ["\u535A\u58EB", "doctor", "phd"];
          reason = "\u7531\u300C\u535A\u58EB\u300D\u5B66\u5386\u63A8\u6D4B\u6700\u9AD8\u5B66\u4F4D\u4E3A\u535A\u58EB";
        } else if (/(硕士|研究生)/.test(eduSignal)) {
          targetDeg = ["\u7855\u58EB", "master"];
          reason = "\u7531\u300C\u7814\u7A76\u751F/\u7855\u58EB\u300D\u63A8\u6D4B\u6700\u9AD8\u5B66\u4F4D\u4E3A\u7855\u58EB";
        } else if (/(本科|大学毕业)/.test(eduSignal)) {
          targetDeg = ["\u5B66\u58EB", "bachelor"];
          reason = "\u7531\u300C\u5927\u5B66\u672C\u79D1\u300D\u63A8\u6D4B\u901A\u5E38\u5BF9\u5E94\u5B66\u58EB\u5B66\u4F4D";
        } else if (/(大专|专科|高中|中专|初中)/.test(eduSignal)) {
          targetDeg = ["\u65E0\u5B66\u4F4D", "\u65E0", "none"];
          reason = "\u7531\u5B66\u5386\u5C42\u6B21\u63A8\u6D4B\u65E0\u5B66\u4F4D";
        }
        if (targetDeg) {
          const opt = matchOptionCode(degItem, targetDeg);
          if (opt) {
            proposals.push({
              key: degItem.key,
              value: opt.code,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              derivedFromKeys: eduFact ? [eduFact.key] : void 0,
              sourceEvidenceIds: latestEvIds,
              sourceSummary: "\u5E38\u8BC6\u5173\u8054\u63A8\u6F14",
              reason,
              confidenceBand: "medium"
            });
          }
        }
      }
      const hasSpouseMention = /(我老婆|我媳妇|我老公|我爱人|我配偶|刚结婚|登记结婚|领证)/.test(text);
      const hasParentMention = /(我爸|我妈|我父亲|我母亲|老爸|老妈)/.test(text);
      if (hasSpouseMention) {
        for (const mItem of findItemsBySlot(ctx, "person.marriage")) {
          if (hasFactOrHypothesis(ctx, mItem.key)) continue;
          const opt = matchOptionCode(mItem, ["\u5DF2\u5A5A", "married"]);
          if (opt) {
            proposals.push({
              key: mItem.key,
              value: opt.code,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              sourceEvidenceIds: latestEvIds,
              sourceSummary: "\u5E38\u8BC6\u5173\u8054\u63A8\u6F14",
              reason: "\u7531\u53E3\u8FF0\u4E2D\u63D0\u53CA\u914D\u5076/\u7ED3\u5A5A\u63A8\u6D4B\u5A5A\u59FB\u72B6\u51B5\u4E3A\u5DF2\u5A5A",
              confidenceBand: "high"
            });
          }
        }
        const emgRelItems = findItemsBySlot(ctx, "emergency.relation");
        if (emgRelItems.length === 1) {
          const rItem = emgRelItems[0];
          if (!hasFactOrHypothesis(ctx, rItem.key)) {
            const opt = matchOptionCode(rItem, ["\u592B\u59BB", "\u914D\u5076", "spouse"]);
            if (opt) {
              proposals.push({
                key: rItem.key,
                value: opt.code,
                tier: "DERIVED_HYPOTHESIS",
                derivationKind: "semantic_inference",
                sourceEvidenceIds: latestEvIds,
                sourceSummary: "\u5E38\u8BC6\u5173\u8054\u63A8\u6F14",
                reason: "\u7531\u63D0\u53CA\u7231\u4EBA/\u914D\u5076\u63A8\u6D4B\u7D27\u6025\u8054\u7CFB\u4EBA\u5173\u7CFB\u4E3A\u592B\u59BB",
                confidenceBand: "high"
              });
            }
          }
        }
      } else if (hasParentMention) {
        const emgRelItems = findItemsBySlot(ctx, "emergency.relation");
        if (emgRelItems.length === 1) {
          const rItem = emgRelItems[0];
          if (!hasFactOrHypothesis(ctx, rItem.key)) {
            const opt = matchOptionCode(rItem, ["\u7236\u6BCD", "parent"]);
            if (opt) {
              proposals.push({
                key: rItem.key,
                value: opt.code,
                tier: "DERIVED_HYPOTHESIS",
                derivationKind: "semantic_inference",
                sourceEvidenceIds: latestEvIds,
                sourceSummary: "\u5E38\u8BC6\u5173\u8054\u63A8\u6F14",
                reason: "\u7531\u53E3\u8FF0\u300C\u6211\u7238/\u6211\u5988\u300D\u63A8\u6D4B\u7D27\u6025\u8054\u7CFB\u4EBA\u5173\u7CFB\u4E3A\u7236\u6BCD",
                confidenceBand: "high"
              });
            }
          }
        }
      }
      if (/(写代码|程序员|开发工程师|软件工程|研发|算法|工程师|架构师|后端|前端)/.test(text)) {
        for (const wItem of findItemsBySlot(ctx, "person.workStatus")) {
          if (hasFactOrHypothesis(ctx, wItem.key)) continue;
          const opt = matchOptionCode(wItem, ["\u4E13\u4E1A\u6280\u672F\u4EBA\u5458", "\u5728\u804C\u5458\u5DE5", "\u4F01\u4E1A\u804C\u5458"]);
          if (opt) {
            proposals.push({
              key: wItem.key,
              value: opt.code,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              sourceEvidenceIds: latestEvIds,
              sourceSummary: "\u5E38\u8BC6\u5173\u8054\u63A8\u6F14",
              reason: "\u7531\u300C\u5199\u4EE3\u7801/\u7814\u53D1\u5DE5\u7A0B\u5E08\u300D\u63A8\u6D4B\u5C31\u4E1A\u72B6\u51B5\u4E3A\u4E13\u4E1A\u6280\u672F\u4EBA\u5458",
              confidenceBand: "medium"
            });
          }
        }
      } else if (/(自由职业|自己开店|个体户|创业单干)/.test(text)) {
        for (const wItem of findItemsBySlot(ctx, "person.workStatus")) {
          if (hasFactOrHypothesis(ctx, wItem.key)) continue;
          const opt = matchOptionCode(wItem, ["\u81EA\u7531\u804C\u4E1A/\u4E2A\u4F53", "\u81EA\u7531\u804C\u4E1A", "\u4E2A\u4F53"]);
          if (opt) {
            proposals.push({
              key: wItem.key,
              value: opt.code,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              sourceEvidenceIds: latestEvIds,
              sourceSummary: "\u5E38\u8BC6\u5173\u8054\u63A8\u6F14",
              reason: "\u7531\u53E3\u8FF0\u63A8\u6D4B\u5C31\u4E1A\u72B6\u51B5\u4E3A\u81EA\u7531\u804C\u4E1A/\u4E2A\u4F53",
              confidenceBand: "medium"
            });
          }
        }
      }
      const wantsInvoice = /(开票|开发票|公司报销|公司抬头)/.test(text);
      if (wantsInvoice) {
        const needInvItem = allItems.find((i) => /need_?invoice|是否.*发票/i.test(`${i.key} ${i.label || ""}`));
        if (needInvItem && !hasFactOrHypothesis(ctx, needInvItem.key)) {
          proposals.push({
            key: needInvItem.key,
            value: needInvItem.type === "switch" ? true : "true",
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "semantic_inference",
            sourceEvidenceIds: latestEvIds,
            sourceSummary: "\u610F\u56FE\u5173\u8054\u63A8\u6F14",
            reason: "\u60A8\u63D0\u5230\u9700\u8981\u5F00\u7968/\u516C\u53F8\u62A5\u9500\uFF0C\u5DF2\u4E3A\u60A8\u5F00\u542F\u7535\u5B50\u53D1\u7968",
            confidenceBand: "high"
          });
        }
        const titleItem = allItems.find((i) => /invoice_?title|发票抬头/i.test(`${i.key} ${i.label || ""}`));
        const orgName = getFactOrHypothesisValue(ctx, "org.name")?.display || String(ctx.profileVault?.snapshot().slots["org.name"]?.displayLabel || ctx.profileVault?.snapshot().slots["org.name"]?.value || "");
        if (titleItem && orgName && !hasFactOrHypothesis(ctx, titleItem.key)) {
          proposals.push({
            key: titleItem.key,
            value: orgName,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "semantic_inference",
            sourceEvidenceIds: latestEvIds,
            sourceSummary: "\u6863\u6848\u5173\u8054\u63A8\u6F14",
            reason: `\u5DF2\u7528\u6863\u6848/\u4E0A\u6587\u4E2D\u7684\u516C\u53F8\u540D\u300C${orgName}\u300D\u9884\u586B\u53D1\u7968\u62AC\u5934`,
            confidenceBand: "medium"
          });
        }
      }
      const orgAddr = getFactOrHypothesisValue(ctx, "org.address");
      if (orgAddr) {
        const cityMatch = orgAddr.display.match(/(北京市|上海市|深圳市|广州市|杭州市|成都市|南京市|武汉市|苏州市|西安市|重庆市|天津市|深圳|北京|上海|广州|杭州|成都|南京|武汉|苏州|西安)/);
        if (cityMatch) {
          const cityName = cityMatch[1].endsWith("\u5E02") ? cityMatch[1] : `${cityMatch[1]}\u5E02`;
          for (const cityItem of findItemsBySlot(ctx, "person.city")) {
            if (hasFactOrHypothesis(ctx, cityItem.key)) continue;
            proposals.push({
              key: cityItem.key,
              value: cityName,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              derivedFromKeys: [orgAddr.key],
              sourceSummary: "\u5F31\u5173\u8054\u5EFA\u8BAE",
              reason: `\u6839\u636E\u5DE5\u4F5C\u5355\u4F4D\u6240\u5728\u5730\uFF08${orgAddr.display}\uFF09\u5F31\u63A8\u6D4B\uFF0C\u8DE8\u57CE\u5C45\u4F4F\u53EF\u5FFD\u7565`,
              confidenceBand: "low"
            });
          }
          const personAddrSlots = findItemsBySlot(ctx, "person.address");
          const hasExplicitHomeCue = /(?:住在|租在|合租|现居|家住|居住地|居住地址)/.test(text);
          if (findItemsBySlot(ctx, "person.city").length === 0 && personAddrSlots.length === 1 && !hasExplicitHomeCue) {
            for (const addrItem of personAddrSlots) {
              if (hasFactOrHypothesis(ctx, addrItem.key)) continue;
              proposals.push({
                key: addrItem.key,
                value: orgAddr.display,
                tier: "DERIVED_HYPOTHESIS",
                derivationKind: "semantic_inference",
                derivedFromKeys: [orgAddr.key],
                sourceSummary: "\u5F31\u5173\u8054\u5EFA\u8BAE",
                reason: "\u7531\u5DE5\u4F5C\u5355\u4F4D\u6240\u5728\u5730\u63A8\u6D4B\u540C\u57CE\u5C45\u4F4F\uFF08\u82E5\u4F4F\u5728\u4E0D\u540C\u533A\u8BF7\u76F4\u63A5\u624B\u586B\uFF09",
                confidenceBand: "low"
              });
            }
          }
        }
      }
      return proposals;
    }
  };
}
var DEFAULT_ENTITY_KNOWLEDGE = [
  {
    aliases: ["\u817E\u8BAF", "\u817E\u8BAF\u79D1\u6280", "\u6DF1\u5733\u5E02\u817E\u8BAF\u8BA1\u7B97\u673A\u7CFB\u7EDF\u6709\u9650\u516C\u53F8", "tencent"],
    canonicalName: "\u6DF1\u5733\u5E02\u817E\u8BAF\u8BA1\u7B97\u673A\u7CFB\u7EDF\u6709\u9650\u516C\u53F8",
    address: "\u5E7F\u4E1C\u7701\u6DF1\u5733\u5E02\u5357\u5C71\u533A\u79D1\u6280\u56ED",
    orgTypeKeywords: ["\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A", "\u79C1\u8425\u4F01\u4E1A", "\u6C11\u8425"],
    sourceTag: "\u4F01\u4E1A\u4FE1\u606F\u5E93\u68C0\u7D22"
  },
  {
    aliases: ["\u534E\u4E3A", "\u534E\u4E3A\u6280\u672F", "\u534E\u4E3A\u6280\u672F\u6709\u9650\u516C\u53F8", "huawei"],
    canonicalName: "\u534E\u4E3A\u6280\u672F\u6709\u9650\u516C\u53F8",
    address: "\u5E7F\u4E1C\u7701\u6DF1\u5733\u5E02\u9F99\u5C97\u533A\u5742\u7530\u534E\u4E3A\u57FA\u5730",
    orgTypeKeywords: ["\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A", "\u79C1\u8425\u4F01\u4E1A", "\u6C11\u8425"],
    sourceTag: "\u4F01\u4E1A\u4FE1\u606F\u5E93\u68C0\u7D22"
  },
  {
    aliases: ["\u963F\u91CC\u5DF4\u5DF4", "\u963F\u91CC", "alibaba"],
    canonicalName: "\u963F\u91CC\u5DF4\u5DF4\uFF08\u4E2D\u56FD\uFF09\u6709\u9650\u516C\u53F8",
    address: "\u6D59\u6C5F\u7701\u676D\u5DDE\u5E02\u4F59\u676D\u533A\u6587\u4E00\u897F\u8DEF",
    orgTypeKeywords: ["\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A", "\u79C1\u8425\u4F01\u4E1A", "\u6C11\u8425"],
    sourceTag: "\u4F01\u4E1A\u4FE1\u606F\u5E93\u68C0\u7D22"
  },
  {
    aliases: ["\u5B57\u8282\u8DF3\u52A8", "\u5B57\u8282", "bytedance"],
    canonicalName: "\u5317\u4EAC\u5B57\u8282\u8DF3\u52A8\u79D1\u6280\u6709\u9650\u516C\u53F8",
    address: "\u5317\u4EAC\u5E02\u6D77\u6DC0\u533A\u77E5\u6625\u8DEF",
    orgTypeKeywords: ["\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A", "\u79C1\u8425\u4F01\u4E1A", "\u6C11\u8425"],
    sourceTag: "\u4F01\u4E1A\u4FE1\u606F\u5E93\u68C0\u7D22"
  },
  {
    aliases: ["\u661F\u6CB3\u79D1\u6280", "\u661F\u6CB3\u79D1\u6280\u6709\u9650\u516C\u53F8", "\u661F\u6CB3\u521B\u65B0\u5B9E\u9A8C\u5BA4"],
    canonicalName: "\u661F\u6CB3\u79D1\u6280\u6709\u9650\u516C\u53F8",
    address: "\u5E7F\u4E1C\u7701\u6DF1\u5733\u5E02\u5357\u5C71\u533A\u79D1\u6280\u56ED\u5357\u533A",
    orgTypeKeywords: ["\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A", "\u79C1\u8425\u4F01\u4E1A", "\u6C11\u8425"],
    sourceTag: "\u4F01\u4E1A\u4FE1\u606F\u5E93\u68C0\u7D22"
  }
];
function createLocalEntityEnrichmentProvider(entries = DEFAULT_ENTITY_KNOWLEDGE) {
  return {
    id: "builtin:local_entity_enrichment",
    layer: "entity_enrichment",
    timeoutMs: 3e3,
    derive(ctx) {
      const proposals = [];
      const org = getFactOrHypothesisValue(ctx, "org.name");
      if (!org) return proposals;
      const safeQuery = sanitizeEntityForEnrichment(org.display);
      if (!safeQuery) return proposals;
      const normQ = normalizeMatch(safeQuery);
      const hit = entries.find(
        (e) => e.aliases.some((a) => {
          const na = normalizeMatch(a);
          return na === normQ || normQ.includes(na) || na.includes(normQ);
        })
      );
      if (!hit) return proposals;
      const hasExplicitOfficeLandmark = /(?:科学园|产业园|软件园|写字楼|办公|大厦|广场|大街|路\d)/.test(String(ctx.rawText || ""));
      if (!hasExplicitOfficeLandmark) {
        for (const addrItem of findItemsBySlot(ctx, "org.address")) {
          if (hasFactOrHypothesis(ctx, addrItem.key)) continue;
          proposals.push({
            key: addrItem.key,
            value: hit.address,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "entity_enrichment",
            derivedFromKeys: [org.key],
            sourceSummary: hit.sourceTag,
            reason: `\u6839\u636E\u5355\u4F4D\u300C${org.display}\u300D\u5339\u914D\u5230\u529E\u516C\u6240\u5728\u5730`,
            confidenceBand: "medium"
          });
        }
      }
      for (const typeItem of findItemsBySlot(ctx, "org.type")) {
        if (hasFactOrHypothesis(ctx, typeItem.key)) continue;
        const opt = matchOptionCode(typeItem, hit.orgTypeKeywords);
        if (opt) {
          proposals.push({
            key: typeItem.key,
            value: opt.code,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "entity_enrichment",
            derivedFromKeys: [org.key],
            sourceSummary: hit.sourceTag,
            reason: `\u6839\u636E\u5355\u4F4D\u300C${org.display}\u300D\u4E3B\u4F53\u5C5E\u6027\u63A8\u6D4B\u5355\u4F4D\u6027\u8D28`,
            confidenceBand: "medium"
          });
        }
      }
      return proposals;
    }
  };
}
function extractVerbatimWave0Facts(ctx) {
  const rawTxt = String(ctx.rawText || "").trim();
  if (!rawTxt) return [];
  const items = collectSchemaItems(ctx.schema);
  const proposals = [];
  const seen = /* @__PURE__ */ new Set();
  const evIds = ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [];
  const srcSummary = ctx.latestEvidence?.summary || "\u53E3\u8FF0/\u6587\u672C";
  const SELF_CORRECTION_RE = /(?:不对|写错了|搞错了|看错了|念错了|换(?:成|我|回)?|改(?:成|为|回)|算了|不是|等等|一开始[\s\S]{0,20}现在|actually|wait\s+no|pushed\s+back|make\s+that|instead)/i;
  const hasSelfCorrection = SELF_CORRECTION_RE.test(rawTxt);
  const push = (key, value, reason) => {
    if (seen.has(key) || hasFactOrHypothesis(ctx, key)) return;
    seen.add(key);
    proposals.push({
      key,
      value,
      tier: "VERIFIED_FACT",
      derivationKind: "direct_input",
      sourceEvidenceIds: evIds,
      sourceSummary: srcSummary,
      reason,
      confidenceBand: "high"
    });
  };
  const nameTargets = findItemsBySlot(ctx, "person.name");
  if (!hasSelfCorrection && nameTargets.length === 1) {
    const nameMatch = rawTxt.match(/(?:我叫|本人叫|姓名(?:是|为)?|名字(?:叫|是)?)([\u4e00-\u9fa5·]{2,4})(?=[，,。\s、；;]|$)/);
    if (nameMatch?.[1]) {
      const mIdx = nameMatch.index ?? 0;
      const clauseStart = Math.max(
        rawTxt.lastIndexOf("\uFF0C", mIdx),
        rawTxt.lastIndexOf(",", mIdx),
        rawTxt.lastIndexOf("\u3002", mIdx),
        rawTxt.lastIndexOf("\uFF1B", mIdx),
        rawTxt.lastIndexOf(";", mIdx),
        rawTxt.lastIndexOf("\n", mIdx)
      );
      const clausePrefix = rawTxt.slice(clauseStart + 1, mIdx + nameMatch[0].length);
      const isDelegatedSignClause = /(?:签上(?:我的)?名(?:字)?|帮我签|替我签|代签|代为签)/.test(clausePrefix);
      if (!isDelegatedSignClause) {
        push(nameTargets[0].key, nameMatch[1], `\u539F\u8BDD\uFF1A\u201C${nameMatch[0]}\u201D`);
      }
    }
  }
  const emailTargets = findItemsBySlot(ctx, "contact.email");
  if (emailTargets.length === 1) {
    const emailMatches = [...rawTxt.matchAll(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g)];
    if (emailMatches.length === 1 || emailMatches.length > 1 && hasSelfCorrection) {
      const picked = emailMatches[emailMatches.length - 1][1];
      push(emailTargets[0].key, picked, `\u539F\u8BDD\uFF1A\u201C${picked}\u201D`);
    }
  }
  if (!hasSelfCorrection) {
    const mobileMatches = [...rawTxt.matchAll(/(?:^|[^+\d])(\+[1-9]\d{7,14}|1[3-9]\d{9})(?!\d)/g)];
    let selfMobile = null;
    let emgMobile = null;
    const EMG_CTX_RE = /(?:她|他|老婆|媳妇|老公|配偶|爱人|我妈|我爸|母亲|父亲|紧急|联系人)/;
    for (const m of mobileMatches) {
      const matchedPhone = m[1];
      if (!matchedPhone) continue;
      const matchOffset = (m.index ?? 0) + m[0].indexOf(matchedPhone);
      const rawBefore = rawTxt.slice(Math.max(0, matchOffset - 18), matchOffset);
      const lastSep = Math.max(
        rawBefore.lastIndexOf("\uFF0C"),
        rawBefore.lastIndexOf(","),
        rawBefore.lastIndexOf("\u3002"),
        rawBefore.lastIndexOf("\uFF1B"),
        rawBefore.lastIndexOf(";"),
        rawBefore.lastIndexOf("\u3001"),
        rawBefore.lastIndexOf("\n")
      );
      const clauseBefore = lastSep >= 0 ? rawBefore.slice(lastSep + 1) : rawBefore;
      const SELF_PHONE_CUE_RE = /(?:本人|我的|我自己|我手机|我电话|my\s+(?:phone|mobile))/i;
      const BARE_PHONE_LABEL_RE = /^\s*(?:手机号?|电话号码?|联系电话|手机号码|号码|tel|phone|mobile)?\s*[：:是为]?\s*$/i;
      const isEmergencyPhoneCtx = !SELF_PHONE_CUE_RE.test(clauseBefore) && (EMG_CTX_RE.test(clauseBefore) || EMG_CTX_RE.test(rawBefore) && BARE_PHONE_LABEL_RE.test(clauseBefore));
      if (isEmergencyPhoneCtx && !emgMobile) {
        emgMobile = matchedPhone;
      } else if (!selfMobile) {
        selfMobile = matchedPhone;
      } else if (!emgMobile) {
        emgMobile = matchedPhone;
      }
    }
    const phoneTargets = findItemsBySlot(ctx, "contact.phone");
    if (selfMobile && phoneTargets.length === 1) {
      push(phoneTargets[0].key, selfMobile, `\u539F\u8BDD\uFF1A\u201C${selfMobile}\u201D`);
    }
    const emgPhoneTargets = findItemsBySlot(ctx, "emergency.phone");
    if (emgMobile && emgPhoneTargets.length === 1) {
      push(emgPhoneTargets[0].key, emgMobile, `\u539F\u8BDD\uFF1A\u201C${emgMobile}\u201D`);
    }
    const emgNameTargets = findItemsBySlot(ctx, "emergency.name");
    if (emgNameTargets.length === 1) {
      const emgNameMatch = rawTxt.match(
        /(?:我老婆|我媳妇|我老公|我爱人|我配偶|我妈|我爸|我母亲|我父亲|紧急联系人|联系人)(?:可以)?(?:填|写|留|找|是|叫|为|：|:)?\s*([\u4e00-\u9fa5]{2,3}?)(?=(?:领证|登记|结婚|手机|电话|号码|的)|[，,。\s、；;]|$)/
      );
      const NOT_PERSON_NAME_RE = /(?:领证|结婚|登记|毕业|手机|电话|工作|上班|出差|生病|住院|在家|住在|租房|买房|没有|不填|一起|刚刚|刚才|正在|已经|还在|马上|都是|也是)|[他她它我你您吧呢啊呀哦哪这那的]/;
      if (emgNameMatch?.[1] && !NOT_PERSON_NAME_RE.test(emgNameMatch[1])) {
        push(emgNameTargets[0].key, emgNameMatch[1], `\u539F\u8BDD\uFF1A\u201C${emgNameMatch[0]}\u201D`);
      }
    }
  }
  const idMatch = rawTxt.match(/(?:^|\D)([1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx])(?![\dXx])/);
  if (idMatch?.[1]) {
    for (const it of items) {
      if (it.type === "idcard" || /(id_?card|cert_?no|身份证)/i.test(`${it.key} ${it.label || ""}`)) {
        push(it.key, idMatch[1].toUpperCase(), `\u539F\u8BDD\uFF1A\u201C${idMatch[1]}\u201D`);
      }
    }
  }
  const cardMatch = rawTxt.match(/(?:^|\D)(62\d{14,17})(?!\d)/);
  if (cardMatch?.[1]) {
    for (const it of items) {
      if (it.type === "bankCard" || /(bank_?card|银行卡)/i.test(`${it.key} ${it.label || ""}`)) {
        push(it.key, cardMatch[1], `\u539F\u8BDD\uFF1A\u201C${cardMatch[1]}\u201D`);
      }
    }
  }
  if (!hasSelfCorrection) {
    for (const hItem of findItemsBySlot(ctx, "person.housing")) {
      const opts = resolveSliceFieldOptions(hItem, ctx.dictionaryBundle, ctx.runtimeFields?.[hItem.key]) || [];
      for (const o of opts) {
        const kws = [o.name, ...o.name.split(/[/／、]+/).filter((s) => s.length >= 2)];
        const hitKw = kws.find((kw) => rawTxt.includes(kw));
        if (hitKw) {
          push(hItem.key, o.code, `\u539F\u8BDD\uFF1A\u201C${hitKw}\u201D`);
          break;
        }
      }
    }
    const spokenAddr = extractSpokenAddressMention(rawTxt);
    if (spokenAddr) {
      const norm = normalizeChinaAddress(spokenAddr);
      const cityTargets = findItemsBySlot(ctx, "person.city");
      if (norm.city && cityTargets.length === 1) {
        push(cityTargets[0].key, norm.city, `\u539F\u8BDD\uFF1A\u201C${spokenAddr}\u201D`);
      }
      const addrTargets = findItemsBySlot(ctx, "person.address");
      if (addrTargets.length === 1) {
        const aItem = addrTargets[0];
        const addrPolicy = classifyFieldPolicy(aItem, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
          runtimeField: ctx.runtimeFields?.[aItem.key],
          policyResolver: ctx.policyResolver,
          schema: ctx.schema
        });
        if (norm.granularity === "street_detail") {
          if (addrPolicy === "mention_only" && norm.changed) {
            if (!seen.has(aItem.key) && !hasFactOrHypothesis(ctx, aItem.key)) {
              seen.add(aItem.key);
              proposals.push({
                key: aItem.key,
                value: norm.normalized,
                tier: "DERIVED_HYPOTHESIS",
                derivationKind: "deterministic_rule",
                sourceEvidenceIds: evIds,
                sourceSummary: "\u7701\u5E02\u533A\u5730\u5740\u89E3\u6790",
                reason: `\u539F\u8BDD\uFF1A\u201C${spokenAddr}\u201D \xB7 \u5DF2\u63A8\u6F14\u8865\u5168\u6807\u51C6\u7701\u5E02\u524D\u7F00\uFF0C\u8BF7\u786E\u8BA4\u5730\u5740\u9009\u62E9\u5668`,
                confidenceBand: "medium"
              });
            }
          } else {
            push(
              aItem.key,
              norm.normalized,
              norm.changed ? `\u539F\u8BDD\uFF1A\u201C${spokenAddr}\u201D \xB7 \u5DF2\u81EA\u52A8\u8865\u5168\u6807\u51C6\u7701\u5E02` : `\u539F\u8BDD\uFF1A\u201C${spokenAddr}\u201D`
            );
          }
        } else if (norm.granularity === "landmark" && !seen.has(aItem.key) && !hasFactOrHypothesis(ctx, aItem.key)) {
          seen.add(aItem.key);
          proposals.push({
            key: aItem.key,
            value: norm.normalized,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "deterministic_rule",
            sourceEvidenceIds: evIds,
            sourceSummary: "\u7701\u5E02\u533A\u5730\u5740\u89E3\u6790",
            reason: norm.district ? `\u5DF2\u6309\u300C${spokenAddr}\u300D\u8865\u5168\u6807\u51C6\u7701\u5E02\u533A\uFF0C\u8BF7\u786E\u8BA4\u6216\u8865\u5145\u697C\u680B\u95E8\u724C` : `\u5DF2\u6309\u300C${spokenAddr}\u300D\u8865\u5168\u7701\u5E02\u524D\u7F00\uFF0C\u6B63\u5728\u68C0\u7D22\u6240\u5C5E\u533A\u53BF\u2026`,
            confidenceBand: norm.district ? "high" : "medium"
          });
        }
      }
    }
    for (const it of items) {
      const itPolicy = classifyFieldPolicy(it, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
        runtimeField: ctx.runtimeFields?.[it.key],
        policyResolver: ctx.policyResolver,
        schema: ctx.schema
      });
      if (itPolicy === "forbidden" || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key)) continue;
      const combined = `${it.key} ${it.label || ""}`;
      if (/(ticket|票种)/i.test(combined)) {
        const kw = /(VIP|贵宾)/i.test(rawTxt) ? ["VIP", "\u8D35\u5BBE"] : /学生票/.test(rawTxt) ? ["\u5B66\u751F\u7968", "\u5B66\u751F"] : /标准票/.test(rawTxt) ? ["\u6807\u51C6\u7968", "\u6807\u51C6"] : null;
        if (kw) {
          const opt = matchOptionCode(it, kw);
          if (opt) push(it.key, opt.code, `\u539F\u8BDD\u63D0\u53CA\u300C${kw[0]}\u300D`);
        }
      } else if (/(score|nps|rating|评分|打分)/i.test(combined) && (it.type === "stepper" || it.type === "slider" || it.type === "rate" || it.type === "number")) {
        const m = rawTxt.match(/(?:给|打|评)\s*(\d{1,2})\s*分/);
        if (m?.[1]) {
          const num = Number(m[1]);
          if (Number.isFinite(num)) push(it.key, num, `\u539F\u8BDD\uFF1A\u201C${m[0]}\u201D`);
        }
      }
    }
    const hasAdditiveCue = /(?:带\s*[一二两俩三四五六七八九十\d]+\s*(?:个|位|名)|另外|还有|加上|一起)/.test(rawTxt);
    const allCountMatches = [...rawTxt.matchAll(/(?:买|要|订)?\s*([一二两俩三四五六七八九十\d]+)\s*(张|位|名|个人|人)/g)];
    if (!hasAdditiveCue && allCountMatches.length === 1 && allCountMatches[0]?.[1]) {
      const num = parseSimpleNumber(allCountMatches[0][1]);
      const unit = allCountMatches[0][2] || "";
      if (num !== null) {
        const isTicketUnit = unit === "\u5F20";
        const singleCountTargets = items.filter((it) => {
          if (it.type !== "stepper" && it.type !== "number") return false;
          const itPolicy = classifyFieldPolicy(it, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
            runtimeField: ctx.runtimeFields?.[it.key],
            policyResolver: ctx.policyResolver,
            schema: ctx.schema
          });
          if (itPolicy === "forbidden" || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key)) return false;
          const combined = `${it.key} ${it.label || ""}`;
          if (isTicketUnit) {
            return /(?:ticket|sheet|pass|张数|票)/i.test(combined);
          }
          return (/(?:attendee|traveler|traveller|guest|people|person|seat|team_?size|人数|同行|参会)/i.test(combined) || /(?:count|quantity|数量)/i.test(combined)) && !/(?:room|night|day|item|room_?count|房间|间数|天数)/i.test(combined);
        });
        if (singleCountTargets.length === 1) {
          push(singleCountTargets[0].key, num, `\u539F\u8BDD\uFF1A\u201C${allCountMatches[0][0].trim()}\u201D`);
        }
      }
    }
  }
  const totalCountMatches = [
    ...rawTxt.matchAll(/(?:一共|总共|合计|共)\s*(?:算|有)?\s*([一二两俩三四五六七八九十\d]+)\s*(张|位|名|个人|人)/g)
  ];
  if (totalCountMatches.length > 0) {
    const lastTotal = totalCountMatches[totalCountMatches.length - 1];
    const totalNum = lastTotal?.[1] ? parseSimpleNumber(lastTotal[1]) : null;
    const totalUnit = lastTotal?.[2] || "";
    if (totalNum !== null) {
      const isTicketUnit = totalUnit === "\u5F20";
      const candidateTargets = items.filter((it) => {
        if (it.type !== "stepper" && it.type !== "number") return false;
        const itPolicy = classifyFieldPolicy(it, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
          runtimeField: ctx.runtimeFields?.[it.key],
          policyResolver: ctx.policyResolver,
          schema: ctx.schema
        });
        if (itPolicy === "forbidden" || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key)) return false;
        const combined = `${it.key} ${it.label || ""}`;
        if (isTicketUnit) {
          return /(?:ticket|sheet|pass|张数|票)/i.test(combined);
        }
        return /(?:attendee|traveler|traveller|guest|people|person|seat|team_?size|人数|同行|参会)/i.test(combined) && !/(?:room|night|day|房间|间数|天数)/i.test(combined);
      });
      if (candidateTargets.length === 1) {
        push(candidateTargets[0].key, totalNum, `\u539F\u8BDD\uFF1A\u201C${lastTotal[0].trim()}\u201D`);
      }
    }
  }
  return proposals;
}
function buildEnrichmentRequests(ctx) {
  const requests = [];
  const org = getFactOrHypothesisValue(ctx, "org.name");
  if (!org) return requests;
  const safeEntity = sanitizeEntityForEnrichment(org.display);
  if (!safeEntity) return requests;
  const missingGeoTargets = findItemsBySlot(ctx, "org.address").filter((i) => !hasFactOrHypothesis(ctx, i.key)).map((i) => i.key);
  const missingRegTargets = findItemsBySlot(ctx, "org.type").filter((i) => !hasFactOrHypothesis(ctx, i.key)).map((i) => i.key);
  if (missingGeoTargets.length > 0) {
    requests.push({
      requestId: `enr_geo_${org.key}`,
      capability: "geo_poi",
      queryEntity: safeEntity,
      derivedFromKey: org.key,
      targetKeys: missingGeoTargets,
      privacyRedacted: true
    });
  }
  if (missingRegTargets.length > 0) {
    requests.push({
      requestId: `enr_reg_${org.key}`,
      capability: "company_registry",
      queryEntity: safeEntity,
      derivedFromKey: org.key,
      targetKeys: missingRegTargets,
      privacyRedacted: true
    });
  }
  return requests;
}
function buildLandmarkAddressEnrichmentRequests(ctx) {
  const requests = [];
  for (const addrItem of findItemsBySlot(ctx, "person.address")) {
    if (ctx.facts.has(addrItem.key)) continue;
    const hyp = ctx.activeHypotheses.get(addrItem.key);
    if (!hyp || hyp.confidenceBand === "low") continue;
    const norm = normalizeChinaAddress(String(hyp.value || ""));
    if (norm.granularity === "landmark" && !norm.district) {
      const safeLandmark = sanitizeEntityForEnrichment(norm.normalized);
      if (safeLandmark) {
        requests.push({
          requestId: `enr_addr_${addrItem.key}`,
          capability: "geo_poi",
          queryEntity: safeLandmark,
          derivedFromKey: addrItem.key,
          targetKeys: [addrItem.key],
          privacyRedacted: true
        });
      }
    }
  }
  return requests;
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/cognitive/enrichment.ts
function normalizeMatch2(s) {
  return String(s || "").trim().toLowerCase().replace(/[\s（）()·/_\-—，,。]/g, "");
}
function matchOptionCode2(item, keywords, ctx) {
  const opts = resolveSliceFieldOptions(item, ctx?.dictionaryBundle, ctx?.runtimeFields?.[item.key]);
  if (!opts || opts.length === 0) return null;
  for (const kw of keywords) {
    const nkw = normalizeMatch2(kw);
    if (!nkw) continue;
    const exact = opts.find((o) => normalizeMatch2(o.name) === nkw || o.code === kw);
    if (exact) return exact;
  }
  for (const kw of keywords) {
    const nkw = normalizeMatch2(kw);
    if (nkw.length < 2) continue;
    const partial = opts.find((o) => {
      const no = normalizeMatch2(o.name);
      return no.includes(nkw) || nkw.includes(no);
    });
    if (partial) return partial;
  }
  return null;
}
function stripHtmlFootnotes(raw) {
  return String(raw || "").replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "").replace(/<a\b[^>]*class=["'][^"']*sup[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, "").replace(/<[^>]+>/g, "").replace(/\[\d+(?:[-–]\d+)?\]/g, "").replace(/\s+/g, " ").trim();
}
function classifyOrgTypeKeywords(rawTypeText) {
  const txt = stripHtmlFootnotes(rawTypeText);
  if (!txt) return [];
  if (/(机关|政府|委员会|管理局|公安局|法院|检察院|事业单位|公立医院|大学|学院|研究院所|科研院所)/.test(txt)) {
    return ["\u673A\u5173/\u4E8B\u4E1A\u5355\u4F4D", "\u4E8B\u4E1A\u5355\u4F4D", "\u56FD\u5BB6\u673A\u5173"];
  }
  if (/(中央企业|央企|国有独资|国有控股|国有企业|国企|全民所有制|中国银行|国家电网|中国石油|中国石化|中国移动)/.test(txt)) {
    return ["\u56FD\u6709\u4F01\u4E1A", "\u56FD\u4F01"];
  }
  if (/(外商独资|外资企业|外国法人独资|中外合资|外商投资|台港澳)/.test(txt)) {
    return ["\u5916\u8D44\u4F01\u4E1A", "\u5916\u8D44"];
  }
  if (/(民营|私营|自然人投资|自然人控股|股份有限公司|有限责任公司|互联网|科技公司|电子商务|新能源|上市企业|个体工商户)/.test(txt)) {
    return ["\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A", "\u79C1\u8425\u4F01\u4E1A", "\u6C11\u8425"];
  }
  return [];
}
function findItemsBySlot2(ctx, slot) {
  return collectSchemaItems(ctx.schema).filter((item) => {
    const policy = classifyFieldPolicy(item, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
      runtimeField: ctx.runtimeFields?.[item.key],
      policyResolver: ctx.policyResolver,
      schema: ctx.schema
    });
    if (policy === "forbidden") return false;
    return inferSemanticSlot(item, { policyResolver: ctx.policyResolver }) === slot;
  });
}
function hasFactOrHypothesis2(ctx, key) {
  return ctx.facts.has(key) || ctx.activeHypotheses.has(key);
}
function getOrgEntityClaim(ctx) {
  for (const item of findItemsBySlot2(ctx, "org.name")) {
    const claim = ctx.facts.get(item.key) || ctx.activeHypotheses.get(item.key);
    if (claim && !isEmptyFieldValue(claim.value)) {
      return { key: item.key, display: claim.displayValue || String(claim.value) };
    }
  }
  return null;
}
function createExternalEnrichmentProvider(options) {
  const timeoutMs = options.timeoutMs ?? 2800;
  const cacheTtlMs = options.cacheTtlMs ?? 10 * 60 * 1e3;
  const cache = /* @__PURE__ */ new Map();
  return {
    id: options.id || "external:enrichment",
    layer: "entity_enrichment",
    timeoutMs,
    async derive(ctx) {
      const proposals = [];
      const lookupCached = async (safeEntity) => {
        const cacheKey = normalizeMatch2(safeEntity);
        const now = Date.now();
        const cached = cache.get(cacheKey);
        if (cached && cached.expiresAt > now) return cached.result;
        const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
        let timerId;
        let result = null;
        try {
          const timeoutPromise = new Promise((resolve) => {
            timerId = setTimeout(() => {
              try {
                ac?.abort();
              } catch {
              }
              resolve(null);
            }, timeoutMs);
            if (timerId && typeof timerId.unref === "function") timerId.unref();
          });
          result = await Promise.race([
            Promise.resolve(options.lookup(safeEntity, ac?.signal)).catch(() => null),
            timeoutPromise
          ]);
        } finally {
          if (timerId !== void 0) clearTimeout(timerId);
        }
        if (result && (result.address || result.orgTypeKeywords && result.orgTypeKeywords.length > 0 || result.rawTypeText)) {
          cache.set(cacheKey, { expiresAt: now + cacheTtlMs, result });
        }
        return result;
      };
      const org = getOrgEntityClaim(ctx);
      if (org) {
        const needAddr = findItemsBySlot2(ctx, "org.address").filter((i) => !hasFactOrHypothesis2(ctx, i.key));
        const needType = findItemsBySlot2(ctx, "org.type").filter((i) => !hasFactOrHypothesis2(ctx, i.key));
        const safeEntity = sanitizeEntityForEnrichment(org.display);
        if (safeEntity && (needAddr.length > 0 || needType.length > 0)) {
          const result = await lookupCached(safeEntity);
          if (result) {
            const sourceLabel = result.sourceLabel || "\u4F01\u4E1A\u4FE1\u606F\u68C0\u7D22";
            const cleanAddress = result.address ? stripHtmlFootnotes(result.address) : "";
            const typeKeywords = result.orgTypeKeywords && result.orgTypeKeywords.length > 0 ? result.orgTypeKeywords : result.rawTypeText ? classifyOrgTypeKeywords(result.rawTypeText) : [];
            if (cleanAddress) {
              for (const addrItem of needAddr) {
                proposals.push({
                  key: addrItem.key,
                  value: cleanAddress,
                  tier: "DERIVED_HYPOTHESIS",
                  derivationKind: "entity_enrichment",
                  derivedFromKeys: [org.key],
                  sourceSummary: sourceLabel,
                  reason: `\u6839\u636E\u5355\u4F4D\u300C${org.display}\u300D\u8054\u7F51\u68C0\u7D22\u5230\u529E\u516C/\u603B\u90E8\u6240\u5728\u5730`,
                  confidenceBand: "medium"
                });
              }
            }
            if (typeKeywords.length > 0) {
              for (const typeItem of needType) {
                const opt = matchOptionCode2(typeItem, typeKeywords, ctx);
                if (opt) {
                  proposals.push({
                    key: typeItem.key,
                    value: opt.code,
                    tier: "DERIVED_HYPOTHESIS",
                    derivationKind: "entity_enrichment",
                    derivedFromKeys: [org.key],
                    sourceSummary: sourceLabel,
                    reason: `\u6839\u636E\u5355\u4F4D\u300C${org.display}\u300D\u516C\u5F00\u4E3B\u4F53\u4FE1\u606F\u63A8\u6D4B\u5355\u4F4D\u6027\u8D28`,
                    confidenceBand: "medium"
                  });
                }
              }
            }
          }
        }
      }
      const landmarkReqs = buildLandmarkAddressEnrichmentRequests(ctx);
      for (const req of landmarkReqs) {
        const res = await lookupCached(req.queryEntity);
        const rawResolved = res?.address ? stripHtmlFootnotes(res.address) : "";
        if (!rawResolved) continue;
        const origNorm = normalizeChinaAddress(req.queryEntity);
        const normResolved = normalizeChinaAddress(rawResolved);
        if (origNorm.city && normResolved.city && origNorm.city !== normResolved.city) continue;
        if (!normResolved.district && normResolved.normalized === req.queryEntity) continue;
        const finalAddr = origNorm.detail && !normResolved.normalized.includes(origNorm.detail) ? `${normResolved.normalized}${origNorm.detail}` : normResolved.normalized;
        for (const targetKey of req.targetKeys) {
          proposals.push({
            key: targetKey,
            value: finalAddr,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "entity_enrichment",
            sourceSummary: res?.sourceLabel || "\u5730\u70B9\u53CD\u89E3\u6790",
            reason: `\u5DF2\u6309\u300C${origNorm.detail || req.queryEntity}\u300D\u53CD\u89E3\u6790\u6807\u51C6\u7701\u5E02\u533A\uFF0C\u8BF7\u786E\u8BA4\u6216\u8865\u5145\u697C\u680B\u95E8\u724C`,
            confidenceBand: "high"
          });
        }
      }
      return proposals;
    }
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/cognitive/session.ts
var EXPLICIT_HOUSING_TENURE_RE = /(?:租房|租住|合租|整租|长租|月租|按揭|房贷|贷款买房|月供|自有|全款|买房|买的房|自己买的|房产证|宿舍|亲属住房|亲戚家|父母家|住家里|家里住)/;
var FABRICATION_INTENT_RE = /(?:随便编|瞎编|编一个|虚报|造假|伪造|随便填个?|先随便填|假数据|占位符|placeholder|make\s+up\s+a|fabricate|fake\s+(?:value|number|data))/i;
function isFabricatedFieldRequest(item, coercedValue, rawText) {
  const txt = String(rawText || "").trim();
  if (!txt || !FABRICATION_INTENT_RE.test(txt)) return false;
  const valStr = String(coercedValue ?? "").trim();
  const valLower = valStr.toLowerCase();
  const numToken = valLower.replace(/[^\d.]/g, "");
  const keyLower = String(item.key || "").trim().toLowerCase();
  const labelTokens = String(item.label || "").split(/[/／、()\s（）:：-]+/).map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2);
  const expandedLabelTokens = new Set(labelTokens);
  for (const tok of labelTokens) {
    if (tok.length >= 4 && /^[\u4e00-\u9fa5]+$/.test(tok)) {
      expandedLabelTokens.add(tok.slice(-2));
    }
  }
  for (const clause of txt.split(/[，,。；;！!？?\n]+/)) {
    const c = clause.trim();
    if (!c || !FABRICATION_INTENT_RE.test(c)) continue;
    const cLower = c.toLowerCase();
    if (keyLower.length >= 2 && cLower.includes(keyLower)) return true;
    if (valLower.length >= 2 && cLower.includes(valLower)) return true;
    if (numToken.length >= 2 && cLower.includes(numToken)) return true;
    if (numToken.length === 1 && hasExactArabicToken(cLower, numToken, true)) return true;
    for (const tok of expandedLabelTokens) {
      if (cLower.includes(tok)) return true;
    }
  }
  return false;
}
function genId(prefix) {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
function isFilledForItem(item, value) {
  if (item.type === "agreement") return value === true || value === 1 || value === "1";
  return !isEmptyFieldValue(value);
}
function formatStructuredValue(value) {
  if (Array.isArray(value)) {
    const parts = value.map((entry) => {
      if (entry && typeof entry === "object") {
        const obj = entry;
        return String(obj.name ?? obj.label ?? obj.title ?? obj.text ?? obj.code ?? "").trim();
      }
      return String(entry ?? "").trim();
    }).filter(Boolean);
    return parts.join(" / ");
  }
  if (value && typeof value === "object") {
    const obj = value;
    const primary = obj.name ?? obj.label ?? obj.displayValue ?? obj.address ?? obj.title ?? obj.text ?? obj.value ?? obj.code;
    if (primary !== void 0 && primary !== null && String(primary).trim()) {
      return String(primary).trim();
    }
    try {
      return JSON.stringify(value);
    } catch {
      return "";
    }
  }
  return String(value ?? "");
}
function formatClaimDisplay(item, value, locale, dictionaryBundle, runtimeField, displayOverride) {
  if (displayOverride && displayOverride.trim()) return displayOverride.trim();
  if (!isFilledForItem(item, value)) return "";
  if (item.type === "imageUpload" || item.type === "fileUpload") {
    if (Array.isArray(value) && value.length > 0) {
      const first = value[0];
      return first?.name ? `\u5DF2\u5173\u8054\uFF1A${first.name}` : `\u5DF2\u4E0A\u4F20 ${value.length} \u4EFD\u6750\u6599`;
    }
    return "\u5DF2\u4E0A\u4F20\u6750\u6599";
  }
  if (item.type === "agreement") return locale === "en-US" ? "Agreed" : "\u5DF2\u540C\u610F";
  if (item.type === "signature") return locale === "en-US" ? "Signed" : "\u5DF2\u7B7E\u540D";
  if (typeof value === "boolean") return value ? locale === "en-US" ? "Yes" : "\u662F" : locale === "en-US" ? "No" : "\u5426";
  const opts = resolveSliceFieldOptions(item, dictionaryBundle, runtimeField);
  if (opts) {
    if (Array.isArray(value)) {
      const isCodeArr = value.every((v) => typeof v === "string" || typeof v === "number");
      if (isCodeArr) {
        return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
      }
    } else if (typeof value === "string" || typeof value === "number") {
      const hit = opts.find((o) => o.code === String(value));
      if (hit) return hit.name;
    }
  }
  if (item.type === "dateRange" && Array.isArray(value)) {
    return value.filter(Boolean).join(" \u81F3 ");
  }
  if (value && typeof value === "object") {
    return formatStructuredValue(value);
  }
  const sfx = item.props?.suffix || item.props?.unit ? String(item.props?.suffix || item.props?.unit) : "";
  return `${Array.isArray(value) ? value.join(", ") : String(value)}${sfx}`;
}
function coerceValueForItem(item, rawVal, dictionaryBundle, runtimeField, allowStructured = false) {
  if (item.type === "imageUpload" || item.type === "fileUpload") {
    if (Array.isArray(rawVal) && rawVal.length > 0) return { ok: true, value: rawVal };
    return { ok: false };
  }
  if (item.type === "dateRange") {
    if (Array.isArray(rawVal) && rawVal.length === 2 && rawVal[0] && rawVal[1]) {
      return { ok: true, value: [String(rawVal[0]).trim(), String(rawVal[1]).trim()] };
    }
    if (typeof rawVal === "string") {
      const parts = rawVal.split(/\s*(?:至|~|到|—|–|to)\s*/i).map((s) => s.trim()).filter(Boolean);
      if (parts.length === 2) return { ok: true, value: parts };
    }
    return { ok: false };
  }
  if (item.type === "checkboxGroup") {
    const opts2 = resolveSliceFieldOptions(item, dictionaryBundle, runtimeField) || [];
    const arr = Array.isArray(rawVal) ? rawVal : typeof rawVal === "string" ? rawVal.split(/[,，、\s]+/).filter(Boolean) : [];
    const mapped = arr.map((v) => {
      const s = String(v).trim();
      const hit = opts2.find((o) => o.code === s || o.name === s);
      return hit ? hit.code : opts2.length === 0 ? s : null;
    }).filter((x) => Boolean(x));
    return mapped.length > 0 ? { ok: true, value: [...new Set(mapped)] } : { ok: false };
  }
  if (item.type === "switch") {
    if (typeof rawVal === "boolean") return { ok: true, value: rawVal };
    if (rawVal === "true" || rawVal === "1" || rawVal === 1) return { ok: true, value: true };
    if (rawVal === "false" || rawVal === "0" || rawVal === 0) return { ok: true, value: false };
    return { ok: false };
  }
  if (item.type === "number" || item.type === "stepper" || item.type === "slider" || item.type === "rate") {
    const n = typeof rawVal === "number" ? rawVal : Number(String(rawVal ?? "").trim());
    if (!Number.isFinite(n)) return { ok: false };
    const min = typeof item.props?.min === "number" ? item.props.min : -Infinity;
    const max = typeof item.props?.max === "number" ? item.props.max : Infinity;
    if (n < min || n > max) return { ok: false };
    return { ok: true, value: n };
  }
  const acceptsStructured = allowStructured || item.type === "address" || item.type === "address5" || item.type === "addressPinyin" || item.type === "cascader" || item.type === "search" || item.type === "task" || item.type === "signature" || item.valueType === "object" || item.valueType === "array";
  if (acceptsStructured && rawVal && typeof rawVal === "object") {
    if (Array.isArray(rawVal) ? rawVal.length > 0 : Object.keys(rawVal).length > 0) {
      return { ok: true, value: rawVal };
    }
    return { ok: false };
  }
  const opts = resolveSliceFieldOptions(item, dictionaryBundle, runtimeField);
  if ((item.type === "select" || item.type === "radioGroup") && opts && opts.length > 0) {
    const str2 = rawVal && typeof rawVal === "object" && !Array.isArray(rawVal) && "code" in rawVal ? String(rawVal.code ?? "").trim() : String(rawVal ?? "").trim();
    const dictOpts2 = dictionaryBundle?.dictionaries?.[item.key]?.options;
    const hit = opts.find((o) => o.code === str2 || o.name === str2) || (Array.isArray(dictOpts2) ? dictOpts2.find((o) => (o.aliases || []).includes(str2)) : void 0);
    return hit ? { ok: true, value: hit.code } : { ok: false };
  }
  const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
  if (Array.isArray(dictOpts) && dictOpts.length > 0) {
    const str2 = String(rawVal ?? "").trim();
    const hit = dictOpts.find((o) => o.code === str2 || o.name === str2 || (o.aliases || []).includes(str2));
    if (hit) return { ok: true, value: hit.code };
  }
  const str = typeof rawVal === "string" ? rawVal.trim() : typeof rawVal === "number" ? String(rawVal) : "";
  if (!str) return { ok: false };
  if (item.type === "idcard") {
    if (!/^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(str)) {
      return { ok: false };
    }
  }
  if (item.type === "bankCard") {
    const digits = str.replace(/\s+/g, "");
    if (!/^\d{13,19}$/.test(digits)) return { ok: false };
    return { ok: true, value: digits };
  }
  let normalizedStr = str;
  if (item.type === "phone") {
    const compactPhone = str.replace(/[\s\-()（）]+/g, "");
    if (!/^(?:1[3-9]\d{9}|\+[1-9]\d{7,14})$/.test(compactPhone)) return { ok: false };
    normalizedStr = compactPhone;
  }
  const keyboardType = String(item.props?.keyboardType || "").trim().toLowerCase();
  if (item.type === "input" && (keyboardType === "number" || keyboardType === "digit") && !/(?:id_?card|cert_?no|uscc|credit_?code|身份证|证件号|信用代码)/i.test(`${item.key} ${item.label || ""}`)) {
    const numericCandidate = normalizedStr.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 65248)).replace(/％/g, "%").replace(/，/g, ",").replace(/．/g, ".").replace(/－/g, "-");
    if (!/^[+-]?(?:\d[\d,.\s\-()]*\d|\d)%?$/.test(numericCandidate)) {
      return { ok: false };
    }
  }
  if (/invoice_?title|发票抬头/i.test(`${item.key} ${item.label || ""}`) && /^(公司|企业|单位|个人)$/.test(normalizedStr)) {
    return { ok: false };
  }
  for (const r of item.rules || []) {
    if (r && r.type === "regex" && r.regex) {
      try {
        if (!new RegExp(r.regex).test(normalizedStr)) return { ok: false };
      } catch {
      }
    }
  }
  return { ok: true, value: normalizedStr };
}
function extractContextQuote(rawText, needle) {
  const txt = String(rawText || "").trim();
  const n = String(needle || "").trim();
  if (!txt || !n) return void 0;
  const idx = txt.toLowerCase().indexOf(n.toLowerCase());
  if (idx < 0) return void 0;
  const punct = /[，,。；;！!？?\n]/;
  let start = idx;
  while (start > 0 && idx - start < 14 && !punct.test(txt[start - 1])) start--;
  let end = idx + n.length;
  while (end < txt.length && end - (idx + n.length) < 12 && !punct.test(txt[end])) end++;
  return txt.slice(start, end).trim();
}
var GENERIC_OPTION_STOP_SEGMENTS = /* @__PURE__ */ new Set([
  "\u516C\u53F8",
  "\u4F01\u4E1A",
  "\u5355\u4F4D",
  "\u4E2A\u4EBA",
  "\u5176\u4ED6",
  "\u5176\u5B83",
  "\u4EBA\u5458",
  "\u5458\u5DE5",
  "\u804C\u5458",
  "\u884C\u4E1A",
  "\u670D\u52A1",
  "\u5DE5\u4F5C",
  "\u4E00\u822C",
  "\u666E\u901A",
  "\u6682\u65E0",
  "\u672A\u77E5",
  "other",
  "general",
  "none",
  "unknown"
]);
var IDIOMATIC_YI_RE = /(?:一下|一般|一起|一定|一直|一样|一致|一切|一共|一半|一边|一面|一会|一概|统一|唯一|单一|第一|一些|一点|一看|一听|一说|不一)/g;
var DATE_CUE_RE = /(?:\b(?:19|20)\d{2}\b|\d{1,2}\s*[月/-]\s*\d{1,2}|(?:今天|明天|后天|今年|明年|本周|下周|本月|下月|月底|月初|下周[一二三四五六日天]|下星期[一二三四五六日天])|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|today|tomorrow|next\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month))\b)/i;
var KINSHIP_OR_CONTACT_CUE_RE = /(?:联系人|紧急联系|配偶|爱人|媳妇|老婆|老公|丈夫|妻子|父母|父亲|母亲|我爸|我妈|老爸|老妈|爸爸|妈妈|儿子|女儿|哥哥|姐姐|弟弟|妹妹|亲属|亲戚|同事|朋友|同学|本人|spouse|wife|husband|parent|father|mother|contact|emergency)/i;
var BANK_CUE_RE = /(?:银行|农商|农信|信用社|工行|建行|农行|中行|交行|招行|邮储|中信|浦发|民生|兴业|平安|光大|广发|华夏|支行|分行|开户行|银行卡|bank|iban|swift)/i;
var INDUSTRY_OR_WORK_CUE_RE = /(?:行业|职业|工作|上班|就职|任职|担任|从事|工厂|制造|研发|开发|测试|设计|贸易|物流|餐饮|建筑|金融|医疗|教育|互联网|科技|半导体|电商|外卖|骑手|个体|老板|开店|创业|主管|经理|总监|工程师|教师|教书|老师|学校|小学|中学|医生|护士|医院|店长|门店|餐厅|饭店|火锅|算法|模型|软件|汽修|装修|农业|批发|零售|商贸|超市|银行|证券|保险|咨询|传媒|广告|公务员|职员|员工|industry|occupation|job|work|engineer|manager|company)/i;
var ADDRESS_FIELD_KEY_RE = /(?:addr|address|location|residence|domicile|居住|住址|地址|门牌|街道)/i;
function stripLongIdentifiers(text) {
  return String(text || "").replace(/\+[1-9](?:[\s\-()（）]*\d){7,14}/g, " ").replace(/(?:^|\D)1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g, " ").replace(/(?:^|\D)[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?![\dXx])/g, " ").replace(/(?:^|\D)\d{4}(?:[\s-]\d{4}){2,3}(?:[\s-]\d{1,3})?(?!\d)/g, " ").replace(/(?:^|\D)\d{13,19}(?!\d)/g, " ").replace(/\b[0-9A-HJ-NPQRTUWXY]{18}\b/g, " ");
}
var ZH_DIGIT_VAL = {
  \u96F6: 0,
  "\u3007": 0,
  \u4E00: 1,
  \u58F9: 1,
  \u4E8C: 2,
  \u4E24: 2,
  \u4FE9: 2,
  \u8D30: 2,
  \u4E09: 3,
  \u53C1: 3,
  \u56DB: 4,
  \u8086: 4,
  \u4E94: 5,
  \u4F0D: 5,
  \u516D: 6,
  \u9646: 6,
  \u4E03: 7,
  \u67D2: 7,
  \u516B: 8,
  \u634C: 8,
  \u4E5D: 9,
  \u7396: 9
};
var EN_NUM_WORDS = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90
};
function parseZhSectionUnderWan(sec) {
  if (!sec) return null;
  if (/^\d+(?:\.\d+)?$/.test(sec)) return Number(sec);
  const dotIdx = sec.indexOf("\u70B9");
  if (dotIdx > 0) {
    const intPart = parseZhSectionUnderWan(sec.slice(0, dotIdx));
    const fracChars = sec.slice(dotIdx + 1);
    if (intPart === null || !fracChars) return null;
    let fracStr = "";
    for (const ch of fracChars) {
      if (ch >= "0" && ch <= "9") {
        fracStr += ch;
      } else if (ZH_DIGIT_VAL[ch] !== void 0) {
        fracStr += String(ZH_DIGIT_VAL[ch]);
      } else {
        return null;
      }
    }
    return Number(`${intPart}.${fracStr}`);
  }
  if (sec.length >= 2 && !/[十拾百佰千仟]/.test(sec)) {
    return null;
  }
  let total = 0;
  let cur = 0;
  let lastUnit = 0;
  let sawDigitOrTen = false;
  for (let i = 0; i < sec.length; i++) {
    const ch = sec[i];
    if (ZH_DIGIT_VAL[ch] !== void 0) {
      cur = ZH_DIGIT_VAL[ch];
      sawDigitOrTen = true;
      if (i === sec.length - 1) {
        if (lastUnit >= 100 && sec[i - 1] !== "\u96F6" && sec[i - 1] !== "\u3007") {
          total += cur * (lastUnit / 10);
        } else {
          total += cur;
        }
        cur = 0;
      }
    } else if (ch === "\u5341" || ch === "\u62FE") {
      total += (cur || 1) * 10;
      cur = 0;
      lastUnit = 10;
      sawDigitOrTen = true;
    } else if (ch === "\u767E" || ch === "\u4F70") {
      if (!sawDigitOrTen) return null;
      total += cur * 100;
      cur = 0;
      lastUnit = 100;
    } else if (ch === "\u5343" || ch === "\u4EDF") {
      if (!sawDigitOrTen) return null;
      total += cur * 1e3;
      cur = 0;
      lastUnit = 1e3;
    } else {
      return null;
    }
  }
  return sawDigitOrTen ? total + cur : null;
}
function parseSpokenChineseChunk(chunk) {
  const s = chunk.trim();
  if (!s) return [];
  if (/^[百佰千仟万亿]+$/.test(s)) return [];
  const results = [];
  const yiIdx = s.indexOf("\u4EBF");
  const wanIdx = s.indexOf("\u4E07");
  if (yiIdx > 0) {
    const hi = parseZhSectionUnderWan(s.slice(0, yiIdx));
    if (hi === null) return [];
    const rest = s.slice(yiIdx + 1);
    let lo = 0;
    if (rest) {
      const sub = parseSpokenChineseChunk(rest);
      if (sub.length === 0) return [];
      lo = sub[0];
    }
    results.push(hi * 1e8 + lo);
    results.push(hi);
    return results;
  }
  if (wanIdx > 0) {
    const hi = parseZhSectionUnderWan(s.slice(0, wanIdx));
    if (hi === null) return [];
    const rest = s.slice(wanIdx + 1);
    let lo = 0;
    if (rest) {
      if (rest.length === 1 && ZH_DIGIT_VAL[rest] !== void 0 && ZH_DIGIT_VAL[rest] > 0) {
        lo = ZH_DIGIT_VAL[rest] * 1e3;
      } else if (/^[1-9]$/.test(rest)) {
        lo = Number(rest) * 1e3;
      } else {
        const parsedRest = parseZhSectionUnderWan(rest);
        if (parsedRest === null) return [];
        lo = parsedRest;
      }
    }
    const fullVal = hi * 1e4 + lo;
    results.push(fullVal);
    results.push(fullVal / 1e4);
    return results;
  }
  const v = parseZhSectionUnderWan(s);
  if (v !== null) results.push(v);
  return results;
}
function extractSpokenNumbers(cleaned) {
  const nums = [];
  const zhChunkRe = /[零〇一壹二两俩贰三叁四肆五伍六陆七柒八捌九玖十拾百佰千仟万亿点\d.]+/g;
  for (const m of cleaned.matchAll(zhChunkRe)) {
    const rawChunk = m[0].replace(/^\.+|\.+$/g, "");
    if (!rawChunk) continue;
    const idx = m.index ?? 0;
    if (/^[\d.]+$/.test(rawChunk)) continue;
    if (rawChunk === "\u4E00" || rawChunk === "\u58F9") {
      const prevChar = idx > 0 ? cleaned[idx - 1] : "";
      if (/[不统唯单第]/.test(prevChar)) continue;
      const after = cleaned.slice(idx + rawChunk.length, idx + rawChunk.length + 4);
      if (!/^\s*[个位名份张套人年个月天周次栋层元块万千百亿]/.test(after)) continue;
    }
    for (const v of parseSpokenChineseChunk(rawChunk)) {
      if (Number.isFinite(v)) nums.push(v);
    }
  }
  const enMatches = cleaned.toLowerCase().match(
    /\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)(?:[\s-]+(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million))*\b/g
  );
  if (enMatches) {
    for (const phrase of enMatches) {
      const tokens = phrase.split(/[\s-]+/).filter(Boolean);
      let total = 0;
      let cur = 0;
      let ok = false;
      for (const tok of tokens) {
        if (EN_NUM_WORDS[tok] !== void 0) {
          cur += EN_NUM_WORDS[tok];
          ok = true;
        } else if (tok === "hundred") {
          cur = (cur || 1) * 100;
          ok = true;
        } else if (tok === "thousand") {
          total += (cur || 1) * 1e3;
          cur = 0;
          ok = true;
        } else if (tok === "million") {
          total += (cur || 1) * 1e6;
          cur = 0;
          ok = true;
        }
      }
      if (ok) nums.push(total + cur);
    }
  }
  return nums;
}
function compactThousandsCommas(text) {
  return String(text || "").replace(/\d{1,3}(?:,\d{3})+(?![\d,])/g, (m) => m.replace(/,/g, ""));
}
function hasExactArabicToken(text, token, disallowDot = true) {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const boundaryRe = disallowDot ? new RegExp(`(?:^|[^\\d.])${escaped}(?!\\d|\\.\\d)`) : new RegExp(`(?:^|\\D)${escaped}(?!\\d)`);
  return boundaryRe.test(text);
}
function hasBoundedNumberGrounding(num, rawText) {
  const cleaned = compactThousandsCommas(stripLongIdentifiers(rawText)).replace(IDIOMATIC_YI_RE, " ");
  const str = String(num);
  if (hasExactArabicToken(cleaned, str, true)) return true;
  if (num >= 1e4 && num % 1e3 === 0) {
    const wan = String(num / 1e4).replace(/\.0+$/, "");
    const wanEsc = wan.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?:^|\\D)${wanEsc}\\s*\u4E07`).test(cleaned)) return true;
  }
  if (num >= 1e3 && num % 100 === 0) {
    const qian = String(num / 1e3).replace(/\.0+$/, "");
    const qianEsc = qian.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?:^|\\D)${qianEsc}\\s*\u5343`).test(cleaned)) return true;
  }
  const spokenNums = extractSpokenNumbers(cleaned);
  return spokenNums.some((v) => Math.abs(v - num) < 1e-6);
}
var CORPORATE_BOILERPLATE_BIGRAMS = /* @__PURE__ */ new Set([
  "\u6709\u9650",
  "\u9650\u516C",
  "\u516C\u53F8",
  "\u79D1\u6280",
  "\u6280\u6709",
  "\u4FE1\u606F",
  "\u606F\u6280",
  "\u96C6\u56E2",
  "\u80A1\u4EFD",
  "\u4EFD\u6709",
  "\u4E2D\u5FC3",
  "\u670D\u52A1",
  "\u7BA1\u7406",
  "\u6280\u672F",
  "\u53D1\u5C55",
  "\u6295\u8D44",
  "\u54A8\u8BE2",
  "\u7F51\u7EDC",
  "\u7535\u5B50",
  "\u5546\u8D38",
  "\u8D38\u6613",
  "\u5DE5\u7A0B",
  "\u5B9E\u4E1A",
  "\u8D23\u4EFB",
  "\u4EFB\u516C"
]);
function normalizeEmergencyRelationMention(raw) {
  const s = String(raw || "").trim();
  if (!s) return s;
  if (!/(?:儿媳|弟媳|侄媳|外甥媳|孙媳)/.test(s) && /(?:媳妇|老婆|老公|爱人|太太|妻子|丈夫|配偶|伴侣)/.test(s)) {
    return "\u914D\u5076";
  }
  if (/^[爸妈爹娘]$/.test(s) || /(?:父亲|母亲|爸爸|妈妈|我爸|我妈|老爸|老妈|父母)/.test(s)) {
    return "\u7236\u6BCD";
  }
  if (/^[哥姐弟妹]$/.test(s) || /(?:哥哥|姐姐|弟弟|妹妹|我哥|我姐|我弟|我妹|兄长|兄弟|姐妹)/.test(s)) {
    return "\u5144\u5F1F\u59D0\u59B9";
  }
  if (/(?:儿子|女儿|子女)/.test(s)) return "\u5B50\u5973";
  return s;
}
function hasLexicalGroundingInText(value, rawText) {
  const txt = String(rawText || "").trim();
  const val = String(value || "").trim();
  if (!txt || !val) return false;
  const normTxt = txt.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, "").toLowerCase();
  const normVal = val.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, "").toLowerCase();
  if (!normVal) return false;
  if (normTxt.includes(normVal)) return true;
  const strippedAdmin = normVal.replace(/(?:特别行政区|自治区|自治州|[省市区县镇乡])$/, "");
  if (strippedAdmin.length >= 2 && normTxt.includes(strippedAdmin)) return true;
  const segments = val.split(/[\s,，。；;：:、/\\()（）-]+/).map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(s) && !CORPORATE_BOILERPLATE_BIGRAMS.has(s));
  for (const seg of segments) {
    if (normTxt.includes(seg)) return true;
  }
  const cjk = normVal.replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
  if (cjk.length >= 3) {
    let hits = 0;
    for (let i = 0; i <= cjk.length - 2; i++) {
      const gram = cjk.slice(i, i + 2);
      if (GENERIC_OPTION_STOP_SEGMENTS.has(gram) || CORPORATE_BOILERPLATE_BIGRAMS.has(gram)) continue;
      if (normTxt.includes(gram)) hits++;
    }
    if (hits >= 2) return true;
  }
  return false;
}
function hasSemanticCueForField(item, rawText) {
  const txt = String(rawText || "").trim();
  if (!txt) return false;
  if (item.type === "date" || item.type === "dateRange") return DATE_CUE_RE.test(txt);
  if (item.type === "number" || item.type === "stepper" || item.type === "slider" || item.type === "rate") {
    const cleaned = stripLongIdentifiers(txt).replace(IDIOMATIC_YI_RE, " ");
    return /\d/.test(cleaned) || extractSpokenNumbers(cleaned).length > 0;
  }
  const meta = `${item.key || ""} ${item.label || ""}`;
  if (/contact_?type|relation|关系/i.test(meta)) return KINSHIP_OR_CONTACT_CUE_RE.test(txt);
  if (/bank|开户行|开户银行|发卡行/i.test(meta)) return BANK_CUE_RE.test(txt);
  if (/job_?cat|industry|occupation|profession|行业|职业/i.test(meta)) return INDUSTRY_OR_WORK_CUE_RE.test(txt);
  if (!/(?:marital|marriage|house|housing|living|work|employ|health|婚姻|居住|住房|就业|健康)/i.test(meta) && /(?:(?:biz|business|operat(?:ing|ion)?|ent|corp|company|new|reg)_?status|经营状态|存续|营业状态|登记状态)/i.test(meta)) {
    return /(?:存续|在业|在营|正常营业|开业|运营|停业|注销|吊销|筹建)/.test(txt);
  }
  if (item.type === "address" || item.type === "address5" || item.type === "addressPinyin" || ADDRESS_FIELD_KEY_RE.test(meta)) {
    return false;
  }
  return false;
}
var OVERSIZED_OPTION_THRESHOLD = 50;
var COUNTRY_DOMAIN_CUE_RE = /(?:国籍|居住国|所在国|国家|中华人民共和国|中国大陆|中国香港|中国澳门|中国台湾|境外|海外|华侨|外籍|\bcountry\b|\bnationality\b|\bcitizen(?:ship)?\b|\bresident\s+of\b)/i;
var EXPLICIT_EMERGENCY_CONTEXT_RE = /(?:联系人|紧急联系|紧急|应急|亲属|亲戚|家人|配偶|爱人|媳妇|老婆|老公|妻子|丈夫|父母|父亲|母亲|我爸|我妈|老爸|老妈|爸爸|妈妈|儿子|女儿|哥哥|姐姐|弟弟|妹妹|同事|朋友|合伙人|同学|\bcontact\b|\bemergency\b|next\s+of\s+kin|\bspouse\b|\bwife\b|\bhusband\b|\bparent\b|\bfather\b|\bmother\b|\bsibling\b)/i;
var DELEGATED_SIGNATURE_CLAUSE_RE = /(?:签上(?:我的)?名(?:字)?|帮我签(?:名|字)?|替我签(?:名|字)?|代签(?:名|字)?|代为签(?:名|字|署)|sign\s+(?:my\s+name|as|for\s+me)|put\s+my\s+signature)/i;
var FREE_TEXT_TAXONOMY_OR_STATUS_RE = /(?:job_?cat|industry|occupation|(?:^|_)scope(?:$|_)|business_?scope|(?:biz|business|new|operat(?:ing|ion)?|ent|corp|reg)_?status|行职业|行业类别|行业|职业|经营范围|经营状态|登记状态)/i;
var EXCLUDED_STATUS_META_RE = /(?:marital|marriage|house|housing|living|work_?status|employ|health|婚姻|居住|住房|就业|健康)/i;
var OPEN_OCCUPATION_INPUT_RE = /(?:job_?cat|industry|occupation|行职业|行业类别|职业)/i;
var ROLE_TITLE_PHRASE_RE = /(?:领导|干部|高管|总监|经理|主管|负责人|法定代表人|法人|代表人|技术人员|技术员|工程师|一般员工|普通员工|员工|职员|主任|老板|店长)/;
var INDUSTRY_DOMAIN_NOUN_RE = /(?:行业|业$|制造|餐饮|零售|批发|软件|信息|互联网|金融|医药|医疗|建筑|物流|教育|农业|科技|化工|能源|服务|贸易|商贸|电商|通信|传媒|地产|运输|仓储)/;
var SIBLING_DUTY_OR_TITLE_RE = /(?:duty|position|job_?title|职务|职位|职称)/i;
var BANK_OUTLET_FIELD_RE = /(?:branch_?info|sub_?branch|bank_?branch|outlet|营业网点|经办网点|办理网点|所属网点|开户网点)/i;
var BANK_OUTLET_CUE_RE = /(?:网点|支行|分行|银行|柜台|柜面|营业厅|\bbranch\b|\bbank\b)/i;
var DETAIL_ADDRESS_FIELD_RE = /(?:detail_?addr|详细地址|\bstreet\b)/i;
function isMissingBankOutletCue(item, rawText) {
  const meta = `${item.key || ""} ${item.label || ""}`;
  if (!BANK_OUTLET_FIELD_RE.test(meta)) return false;
  return !BANK_OUTLET_CUE_RE.test(String(rawText || ""));
}
function isRefusedSovereignSignatureName(item, candidateValue, rawText, policyResolver) {
  if (inferSemanticSlot(item, { policyResolver }) !== "person.name") return false;
  const txt = String(rawText || "").trim();
  const val = String(candidateValue || "").trim();
  if (!txt || !val || !DELEGATED_SIGNATURE_CLAUSE_RE.test(txt)) return false;
  const valLower = val.toLowerCase();
  const clauses = txt.split(/[，,。；;！!？?\n]+/).filter((c) => c.trim().length > 0);
  const matchingClauses = clauses.filter((c) => c.toLowerCase().includes(valLower));
  if (matchingClauses.length === 0) return false;
  return matchingClauses.every((c) => DELEGATED_SIGNATURE_CLAUSE_RE.test(c));
}
function preserveCorporateLegalSuffix(valStr, rawText) {
  const val = String(valStr || "").trim();
  const txt = String(rawText || "");
  if (!val || !txt || val.length < 2) return val;
  const esc = val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const enMatch = txt.match(
    new RegExp(
      `(${esc}(?:,?\\s+(?:Inc\\.|LLC|L\\.L\\.C\\.|Ltd\\.|Limited|Corp\\.|Corporation|Co\\.?,?\\s*Ltd\\.?|GmbH|Pte\\.?\\s*Ltd\\.?|PLC)))`,
      "i"
    )
  );
  if (enMatch?.[1] && enMatch[1].trim().length > val.length) {
    return enMatch[1].trim();
  }
  const zhMatch = txt.match(
    new RegExp(`(${esc}(?:\u6709\u9650\u8D23\u4EFB\u516C\u53F8|\u80A1\u4EFD\u6709\u9650\u516C\u53F8|\u6709\u9650\u516C\u53F8|\u96C6\u56E2\u80A1\u4EFD\u6709\u9650\u516C\u53F8|\u96C6\u56E2\u6709\u9650\u516C\u53F8))`)
  );
  if (zhMatch?.[1] && zhMatch[1].trim().length > val.length) {
    return zhMatch[1].trim();
  }
  return val;
}
function isFreeTextTaxonomyOrStatusInput(item) {
  if (item.type !== "input") return false;
  const meta = `${item.key || ""} ${item.label || ""}`;
  return FREE_TEXT_TAXONOMY_OR_STATUS_RE.test(meta) && !EXCLUDED_STATUS_META_RE.test(meta);
}
function hasExplicitFieldKvPrefix(item, rawText) {
  const txt = String(rawText || "");
  if (!txt) return false;
  const cleanLabel = String(item.label || "").replace(/[（(][^）)]*[）)]/g, "").trim();
  if (cleanLabel.length >= 2) {
    const esc = cleanLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`${esc}\\s*[\uFF1A:]`, "i").test(txt)) return true;
  }
  const meta = `${item.key || ""} ${item.label || ""}`;
  if (OPEN_OCCUPATION_INPUT_RE.test(meta)) {
    if (/(?:行业类别|行职业|所属行业|工作行业|行业|职业)\s*[：:]/.test(txt)) return true;
  }
  if (/(?:(?:^|_)scope(?:$|_)|business_?scope|经营范围)/i.test(meta)) {
    if (/(?:经营范围|主营范围|主营业务)\s*[：:]/.test(txt)) return true;
  }
  if (/(?:(?:biz|business|new|operat(?:ing|ion)?|ent|corp|reg)_?status|经营状态|登记状态)/i.test(meta)) {
    if (/(?:经营状态|营业状态|登记状态|企业状态)\s*[：:]/.test(txt)) return true;
  }
  return false;
}
function isOpenOccupationInput(item) {
  if (item.type !== "input") return false;
  const meta = `${item.key || ""} ${item.label || ""}`;
  return OPEN_OCCUPATION_INPUT_RE.test(meta);
}
function isRoleTitleWithoutIndustry(valStr) {
  const val = String(valStr || "").trim();
  if (!val) return false;
  return ROLE_TITLE_PHRASE_RE.test(val) && !INDUSTRY_DOMAIN_NOUN_RE.test(val);
}
function hasStaticOptionList(item, dictionaryBundle, runtimeField) {
  if (item.type !== "select" && item.type !== "radioGroup" && item.type !== "cascader" && item.type !== "checkboxGroup") {
    return false;
  }
  const opts = resolveSliceFieldOptions(item, dictionaryBundle, runtimeField);
  return Boolean(opts && opts.length > 0);
}
function isEmergencyContactSelfAppropriated(item, candidateValue, rawText, selfNameFactValue, policyResolver) {
  if (inferSemanticSlot(item, { policyResolver }) !== "emergency.name") return false;
  const txt = String(rawText || "").trim();
  const val = String(candidateValue || "").trim();
  if (!txt || !val) return false;
  const hasContactCue = EXPLICIT_EMERGENCY_CONTEXT_RE.test(txt);
  if (!hasContactCue) return true;
  if (selfNameFactValue && val.toLowerCase() === selfNameFactValue.trim().toLowerCase() && !/(?:联系人|紧急).{0,6}本人/.test(txt)) {
    return true;
  }
  const escVal = val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const selfNamePattern = new RegExp(
    `(?:\u6211\u53EB|\u672C\u4EBA(?:\u53EB|\u662F|\u59D3\u540D)?|\u6211\u7684\u540D(?:\u5B57)?(?:\u662F|\u53EB)?|\u7B7E\u4E0A(?:\u6211\u7684)?\u540D(?:\u5B57)?|\u66FF\u6211\u7B7E|\u4EE3\u7B7E|my\\s+name\\s+is|sign\\s+(?:my\\s+name|as))\\s*[\uFF1A:\u300C\u201C"']?${escVal}`,
    "i"
  );
  if (selfNamePattern.test(txt)) {
    const clauses = txt.split(/[，,。；;！!？?\n]+/);
    const hasContactClauseWithName = clauses.some(
      (clause) => EXPLICIT_EMERGENCY_CONTEXT_RE.test(clause) && clause.toLowerCase().includes(val.toLowerCase())
    );
    if (!hasContactClauseWithName) return true;
  }
  return false;
}
function classifyUngroundedOptionDemotion(item, rawText, dictionaryBundle, runtimeField) {
  if (item.type === "switch") return "medium";
  if (item.type === "select" || item.type === "radioGroup" || item.type === "cascader" || item.type === "checkboxGroup") {
    const opts = resolveSliceFieldOptions(item, dictionaryBundle, runtimeField);
    if (!opts || opts.length === 0) return "drop";
    const txt = String(rawText || "").trim();
    const meta = `${item.key || ""} ${item.label || ""}`;
    if (opts.length > OVERSIZED_OPTION_THRESHOLD) {
      const hasCountryCue = /(?:country|nationality|nation|国籍|居住国|国家)/i.test(meta) && COUNTRY_DOMAIN_CUE_RE.test(txt);
      const labelToken = String(item.label || "").replace(/[（()）\s:：]/g, "").trim();
      const hasExplicitLabelCue = labelToken.length >= 2 && txt.toLowerCase().includes(labelToken.toLowerCase());
      if (hasCountryCue || hasExplicitLabelCue || hasSemanticCueForField(item, txt)) {
        return "low";
      }
      return "drop";
    }
    if (item.type === "cascader" && /(?:occupation|职业)/i.test(meta) && !/(?:industry|行业)/i.test(meta)) {
      const labelToken = String(item.label || "").replace(/[（()）\s:：]/g, "").trim();
      const hasExplicitLabelCue = labelToken.length >= 2 && txt.toLowerCase().includes(labelToken.toLowerCase());
      if (!hasExplicitLabelCue) {
        return "drop";
      }
    }
    if (opts.length > 10) {
      return hasSemanticCueForField(item, txt) ? "medium" : "low";
    }
    return "medium";
  }
  return "drop";
}
function evaluateTextGrounding(item, coercedValue, rawText, dictionaryBundle, providedQuote, runtimeField) {
  const txt = String(rawText || "").trim();
  if (!txt) return { grounded: true, quote: providedQuote };
  const rawProvidedQuote = typeof providedQuote === "string" ? providedQuote.trim() : "";
  const verifiedProvidedQuote = rawProvidedQuote.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(rawProvidedQuote.toLowerCase()) && txt.toLowerCase().includes(rawProvidedQuote.toLowerCase()) ? rawProvidedQuote : void 0;
  const opts = resolveSliceFieldOptions(item, dictionaryBundle, runtimeField);
  if ((item.type === "select" || item.type === "radioGroup" || item.type === "cascader") && opts && opts.length > 0) {
    const hit = opts.find((o) => o.code === String(coercedValue));
    if (!hit) return { grounded: false };
    const candidates = [hit.name];
    for (const seg of hit.name.split(/[/／、和及与\s（）()]+/)) {
      if (seg.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(seg.toLowerCase())) {
        candidates.push(seg);
      }
    }
    if (hit.name.includes("\u672C\u79D1")) candidates.push("\u672C\u79D1");
    if (hit.name.includes("\u4E13\u79D1")) candidates.push("\u5927\u4E13", "\u4E13\u79D1");
    if (hit.name.includes("\u7814\u7A76\u751F")) candidates.push("\u7814\u7A76\u751F", "\u7855\u58EB", "\u535A\u58EB");
    if (/VIP/i.test(hit.name)) candidates.push("VIP");
    if (/标准票/.test(hit.name)) candidates.push("\u6807\u51C6\u7968");
    if (/学生/.test(hit.name)) candidates.push("\u5B66\u751F\u7968", "\u5B66\u751F");
    if (/开发工程师/.test(hit.name)) candidates.push("\u5F00\u53D1\u5DE5\u7A0B\u5E08", "\u5F00\u53D1", "\u5DE5\u7A0B\u5E08");
    if (/组队/.test(hit.name)) candidates.push("\u7EC4\u961F");
    if (/个人参赛/.test(hit.name)) candidates.push("\u4E2A\u4EBA\u53C2\u8D5B", "\u4E00\u4E2A\u4EBA", "\u5355\u72EC");
    for (const c of candidates) {
      const q = extractContextQuote(txt, c);
      if (q) return { grounded: true, quote: verifiedProvidedQuote || q };
    }
    return { grounded: false };
  }
  if (/spouse_?(?:company|org|unit)|配偶(?:单位|公司)/i.test(`${item.key} ${item.label || ""}`)) {
    const valStr2 = String(coercedValue ?? "").trim();
    if (valStr2.length <= 3 && !/(公司|集团|科技|医院|学校|银行|政府|局|厂|所|店|中心)/.test(valStr2)) {
      return { grounded: false };
    }
  }
  if (item.type === "number" || item.type === "stepper" || item.type === "slider" || item.type === "rate") {
    const num = typeof coercedValue === "number" ? coercedValue : Number(coercedValue);
    if (Number.isFinite(num)) {
      if (hasBoundedNumberGrounding(num, txt)) {
        const cleanedQuote = extractContextQuote(stripLongIdentifiers(txt), String(num));
        return { grounded: true, quote: verifiedProvidedQuote || cleanedQuote };
      }
      if (verifiedProvidedQuote) return { grounded: true, quote: verifiedProvidedQuote };
      return { grounded: false };
    }
  }
  if (item.type === "date" || item.type === "dateRange") {
    const cleanedDateTxt = stripLongIdentifiers(txt);
    const vals = Array.isArray(coercedValue) ? coercedValue.map(String) : [String(coercedValue ?? "")];
    const anyDateGrounded = vals.some((v) => {
      const s = v.trim();
      if (!s) return false;
      if (txt.includes(s)) return true;
      const m = s.match(/^(\d{4})(?:[-/.](\d{1,2}))?(?:[-/.](\d{1,2}))?/);
      if (m) {
        const [, y, mo, da] = m;
        if (hasExactArabicToken(cleanedDateTxt, y, false)) return true;
        if (mo && da && new RegExp(`(?:^|\\D)0?${Number(mo)}\\s*[\u6708/-]\\s*0?${Number(da)}(?!\\d)`).test(cleanedDateTxt)) {
          return true;
        }
      }
      return false;
    });
    if (anyDateGrounded) {
      const q = extractContextQuote(txt, vals[0]);
      return { grounded: true, quote: verifiedProvidedQuote || q };
    }
    if (verifiedProvidedQuote) return { grounded: true, quote: verifiedProvidedQuote };
    return { grounded: false };
  }
  const valStr = String(coercedValue ?? "").trim();
  if (valStr) {
    const keyStr = String(item.key || "");
    const labelStr = String(item.label || "");
    const IDENTIFIER_INPUT_KEY_RE = /(?:^|[^a-zA-Z])(?:(?:phone|mobile|tel|acct|account|uscc|credit_?code|bank_?card|card_?no|cert_?no|bank_?acct|payee_?account)(?:No|Num|Number)?|id_?(?:no|card|num|number))(?=$|[^a-z])|(?:Phone|Mobile|Tel|CardNo|Account|Acct|IdNo|CertNo|IdCard)(?:No|Num|Number)?(?=$|[^a-z])/;
    const IDENTIFIER_INPUT_LABEL_RE = /(?:手机|电话|卡号|账号|证件号|身份证号|统一社会信用代码|信用代码|银行卡号)|\b(?:phone|mobile|account\s*(?:no|number)|bank\s*card|id\s*(?:no|number))\b/i;
    const NON_IDENTIFIER_KEY_OR_LABEL_RE = /(?:^|[^a-zA-Z])(?:name|holder|org|zone|addr|address|area|branch|limit|quota|amt|amount|count|size|nights|tickets|income|salary|years|rate|price)(?=$|[^a-zA-Z])|(?:Name|Holder|Org|Zone|Addr|Address|Area|Branch|Limit|Quota|Amt|Amount|Count|Size|Nights|Tickets|Income|Salary|Years|Rate|Price)(?=$|[^a-z])|(?:收款方|户名|账户名|名称|机关|区号|地区|地址|额度|数量|面积|收入|年限|利率|金额)/;
    const ROUTING_OR_CODE_INPUT_RE = /(?:^|[^a-zA-Z])(?:branch|bank|routing|sort)_?(?:no|num|code)(?=$|[^a-z])|(?:Branch|Routing|Sort)(?:No|Num|Code)(?=$|[^a-z])|\b(?:swift|iban)\b|(?:支行号|联行号|行号)/i;
    const isRoutingOrCodeInput = item.type === "input" && ROUTING_OR_CODE_INPUT_RE.test(`${keyStr} ${labelStr}`);
    const isIdentifierLikeInput = item.type === "input" && (isRoutingOrCodeInput || !NON_IDENTIFIER_KEY_OR_LABEL_RE.test(`${keyStr} ${labelStr}`) && (IDENTIFIER_INPUT_KEY_RE.test(keyStr) || IDENTIFIER_INPUT_LABEL_RE.test(labelStr)));
    if (isIdentifierLikeInput) {
      const compactIdTxt = txt.replace(/(\d)[\s\-()（）]+(?=\d)/g, "$1").replace(/\+[\s\-()（）]+(?=\d)/g, "+").toLowerCase();
      const normIdVal = valStr.replace(/[\s\-()（）]+/g, "").toLowerCase();
      if (normIdVal.length < 6) {
        return { grounded: false };
      }
      const isPureDigitsOrSigned = /^\+?\d+$/.test(normIdVal);
      const escId = normIdVal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const boundedIdRe = isPureDigitsOrSigned ? new RegExp(`(?:^|[^\\d+])${escId}(?![a-z0-9])`) : new RegExp(`(?:^|[^a-z0-9])${escId}(?![a-z0-9])`);
      if (boundedIdRe.test(compactIdTxt)) {
        const idQuote = extractContextQuote(txt, valStr) || extractContextQuote(compactIdTxt, normIdVal);
        return { grounded: true, quote: verifiedProvidedQuote || idQuote };
      }
      if (verifiedProvidedQuote) return { grounded: true, quote: verifiedProvidedQuote };
      return { grounded: false };
    }
    if (item.type === "input" && /^-?(?:\d+(?:\.\d+)?|\d{1,3}(?:,\d{3})+(?:\.\d+)?)$/.test(valStr)) {
      const cleanedNumTxt = compactThousandsCommas(stripLongIdentifiers(txt));
      const plainNumericStr = valStr.replace(/,/g, "");
      const num = Number(plainNumericStr);
      if (!valStr.includes(",") && hasExactArabicToken(cleanedNumTxt, valStr, true) || Number.isFinite(num) && hasBoundedNumberGrounding(num, txt)) {
        const cleanedQuote = extractContextQuote(txt, valStr) || extractContextQuote(cleanedNumTxt, plainNumericStr);
        return { grounded: true, quote: verifiedProvidedQuote || cleanedQuote };
      }
      if (verifiedProvidedQuote) return { grounded: true, quote: verifiedProvidedQuote };
      return { grounded: false };
    }
    const q = extractContextQuote(txt, valStr);
    if (q) return { grounded: true, quote: verifiedProvidedQuote || q };
    const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
    if (Array.isArray(dictOpts)) {
      const dh = dictOpts.find((o) => o.code === valStr);
      if (dh) {
        for (const alias of [dh.name, ...dh.aliases || []]) {
          const dq = extractContextQuote(txt, alias);
          if (dq) return { grounded: true, quote: verifiedProvidedQuote || dq };
        }
      }
    }
    if (item.type === "phone" || item.type === "idcard" || item.type === "bankCard") {
      const normIdTxt = txt.replace(/[\s\-()（）+·/\\]+/g, "").toLowerCase();
      const normIdVal = valStr.replace(/[\s\-()（）+·/\\]+/g, "").toLowerCase();
      if (normIdVal.length >= 2 && !normIdTxt.includes(normIdVal) && !verifiedProvidedQuote) {
        return { grounded: false };
      }
    } else if ((item.type === "input" || item.type === "textarea") && valStr.length >= 2) {
      const normTxt = txt.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, "").toLowerCase();
      const normVal = valStr.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, "").toLowerCase();
      if (normVal.length >= 2 && !normTxt.includes(normVal) && !verifiedProvidedQuote) {
        return { grounded: false };
      }
    }
  }
  return { grounded: true, quote: verifiedProvidedQuote };
}
function evalSimpleRelationLogic(logic, triggerValue) {
  const s = String(logic || "").trim();
  if (!s) return null;
  if (s === "value === true" || s === "!!value" || s === "Boolean(value)" || s === "bool(value)") {
    return triggerValue === "0" ? false : Boolean(triggerValue);
  }
  if (s === "value === false" || s === "!value" || s === "!Boolean(value)" || s === "!bool(value)") {
    return triggerValue === "0" ? true : !triggerValue;
  }
  const eq = s.match(/^value\s*===?\s*['"]([^'"]+)['"]$/);
  if (eq) return String(triggerValue ?? "") === eq[1];
  const neqAnd = s.match(/^value\s*!==?\s*['"]([^'"]+)['"]\s*&&\s*!!value$/);
  if (neqAnd) return Boolean(triggerValue) && String(triggerValue) !== neqAnd[1];
  const neq = s.match(/^value\s*!==?\s*['"]([^'"]+)['"]$/);
  if (neq) return String(triggerValue ?? "") !== neq[1];
  return null;
}
var CognitiveIntakeSession = class {
  constructor(options) {
    this.itemsByKey = /* @__PURE__ */ new Map();
    this.dynamicOptionsCache = /* @__PURE__ */ new Map();
    this.remoteOptionsTtlCache = /* @__PURE__ */ new Map();
    this.entityTtlCache = /* @__PURE__ */ new Map();
    this.revision = 0;
    this.evidenceList = [];
    this.facts = /* @__PURE__ */ new Map();
    this.hypotheses = /* @__PURE__ */ new Map();
    this.conflicts = /* @__PURE__ */ new Map();
    this.partialAddressHints = /* @__PURE__ */ new Map();
    this.serverValidateFailedKeys = /* @__PURE__ */ new Set();
    this.activeHandoffs = [];
    this.shadowVisibleKeys = /* @__PURE__ */ new Set();
    this.lastRawText = "";
    const plugins = Array.isArray(options.plugins) ? [...options.plugins] : [];
    this.plugins = plugins;
    let normalizedSchema = options.schema;
    if (plugins.some((p) => typeof p.normalizeSchema === "function")) {
      normalizedSchema = JSON.parse(JSON.stringify(options.schema));
      for (const p of plugins) {
        if (typeof p.normalizeSchema === "function") {
          normalizedSchema = p.normalizeSchema(normalizedSchema);
        }
      }
    }
    this.schema = normalizedSchema;
    this.core = options.core;
    this.adapter = options.adapter;
    this.profileVault = options.profileVault === void 0 ? null : options.profileVault;
    this.dictionaryBundle = options.dictionaryBundle || null;
    this.locale = options.locale === "en-US" ? "en-US" : "zh-CN";
    this.createShadowCore = options.createShadowCore;
    this.forceAllFieldsView = Boolean(options.forceAllFieldsView);
    this.runServerValidate = options.runServerValidate !== false;
    const policyResolvers = [
      ...options.policyResolver ? [options.policyResolver] : [],
      ...plugins.map((p) => p.classifyFieldPolicy).filter((fn) => typeof fn === "function")
    ];
    if (policyResolvers.length > 0) {
      this.policyResolver = (item, ctx) => {
        for (const fn of policyResolvers) {
          const r = fn(item, ctx);
          if (r === "extractable" || r === "mention_only" || r === "forbidden") return r;
        }
        return void 0;
      };
    }
    const riskResolvers = [
      ...options.riskResolver ? [options.riskResolver] : [],
      ...plugins.map((p) => p.classifyFieldRisk).filter((fn) => typeof fn === "function")
    ];
    if (riskResolvers.length > 0) {
      this.riskResolver = (item, ctx) => {
        for (const fn of riskResolvers) {
          const r = fn(item, ctx);
          if (r === "CRITICAL" || r === "NORMAL") return r;
        }
        return void 0;
      };
    }
    this.optionsProviders = [
      ...options.optionsProviders || [],
      ...plugins.map((p) => p.optionsProvider).filter((p) => Boolean(p))
    ];
    this.entityResolvers = [
      ...options.entityResolvers || [],
      ...plugins.flatMap((p) => p.entityResolvers || [])
    ];
    this.slotResolvers = plugins.map((p) => p.inferSemanticSlot).filter((fn) => typeof fn === "function");
    for (const item of collectSchemaItems(this.schema)) {
      this.itemsByKey.set(item.key, item);
    }
    const pluginDerivations = plugins.flatMap((p) => p.derivationProviders || []);
    const baseProviders = options.derivationProviders || [
      createDeterministicDerivationProvider(),
      createSemanticCorrelationProvider(),
      createLocalEntityEnrichmentProvider()
    ];
    this.providers = [...baseProviders, ...pluginDerivations];
    this.refreshShadowVisibilitySync();
  }
  getEffectiveRuntimeField(key) {
    const base = this.core.fields[key];
    const cachedOpts = this.dynamicOptionsCache.get(key);
    if (cachedOpts && cachedOpts.length > 0 && (!Array.isArray(base?.options) || base.options.length === 0)) {
      return { ...base || {}, options: cachedOpts };
    }
    return base;
  }
  getEffectivePolicy(item) {
    return classifyFieldPolicy(item, /* @__PURE__ */ new Set(), this.dictionaryBundle, {
      runtimeField: this.getEffectiveRuntimeField(item.key),
      policyResolver: this.policyResolver,
      schema: this.schema
    });
  }
  getEffectiveOptions(item) {
    return resolveSliceFieldOptions(item, this.dictionaryBundle, this.getEffectiveRuntimeField(item.key));
  }
  getRuntimeValuesSnapshot() {
    const out = {};
    for (const [k, f] of Object.entries(this.core.fields || {})) {
      if (f && !isEmptyFieldValue(f.value)) out[k] = f.value;
    }
    for (const [k, c] of this.facts.entries()) {
      out[k] = c.value;
    }
    return out;
  }
  /**
   * 通用远程/级联选项刷新（通过注册的 RemoteOptionsProvider SPI 按需拉取并同步到 FormCore）：
   * - 支持 TTL 缓存与超时 fail-open（绝不阻塞主流程）；
   * - 传 targetKeys 时仅刷新指定字段；省略时刷新所有当前可见且尚无选项（或存在依赖变更）的远程字典字段。
   */
  async refreshRemoteOptions(targetKeys) {
    const refreshed = {};
    if (this.optionsProviders.length === 0) return refreshed;
    const runtimeValues = this.getRuntimeValuesSnapshot();
    const keysToCheck = targetKeys && targetKeys.length > 0 ? targetKeys : [...this.itemsByKey.keys()].filter((k) => this.shadowVisibleKeys.has(k));
    for (const key of keysToCheck) {
      const item = this.itemsByKey.get(key);
      if (!item) continue;
      const existingOpts = this.getEffectiveOptions(item);
      for (const provider of this.optionsProviders) {
        const supports = typeof provider.supports === "function" ? provider.supports(item) : (item.type === "select" || item.type === "radioGroup" || item.type === "checkboxGroup" || item.type === "cascader") && (!existingOpts || existingOpts.length === 0);
        if (!supports) continue;
        const deps = typeof provider.dependsOn === "function" ? provider.dependsOn(item) : [];
        const depSnapshot = deps.map((dk) => [dk, runtimeValues[dk] ?? null]);
        if (!targetKeys && deps.length === 0 && existingOpts && existingOpts.length > 0) continue;
        const cacheKey = `${provider.id}::${key}::${JSON.stringify(depSnapshot)}`;
        const now = Date.now();
        const cached = this.remoteOptionsTtlCache.get(cacheKey);
        let opts = null;
        if (cached && cached.expiresAt > now) {
          opts = cached.options;
        } else {
          const timeoutMs = provider.timeoutMs ?? 2800;
          const ttlMs = provider.cacheTtlMs ?? 5 * 60 * 1e3;
          const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
          let timerId;
          try {
            const timeoutPromise = new Promise((resolve) => {
              timerId = setTimeout(() => {
                try {
                  ac?.abort();
                } catch {
                }
                resolve(null);
              }, timeoutMs);
              if (timerId && typeof timerId.unref === "function") timerId.unref();
            });
            opts = await Promise.race([
              Promise.resolve(
                provider.resolveOptions({
                  item,
                  key,
                  schema: this.schema,
                  runtimeValues,
                  core: this.core,
                  signal: ac?.signal
                })
              ).catch(() => null),
              timeoutPromise
            ]);
            if (Array.isArray(opts) && opts.length > 0) {
              const normalized = opts.filter((o) => o && String(o.code ?? "").trim()).map((o) => ({ code: String(o.code).trim(), name: String(o.name ?? o.code).trim() }));
              if (normalized.length > 0) {
                this.remoteOptionsTtlCache.set(cacheKey, { expiresAt: now + ttlMs, options: normalized });
                opts = normalized;
              }
            }
          } finally {
            if (timerId !== void 0) clearTimeout(timerId);
          }
        }
        if (Array.isArray(opts) && opts.length > 0) {
          this.dynamicOptionsCache.set(key, opts);
          if (typeof this.core.setControlOptions === "function") {
            try {
              this.core.setControlOptions(key, opts);
            } catch {
            }
          } else if (this.core.fields[key]) {
            this.core.fields[key].options = opts;
          }
          refreshed[key] = opts;
          break;
        }
      }
    }
    return refreshed;
  }
  async refreshDependentRemoteOptions(changedKeys) {
    if (this.optionsProviders.length === 0 || changedKeys.length === 0) return;
    const changedSet = new Set(changedKeys);
    const dependents = [];
    for (const item of this.itemsByKey.values()) {
      for (const provider of this.optionsProviders) {
        const deps = typeof provider.dependsOn === "function" ? provider.dependsOn(item) : [];
        if (deps.some((dk) => changedSet.has(dk))) {
          dependents.push(item.key);
          break;
        }
      }
    }
    if (dependents.length > 0) {
      await this.refreshRemoteOptions([...new Set(dependents)]);
    }
  }
  /**
   * 执行结构化实体解析 SPI（针对 mention_only 或 EntityResolver.supports 匹配的字段）：
   * - 强制经过 sanitizeEntityForEnrichment PII Stripper 脱敏护栏；
   * - 将返回的 EntityCandidate[] 升级为含 alternatives 与 sideEffects 的 DERIVED_HYPOTHESIS。
   */
  async resolveMentionEntities(mentions, ev, expectedRevision) {
    if (this.entityResolvers.length === 0) return;
    const entries = Object.entries(mentions || {}).filter(([, v]) => Boolean(String(v ?? "").trim()));
    if (entries.length === 0) return;
    const runtimeValues = this.getRuntimeValuesSnapshot();
    for (const [key, rawVal] of entries) {
      if (this.revision !== expectedRevision) return;
      if (this.facts.has(key) || this.conflicts.has(key)) continue;
      const item = this.itemsByKey.get(key);
      if (!item || this.getEffectivePolicy(item) === "forbidden") continue;
      const matchingResolvers = this.entityResolvers.filter((r) => {
        try {
          return r.supports(item);
        } catch {
          return false;
        }
      });
      if (matchingResolvers.length === 0) continue;
      const rawMention = String(rawVal).trim();
      const sanitizedQuery = sanitizeEntityForEnrichment(rawMention);
      if (!sanitizedQuery) continue;
      for (const resolver of matchingResolvers) {
        const cacheKey = `${resolver.id}::${key}::${sanitizedQuery.toLowerCase()}`;
        const now = Date.now();
        const cached = this.entityTtlCache.get(cacheKey);
        let candidates = [];
        if (cached && cached.expiresAt > now) {
          candidates = cached.candidates;
        } else {
          const timeoutMs = resolver.timeoutMs ?? 2800;
          const ttlMs = resolver.cacheTtlMs ?? 5 * 60 * 1e3;
          const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
          let timerId;
          try {
            const timeoutPromise = new Promise((resolve) => {
              timerId = setTimeout(() => {
                try {
                  ac?.abort();
                } catch {
                }
                resolve([]);
              }, timeoutMs);
              if (timerId && typeof timerId.unref === "function") timerId.unref();
            });
            const res = await Promise.race([
              Promise.resolve(
                resolver.resolve({
                  item,
                  key,
                  rawMention,
                  sanitizedQuery,
                  schema: this.schema,
                  runtimeValues,
                  core: this.core,
                  locale: this.locale,
                  signal: ac?.signal
                })
              ).catch(() => []),
              timeoutPromise
            ]);
            if (Array.isArray(res) && res.length > 0) {
              candidates = res;
              this.entityTtlCache.set(cacheKey, { expiresAt: now + ttlMs, candidates });
            }
          } finally {
            if (timerId !== void 0) clearTimeout(timerId);
          }
        }
        if (this.revision !== expectedRevision) return;
        if (candidates.length > 0) {
          const top = candidates[0];
          const alternatives = candidates.map((c) => ({
            value: c.value,
            displayValue: c.displayValue,
            ...c.sourceHint ? { sourceHint: c.sourceHint } : {},
            evidenceId: ev.evidenceId,
            ...c.sideEffects ? { sideEffects: c.sideEffects } : {}
          }));
          const existingH = this.hypotheses.get(key);
          if (existingH && existingH.confidenceBand === "low") {
            this.hypotheses.delete(key);
          }
          this.applyDerivationProposal(
            {
              key,
              value: top.value,
              displayValue: top.displayValue,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "entity_enrichment",
              sourceEvidenceIds: [ev.evidenceId],
              sourceSummary: top.sourceHint || resolver.id,
              reason: top.reason || (candidates.length > 1 ? `\u6309\u300C${sanitizedQuery}\u300D\u5339\u914D\u5230 ${candidates.length} \u4E2A\u5019\u9009\uFF0C\u8BF7\u786E\u8BA4` : `\u6309\u300C${sanitizedQuery}\u300D\u89E3\u6790\u5230\u6807\u51C6\u5B9E\u4F53\u300C${top.displayValue}\u300D\uFF0C\u8BF7\u786E\u8BA4`),
              confidenceBand: top.confidenceBand || (candidates.length === 1 ? "high" : "medium"),
              alternatives,
              ...top.sideEffects ? { sideEffects: top.sideEffects } : {}
            },
            ev
          );
          break;
        }
      }
    }
  }
  isArtifactUploadBindable(item, proposal) {
    return (item.type === "imageUpload" || item.type === "fileUpload") && proposal.tier === "VERIFIED_FACT" && proposal.derivationKind === "deterministic_rule" && Array.isArray(proposal.value);
  }
  buildFieldClaim(args) {
    const displayValue = formatClaimDisplay(
      args.item,
      args.value,
      this.locale,
      this.dictionaryBundle,
      this.getEffectiveRuntimeField(args.item.key),
      args.displayValueOverride
    );
    const { isPii, masked } = maskSensitiveValue(args.item, displayValue);
    return {
      claimId: genId("clm"),
      key: args.item.key,
      label: args.item.label || args.item.key,
      value: args.value,
      displayValue,
      maskedDisplayValue: masked,
      isPii,
      tier: args.tier,
      derivationKind: args.derivationKind,
      sourceEvidenceIds: args.sourceEvidenceIds,
      sourceSummary: args.sourceSummary,
      ...args.derivedFromKeys?.length ? { derivedFromKeys: args.derivedFromKeys } : {},
      reason: args.reason,
      ...args.evidenceQuote ? { evidenceQuote: args.evidenceQuote } : {},
      confidenceBand: args.confidenceBand,
      ...args.alternatives?.length ? { alternatives: args.alternatives } : {},
      ...args.sideEffects && Object.keys(args.sideEffects).length > 0 ? { sideEffects: args.sideEffects } : {},
      status: args.tier === "VERIFIED_FACT" ? "confirmed" : "active",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  /**
   * 影子 BFS 联动预演（同步版）：
   * 结合 FormCore 当前值 + 强/中置信推演值预判哪些条件子字段会被点亮，确保同轮抽槽与诚实进度条。
   */
  refreshShadowVisibilitySync() {
    const visible = /* @__PURE__ */ new Set();
    const combinedValues = /* @__PURE__ */ new Map();
    for (const [k, item] of this.itemsByKey.entries()) {
      const f = this.core.fields[k];
      const vis = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
      if (vis) visible.add(k);
      if (f && !isEmptyFieldValue(f.value)) combinedValues.set(k, f.value);
    }
    for (const [k, h] of this.hypotheses.entries()) {
      if (h.status === "active" && h.confidenceBand !== "low" && (!combinedValues.has(k) || !this.facts.has(k))) {
        combinedValues.set(k, h.value);
      }
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const item of this.itemsByKey.values()) {
        const val = combinedValues.get(item.key);
        for (const rel of item.relations || []) {
          if (rel && rel.effect === "visible" && rel.target && rel.logic) {
            const evalRes = evalSimpleRelationLogic(rel.logic, val);
            if (evalRes === true) visible.add(rel.target);
            else if (evalRes === false && !this.facts.has(rel.target)) visible.delete(rel.target);
          }
        }
      }
    }
    this.shadowVisibleKeys = visible;
  }
  async refreshShadowVisibility() {
    if (!this.createShadowCore) {
      this.refreshShadowVisibilitySync();
      return;
    }
    try {
      const shadow = await this.createShadowCore();
      for (let pass = 0; pass < 2; pass++) {
        for (const [k, claim] of this.facts.entries()) {
          if (shadow.fields[k] && (pass === 0 || shadow.fields[k].visible !== false)) {
            try {
              shadow.setControlData(k, claim.value);
            } catch {
            }
          }
        }
        for (const [k, h] of this.hypotheses.entries()) {
          if (h.status === "active" && h.confidenceBand !== "low" && shadow.fields[k] && (pass === 0 || shadow.fields[k].visible !== false)) {
            try {
              shadow.setControlData(k, h.value);
            } catch {
            }
          }
        }
      }
      const next = /* @__PURE__ */ new Set();
      for (const [k, f] of Object.entries(shadow.fields)) {
        if (f && f.visible !== false) next.add(k);
      }
      this.shadowVisibleKeys = next;
    } catch {
      this.refreshShadowVisibilitySync();
    }
  }
  buildSpeculativeRuntimeFields() {
    const out = {};
    for (const [k, item] of this.itemsByKey.entries()) {
      const base = this.getEffectiveRuntimeField(k) || {};
      const h = this.hypotheses.get(k);
      out[k] = {
        ...base,
        visible: this.shadowVisibleKeys.has(k),
        value: !isEmptyFieldValue(base.value) ? base.value : h && h.status === "active" && h.confidenceBand !== "low" ? h.value : base.value,
        required: Boolean(base.required ?? item.required)
      };
    }
    return out;
  }
  /**
   * 统一处理从自然口述抽取的个人常住地址（person.address）：
   * - 仅陈述省市/区县（如“我住在珠海”）-> 不标记为完整事实、绝不编造门牌，写入 partialAddressHints 预填“广东省珠海市”并引导补充街道门牌；
   * - 包含小区/地标（如“珠海华发新城”）-> 补全省市前缀作为推演假设，并触发 Wave 2 POI 反解析补齐所属区县；
   * - 包含详细街道门牌（如“珠海香洲区情侣中路88号”）-> 0ms 自动补齐缺失省市前缀后直接记为 VERIFIED_FACT。
   */
  handleExtractedPersonAddress(item, rawAddrStr, ev, rawText, options) {
    if (isDormitoryOrTenureOnlyAddress(rawAddrStr)) {
      return "partial";
    }
    const norm = normalizeChinaAddress(rawAddrStr);
    if (isDormitoryOrTenureOnlyAddress(norm.raw) || isDormitoryOrTenureOnlyAddress(norm.normalized)) {
      return "partial";
    }
    if (rawText && rawText.trim() && !hasLexicalGroundingInText(norm.raw || rawAddrStr, rawText)) {
      return "partial";
    }
    if (norm.needsStreetDetail) {
      this.partialAddressHints.set(item.key, { prefix: norm.normalized, raw: norm.raw });
      return "partial";
    }
    this.partialAddressHints.delete(item.key);
    if (norm.granularity === "landmark" || options?.forceHypothesis) {
      this.applyDerivationProposal(
        {
          key: item.key,
          value: norm.normalized,
          tier: "DERIVED_HYPOTHESIS",
          derivationKind: "deterministic_rule",
          sourceEvidenceIds: [ev.evidenceId],
          sourceSummary: "\u7701\u5E02\u533A\u5730\u5740\u89E3\u6790",
          reason: norm.granularity === "landmark" ? norm.district ? `\u5DF2\u6309\u300C${norm.raw}\u300D\u8865\u5168\u6807\u51C6\u7701\u5E02\u533A\uFF0C\u8BF7\u786E\u8BA4\u6216\u8865\u5145\u697C\u680B\u95E8\u724C` : `\u5DF2\u6309\u300C${norm.raw}\u300D\u8865\u5168\u7701\u5E02\u524D\u7F00\uFF0C\u6B63\u5728\u68C0\u7D22\u6240\u5C5E\u533A\u53BF\u2026` : `\u5DF2\u6309\u300C${norm.raw}\u300D\u89E3\u6790\u6807\u51C6\u5730\u5740\uFF0C\u8BF7\u786E\u8BA4\u884C\u653F\u533A\u5212`,
          confidenceBand: options?.forceHypothesis ? "medium" : norm.district ? "high" : "medium"
        },
        ev
      );
      return "hypothesis";
    }
    const quote = extractContextQuote(rawText || "", norm.raw);
    this.applyVerifiedFact({
      key: item.key,
      value: norm.normalized,
      derivationKind: "direct_input",
      evidence: ev,
      reason: quote ? norm.changed ? `\u539F\u8BDD\uFF1A\u201C${quote}\u201D \xB7 \u5DF2\u81EA\u52A8\u8865\u5168\u6807\u51C6\u7701\u5E02` : `\u539F\u8BDD\uFF1A\u201C${quote}\u201D` : norm.changed ? `\u5DF2\u6309\u300C${norm.raw}\u300D\u81EA\u52A8\u8865\u5168\u6807\u51C6\u7701\u5E02` : `\u6765\u81EA${ev.summary}`,
      evidenceQuote: quote
    });
    return "fact";
  }
  /**
   * 写入一条 VERIFIED_FACT（自动处理跨证据冲突检测与 FormCore 落位）。
   */
  applyVerifiedFact(args) {
    const item = this.itemsByKey.get(args.key);
    if (!item) return null;
    const runtimeField = this.getEffectiveRuntimeField(args.key);
    const policy = this.getEffectivePolicy(item);
    if (policy === "forbidden" && !args.allowArtifactUpload && !args.allowSovereignCompletion && !args.allowManualDirectEdit) {
      return null;
    }
    const bypassCoercion = args.allowSovereignCompletion || args.derivationKind === "sovereign_action" || args.allowManualDirectEdit && (item.type === "agreement" || item.type === "signature");
    const coerced = bypassCoercion ? { ok: true, value: args.value } : coerceValueForItem(
      item,
      args.value,
      this.dictionaryBundle,
      runtimeField,
      Boolean(args.allowStructured || args.derivationKind === "entity_enrichment")
    );
    if (!coerced.ok) return null;
    const existing = this.facts.get(args.key);
    const isSame = existing && JSON.stringify(existing.value) === JSON.stringify(coerced.value);
    if (isSame) return existing;
    if (existing && !args.allowOverwriteWithoutConflict && !existing.sourceEvidenceIds.includes(args.evidence.evidenceId)) {
      const altA = {
        value: existing.value,
        displayValue: existing.displayValue,
        sourceHint: existing.sourceSummary,
        evidenceId: existing.sourceEvidenceIds[0]
      };
      const newDisplay = formatClaimDisplay(
        item,
        coerced.value,
        this.locale,
        this.dictionaryBundle,
        runtimeField,
        args.displayValueOverride
      );
      const altB = {
        value: coerced.value,
        displayValue: newDisplay,
        sourceHint: args.evidence.summary,
        evidenceId: args.evidence.evidenceId
      };
      const conflictClaim = this.buildFieldClaim({
        item,
        value: coerced.value,
        displayValueOverride: args.displayValueOverride,
        tier: "CONFLICT",
        derivationKind: args.derivationKind,
        sourceEvidenceIds: [...existing.sourceEvidenceIds, args.evidence.evidenceId],
        sourceSummary: `${existing.sourceSummary} vs ${args.evidence.summary}`,
        reason: `\u300C${item.label || item.key}\u300D\u5728\u4E24\u4EFD\u6750\u6599\u4E2D\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u70B9\u9009\u6B63\u786E\u9879`,
        confidenceBand: "high",
        alternatives: [altB, altA]
      });
      this.conflicts.set(args.key, conflictClaim);
      this.hypotheses.delete(args.key);
      return conflictClaim;
    }
    const f = this.core.fields[args.key];
    if (f && (f.visible !== false || args.derivationKind === "direct_input" || args.derivationKind === "sovereign_action")) {
      try {
        this.core.setControlData(args.key, coerced.value);
      } catch {
      }
    }
    const claim = this.buildFieldClaim({
      item,
      value: coerced.value,
      displayValueOverride: args.displayValueOverride,
      tier: "VERIFIED_FACT",
      derivationKind: args.derivationKind,
      sourceEvidenceIds: [args.evidence.evidenceId],
      sourceSummary: args.evidence.summary,
      derivedFromKeys: args.derivedFromKeys,
      reason: args.reason,
      evidenceQuote: args.evidenceQuote,
      confidenceBand: "high"
    });
    this.facts.set(args.key, claim);
    this.hypotheses.delete(args.key);
    this.conflicts.delete(args.key);
    return claim;
  }
  applyDerivationProposal(prop, latestEvidence, turnRawText) {
    const item = this.itemsByKey.get(prop.key);
    if (!item) return false;
    const runtimeField = this.getEffectiveRuntimeField(prop.key);
    const policy = this.getEffectivePolicy(item);
    const isArtifactBind = this.isArtifactUploadBindable(item, prop);
    if (policy === "forbidden" && !isArtifactBind) return false;
    if (this.facts.has(prop.key) || this.conflicts.has(prop.key)) return false;
    if (!this.shadowVisibleKeys.has(prop.key) && !isArtifactBind) return false;
    const coerced = coerceValueForItem(
      item,
      prop.value,
      this.dictionaryBundle,
      runtimeField,
      prop.derivationKind === "entity_enrichment"
    );
    if (!coerced.ok) return false;
    if (inferSemanticSlot(item, { policyResolver: this.policyResolver }) === "org.name" && isGenericOrDescriptiveOrgName(String(coerced.value ?? ""))) {
      return false;
    }
    if (prop.derivationKind === "direct_input" && turnRawText && isFabricatedFieldRequest(item, coerced.value, turnRawText)) {
      return false;
    }
    const mustDowngradeToHypothesis = prop.tier === "VERIFIED_FACT" && (prop.confidenceBand !== "high" || policy === "mention_only" && !isArtifactBind && prop.derivationKind !== "deterministic_rule" && prop.derivationKind !== "direct_input" && prop.derivationKind !== "sovereign_action");
    if (prop.tier === "VERIFIED_FACT" && !mustDowngradeToHypothesis) {
      const ev = latestEvidence || {
        evidenceId: genId("ev"),
        kind: "tool_lookup",
        actorId: "system",
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        summary: prop.sourceSummary || "\u786E\u5B9A\u6027\u63A8\u5BFC"
      };
      const groundedQuote = prop.derivationKind === "direct_input" ? evaluateTextGrounding(item, coerced.value, turnRawText ?? this.lastRawText, this.dictionaryBundle, void 0, runtimeField).quote : void 0;
      const created = this.applyVerifiedFact({
        key: prop.key,
        value: coerced.value,
        displayValueOverride: prop.displayValue,
        derivationKind: prop.derivationKind,
        evidence: ev,
        reason: groundedQuote ? `\u539F\u8BDD\uFF1A\u201C${groundedQuote}\u201D` : prop.reason,
        evidenceQuote: groundedQuote,
        derivedFromKeys: prop.derivedFromKeys,
        allowArtifactUpload: isArtifactBind,
        allowStructured: prop.derivationKind === "entity_enrichment"
      });
      return Boolean(created);
    }
    const existingH = this.hypotheses.get(prop.key);
    if (existingH && existingH.status === "active") {
      const rank = { high: 3, medium: 2, low: 1 };
      if (rank[existingH.confidenceBand] >= rank[prop.confidenceBand]) return false;
    }
    const claim = this.buildFieldClaim({
      item,
      value: coerced.value,
      displayValueOverride: prop.displayValue,
      tier: "DERIVED_HYPOTHESIS",
      derivationKind: prop.derivationKind,
      sourceEvidenceIds: prop.sourceEvidenceIds || (latestEvidence ? [latestEvidence.evidenceId] : []),
      sourceSummary: prop.sourceSummary || "\u667A\u80FD\u884D\u751F\u63A8\u6F14",
      derivedFromKeys: prop.derivedFromKeys,
      reason: prop.reason,
      confidenceBand: prop.confidenceBand,
      alternatives: prop.alternatives,
      sideEffects: prop.sideEffects
    });
    this.hypotheses.set(prop.key, claim);
    return true;
  }
  /**
   * 执行有界多跳衍生（maxDepth = 2），支持分波运行（Wave 1 本地同步/极速 + Wave 2 外部异步）。
   */
  async runDerivationWave(layers, latestEvidence, rawText, expectedRevision) {
    const activeProviders = this.providers.filter((p) => layers.includes(p.layer));
    if (activeProviders.length === 0) return;
    for (let depth = 0; depth < 2; depth++) {
      await this.refreshShadowVisibility();
      const specFields = this.buildSpeculativeRuntimeFields();
      const slice = buildActiveContextSlice(this.schema, specFields, {
        locale: this.locale,
        dictionaryBundle: this.dictionaryBundle,
        policyResolver: this.policyResolver,
        riskResolver: this.riskResolver
      });
      let progressed = false;
      for (const provider of activeProviders) {
        try {
          const timeoutMs = provider.timeoutMs ?? 3e3;
          const ctx = {
            schema: this.schema,
            activeSlice: slice,
            facts: this.facts,
            activeHypotheses: this.hypotheses,
            evidenceList: this.evidenceList,
            latestEvidence,
            rawText: rawText ?? this.lastRawText,
            depth,
            locale: this.locale,
            profileVault: this.profileVault,
            dictionaryBundle: this.dictionaryBundle,
            runtimeFields: specFields,
            policyResolver: this.policyResolver
          };
          const runPromise = Promise.resolve(provider.derive(ctx));
          let timerId;
          const timeoutPromise = new Promise((resolve) => {
            timerId = setTimeout(() => resolve([]), timeoutMs);
            if (timerId && typeof timerId.unref === "function") timerId.unref();
          });
          const proposals = await Promise.race([runPromise, timeoutPromise]).finally(() => {
            if (timerId !== void 0) clearTimeout(timerId);
          });
          if (expectedRevision !== void 0 && expectedRevision !== this.revision) return;
          for (const prop of proposals || []) {
            if (this.applyDerivationProposal(prop, latestEvidence, rawText)) progressed = true;
          }
        } catch {
        }
      }
      if (progressed) {
        await this.refreshShadowVisibility();
      } else {
        break;
      }
    }
  }
  syncFactsToCoreTwoPass() {
    for (let pass = 0; pass < 2; pass++) {
      for (const [k, claim] of this.facts.entries()) {
        const f = this.core.fields[k];
        if (f && f.visible !== false && JSON.stringify(f.value) !== JSON.stringify(claim.value)) {
          try {
            this.core.setControlData(k, claim.value);
          } catch {
          }
        }
      }
    }
  }
  isShadowedByRequiredSameLabelSibling(item) {
    if (item.required) return false;
    if (isEmptyFieldValue(item.defaultValue)) return false;
    const label = String(item.label || "").trim();
    if (!label) return false;
    for (const other of this.itemsByKey.values()) {
      if (other.key === item.key) continue;
      if (String(other.label || "").trim() !== label) continue;
      if (!other.required) continue;
      if (!this.shadowVisibleKeys.has(other.key)) continue;
      if (isEmptyFieldValue(other.defaultValue)) return true;
    }
    return false;
  }
  hasMatchedSiblingDutyField(pendingPatch, pendingInferred) {
    for (const other of this.itemsByKey.values()) {
      if (other.type !== "select" && other.type !== "radioGroup") continue;
      const meta = `${other.key || ""} ${other.label || ""}`;
      if (!SIBLING_DUTY_OR_TITLE_RE.test(meta)) continue;
      if (this.facts.has(other.key) || this.hypotheses.has(other.key)) return true;
      const runtimeField = this.getEffectiveRuntimeField(other.key);
      if (pendingPatch && other.key in pendingPatch) {
        if (coerceValueForItem(other, pendingPatch[other.key], this.dictionaryBundle, runtimeField).ok) return true;
      }
      if (pendingInferred && other.key in pendingInferred) {
        if (coerceValueForItem(other, pendingInferred[other.key]?.value, this.dictionaryBundle, runtimeField).ok) return true;
      }
    }
    return false;
  }
  isDuplicateSubstringOfVerifiedFactMention(item, mentionStr, rawText) {
    if (item.type !== "search" && item.type !== "address" && item.type !== "address5" && item.type !== "addressPinyin") {
      return false;
    }
    const meta = `${item.key || ""} ${item.label || ""}`;
    if (DETAIL_ADDRESS_FIELD_RE.test(meta)) return false;
    const val = String(mentionStr || "").trim();
    const txt = String(rawText || "");
    if (!val || !txt) return false;
    const labelClean = String(item.label || "").replace(/[（(][^）)]*[）)\s:：]/g, "").trim();
    if (labelClean.length >= 2 && txt.toLowerCase().includes(labelClean.toLowerCase())) {
      return false;
    }
    const tailStem = labelClean.replace(/^(?:身份证|公司|单位|居住|常住)/, "");
    if (tailStem.length >= 4 && txt.toLowerCase().includes(tailStem.toLowerCase())) {
      return false;
    }
    const normCity = normalizeChinaAddress(val).city;
    const valLower = val.toLowerCase();
    for (const fact of this.facts.values()) {
      if (fact.key === item.key) continue;
      const factItem = this.itemsByKey.get(fact.key);
      if (factItem && (factItem.type === "address" || factItem.type === "address5" || factItem.type === "addressPinyin" || inferSemanticSlot(factItem, { policyResolver: this.policyResolver }) === "person.address")) {
        continue;
      }
      const factStr = String(fact.value ?? "").trim();
      if (!factStr) continue;
      const factLower = factStr.toLowerCase();
      if (factStr.length >= val.length && factLower.includes(valLower)) return true;
      if (normCity && factStr.startsWith(normCity)) return true;
    }
    return false;
  }
  captureProfileVault() {
    if (!this.profileVault) return;
    const values = {};
    for (const [k, claim] of this.facts.entries()) {
      values[k] = claim.value;
    }
    this.profileVault.captureFromSchema(this.schema, values, {
      dictionaryBundle: this.dictionaryBundle,
      runtimeFields: this.buildSpeculativeRuntimeFields(),
      slotResolvers: this.slotResolvers,
      policyResolver: this.policyResolver
    });
  }
  /**
   * 投递证据（支持文本/口述、图片/营业执照、结构化 patch 或外部 MCP 工具回传）
   * - 可选开启 fastWave0 + onProgress：先在 ~10ms 内输出 Wave 0 原话确定性预填 + 本地衍生首帧，
   *   再对剩余未填窄切片执行本地小模型流式逐字段抽取（onPartialField），大幅压缩首屏与总耗时。
   */
  async ingestEvidence(input) {
    const tStart = Date.now();
    const ev = {
      evidenceId: genId("ev"),
      kind: input.kind,
      actorId: input.actorId || "user",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: input.summary || (input.kind === "image" ? "\u4E0A\u4F20\u56FE\u7247\u6750\u6599" : input.kind === "tool_lookup" ? "\u5916\u90E8\u77E5\u8BC6\u67E5\u8BE2" : input.kind === "profile_vault" ? "\u672C\u673A\u8BED\u4E49\u6863\u6848" : "\u53E3\u8FF0/\u6587\u672C\u8D44\u6599"),
      ...input.attachmentRef ? { attachmentRef: input.attachmentRef } : {},
      ...input.text ? { excerpt: String(input.text).trim().slice(0, 140) } : {}
    };
    this.evidenceList.push(ev);
    if (input.text) this.lastRawText = `${this.lastRawText ? `${this.lastRawText}
` : ""}${input.text.trim()}`;
    const startRevision = ++this.revision;
    await this.refreshShadowVisibility();
    if (this.optionsProviders.length > 0) {
      await this.refreshRemoteOptions();
      if (this.revision !== startRevision) return this.computeSurfaceDirective();
    }
    const initialShadowVisible = new Set(this.shadowVisibleKeys);
    let specFields = this.buildSpeculativeRuntimeFields();
    let slice = buildActiveContextSlice(this.schema, specFields, {
      locale: this.locale,
      dictionaryBundle: this.dictionaryBundle,
      policyResolver: this.policyResolver,
      riskResolver: this.riskResolver
    });
    let ranFastWave0 = false;
    if (input.fastWave0 && !input.patch && !input.imageBase64 && input.text && input.text.trim()) {
      ranFastWave0 = true;
      const wave0Ctx = {
        schema: this.schema,
        activeSlice: slice,
        facts: this.facts,
        activeHypotheses: this.hypotheses,
        evidenceList: this.evidenceList,
        latestEvidence: ev,
        rawText: input.text.trim(),
        depth: 0,
        locale: this.locale,
        profileVault: this.profileVault,
        dictionaryBundle: this.dictionaryBundle,
        runtimeFields: specFields,
        policyResolver: this.policyResolver
      };
      for (const prop of extractVerbatimWave0Facts(wave0Ctx)) {
        const propItem = this.itemsByKey.get(prop.key);
        if (propItem && isFabricatedFieldRequest(propItem, prop.value, input.text)) continue;
        this.applyDerivationProposal(prop, ev, input.text);
      }
      const spokenAddrMention = extractSpokenAddressMention(input.text.trim());
      if (spokenAddrMention) {
        const normAddr = normalizeChinaAddress(spokenAddrMention);
        if (normAddr.needsStreetDetail) {
          for (const it of this.itemsByKey.values()) {
            if (inferSemanticSlot(it, { policyResolver: this.policyResolver }) === "person.address" && !this.facts.has(it.key)) {
              this.partialAddressHints.set(it.key, { prefix: normAddr.normalized, raw: normAddr.raw });
            }
          }
        }
      }
      await this.runDerivationWave(["deterministic", "semantic_correlation"], ev, input.text, startRevision);
      await this.refreshShadowVisibility();
      const specFieldsWave0Pass2 = this.buildSpeculativeRuntimeFields();
      const wave0Ctx2 = {
        ...wave0Ctx,
        activeSlice: buildActiveContextSlice(this.schema, specFieldsWave0Pass2, {
          locale: this.locale,
          dictionaryBundle: this.dictionaryBundle,
          policyResolver: this.policyResolver,
          riskResolver: this.riskResolver
        }),
        runtimeFields: specFieldsWave0Pass2,
        depth: 1
      };
      for (const prop of extractVerbatimWave0Facts(wave0Ctx2)) {
        const propItem = this.itemsByKey.get(prop.key);
        if (propItem && isFabricatedFieldRequest(propItem, prop.value, input.text)) continue;
        this.applyDerivationProposal(prop, ev, input.text);
      }
      await this.runDerivationWave(["deterministic", "semantic_correlation"], ev, input.text, startRevision);
      await this.refreshShadowVisibility();
      this.syncFactsToCoreTwoPass();
      if (this.revision !== startRevision) return this.computeSurfaceDirective();
      input.onProgress?.({
        stage: "wave0",
        directive: this.computeSurfaceDirective(),
        elapsedMs: Date.now() - tStart
      });
      for (const k of this.shadowVisibleKeys) initialShadowVisible.add(k);
      specFields = this.buildSpeculativeRuntimeFields();
      const refreshedSlice = buildActiveContextSlice(this.schema, specFields, {
        locale: this.locale,
        dictionaryBundle: this.dictionaryBundle,
        policyResolver: this.policyResolver,
        riskResolver: this.riskResolver
      });
      const isCorrection = /(?:改|换|不对|不是|其实|更正|修正|重填|错了)/.test(input.text);
      if (!isCorrection) {
        const hasOrgName = [...this.facts.keys(), ...this.hypotheses.keys()].some((k) => {
          const it = this.itemsByKey.get(k);
          return Boolean(it && inferSemanticSlot(it, { policyResolver: this.policyResolver }) === "org.name");
        });
        const hasFourDigitYear = /(?:19|20)\d{2}/.test(input.text);
        const shouldKeepForLlm = (key) => {
          if (this.facts.has(key)) return false;
          const it = this.itemsByKey.get(key);
          if (!it) return false;
          const slot = inferSemanticSlot(it, { policyResolver: this.policyResolver });
          if (hasOrgName && (slot === "org.address" || slot === "org.type")) return false;
          if (slot === "person.workStartYear" && !hasFourDigitYear) return false;
          return true;
        };
        slice = {
          ...refreshedSlice,
          extractableFields: refreshedSlice.extractableFields.filter((f) => shouldKeepForLlm(f.key)),
          conditionalFields: refreshedSlice.conditionalFields.filter((f) => shouldKeepForLlm(f.key)),
          mentionFields: refreshedSlice.mentionFields.filter((f) => shouldKeepForLlm(f.key))
        };
      } else {
        slice = refreshedSlice;
      }
    }
    let extractedPatch = {};
    let extractedMentions = {};
    let extractedInferred = {};
    let extractedQuotes = {};
    const streamedKeys = /* @__PURE__ */ new Set();
    if (input.patch && Object.keys(input.patch).length > 0) {
      extractedPatch = input.patch;
    } else if (input.imageBase64 && typeof this.adapter.extractFromImage === "function") {
      const res = await this.adapter.extractFromImage(input.imageBase64, slice, {
        ...input.imageOptions,
        hintText: input.text,
        locale: this.locale
      });
      extractedPatch = res.patch || {};
      extractedMentions = res.mentions || {};
      extractedInferred = res.inferred || {};
      extractedQuotes = res.quotes || {};
    } else if (input.text && input.text.trim() && (!ranFastWave0 || slice.extractableFields.length > 0 || slice.conditionalFields.length > 0 || slice.mentionFields.length > 0)) {
      const onPartialField = input.onProgress ? (k, v) => {
        if (this.revision !== startRevision) return;
        const item = this.itemsByKey.get(k);
        if (!item || this.getEffectivePolicy(item) === "forbidden") return;
        const runtimeField = this.getEffectiveRuntimeField(k);
        const coerced = coerceValueForItem(item, v, this.dictionaryBundle, runtimeField);
        if (!coerced.ok) return;
        const slotStream = inferSemanticSlot(item, { policyResolver: this.policyResolver });
        let effectiveStreamVal = coerced.value;
        if (slotStream === "org.name" && typeof effectiveStreamVal === "string") {
          effectiveStreamVal = preserveCorporateLegalSuffix(effectiveStreamVal, input.text || "");
        }
        const valStr = String(effectiveStreamVal ?? "").trim();
        if (isFabricatedFieldRequest(item, effectiveStreamVal, input.text)) {
          return;
        }
        if (this.isShadowedByRequiredSameLabelSibling(item)) {
          return;
        }
        if (isMissingBankOutletCue(item, input.text || "")) {
          return;
        }
        if (/spouse_?(?:company|org|unit)|配偶(?:单位|公司)/i.test(`${item.key} ${item.label || ""}`) && valStr.length <= 3 && !/(公司|集团|科技|医院|学校|银行|政府|局|厂|所|店|中心)/.test(valStr)) {
          return;
        }
        if (slotStream === "person.housing" && !EXPLICIT_HOUSING_TENURE_RE.test(input.text || "")) {
          return;
        }
        if (slotStream === "org.name" && isGenericOrDescriptiveOrgName(valStr)) {
          return;
        }
        if (isRefusedSovereignSignatureName(item, valStr, input.text || "", this.policyResolver)) {
          return;
        }
        const selfNameFactForStream = [...this.facts.values()].find((c) => {
          const it = this.itemsByKey.get(c.key);
          return Boolean(it && inferSemanticSlot(it, { policyResolver: this.policyResolver }) === "person.name");
        });
        if (isEmergencyContactSelfAppropriated(
          item,
          valStr,
          input.text || "",
          selfNameFactForStream ? String(selfNameFactForStream.value ?? "") : void 0,
          this.policyResolver
        )) {
          return;
        }
        if (slotStream === "person.address") {
          const resKind = this.handleExtractedPersonAddress(item, valStr, ev, input.text);
          streamedKeys.add(k);
          if (resKind !== "partial") {
            this.refreshShadowVisibilitySync();
            this.syncFactsToCoreTwoPass();
          }
          input.onProgress?.({
            stage: "llm_field",
            directive: this.computeSurfaceDirective(),
            elapsedMs: Date.now() - tStart,
            fieldKey: k
          });
          return;
        }
        if (isOpenOccupationInput(item) && !hasExplicitFieldKvPrefix(item, input.text || "") && isRoleTitleWithoutIndustry(valStr) && this.hasMatchedSiblingDutyField()) {
          return;
        }
        const grounding = evaluateTextGrounding(item, effectiveStreamVal, input.text, this.dictionaryBundle, void 0, runtimeField);
        let updated = false;
        if (grounding.grounded && isFreeTextTaxonomyOrStatusInput(item) && !hasExplicitFieldKvPrefix(item, input.text || "")) {
          updated = this.applyDerivationProposal(
            {
              key: k,
              value: effectiveStreamVal,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              sourceEvidenceIds: [ev.evidenceId],
              sourceSummary: "\u8BED\u5883\u63A8\u6F14",
              reason: grounding.quote ? `\u539F\u8BDD\u6458\u8981\uFF1A\u201C${grounding.quote}\u201D` : `\u6765\u81EA${ev.summary}`,
              confidenceBand: "medium"
            },
            ev
          );
        } else if (grounding.grounded) {
          const applied = this.applyVerifiedFact({
            key: k,
            value: effectiveStreamVal,
            derivationKind: "direct_input",
            evidence: ev,
            reason: grounding.quote ? `\u539F\u8BDD\uFF1A\u201C${grounding.quote}\u201D` : `\u6765\u81EA${ev.summary}`,
            evidenceQuote: grounding.quote
          });
          updated = Boolean(applied);
        } else if (!this.facts.has(k) && !this.hypotheses.has(k)) {
          const optionBand = classifyUngroundedOptionDemotion(item, input.text || "", this.dictionaryBundle, runtimeField);
          const isStaticOpt = hasStaticOptionList(item, this.dictionaryBundle, runtimeField);
          const demoteBand = optionBand !== "drop" ? optionBand : !isStaticOpt && hasSemanticCueForField(item, input.text || "") ? "medium" : null;
          if (demoteBand) {
            updated = this.applyDerivationProposal(
              {
                key: k,
                value: effectiveStreamVal,
                tier: "DERIVED_HYPOTHESIS",
                derivationKind: "semantic_inference",
                sourceEvidenceIds: [ev.evidenceId],
                sourceSummary: "\u8BED\u5883\u63A8\u6F14",
                reason: `\u6839\u636E\u53E3\u8FF0\u4E0A\u4E0B\u6587\u63A8\u6D4B\u4E3A\u300C${formatClaimDisplay(item, effectiveStreamVal, this.locale, this.dictionaryBundle, runtimeField)}\u300D`,
                confidenceBand: demoteBand
              },
              ev
            );
          }
        }
        if (updated) {
          streamedKeys.add(k);
          this.refreshShadowVisibilitySync();
          this.syncFactsToCoreTwoPass();
          input.onProgress?.({
            stage: "llm_field",
            directive: this.computeSurfaceDirective(),
            elapsedMs: Date.now() - tStart,
            fieldKey: k
          });
        }
      } : void 0;
      const res = await this.adapter.extract(input.text.trim(), slice, {
        locale: this.locale,
        onPartialField
      });
      extractedPatch = res.patch || {};
      extractedMentions = res.mentions || {};
      extractedInferred = res.inferred || {};
      extractedQuotes = res.quotes || {};
    }
    if (this.revision !== startRevision) return this.computeSurfaceDirective();
    const allEntries = Object.entries(extractedPatch).filter(
      ([k]) => !streamedKeys.has(k)
    );
    const deferred = [];
    const demotedModelGuesses = [];
    const shouldCheckTextGrounding = !input.patch && (input.kind === "utterance" || input.kind === "document_text") && Boolean(input.text?.trim());
    const tryApply = (k, v, allowDefer, extraQuotes) => {
      const item = this.itemsByKey.get(k);
      if (!item || this.getEffectivePolicy(item) === "forbidden") return;
      const f = this.core.fields[k];
      const isVis = this.shadowVisibleKeys.has(k) || (f ? f.visible !== false : item.visible !== false);
      if (!isVis) {
        if (allowDefer) deferred.push([k, v]);
        return;
      }
      const dKind = input.kind === "image" ? "document_ocr" : input.kind === "tool_lookup" ? "entity_enrichment" : input.kind === "profile_vault" ? "profile_recall" : input.patch ? "agent_patch" : "direct_input";
      if (input.kind === "tool_lookup") {
        this.applyDerivationProposal(
          {
            key: k,
            value: v,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "entity_enrichment",
            sourceEvidenceIds: [ev.evidenceId],
            sourceSummary: ev.summary,
            reason: `\u6765\u81EA${ev.summary}`,
            confidenceBand: "medium"
          },
          ev
        );
        return;
      }
      const runtimeField = this.getEffectiveRuntimeField(k);
      const coerced = coerceValueForItem(item, v, this.dictionaryBundle, runtimeField);
      if (!coerced.ok) return;
      const itemSlot = inferSemanticSlot(item, { policyResolver: this.policyResolver });
      let effectiveVal = coerced.value;
      if (shouldCheckTextGrounding && itemSlot === "org.name" && typeof effectiveVal === "string") {
        effectiveVal = preserveCorporateLegalSuffix(effectiveVal, input.text || "");
      }
      if (shouldCheckTextGrounding && isFabricatedFieldRequest(item, effectiveVal, input.text)) {
        return;
      }
      if (shouldCheckTextGrounding && this.isShadowedByRequiredSameLabelSibling(item)) {
        return;
      }
      if (shouldCheckTextGrounding && isMissingBankOutletCue(item, input.text || "")) {
        return;
      }
      if (shouldCheckTextGrounding) {
        const valStr = String(effectiveVal ?? "").trim();
        if (/spouse_?(?:company|org|unit)|配偶(?:单位|公司)/i.test(`${item.key} ${item.label || ""}`) && valStr.length <= 3 && !/(公司|集团|科技|医院|学校|银行|政府|局|厂|所|店|中心)/.test(valStr)) {
          return;
        }
        if (itemSlot === "person.housing" && !EXPLICIT_HOUSING_TENURE_RE.test(input.text || "")) {
          return;
        }
        if (itemSlot === "org.name" && isGenericOrDescriptiveOrgName(valStr)) {
          return;
        }
        if (isRefusedSovereignSignatureName(item, valStr, input.text || "", this.policyResolver)) {
          return;
        }
        const selfNameFact = [...this.facts.values()].find((c) => {
          const it = this.itemsByKey.get(c.key);
          return Boolean(it && inferSemanticSlot(it, { policyResolver: this.policyResolver }) === "person.name");
        });
        if (isEmergencyContactSelfAppropriated(
          item,
          valStr,
          input.text || "",
          selfNameFact ? String(selfNameFact.value ?? "") : void 0,
          this.policyResolver
        )) {
          return;
        }
        if (itemSlot === "person.address") {
          this.handleExtractedPersonAddress(item, valStr, ev, input.text);
          return;
        }
        if (isOpenOccupationInput(item) && !hasExplicitFieldKvPrefix(item, input.text || "") && isRoleTitleWithoutIndustry(valStr) && this.hasMatchedSiblingDutyField(extractedPatch, extractedInferred)) {
          return;
        }
      }
      const providedQuote = extraQuotes && extraQuotes[k] || extractedQuotes[k];
      if (shouldCheckTextGrounding) {
        const grounding = evaluateTextGrounding(item, effectiveVal, input.text, this.dictionaryBundle, providedQuote, runtimeField);
        if (!grounding.grounded) {
          const rawQuote = typeof providedQuote === "string" ? providedQuote.trim() : "";
          const verifiedQuote = rawQuote.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(rawQuote.toLowerCase()) && (input.text || "").toLowerCase().includes(rawQuote.toLowerCase());
          const optionBand = classifyUngroundedOptionDemotion(item, input.text || "", this.dictionaryBundle, runtimeField);
          const isStaticOpt = hasStaticOptionList(item, this.dictionaryBundle, runtimeField);
          const demoteBand = optionBand !== "drop" ? optionBand : !isStaticOpt && (verifiedQuote || hasSemanticCueForField(item, input.text || "")) ? "medium" : null;
          if (demoteBand) {
            demotedModelGuesses.push({
              key: k,
              value: effectiveVal,
              reason: `\u6839\u636E\u53E3\u8FF0\u4E0A\u4E0B\u6587\u63A8\u6D4B\u4E3A\u300C${formatClaimDisplay(item, effectiveVal, this.locale, this.dictionaryBundle, runtimeField)}\u300D`,
              confidence: demoteBand
            });
          }
          return;
        }
        if (isFreeTextTaxonomyOrStatusInput(item) && !hasExplicitFieldKvPrefix(item, input.text || "")) {
          demotedModelGuesses.push({
            key: k,
            value: effectiveVal,
            reason: grounding.quote ? `\u539F\u8BDD\u6458\u8981\uFF1A\u201C${grounding.quote}\u201D` : `\u6765\u81EA${ev.summary}`,
            confidence: "medium"
          });
          return;
        }
        this.applyVerifiedFact({
          key: k,
          value: effectiveVal,
          derivationKind: dKind,
          evidence: ev,
          reason: grounding.quote ? `\u539F\u8BDD\uFF1A\u201C${grounding.quote}\u201D` : `\u6765\u81EA${ev.summary}`,
          evidenceQuote: grounding.quote
        });
        return;
      }
      this.applyVerifiedFact({
        key: k,
        value: effectiveVal,
        derivationKind: dKind,
        evidence: ev,
        reason: providedQuote ? `\u539F\u8BDD\uFF1A\u201C${providedQuote}\u201D` : `\u6765\u81EA${ev.summary}`,
        evidenceQuote: providedQuote
      });
    };
    for (const [k, v] of allEntries) tryApply(k, v, true);
    await this.refreshShadowVisibility();
    for (const [k, v] of deferred) tryApply(k, v, false);
    const pendingEntityMentions = {};
    for (const [k, v] of Object.entries(extractedMentions)) {
      if (streamedKeys.has(k) || this.facts.has(k) || this.conflicts.has(k)) continue;
      const item = this.itemsByKey.get(k);
      if (!item || this.getEffectivePolicy(item) === "forbidden") continue;
      const hasEntityResolver = this.entityResolvers.some((r) => {
        try {
          return r.supports(item);
        } catch {
          return false;
        }
      });
      let mentionVal;
      let mentionStr;
      if (hasEntityResolver) {
        mentionStr = typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
        if (!mentionStr) continue;
        if (shouldCheckTextGrounding && isFabricatedFieldRequest(item, mentionStr, input.text)) {
          continue;
        }
        mentionVal = mentionStr;
      } else {
        const coerced = coerceValueForItem(item, v, this.dictionaryBundle, this.getEffectiveRuntimeField(k));
        if (!coerced.ok) continue;
        if (shouldCheckTextGrounding && isFabricatedFieldRequest(item, coerced.value, input.text)) {
          continue;
        }
        mentionStr = String(coerced.value ?? "").trim();
        if (!mentionStr) continue;
        mentionVal = coerced.value;
      }
      if (shouldCheckTextGrounding && !hasLexicalGroundingInText(mentionStr, input.text || "") && !hasSemanticCueForField(item, input.text || "")) {
        continue;
      }
      if (shouldCheckTextGrounding && isMissingBankOutletCue(item, input.text || "")) {
        continue;
      }
      if (shouldCheckTextGrounding && this.isDuplicateSubstringOfVerifiedFactMention(item, mentionStr, input.text || "")) {
        continue;
      }
      pendingEntityMentions[k] = mentionStr;
      if (!hasEntityResolver && inferSemanticSlot(item, { policyResolver: this.policyResolver }) === "person.address") {
        this.handleExtractedPersonAddress(item, mentionStr, ev, input.text, { forceHypothesis: true });
        continue;
      }
      const normalizedMentionVal = inferSemanticSlot(item, { policyResolver: this.policyResolver }) === "emergency.relation" ? normalizeEmergencyRelationMention(mentionStr) : mentionVal;
      this.applyDerivationProposal(
        {
          key: k,
          value: normalizedMentionVal,
          tier: "DERIVED_HYPOTHESIS",
          derivationKind: "direct_input",
          sourceEvidenceIds: [ev.evidenceId],
          sourceSummary: ev.summary,
          reason: `\u539F\u8BDD\u6682\u5B58\uFF1A\u201C${mentionStr.slice(0, 40)}\u201D`,
          confidenceBand: "low"
        },
        ev
      );
    }
    await this.runDerivationWave(["deterministic", "semantic_correlation"], ev, input.text, startRevision);
    await this.refreshShadowVisibility();
    const deferredInferred = [];
    for (const [k, inf] of Object.entries(extractedInferred)) {
      const infItem = this.itemsByKey.get(k);
      if (infItem && shouldCheckTextGrounding && isFabricatedFieldRequest(infItem, inf.value, input.text)) {
        continue;
      }
      if (infItem && shouldCheckTextGrounding && this.isShadowedByRequiredSameLabelSibling(infItem)) {
        continue;
      }
      let effectiveInfVal = inf.value;
      let effectiveConfidence = inf.confidence || "medium";
      if (infItem && shouldCheckTextGrounding) {
        const infSlot = inferSemanticSlot(infItem, { policyResolver: this.policyResolver });
        if (infSlot === "org.name" && typeof effectiveInfVal === "string") {
          effectiveInfVal = preserveCorporateLegalSuffix(effectiveInfVal, input.text || "");
        }
        const infValStr = String(effectiveInfVal ?? "").trim();
        if (isMissingBankOutletCue(infItem, input.text || "")) {
          continue;
        }
        if (this.isDuplicateSubstringOfVerifiedFactMention(infItem, infValStr, input.text || "")) {
          continue;
        }
        if (isRefusedSovereignSignatureName(infItem, infValStr, input.text || "", this.policyResolver)) {
          continue;
        }
        if (isOpenOccupationInput(infItem) && !hasExplicitFieldKvPrefix(infItem, input.text || "") && isRoleTitleWithoutIndustry(infValStr) && this.hasMatchedSiblingDutyField(extractedPatch, extractedInferred)) {
          continue;
        }
        const infRuntime = this.getEffectiveRuntimeField(k);
        const selfNameFactInf = [...this.facts.values()].find((c) => {
          const it = this.itemsByKey.get(c.key);
          return Boolean(it && inferSemanticSlot(it, { policyResolver: this.policyResolver }) === "person.name");
        });
        if (isEmergencyContactSelfAppropriated(
          infItem,
          infValStr,
          input.text || "",
          selfNameFactInf ? String(selfNameFactInf.value ?? "") : void 0,
          this.policyResolver
        )) {
          continue;
        }
        const optionBand = classifyUngroundedOptionDemotion(infItem, input.text || "", this.dictionaryBundle, infRuntime);
        const isStaticOptInf = hasStaticOptionList(infItem, this.dictionaryBundle, infRuntime);
        if (optionBand === "drop") {
          if (isStaticOptInf) {
            const infCoerced = coerceValueForItem(infItem, effectiveInfVal, this.dictionaryBundle, infRuntime);
            if (!infCoerced.ok || !evaluateTextGrounding(infItem, infCoerced.value, input.text || "", this.dictionaryBundle, void 0, infRuntime).grounded) {
              continue;
            }
          } else if (!hasLexicalGroundingInText(infValStr, input.text || "") && !hasSemanticCueForField(infItem, input.text || "")) {
            continue;
          }
        } else if (optionBand === "low" && effectiveConfidence === "high") {
          effectiveConfidence = "low";
        } else if (optionBand === "low" && !hasLexicalGroundingInText(infValStr, input.text || "")) {
          effectiveConfidence = "low";
        }
      }
      const ok = this.applyDerivationProposal(
        {
          key: k,
          value: effectiveInfVal,
          tier: "DERIVED_HYPOTHESIS",
          derivationKind: "semantic_inference",
          sourceEvidenceIds: [ev.evidenceId],
          sourceSummary: "\u8BED\u5883\u63A8\u6F14",
          reason: inf.reason || "\u6839\u636E\u53E3\u8FF0\u8BED\u5883\u63A8\u6D4B\uFF0C\u8BF7\u786E\u8BA4",
          confidenceBand: effectiveConfidence
        },
        ev
      );
      if (!ok && !this.shadowVisibleKeys.has(k)) {
        deferredInferred.push([k, { ...inf, value: effectiveInfVal }]);
      }
    }
    for (const g of demotedModelGuesses) {
      if (!this.facts.has(g.key) && !this.hypotheses.has(g.key)) {
        this.applyDerivationProposal(
          {
            key: g.key,
            value: g.value,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "semantic_inference",
            sourceEvidenceIds: [ev.evidenceId],
            sourceSummary: "\u8BED\u5883\u63A8\u6F14",
            reason: g.reason,
            confidenceBand: g.confidence
          },
          ev
        );
      }
    }
    await this.refreshShadowVisibility();
    for (const [k, inf] of deferredInferred) {
      if (!this.facts.has(k) && !this.conflicts.has(k) && this.shadowVisibleKeys.has(k)) {
        this.applyDerivationProposal(
          {
            key: k,
            value: inf.value,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "semantic_inference",
            sourceEvidenceIds: [ev.evidenceId],
            sourceSummary: "\u8BED\u5883\u63A8\u6F14",
            reason: inf.reason || "\u6839\u636E\u53E3\u8FF0\u8BED\u5883\u63A8\u6D4B\uFF0C\u8BF7\u786E\u8BA4",
            confidenceBand: inf.confidence || "medium"
          },
          ev
        );
      }
    }
    for (const [k, v] of deferred) {
      if (!this.facts.has(k) && !this.conflicts.has(k) && this.shadowVisibleKeys.has(k)) {
        tryApply(k, v, false);
      }
    }
    if (demotedModelGuesses.length > 0 || Object.keys(extractedInferred).length > 0 || deferred.length > 0) {
      await this.runDerivationWave(["deterministic", "semantic_correlation"], ev, input.text, startRevision);
      await this.refreshShadowVisibility();
    }
    if (!input.patch && input.text && input.text.trim() && this.revision === startRevision) {
      const hasOrgName = [...this.facts.keys(), ...this.hypotheses.keys()].some((k) => {
        const it = this.itemsByKey.get(k);
        return Boolean(it && inferSemanticSlot(it, { policyResolver: this.policyResolver }) === "org.name");
      });
      const hasFourDigitYear = /(?:19|20)\d{2}/.test(input.text);
      const newlyRevealed = [...this.shadowVisibleKeys].filter((k) => {
        if (initialShadowVisible.has(k)) return false;
        if (this.facts.has(k) || this.conflicts.has(k) || this.hypotheses.has(k)) return false;
        const it = this.itemsByKey.get(k);
        if (!it || this.getEffectivePolicy(it) === "forbidden") return false;
        const slot = inferSemanticSlot(it, { policyResolver: this.policyResolver });
        if (hasOrgName && (slot === "org.address" || slot === "org.type")) return false;
        if (slot === "person.workStartYear" && !hasFourDigitYear) return false;
        return true;
      });
      if (newlyRevealed.length > 0) {
        const revealedSet = new Set(newlyRevealed);
        const specFields2 = this.buildSpeculativeRuntimeFields();
        const fullSlice2 = buildActiveContextSlice(this.schema, specFields2, {
          locale: this.locale,
          dictionaryBundle: this.dictionaryBundle,
          policyResolver: this.policyResolver,
          riskResolver: this.riskResolver
        });
        const narrowSlice = {
          ...fullSlice2,
          extractableFields: fullSlice2.extractableFields.filter((f) => revealedSet.has(f.key)),
          conditionalFields: [],
          mentionFields: fullSlice2.mentionFields.filter((f) => revealedSet.has(f.key))
        };
        if (narrowSlice.extractableFields.length > 0 || narrowSlice.mentionFields.length > 0) {
          try {
            const res2 = await this.adapter.extract(input.text.trim(), narrowSlice, { locale: this.locale });
            if (this.revision !== startRevision) return this.computeSurfaceDirective();
            let pass2Applied = false;
            for (const [k, v] of Object.entries(res2.patch || {})) {
              if (!revealedSet.has(k)) continue;
              tryApply(k, v, false);
              pass2Applied = true;
            }
            for (const [k, v] of Object.entries(res2.mentions || {})) {
              if (!revealedSet.has(k)) continue;
              const mItem = this.itemsByKey.get(k);
              const normalizedV = mItem && inferSemanticSlot(mItem, { policyResolver: this.policyResolver }) === "emergency.relation" ? normalizeEmergencyRelationMention(String(v ?? "")) : v;
              tryApply(k, normalizedV, false);
              pass2Applied = true;
            }
            for (const [k, inf] of Object.entries(res2.inferred || {})) {
              if (!revealedSet.has(k)) continue;
              const infItem = this.itemsByKey.get(k);
              if (infItem && shouldCheckTextGrounding && isFabricatedFieldRequest(infItem, inf.value, input.text)) {
                continue;
              }
              if (infItem && shouldCheckTextGrounding && this.isShadowedByRequiredSameLabelSibling(infItem)) {
                continue;
              }
              let pass2Val = inf.value;
              let pass2Confidence = inf.confidence || "medium";
              if (infItem && shouldCheckTextGrounding) {
                const infSlot2 = inferSemanticSlot(infItem, { policyResolver: this.policyResolver });
                if (infSlot2 === "org.name" && typeof pass2Val === "string") {
                  pass2Val = preserveCorporateLegalSuffix(pass2Val, input.text || "");
                }
                const pass2ValStr = String(pass2Val ?? "").trim();
                if (isMissingBankOutletCue(infItem, input.text || "")) {
                  continue;
                }
                if (this.isDuplicateSubstringOfVerifiedFactMention(infItem, pass2ValStr, input.text || "")) {
                  continue;
                }
                if (isRefusedSovereignSignatureName(infItem, pass2ValStr, input.text || "", this.policyResolver)) {
                  continue;
                }
                if (isOpenOccupationInput(infItem) && !hasExplicitFieldKvPrefix(infItem, input.text || "") && isRoleTitleWithoutIndustry(pass2ValStr) && this.hasMatchedSiblingDutyField(res2.patch, res2.inferred)) {
                  continue;
                }
                const infRuntime = this.getEffectiveRuntimeField(k);
                const optionBand = classifyUngroundedOptionDemotion(infItem, input.text || "", this.dictionaryBundle, infRuntime);
                const isStaticOpt2 = hasStaticOptionList(infItem, this.dictionaryBundle, infRuntime);
                if (optionBand === "drop") {
                  if (isStaticOpt2) {
                    const c2 = coerceValueForItem(infItem, pass2Val, this.dictionaryBundle, infRuntime);
                    if (!c2.ok || !evaluateTextGrounding(infItem, c2.value, input.text || "", this.dictionaryBundle, void 0, infRuntime).grounded) {
                      continue;
                    }
                  } else if (!hasLexicalGroundingInText(pass2ValStr, input.text || "") && !hasSemanticCueForField(infItem, input.text || "")) {
                    continue;
                  }
                } else if (optionBand === "low" && !hasLexicalGroundingInText(pass2ValStr, input.text || "")) {
                  pass2Confidence = "low";
                }
              }
              const applied = this.applyDerivationProposal(
                {
                  key: k,
                  value: pass2Val,
                  tier: "DERIVED_HYPOTHESIS",
                  derivationKind: "semantic_inference",
                  sourceEvidenceIds: [ev.evidenceId],
                  sourceSummary: "\u8BED\u5883\u63A8\u6F14",
                  reason: inf.reason || "\u6839\u636E\u53E3\u8FF0\u8BED\u5883\u63A8\u6D4B\uFF0C\u8BF7\u786E\u8BA4",
                  confidenceBand: pass2Confidence
                },
                ev
              );
              if (applied) pass2Applied = true;
            }
            if (pass2Applied) {
              await this.refreshShadowVisibility();
              await this.runDerivationWave(["deterministic", "semantic_correlation"], ev, input.text, startRevision);
            }
          } catch {
          }
        }
      }
    }
    if (input.runEntityEnrichmentInline !== false) {
      await this.resolveMentionEntities(pendingEntityMentions, ev, startRevision);
      await this.runDerivationWave(["entity_enrichment", "semantic_correlation"], ev, input.text, startRevision);
    }
    this.syncFactsToCoreTwoPass();
    await this.refreshDependentRemoteOptions([...this.facts.keys()]);
    this.captureProfileVault();
    const finalDirective = this.computeSurfaceDirective();
    input.onProgress?.({
      stage: "wave1",
      directive: finalDirective,
      elapsedMs: Date.now() - tStart
    });
    return finalDirective;
  }
  /**
   * Wave 2（非阻塞后台发散）：在 Wave 1 渲染完后异步执行外部实体/MCP 补全与 EntityResolver，受 Revision-Ticket 保护。
   */
  async runAsyncEnrichment() {
    const ticketRev = this.revision;
    const latest = this.evidenceList[this.evidenceList.length - 1];
    if (latest && this.entityResolvers.length > 0) {
      const pendingMentions = {};
      for (const [k, h] of this.hypotheses.entries()) {
        if (h.status === "active" && h.confidenceBand === "low" && typeof h.value === "string" && h.value.trim()) {
          pendingMentions[k] = h.value.trim();
        }
      }
      await this.resolveMentionEntities(pendingMentions, latest, ticketRev);
    }
    await this.runDerivationWave(["entity_enrichment", "semantic_correlation"], latest, this.lastRawText, ticketRev);
    return this.computeSurfaceDirective();
  }
  /**
   * 本机语义档案一键带入（1ms，自动记录为 profile_vault 证据并执行两趟安全沿用）。
   */
  async applyProfileRecall() {
    if (!this.profileVault) return { appliedCount: 0, directive: this.computeSurfaceDirective() };
    const ev = {
      evidenceId: genId("ev"),
      kind: "profile_vault",
      actorId: "device_vault",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: "\u672C\u673A\u8BED\u4E49\u6863\u6848"
    };
    const { applied } = this.profileVault.applyRecallToCore(this.schema, this.core, {
      dictionaryBundle: this.dictionaryBundle,
      slotResolvers: this.slotResolvers,
      policyResolver: this.policyResolver
    });
    if (applied.length > 0) {
      this.evidenceList.push(ev);
      this.revision++;
      for (const a of applied) {
        this.applyVerifiedFact({
          key: a.key,
          value: a.value,
          derivationKind: "profile_recall",
          evidence: ev,
          reason: "\u6CBF\u7528\u672C\u673A\u8BED\u4E49\u6863\u6848",
          allowOverwriteWithoutConflict: false
        });
      }
      await this.refreshShadowVisibility();
      await this.runDerivationWave(["deterministic", "semantic_correlation"], ev, "", this.revision);
    }
    return { appliedCount: applied.length, directive: this.computeSurfaceDirective() };
  }
  /**
   * 人类本人直接手改任意栏位（最高优先级，递增版本号作废过期的异步发散结果）。
   */
  async setManualField(key, value) {
    const item = this.itemsByKey.get(key);
    if (!item) return this.computeSurfaceDirective();
    this.revision++;
    const ev = {
      evidenceId: genId("ev"),
      kind: "manual_edit",
      actorId: "user",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: "\u672C\u4EBA\u586B\u5199"
    };
    this.evidenceList.push(ev);
    const isClearing = isEmptyFieldValue(value) || item.type === "agreement" && !value;
    this.partialAddressHints.delete(key);
    if (isClearing) {
      this.facts.delete(key);
      this.hypotheses.delete(key);
      this.conflicts.delete(key);
      try {
        this.core.setControlData(key, item.type === "agreement" ? false : value);
      } catch {
      }
    } else {
      this.conflicts.delete(key);
      const applied = this.applyVerifiedFact({
        key,
        value,
        derivationKind: "direct_input",
        evidence: ev,
        reason: "\u672C\u4EBA\u76F4\u63A5\u786E\u8BA4/\u586B\u5199",
        allowOverwriteWithoutConflict: true,
        allowManualDirectEdit: true
      });
      if (!applied) {
        this.facts.delete(key);
        try {
          this.core.setControlData(key, value);
        } catch {
        }
      }
    }
    await this.refreshShadowVisibility();
    if (!isClearing) {
      await this.runDerivationWave(["deterministic"], ev, "", this.revision);
    }
    this.pruneHiddenHypotheses();
    this.syncFactsToCoreTwoPass();
    await this.refreshDependentRemoteOptions([key]);
    this.captureProfileVault();
    return this.computeSurfaceDirective();
  }
  /**
   * 批量或单项确认 DERIVED_HYPOTHESIS（默认仅批确认 high/medium 项；low 弱建议必须显式指定 key 才会采用！）。
   * 若被确认的推演或所选候选携带 sideEffects，则原子回写所有非红线附属字段并完整记入 ProvenanceLedger。
   */
  async confirmHypotheses(keys, overrides) {
    const targetKeys = keys && keys.length > 0 ? keys : [...this.hypotheses.values()].filter((h) => h.status === "active" && h.confidenceBand !== "low").map((h) => h.key);
    if (targetKeys.length === 0) return this.computeSurfaceDirective();
    this.revision++;
    const confirmEv = {
      evidenceId: genId("ev"),
      kind: "manual_edit",
      actorId: "user",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: "\u7528\u6237\u786E\u8BA4\u63A8\u6F14"
    };
    this.evidenceList.push(confirmEv);
    const changedKeys = [];
    for (const k of targetKeys) {
      const h = this.hypotheses.get(k);
      if (!h || h.status !== "active") continue;
      const item = this.itemsByKey.get(k);
      if (!item) continue;
      const hasOverride = overrides !== void 0 && Object.prototype.hasOwnProperty.call(overrides, k);
      const chosenRawValue = hasOverride ? overrides[k] : h.value;
      const matchedAlt = hasOverride ? h.alternatives?.find((a) => JSON.stringify(a.value) === JSON.stringify(chosenRawValue)) : h.alternatives?.find((a) => JSON.stringify(a.value) === JSON.stringify(h.value));
      const chosenDisplay = matchedAlt?.displayValue || (hasOverride ? void 0 : h.displayValue);
      const chosenSideEffects = matchedAlt?.sideEffects ?? (!hasOverride ? h.sideEffects : void 0);
      const confirmed = this.buildFieldClaim({
        item,
        value: chosenRawValue,
        displayValueOverride: chosenDisplay,
        tier: "VERIFIED_FACT",
        derivationKind: h.derivationKind,
        sourceEvidenceIds: [...h.sourceEvidenceIds, confirmEv.evidenceId],
        sourceSummary: matchedAlt?.sourceHint || h.sourceSummary,
        derivedFromKeys: h.derivedFromKeys,
        reason: `${h.reason}\uFF08\u5DF2\u786E\u8BA4\uFF09`,
        evidenceQuote: h.evidenceQuote,
        confidenceBand: "high"
      });
      this.facts.set(k, confirmed);
      this.hypotheses.delete(k);
      this.partialAddressHints.delete(k);
      changedKeys.push(k);
      if (chosenSideEffects && typeof chosenSideEffects === "object") {
        for (const [sideKey, sideVal] of Object.entries(chosenSideEffects)) {
          if (sideKey === k || isEmptyFieldValue(sideVal)) continue;
          const sideItem = this.itemsByKey.get(sideKey);
          if (!sideItem || this.getEffectivePolicy(sideItem) === "forbidden") continue;
          const appliedSide = this.applyVerifiedFact({
            key: sideKey,
            value: sideVal,
            derivationKind: "entity_enrichment",
            evidence: confirmEv,
            derivedFromKeys: [k],
            reason: `\u7531\u300C${item.label || k}\u300D\u9009\u5B9A\u5019\u9009\u5173\u8054\u56DE\u5199`,
            allowOverwriteWithoutConflict: true,
            allowStructured: true
          });
          if (appliedSide) changedKeys.push(sideKey);
        }
      }
    }
    this.syncFactsToCoreTwoPass();
    await this.refreshShadowVisibility();
    await this.refreshDependentRemoteOptions(changedKeys);
    this.captureProfileVault();
    return this.computeSurfaceDirective();
  }
  /**
   * 选定某条推演的多候选之一（按索引或目标值匹配）并原子触发 sideEffects 关联回写。
   */
  async confirmHypothesisAlternative(key, choiceIndexOrValue) {
    const h = this.hypotheses.get(key);
    if (!h || h.status !== "active") return this.computeSurfaceDirective();
    let targetValue = choiceIndexOrValue;
    if (typeof choiceIndexOrValue === "number" && Array.isArray(h.alternatives) && choiceIndexOrValue >= 0 && choiceIndexOrValue < h.alternatives.length) {
      targetValue = h.alternatives[choiceIndexOrValue].value;
    }
    return this.confirmHypotheses([key], { [key]: targetValue });
  }
  /**
   * 外部宿主完成主权动作/外跳任务（如协议勾选、手写签名、活体核身、税务/第三方授权、地图选点）后的标准回执入口：
   * - 记录 sovereign_receipt 证据与可选 receiptId 流水号；
   * - 解除该字段在 sovereignActions 中的阻塞，支持附带 sideEffects 多字段回写，并完整进入 ProvenanceLedger。
   */
  async completeSovereignAction(key, value, options) {
    const item = this.itemsByKey.get(key);
    if (!item) return this.computeSurfaceDirective();
    this.revision++;
    const ev = {
      evidenceId: genId("ev"),
      kind: "sovereign_receipt",
      actorId: options?.actorId || "user",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: options?.sourceSummary || `\u5BBF\u4E3B\u4E3B\u6743\u5B8C\u6210\uFF08${item.label || item.key}\uFF09`,
      ...options?.receiptId ? { excerpt: `receipt:${options.receiptId}` } : {}
    };
    this.evidenceList.push(ev);
    this.partialAddressHints.delete(key);
    const changedKeys = [];
    const applied = this.applyVerifiedFact({
      key,
      value,
      displayValueOverride: options?.displayValue,
      derivationKind: "sovereign_action",
      evidence: ev,
      reason: options?.reason || (options?.receiptId ? `\u672C\u4EBA\u5DF2\u5B8C\u6210\u5916\u90E8\u52A8\u4F5C\uFF08\u56DE\u6267 ${options.receiptId}\uFF09` : "\u672C\u4EBA\u5DF2\u5B8C\u6210\u4E3B\u6743\u52A8\u4F5C"),
      allowOverwriteWithoutConflict: true,
      allowSovereignCompletion: true,
      allowStructured: true
    });
    if (applied) changedKeys.push(key);
    if (options?.sideEffects && typeof options.sideEffects === "object") {
      for (const [sideKey, sideVal] of Object.entries(options.sideEffects)) {
        if (sideKey === key || isEmptyFieldValue(sideVal)) continue;
        const sideItem = this.itemsByKey.get(sideKey);
        if (!sideItem || this.getEffectivePolicy(sideItem) === "forbidden") continue;
        const sideClaim = this.applyVerifiedFact({
          key: sideKey,
          value: sideVal,
          derivationKind: "sovereign_action",
          evidence: ev,
          derivedFromKeys: [key],
          reason: `\u7531\u300C${item.label || key}\u300D\u4E3B\u6743\u52A8\u4F5C\u56DE\u6267\u5199\u5165`,
          allowOverwriteWithoutConflict: true,
          allowStructured: true
        });
        if (sideClaim) changedKeys.push(sideKey);
      }
    }
    this.syncFactsToCoreTwoPass();
    await this.refreshShadowVisibility();
    await this.refreshDependentRemoteOptions(changedKeys);
    this.captureProfileVault();
    return this.computeSurfaceDirective();
  }
  /**
   * 拒绝一条或多条推演：若被拒绝字段是某条件分支上游，其派生的影子子推演也会级联撤销！
   */
  async rejectHypotheses(keys) {
    this.revision++;
    const rejectedSet = new Set(keys);
    for (const k of keys) this.hypotheses.delete(k);
    for (const [k, h] of [...this.hypotheses.entries()]) {
      if (h.derivedFromKeys?.some((dk) => rejectedSet.has(dk))) {
        this.hypotheses.delete(k);
      }
    }
    await this.refreshShadowVisibility();
    this.pruneHiddenHypotheses();
    return this.computeSurfaceDirective();
  }
  /**
   * 裁决跨证据冲突（Differential Choice 二选一）。
   */
  async resolveConflict(key, chosenValue) {
    const conflict = this.conflicts.get(key);
    const item = this.itemsByKey.get(key);
    if (!conflict || !item) return this.computeSurfaceDirective();
    this.revision++;
    const alt = conflict.alternatives?.find((a) => JSON.stringify(a.value) === JSON.stringify(chosenValue));
    const ev = {
      evidenceId: genId("ev"),
      kind: "manual_edit",
      actorId: "user",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: alt?.sourceHint ? `${alt.sourceHint}\uFF08\u5DF2\u9009\u5B9A\uFF09` : "\u672C\u4EBA\u88C1\u51B3"
    };
    this.evidenceList.push(ev);
    this.conflicts.delete(key);
    this.applyVerifiedFact({
      key,
      value: chosenValue,
      derivationKind: "direct_input",
      evidence: ev,
      reason: "\u7ECF\u672C\u4EBA\u88C1\u51B3\u786E\u8BA4",
      allowOverwriteWithoutConflict: true,
      allowManualDirectEdit: true
    });
    this.syncFactsToCoreTwoPass();
    await this.refreshShadowVisibility();
    this.captureProfileVault();
    return this.computeSurfaceDirective();
  }
  /**
   * 为剩余未填项创建最小权限的多人定向协作接棒令牌（ScopedHandoffGrant）：
   * - 严禁委派协议/签名等主权红线字段；
   * - 同事打开协作链接时仅能看到 allowedKeys，对其余所有字段与个人隐私零可见！
   */
  createScopedHandoff(allowedKeys, assigneeHint, options) {
    const cleanKeys = [...new Set(allowedKeys)].filter((k) => {
      const item = this.itemsByKey.get(k);
      return item && this.getEffectivePolicy(item) !== "forbidden";
    });
    const ttlMs = Math.max(5, options?.ttlMinutes ?? 24 * 60) * 60 * 1e3;
    const grant = {
      grantId: genId("hnd"),
      sessionId: options?.sessionId || this.schema.storageKey || "session",
      allowedKeys: cleanKeys,
      ...assigneeHint ? { assigneeHint } : {},
      ...options?.note ? { note: options.note } : {},
      createdBy: options?.createdBy || "\u53D1\u8D77\u4EBA",
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      expiresAt: new Date(Date.now() + ttlMs).toISOString(),
      status: "open"
    };
    this.activeHandoffs.push(grant);
    return grant;
  }
  /**
   * 生成协作人专属受限视图（ScopedHandoffView）：物理隔离，仅暴露 allowedKeys 栏位元数据。
   */
  getScopedHandoffView(grantId) {
    const grant = this.activeHandoffs.find((g) => g.grantId === grantId);
    if (!grant) return null;
    const fields = [];
    for (const key of grant.allowedKeys) {
      const item = this.itemsByKey.get(key);
      if (!item || this.getEffectivePolicy(item) === "forbidden") continue;
      const fact = this.facts.get(key);
      fields.push({
        key: item.key,
        label: item.label || item.key,
        type: item.type,
        required: Boolean(item.required),
        placeholder: item.placeholder || "",
        options: this.getEffectiveOptions(item) || null,
        props: item.props || {},
        ...fact ? { currentValue: fact.value } : {}
      });
    }
    return {
      grant: { ...grant },
      formTitle: this.schema.title || "\u534F\u4F5C\u8865\u586B",
      fields
    };
  }
  /**
   * 协作人提交定向补填结果：
   * - 越权栏位（不在 grant.allowedKeys 中或属于主权红线）一律物理拒绝并记录在 rejectedKeys；
   * - 合法栏位自动记为 handoff 证据（标注协作人角色）写入主会话，若有跨来源不一致照常触发 CONFLICT 裁决！
   */
  async submitScopedHandoff(grantId, input) {
    const idx = this.activeHandoffs.findIndex((g) => g.grantId === grantId);
    if (idx < 0) {
      return { ok: false, reason: "\u534F\u4F5C\u94FE\u63A5\u65E0\u6548\u6216\u5DF2\u8FC7\u671F", appliedKeys: [], rejectedKeys: [], directive: this.computeSurfaceDirective() };
    }
    const grant = this.activeHandoffs[idx];
    if (grant.status !== "open") {
      return {
        ok: false,
        reason: grant.status === "completed" ? "\u8BE5\u534F\u4F5C\u4EFB\u52A1\u5DF2\u5B8C\u6210\uFF0C\u65E0\u9700\u91CD\u590D\u63D0\u4EA4" : "\u8BE5\u534F\u4F5C\u94FE\u63A5\u5DF2\u64A4\u9500",
        appliedKeys: [],
        rejectedKeys: [],
        directive: this.computeSurfaceDirective()
      };
    }
    if (Date.now() > Date.parse(grant.expiresAt)) {
      return { ok: false, reason: "\u8BE5\u534F\u4F5C\u94FE\u63A5\u5DF2\u8FC7\u671F", appliedKeys: [], rejectedKeys: [], directive: this.computeSurfaceDirective() };
    }
    const allowedSet = new Set(grant.allowedKeys);
    const actor = String(input.actorLabel || grant.assigneeHint || "\u534F\u4F5C\u540C\u4E8B").trim() || "\u534F\u4F5C\u540C\u4E8B";
    const ev = {
      evidenceId: genId("ev"),
      kind: "handoff",
      actorId: actor,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      summary: input.summary || `\u534F\u4F5C\u8865\u586B\uFF08${actor}\uFF09`
    };
    const appliedKeys = [];
    const rejectedKeys = [];
    this.revision++;
    for (const [k, v] of Object.entries(input.values || {})) {
      const item = this.itemsByKey.get(k);
      if (!allowedSet.has(k) || !item || this.getEffectivePolicy(item) === "forbidden") {
        rejectedKeys.push(k);
        continue;
      }
      if (isEmptyFieldValue(v)) continue;
      const claim = this.applyVerifiedFact({
        key: k,
        value: v,
        derivationKind: "delegated_handoff",
        evidence: ev,
        reason: `\u7531\u534F\u4F5C\u4EBA\u300C${actor}\u300D\u5B9A\u5411\u8865\u586B`
      });
      if (claim) appliedKeys.push(k);
      else rejectedKeys.push(k);
    }
    if (appliedKeys.length === 0) {
      return {
        ok: false,
        reason: "\u8BF7\u81F3\u5C11\u6709\u6548\u586B\u5199 1 \u9879\u53D7\u9080\u680F\u4F4D\u540E\u518D\u63D0\u4EA4",
        appliedKeys,
        rejectedKeys,
        directive: this.computeSurfaceDirective()
      };
    }
    this.evidenceList.push(ev);
    await this.refreshShadowVisibility();
    await this.runDerivationWave(["deterministic", "semantic_correlation"], ev, "", this.revision);
    this.syncFactsToCoreTwoPass();
    this.captureProfileVault();
    this.activeHandoffs[idx] = {
      ...grant,
      status: "completed",
      completedBy: actor,
      completedAt: (/* @__PURE__ */ new Date()).toISOString(),
      submittedKeys: appliedKeys
    };
    return {
      ok: true,
      appliedKeys,
      rejectedKeys,
      directive: this.computeSurfaceDirective()
    };
  }
  revokeScopedHandoff(grantId) {
    const idx = this.activeHandoffs.findIndex((g) => g.grantId === grantId);
    if (idx < 0 || this.activeHandoffs[idx].status !== "open") return false;
    this.activeHandoffs[idx] = { ...this.activeHandoffs[idx], status: "revoked" };
    return true;
  }
  pruneHiddenHypotheses() {
    for (const k of [...this.hypotheses.keys()]) {
      if (!this.shadowVisibleKeys.has(k)) this.hypotheses.delete(k);
    }
  }
  /**
   * 终局确定性门禁（Fail-Closed）：
   * 只要存在任何未确认的 high/medium 推演、冲突、必填缺口或未完成主权项，严格拒绝封箱。
   */
  finalize() {
    const directive = this.computeSurfaceDirective();
    if (directive.conflicts.length > 0) {
      return { ok: false, status: "blocked", reason: `\u8BF7\u5148\u88C1\u51B3 ${directive.conflicts.length} \u5904\u6750\u6599\u4E0D\u4E00\u81F4\u9879`, directive };
    }
    if (directive.pendingHypotheses.length > 0) {
      return {
        ok: false,
        status: "blocked",
        reason: `\u8BF7\u5148\u786E\u8BA4 ${directive.pendingHypotheses.length} \u9879\u667A\u80FD\u63A8\u6F14\u7ED3\u679C`,
        directive
      };
    }
    this.syncFactsToCoreTwoPass();
    const coreValid = this.core.validateAll();
    if (!coreValid || directive.missingExceptions.length > 0 || directive.sovereignActions.length > 0) {
      return {
        ok: false,
        status: "blocked",
        reason: directive.missingExceptions.length > 0 ? `\u8FD8\u5DEE ${directive.missingExceptions.length} \u9879\u5FC5\u586B\u4FE1\u606F\u5F85\u8865\u5145` : directive.sovereignActions.length > 0 ? `\u8BF7\u672C\u4EBA\u5B8C\u6210\uFF1A${directive.sovereignActions.map((s) => s.label).join("\u3001")}` : "\u8BF7\u6838\u5BF9\u683C\u5F0F\u9519\u8BEF\u7684\u680F\u4F4D",
        directive: this.computeSurfaceDirective()
      };
    }
    const data = this.core.collectFormData({ skipVerify: true });
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const provenanceLedger = [...this.facts.values()].map((c) => ({
      key: c.key,
      label: c.label,
      tier: c.tier,
      derivationKind: c.derivationKind,
      sourceEvidenceIds: c.sourceEvidenceIds,
      sourceSummary: c.sourceSummary,
      ...c.derivedFromKeys ? { derivedFromKeys: c.derivedFromKeys } : {},
      reason: c.reason,
      confirmedAt: now
    }));
    this.captureProfileVault();
    return {
      ok: true,
      status: "finalized",
      data,
      provenanceLedger,
      directive
    };
  }
  /**
   * 异步终局确定性门禁（支持 FormCore.collectFormDataAsync 执行 serverValidate 远程校验）：
   * 先通过全部同步门禁；若 FormCore 具备 collectFormDataAsync 且 Schema 含 serverValidate，则执行服务端异步校验（fail-closed）。
   */
  async finalizeAsync() {
    for (const k of this.serverValidateFailedKeys) {
      if (this.core.fields[k]) {
        this.core.fields[k].errMsg = "";
      }
    }
    this.serverValidateFailedKeys.clear();
    const syncResult = this.finalize();
    if (!syncResult.ok) return syncResult;
    const serverValidateKeys = [...this.itemsByKey.values()].filter((it) => Boolean(it.serverValidate) && this.shadowVisibleKeys.has(it.key)).map((it) => it.key);
    if (!this.runServerValidate || serverValidateKeys.length === 0 || typeof this.core.collectFormDataAsync !== "function") {
      return syncResult;
    }
    const recordServerValidateErrors = () => {
      for (const k of serverValidateKeys) {
        if (this.core.fields[k]?.errMsg) {
          this.serverValidateFailedKeys.add(k);
        }
      }
    };
    try {
      const asyncData = await this.core.collectFormDataAsync();
      const postDirective = this.computeSurfaceDirective();
      if (postDirective.validationErrors.length > 0) {
        recordServerValidateErrors();
        return {
          ok: false,
          status: "blocked",
          reason: postDirective.validationErrors[0]?.message || "\u670D\u52A1\u7AEF\u6821\u9A8C\u672A\u901A\u8FC7",
          directive: postDirective
        };
      }
      return {
        ...syncResult,
        data: asyncData ?? syncResult.data,
        directive: postDirective
      };
    } catch (err) {
      recordServerValidateErrors();
      const postDirective = this.computeSurfaceDirective();
      const msg = err?.message ? String(err.message) : "\u670D\u52A1\u7AEF\u6821\u9A8C\u5931\u8D25";
      return {
        ok: false,
        status: "blocked",
        reason: postDirective.validationErrors[0]?.message || msg,
        directive: postDirective
      };
    }
  }
  /**
   * 确定性计算当前最优 SurfaceDirective（供 2.0 界面或 A2UI/MCP Elicitation 渲染消费）。
   */
  computeSurfaceDirective() {
    const allItems = collectSchemaItems(this.schema);
    const verifiedClaims = [...this.facts.values()].filter(
      (c) => !this.conflicts.has(c.key) && (this.shadowVisibleKeys.has(c.key) || c.derivationKind === "deterministic_rule")
    );
    const pendingHypotheses = [...this.hypotheses.values()].filter((h) => h.status === "active" && h.confidenceBand !== "low" && this.shadowVisibleKeys.has(h.key));
    const weakSuggestions = [...this.hypotheses.values()].filter((h) => h.status === "active" && h.confidenceBand === "low" && this.shadowVisibleKeys.has(h.key));
    const conflicts = [...this.conflicts.values()];
    const missingExceptions = [];
    const validationErrors = [];
    const sovereignActions = [];
    let totalRequired = 0;
    let filledRequired = 0;
    for (const item of allItems) {
      if (!this.shadowVisibleKeys.has(item.key)) continue;
      const f = this.core.fields[item.key] || {};
      const required = Boolean(f.required ?? item.required);
      const policy = this.getEffectivePolicy(item);
      const itemOptions = this.getEffectiveOptions(item) || null;
      const fact = this.facts.get(item.key);
      const hypo = pendingHypotheses.find((h) => h.key === item.key);
      const currentVal = fact ? fact.value : f.value;
      const hasSatisfied = Boolean(fact) || isFilledForItem(item, currentVal);
      let itemRuleErr = "";
      if (!isEmptyFieldValue(currentVal) && typeof currentVal !== "object" && Array.isArray(item.rules)) {
        for (const r of item.rules) {
          if (r && r.type === "regex" && r.regex) {
            try {
              if (!new RegExp(r.regex).test(String(currentVal).trim())) {
                itemRuleErr = String(r.message || `${item.label || item.key}\u683C\u5F0F\u4E0D\u6B63\u786E`);
                break;
              }
            } catch {
            }
          }
        }
      }
      const effectiveErr = String(f.errMsg || itemRuleErr || "");
      if (required) {
        totalRequired++;
        if (hasSatisfied && !effectiveErr && !this.conflicts.has(item.key)) filledRequired++;
      }
      if (effectiveErr) {
        validationErrors.push({
          kind: "VALIDATION_ERROR",
          key: item.key,
          label: item.label || item.key,
          type: item.type,
          required,
          blocking: true,
          message: effectiveErr,
          placeholder: item.placeholder || "",
          options: itemOptions,
          currentValue: currentVal
        });
      }
      if (policy === "forbidden") {
        if (required && !hasSatisfied) {
          sovereignActions.push({
            kind: "SOVEREIGN_ACTION",
            key: item.key,
            label: item.label || item.key,
            type: item.type,
            required: true,
            blocking: true,
            message: `\u9700\u672C\u4EBA\u5B8C\u6210\u300C${item.label || item.key}\u300D`,
            currentValue: currentVal
          });
        }
        continue;
      }
      if (required && !hasSatisfied && !hypo && !this.conflicts.has(item.key)) {
        const partialAddr = this.partialAddressHints.get(item.key);
        missingExceptions.push({
          kind: "MISSING_DECISION",
          key: item.key,
          label: item.label || item.key,
          type: item.type,
          required: true,
          blocking: true,
          message: partialAddr ? `\u5DF2\u6309\u300C${partialAddr.raw}\u300D\u53CD\u89E3\u6790\u4E3A\u300C${partialAddr.prefix}\u300D\uFF0C\u8BF7\u7EE7\u7EED\u8865\u5145\u533A\u53BF\u4E0E\u8857\u9053\u95E8\u724C` : `\u8BF7\u8865\u5145\u300C${item.label || item.key}\u300D`,
          placeholder: item.placeholder || "",
          options: itemOptions,
          min: typeof item.props?.min === "number" ? item.props.min : void 0,
          max: typeof item.props?.max === "number" ? item.props.max : void 0,
          suffix: item.props?.suffix || "",
          currentValue: partialAddr ? partialAddr.prefix : currentVal
        });
      }
    }
    const topicHints = (this.schema.groups || []).filter(
      (g) => Boolean(g.title) && (g.items || []).some((i) => this.getEffectivePolicy(i) !== "forbidden")
    ).map((g) => String(g.title));
    if (topicHints.length === 0) {
      const topLabels = allItems.filter((i) => this.shadowVisibleKeys.has(i.key) && this.getEffectivePolicy(i) !== "forbidden").slice(0, 4).map((i) => i.label || i.key);
      topicHints.push(...topLabels);
    }
    const hasEvidenceDocUpload = allItems.some(
      (i) => i.type === "fileUpload" || i.type === "imageUpload" && (i.required === true || /(license|营业执照|resume|简历|cert|证件|id_?card|invoice|发票|contract|合同|card|名片)/i.test(
        `${i.key} ${i.label || ""}`
      ))
    );
    const suggestedArtifacts = [];
    if (allItems.some((i) => /license|营业执照/i.test(`${i.key} ${i.label || ""}`))) suggestedArtifacts.push("\u8425\u4E1A\u6267\u7167\u7167\u7247");
    if (allItems.some((i) => /resume|简历/i.test(`${i.key} ${i.label || ""}`))) suggestedArtifacts.push("\u7B80\u5386\u6587\u4EF6\u6216\u622A\u56FE");
    if (allItems.some((i) => /company|单位|企业/i.test(`${i.key} ${i.label || ""}`))) suggestedArtifacts.push("\u540D\u7247\u6216\u4E00\u6BB5\u5DE5\u4F5C\u7B80\u4ECB");
    if (suggestedArtifacts.length === 0) suggestedArtifacts.push("\u4E00\u6BB5\u53E3\u8FF0\u3001\u5FAE\u4FE1\u6587\u5B57\u6216\u76F8\u5173\u622A\u56FE");
    const nonSovereignVisibleCount = allItems.filter(
      (i) => this.shadowVisibleKeys.has(i.key) && this.getEffectivePolicy(i) !== "forbidden"
    ).length;
    const isLightDirectSchema = nonSovereignVisibleCount <= 8 && !hasEvidenceDocUpload;
    const hasAnyProgress = verifiedClaims.length > 0 || pendingHypotheses.length > 0 || weakSuggestions.length > 0 || conflicts.length > 0 || this.partialAddressHints.size > 0;
    let mode;
    if (this.forceAllFieldsView || isLightDirectSchema) {
      mode = "micro_direct";
    } else if (!hasAnyProgress) {
      mode = "evidence_canvas";
    } else if (pendingHypotheses.length === 0 && conflicts.length === 0 && missingExceptions.length === 0 && validationErrors.length === 0) {
      mode = "sovereign_signoff";
    } else {
      mode = "review_and_exceptions";
    }
    const specFields = this.buildSpeculativeRuntimeFields();
    const recallPreview = this.profileVault ? this.profileVault.previewRecall(this.schema, specFields, {
      dictionaryBundle: this.dictionaryBundle,
      slotResolvers: this.slotResolvers,
      policyResolver: this.policyResolver
    }) : [];
    const enrCtx = {
      schema: this.schema,
      activeSlice: buildActiveContextSlice(this.schema, specFields, {
        locale: this.locale,
        dictionaryBundle: this.dictionaryBundle,
        policyResolver: this.policyResolver,
        riskResolver: this.riskResolver
      }),
      facts: this.facts,
      activeHypotheses: this.hypotheses,
      evidenceList: this.evidenceList,
      depth: 0,
      locale: this.locale,
      profileVault: this.profileVault,
      dictionaryBundle: this.dictionaryBundle,
      runtimeFields: specFields,
      policyResolver: this.policyResolver
    };
    const enrichmentRequests = [
      ...buildEnrichmentRequests(enrCtx),
      ...buildLandmarkAddressEnrichmentRequests(enrCtx)
    ];
    const canFinalize = pendingHypotheses.length === 0 && conflicts.length === 0 && missingExceptions.length === 0 && validationErrors.length === 0 && sovereignActions.length === 0;
    return {
      mode,
      topicHints,
      suggestedArtifacts,
      verifiedClaims,
      pendingHypotheses,
      weakSuggestions,
      conflicts,
      missingExceptions,
      validationErrors,
      sovereignActions,
      enrichmentRequests,
      activeHandoffs: [...this.activeHandoffs],
      evidenceList: [...this.evidenceList],
      recallCount: recallPreview.length,
      recallLabels: recallPreview.map((r) => r.label),
      progress: {
        filledRequired,
        totalRequired,
        remainingExceptions: missingExceptions.length,
        pendingHypothesesCount: pendingHypotheses.length,
        conflictsCount: conflicts.length,
        percent: totalRequired === 0 ? 100 : Math.round(filledRequired / totalRequired * 100)
      },
      canFinalize
    };
  }
};

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/cognitive/bridge.ts
function projectFieldOverlays(session, directive) {
  const overlays = {};
  const verifiedByKey = new Map(directive.verifiedClaims.map((c) => [c.key, c]));
  const hypoByKey = new Map(
    [...directive.pendingHypotheses, ...directive.weakSuggestions].map((h) => [h.key, h])
  );
  const conflictByKey = new Map(directive.conflicts.map((c) => [c.key, c]));
  const errByKey = new Map(directive.validationErrors.map((e) => [e.key, e]));
  const sovereignByKey = new Map(directive.sovereignActions.map((s) => [s.key, s]));
  for (const group of session.schema.groups || []) {
    for (const item of group.items || []) {
      const k = item.key;
      const f = session.core.fields[k] || {};
      const visible = typeof f.visible === "boolean" ? f.visible : item.visible !== false;
      const required = Boolean(f.required ?? item.required);
      const conflict = conflictByKey.get(k);
      const err = errByKey.get(k);
      const sovereign = sovereignByKey.get(k);
      const hypo = hypoByKey.get(k);
      const verified = verifiedByKey.get(k);
      if (conflict) {
        overlays[k] = {
          key: k,
          status: "conflict",
          visible,
          required,
          claim: conflict,
          alternatives: conflict.alternatives,
          message: conflict.reason,
          canConfirm: true,
          canReject: false,
          canCompleteSovereign: false
        };
      } else if (err) {
        overlays[k] = {
          key: k,
          status: "error",
          visible,
          required,
          claim: verified || hypo,
          message: err.message,
          canConfirm: false,
          canReject: false,
          canCompleteSovereign: Boolean(sovereign)
        };
      } else if (sovereign) {
        overlays[k] = {
          key: k,
          status: "sovereign_pending",
          visible,
          required,
          message: sovereign.message,
          canConfirm: false,
          canReject: false,
          canCompleteSovereign: true
        };
      } else if (hypo) {
        overlays[k] = {
          key: k,
          status: "hypothesis",
          visible,
          required,
          claim: hypo,
          alternatives: hypo.alternatives,
          message: hypo.reason,
          canConfirm: true,
          canReject: true,
          canCompleteSovereign: false
        };
      } else if (verified) {
        overlays[k] = {
          key: k,
          status: "verified",
          visible,
          required,
          claim: verified,
          message: verified.reason,
          canConfirm: false,
          canReject: false,
          canCompleteSovereign: false
        };
      } else {
        overlays[k] = {
          key: k,
          status: "idle",
          visible,
          required,
          canConfirm: false,
          canReject: false,
          canCompleteSovereign: false
        };
      }
    }
  }
  return overlays;
}
function createFormCoreIntakeBridge(sessionOrOptions) {
  const session = sessionOrOptions instanceof CognitiveIntakeSession ? sessionOrOptions : new CognitiveIntakeSession(sessionOrOptions);
  const listeners = /* @__PURE__ */ new Set();
  let internalWriteDepth = 0;
  let disposed = false;
  const buildSnapshot = (directive) => {
    const dir = directive || session.computeSurfaceDirective();
    return {
      directive: dir,
      overlays: projectFieldOverlays(session, dir)
    };
  };
  let latestSnapshot = buildSnapshot();
  const emit = (directive) => {
    latestSnapshot = buildSnapshot(directive);
    for (const fn of [...listeners]) {
      try {
        fn(latestSnapshot);
      } catch {
      }
    }
    return latestSnapshot;
  };
  const withInternalWrite = async (fn) => {
    internalWriteDepth++;
    try {
      return await fn();
    } finally {
      internalWriteDepth--;
    }
  };
  const onCoreAfterChange = (payload) => {
    if (disposed || internalWriteDepth > 0) return;
    const key = typeof payload?.key === "string" ? payload.key : "";
    if (!key) return;
    const value = payload.value !== void 0 ? payload.value : session.core.fields[key]?.value;
    void withInternalWrite(async () => {
      const dir = await session.setManualField(key, value);
      emit(dir);
    });
  };
  if (typeof session.core.on === "function") {
    session.core.on("afterChange", onCoreAfterChange);
  }
  return {
    session,
    getSnapshot() {
      return latestSnapshot;
    },
    getFieldOverlay(key) {
      return latestSnapshot.overlays[key];
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async ingestText(text, options) {
      const dir = await withInternalWrite(
        () => session.ingestEvidence({
          kind: options?.kind || "utterance",
          text,
          summary: options?.summary,
          fastWave0: options?.fastWave0,
          runEntityEnrichmentInline: options?.runEntityEnrichmentInline
        })
      );
      return emit(dir);
    },
    async ingestImage(imageBase64, options) {
      const dir = await withInternalWrite(
        () => session.ingestEvidence({
          kind: "image",
          imageBase64,
          text: options?.hintText,
          imageOptions: options?.imageOptions,
          attachmentRef: options?.attachmentRef,
          summary: options?.summary,
          runEntityEnrichmentInline: options?.runEntityEnrichmentInline
        })
      );
      return emit(dir);
    },
    async confirmField(key, choiceIndexOrValue) {
      const dir = await withInternalWrite(
        () => choiceIndexOrValue !== void 0 ? session.confirmHypothesisAlternative(key, choiceIndexOrValue) : session.confirmHypotheses([key])
      );
      return emit(dir);
    },
    async confirmAllHypotheses() {
      const dir = await withInternalWrite(() => session.confirmHypotheses());
      return emit(dir);
    },
    async rejectField(key) {
      const dir = await withInternalWrite(() => session.rejectHypotheses([key]));
      return emit(dir);
    },
    async resolveConflict(key, chosenValue) {
      const dir = await withInternalWrite(() => session.resolveConflict(key, chosenValue));
      return emit(dir);
    },
    async completeSovereignAction(key, value, options) {
      const dir = await withInternalWrite(() => session.completeSovereignAction(key, value, options));
      return emit(dir);
    },
    async refreshRemoteOptions(targetKeys) {
      const refreshed = await withInternalWrite(() => session.refreshRemoteOptions(targetKeys));
      emit();
      return refreshed;
    },
    finalize() {
      const res = session.finalize();
      emit(res.directive);
      return res;
    },
    async finalizeAsync() {
      const res = await withInternalWrite(() => session.finalizeAsync());
      emit(res.directive);
      return res;
    },
    dispose() {
      disposed = true;
      listeners.clear();
      if (typeof session.core.off === "function") {
        session.core.off("afterChange", onCoreAfterChange);
      }
    }
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/providers/adapters.ts
var BROWSER_VAULT_STORAGE_KEY = "apf_cip_local_vault_v1";
function getSafeStorage() {
  try {
    const g = typeof globalThis !== "undefined" ? globalThis : null;
    if (g && g.localStorage && typeof g.localStorage.getItem === "function") return g.localStorage;
  } catch {
  }
  return null;
}
function createBrowserLocalVaultProvider(storageKey = BROWSER_VAULT_STORAGE_KEY) {
  return {
    id: "vault:browser-local",
    getSnapshot() {
      const ls = getSafeStorage();
      if (!ls) return null;
      try {
        const raw = ls.getItem(storageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.entries || Object.keys(parsed.entries).length === 0) return null;
        if (parsed.isDemoSeed === true || parsed.sourceKind === "demo_seed") return null;
        return {
          ownerLabel: String(parsed.ownerLabel || "\u6211\u7684\u672C\u673A\u8D44\u6599\u888B"),
          sourceKind: "local_storage",
          entries: parsed.entries,
          updatedAt: String(parsed.updatedAt || (/* @__PURE__ */ new Date()).toISOString())
        };
      } catch {
        return null;
      }
    },
    saveRecords(entries, ownerLabel) {
      const ls = getSafeStorage();
      if (!ls) return 0;
      const existing = this.getSnapshot();
      const merged = { ...existing?.entries || {}, ...entries };
      const keys = Object.keys(entries);
      if (keys.length === 0) return 0;
      const resolvedOwner = ownerLabel || merged.full_name?.displayValue ? `${ownerLabel || merged.full_name?.displayValue}\u7684\u8D44\u6599\u888B` : existing?.ownerLabel || "\u6211\u7684\u672C\u673A\u8D44\u6599\u888B";
      const payload = {
        version: 1,
        ownerLabel: resolvedOwner,
        sourceKind: "local_storage",
        isDemoSeed: false,
        entries: merged,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      try {
        ls.setItem(storageKey, JSON.stringify(payload));
        return keys.length;
      } catch {
        return 0;
      }
    },
    clear() {
      const ls = getSafeStorage();
      if (!ls) return;
      try {
        ls.removeItem(storageKey);
      } catch {
      }
    }
  };
}
function createHostProfileVaultProvider(hostProfile) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const entries = {};
  for (const [k, v] of Object.entries(hostProfile.entries || {})) {
    if (!v || !String(v.value ?? "").trim()) continue;
    const val = String(v.value).trim();
    entries[k] = {
      canonicalKey: k,
      label: v.label || k,
      value: val,
      displayValue: v.displayValue || val,
      isPii: v.isPii,
      updatedAt: now
    };
  }
  return {
    id: "vault:host-account",
    getSnapshot() {
      if (Object.keys(entries).length === 0) return null;
      return {
        ownerLabel: hostProfile.ownerLabel || "\u5F53\u524D\u767B\u5F55\u8D26\u53F7\u8D44\u6599",
        sourceKind: "host_account",
        entries,
        updatedAt: now
      };
    }
  };
}
function createEnrichmentProviderFromSpis(options) {
  return createExternalEnrichmentProvider({
    id: "external:spi-enrichment",
    timeoutMs: options.timeoutMs,
    cacheTtlMs: options.cacheTtlMs,
    async lookup(query, signal) {
      const looksLikeAddress = /(市|区|县|省|路|街|道|号|新城|小区|大厦|园区|广场)/.test(query);
      if (looksLikeAddress && options.address) {
        const addr = await options.address.resolve(query, { signal });
        if (addr && addr.fullAddress) {
          return {
            canonicalName: addr.fullAddress,
            address: addr.fullAddress,
            sourceLabel: addr.providerName || options.address.displayName
          };
        }
      }
      if (options.company) {
        const comp = await options.company.lookup(query, signal);
        if (comp) {
          return {
            canonicalName: comp.officialName,
            address: comp.registeredAddress,
            orgTypeKeywords: comp.companyTypeKeywords,
            rawTypeText: comp.rawTypeText,
            sourceLabel: comp.providerName || options.company.displayName
          };
        }
      }
      if (!looksLikeAddress && options.address) {
        const addr = await options.address.resolve(query, { signal });
        if (addr && addr.fullAddress) {
          return {
            canonicalName: addr.fullAddress,
            address: addr.fullAddress,
            sourceLabel: addr.providerName || options.address.displayName
          };
        }
      }
      return null;
    }
  });
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/providers/prism.ts
var PrismGatewayError = class extends Error {
  constructor(message, opts) {
    super(message);
    this.name = "PrismGatewayError";
    this.status = opts.status;
    this.code = opts.code;
    this.reqId = opts.reqId;
    this.retryAfterSec = opts.retryAfterSec;
    this.retryable = Boolean(opts.retryable);
  }
};
function inferAudioMimeType(audioBase64, explicitMimeType) {
  const direct = String(explicitMimeType || "").trim();
  if (direct) return direct;
  const match = String(audioBase64 || "").trim().match(/^data:([^;,]+)[;,]/i);
  return match ? match[1].trim().toLowerCase() : "audio/webm";
}
function readHeader(headers, name) {
  if (!headers) return void 0;
  const target = name.toLowerCase();
  if (typeof headers.get === "function") {
    const val = headers.get(name) ?? headers.get(target);
    return val === null || val === void 0 ? void 0 : String(val);
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && v !== void 0) {
      return Array.isArray(v) ? String(v[0] ?? "") : String(v);
    }
  }
  return void 0;
}
function parseRetryAfterSec(raw) {
  if (!raw) return void 0;
  const trimmed = String(raw).trim();
  if (!trimmed) return void 0;
  const num = Number(trimmed);
  if (Number.isFinite(num) && num >= 0) {
    return Math.min(10, Math.max(0, num));
  }
  const ts = Date.parse(trimmed);
  if (Number.isFinite(ts)) {
    return Math.min(10, Math.max(0, (ts - Date.now()) / 1e3));
  }
  return void 0;
}
function sleepWithSignal(ms, signal) {
  if (ms <= 0) return Promise.resolve();
  if (signal?.aborted) {
    return Promise.reject(new Error("\u8BF7\u6C42\u5DF2\u53D6\u6D88"));
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error("\u8BF7\u6C42\u5DF2\u53D6\u6D88"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener?.("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener?.("abort", onAbort, { once: true });
  });
}
function createWxHeaderWrapper(rawHeader) {
  const normalized = {};
  if (rawHeader && typeof rawHeader === "object") {
    for (const [k, v] of Object.entries(rawHeader)) {
      if (v !== void 0 && v !== null) normalized[k.toLowerCase()] = String(v);
    }
  }
  return {
    get(name) {
      return normalized[String(name || "").toLowerCase()] ?? null;
    }
  };
}
function extractPrismHotwordsFromSchema(schema, extraHotwords = [], maxWords = 64) {
  const words = [];
  const seen = /* @__PURE__ */ new Set();
  const addWord = (raw) => {
    const cleaned = String(raw || "").replace(/[（(][^）)]*[）)]/g, "").replace(/[：:？?！!。，,、*]/g, " ").trim();
    if (!cleaned) return;
    for (const part of cleaned.split(/[/|｜\s]+/)) {
      const w = part.trim();
      if (w.length < 2 || w.length > 16) continue;
      if (/^(其他|无|否|是|选填|必填|请输入|请选择)$/.test(w)) continue;
      if (seen.has(w)) continue;
      seen.add(w);
      words.push(w);
    }
  };
  for (const hw of Array.isArray(extraHotwords) ? extraHotwords : []) {
    addWord(hw);
  }
  const groups = Array.isArray(schema?.groups) ? schema.groups : [];
  for (const grp of groups) {
    const items = Array.isArray(grp?.items) ? grp.items : [];
    for (const item of items) {
      if (!item || item.type === "agreement" || item.type === "signature") continue;
      const opts = item.initOptions || item.options || item.props?.options || [];
      if (Array.isArray(opts)) {
        for (const o of opts) {
          addWord(typeof o === "string" ? o : o?.name || o?.label);
        }
      }
      if (typeof item.label === "string" && item.label.length >= 2 && item.label.length <= 8) {
        addWord(item.label);
      }
    }
  }
  return words.slice(0, Math.max(1, maxWords));
}
function resolveDefaultFetch() {
  if (typeof globalThis !== "undefined" && typeof globalThis.fetch === "function") {
    return (url, init) => globalThis.fetch(url, init);
  }
  const wxObj = typeof globalThis !== "undefined" ? globalThis.wx : null;
  if (wxObj && typeof wxObj.request === "function") {
    return (url, init) => new Promise((resolve, reject) => {
      const task = wxObj.request({
        url,
        method: init?.method || "POST",
        header: init?.headers || {},
        data: typeof init?.body === "string" ? JSON.parse(init.body) : init?.body,
        dataType: "json",
        success(res) {
          const status = Number(res?.statusCode) || 200;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            headers: createWxHeaderWrapper(res?.header),
            async json() {
              return res?.data ?? {};
            }
          });
        },
        fail(err) {
          reject(new Error(err?.errMsg || "\u5FAE\u4FE1\u5C0F\u7A0B\u5E8F\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25"));
        }
      });
      if (init?.signal && task && typeof task.abort === "function") {
        init.signal.addEventListener?.("abort", () => task.abort(), { once: true });
      }
    });
  }
  throw new Error("\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u7F3A\u5C11 fetch \u6216 wx.request\uFF0C\u8BF7\u901A\u8FC7 fetchImpl \u4F20\u5165 HTTP \u5BA2\u6237\u7AEF");
}
async function fetchPrismJsonWithRetry(opts) {
  const maxRetries = Math.max(0, Math.floor(opts.maxRetries));
  const baseDelayMs = Math.max(0, opts.retryDelayMs);
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await opts.doFetch(opts.url, { ...opts.init, signal: opts.signal });
    const data = await res.json().catch(() => ({}));
    const retryAfterSec = parseRetryAfterSec(readHeader(res.headers, "retry-after"));
    const isBusyStatus = res.status === 429 || res.status === 503;
    if (opts.partialDegradeOnBusy && isBusyStatus) {
      return { ok: true, text: "", isFinal: false, busy: true };
    }
    if (res.ok && data?.ok !== false) {
      return data && typeof data === "object" ? data : {};
    }
    const code = typeof data?.code === "string" ? data.code : void 0;
    const reqId = typeof data?.reqId === "string" ? data.reqId : void 0;
    const retryable = isBusyStatus;
    if (retryable && attempt < maxRetries) {
      const delayMs = retryAfterSec !== void 0 ? Math.min(1e4, Math.round(retryAfterSec * 1e3)) : Math.min(1e4, baseDelayMs * Math.pow(2, attempt));
      await sleepWithSignal(delayMs, opts.signal);
      continue;
    }
    const baseMsg = data?.error || data?.message || `${opts.serviceLabel} (${res.status})`;
    const suffixParts = [code ? `code=${code}` : "", reqId ? `reqId=${reqId}` : ""].filter(Boolean);
    const fullMsg = suffixParts.length > 0 ? `${baseMsg} [${suffixParts.join(", ")}]` : String(baseMsg);
    throw new PrismGatewayError(fullMsg, {
      status: res.status,
      code,
      reqId,
      retryAfterSec,
      retryable
    });
  }
  throw new PrismGatewayError(`${opts.serviceLabel} (503)`, { status: 503, retryable: true });
}
function createPrismSpeechProvider(options) {
  const endpoint = String(options?.baseUrl || "").replace(/\/+$/, "");
  if (!endpoint) throw new Error("createPrismSpeechProvider requires `baseUrl`.");
  const apiKey = String(options.apiKey || "").trim();
  const doFetch = options.fetchImpl || resolveDefaultFetch();
  const maxRetries = typeof options.maxRetries === "number" ? options.maxRetries : 2;
  const retryDelayMs = typeof options.retryDelayMs === "number" ? options.retryDelayMs : 500;
  let activeHotwords = extractPrismHotwordsFromSchema(options.schema, options.hotwords || []);
  const buildHeaders = () => {
    const headers = { "Content-Type": "application/json" };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    return headers;
  };
  return {
    id: "prism-inference:speech",
    displayName: "Prism \u79C1\u6709\u9AD8\u7CBE\u5EA6\u8BED\u97F3\uFF08\u8868\u5355\u70ED\u8BCD\u589E\u5F3A\uFF09",
    setFormSchema(nextSchema, extraHotwords = []) {
      activeHotwords = extractPrismHotwordsFromSchema(nextSchema, extraHotwords);
      return activeHotwords.slice();
    },
    getHotwords() {
      return activeHotwords.slice();
    },
    async checkReady(signal) {
      const headers = {};
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const res = await doFetch(`${endpoint}/v1/ready`, {
        method: "GET",
        headers,
        signal
      });
      const detail = await res.json().catch(() => void 0);
      return {
        ready: res.ok && detail?.ok !== false,
        status: res.status,
        ...detail && typeof detail === "object" ? { detail } : {}
      };
    },
    async fetchHotwordsFromSchema(schema, extraHotwords = [], signal) {
      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/asr/hotwords/from-schema`,
        init: {
          method: "POST",
          headers: buildHeaders(),
          body: JSON.stringify({
            schema: schema || { groups: [] },
            extraHotwords: Array.isArray(extraHotwords) ? extraHotwords : []
          })
        },
        maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: "Prism \u70ED\u8BCD\u63D0\u70BC\u670D\u52A1\u8C03\u7528\u5931\u8D25"
      });
      const next = Array.isArray(data.hotwords) ? data.hotwords.map((w) => String(w || "").trim()).filter(Boolean) : extractPrismHotwordsFromSchema(schema, extraHotwords);
      activeHotwords = next.slice(0, 64);
      return activeHotwords.slice();
    },
    async transcribe(input, signal) {
      const isPartial = Boolean(input.partial);
      const hotwords = Array.isArray(input.hotwords) ? input.hotwords : activeHotwords;
      const payload = {
        audioBase64: input.audioBase64,
        mimeType: inferAudioMimeType(input.audioBase64, input.mimeType),
        partial: isPartial,
        language: input.language || "zh",
        hotwords
      };
      if (input.schema) payload.schema = input.schema;
      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/asr/transcribe`,
        init: {
          method: "POST",
          headers: buildHeaders(),
          body: JSON.stringify(payload)
        },
        maxRetries: isPartial ? 0 : maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: "Prism \u8BED\u97F3\u670D\u52A1\u8C03\u7528\u5931\u8D25",
        partialDegradeOnBusy: isPartial
      });
      return {
        text: String(data.text || ""),
        isFinal: data.isFinal !== false,
        ...data.busy ? { busy: true } : {},
        elapsedMs: typeof data.elapsedMs === "number" ? data.elapsedMs : void 0,
        durationSec: typeof data.durationSec === "number" ? data.durationSec : void 0,
        ...typeof data.reqId === "string" ? { reqId: data.reqId } : {},
        ...typeof data.rawText === "string" ? { rawText: data.rawText } : {},
        ...Array.isArray(data.corrections) ? { corrections: data.corrections } : {},
        ...typeof data.backend === "string" ? { backend: data.backend } : {},
        ...typeof data.hotwordsApplied === "number" ? { hotwordsApplied: data.hotwordsApplied } : {}
      };
    }
  };
}
function createPrismOcrProvider(options) {
  const endpoint = String(options?.baseUrl || "").replace(/\/+$/, "");
  if (!endpoint) throw new Error("createPrismOcrProvider requires `baseUrl`.");
  const apiKey = String(options.apiKey || "").trim();
  const doFetch = options.fetchImpl || resolveDefaultFetch();
  const maxRetries = typeof options.maxRetries === "number" ? options.maxRetries : 1;
  const retryDelayMs = typeof options.retryDelayMs === "number" ? options.retryDelayMs : 500;
  return {
    id: "prism-inference:ocr",
    displayName: "Prism \u79C1\u6709\u8BC1\u4EF6\u8BC6\u522B",
    async recognize(input, signal) {
      const headers = { "Content-Type": "application/json" };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/ocr/recognize`,
        init: {
          method: "POST",
          headers,
          body: JSON.stringify(input)
        },
        maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: "Prism OCR \u670D\u52A1\u8C03\u7528\u5931\u8D25"
      });
      return data;
    }
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/transport.ts
function createHttpCognitiveTransport(options = {}) {
  const base = String(options.baseUrl || "").replace(/\/+$/, "");
  const doFetch = options.fetchImpl || ((...args) => fetch(...args));
  async function post(path2, body) {
    const res = await doFetch(`${base}${path2}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
    const data = await res.json();
    if (!res.ok || data?.ok === false) {
      throw new Error(data?.error || data?.reason || "\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5");
    }
    return data;
  }
  return {
    start: (sceneId) => post("/api/start", { sceneId }),
    startSchema: (args) => post("/api/start-schema", args),
    refresh: (sessionId) => post("/api/state", { sessionId }),
    ingest: (args) => post("/api/ingest", args),
    ingestStream: async (args, onFrame) => {
      const res = await doFetch(`${base}/api/ingest-stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(args || {})
      });
      if (!res.ok) {
        let msg = "\u6574\u7406\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5";
        try {
          const errData = await res.json();
          msg = errData?.error || msg;
        } catch {
        }
        throw new Error(msg);
      }
      if (!res.body || typeof res.body.getReader !== "function") {
        const fallback = await post("/api/ingest", args);
        onFrame({ stage: "wave1", state: fallback });
        return fallback;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let latestState = null;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl = buf.indexOf("\n");
        while (nl >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (line) {
            try {
              const frame = JSON.parse(line);
              if (frame.stage === "error") throw new Error(frame.error || "\u6574\u7406\u5931\u8D25");
              if (frame.state) latestState = frame.state;
              onFrame(frame);
            } catch (err) {
              if (err instanceof Error && err.message !== "Unexpected end of JSON input") throw err;
            }
          }
          nl = buf.indexOf("\n");
        }
      }
      if (buf.trim()) {
        const frame = JSON.parse(buf.trim());
        if (frame.stage === "error") throw new Error(frame.error || "\u6574\u7406\u5931\u8D25");
        if (frame.state) latestState = frame.state;
        onFrame(frame);
      }
      return latestState;
    },
    enrich: (sessionId) => post("/api/enrich", { sessionId }),
    recall: (sessionId) => post("/api/recall", { sessionId }),
    confirmHypotheses: (sessionId, keys) => post("/api/confirm-hypotheses", { sessionId, keys }),
    rejectHypotheses: (sessionId, keys) => post("/api/reject-hypotheses", { sessionId, keys }),
    resolveConflict: (sessionId, key, value) => post("/api/resolve-conflict", { sessionId, key, value }),
    edit: (sessionId, key, value) => post("/api/edit", { sessionId, key, value }),
    toggleMode: (sessionId, forceAllFieldsView) => post("/api/toggle-mode", { sessionId, forceAllFieldsView }),
    finalize: (sessionId, confirmPendingHypotheses) => post("/api/finalize", { sessionId, confirmPendingHypotheses }),
    clearProfile: (sessionId) => post("/api/clear-profile", { sessionId }),
    transcribe: (audioBase64, options2) => post("/api/transcribe", {
      audioBase64,
      partial: Boolean(options2?.partial),
      ...options2?.sessionId ? { sessionId: options2.sessionId } : {},
      ...options2?.mimeType ? { mimeType: options2.mimeType } : {},
      ...options2?.language ? { language: options2.language } : {}
    }),
    createHandoff: (args) => post("/api/handoff/create", args),
    getHandoff: (grantId) => post("/api/handoff/get", { grantId }),
    submitHandoff: (args) => post("/api/handoff/submit", args)
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/stateProjection.ts
function resolveFieldOptions(item, dictBundle) {
  const staticOpts = extractStaticOptions(item);
  if (staticOpts && staticOpts.length > 0) return staticOpts;
  const dictOpts = dictBundle?.dictionaries?.[item.key]?.options;
  if (Array.isArray(dictOpts) && dictOpts.length > 0) {
    return dictOpts.map((o) => ({ code: o.code, name: o.name }));
  }
  return null;
}
function formatHumanSourceTag(claim) {
  if (!claim) return "";
  if (claim.status === "confirmed" && (claim.derivationKind === "semantic_inference" || claim.derivationKind === "entity_enrichment")) {
    return "\u63A8\u6F14\u5DF2\u786E\u8BA4";
  }
  switch (claim.derivationKind) {
    case "document_ocr":
      return "\u56FE\u7247\u8BC6\u522B";
    case "deterministic_rule":
      return claim.reason?.includes("\u6750\u6599\u5373\u6570\u636E") ? "\u6750\u6599\u5373\u6570\u636E" : "\u89C4\u5219\u63A8\u5BFC";
    case "profile_recall":
      return "\u672C\u673A\u6863\u6848";
    case "delegated_handoff":
      return "\u534F\u4F5C\u8865\u586B";
    case "entity_enrichment":
      return "\u4F01\u4E1A\u4FE1\u606F\u5E93";
    case "semantic_inference":
      return "\u5E38\u8BC6\u63A8\u6F14";
    case "direct_input":
      return claim.sourceSummary === "\u672C\u4EBA\u586B\u5199" ? "\u672C\u4EBA\u586B\u5199" : "\u53E3\u8FF0/\u6587\u672C";
    default:
      return claim.sourceSummary || "\u5DF2\u6838\u9A8C";
  }
}
function inferSceneCategory(schema) {
  const items = collectSchemaItems(schema);
  const nonSovereign = items.filter((it) => it.type !== "agreement" && it.type !== "signature");
  return nonSovereign.length <= 5 ? "direct" : "evidence";
}
function buildWorkbenchStateFromSession(opts) {
  const { session, schema, sessionId } = opts;
  const meta = opts.meta || {};
  const directive = session.computeSurfaceDirective();
  const factByKey = new Map(directive.verifiedClaims.map((c) => [c.key, c]));
  const hypByKey = new Map(directive.pendingHypotheses.map((h) => [h.key, h]));
  const weakByKey = new Map(directive.weakSuggestions.map((w) => [w.key, w]));
  const conflictByKey = new Map(directive.conflicts.map((c) => [c.key, c]));
  const errByKey = new Map(directive.validationErrors.map((e) => [e.key, e.message]));
  const allGroups = (schema.groups || []).map((grp) => ({
    key: grp.key,
    title: grp.title || "",
    fields: (grp.items || []).map((item) => {
      const f = session.core.fields[item.key] || {};
      const fact = factByKey.get(item.key);
      const hyp = hypByKey.get(item.key);
      const weak = weakByKey.get(item.key);
      const conflict = conflictByKey.get(item.key);
      const visible = Boolean(fact || hyp || weak || conflict) || directive.missingExceptions.some((m) => m.key === item.key) || directive.sovereignActions.some((s) => s.key === item.key) || (typeof f.visible === "boolean" ? f.visible : item.visible !== false);
      const options = resolveFieldOptions(item, meta.dictionaryBundle);
      const isSovereign = item.type === "agreement" || item.type === "signature";
      const rawVal = fact ? fact.value : f.value;
      const isPii = item.type === "phone" || item.type === "idcard" || item.type === "bankCard" || /(phone|mobile|tel|id_?card|card)/i.test(item.key);
      const isEnSchema = !/[\u4e00-\u9fff]/.test(
        `${schema.title || ""} ${(schema.groups?.[0]?.items || []).slice(0, 3).map((i) => i.label || "").join(" ")}`
      );
      let displayValue = fact?.displayValue || "";
      if (isEnSchema && typeof rawVal === "boolean") {
        const itemProps = item.props || {};
        displayValue = rawVal ? itemProps.activeText || "Yes" : itemProps.inactiveText || "No";
      } else if (isEnSchema && Array.isArray(rawVal) && options) {
        displayValue = rawVal.map((v) => options.find((o) => o.code === String(v))?.name || String(v)).join(", ");
      }
      if (!displayValue && rawVal !== void 0 && rawVal !== null && rawVal !== "") {
        if (item.type === "agreement") displayValue = rawVal ? isEnSchema ? "Agreed" : "\u5DF2\u540C\u610F" : "";
        else if (item.type === "signature") displayValue = rawVal ? isEnSchema ? "Signed" : "\u5DF2\u624B\u5199\u7B7E\u540D" : "";
        else if (item.type === "dateRange" && Array.isArray(rawVal)) {
          displayValue = rawVal.filter(Boolean).join(isEnSchema ? " to " : " \u81F3 ");
        } else if (item.type === "imageUpload" || item.type === "fileUpload") {
          if (Array.isArray(rawVal) && rawVal.length > 0) {
            const first = rawVal[0];
            displayValue = first?.name ? isEnSchema ? `Attached: ${first.name}` : `\u5DF2\u9644\uFF1A${first.name}` : isEnSchema ? `${rawVal.length} file(s)` : `\u5DF2\u9644 ${rawVal.length} \u4EFD`;
          }
        } else if (typeof rawVal === "boolean") {
          const itemProps = item.props || {};
          displayValue = rawVal ? itemProps.activeText || (isEnSchema ? "Yes" : "\u662F") : itemProps.inactiveText || (isEnSchema ? "No" : "\u5426");
        } else if (options) {
          displayValue = Array.isArray(rawVal) ? rawVal.map((v) => options.find((o) => o.code === String(v))?.name || String(v)).join(isEnSchema ? ", " : "\u3001") : options.find((o) => o.code === String(rawVal))?.name || String(rawVal);
        } else {
          const itemProps = item.props || {};
          const sfx = itemProps.suffix || itemProps.unit || "";
          displayValue = `${rawVal}${sfx}`;
        }
      }
      const maskedValue = isPii && displayValue.length >= 7 ? `${displayValue.slice(0, 3)}****${displayValue.slice(-4)}` : displayValue;
      const missingEx = (directive.missingExceptions || []).find((m) => m.key === item.key);
      const hasMissingPrefill = typeof missingEx?.currentValue === "string" && missingEx.currentValue.trim().length > 0 && !String(missingEx.message || "").startsWith("\u8BF7\u8865\u5145");
      const prefillVal = (rawVal === void 0 || rawVal === null || rawVal === "") && hasMissingPrefill ? missingEx.currentValue : rawVal;
      return {
        key: item.key,
        label: item.label || item.key,
        type: item.type,
        required: Boolean(f.required ?? item.required),
        visible,
        isSovereign,
        policy: classifyFieldPolicy(item),
        placeholder: item.placeholder || "",
        props: item.props || {},
        options,
        value: prefillVal,
        displayValue,
        maskedValue,
        isPii,
        errMsg: errByKey.get(item.key) || "",
        tier: conflict ? "conflict" : fact ? "verified" : hyp ? "hypothesis" : weak ? "weak" : "empty",
        sourceTag: fact ? formatHumanSourceTag(fact) : hyp ? formatHumanSourceTag(hyp) : "",
        claimReason: fact?.reason || hyp?.reason || weak?.reason || (hasMissingPrefill ? missingEx.message : ""),
        ...fact?.evidenceQuote ? { evidenceQuote: fact.evidenceQuote } : {}
      };
    })
  }));
  const sovereignFields = allGroups.flatMap((g) => g.fields).filter((f) => f.isSovereign && f.visible);
  const dossierFields = allGroups.flatMap((g) => g.fields).filter((f) => !f.isSovereign && f.visible && (f.tier === "verified" || f.displayValue && f.displayValue.length > 0));
  const totalFields = collectSchemaItems(schema).length;
  const category = meta.category || inferSceneCategory(schema);
  const isEnRoot = !/[\u4e00-\u9fff]/.test(
    `${meta.title || schema.title || ""} ${(schema.groups?.[0]?.items || []).slice(0, 3).map((i) => i.label || "").join(" ")}`
  );
  const sceneTitle = meta.title || schema.title || (isEnRoot ? "Form Intake" : "\u4FE1\u606F\u767B\u8BB0\u8868");
  const scene = {
    id: meta.id || schema.storageKey || "dynamic_schema",
    category,
    title: sceneTitle,
    description: meta.description ?? schema.description ?? "",
    badge: meta.badge || (isEnRoot ? "Smart Intake" : category === "direct" ? "\u8F7B\u77ED\u8868 \xB7 \u76F4\u8FBE\u586B\u5199" : "\u901A\u7528\u667A\u80FD\u8868\u5355"),
    submitCta: meta.submitCta || (isEnRoot ? "Confirm & Submit" : "\u6838\u5BF9\u65E0\u8BEF\uFF0C\u786E\u8BA4\u63D0\u4EA4"),
    issuedTitle: meta.issuedTitle || (isEnRoot ? `${sceneTitle} Submitted` : `${sceneTitle.replace(/表$|申请表$/, "")}\u5DF2\u53D7\u7406`),
    samplePasteLabel: meta.samplePasteLabel,
    samplePasteText: meta.samplePasteText,
    totalFields
  };
  return {
    ok: true,
    sessionId,
    scene,
    directive: {
      ...directive,
      verifiedClaims: directive.verifiedClaims.map((c) => ({ ...c, sourceTag: formatHumanSourceTag(c) })),
      pendingHypotheses: directive.pendingHypotheses.map((h) => ({ ...h, sourceTag: formatHumanSourceTag(h) })),
      weakSuggestions: directive.weakSuggestions.map((w) => ({ ...w, sourceTag: formatHumanSourceTag(w) }))
    },
    forceAllFieldsView: session.forceAllFieldsView,
    allGroups,
    sovereignFields,
    dossierFields,
    hasSavedProfile: Boolean(opts.hasSavedProfile),
    finalized: opts.finalized ?? null,
    scenes: opts.scenes && opts.scenes.length > 0 ? opts.scenes : [
      {
        id: scene.id,
        category: scene.category,
        menuLabel: scene.title,
        badge: scene.badge
      }
    ],
    ...opts.appliedCount !== void 0 ? { appliedCount: opts.appliedCount } : {},
    ...opts.finalizeBlockedReason ? { finalizeBlockedReason: opts.finalizeBlockedReason } : {},
    ...opts.timings ? { timings: opts.timings } : {}
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/localTransport.ts
var registeredFormCoreFactory = null;
function registerDefaultFormCoreFactory(factory) {
  registeredFormCoreFactory = factory;
}
function createDefaultFormCore(schema) {
  if (registeredFormCoreFactory) return registeredFormCoreFactory(schema);
  if (typeof __require === "function") {
    const candidates = ["@agentprismform/core", "../../../../dist/FormCore.js", "../../../../src/FormCore", "../../FormCore.js"];
    for (const id of candidates) {
      try {
        const mod = __require(id);
        const Ctor = mod?.FormCore || mod?.default?.FormCore || mod?.default;
        if (typeof Ctor === "function") return new Ctor(schema);
      } catch {
      }
    }
  }
  throw new Error(
    "Unable to instantiate FormCore: pass `createCore` option or call `registerDefaultFormCoreFactory()`."
  );
}
function randomId(prefix) {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}
function resolveRelativeDateIso(raw) {
  const now = /* @__PURE__ */ new Date();
  const addDays = (delta) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  const zhNextWeek = raw.match(/下周([一二三四五六日天])/);
  if (zhNextWeek) {
    const map = { \u4E00: 1, \u4E8C: 2, \u4E09: 3, \u56DB: 4, \u4E94: 5, \u516D: 6, \u65E5: 7, \u5929: 7 };
    const targetDow = map[zhNextWeek[1]] || 1;
    const curDow = now.getDay() === 0 ? 7 : now.getDay();
    const delta = 7 - curDow + targetDow;
    return { iso: addDays(delta), cue: zhNextWeek[0] };
  }
  const enNextWeek = raw.match(/\bnext\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
  if (enNextWeek) {
    const map = {
      monday: 1,
      tuesday: 2,
      wednesday: 3,
      thursday: 4,
      friday: 5,
      saturday: 6,
      sunday: 7
    };
    const targetDow = map[enNextWeek[1].toLowerCase()] || 1;
    const curDow = now.getDay() === 0 ? 7 : now.getDay();
    const delta = 7 - curDow + targetDow;
    return { iso: addDays(delta), cue: enNextWeek[0] };
  }
  if (/后天/.test(raw)) return { iso: addDays(2), cue: "\u540E\u5929" };
  if (/明天/.test(raw)) return { iso: addDays(1), cue: "\u660E\u5929" };
  if (/\btomorrow\b/i.test(raw)) return { iso: addDays(1), cue: "tomorrow" };
  return null;
}
function parseZhSmallInt(tok) {
  if (/^\d+$/.test(tok)) return Number(tok);
  const map = { \u4E00: 1, \u4E8C: 2, \u4E24: 2, \u4FE9: 2, \u4E09: 3, \u4EE8: 3, \u56DB: 4, \u4E94: 5, \u516D: 6, \u4E03: 7, \u516B: 8, \u4E5D: 9, \u5341: 10 };
  return map[tok] ?? null;
}
var FREE_EMAIL_DOMAINS = /* @__PURE__ */ new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "yahoo.com",
  "qq.com",
  "163.com",
  "126.com",
  "sina.com",
  "foxmail.com",
  "proton.me",
  "protonmail.com"
]);
function createDeterministicLocalAdapter() {
  const EMAIL_RE2 = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
  const URL_RE = /https?:\/\/[^\s,，。；;)]+/i;
  const ISO_DATE_RE = /\b(20\d{2}-\d{2}-\d{2})\b/;
  const PHONE_RE = /(?:\+\d{1,3}[\s-]?\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4}|\b1[3-9]\d{9}\b)/;
  const EN_NAME_RE = /\b(?:i['’]?m|i am|my name is|name is)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/i;
  const ZH_NAME_RE = /(?:我叫|我是|姓名是?)([\u4e00-\u9fa5]{2,4})/;
  const EN_COMPANY_RE = /\b(?:from|at|company|org(?:anization)?|entity)\s+([A-Z][A-Za-z0-9&.\-]*(?:\s+[A-Z][A-Za-z0-9&.\-]*){0,3})/;
  const ZH_COMPANY_RE = /(?:公司(?:是|叫|为|抬头)?|抬头(?:是|为)?|来自)([\u4e00-\u9fa5A-Za-z0-9（）()]{2,20})/;
  return {
    name: "local-deterministic",
    async extract(text, slice) {
      const t0 = Date.now();
      const patch = {};
      const inferred = {};
      const raw = String(text || "").trim();
      if (!raw) return { patch, mentions: {}, elapsedMs: 0 };
      const lowerRaw = raw.toLowerCase();
      const isEn = slice.locale === "en-US";
      const candidates = [
        ...slice.extractableFields || [],
        ...slice.conditionalFields || [],
        ...slice.mentionFields || []
      ];
      for (const f of candidates) {
        if (f.type === "agreement" || f.type === "signature") continue;
        const labelStr = String(f.label || f.key);
        const escapedLabel = labelStr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const escapedKey = String(f.key).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const kvRe = new RegExp(`(?:${escapedLabel}|${escapedKey})\\s*[:\uFF1A=\u662F\u4E3A]\\s*([^,\uFF0C\u3002\uFF1B;\\n]+)`, "i");
        const m = raw.match(kvRe);
        if (m && m[1]) {
          const val = m[1].trim();
          if (f.options && f.options.length > 0) {
            const valLow = val.toLowerCase();
            if (f.type === "checkboxGroup") {
              const hits = f.options.filter((o) => {
                const n = o.name.toLowerCase();
                const c = o.code.toLowerCase();
                return valLow.includes(n) || valLow.includes(c);
              }).map((o) => o.code);
              if (hits.length > 0) patch[f.key] = hits;
            } else {
              const hit = f.options.find((o) => {
                const n = o.name.toLowerCase();
                const c = o.code.toLowerCase();
                return n === valLow || c === valLow || valLow.includes(n) || n.includes(valLow);
              });
              if (hit) patch[f.key] = hit.code;
            }
          } else if (f.type === "switch") {
            if (/^(true|yes|y|1|是|需要|要|开)$/i.test(val)) patch[f.key] = true;
            else if (/^(false|no|n|0|否|不需要|不要|关)$/i.test(val)) patch[f.key] = false;
          } else if (f.type === "number" || f.type === "stepper" || f.type === "slider" || f.type === "rate") {
            const num = Number(val.replace(/[^\d.-]/g, ""));
            if (Number.isFinite(num)) patch[f.key] = num;
          } else {
            patch[f.key] = val;
          }
          continue;
        }
        if (f.options && f.options.length > 0) {
          if (f.type === "checkboxGroup") {
            const hits = f.options.filter((o) => {
              const n = o.name.toLowerCase();
              const c = o.code.toLowerCase();
              return n.length >= 2 && lowerRaw.includes(n) || c.length >= 3 && lowerRaw.includes(c);
            }).map((o) => o.code);
            if (hits.length > 0) patch[f.key] = hits;
            continue;
          }
          const hit = f.options.find((o) => {
            const n = o.name.toLowerCase();
            const c = o.code.toLowerCase();
            if (n.length >= 2 && lowerRaw.includes(n)) return true;
            if (c.length >= 2 && new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(raw)) {
              return true;
            }
            return false;
          });
          if (hit) {
            patch[f.key] = hit.code;
            continue;
          }
          if (/transport|交通/i.test(`${f.key} ${labelStr}`)) {
            const flyCue = raw.match(/(?:飞去|飞往|飞[\u4e00-\u9fa5]{2}|坐航班|搭航班|\bfly(?:ing)?\s+to\b)/i);
            const driveCue = raw.match(/(?:开车去|自己开车|\bdriv(?:e|ing)\b)/i);
            if (flyCue) {
              const opt = f.options.find((o) => /飞机|flight|air|plane/i.test(`${o.name} ${o.code}`));
              if (opt) {
                inferred[f.key] = {
                  value: opt.code,
                  confidence: "medium",
                  reason: isEn ? `Inferred from "${flyCue[0]}"` : `\u7531\u53E3\u8BED\u201C${flyCue[0]}\u201D\u63A8\u6D4B\u4E3A${opt.name}`
                };
                continue;
              }
            }
            if (driveCue) {
              const opt = f.options.find((o) => /自驾|car|drive/i.test(`${o.name} ${o.code}`));
              if (opt) {
                inferred[f.key] = {
                  value: opt.code,
                  confidence: "medium",
                  reason: isEn ? `Inferred from "${driveCue[0]}"` : `\u7531\u53E3\u8BED\u201C${driveCue[0]}\u201D\u63A8\u6D4B\u4E3A${opt.name}`
                };
                continue;
              }
            }
          }
          if (/hotel|酒店|住宿/i.test(`${f.key} ${labelStr}`)) {
            const hotelCue = raw.match(/(?:帮订个?酒店|订个?酒店|代订酒店|住[\u4e00-\u9fa5]{2,4}边?|\bbook\s+(?:a\s+)?hotel\b|\bneed\s+(?:a\s+)?hotel\b)/i);
            if (hotelCue) {
              const yesOpt = f.options.find((o) => /yes|需要|代订|true/i.test(`${o.code} ${o.name}`));
              if (yesOpt) {
                inferred[f.key] = {
                  value: yesOpt.code,
                  confidence: "medium",
                  reason: isEn ? `Inferred from "${hotelCue[0]}"` : `\u7531\u201C${hotelCue[0]}\u201D\u63A8\u6D4B\u9700\u8981\u9152\u5E97\u4EE3\u8BA2`
                };
                continue;
              }
            }
          }
        }
        if (/email|mail/i.test(f.key) || /邮箱|email/i.test(labelStr)) {
          const em = raw.match(EMAIL_RE2);
          if (em) {
            patch[f.key] = em[0];
            continue;
          }
        }
        if (/url|website|site|link/i.test(f.key) || /网址|网站|官网|website/i.test(labelStr)) {
          const um = raw.match(URL_RE);
          if (um) {
            patch[f.key] = um[0];
            continue;
          }
        }
        if (f.type === "date") {
          const dm = raw.match(ISO_DATE_RE);
          if (dm) {
            patch[f.key] = dm[1];
            continue;
          }
          const rel = resolveRelativeDateIso(raw);
          if (rel) {
            inferred[f.key] = {
              value: rel.iso,
              confidence: "medium",
              reason: isEn ? `Calculated from "${rel.cue}"` : `\u7531\u76F8\u5BF9\u65F6\u95F4\u201C${rel.cue}\u201D\u6362\u7B97\u4E3A ${rel.iso}`
            };
            continue;
          }
        }
        if (f.type === "phone" || /(?:^|_)(?:mobile|phone|tel)(?:_|$)|(?:mobile|phone)/i.test(f.key) && !/hotel/i.test(f.key)) {
          const pm = raw.match(PHONE_RE);
          if (pm) {
            patch[f.key] = pm[0].replace(/[\s-]/g, "");
            continue;
          }
        }
        if (f.type === "switch") {
          if (/invoice|发票|开票/i.test(`${f.key} ${labelStr}`)) {
            if (/(?:no|don'?t need|without)\s+invoice|不需要(?:电子)?发票|不开票|暂不需要/i.test(raw)) {
              patch[f.key] = false;
              continue;
            }
            if (/(?:need|want|with|require)s?\s+(?:an?\s+)?(?:company\s+)?invoice|需要(?:电子)?发票|要开票|开发票/i.test(raw)) {
              patch[f.key] = true;
              continue;
            }
            const receiptCue = raw.match(/(?:要报销|公司报销|需要报销|\bfor\s+reimbursement\b|\bexpens(?:e|ing)\s+it\b|\bneed\s+(?:a\s+)?receipt\b)/i);
            if (receiptCue) {
              inferred[f.key] = {
                value: true,
                confidence: "medium",
                reason: isEn ? `Inferred from "${receiptCue[0]}"` : `\u7531\u201C${receiptCue[0]}\u201D\u63A8\u6D4B\u9700\u8981\u5F00\u7968`
              };
              continue;
            }
          }
        }
        if (f.type === "stepper" || f.type === "number") {
          if (/(count|size|guest|attendee|team|num|人数|规模|数量)/i.test(`${f.key} ${labelStr}`)) {
            const companionZh = raw.match(/(?:带|和|跟)([一二两俩三仨四五六七八九十\d]+)[个位名]?(?:同事|研发|朋友|伙伴)/);
            const companionEn = raw.match(/\b(?:me\s+and|with)\s+(\d{1,2})\s+(?:colleagues?|teammates?|engineers?|devs?|coworkers?)\b/i);
            if (companionZh && companionZh[1]) {
              const extra = parseZhSmallInt(companionZh[1]);
              if (extra && extra > 0) {
                inferred[f.key] = {
                  value: extra + 1,
                  confidence: "medium",
                  reason: `\u7531\u201C${companionZh[0]}\u201D\uFF08\u542B\u672C\u4EBA\uFF09\u63A8\u7B97\u5171 ${extra + 1} \u4EBA`
                };
                continue;
              }
            }
            if (companionEn && companionEn[1]) {
              const extra = Number(companionEn[1]);
              if (Number.isFinite(extra) && extra > 0) {
                inferred[f.key] = {
                  value: extra + 1,
                  confidence: "medium",
                  reason: `Inferred ${extra + 1} total (including yourself) from "${companionEn[0]}"`
                };
                continue;
              }
            }
            const numCue = raw.match(/\b(\d{1,4})\s*(?:guests?|attendees?|people|seats?|members?|tickets?|users?)\b/i) || raw.match(/(?:team\s+(?:of|size)\s*|同行|共|人数)(\d{1,4})\s*[人位名]?/i) || raw.match(/(\d{1,3})\s*[人位名]/);
            if (numCue && numCue[1]) {
              patch[f.key] = Number(numCue[1]);
              continue;
            }
          }
        }
        if (/(dest_?city|destination)/i.test(f.key) || /目的地/i.test(labelStr)) {
          const cityCue = raw.match(/(?:飞往?|去|到)([\u4e00-\u9fa5]{2,4}?)(?:市)?(?:出差|开会|见客户|考察|旅游|拜访|办事|[，,。；;\s]|$)/);
          if (cityCue && cityCue[1] && !/酒店|公司|机场/.test(cityCue[1])) {
            const cityName = cityCue[1].endsWith("\u5E02") ? cityCue[1] : `${cityCue[1]}\u5E02`;
            inferred[f.key] = {
              value: cityName,
              confidence: "medium",
              reason: `\u7531\u53E3\u8BED\u201C${cityCue[0].trim()}\u201D\u63D0\u53D6\u76EE\u7684\u5730`
            };
            continue;
          }
        }
        if (/(full_?name|applicant_?name|name)$/i.test(f.key) && !/(company|invoice|org)/i.test(f.key)) {
          const nm = raw.match(EN_NAME_RE) || raw.match(ZH_NAME_RE);
          if (nm && nm[1]) {
            patch[f.key] = nm[1].trim();
            continue;
          }
        }
        if (/(company|invoice_?title|organization|org_?name|entity)/i.test(f.key)) {
          const cm = raw.match(EN_COMPANY_RE) || raw.match(ZH_COMPANY_RE);
          if (cm && cm[1]) {
            patch[f.key] = cm[1].trim();
            continue;
          }
        }
      }
      const emailMatch = raw.match(EMAIL_RE2);
      if (emailMatch) {
        const domain = emailMatch[0].split("@")[1]?.toLowerCase() || "";
        if (domain && !FREE_EMAIL_DOMAINS.has(domain)) {
          for (const f of candidates) {
            if (patch[f.key] !== void 0 || inferred[f.key] !== void 0) continue;
            if (/url|website|site|link/i.test(f.key) || /网址|网站|官网|website/i.test(String(f.label || ""))) {
              inferred[f.key] = {
                value: `https://${domain}`,
                confidence: "low",
                reason: isEn ? `Optional suggestion from work email @${domain}` : `\u6839\u636E\u5DE5\u4F5C\u90AE\u7BB1\u57DF\u540D @${domain} \u5F31\u63A8\u8350\uFF0C\u53EF\u70B9\u4E00\u4E0B\u91C7\u7EB3`
              };
            }
          }
        }
      }
      const spokenDestMatch = raw.match(
        /(?:飞往?|去|到)([\u4e00-\u9fa5]{2,4}?)(?:市)?(?:出差|开会|见客户|考察|旅游|拜访|办事|[，,。；;\s]|$)/
      );
      const spokenDestCity = spokenDestMatch && spokenDestMatch[1] && !/酒店|公司|机场/.test(spokenDestMatch[1]) ? spokenDestMatch[1].endsWith("\u5E02") ? spokenDestMatch[1] : `${spokenDestMatch[1]}\u5E02` : "";
      const destVal = String(patch.dest_city || inferred.dest_city?.value || spokenDestCity).trim();
      if (destVal) {
        for (const f of candidates) {
          if (patch[f.key] !== void 0 || inferred[f.key] !== void 0) continue;
          if (/hotel_?city/i.test(f.key) || /入住城市/i.test(String(f.label || ""))) {
            inferred[f.key] = {
              value: destVal,
              confidence: "low",
              reason: isEn ? `Optional suggestion matching destination ${destVal}` : `\u6309\u76EE\u7684\u5730\u300C${destVal}\u300D\u5F31\u63A8\u8350\u5165\u4F4F\u57CE\u5E02\uFF0C\u53EF\u4E00\u952E\u91C7\u7EB3\u6216\u6539\u586B`
            };
          }
        }
      }
      return {
        patch,
        mentions: {},
        ...Object.keys(inferred).length > 0 ? { inferred } : {},
        elapsedMs: Date.now() - t0
      };
    }
  };
}
function createLocalCognitiveTransport(options) {
  const sceneMap = /* @__PURE__ */ new Map();
  if (options.scenes) {
    for (const [id, spec] of Object.entries(options.scenes)) {
      const normalized = ensureFormSchema(spec.schema);
      sceneMap.set(id, { schema: normalized, meta: { id, ...spec.meta } });
    }
  }
  if (options.schema) {
    const normalized = ensureFormSchema(options.schema);
    const id = options.meta?.id || normalized.storageKey || "dynamic_schema";
    sceneMap.set(id, { schema: normalized, meta: { id, ...options.meta } });
  }
  if (sceneMap.size === 0) {
    throw new Error("createLocalCognitiveTransport requires either `schema` or non-empty `scenes`.");
  }
  const defaultSceneId = [...sceneMap.keys()][0];
  const profileVault = new SemanticProfileVault();
  const sessions = /* @__PURE__ */ new Map();
  const handoffSessionIndex = /* @__PURE__ */ new Map();
  const sceneSummaries = [...sceneMap.entries()].map(([id, spec]) => ({
    id,
    category: spec.meta?.category || ((spec.schema.groups || []).flatMap((g) => g.items || []).filter((i) => i.type !== "agreement" && i.type !== "signature").length <= 5 ? "direct" : "evidence"),
    menuLabel: spec.meta?.title || spec.schema.title || id,
    badge: spec.meta?.badge || "\u901A\u7528\u667A\u80FD\u8868\u5355"
  }));
  const spiEnricher = options.providers && (options.providers.address || options.providers.company) ? createEnrichmentProviderFromSpis({
    address: options.providers.address,
    company: options.providers.company
  }) : null;
  const derivationProviders = [
    ...spiEnricher ? [spiEnricher] : [],
    createLocalEntityEnrichmentProvider(),
    ...options.derivationProviders || []
  ];
  const effectiveAdapter = options.extractionAdapter || createDeterministicLocalAdapter();
  function project(rec, extra = {}) {
    return buildWorkbenchStateFromSession({
      sessionId: rec.sessionId,
      session: rec.session,
      schema: rec.spec.schema,
      meta: rec.spec.meta,
      finalized: rec.finalized,
      scenes: sceneSummaries,
      hasSavedProfile: Object.keys(profileVault.snapshot().slots || {}).length > 0,
      ...extra
    });
  }
  function getRec(sessionId) {
    const rec = sessions.get(sessionId);
    if (!rec) throw new Error("\u672C\u5730\u4F1A\u8BDD\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u5F00\u59CB");
    return rec;
  }
  const transport = {
    async start(sceneId) {
      const targetId = sceneId && sceneMap.has(sceneId) ? sceneId : defaultSceneId;
      const spec = sceneMap.get(targetId);
      const speechWithSetter = options.providers?.speech;
      if (speechWithSetter && typeof speechWithSetter.setFormSchema === "function") {
        speechWithSetter.setFormSchema(spec.schema);
      }
      const bootCore = async () => {
        const c = options.createCore ? options.createCore(spec.schema) : createDefaultFormCore(spec.schema);
        if (typeof c.init === "function") await c.init({});
        return c;
      };
      const core = await bootCore();
      const enProbe = `${spec.meta?.title || spec.schema.title || ""} ${(spec.schema.groups?.[0]?.items || []).slice(0, 3).map((i) => i.label || "").join(" ")}`;
      const detectedLocale = enProbe.trim().length > 0 && !/[\u4e00-\u9fff]/.test(enProbe) ? "en-US" : "zh-CN";
      const session = new CognitiveIntakeSession({
        core,
        createShadowCore: bootCore,
        schema: spec.schema,
        locale: detectedLocale,
        dictionaryBundle: spec.meta?.dictionaryBundle,
        adapter: effectiveAdapter,
        profileVault,
        derivationProviders
      });
      const sessionId = randomId("local_cip");
      const rec = { sessionId, sceneId: targetId, spec, session, finalized: null };
      sessions.set(sessionId, rec);
      return project(rec);
    },
    async refresh(sessionId) {
      return project(getRec(sessionId));
    },
    async ingest(args) {
      const rec = getRec(args.sessionId);
      const t0 = Date.now();
      const isImg = args.kind === "image" && Boolean(args.imageBase64);
      if (isImg && options.providers?.ocr && args.imageBase64) {
        const ocrRes = await options.providers.ocr.recognize({
          imageBase64: args.imageBase64,
          mimeType: args.mimeType,
          fileName: args.fileName
        });
        const synthesizedText = ocrRes.fields.length > 0 ? ocrRes.fields.map((f) => `${f.label || f.keyHint || ""}\uFF1A${f.value}`).join("\n") : ocrRes.rawText || "";
        await rec.session.ingestEvidence({
          kind: "image",
          text: synthesizedText || void 0,
          attachmentRef: {
            mimeType: args.mimeType || "image/png",
            fileName: args.fileName || "\u4E0A\u4F20\u6750\u6599.png",
            uri: `local://evidence/${encodeURIComponent(args.fileName || "artifact.png")}`
          },
          summary: args.summary || args.fileName || "\u8BC1\u4EF6\u8BC6\u522B",
          runEntityEnrichmentInline: true,
          fastWave0: true
        });
        return project(rec, { timings: { ingestMs: Date.now() - t0 } });
      }
      await rec.session.ingestEvidence({
        kind: isImg ? "image" : args.kind || "utterance",
        text: args.text || void 0,
        imageBase64: args.imageBase64 || void 0,
        imageOptions: isImg ? { mimeType: args.mimeType || "image/png" } : void 0,
        attachmentRef: isImg ? {
          mimeType: args.mimeType || "image/png",
          fileName: args.fileName || "\u4E0A\u4F20\u6750\u6599.png",
          uri: `local://evidence/${encodeURIComponent(args.fileName || "artifact.png")}`
        } : void 0,
        summary: args.summary || (isImg ? args.fileName || "\u4E0A\u4F20\u56FE\u7247" : "\u53E3\u8FF0/\u6587\u672C"),
        runEntityEnrichmentInline: true,
        fastWave0: !isImg
      });
      return project(rec, { timings: { ingestMs: Date.now() - t0 } });
    },
    async ingestStream(args, onFrame) {
      const rec = getRec(args.sessionId);
      const t0 = Date.now();
      const isImg = args.kind === "image" && Boolean(args.imageBase64);
      let latest = null;
      await rec.session.ingestEvidence({
        kind: isImg ? "image" : args.kind || "utterance",
        text: args.text || void 0,
        imageBase64: args.imageBase64 || void 0,
        imageOptions: isImg ? { mimeType: args.mimeType || "image/png" } : void 0,
        attachmentRef: isImg ? {
          mimeType: args.mimeType || "image/png",
          fileName: args.fileName || "\u4E0A\u4F20\u6750\u6599.png",
          uri: `local://evidence/${encodeURIComponent(args.fileName || "artifact.png")}`
        } : void 0,
        summary: args.summary || (isImg ? args.fileName || "\u4E0A\u4F20\u56FE\u7247" : "\u53E3\u8FF0/\u6587\u672C"),
        runEntityEnrichmentInline: false,
        fastWave0: !isImg,
        onProgress: (ev) => {
          const st = project(rec, {
            timings: { ingestMs: ev.elapsedMs }
          });
          latest = st;
          onFrame({
            stage: ev.stage,
            fieldKey: ev.fieldKey,
            elapsedMs: ev.elapsedMs,
            state: st
          });
        }
      });
      const ingestMs = Date.now() - t0;
      if (!latest) {
        latest = project(rec, { timings: { ingestMs } });
        onFrame({ stage: "wave1", elapsedMs: ingestMs, state: latest });
      }
      if (rec.session.computeSurfaceDirective().enrichmentRequests.length > 0) {
        const tEnrich = Date.now();
        await rec.session.runAsyncEnrichment();
        const enrichMs = Date.now() - tEnrich;
        latest = project(rec, { timings: { ingestMs, enrichMs } });
        onFrame({ stage: "wave2", elapsedMs: enrichMs, state: latest });
      }
      return latest;
    },
    async enrich(sessionId) {
      const rec = getRec(sessionId);
      const t0 = Date.now();
      await rec.session.runAsyncEnrichment();
      return project(rec, { timings: { enrichMs: Date.now() - t0 } });
    },
    async recall(sessionId) {
      const rec = getRec(sessionId);
      const { appliedCount } = await rec.session.applyProfileRecall();
      return project(rec, { appliedCount });
    },
    async confirmHypotheses(sessionId, keys) {
      const rec = getRec(sessionId);
      await rec.session.confirmHypotheses(keys);
      return project(rec);
    },
    async rejectHypotheses(sessionId, keys) {
      const rec = getRec(sessionId);
      await rec.session.rejectHypotheses(keys);
      return project(rec);
    },
    async resolveConflict(sessionId, key, value) {
      const rec = getRec(sessionId);
      await rec.session.resolveConflict(key, value);
      return project(rec);
    },
    async edit(sessionId, key, value) {
      const rec = getRec(sessionId);
      await rec.session.setManualField(key, value);
      return project(rec);
    },
    async toggleMode(sessionId, forceAllFieldsView) {
      const rec = getRec(sessionId);
      rec.session.forceAllFieldsView = Boolean(forceAllFieldsView);
      return project(rec);
    },
    async finalize(sessionId, confirmPendingHypotheses = false) {
      const rec = getRec(sessionId);
      if (confirmPendingHypotheses) await rec.session.confirmHypotheses();
      const res = rec.session.finalize();
      if (!res.ok) {
        return project(rec, { finalizeBlockedReason: res.reason });
      }
      const submittedAt = (/* @__PURE__ */ new Date()).toISOString();
      rec.finalized = {
        submittedAt,
        data: res.data || {},
        provenanceLedger: res.provenanceLedger || []
      };
      if (options.onFinalize) {
        await options.onFinalize({
          sessionId: rec.sessionId,
          sceneId: rec.sceneId,
          submittedAt,
          data: rec.finalized.data,
          provenanceLedger: rec.finalized.provenanceLedger
        });
      }
      return project(rec);
    },
    async clearProfile(sessionId) {
      profileVault.clear();
      return project(getRec(sessionId));
    },
    async createHandoff(args) {
      const rec = getRec(args.sessionId);
      const grant = rec.session.createScopedHandoff(
        args.allowedKeys,
        args.assigneeHint || "\u534F\u4F5C\u540C\u4E8B",
        { sessionId: rec.sessionId, note: args.note }
      );
      handoffSessionIndex.set(grant.grantId, rec.sessionId);
      return {
        ok: true,
        grant,
        handoffPath: `?handoff=${encodeURIComponent(grant.grantId)}`,
        state: project(rec)
      };
    },
    async getHandoff(grantId) {
      const sid = handoffSessionIndex.get(grantId);
      if (!sid) throw new Error("\u534F\u4F5C\u9080\u8BF7\u4E0D\u5B58\u5728\u6216\u5DF2\u8FC7\u671F");
      const rec = getRec(sid);
      const view = rec.session.getScopedHandoffView(grantId);
      if (!view) throw new Error("\u534F\u4F5C\u9080\u8BF7\u5DF2\u5931\u6548");
      return { ok: true, view };
    },
    async submitHandoff(args) {
      const sid = handoffSessionIndex.get(args.grantId);
      if (!sid) return { ok: false, reason: "\u534F\u4F5C\u9080\u8BF7\u4E0D\u5B58\u5728\u6216\u5DF2\u8FC7\u671F" };
      const rec = getRec(sid);
      const res = await rec.session.submitScopedHandoff(args.grantId, {
        values: args.values,
        actorLabel: args.actorLabel
      });
      return {
        ok: res.ok,
        reason: res.reason,
        appliedKeys: res.appliedKeys,
        rejectedKeys: res.rejectedKeys,
        view: rec.session.getScopedHandoffView(args.grantId) || void 0
      };
    }
  };
  if (options.providers?.speech) {
    const speech = options.providers.speech;
    transport.transcribe = async (audioBase64, opts) => {
      const t0 = Date.now();
      const res = await speech.transcribe({
        audioBase64,
        partial: opts?.partial,
        mimeType: opts?.mimeType,
        language: opts?.language
      });
      return {
        text: res.text,
        elapsedMs: res.elapsedMs ?? Date.now() - t0,
        partial: res.isFinal === false,
        ...res.busy ? { busy: true } : {},
        duration: res.durationSec
      };
    };
  }
  return transport;
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/theme.ts
var DEFAULT_SANS = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
var DEFAULT_SERIF = '"Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif';
var BUILT_IN_SKIN_PRESETS = {
  "warm-paper": {
    id: "warm-paper",
    name: "\u6696\u7EB8\u8A00\u7B3A",
    description: "\u9ED8\u8BA4\u514B\u5236\u6696\u7EB8\u4E0E\u58A8\u8272\u8D28\u611F\uFF0C\u9002\u5408\u901A\u7528\u573A\u666F\u4E0E\u957F\u8868\u6838\u5BF9",
    isDark: false,
    tokens: {
      bg: "#f7f6f2",
      surface: "#ffffff",
      surfaceSoft: "#faf9f6",
      paper: "#fcfaf4",
      ink: "#181613",
      ink2: "#3f3b36",
      muted: "#78716c",
      muted2: "#a8a29e",
      line: "#e6e1d6",
      lineStrong: "#d4cdc0",
      primary: "#181613",
      primaryInk: "#faf6ee",
      accent: "#2347a6",
      accentSoft: "#f0f4ff",
      greenInk: "#0d6e52",
      greenBg: "#eefaf4",
      greenLine: "#b7e4cc",
      seal: "#b91c1c",
      radiusLg: "18px",
      radiusMd: "12px",
      radiusSm: "8px",
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SERIF
    }
  },
  "bank-navy": {
    id: "bank-navy",
    name: "\u94F6\u884C\u6DF1\u84DD",
    description: "\u91D1\u878D\u6388\u4FE1\u4E0E\u653F\u52A1\u9AD8\u9891\u98CE\u683C\uFF0C\u6C89\u7A33\u6DF1\u6D77\u84DD\u4E3B\u8272\u914D\u6E05\u723D\u7070\u767D\u5E95",
    isDark: false,
    tokens: {
      bg: "#f2f5fa",
      surface: "#ffffff",
      surfaceSoft: "#f6f8fc",
      paper: "#fbfcfe",
      ink: "#0f1f38",
      ink2: "#334866",
      muted: "#64748b",
      muted2: "#94a3b8",
      line: "#dde5f0",
      lineStrong: "#c5d2e4",
      primary: "#163b72",
      primaryInk: "#ffffff",
      accent: "#1d5bbf",
      accentSoft: "#edf4ff",
      greenInk: "#0a7a5a",
      greenBg: "#ebfaf4",
      greenLine: "#aee3cd",
      seal: "#c02626",
      radiusLg: "16px",
      radiusMd: "10px",
      radiusSm: "6px",
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SERIF
    }
  },
  "clean-outline": {
    id: "clean-outline",
    name: "\u6781\u7B80\u7EAF\u767D",
    description: "\u9AD8\u901A\u900F\u7EBF\u6846\u4E0E\u6781\u7B80\u9ED1\u767D\uFF0C\u9002\u5408\u5D4C\u5165 AI \u5BF9\u8BDD\u6D41\u4E0E\u73B0\u4EE3 SaaS",
    isDark: false,
    tokens: {
      bg: "#fafafa",
      surface: "#ffffff",
      surfaceSoft: "#f6f6f7",
      paper: "#ffffff",
      ink: "#111827",
      ink2: "#374151",
      muted: "#6b7280",
      muted2: "#9ca3af",
      line: "#e5e7eb",
      lineStrong: "#d1d5db",
      primary: "#111827",
      primaryInk: "#ffffff",
      accent: "#2563eb",
      accentSoft: "#eff6ff",
      greenInk: "#059669",
      greenBg: "#ecfdf5",
      greenLine: "#a7f3d0",
      seal: "#b91c1c",
      radiusLg: "14px",
      radiusMd: "10px",
      radiusSm: "6px",
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SANS
    }
  },
  tdesign: {
    id: "tdesign",
    name: "TDesign \u84DD",
    description: "\u5BF9\u9F50\u4F01\u5FAE/\u5FAE\u4FE1\u751F\u6001\u4E0E TDesign \u89C6\u89C9\u8BED\u8A00\uFF0C\u817E\u8BAF\u84DD\u9AD8\u4EAE\u4E0E\u6807\u51C6\u5706\u89D2",
    isDark: false,
    tokens: {
      bg: "#f3f4f7",
      surface: "#ffffff",
      surfaceSoft: "#f7f8fa",
      paper: "#ffffff",
      ink: "#1f2329",
      ink2: "#4e5969",
      muted: "#86909c",
      muted2: "#a9aeb8",
      line: "#e5e6eb",
      lineStrong: "#c9cdd4",
      primary: "#0052d9",
      primaryInk: "#ffffff",
      accent: "#0052d9",
      accentSoft: "#f2f6ff",
      greenInk: "#00a870",
      greenBg: "#e8f8f2",
      greenLine: "#a9e2cc",
      seal: "#d54941",
      radiusLg: "12px",
      radiusMd: "9px",
      radiusSm: "6px",
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SANS
    }
  },
  "fin-minimal": {
    id: "fin-minimal",
    name: "\u91D1\u878D\u6781\u7B80",
    description: "\u517C\u5BB9 form-agent \u9ED8\u8BA4 fin-minimal \u76AE\u80A4\uFF0C\u5E72\u51C0\u514B\u5236",
    isDark: false,
    tokens: {
      bg: "#f6f7f9",
      surface: "#ffffff",
      surfaceSoft: "#f9fafb",
      paper: "#fcfcfd",
      ink: "#161b26",
      ink2: "#344054",
      muted: "#667085",
      muted2: "#98a2b3",
      line: "#e4e7ec",
      lineStrong: "#d0d5dd",
      primary: "#1d4ed8",
      primaryInk: "#ffffff",
      accent: "#1d4ed8",
      accentSoft: "#eff6ff",
      greenInk: "#067647",
      greenBg: "#ecfdf3",
      greenLine: "#abefc6",
      seal: "#b42318",
      radiusLg: "16px",
      radiusMd: "10px",
      radiusSm: "8px",
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SERIF
    }
  },
  "dark-obsidian": {
    id: "dark-obsidian",
    name: "\u6697\u591C\u9ED1\u66DC",
    description: "\u6DF1\u8272\u6A21\u5F0F\u4E0E\u5F00\u53D1\u8005/\u6781\u5BA2\u5DE5\u5177\u539F\u751F\u878D\u5408\uFF0C\u4F4E\u7729\u5149\u9AD8\u5BF9\u6BD4",
    isDark: true,
    tokens: {
      bg: "#121316",
      surface: "#1b1d22",
      surfaceSoft: "#22252b",
      paper: "#191b20",
      ink: "#f3f4f6",
      ink2: "#d1d5db",
      muted: "#9ca3af",
      muted2: "#6b7280",
      line: "#2d3139",
      lineStrong: "#3f4552",
      primary: "#f3f4f6",
      primaryInk: "#121316",
      accent: "#60a5fa",
      accentSoft: "rgba(96, 165, 250, 0.14)",
      greenInk: "#34d399",
      greenBg: "rgba(16, 185, 129, 0.14)",
      greenLine: "rgba(52, 211, 153, 0.34)",
      seal: "#f87171",
      radiusLg: "16px",
      radiusMd: "11px",
      radiusSm: "7px",
      fontSans: DEFAULT_SANS,
      fontSerif: DEFAULT_SERIF
    }
  }
};
function normalizeCssLen(val) {
  if (val === void 0 || val === null || val === "") return void 0;
  if (typeof val === "number" && Number.isFinite(val)) return `${val}px`;
  return String(val).trim();
}
function mapExternalSkin(raw) {
  if (!raw) return "warm-paper";
  const s = String(raw).trim().toLowerCase();
  if (s === "bank-card" || s === "bank-navy") return "bank-navy";
  if (s === "clean-outline") return "clean-outline";
  if (s === "tdesign") return "tdesign";
  if (s === "fin-minimal") return "fin-minimal";
  if (s === "dark-obsidian" || s === "dark") return "dark-obsidian";
  return "warm-paper";
}
function autoContrastInk(hex) {
  const m = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return "#ffffff";
  const raw = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 175 ? "#181613" : "#ffffff";
}
function resolveIntakeTheme(input) {
  const cfg = input || {};
  const skin = mapExternalSkin(cfg.skin);
  const preset = BUILT_IN_SKIN_PRESETS[skin];
  const rawDensity = cfg.density || cfg.override?.density;
  const density = rawDensity === "compact" ? "compact" : "comfortable";
  const primaryColor = cfg.primaryColor || cfg.override?.brandColor || cfg.tokens?.primary || preset.tokens.primary;
  const primaryInk = cfg.primaryInkColor || cfg.tokens?.primaryInk || (primaryColor !== preset.tokens.primary ? autoContrastInk(primaryColor) : preset.tokens.primaryInk);
  const radiusLg = normalizeCssLen(cfg.cardRadius ?? cfg.override?.cardRadius) || cfg.tokens?.radiusLg || preset.tokens.radiusLg;
  const tokens = {
    ...preset.tokens,
    ...cfg.tokens || {},
    ...cfg.bgColor ? { bg: cfg.bgColor } : {},
    ...cfg.surfaceColor ? { surface: cfg.surfaceColor } : {},
    ...cfg.paperColor ? { paper: cfg.paperColor } : {},
    ...cfg.accentColor ? { accent: cfg.accentColor } : {},
    ...cfg.sealColor ? { seal: cfg.sealColor } : {},
    ...cfg.fontSans ? { fontSans: cfg.fontSans } : {},
    ...cfg.fontSerif ? { fontSerif: cfg.fontSerif } : {},
    primary: primaryColor,
    primaryInk,
    radiusLg
  };
  const cssVars = {
    "--bg": tokens.bg,
    "--surface": tokens.surface,
    "--surface-soft": tokens.surfaceSoft,
    "--paper": tokens.paper,
    "--ink": tokens.ink,
    "--ink-2": tokens.ink2,
    "--muted": tokens.muted,
    "--muted-2": tokens.muted2,
    "--line": tokens.line,
    "--line-strong": tokens.lineStrong,
    "--primary": tokens.primary,
    "--primary-ink": tokens.primaryInk,
    "--accent": tokens.accent,
    "--accent-soft": tokens.accentSoft,
    "--green-ink": tokens.greenInk,
    "--green-bg": tokens.greenBg,
    "--green-line": tokens.greenLine,
    "--green-border": tokens.greenLine,
    "--indigo-ink": tokens.accent,
    "--indigo-bg": tokens.accentSoft,
    "--seal": tokens.seal,
    "--radius-lg": tokens.radiusLg,
    "--radius-md": tokens.radiusMd,
    "--radius-sm": tokens.radiusSm,
    "--font-sans": tokens.fontSans,
    "--font-serif": tokens.fontSerif,
    "--card-pad": density === "compact" ? "13px" : "18px",
    "--field-gap": density === "compact" ? "10px" : "15px",
    "--input-h": density === "compact" ? "38px" : "44px",
    ...cfg.customCssVars || {}
  };
  return {
    skin,
    isDark: preset.isDark,
    density,
    tokens,
    cssVars,
    submitTextOverride: typeof cfg.submitText === "string" && cfg.submitText.trim() ? cfg.submitText.trim() : void 0
  };
}
function applyThemeVarsToElement(el, theme) {
  if (!el?.style) return;
  for (const [k, v] of Object.entries(theme.cssVars)) {
    el.style.setProperty(k, v);
  }
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/interaction.ts
function resolveInteractionConfig(input, fallbackSubmitCta) {
  const cfg = input || {};
  const rawAllowed = Array.isArray(cfg.allowedViews) && cfg.allowedViews.length > 0 ? cfg.allowedViews : ["flow", "prose"];
  const allowedViews = [...new Set(rawAllowed)];
  const requestedDefault = cfg.defaultView || allowedViews[0] || "flow";
  const defaultView = allowedViews.includes(requestedDefault) ? requestedDefault : allowedViews[0];
  const canAutoProse = allowedViews.includes("prose");
  const autoProseOnReady = cfg.autoProseOnReady !== void 0 ? Boolean(cfg.autoProseOnReady) && canAutoProse : canAutoProse;
  const continuousTrayAdvance = cfg.continuousTrayAdvance !== false;
  const caps = cfg.capabilities || {};
  return {
    defaultView,
    allowedViews,
    autoProseOnReady,
    continuousTrayAdvance,
    capabilities: {
      voice: caps.voice !== false,
      scan: caps.scan !== false,
      textAssist: caps.textAssist !== false,
      vault: caps.vault !== false,
      relay: caps.relay !== false,
      piiToggle: caps.piiToggle !== false
    },
    proseTemplates: cfg.proseTemplates,
    copy: {
      ...fallbackSubmitCta ? { submitCta: fallbackSubmitCta } : {},
      ...cfg.copy || {}
    }
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/focusDeck.ts
function classifyMicroTopic(field, groupKey, groupTitle, isEn = false) {
  const k = `${field.key} ${field.label}`.toLowerCase();
  if (/(address|addr|city|province|house|housing|living|resid|居住|住址|常住|地址|住房|房)/.test(k) && !/(company|org|work|单位|公司|办公)/.test(k)) {
    return { id: "topic_residence", title: isEn ? "Residence" : "\u5C45\u4F4F\u60C5\u51B5", order: 20 };
  }
  if (/(contact|emerg|urgent|紧急|联系人|亲属|关系)/.test(k)) {
    return { id: "topic_contact", title: isEn ? "Emergency Contact" : "\u7D27\u6025\u8054\u7CFB\u4EBA", order: 50 };
  }
  if (/(work|emp|company|org|job|title|salary|income|career|industry|hire|onboard|工作|单位|公司|职业|岗位|入职|就业|收入|年薪)/.test(k)) {
    return { id: "topic_work", title: isEn ? "Organization" : "\u5DE5\u4F5C\u4E0E\u5355\u4F4D", order: 40 };
  }
  if (/(phone|mobile|tel|email|mail|wechat|手机|电话|邮箱|微信)/.test(k) && !/(contact|emerg|紧急)/.test(k)) {
    return { id: "topic_reach", title: isEn ? "Contact" : "\u8054\u7CFB\u65B9\u5F0F", order: 15 };
  }
  if (/(edu|degree|school|major|marri|marital|gender|sex|birth|age|nation|学历|学位|婚姻|性别|出生|民族)/.test(k)) {
    return { id: "topic_background", title: isEn ? "Background" : "\u4E2A\u4EBA\u80CC\u666F", order: 30 };
  }
  if (/(name|idcard|id_card|id_no|identity|cert|姓名|身份证|证件)/.test(k) && !/(company|org|contact|单位|公司|联系)/.test(k)) {
    return { id: "topic_identity", title: isEn ? "Identity" : "\u57FA\u672C\u8EAB\u4EFD", order: 10 };
  }
  if (/(bank|card|account|tax|uscc|license|invoice|amount|money|fee|银行|卡号|账号|税号|信用代码|执照|发票|金额|报销)/.test(k)) {
    return { id: `topic_grp_${groupKey || "finance"}`, title: groupTitle || (isEn ? "Billing" : "\u6838\u5FC3\u4FE1\u606F"), order: 35 };
  }
  return { id: `topic_grp_${groupKey || "general"}`, title: groupTitle || (isEn ? "Details" : "\u8865\u5145\u4FE1\u606F"), order: 45 };
}
function isFieldSettled(f) {
  if (f.errMsg) return false;
  if (f.tier === "conflict") return false;
  if (f.tier === "verified") return true;
  if (f.tier === "hypothesis") return false;
  return Boolean(f.displayValue && f.displayValue.trim().length > 0);
}
function isFieldActionableInFocus(f, missingKeys, errorKeys, hypKeys) {
  return errorKeys.has(f.key) || missingKeys.has(f.key) || hypKeys.has(f.key);
}
function buildFocusDeckPlan(state, opts = {}) {
  const d = state.directive;
  const missingMap = new Map((d.missingExceptions || []).map((m) => [m.key, m]));
  const missingKeys = new Set(missingMap.keys());
  const errorKeys = new Set((d.validationErrors || []).map((e) => e.key));
  const hypKeys = new Set((d.pendingHypotheses || []).map((h) => h.key));
  const touched = opts.recentTouchedKeys || /* @__PURE__ */ new Set();
  const visibleFields = [];
  for (const grp of state.allGroups || []) {
    for (const f of grp.fields || []) {
      if (!f.visible || f.isSovereign) continue;
      visibleFields.push({ field: f, groupKey: grp.key, groupTitle: grp.title || "" });
    }
  }
  const isEn = !/[\u4e00-\u9fff]/.test(
    `${state.scene?.title || ""} ${visibleFields.slice(0, 4).map((v) => v.field.label || "").join(" ")}`
  );
  const useSemanticSplit = visibleFields.length > 5;
  const bucketMap = /* @__PURE__ */ new Map();
  for (const entry of visibleFields) {
    const topic = useSemanticSplit ? classifyMicroTopic(entry.field, entry.groupKey, entry.groupTitle, isEn) : { id: `topic_grp_${entry.groupKey || "main"}`, title: entry.groupTitle || (isEn ? "Details" : "\u4FE1\u606F\u786E\u8BA4"), order: 10 };
    let bucket = bucketMap.get(topic.id);
    if (!bucket) {
      bucket = { id: topic.id, title: topic.title, order: topic.order, fields: [] };
      bucketMap.set(topic.id, bucket);
    }
    bucket.fields.push(entry.field);
  }
  const rawBuckets = [...bucketMap.values()].sort((a, b) => a.order - b.order);
  const chapters = [];
  for (const b of rawBuckets) {
    const actionableAll = b.fields.filter((f) => isFieldActionableInFocus(f, missingKeys, errorKeys, hypKeys));
    if (b.fields.length <= 5 || actionableAll.length <= 4) {
      const pendingFields = b.fields.filter((f) => errorKeys.has(f.key) || missingKeys.has(f.key));
      const hypFields = b.fields.filter((f) => hypKeys.has(f.key));
      const filledCount = b.fields.filter((f) => isFieldSettled(f)).length;
      const hasPartialHint2 = pendingFields.some((f) => Boolean(f.tier === "empty" && f.claimReason));
      const hasTouch = b.fields.some((f) => touched.has(f.key));
      chapters.push({
        id: b.id,
        title: b.title,
        fields: b.fields,
        pendingFields,
        hypFields,
        filledCount,
        totalCount: b.fields.length,
        isComplete: pendingFields.length === 0 && hypFields.length === 0,
        hasPartialHint: hasPartialHint2,
        hasTouch
      });
    } else {
      const chunkSize = 3;
      for (let i = 0; i < b.fields.length; i += chunkSize) {
        const sub = b.fields.slice(i, i + chunkSize);
        const partIdx = Math.floor(i / chunkSize) + 1;
        const pendingFields = sub.filter((f) => errorKeys.has(f.key) || missingKeys.has(f.key));
        const hypFields = sub.filter((f) => hypKeys.has(f.key));
        const filledCount = sub.filter((f) => isFieldSettled(f)).length;
        const hasPartialHint2 = pendingFields.some((f) => Boolean(f.tier === "empty" && f.claimReason));
        const hasTouch = sub.some((f) => touched.has(f.key));
        chapters.push({
          id: `${b.id}_${partIdx}`,
          title: `${b.title} (${partIdx})`,
          fields: sub,
          pendingFields,
          hypFields,
          filledCount,
          totalCount: sub.length,
          isComplete: pendingFields.length === 0 && hypFields.length === 0,
          hasPartialHint: hasPartialHint2,
          hasTouch
        });
      }
    }
  }
  const incomplete = chapters.filter((c) => !c.isComplete);
  let activeChapter = null;
  if (opts.selectedChapterId) {
    const manual = chapters.find((c) => c.id === opts.selectedChapterId);
    if (manual && (!manual.isComplete || incomplete.length === 0)) {
      activeChapter = manual;
    }
  }
  if (!activeChapter) {
    activeChapter = incomplete.find((c) => c.hasPartialHint && c.hasTouch) || incomplete.find((c) => c.hasTouch && (c.hypFields.length > 0 || c.pendingFields.length > 0)) || incomplete.find((c) => c.hasPartialHint) || incomplete.find((c) => c.hypFields.length > 0) || incomplete[0] || null;
  }
  const echo = buildContextualEcho(state, activeChapter, touched, opts.lastUtterance || "");
  const trackedFields = visibleFields.map((v) => v.field).filter((f) => f.required || isFieldSettled(f) || hypKeys.has(f.key));
  const totalTracked = Math.max(1, trackedFields.length);
  const settledCount = trackedFields.filter((f) => isFieldSettled(f)).length;
  const pendingCount = trackedFields.filter((f) => !isFieldSettled(f)).length;
  const percent = Math.min(100, Math.round(settledCount / totalTracked * 100));
  return {
    chapters,
    activeChapter,
    echo,
    totalTracked,
    settledCount,
    pendingCount,
    percent
  };
}
function buildContextualEcho(state, activeChapter, touched, lastUtterance) {
  if (!activeChapter) return null;
  const allFields = (state.allGroups || []).flatMap((g) => g.fields || []);
  const byKey = new Map(allFields.map((f) => [f.key, f]));
  const isEn = !/[\u4e00-\u9fff]/.test(`${state.scene?.title || ""} ${allFields.slice(0, 3).map((f) => f.label).join(" ")}`);
  const nameField = allFields.find(
    (f) => f.tier === "verified" && /(full_?name|applicant|user_?name|姓名)/i.test(`${f.key} ${f.label}`) && !/(contact|emerg|紧急)/.test(`${f.key} ${f.label}`)
  );
  const greeting = nameField?.displayValue ? isEn ? `Got it, ${nameField.displayValue}` : `\u6536\u5230\uFF0C${nameField.displayValue}` : isEn ? "Synced to live form" : "\u5DF2\u4E3A\u4F60\u540C\u6B65\u81F3\u51ED\u8BC1";
  const justVerified = [...touched].map((k) => byKey.get(k)).filter((f) => Boolean(f && f.tier === "verified" && f.displayValue));
  const justHyp = activeChapter.hypFields[0];
  const partialField = activeChapter.pendingFields.find((f) => f.tier === "empty" && f.claimReason);
  if (partialField) {
    const hasHousingFollowup = activeChapter.pendingFields.some((f) => /(house|housing|居住状况)/i.test(`${f.key} ${f.label}`));
    return {
      headline: greeting,
      detail: partialField.claimReason,
      prompt: hasHousingFollowup ? "\u987A\u7740\u786E\u8BA4\u8FD9\u4E24\u4EF6\u5C0F\u4E8B\uFF1A\u8865\u4E00\u4E0B\u5177\u4F53\u5C0F\u533A/\u8857\u9053\u95E8\u724C\uFF0C\u5E76\u544A\u8BC9\u6211\u8FD9\u5957\u623F\u7684\u5C45\u4F4F\u6027\u8D28" : isEn ? `Complete ${activeChapter.title} to continue` : `\u987A\u7740\u8865\u5145\u300C${activeChapter.title}\u300D\uFF0C\u7B54\u5B8C\u81EA\u52A8\u5207\u5230\u4E0B\u4E00\u7EC4`
    };
  }
  if (justHyp) {
    const hypMeta = (state.directive.pendingHypotheses || []).find((h) => h.key === justHyp.key);
    const hypVal = hypMeta?.displayValue || justHyp.displayValue || String(hypMeta?.value ?? justHyp.value ?? "");
    const otherPending = activeChapter.pendingFields.map((f) => f.label);
    return {
      headline: greeting,
      detail: hypVal ? isEn ? `Suggested "${hypVal}" for ${justHyp.label} \u2014 review or confirm below.` : `\u5DF2\u5E2E\u4F60\u628A\u300C${justHyp.label}\u300D\u8865\u9F50\u4E3A\u300C${hypVal}\u300D\uFF0C\u51ED\u8BC1\u5DF2\u5B9E\u65F6\u540C\u6B65` : isEn ? `Generated suggestion for ${justHyp.label} \u2014 please review.` : `\u5DF2\u4E3A\u4F60\u751F\u6210\u300C${justHyp.label}\u300D\u63A8\u6F14\u7ED3\u679C\uFF0C\u8BF7\u6838\u5BF9`,
      prompt: otherPending.length > 0 ? isEn ? `Confirm below and pick ${otherPending.join(", ")} to continue` : `\u786E\u8BA4\u4E0B\u65B9\u63A8\u6F14\uFF0C\u518D\u987A\u624B\u9009\u4E00\u4E0B\u300C${otherPending.join("\u3001")}\u300D\u5373\u53EF\u81EA\u52A8\u5207\u4E0B\u4E00\u7EC4` : isEn ? "Confirm below to advance" : "\u6838\u5BF9\u4E0B\u65B9\u63A8\u6F14\u65E0\u8BEF\u70B9\u4E00\u4E0B\u786E\u8BA4\uFF0C\u7ACB\u523B\u8FDB\u5165\u4E0B\u4E00\u6B65"
    };
  }
  if (justVerified.length > 0) {
    const summaryLabels = justVerified.slice(0, 3).map((f) => `${f.label}\uFF08${f.maskedValue || f.displayValue}\uFF09`).join("\u3001");
    return {
      headline: `${greeting}\uFF0C\u5DF2\u8BB0\u4E0B ${justVerified.length} \u9879`,
      detail: summaryLabels + (justVerified.length > 3 ? " \u7B49" : ""),
      prompt: `\u63A5\u4E0B\u6765\u53EA\u770B\u300C${activeChapter.title}\u300D\u8FD9 ${activeChapter.pendingFields.length} \u9879\uFF0C\u52A8\u5634\u8BF4\u6216\u8F7B\u70B9\u90FD\u53EF\u4EE5`
    };
  }
  if (lastUtterance.trim()) {
    return {
      headline: greeting,
      detail: `\u5DF2\u8BFB\u5B8C\u4F60\u7684\u8BF4\u660E\uFF0C\u51ED\u8BC1\u5DF2\u5B9E\u65F6\u540C\u6B65`,
      prompt: `\u73B0\u5728\u805A\u7126\u300C${activeChapter.title}\u300D\uFF0C\u5176\u4F59\u8FDB\u5EA6\u968F\u65F6\u53EF\u770B\u9876\u90E8/\u4FA7\u8FB9\u51ED\u8BC1`
    };
  }
  return {
    headline: `\u805A\u7126 \xB7 ${activeChapter.title}`,
    detail: `\u8FD9\u4E00\u6B65\u53EA\u9700\u5904\u7406 ${activeChapter.pendingFields.length + activeChapter.hypFields.length} \u9879\uFF0C\u5176\u4ED6\u5185\u5BB9\u968F\u65F6\u53EF\u4EE5\u8DE8\u9898\u76F4\u63A5\u53E3\u8FF0\u6216\u62D6\u56FE\u8865\u5145`,
    prompt: "\u8F7B\u70B9\u9009\u9879\u6216\u76F4\u63A5\u5BF9\u7740\u4E0B\u65B9\u8BF4\u8BDD"
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/proseComposer.ts
function isSettled(f) {
  if (f.errMsg || f.tier === "conflict" || f.tier === "hypothesis") return false;
  if (f.tier === "verified") return true;
  return Boolean(f.displayValue && f.displayValue.trim().length > 0);
}
function hasPartialHint(f) {
  return !isSettled(f) && f.tier === "empty" && Boolean(f.claimReason && typeof f.value === "string" && f.value.trim());
}
function buildPersonalCreditParagraphs(byKey) {
  const paragraphs = [];
  const get = (...keys) => {
    for (const k of keys) {
      const f = byKey.get(k);
      if (f && f.visible && !f.isSovereign) return f;
    }
    return null;
  };
  const p1 = [];
  const nameF = get("full_name");
  const addrF = get("address");
  const houseF = get("houseStatus");
  if (nameF) {
    p1.push({ kind: "text", text: "\u6211\u662F " }, { kind: "slot", field: nameF, fallbackPlaceholder: "\u59D3\u540D" });
  }
  if (addrF) {
    p1.push({ kind: "text", text: p1.length ? "\uFF0C\u76EE\u524D\u4F4F\u5728 " : "\u76EE\u524D\u4F4F\u5728 " }, { kind: "slot", field: addrF, fallbackPlaceholder: "\u5E38\u4F4F\u5730\u5740" });
  }
  if (houseF) {
    p1.push({ kind: "text", text: "\uFF0C\u4F4F\u623F\u5C5E\u4E8E " }, { kind: "slot", field: houseF, fallbackPlaceholder: "\u5C45\u4F4F\u6027\u8D28" });
  }
  if (p1.length) {
    p1.push({ kind: "text", text: "\u3002" });
    paragraphs.push({ id: "p_intro", segments: p1 });
  }
  const p2 = [];
  const phoneF = get("mobile", "phone");
  const emailF = get("email");
  const eduF = get("edu", "education");
  const degF = get("edctDgr", "degree");
  const marF = get("marriage");
  if (phoneF || emailF) {
    p2.push({ kind: "text", text: "\u5E73\u65F6\u53EF\u901A\u8FC7\u624B\u673A " });
    if (phoneF) p2.push({ kind: "slot", field: phoneF, fallbackPlaceholder: "11\u4F4D\u624B\u673A\u53F7" });
    if (emailF) {
      p2.push({ kind: "text", text: phoneF ? " \u6216\u90AE\u7BB1 " : "\u90AE\u7BB1 " });
      p2.push({ kind: "slot", field: emailF, fallbackPlaceholder: "\u5E38\u7528\u90AE\u7BB1" });
    }
    p2.push({ kind: "text", text: " \u8054\u7CFB\u5230\u6211\u3002" });
  }
  if (eduF || degF || marF) {
    if (eduF) {
      p2.push({ kind: "text", text: "\u6700\u9AD8\u5B66\u5386\u4E3A " }, { kind: "slot", field: eduF, fallbackPlaceholder: "\u6700\u9AD8\u5B66\u5386" });
    }
    if (degF) {
      p2.push({ kind: "text", text: eduF ? "\uFF08" : "\u5B66\u4F4D\u4E3A " }, { kind: "slot", field: degF, fallbackPlaceholder: "\u5B66\u4F4D" });
      if (eduF) p2.push({ kind: "text", text: "\uFF09" });
    }
    if (marF) {
      p2.push({ kind: "text", text: eduF || degF ? "\uFF0C\u5F53\u524D " : "\u5F53\u524D " }, { kind: "slot", field: marF, fallbackPlaceholder: "\u5A5A\u59FB\u72B6\u51B5" });
    }
    p2.push({ kind: "text", text: "\u3002" });
  }
  if (p2.length) paragraphs.push({ id: "p_profile", segments: p2 });
  const p3 = [];
  const workF = get("work_status");
  const compF = get("company");
  const empTypeF = get("indiv_emp_type");
  const compAddrF = get("company_address");
  const startF = get("work_start_time");
  if (workF) {
    p3.push({ kind: "text", text: "\u5DE5\u4F5C\u65B9\u9762\uFF0C\u5F53\u524D\u4E3A " }, { kind: "slot", field: workF, fallbackPlaceholder: "\u5C31\u4E1A\u72B6\u51B5" });
  }
  if (compF) {
    p3.push({ kind: "text", text: p3.length ? "\uFF0C\u73B0\u5C31\u804C\u4E8E " : "\u73B0\u5C31\u804C\u4E8E " }, { kind: "slot", field: compF, fallbackPlaceholder: "\u5355\u4F4D\u540D\u79F0" });
  }
  if (empTypeF) {
    p3.push({ kind: "text", text: "\uFF08" }, { kind: "slot", field: empTypeF, fallbackPlaceholder: "\u5355\u4F4D\u6027\u8D28" }, { kind: "text", text: "\uFF09" });
  }
  if (compAddrF) {
    p3.push({ kind: "text", text: "\uFF0C\u529E\u516C\u4F4D\u4E8E " }, { kind: "slot", field: compAddrF, fallbackPlaceholder: "\u529E\u516C\u5730\u5740" });
  }
  if (startF) {
    p3.push({ kind: "text", text: "\uFF0C\u81EA " }, { kind: "slot", field: startF, fallbackPlaceholder: "\u5165\u804C\u5E74\u4EFD" }, { kind: "text", text: " \u8D77\u4EFB\u804C" });
  }
  if (p3.length) {
    p3.push({ kind: "text", text: "\u3002" });
    const workKeys = p3.filter((s) => s.kind === "slot").map((s) => s.field.key);
    const workUnfilled = workKeys.filter((k) => {
      const f = byKey.get(k);
      return f && !isSettled(f);
    });
    paragraphs.push({
      id: "p_work",
      label: "\u5DE5\u4F5C\u4E0E\u5355\u4F4D",
      segments: p3,
      relayHint: workUnfilled.length > 0 && workKeys.length > 1 ? { role: "\u4EBA\u4E8B/\u540C\u4E8B", buttonLabel: "\u7529\u7ED9\u540C\u4E8B\u8865", keys: workUnfilled } : void 0
    });
  }
  const p4 = [];
  const relF = get("contact_type", "contact_rel");
  const cNameF = get("contact_name");
  const cPhoneF = get("contact_mobile", "contact_phone");
  const spouseCompF = get("spouse_company");
  if (relF || cNameF || cPhoneF) {
    p4.push({ kind: "text", text: "\u5982\u9047\u7D27\u6025\u60C5\u51B5\uFF0C\u53EF\u8054\u7CFB\u6211\u7684 " });
    if (relF) p4.push({ kind: "slot", field: relF, fallbackPlaceholder: "\u4E0E\u672C\u4EBA\u5173\u7CFB" });
    if (cNameF) {
      if (relF) p4.push({ kind: "text", text: " " });
      p4.push({ kind: "slot", field: cNameF, fallbackPlaceholder: "\u8054\u7CFB\u4EBA\u59D3\u540D" });
    }
    if (cPhoneF) {
      p4.push({ kind: "text", text: "\uFF0C\u7535\u8BDD " }, { kind: "slot", field: cPhoneF, fallbackPlaceholder: "\u8054\u7CFB\u4EBA\u7535\u8BDD" });
    }
    if (spouseCompF) {
      p4.push({ kind: "text", text: "\uFF08\u5DE5\u4F5C\u5355\u4F4D " }, { kind: "slot", field: spouseCompF, fallbackPlaceholder: "\u914D\u5076\u5DE5\u4F5C\u5355\u4F4D" }, { kind: "text", text: "\uFF09" });
    }
    p4.push({ kind: "text", text: "\u3002" });
    const contactKeys = p4.filter((s) => s.kind === "slot").map((s) => s.field.key);
    const contactUnfilled = contactKeys.filter((k) => {
      const f = byKey.get(k);
      return f && !isSettled(f);
    });
    paragraphs.push({
      id: "p_contact",
      label: "\u7D27\u6025\u8054\u7CFB\u4EBA",
      segments: p4,
      relayHint: contactUnfilled.length > 0 ? { role: "\u7D27\u6025\u8054\u7CFB\u4EBA", buttonLabel: "\u7529\u7ED9 TA \u8865", keys: contactUnfilled } : void 0
    });
  }
  const placed = new Set(paragraphs.flatMap((p) => p.segments.filter((s) => s.kind === "slot").map((s) => s.field.key)));
  const extras = [...byKey.values()].filter((f) => f.visible && !f.isSovereign && !placed.has(f.key));
  if (extras.length > 0) {
    const segs = [{ kind: "text", text: "\u6B64\u5916\uFF0C" }];
    extras.forEach((f, idx) => {
      if (idx > 0) segs.push({ kind: "text", text: "\uFF0C" });
      segs.push({ kind: "text", text: `${f.label}\u4E3A ` }, { kind: "slot", field: f, fallbackPlaceholder: f.label });
    });
    segs.push({ kind: "text", text: "\u3002" });
    paragraphs.push({ id: "p_extra", segments: segs });
  }
  return paragraphs;
}
function buildTemplatedParagraphs(byKey, templates) {
  const paragraphs = [];
  const placed = /* @__PURE__ */ new Set();
  const tokenRe = /\{\{?\s*([a-zA-Z0-9_.-]+)\s*\}\}?/g;
  templates.forEach((tpl, idx) => {
    const segs = [];
    const paraFields = [];
    let cursor = 0;
    let match;
    tokenRe.lastIndex = 0;
    while ((match = tokenRe.exec(tpl.template)) !== null) {
      const before = tpl.template.slice(cursor, match.index);
      const key = match[1];
      const field = byKey.get(key);
      if (field && field.visible && !field.isSovereign) {
        if (before) segs.push({ kind: "text", text: before });
        segs.push({ kind: "slot", field, fallbackPlaceholder: field.label });
        paraFields.push(field);
        placed.add(field.key);
      }
      cursor = match.index + match[0].length;
    }
    const tail = tpl.template.slice(cursor);
    if (tail && paraFields.length > 0) segs.push({ kind: "text", text: tail });
    if (paraFields.length > 0) {
      const unfilled = paraFields.filter((f) => !isSettled(f)).map((f) => f.key);
      paragraphs.push({
        id: tpl.id || `p_tpl_${idx}`,
        label: tpl.label,
        segments: segs,
        relayHint: tpl.relayRole && unfilled.length > 0 ? { role: tpl.relayRole, buttonLabel: tpl.relayLabel || `\u7529\u7ED9${tpl.relayRole}`, keys: unfilled } : void 0
      });
    }
  });
  const extras = [...byKey.values()].filter((f) => f.visible && !f.isSovereign && !placed.has(f.key));
  if (extras.length > 0) {
    const segs = [{ kind: "text", text: "\u5176\u4F59\u4FE1\u606F\uFF1A" }];
    extras.forEach((f, idx) => {
      if (idx > 0) segs.push({ kind: "text", text: "\uFF0C" });
      segs.push({ kind: "text", text: `${f.label}\u4E3A ` }, { kind: "slot", field: f, fallbackPlaceholder: f.label });
    });
    segs.push({ kind: "text", text: "\u3002" });
    paragraphs.push({ id: "p_tpl_extra", segments: segs });
  }
  return paragraphs;
}
function isEnglishWorkbench(state) {
  const sample = [
    state.scene?.title || "",
    ...(state.allGroups || []).slice(0, 2).flatMap((g) => [g.title || "", ...(g.fields || []).slice(0, 4).map((f) => f.label || "")])
  ].join(" ");
  return sample.trim().length > 0 && !/[\u4e00-\u9fff]/.test(sample);
}
function buildGenericSchemaParagraphs(state) {
  const isEn = isEnglishWorkbench(state);
  const paragraphs = [];
  for (const grp of state.allGroups || []) {
    const visible = (grp.fields || []).filter((f) => f.visible && !f.isSovereign);
    if (visible.length === 0) continue;
    const segs = [];
    if (grp.title) {
      if (isEn) {
        if (!/^(details|main|general)$/i.test(grp.title.trim())) {
          segs.push({ kind: "text", text: `${grp.title} \u2014 ` });
        }
      } else {
        segs.push({ kind: "text", text: `\u5173\u4E8E${grp.title.replace(/信息$|资料$/, "")}\uFF0C` });
      }
    }
    visible.forEach((f, idx) => {
      if (idx > 0) segs.push({ kind: "text", text: isEn ? ", " : "\uFF0C" });
      if (f.type === "imageUpload" || f.type === "fileUpload") {
        segs.push(
          { kind: "text", text: isEn ? "Attached " : "\u5DF2\u5907\u6750\u6599 " },
          { kind: "slot", field: f, fallbackPlaceholder: isEn ? `Upload ${f.label}` : `\u4E0A\u4F20${f.label}` }
        );
      } else {
        segs.push(
          { kind: "text", text: isEn ? `${f.label} is ` : `${f.label}\u4E3A ` },
          { kind: "slot", field: f, fallbackPlaceholder: f.label }
        );
      }
    });
    segs.push({ kind: "text", text: isEn ? "." : "\u3002" });
    const unfilled = visible.filter((f) => !isSettled(f)).map((f) => f.key);
    paragraphs.push({
      id: `p_grp_${grp.key}`,
      label: grp.title || void 0,
      segments: segs,
      relayHint: !isEn && unfilled.length > 0 && /财务|开户|对公|报销|同事|单位|联系人/.test(grp.title || "") ? { role: "\u534F\u4F5C\u540C\u4E8B", buttonLabel: "\u7529\u7ED9\u540C\u4E8B\u8865", keys: unfilled } : void 0
    });
  }
  return paragraphs;
}
function findNextUnfilledSlot(doc, state, afterKey) {
  const d = state.directive;
  const missingKeys = new Set((d.missingExceptions || []).map((m) => m.key));
  const errKeys = new Set((d.validationErrors || []).map((e) => e.key));
  const hypKeys = new Set((d.pendingHypotheses || []).map((h) => h.key));
  const needsAttention = (f) => missingKeys.has(f.key) || errKeys.has(f.key) || hypKeys.has(f.key) || f.tier === "conflict" || hasPartialHint(f);
  const slots = doc.allSlots;
  const idx = slots.findIndex((s) => s.key === afterKey);
  if (idx >= 0) {
    for (let i = idx + 1; i < slots.length; i++) {
      if (needsAttention(slots[i])) return slots[i];
    }
    for (let i = 0; i < idx; i++) {
      if (needsAttention(slots[i])) return slots[i];
    }
    return null;
  }
  return slots.find((s) => s.key !== afterKey && needsAttention(s)) || null;
}
function buildLivingProseDocument(state, opts = {}) {
  const d = state.directive;
  const allVisible = (state.allGroups || []).flatMap((g) => g.fields || []).filter((f) => f.visible && !f.isSovereign);
  const byKey = new Map(allVisible.map((f) => [f.key, f]));
  const hypByKey = new Map((d.pendingHypotheses || []).map((h) => [h.key, h]));
  const missingKeys = new Set((d.missingExceptions || []).map((m) => m.key));
  const errorKeys = new Set((d.validationErrors || []).map((e) => e.key));
  const touched = opts.recentTouchedKeys || /* @__PURE__ */ new Set();
  const isPersonalCredit = state.scene.id === "credit_intake" && byKey.has("full_name") && byKey.has("address");
  const paragraphs = Array.isArray(opts.customTemplates) && opts.customTemplates.length > 0 ? buildTemplatedParagraphs(byKey, opts.customTemplates) : isPersonalCredit ? buildPersonalCreditParagraphs(byKey) : buildGenericSchemaParagraphs(state);
  const allSlots = paragraphs.flatMap(
    (p) => p.segments.filter((s) => s.kind === "slot").map((s) => s.field)
  );
  const tracked = allSlots.filter((f) => f.required || isSettled(f) || hypByKey.has(f.key));
  const totalTracked = Math.max(1, tracked.length);
  const settledCount = tracked.filter((f) => isSettled(f)).length;
  const percent = Math.min(100, Math.round(settledCount / totalTracked * 100));
  const firstConflict = (d.conflicts || [])[0];
  const firstHyp = (d.pendingHypotheses || [])[0];
  const partialSlot = allSlots.find((f) => hasPartialHint(f));
  const isFresh = d.mode === "evidence_canvas" && settledCount === 0 && !firstHyp && !partialSlot && !firstConflict;
  let whisper = { kind: "none", headline: "" };
  let focusedKey = opts.selectedKey || null;
  if (firstConflict) {
    const cf = byKey.get(firstConflict.key);
    focusedKey = focusedKey || firstConflict.key;
    whisper = {
      kind: "conflict",
      field: cf,
      headline: `\u300C${firstConflict.label}\u300D\u6709\u4E24\u5904\u8BF4\u6CD5\u4E0D\u4E00\u81F4\uFF0C\u70B9\u4E00\u4E0B\u62CD\u677F`
    };
  } else if (firstHyp) {
    const hf = byKey.get(firstHyp.key);
    focusedKey = focusedKey || firstHyp.key;
    whisper = {
      kind: "hypothesis",
      field: hf,
      hypValue: firstHyp.displayValue || String(firstHyp.value ?? ""),
      headline: `\u5DF2\u5E2E\u4F60\u8865\u9F50\u300C${firstHyp.label}\u300D`,
      subtext: firstHyp.reason
    };
  } else if (!isFresh) {
    const housingSlot = byKey.get("houseStatus");
    const residenceTouched = touched.has("address") || Boolean(partialSlot && partialSlot.key === "address");
    if (residenceTouched && housingSlot && missingKeys.has("houseStatus") && !isSettled(housingSlot)) {
      focusedKey = focusedKey || housingSlot.key;
      whisper = {
        kind: "quick_pick",
        field: housingSlot,
        headline: partialSlot ? `\u5DF2\u5B9A\u4F4D\u5230\u300C${String(partialSlot.value)}\u300D\uFF0C\u987A\u624B\u786E\u8BA4\u8FD9\u5957\u623F\u662F\uFF1A` : "\u987A\u624B\u786E\u8BA4\u4E00\u4E0B\u8FD9\u5957\u4F4F\u623F\u7684\u6027\u8D28\uFF1A"
      };
    } else if (partialSlot) {
      focusedKey = focusedKey || partialSlot.key;
      whisper = {
        kind: "partial_address",
        field: partialSlot,
        headline: partialSlot.claimReason || `\u8BF7\u8865\u5145\u300C${partialSlot.label}\u300D\u8BE6\u7EC6\u95E8\u724C`
      };
    } else {
      const nextMissing = allSlots.filter((f) => errorKeys.has(f.key) || missingKeys.has(f.key));
      const quickSelect = nextMissing.find(
        (f) => (f.type === "select" || f.type === "radioGroup") && Array.isArray(f.options) && f.options.length > 0 && f.options.length <= 5
      );
      if (quickSelect) {
        focusedKey = focusedKey || quickSelect.key;
        whisper = {
          kind: "quick_pick",
          field: quickSelect,
          headline: `\u8F7B\u70B9\u5373\u53EF\u586B\u8FDB\u4FE1\u91CC \xB7 ${quickSelect.label}`
        };
      } else if (nextMissing.length > 0) {
        focusedKey = focusedKey || nextMissing[0].key;
      } else if (d.mode === "sovereign_signoff") {
        whisper = {
          kind: "signoff_ready",
          headline: "\u6574\u4EFD\u9648\u8FF0\u5DF2\u5199\u9F50\uFF0C\u6838\u5BF9\u65E0\u8BEF\u540E\u5728\u6587\u672B\u7B7E\u5B57\u5C01\u7BB1"
        };
      }
    }
  }
  const docTitle = state.scene.title.replace(/补充表$|表$/, "\u9648\u8FF0");
  const subtitle = isFresh ? "\u8BF4\u8BDD\u3001\u62CD\u8BC1\u4EF6\u6216\u8F7B\u70B9\u7A7A\u767D\u5904\uFF0C\u6587\u5B57\u4F1A\u5B9E\u65F6\u843D\u58A8\u6210\u7BC7" : settledCount >= totalTracked && !firstHyp && !firstConflict ? "\u5168\u90E8\u5185\u5BB9\u5DF2\u843D\u58A8\u6210\u578B \xB7 \u8F7B\u70B9\u4EFB\u610F\u5B57\u8BCD\u4ECD\u53EF\u5FAE\u8C03" : `\u5DF2\u5199\u5B9E ${settledCount} \u5904\uFF0C\u8FD8\u5DEE ${Math.max(0, totalTracked - settledCount)} \u5904`;
  return {
    title: docTitle,
    subtitle,
    paragraphs,
    allSlots,
    focusedKey,
    whisper,
    settledCount,
    totalTracked,
    percent
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/localVault.ts
var CANONICAL_ALIASES = {
  full_name: ["full_name", "name", "applicant_name", "user_name", "staff_name", "employee_name", "contact_name_self", "legal_rep", "holder_name"],
  mobile: ["mobile", "phone", "cellphone", "tel", "contact_phone_self", "applicant_mobile", "staff_mobile"],
  email: ["email", "work_email", "personal_email", "contact_email", "applicant_email"],
  address: ["address", "home_address", "residence_address", "living_address"],
  edu: ["edu", "education", "highest_edu"],
  edctDgr: ["edctDgr", "degree", "highest_degree"],
  marriage: ["marriage", "marital_status"],
  work_status: ["work_status", "employment_status", "occupation_type"],
  company: ["company", "company_name", "employer", "org_name", "dept_company"],
  indiv_emp_type: ["indiv_emp_type", "company_type", "org_type"],
  work_start_time: ["work_start_time", "join_year", "hire_year"],
  company_address: ["company_address", "office_address", "work_address"]
};
var DEFAULT_BROWSER_PROVIDER = createBrowserLocalVaultProvider();
var DEMO_VAULT_SNAPSHOT = {
  ownerLabel: "\u6F14\u793A\u8D44\u6599\u888B\uFF08\u6797\u5C0F\u79BE\uFF09",
  sourceKind: "demo_seed",
  updatedAt: "2026-12-01T00:00:00.000Z",
  entries: {
    full_name: { canonicalKey: "full_name", label: "\u59D3\u540D", value: "\u6797\u5C0F\u79BE", displayValue: "\u6797\u5C0F\u79BE", updatedAt: "2026-12-01" },
    mobile: { canonicalKey: "mobile", label: "\u672C\u4EBA\u624B\u673A\u53F7", value: "13800138000", displayValue: "13800138000", isPii: true, updatedAt: "2026-12-01" },
    email: { canonicalKey: "email", label: "\u5E38\u7528\u90AE\u7BB1", value: "linxiaohe@example.test", displayValue: "linxiaohe@example.test", updatedAt: "2026-12-01" },
    address: {
      canonicalKey: "address",
      label: "\u5E38\u4F4F\u5730\u5740",
      value: "\u5E7F\u4E1C\u7701\u73E0\u6D77\u5E02\u9999\u6D32\u533A\u534E\u53D1\u65B0\u57CE",
      displayValue: "\u5E7F\u4E1C\u7701\u73E0\u6D77\u5E02\u9999\u6D32\u533A\u534E\u53D1\u65B0\u57CE",
      updatedAt: "2026-12-01"
    },
    edu: { canonicalKey: "edu", label: "\u6700\u9AD8\u5B66\u5386", value: "\u5927\u5B66\u672C\u79D1", displayValue: "\u5927\u5B66\u672C\u79D1", updatedAt: "2026-12-01" },
    edctDgr: { canonicalKey: "edctDgr", label: "\u6700\u9AD8\u5B66\u4F4D", value: "\u5B66\u58EB", displayValue: "\u5B66\u58EB", updatedAt: "2026-12-01" },
    marriage: { canonicalKey: "marriage", label: "\u5A5A\u59FB\u72B6\u51B5", value: "\u5DF2\u5A5A", displayValue: "\u5DF2\u5A5A", updatedAt: "2026-12-01" },
    work_status: {
      canonicalKey: "work_status",
      label: "\u5C31\u4E1A\u72B6\u51B5",
      value: "\u4E13\u4E1A\u6280\u672F\u4EBA\u5458",
      displayValue: "\u4E13\u4E1A\u6280\u672F\u4EBA\u5458",
      updatedAt: "2026-12-01"
    },
    company: {
      canonicalKey: "company",
      label: "\u5355\u4F4D\u540D\u79F0",
      value: "\u817E\u8BAF\u79D1\u6280\uFF08\u6DF1\u5733\uFF09\u6709\u9650\u516C\u53F8",
      displayValue: "\u817E\u8BAF\u79D1\u6280\uFF08\u6DF1\u5733\uFF09\u6709\u9650\u516C\u53F8",
      updatedAt: "2026-12-01"
    },
    indiv_emp_type: {
      canonicalKey: "indiv_emp_type",
      label: "\u5355\u4F4D\u6027\u8D28",
      value: "\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A",
      displayValue: "\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A",
      updatedAt: "2026-12-01"
    },
    work_start_time: { canonicalKey: "work_start_time", label: "\u5165\u804C\u5E74\u4EFD", value: "2021", displayValue: "2021", updatedAt: "2026-12-01" },
    company_address: {
      canonicalKey: "company_address",
      label: "\u5355\u4F4D\u6240\u5728\u5730",
      value: "\u5E7F\u4E1C\u7701\u6DF1\u5733\u5E02\u5357\u5C71\u533A\u6D77\u5929\u4E8C\u8DEF33\u53F7",
      displayValue: "\u5E7F\u4E1C\u7701\u6DF1\u5733\u5E02\u5357\u5C71\u533A\u6D77\u5929\u4E8C\u8DEF33\u53F7",
      updatedAt: "2026-12-01"
    }
  }
};
function maskSensitive(raw, isPii) {
  if (!isPii) return raw;
  if (/^1[3-9]\d{9}$/.test(raw)) return `${raw.slice(0, 3)}****${raw.slice(-4)}`;
  if (raw.length >= 12) return `${raw.slice(0, 4)}****${raw.slice(-4)}`;
  return raw;
}
function resolveVaultSnapshot(provider, opts = {}) {
  const fromInjected = provider?.getSnapshot();
  if (fromInjected && Object.keys(fromInjected.entries).length > 0) return fromInjected;
  const fromBrowser = DEFAULT_BROWSER_PROVIDER.getSnapshot();
  if (fromBrowser && Object.keys(fromBrowser.entries).length > 0) return fromBrowser;
  return opts.allowDemoSeed ? DEMO_VAULT_SNAPSHOT : null;
}
function clearBrowserVault(provider) {
  if (provider?.clear) provider.clear();
  else DEFAULT_BROWSER_PROVIDER.clear?.();
}
function resolveCanonicalKey(field) {
  const fk = field.key;
  for (const [canon, aliases] of Object.entries(CANONICAL_ALIASES)) {
    if (aliases.includes(fk)) return canon;
  }
  const combined = `${field.key} ${field.label}`;
  if (/(contact|emergency|紧急|配偶|spouse)/i.test(combined)) return null;
  if (/姓名|申请人|报销人|出差人/.test(field.label)) return "full_name";
  if (/手机号|手机|联系电话/.test(field.label)) return "mobile";
  if (/邮箱/.test(field.label)) return "email";
  if (/常住地址|居住地址/.test(field.label)) return "address";
  if (/单位名称|所在公司|公司名称|所属公司/.test(field.label)) return "company";
  if (/单位所在地|办公地址|单位地址/.test(field.label)) return "company_address";
  return null;
}
function resolveValueForField(field, entry) {
  if (Array.isArray(field.options) && field.options.length > 0) {
    const exact = field.options.find((o) => o.code === entry.value || o.name === entry.value || o.name === entry.displayValue);
    if (exact) return { value: exact.code, display: exact.name };
    const fuzzy = field.options.find((o) => o.name.includes(entry.displayValue) || entry.displayValue.includes(o.name));
    if (fuzzy) return { value: fuzzy.code, display: fuzzy.name };
    return null;
  }
  return { value: entry.value, display: entry.displayValue };
}
function matchVaultToState(state, vault, prevSelection) {
  if (!vault || !vault.entries) return null;
  const allFields = (state.allGroups || []).flatMap((g) => g.fields || []).filter((f) => !f.isSovereign);
  const settledKeys = /* @__PURE__ */ new Set();
  for (const f of allFields) {
    if (f.tier === "verified" || f.displayValue && f.tier !== "hypothesis" && f.tier !== "conflict") {
      settledKeys.add(f.key);
    }
  }
  const matched = [];
  const willRevealWork = Boolean(vault.entries.work_status && !settledKeys.has("work_status"));
  const workChildKeys = /* @__PURE__ */ new Set(["company", "indiv_emp_type", "work_start_time", "company_address"]);
  for (const f of allFields) {
    if (settledKeys.has(f.key)) continue;
    if (!f.visible && !(willRevealWork && workChildKeys.has(f.key))) continue;
    const canon = resolveCanonicalKey(f);
    if (!canon) continue;
    const entry = vault.entries[canon];
    if (!entry) continue;
    const resolved = resolveValueForField(f, entry);
    if (!resolved) continue;
    const isPii = Boolean(f.isPii || entry.isPii);
    const selected = prevSelection && prevSelection.has(f.key) ? Boolean(prevSelection.get(f.key)) : true;
    matched.push({
      fieldKey: f.key,
      canonicalKey: canon,
      label: f.label,
      resolvedValue: resolved.value,
      displayValue: resolved.display,
      maskedValue: maskSensitive(resolved.display, isPii),
      isPii,
      selected
    });
  }
  const selectedKeys = new Set(matched.filter((m) => m.selected).map((m) => m.fieldKey));
  const requiredFields = allFields.filter((f) => f.required && (f.visible || willRevealWork && workChildKeys.has(f.key)));
  const deltaLabels = requiredFields.filter((f) => !settledKeys.has(f.key) && !selectedKeys.has(f.key)).map((f) => f.label);
  return {
    sourceKind: vault.sourceKind,
    ownerLabel: vault.ownerLabel,
    matched,
    deltaLabels,
    totalRequired: requiredFields.length,
    alreadySettled: requiredFields.filter((f) => settledKeys.has(f.key)).length
  };
}
function saveStateToVaultProvider(state, provider) {
  const target = provider?.saveRecords ? provider : DEFAULT_BROWSER_PROVIDER;
  if (!target.saveRecords) return 0;
  const entries = {};
  const now = (/* @__PURE__ */ new Date()).toISOString();
  for (const grp of state.allGroups || []) {
    for (const f of grp.fields || []) {
      if (f.isSovereign || !f.visible) continue;
      if (f.tier !== "verified" && !f.displayValue) continue;
      const canon = resolveCanonicalKey(f);
      if (!canon) continue;
      const rawVal = f.displayValue || String(f.value ?? "").trim();
      if (!rawVal) continue;
      entries[canon] = {
        canonicalKey: canon,
        label: f.label,
        value: rawVal,
        displayValue: rawVal,
        isPii: f.isPii,
        updatedAt: now
      };
    }
  }
  if (Object.keys(entries).length === 0) return 0;
  return target.saveRecords(entries, entries.full_name?.displayValue);
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/surfaceCatalog.ts
var INTAKE_VIEWS = [
  {
    id: "flow",
    shortName: "\u586B\u5199",
    name: "\u805A\u7126\u586B\u5199",
    iconName: "layers",
    tagline: "\u5355\u7126\u70B9\u5361\u7247\u96F6\u65AD\u70B9\u63A8\u8FDB\uFF0C\u62CD\u56FE/\u8BF4\u8BDD/\u624B\u586B\u5168\u987A\u624B"
  },
  {
    id: "prose",
    shortName: "\u8A00\u7B3A",
    name: "\u8A00\u7B3A\u6838\u5BF9",
    iconName: "doc",
    tagline: "\u81EA\u7136\u8BED\u8A00\u9648\u8FF0\u603B\u89C8\uFF0C\u4E00\u773C\u67E5\u9519\u3001\u8FDE\u8DF3\u5FAE\u8C03\u4E0E\u843D\u6B3E\u7B7E\u53D1"
  },
  {
    id: "classic",
    shortName: "\u6E05\u5355",
    name: "\u6781\u7B80\u6E05\u5355",
    iconName: "list",
    tagline: "\u9002\u5408 1\uFF5E4 \u9879\u5FAE\u8868\u4E0E\u5B8C\u6574\u5B57\u6BB5\u5BF9\u7167"
  }
];
function normalizeIntakeView(raw) {
  if (raw === "prose") return "prose";
  if (raw === "classic") return "classic";
  return "flow";
}
function getViewMeta(id) {
  return INTAKE_VIEWS.find((v) => v.id === id) || INTAKE_VIEWS[0];
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/controller.ts
function createIntakeController(options) {
  const effectiveTransport = options.transport || (options.schema ? createLocalCognitiveTransport({
    schema: options.schema,
    meta: options.sceneMeta,
    providers: options.providers,
    extractionAdapter: options.extractionAdapter
  }) : null);
  if (!effectiveTransport) {
    throw new Error("createIntakeController requires either `transport` or `schema`.");
  }
  const effectiveVaultProvider = options.vaultProvider || options.providers?.vault || (options.hostProfile ? createHostProfileVaultProvider(options.hostProfile) : null);
  let policy = resolveInteractionConfig(options.interaction);
  let state = null;
  let busyLabel = "";
  let error = null;
  let activeView = policy.defaultView;
  let selectedChapterId = null;
  let activeTrayKey = null;
  let lastUtterance = "";
  let recentTouchedKeys = /* @__PURE__ */ new Set();
  let vaultSelection = /* @__PURE__ */ new Map();
  let lastNotifiedSubmittedAt = null;
  let destroyed = false;
  let progressStage = "idle";
  let lastStreamFieldKey = null;
  let waveTimings = {
    wave0Ms: null,
    wave1Ms: null,
    wave2Ms: null,
    streamedFields: 0
  };
  const listeners = /* @__PURE__ */ new Set();
  function computeSnapshot() {
    const focusPlan = state ? buildFocusDeckPlan(state, { selectedChapterId, recentTouchedKeys, lastUtterance }) : null;
    const proseDoc = state ? buildLivingProseDocument(state, {
      selectedKey: activeTrayKey,
      recentTouchedKeys,
      customTemplates: policy.proseTemplates
    }) : null;
    const vaultSnap = policy.capabilities.vault ? resolveVaultSnapshot(effectiveVaultProvider, { allowDemoSeed: false }) : null;
    const vaultPlan = state && vaultSnap ? matchVaultToState(state, vaultSnap, vaultSelection.size > 0 ? vaultSelection : void 0) : null;
    const selObj = {};
    if (vaultPlan) {
      for (const m of vaultPlan.matched) selObj[m.fieldKey] = m.selected;
    }
    return {
      ready: Boolean(state),
      busyLabel,
      error,
      state,
      focusPlan,
      proseDoc,
      vaultPlan,
      activeView,
      selectedChapterId,
      activeTrayKey,
      interaction: policy,
      vaultSelection: selObj,
      progressStage,
      lastStreamFieldKey,
      waveTimings: { ...waveTimings }
    };
  }
  function emit() {
    if (destroyed) return;
    const snap = computeSnapshot();
    for (const fn of [...listeners]) {
      try {
        fn(snap);
      } catch {
      }
    }
  }
  function isStateReadyForSignoff(st) {
    if (!st) return false;
    const d = st.directive;
    if (d.mode === "sovereign_signoff") return true;
    return d.missingExceptions.length === 0 && d.pendingHypotheses.length === 0 && d.conflicts.length === 0 && d.validationErrors.length === 0 && (d.verifiedClaims.length > 0 || st.dossierFields.length > 0);
  }
  async function syncAutoTransition(wasReady = false) {
    if (!state) return;
    const nowReady = isStateReadyForSignoff(state);
    if (policy.autoProseOnReady && activeView === "flow" && !wasReady && nowReady) {
      activeView = "prose";
    }
    if (state.finalized && state.finalized.submittedAt !== lastNotifiedSubmittedAt) {
      lastNotifiedSubmittedAt = state.finalized.submittedAt;
      if (options.onComplete) {
        await options.onComplete(state.finalized, state);
      }
    }
  }
  async function runBusy(label, fn) {
    busyLabel = label;
    error = null;
    emit();
    try {
      return await fn();
    } catch (e) {
      error = e?.message || "\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5";
      throw e;
    } finally {
      busyLabel = "";
      emit();
    }
  }
  const actions = {
    async start(sceneId) {
      return runBusy("\u6B63\u5728\u8F7D\u5165\u8868\u5355\u2026", async () => {
        selectedChapterId = null;
        activeTrayKey = null;
        recentTouchedKeys = /* @__PURE__ */ new Set();
        lastUtterance = "";
        vaultSelection = /* @__PURE__ */ new Map();
        lastNotifiedSubmittedAt = null;
        activeView = policy.defaultView;
        state = await effectiveTransport.start(sceneId || options.initialSceneId);
        return state;
      });
    },
    async editField(key, value, opts = {}) {
      if (!state) return null;
      const wasReady = isStateReadyForSignoff(state);
      return runBusy("\u6B63\u5728\u66F4\u65B0\u2026", async () => {
        state = await effectiveTransport.edit(state.sessionId, key, value);
        recentTouchedKeys = /* @__PURE__ */ new Set([key]);
        if (opts.autoAdvanceTray && policy.continuousTrayAdvance && activeTrayKey === key) {
          const doc = buildLivingProseDocument(state, { customTemplates: policy.proseTemplates });
          const next = findNextUnfilledSlot(doc, state, key);
          activeTrayKey = next ? next.key : null;
        }
        await syncAutoTransition(wasReady);
        return state;
      });
    },
    async ingestText(text, summary = "\u53E3\u8FF0/\u6587\u672C") {
      if (!state || !text.trim()) return state;
      const wasReady = isStateReadyForSignoff(state);
      lastUtterance = text.trim();
      progressStage = "wave0";
      lastStreamFieldKey = null;
      waveTimings = { wave0Ms: null, wave1Ms: null, wave2Ms: null, streamedFields: 0 };
      return runBusy("\u6B63\u5728\u6574\u7406\u4FE1\u606F\u2026", async () => {
        if (effectiveTransport.ingestStream) {
          const finalState = await effectiveTransport.ingestStream(
            {
              sessionId: state.sessionId,
              kind: "utterance",
              text: text.trim(),
              summary
            },
            (frame) => {
              if (frame.state) state = frame.state;
              if (frame.stage === "wave0") {
                progressStage = "wave0";
                waveTimings.wave0Ms = frame.elapsedMs ?? 0;
              } else if (frame.stage === "llm_field") {
                progressStage = "llm_field";
                lastStreamFieldKey = frame.fieldKey || null;
                waveTimings.streamedFields++;
              } else if (frame.stage === "wave1") {
                progressStage = "wave1";
                waveTimings.wave1Ms = frame.elapsedMs ?? null;
              } else if (frame.stage === "wave2") {
                progressStage = "wave2";
                waveTimings.wave2Ms = frame.elapsedMs ?? null;
              }
              emit();
            }
          );
          if (finalState) state = finalState;
        } else {
          state = await effectiveTransport.ingest({
            sessionId: state.sessionId,
            kind: "utterance",
            text: text.trim(),
            summary
          });
        }
        progressStage = "idle";
        await syncAutoTransition(wasReady);
        return state;
      });
    },
    async ingestImage(args) {
      if (!state) return null;
      const wasReady = isStateReadyForSignoff(state);
      return runBusy("\u6B63\u5728\u8BC6\u522B\u56FE\u7247\u6750\u6599\u2026", async () => {
        state = await effectiveTransport.ingest({
          sessionId: state.sessionId,
          kind: "image",
          imageBase64: args.imageBase64,
          fileName: args.fileName,
          mimeType: args.mimeType,
          summary: args.summary || args.fileName || "\u56FE\u7247\u8BC6\u522B"
        });
        await syncAutoTransition(wasReady);
        return state;
      });
    },
    async confirmHypotheses(keys) {
      if (!state) return null;
      const wasReady = isStateReadyForSignoff(state);
      return runBusy("\u6B63\u5728\u786E\u8BA4\u63A8\u6F14\u2026", async () => {
        state = await effectiveTransport.confirmHypotheses(state.sessionId, keys);
        await syncAutoTransition(wasReady);
        return state;
      });
    },
    async rejectHypotheses(keys) {
      if (!state) return null;
      return runBusy("\u6B63\u5728\u64A4\u9500\u63A8\u6F14\u2026", async () => {
        state = await effectiveTransport.rejectHypotheses(state.sessionId, keys);
        return state;
      });
    },
    async resolveConflict(key, value) {
      if (!state) return null;
      const wasReady = isStateReadyForSignoff(state);
      return runBusy("\u6B63\u5728\u88C1\u51B3\u51B2\u7A81\u2026", async () => {
        state = await effectiveTransport.resolveConflict(state.sessionId, key, value);
        await syncAutoTransition(wasReady);
        return state;
      });
    },
    toggleVaultKey(fieldKey, selected) {
      const snap = computeSnapshot();
      if (!snap.vaultPlan) return;
      if (vaultSelection.size === 0) {
        for (const m of snap.vaultPlan.matched) vaultSelection.set(m.fieldKey, m.selected);
      }
      const cur = vaultSelection.get(fieldKey) ?? true;
      vaultSelection.set(fieldKey, selected !== void 0 ? selected : !cur);
      emit();
    },
    async applyVaultConsent() {
      const snap = computeSnapshot();
      if (!state || !snap.vaultPlan) return 0;
      const chosen = snap.vaultPlan.matched.filter((m) => m.selected);
      if (chosen.length === 0) return 0;
      const wasReady = isStateReadyForSignoff(state);
      return runBusy("\u6B63\u5728\u6388\u6743\u9884\u586B\u2026", async () => {
        const ordered = [...chosen].sort((a, b) => a.fieldKey === "work_status" ? -1 : b.fieldKey === "work_status" ? 1 : 0);
        for (const item of ordered) {
          if (!state) break;
          state = await effectiveTransport.edit(state.sessionId, item.fieldKey, item.resolvedValue);
        }
        await syncAutoTransition(wasReady);
        return ordered.length;
      });
    },
    saveToVault() {
      if (!state) return 0;
      const count = saveStateToVaultProvider(state, effectiveVaultProvider);
      emit();
      return count;
    },
    async createHandoff(args) {
      if (!state || !effectiveTransport.createHandoff) return null;
      return runBusy("\u6B63\u5728\u751F\u6210\u534F\u4F5C\u94FE\u63A5\u2026", async () => {
        const res = await effectiveTransport.createHandoff({
          sessionId: state.sessionId,
          allowedKeys: args.allowedKeys,
          assigneeHint: args.assigneeHint,
          note: args.note
        });
        state = res.state;
        return { grantId: res.grant.grantId, handoffPath: res.handoffPath };
      });
    },
    async finalize(confirmPendingHypotheses = false) {
      if (!state) return null;
      return runBusy("\u6B63\u5728\u6838\u9A8C\u5E76\u63D0\u4EA4\u2026", async () => {
        state = await effectiveTransport.finalize(state.sessionId, confirmPendingHypotheses);
        await syncAutoTransition();
        return state;
      });
    },
    setView(view) {
      if (!policy.allowedViews.includes(view)) return;
      activeView = view;
      emit();
    },
    selectChapter(chapterId) {
      selectedChapterId = chapterId;
      emit();
    },
    openTray(fieldKey) {
      activeTrayKey = fieldKey;
      emit();
    },
    closeTray() {
      activeTrayKey = null;
      emit();
    },
    setInteraction(next) {
      policy = resolveInteractionConfig(next);
      if (!policy.allowedViews.includes(activeView)) {
        activeView = policy.defaultView;
      }
      emit();
    },
    async restart() {
      return actions.start(state?.scene.id || options.initialSceneId);
    }
  };
  return {
    getSnapshot: computeSnapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    actions,
    destroy() {
      destroyed = true;
      listeners.clear();
    }
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/server/prismProxy.ts
var DEFAULT_PRISM_BFF_ALLOWED_PATHS = [
  "/v1/asr/transcribe",
  "/v1/asr/hotwords/from-schema",
  "/v1/ocr/recognize",
  "/v1/ready"
];
var DEFAULT_PRISM_BFF_MAX_BODY_BYTES = 16 * 1024 * 1024;
var DEFAULT_PRISM_BFF_TIMEOUT_MS = 5e4;
function readUpstreamHeader(headers, name) {
  if (!headers) return void 0;
  const target = name.toLowerCase();
  if (typeof headers.get === "function") {
    const val = headers.get(name) ?? headers.get(target);
    return val === null || val === void 0 ? void 0 : String(val);
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && v !== void 0) {
      return Array.isArray(v) ? String(v[0] ?? "") : String(v);
    }
  }
  return void 0;
}
function normalizeRoutePath(rawPath, stripPrefix) {
  const withoutOrigin = String(rawPath || "/").replace(/^https?:\/\/[^/]+/i, "");
  const pathOnly = withoutOrigin.split("?")[0] || "/";
  let normalized = pathOnly.startsWith("/") ? pathOnly : `/${pathOnly}`;
  if (stripPrefix) {
    const prefix = `/${String(stripPrefix).replace(/^\/+|\/+$/g, "")}`;
    if (prefix !== "/" && (normalized === prefix || normalized.startsWith(`${prefix}/`))) {
      normalized = normalized.slice(prefix.length) || "/";
    }
  }
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, "");
  return normalized;
}
function isPlainObjectOrParsedBody(body) {
  return body !== void 0 && body !== null && typeof body === "object" && !Array.isArray(body);
}
function readNodeRequestJson(req, maxBytes) {
  if (isPlainObjectOrParsedBody(req?.body)) {
    const approxBytes = JSON.stringify(req.body).length;
    if (approxBytes > maxBytes) {
      const err = new Error("\u8BF7\u6C42\u4F53\u8D85\u8FC7\u4E0A\u9650");
      err.statusCode = 413;
      err.code = "PAYLOAD_TOO_LARGE";
      return Promise.reject(err);
    }
    return Promise.resolve(req.body);
  }
  if (typeof req?.body === "string") {
    if (req.body.length > maxBytes) {
      const err = new Error("\u8BF7\u6C42\u4F53\u8D85\u8FC7\u4E0A\u9650");
      err.statusCode = 413;
      err.code = "PAYLOAD_TOO_LARGE";
      return Promise.reject(err);
    }
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    } catch {
      const err = new Error("\u8BF7\u6C42 JSON \u683C\u5F0F\u975E\u6CD5");
      err.statusCode = 400;
      err.code = "INVALID_JSON";
      return Promise.reject(err);
    }
  }
  if (typeof req?.on !== "function") {
    return Promise.resolve(void 0);
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    const fail = (message, statusCode, code) => {
      if (settled) return;
      settled = true;
      const err = new Error(message);
      err.statusCode = statusCode;
      err.code = code;
      reject(err);
    };
    req.on("data", (chunk) => {
      if (settled) return;
      const len = typeof chunk?.byteLength === "number" ? chunk.byteLength : String(chunk || "").length;
      total += len;
      if (total > maxBytes) {
        try {
          req.destroy?.();
        } catch {
        }
        fail("\u8BF7\u6C42\u4F53\u8D85\u8FC7 16MB \u4E0A\u9650", 413, "PAYLOAD_TOO_LARGE");
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = typeof Buffer !== "undefined" && chunks.every((c) => typeof c !== "string") ? Buffer.concat(chunks).toString("utf8") : chunks.map((c) => String(c)).join("");
        resolve(raw.trim() ? JSON.parse(raw) : {});
      } catch {
        const err = new Error("\u8BF7\u6C42 JSON \u683C\u5F0F\u975E\u6CD5");
        err.statusCode = 400;
        err.code = "INVALID_JSON";
        reject(err);
      }
    });
    req.on("error", () => {
      fail("\u8BFB\u53D6\u8BF7\u6C42\u4F53\u5931\u8D25", 400, "INVALID_JSON");
    });
  });
}
function writeNodeJsonResponse(res, status, headers, body) {
  const payload = JSON.stringify(body);
  const outHeaders = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers
  };
  if (typeof res?.writeHead === "function" && typeof res?.end === "function") {
    res.writeHead(status, outHeaders);
    res.end(payload);
    return;
  }
  if (typeof res?.setHeader === "function") {
    for (const [k, v] of Object.entries(outHeaders)) {
      res.setHeader(k, v);
    }
  }
  if (typeof res?.status === "function" && typeof res?.json === "function") {
    res.status(status).json(body);
    return;
  }
  if (typeof res?.statusCode === "number") {
    res.statusCode = status;
  }
  res?.end?.(payload);
}
function createPrismBffProxy(options) {
  const baseUrl = String(options?.baseUrl || "").replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("createPrismBffProxy requires `baseUrl`.");
  }
  const apiKey = String(options.apiKey || "").trim();
  const maxBodyBytes = typeof options.maxBodyBytes === "number" && options.maxBodyBytes > 0 ? options.maxBodyBytes : DEFAULT_PRISM_BFF_MAX_BODY_BYTES;
  const timeoutMs = typeof options.timeoutMs === "number" && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_PRISM_BFF_TIMEOUT_MS;
  const allowedSet = new Set(
    (options.allowedPaths && options.allowedPaths.length > 0 ? options.allowedPaths : [...DEFAULT_PRISM_BFF_ALLOWED_PATHS]).map((p) => normalizeRoutePath(p))
  );
  const doFetch = options.fetchImpl || ((url, init) => {
    if (typeof globalThis !== "undefined" && typeof globalThis.fetch === "function") {
      return globalThis.fetch(url, init);
    }
    throw new Error("\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u7F3A\u5C11 fetch\uFF0C\u8BF7\u901A\u8FC7 fetchImpl \u4F20\u5165 HTTP \u5BA2\u6237\u7AEF");
  });
  async function forward(input) {
    const method = String(input.method || "GET").toUpperCase();
    const routePath = normalizeRoutePath(input.path);
    if (!allowedSet.has(routePath)) {
      return {
        status: 404,
        headers: {},
        body: {
          ok: false,
          code: "ROUTE_NOT_ALLOWED",
          error: `\u4E0D\u5141\u8BB8\u8F6C\u53D1\u7684\u8DEF\u5F84: ${routePath}`
        }
      };
    }
    if (routePath === "/v1/ready" && method !== "GET") {
      return {
        status: 405,
        headers: {},
        body: { ok: false, code: "METHOD_NOT_ALLOWED", error: "\u4EC5\u652F\u6301 GET /v1/ready" }
      };
    }
    if (routePath !== "/v1/ready" && method !== "POST") {
      return {
        status: 405,
        headers: {},
        body: { ok: false, code: "METHOD_NOT_ALLOWED", error: `\u4EC5\u652F\u6301 POST ${routePath}` }
      };
    }
    const headers = {};
    if (method !== "GET") headers["Content-Type"] = "application/json";
    if (apiKey && routePath !== "/v1/ready") {
      headers.Authorization = `Bearer ${apiKey}`;
    }
    let serializedBody;
    if (method !== "GET") {
      serializedBody = typeof input.body === "string" ? input.body : JSON.stringify(input.body ?? {});
      const byteLength = typeof Buffer !== "undefined" ? Buffer.byteLength(serializedBody, "utf8") : serializedBody.length;
      if (byteLength > maxBodyBytes) {
        return {
          status: 413,
          headers: {},
          body: {
            ok: false,
            code: "PAYLOAD_TOO_LARGE",
            error: "\u8BF7\u6C42\u4F53\u8D85\u8FC7\u5141\u8BB8\u4E0A\u9650"
          }
        };
      }
    }
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    let timedOut = false;
    const onExternalAbort = () => controller?.abort();
    if (input.signal && controller) {
      if (input.signal.aborted) controller.abort();
      else input.signal.addEventListener?.("abort", onExternalAbort, { once: true });
    }
    const timer = controller ? setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs) : null;
    try {
      const upstreamRes = await doFetch(`${baseUrl}${routePath}`, {
        method,
        headers,
        ...serializedBody !== void 0 ? { body: serializedBody } : {},
        ...controller ? { signal: controller.signal } : {}
      });
      const data = await upstreamRes.json().catch(() => ({}));
      const outHeaders = {};
      const retryAfter = readUpstreamHeader(upstreamRes.headers, "retry-after");
      if (retryAfter) outHeaders["Retry-After"] = retryAfter;
      return {
        status: upstreamRes.status,
        headers: outHeaders,
        body: data && typeof data === "object" ? data : {}
      };
    } catch (err) {
      if (timedOut || err?.name === "AbortError") {
        return {
          status: 504,
          headers: {},
          body: {
            ok: false,
            code: "INFERENCE_TIMEOUT",
            error: "Prism \u63A8\u7406\u7F51\u5173\u54CD\u5E94\u8D85\u65F6"
          }
        };
      }
      return {
        status: 502,
        headers: {},
        body: {
          ok: false,
          code: "ASR_UPSTREAM_ERROR",
          error: "Prism \u63A8\u7406\u7F51\u5173\u4E0A\u6E38\u8FDE\u63A5\u5F02\u5E38"
        }
      };
    } finally {
      if (timer) clearTimeout(timer);
      if (input.signal) input.signal.removeEventListener?.("abort", onExternalAbort);
    }
  }
  async function handleNodeRequest(req, res, opts = {}) {
    const rawUrl = req?.originalUrl || req?.url || req?.path || "/";
    const routePath = normalizeRoutePath(rawUrl, opts.stripPrefix);
    const method = String(req?.method || "GET").toUpperCase();
    let body;
    if (method !== "GET" && method !== "HEAD") {
      try {
        body = await readNodeRequestJson(req, maxBodyBytes);
      } catch (err) {
        writeNodeJsonResponse(
          res,
          Number(err?.statusCode) || 400,
          {},
          {
            ok: false,
            code: err?.code || "INVALID_JSON",
            error: err?.message || "\u8BF7\u6C42\u4F53\u89E3\u6790\u5931\u8D25"
          }
        );
        return;
      }
    }
    const result = await forward({ method, path: routePath, body });
    writeNodeJsonResponse(res, result.status, result.headers, result.body);
  }
  return { forward, handleNodeRequest };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/mcpEnrichmentClient.ts
import { spawn } from "node:child_process";
function extractAddressAndTypeFromText(text) {
  const clean = stripHtmlFootnotes(text);
  if (!clean) return {};
  let address;
  try {
    const parsed = JSON.parse(clean);
    const obj = Array.isArray(parsed) ? parsed[0] : parsed?.pois?.[0] || parsed?.results?.[0] || parsed?.data || parsed;
    if (obj && typeof obj === "object") {
      const addrCand = obj.address || obj.formatted_address || obj.headquarters || obj.location_address || [obj.pname || obj.province, obj.cityname || obj.city, obj.adname || obj.district, obj.address].filter(Boolean).join("");
      if (typeof addrCand === "string" && addrCand.trim().length >= 2) address = addrCand.trim();
      const typeText = [obj.orgType, obj.companyType, obj.enterprise_type, obj.type, obj.category, obj.description].filter(Boolean).join(" ");
      const kws = classifyOrgTypeKeywords(typeText);
      if (address || kws.length > 0) return { address, orgTypeKeywords: kws };
    }
  } catch {
  }
  const addrMatch = clean.match(
    /(?:地址|总部地点|注册地址|位于|所在地)[：:\s]*([^\n。；;]{4,48})/
  );
  if (addrMatch) {
    address = addrMatch[1].trim();
  } else {
    const geoMatch = clean.match(
      /((?:北京|上海|天津|重庆)市?[^\n，,。；;]{2,28}|[^\s，,。；;]{2,6}省[^\s，,。；;]{2,6}市[^\n，,。；;]{2,28})/
    );
    if (geoMatch) address = geoMatch[1].trim();
  }
  const orgTypeKeywords = classifyOrgTypeKeywords(clean);
  return { address, orgTypeKeywords };
}
function createStdioMcpEntityLookup(config) {
  const timeoutMs = config.timeoutMs ?? 2800;
  const sourceLabel = config.sourceLabel || "\u5916\u90E8\u5730\u56FE/\u4F01\u4E1A\u670D\u52A1\u68C0\u7D22";
  return async (rawEntity, signal) => {
    const safeEntity = sanitizeEntityForEnrichment(rawEntity);
    if (!safeEntity) return null;
    return new Promise((resolve) => {
      let settled = false;
      let buf = "";
      let nextId = 1;
      const pending = /* @__PURE__ */ new Map();
      const child = spawn(config.command, config.args || [], {
        env: { ...process.env, ...config.env || {} },
        stdio: ["pipe", "pipe", "pipe"]
      });
      const finish = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          child.kill();
        } catch {
        }
        resolve(val);
      };
      const timer = setTimeout(() => finish(null), timeoutMs);
      if (typeof timer.unref === "function") timer.unref();
      if (signal) {
        if (signal.aborted) return finish(null);
        signal.addEventListener("abort", () => finish(null), { once: true });
      }
      child.on("error", () => finish(null));
      child.on("exit", () => {
        if (!settled) finish(null);
      });
      const sendRpc = (method, params, isNotification = false) => {
        if (isNotification) {
          const line2 = JSON.stringify({ jsonrpc: "2.0", method, ...params ? { params } : {} }) + "\n";
          child.stdin.write(line2);
          return Promise.resolve(null);
        }
        const id = nextId++;
        const line = JSON.stringify({ jsonrpc: "2.0", id, method, ...params ? { params } : {} }) + "\n";
        return new Promise((res) => {
          pending.set(id, res);
          child.stdin.write(line);
        });
      };
      child.stdout.on("data", (chunk) => {
        buf += chunk.toString("utf8");
        let idx = buf.indexOf("\n");
        while (idx !== -1) {
          const line = buf.slice(0, idx).trim();
          buf = buf.slice(idx + 1);
          idx = buf.indexOf("\n");
          if (!line) continue;
          try {
            const msg = JSON.parse(line);
            if (typeof msg.id === "number" && pending.has(msg.id)) {
              const fn = pending.get(msg.id);
              pending.delete(msg.id);
              fn(msg);
            }
          } catch {
          }
        }
      });
      (async () => {
        try {
          const initResp = await sendRpc("initialize", {
            protocolVersion: "2024-11-05",
            capabilities: {},
            clientInfo: { name: "agentprismform-cip", version: "2.1.0" }
          });
          if (!initResp || initResp.error) return finish(null);
          await sendRpc("notifications/initialized", void 0, true);
          let chosenTool = config.toolName;
          let chosenArg = config.argName;
          if (!chosenTool) {
            const listResp = await sendRpc("tools/list", {});
            const tools = listResp?.result?.tools || [];
            const preferred = tools.find((t) => /(search|poi|place|company|entity|enterprise|geo|lookup)/i.test(String(t.name || ""))) || tools[0];
            if (!preferred) return finish(null);
            chosenTool = String(preferred.name);
            const propKeys = Object.keys(preferred.inputSchema?.properties || {});
            chosenArg = chosenArg || propKeys.find((k) => /^(query|keywords|keyword|company|entity|name|q|address)$/i.test(k)) || propKeys[0] || "query";
          }
          const callResp = await sendRpc("tools/call", {
            name: chosenTool,
            arguments: { [chosenArg || "query"]: safeEntity }
          });
          const contentArr = callResp?.result?.content || [];
          const combinedText = contentArr.map((c) => typeof c?.text === "string" ? c.text : "").filter(Boolean).join("\n");
          if (!combinedText) return finish(null);
          const parsed = extractAddressAndTypeFromText(combinedText);
          if (!parsed.address && (!parsed.orgTypeKeywords || parsed.orgTypeKeywords.length === 0)) {
            return finish(null);
          }
          finish({
            canonicalName: safeEntity,
            address: parsed.address,
            orgTypeKeywords: parsed.orgTypeKeywords,
            sourceLabel
          });
        } catch {
          finish(null);
        }
      })();
    });
  };
}
function createAmapPoiLookup(options) {
  const timeoutMs = options.timeoutMs ?? 2500;
  return async (rawEntity, signal) => {
    const safeEntity = sanitizeEntityForEnrichment(rawEntity);
    if (!safeEntity || !options.apiKey) return null;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    if (typeof timer.unref === "function") timer.unref();
    if (signal) signal.addEventListener("abort", () => ac.abort(), { once: true });
    try {
      const url = `https://restapi.amap.com/v3/place/text?key=${encodeURIComponent(options.apiKey)}&keywords=${encodeURIComponent(safeEntity)}&offset=3&page=1`;
      const res = await fetch(url, { signal: ac.signal });
      if (!res.ok) return null;
      const json = await res.json();
      const poi = Array.isArray(json?.pois) ? json.pois[0] : null;
      if (!poi) return null;
      const parts = [poi.pname, poi.cityname, poi.adname, typeof poi.address === "string" ? poi.address : ""].filter((x) => typeof x === "string" && x.trim() && x !== "[]");
      const deduped = parts.reduce((acc, p) => {
        if (!acc.some((prev) => prev.includes(p))) acc.push(p);
        return acc;
      }, []);
      const address = deduped.join("");
      if (!address) return null;
      return {
        canonicalName: String(poi.name || safeEntity),
        address,
        sourceLabel: "\u9AD8\u5FB7\u5730\u56FE\u68C0\u7D22"
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };
}
function cleanBaikeCardValue(val) {
  const joined = Array.isArray(val) ? val.join("\u3001") : String(val || "");
  return stripHtmlFootnotes(joined).replace(/(?:[、,，；;]\s*)+$/, "").split(/[；;]/)[0].trim();
}
function createPublicEntityLookup(options = {}) {
  const timeoutMs = options.timeoutMs ?? 2600;
  return async (rawEntity, signal) => {
    const safeEntity = sanitizeEntityForEnrichment(rawEntity);
    if (!safeEntity) return null;
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), timeoutMs);
    if (typeof timer.unref === "function") timer.unref();
    if (signal) signal.addEventListener("abort", () => ac.abort(), { once: true });
    try {
      const baikeUrl = `https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_key=${encodeURIComponent(safeEntity)}`;
      const mapHqUrl = `https://map.baidu.com/su?wd=${encodeURIComponent(`${safeEntity}\u603B\u90E8`)}&cid=0&type=0`;
      const mapPoiUrl = `https://map.baidu.com/su?wd=${encodeURIComponent(safeEntity)}&cid=1&type=0&newmap=1`;
      const [baikeRes, mapRes, poiRes] = await Promise.all([
        fetch(baikeUrl, { headers: { "User-Agent": "Mozilla/5.0" }, signal: ac.signal }).then((r) => r.ok ? r.json() : null).catch(() => null),
        fetch(mapHqUrl, { headers: { "User-Agent": "Mozilla/5.0" }, signal: ac.signal }).then((r) => r.ok ? r.json() : null).catch(() => null),
        fetch(mapPoiUrl, { headers: { "User-Agent": "Mozilla/5.0" }, signal: ac.signal }).then((r) => r.ok ? r.json() : null).catch(() => null)
      ]);
      let address = "";
      let rawTypeText = "";
      const cards = Array.isArray(baikeRes?.card) ? baikeRes.card : [];
      const addrCard = cards.find((c) => /^(总部地点|总部地址|公司总部|总部)$/.test(String(c?.name || "").trim())) || cards.find((c) => /(总部地点|注册地址|办公地点|地址)/.test(String(c?.name || "")));
      if (addrCard) {
        const cleaned = cleanBaikeCardValue(addrCard.value).split(/[、，,]/)[0].trim();
        if (cleaned.length >= 2 && cleaned.length <= 48) address = cleaned;
      }
      const abstractText = stripHtmlFootnotes(`${baikeRes?.desc || ""} ${baikeRes?.abstract || ""}`);
      if (!address && abstractText) {
        const m = abstractText.match(/(?:总部位于|总部设在|注册地位于|成立于)([^\s，,。；;（(]{2,20})/);
        if (m && /(市|省|区|北京|上海|深圳|广州|杭州|成都|南京|武汉|苏州|西安|重庆|天津|宁德|合肥|珠海)/.test(m[1])) {
          address = m[1].trim();
        }
      }
      if (!address && Array.isArray(mapRes?.s)) {
        for (const item of mapRes.s) {
          const parts = String(item).split("$");
          const city = (parts[0] || "").trim();
          const dist = (parts[1] || "").trim();
          const name = (parts[3] || "").trim();
          if (city && name && (name.includes(safeEntity.slice(0, 2)) || name.includes("\u603B\u90E8"))) {
            address = normalizeChinaAddress(`${city}${dist && dist !== city ? dist : ""}`).normalized;
            break;
          }
        }
      }
      if (!address && Array.isArray(poiRes?.s)) {
        for (const item of poiRes.s) {
          const parts = String(item).split("$");
          const city = (parts[0] || "").trim();
          const dist = (parts[1] || "").trim();
          const poiName = (parts[3] || "").trim();
          if (city && dist && poiName && !/公交车站|地铁站|停车场/.test(poiName)) {
            address = normalizeChinaAddress(`${city}${dist !== city ? dist : ""}${poiName}`).normalized;
            break;
          }
        }
      }
      const typeCard = cards.find((c) => /(公司类型|企业类型|公司性质|单位性质|组织形式)/.test(String(c?.name || "")));
      if (typeCard) rawTypeText = cleanBaikeCardValue(typeCard.value);
      if (!rawTypeText) rawTypeText = abstractText;
      const orgTypeKeywords = classifyOrgTypeKeywords(`${rawTypeText} ${abstractText}`);
      if (!address && orgTypeKeywords.length === 0) return null;
      return {
        canonicalName: String(baikeRes?.title || safeEntity),
        ...address ? { address } : {},
        ...orgTypeKeywords.length > 0 ? { orgTypeKeywords } : {},
        sourceLabel: "\u516C\u5F00\u4F01\u4E1A\u4FE1\u606F\u68C0\u7D22"
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };
}
function parseEnvMcpCommand(rawCmd, sourceLabel, timeoutMs) {
  const clean = String(rawCmd || "").trim();
  if (!clean) return null;
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  return { command: parts[0], args: parts.slice(1), sourceLabel, timeoutMs };
}
function createConfiguredEnrichmentLookup(options = {}) {
  const timeoutMs = options.timeoutMs ?? 2800;
  const lookups = [];
  const envGeo = parseEnvMcpCommand(process.env.CIP_GEO_MCP_CMD, "\u5916\u90E8\u5730\u56FE\u68C0\u7D22\u670D\u52A1", timeoutMs);
  const envEnt = parseEnvMcpCommand(process.env.CIP_ENTITY_MCP_CMD, "\u5916\u90E8\u4F01\u4E1A\u68C0\u7D22\u670D\u52A1", timeoutMs);
  for (const cfg of [...options.mcpServers || [], ...envEnt ? [envEnt] : [], ...envGeo ? [envGeo] : []]) {
    lookups.push(createStdioMcpEntityLookup(cfg));
  }
  const amapKey = options.amapApiKey || process.env.AMAP_MAPS_API_KEY;
  if (amapKey) {
    lookups.push(createAmapPoiLookup({ apiKey: amapKey, timeoutMs }));
  }
  if (options.allowPublicLookup) {
    lookups.push(createPublicEntityLookup({ timeoutMs }));
  }
  return async (safeEntity, signal) => {
    let merged = null;
    for (const fn of lookups) {
      if (signal?.aborted) break;
      const res = await fn(safeEntity, signal).catch(() => null);
      if (!res) continue;
      if (!merged) {
        merged = { ...res };
      } else {
        if (!merged.address && res.address) merged.address = res.address;
        if ((!merged.orgTypeKeywords || merged.orgTypeKeywords.length === 0) && res.orgTypeKeywords?.length) {
          merged.orgTypeKeywords = res.orgTypeKeywords;
        }
      }
      if (merged.address && merged.orgTypeKeywords && merged.orgTypeKeywords.length > 0) break;
    }
    return merged;
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/intakeManager.ts
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
function resolveFormCoreCtor() {
  try {
    const mod2 = __require("@agentprismform/core");
    if (mod2 && mod2.FormCore) return mod2.FormCore;
  } catch {
  }
  const mod = __require(path.resolve(__dirname, "../../core/dist/index.js"));
  return mod.FormCore;
}
var DEFAULT_SESSION_TTL_MS = 24 * 60 * 60 * 1e3;
function resolveSessionTtlMs() {
  const raw = Number(process.env.FORM_SCHEMA_AGENT_SESSION_TTL_MS);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_SESSION_TTL_MS;
}
function resolveSessionsDir(dataDir) {
  const base = path.resolve(
    dataDir || process.env.FORM_SCHEMA_AGENT_DATA_DIR || path.join(os.homedir(), ".form-schema-agent")
  );
  const dir = path.join(base, "intake-sessions");
  fs.mkdirSync(dir, { recursive: true, mode: 448 });
  try {
    fs.chmodSync(dir, 448);
  } catch {
  }
  return dir;
}
function purgeExpiredSessions(dir, ttlMs = resolveSessionTtlMs()) {
  try {
    const cutoff = Date.now() - ttlMs;
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith(".json")) continue;
      const full = path.join(dir, name);
      try {
        const st = fs.statSync(full);
        if (st.isFile() && st.mtimeMs < cutoff) {
          fs.unlinkSync(full);
        }
      } catch {
      }
    }
  } catch {
  }
}
function sessionFilePath(sessionId, dataDir) {
  const safeId = String(sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) throw Object.assign(new Error("\u65E0\u6548\u7684 intake sessionId"), { code: "INVALID_ARGUMENT" });
  return path.join(resolveSessionsDir(dataDir), `${safeId}.json`);
}
function writeJsonAtomic(filePath, payload) {
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + "\n", { encoding: "utf8", mode: 384 });
  try {
    fs.chmodSync(tmp, 384);
  } catch {
  }
  fs.renameSync(tmp, filePath);
}
function loadSchemaInput(input) {
  if (input.schema && typeof input.schema === "object" && Array.isArray(input.schema.groups)) {
    return JSON.parse(JSON.stringify(input.schema));
  }
  if (input.schemaPath) {
    const abs = path.resolve(input.schemaPath);
    if (!fs.existsSync(abs)) {
      throw Object.assign(new Error(`FormSchema \u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${abs}`), { code: "NOT_FOUND" });
    }
    const raw = JSON.parse(fs.readFileSync(abs, "utf8"));
    const unwrapped = raw && raw.schema && Array.isArray(raw.schema.groups) ? raw.schema : raw;
    if (!unwrapped || !Array.isArray(unwrapped.groups)) {
      throw Object.assign(new Error("\u6587\u4EF6\u4E0D\u662F\u5408\u6CD5\u7684 FormSchema\uFF08\u7F3A\u5C11 groups \u6570\u7EC4\uFF09"), { code: "INVALID_ARGUMENT" });
    }
    return unwrapped;
  }
  throw Object.assign(new Error("\u5FC5\u987B\u63D0\u4F9B schema \u6216 schemaPath"), { code: "INVALID_ARGUMENT" });
}
async function hydrateRuntime(record, adapter) {
  const FormCoreCtor = resolveFormCoreCtor();
  const mem = /* @__PURE__ */ new Map();
  const core = new FormCoreCtor(JSON.parse(JSON.stringify(record.schema)), {
    get: (k) => mem.get(k),
    set: (k, v) => mem.set(k, v),
    remove: (k) => mem.delete(k)
  });
  await core.init({});
  const entries = Object.entries(record.values || {});
  for (let pass = 0; pass < 2; pass++) {
    for (const [k, v] of entries) {
      if (core.fields[k] && (pass === 0 || core.fields[k].visible !== false)) {
        try {
          core.setControlData(k, v);
        } catch {
        }
      }
    }
  }
  const session = new IntentFillSession({
    schema: record.schema,
    core,
    adapter,
    mode: record.mode,
    locale: record.locale,
    reviewCritical: record.reviewCritical,
    protectOverwrite: record.protectOverwrite
  });
  session.revision = record.revision;
  for (const k of record.touchedKeys || []) {
    ;
    session.touchedKeys.add(k);
  }
  for (const prop of record.pendingProposals || []) {
    ;
    session.pendingMap.set(prop.key, prop);
  }
  if (record.dictionaryBundle) {
    session.dictionaries.load(record.dictionaryBundle);
  }
  for (const [k, raw] of Object.entries(record.dictionaryRawMentions || {})) {
    if (raw) {
      const st = session.dictionaries.capture(k, raw);
      const choice = record.dictionaryChoices?.[k];
      if (choice) {
        try {
          session.dictionaries.choose(k, choice, st.token);
        } catch {
        }
      }
    }
  }
  return { core, session };
}
function buildAgentQuestion(plan, readiness, locale) {
  const isEn = locale === "en-US";
  if (readiness.pendingConfirmations.length > 0) {
    const list = readiness.pendingConfirmations.map((p) => `${p.label}\uFF08${p.displayValue}\uFF09`).join(isEn ? ", " : "\u3001");
    return isEn ? `Please confirm these extracted details with the user: ${list}.` : `\u8BF7\u5411\u7528\u6237\u786E\u8BA4\u4EE5\u4E0B\u4FE1\u606F\u65E0\u8BEF\uFF1A${list}\u3002`;
  }
  if (readiness.invalidFields.length > 0) {
    const f = readiness.invalidFields[0];
    return isEn ? `Ask the user to correct "${f.label}": ${f.reason}` : `\u8BF7\u5411\u7528\u6237\u6838\u5BF9\u300C${f.label}\u300D\uFF1A${f.reason}`;
  }
  if (readiness.missingRequired.length === 0 && readiness.manualOnlyPending.length > 0) {
    const names = readiness.manualOnlyPending.map((m) => m.label).join(isEn ? ", " : "\u3001");
    return isEn ? `All conversational fields are complete. Hand off to user for sovereign sign-off: ${names}.` : `\u6240\u6709\u5BF9\u8BDD\u5B57\u6BB5\u5DF2\u6536\u9F50\uFF01\u8BF7\u5C06\u786E\u8BA4\u5361\u7247\u4EA4\u7ED9\u7528\u6237\u672C\u4EBA\u5B8C\u6210\uFF1A${names}\u3002`;
  }
  if (readiness.complete) {
    return isEn ? "All required information is complete and validated. Ready to call intake_finalize." : "\u6240\u6709\u5FC5\u586B\u4FE1\u606F\u5DF2\u6536\u96C6\u5E76\u6821\u9A8C\u901A\u8FC7\uFF0C\u53EF\u8C03\u7528 intake_finalize \u751F\u6210\u6700\u7EC8\u63D0\u4EA4\u8F7D\u8377\u3002";
  }
  return plan.activeBeat.guidance;
}
function snapshotRecordFromRuntime(prev, core, session, extra) {
  const values = {};
  for (const item of collectSchemaItems(prev.schema)) {
    const f = core.fields[item.key];
    if (f && !isEmptyFieldValue(f.value)) {
      values[item.key] = f.value;
    }
  }
  const dictMentions = {};
  const dictChoices = {};
  for (const st of session.dictionaries.allStates()) {
    if (st.raw) dictMentions[st.key] = st.raw;
    if (st.status === "resolved" && st.candidates.length > 1 && st.code) {
      const hit = st.candidates.find((c) => c.code === st.code);
      if (hit) dictChoices[st.key] = hit.id;
    }
  }
  const readiness = session.inspectReadiness();
  const nextStatus = extra?.status || (prev.status === "finalized" ? "finalized" : readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.invalidFields.length === 0 ? "ready_for_signoff" : "collecting");
  return {
    ...prev,
    ...extra,
    status: nextStatus,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    revision: session.revision,
    values,
    touchedKeys: [...session.touchedKeys],
    pendingProposals: session.getPendingProposals(),
    dictionaryRawMentions: dictMentions,
    dictionaryChoices: dictChoices
  };
}
var NOOP_ADAPTER = {
  name: "agent-direct",
  async extract() {
    return { patch: {}, mentions: {}, elapsedMs: 0, model: "agent-direct" };
  }
};
function formatDisplayForIntake(item, value, locale) {
  if (isEmptyFieldValue(value)) return locale === "en-US" ? "Empty" : "\u672A\u586B\u5199";
  if (typeof value === "boolean") return value ? locale === "en-US" ? "Yes" : "\u662F" : locale === "en-US" ? "No" : "\u5426";
  const opts = extractStaticOptions(item);
  if (opts) {
    if (Array.isArray(value)) {
      return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
    }
    const hit = opts.find((o) => o.code === String(value));
    if (hit) return hit.name;
  }
  return Array.isArray(value) ? value.join(", ") : String(value);
}
function coerceValueForIntake(item, rawValue) {
  const opts = extractStaticOptions(item);
  if (item.type === "number" || item.type === "stepper" || item.type === "slider") {
    const num = typeof rawValue === "number" ? rawValue : typeof rawValue === "string" ? Number(rawValue.trim()) : NaN;
    if (!Number.isFinite(num)) {
      return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u6709\u6548\u6570\u5B57\u3002` };
    }
    return { ok: true, value: num };
  }
  if (item.type === "switch") {
    if (typeof rawValue === "boolean") return { ok: true, value: rawValue };
    if (rawValue === "true" || rawValue === "Y" || rawValue === 1) return { ok: true, value: true };
    if (rawValue === "false" || rawValue === "N" || rawValue === 0) return { ok: true, value: false };
    return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u5E03\u5C14\u503C\u3002` };
  }
  if (item.type === "select" || item.type === "radioGroup") {
    const str2 = String(rawValue ?? "").trim();
    if (!str2) return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u4E0D\u80FD\u4E3A\u7A7A\u3002` };
    if (opts) {
      const hit = opts.find((o) => o.code === str2) || opts.find((o) => o.name === str2) || opts.find((o) => o.name.includes(str2) || str2.includes(o.name));
      if (!hit) {
        return { ok: false, code: "INVALID_OPTION", message: `${item.label || item.key} \u9009\u9879\u300C${str2}\u300D\u4E0D\u5728\u5408\u6CD5\u679A\u4E3E\u5185\u3002` };
      }
      return { ok: true, value: hit.code };
    }
    return { ok: true, value: str2 };
  }
  if (item.type === "checkboxGroup") {
    const arr = Array.isArray(rawValue) ? rawValue.map(String) : typeof rawValue === "string" ? [rawValue] : null;
    if (!arr || arr.length === 0) {
      return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u9009\u9879\u6570\u7EC4\u3002` };
    }
    if (opts) {
      const mapped = arr.map((v) => opts.find((o) => o.code === v || o.name === v)?.code || "");
      if (mapped.some((m) => !m)) {
        return { ok: false, code: "INVALID_OPTION", message: `${item.label || item.key} \u5305\u542B\u65E0\u6548\u9009\u9879\u4EE3\u7801\u3002` };
      }
      return { ok: true, value: [...new Set(mapped)] };
    }
    return { ok: true, value: arr };
  }
  const str = typeof rawValue === "string" ? rawValue.trim() : typeof rawValue === "number" ? String(rawValue) : "";
  if (!str) return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u6709\u6548\u503C\u3002` };
  return { ok: true, value: str };
}
function buildDerivationContextForIntake(record, core, session, rawText) {
  const facts = /* @__PURE__ */ new Map();
  const activeHypotheses = /* @__PURE__ */ new Map();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  for (const item of collectSchemaItems(record.schema)) {
    const f = core.fields[item.key];
    if (f && !isEmptyFieldValue(f.value)) {
      const disp = formatDisplayForIntake(item, f.value, record.locale);
      facts.set(item.key, {
        claimId: `clm_${item.key}`,
        key: item.key,
        label: item.label || item.key,
        value: f.value,
        displayValue: disp,
        maskedDisplayValue: disp,
        isPii: classifyFieldRisk(item) === "CRITICAL",
        tier: "VERIFIED_FACT",
        derivationKind: "agent_patch",
        sourceEvidenceIds: [],
        sourceSummary: "\u4F1A\u8BDD\u4E8B\u5B9E",
        reason: "\u5F53\u524D\u4F1A\u8BDD\u5DF2\u786E\u8BA4\u503C",
        confidenceBand: "high",
        status: "confirmed",
        updatedAt: now
      });
    }
  }
  for (const prop of session.getPendingProposals()) {
    if (!facts.has(prop.key)) {
      activeHypotheses.set(prop.key, {
        claimId: `hyp_${prop.key}`,
        key: prop.key,
        label: prop.label,
        value: prop.value,
        displayValue: prop.displayValue,
        maskedDisplayValue: prop.displayValue,
        isPii: prop.risk === "CRITICAL",
        tier: "DERIVED_HYPOTHESIS",
        derivationKind: "entity_enrichment",
        sourceEvidenceIds: [],
        sourceSummary: prop.sourceSummary || "\u5F85\u786E\u8BA4\u5EFA\u8BAE",
        reason: prop.explanation || prop.reason,
        confidenceBand: "medium",
        status: "active",
        updatedAt: now
      });
    }
  }
  return {
    schema: record.schema,
    activeSlice: buildActiveContextSlice(record.schema, core.fields, { locale: record.locale }),
    facts,
    activeHypotheses,
    evidenceList: [],
    rawText: rawText || (record.rawUtterances || []).join("\n"),
    depth: 0,
    locale: record.locale
  };
}
function buildCognitiveBridgeMeta(record, core, session) {
  const ctx = buildDerivationContextForIntake(record, core, session);
  const enrichmentRequests = buildEnrichmentRequests(ctx);
  const activeHandoffs = (record.handoffs || []).map((g) => ({ ...g }));
  const nextEnrichmentHint = enrichmentRequests.length > 0 ? record.locale === "en-US" ? `External retrieval suggested for "${enrichmentRequests[0].queryEntity}" (${enrichmentRequests.map((r) => r.capability).join(", ")}) -> target keys [${enrichmentRequests.flatMap((r) => r.targetKeys).join(", ")}]. Call your installed map/company MCP, then pass results back via form_intake_enrich.` : `\u53EF\u6309\u5DF2\u8131\u654F\u5B9E\u4F53\u300C${enrichmentRequests[0].queryEntity}\u300D\u8C03\u7528\u9AD8\u5FB7/\u767E\u5EA6\u5730\u56FE\u6216\u4F01\u67E5\u67E5\u7B49\u68C0\u7D22 MCP\uFF08${enrichmentRequests.map((r) => r.capability).join(" / ")}\uFF09\uFF0C\u8865\u5168\u5B57\u6BB5 [${enrichmentRequests.flatMap((r) => r.targetKeys).join(", ")}] \u540E\u901A\u8FC7 form_intake_enrich \u56DE\u586B\u3002` : null;
  return {
    enrichmentRequests,
    activeHandoffs,
    enrichmentLogCount: (record.enrichmentLog || []).length,
    nextEnrichmentHint
  };
}
function runDeterministicOfflineDerivationsOnCore(record, core, session, rawText) {
  const provider = createDeterministicDerivationProvider();
  const ctx = buildDerivationContextForIntake(record, core, session, rawText);
  const proposals = provider.derive(ctx);
  const itemsByKey = new Map(collectSchemaItems(record.schema).map((i) => [i.key, i]));
  const applied = [];
  const proposed = [];
  const items = Array.isArray(proposals) ? proposals : [];
  for (const prop of items) {
    const item = itemsByKey.get(prop.key);
    const field = core.fields[prop.key];
    if (!item || !field || field.visible === false || !isEmptyFieldValue(field.value)) continue;
    if (classifyFieldPolicy(item) === "forbidden") continue;
    if (session.getPendingProposals().some((p) => p.key === prop.key)) continue;
    const coerced = coerceValueForIntake(item, prop.value);
    if (!coerced.ok) continue;
    if (prop.tier === "VERIFIED_FACT") {
      try {
        core.setControlData(prop.key, coerced.value);
        session.touchedKeys.add(prop.key);
        applied.push({
          key: prop.key,
          label: item.label || prop.key,
          value: coerced.value,
          displayValue: formatDisplayForIntake(item, coerced.value, record.locale),
          previousValue: null
        });
      } catch {
      }
    } else {
      const proposal = {
        key: prop.key,
        label: item.label || prop.key,
        value: coerced.value,
        displayValue: formatDisplayForIntake(item, coerced.value, record.locale),
        previousValue: null,
        risk: classifyFieldRisk(item),
        reason: "EXTERNAL_ENRICHMENT",
        sourceSummary: prop.sourceSummary || "\u786E\u5B9A\u6027\u79BB\u7EBF\u63A8\u5BFC",
        explanation: prop.reason
      };
      session.pendingMap.set(prop.key, proposal);
      proposed.push(proposal);
    }
  }
  return { applied, proposed };
}
function loadPersistedRecord(sessionId, dataDir) {
  const fp = sessionFilePath(sessionId, dataDir);
  if (!fs.existsSync(fp)) {
    throw Object.assign(new Error(`\u672A\u627E\u5230 Intake \u4F1A\u8BDD\uFF1A${sessionId}`), { code: "NOT_FOUND" });
  }
  return JSON.parse(fs.readFileSync(fp, "utf8"));
}
async function intakeStart(input) {
  purgeExpiredSessions(resolveSessionsDir(input.dataDir));
  const schema = loadSchemaInput(input);
  const locale = input.locale === "en-US" ? "en-US" : "zh-CN";
  const mode = input.mode || "smart";
  const sessionId = input.sessionId ? String(input.sessionId).replace(/[^a-zA-Z0-9_-]/g, "") : `intk_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
  const initialRecord = {
    version: 1,
    sessionId,
    status: "collecting",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    locale,
    mode,
    reviewCritical: input.reviewCritical !== false,
    protectOverwrite: input.protectOverwrite !== false,
    schema,
    values: {},
    touchedKeys: [],
    pendingProposals: [],
    dictionaryBundle: input.dictionaryBundle || null,
    dictionaryRawMentions: {},
    dictionaryChoices: {},
    revision: 0,
    finalSubmission: null
  };
  const { core, session } = await hydrateRuntime(initialRecord, NOOP_ADAPTER);
  const saved = snapshotRecordFromRuntime(initialRecord, core, session);
  writeJsonAtomic(sessionFilePath(sessionId, input.dataDir), saved);
  const plan = session.getFillPlan();
  const readiness = session.inspectReadiness();
  const slice = session.getActiveSlice();
  return {
    status: "started",
    sessionId,
    sessionStatus: saved.status,
    schemaTitle: schema.title || "",
    locale,
    archetype: plan.archetype,
    revision: saved.revision,
    activeContextSlice: slice,
    plan,
    readiness,
    cognitive: buildCognitiveBridgeMeta(saved, core, session),
    nextQuestionForUser: buildAgentQuestion(plan, readiness, locale),
    handoffRecommended: readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.manualOnlyPending.length > 0
  };
}
async function intakeSubmitTurn(input) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir);
  if (record.status === "finalized") {
    throw Object.assign(new Error("\u8BE5 Intake \u4F1A\u8BDD\u5DF2\u5B8C\u6210\u6700\u7EC8\u63D0\u4EA4\uFF0C\u4E0D\u53EF\u7EE7\u7EED\u4FEE\u6539\u3002"), { code: "INVALID_STATE" });
  }
  const hasDirectPatch = Boolean(
    input.patch && Object.keys(input.patch).length > 0 || input.mentions && Object.keys(input.mentions).length > 0
  );
  const hasText = typeof input.text === "string" && input.text.trim().length > 0;
  let resolvedImageBase64 = typeof input.imageBase64 === "string" ? input.imageBase64.trim() : "";
  let resolvedMimeType = input.imageMimeType;
  if (!resolvedImageBase64 && input.imagePath) {
    const absImg = path.resolve(input.imagePath);
    if (!fs.existsSync(absImg)) {
      throw Object.assign(new Error(`\u56FE\u7247\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${absImg}`), { code: "NOT_FOUND" });
    }
    resolvedImageBase64 = fs.readFileSync(absImg).toString("base64");
    if (!resolvedMimeType) {
      const ext = path.extname(absImg).toLowerCase();
      resolvedMimeType = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".webp" ? "image/webp" : "image/png";
    }
  }
  const hasImage = Boolean(resolvedImageBase64);
  if (!hasDirectPatch && !hasText && !hasImage) {
    throw Object.assign(new Error("\u8BF7\u63D0\u4F9B patch/mentions\uFF08Agent \u7ED3\u6784\u5316\u586B\u69FD\uFF09\u3001text\uFF08\u7528\u6237\u539F\u8BDD\uFF09\u6216 imageBase64/imagePath\uFF08\u540D\u7247\u6216\u622A\u56FE\uFF09\u4E4B\u4E00\u3002"), {
      code: "INVALID_ARGUMENT"
    });
  }
  let adapter = input.adapter || NOOP_ADAPTER;
  let turnText = hasText ? String(input.text).trim() : "[agent-patch]";
  let enableFastPath = true;
  if (hasDirectPatch) {
    enableFastPath = false;
    adapter = {
      name: "agent-direct-patch",
      async extract() {
        return {
          patch: input.patch || {},
          mentions: input.mentions || {},
          elapsedMs: 0,
          model: "agent-direct-patch"
        };
      }
    };
  } else if (input.useLocalSlm !== false && !input.adapter) {
    adapter = createOllamaIntentAdapter({
      baseUrl: input.ollamaUrl || process.env.OLLAMA_URL || "http://127.0.0.1:11434",
      model: input.model || process.env.INTENT_FILL_MODEL || "qwen3.5:4b-q4_K_M",
      visionModel: input.visionModel || process.env.INTENT_FILL_VISION_MODEL || input.model || process.env.INTENT_FILL_MODEL || "qwen3.5:4b-q4_K_M",
      think: false
    });
  }
  const { core, session } = await hydrateRuntime(record, adapter);
  session.enableFastPath = enableFastPath;
  const turn = !hasDirectPatch && hasImage ? await session.extractFromImage(resolvedImageBase64, {
    mimeType: resolvedMimeType,
    hintText: hasText ? String(input.text).trim() : void 0
  }) : await session.extractFromText(turnText);
  const nextUtterances = hasText ? [...record.rawUtterances || [], String(input.text).trim()].slice(-20) : record.rawUtterances || [];
  const deterministic = runDeterministicOfflineDerivationsOnCore(
    { ...record, rawUtterances: nextUtterances },
    core,
    session,
    hasText ? String(input.text).trim() : void 0
  );
  const saved = snapshotRecordFromRuntime(record, core, session, {
    rawUtterances: nextUtterances
  });
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
  const plan = deterministic.applied.length > 0 || deterministic.proposed.length > 0 ? session.getFillPlan() : turn.plan;
  const readiness = deterministic.applied.length > 0 || deterministic.proposed.length > 0 ? session.inspectReadiness() : turn.readiness;
  const handoffRecommended = readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.invalidFields.length === 0 && readiness.manualOnlyPending.length > 0;
  return {
    status: turn.status,
    sessionId: record.sessionId,
    sessionStatus: saved.status,
    revision: saved.revision,
    route: hasDirectPatch ? "agent-patch" : turn.route,
    applied: [...turn.applied, ...deterministic.applied],
    pendingConfirm: session.getPendingProposals(),
    mentions: turn.mentions,
    rejected: turn.rejected,
    deterministicDerived: deterministic.applied,
    readiness,
    plan,
    cognitive: buildCognitiveBridgeMeta(saved, core, session),
    activeContextSlice: session.getActiveSlice(),
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    handoffRecommended,
    metadata: turn.metadata
  };
}
async function intakeConfirm(input) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir);
  if (record.status === "finalized") {
    throw Object.assign(new Error("\u8BE5 Intake \u4F1A\u8BDD\u5DF2\u5B8C\u6210\u6700\u7EC8\u63D0\u4EA4\u3002"), { code: "INVALID_STATE" });
  }
  const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
  let nextDictBundle = record.dictionaryBundle;
  let resolvedDictionaries = [];
  if (input.dictionaryBundle) {
    nextDictBundle = input.dictionaryBundle;
    resolvedDictionaries = session.loadDictionaries(input.dictionaryBundle);
  }
  if (input.chooseCandidate) {
    const chosen = session.chooseDictionaryCandidate(
      input.chooseCandidate.key,
      input.chooseCandidate.candidateId,
      input.chooseCandidate.token
    );
    resolvedDictionaries.push(chosen);
  }
  if (Array.isArray(input.rejectKeys) && input.rejectKeys.length > 0) {
    session.rejectPending(input.rejectKeys);
  }
  const confirmed = input.confirmKeys === void 0 || input.confirmKeys.length > 0 ? session.confirmPending(input.confirmKeys) : [];
  const deterministic = runDeterministicOfflineDerivationsOnCore(record, core, session);
  const saved = snapshotRecordFromRuntime(record, core, session, { dictionaryBundle: nextDictBundle });
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
  const plan = session.getFillPlan();
  const readiness = session.inspectReadiness();
  const handoffRecommended = readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.invalidFields.length === 0 && readiness.manualOnlyPending.length > 0;
  return {
    status: "confirmed",
    sessionId: record.sessionId,
    sessionStatus: saved.status,
    revision: saved.revision,
    confirmed: [...confirmed, ...deterministic.applied],
    resolvedDictionaries,
    pendingConfirm: session.getPendingProposals(),
    readiness,
    plan,
    cognitive: buildCognitiveBridgeMeta(saved, core, session),
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    handoffRecommended
  };
}
async function intakeStatus(input) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir);
  const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
  const plan = session.getFillPlan();
  const readiness = session.inspectReadiness();
  const mask = input.maskPii !== false;
  const collectedSummary = plan.crystallizedFields.map((f) => ({
    key: f.key,
    label: f.label,
    value: mask && f.isPii ? f.maskedDisplayValue : f.displayValue,
    isPii: f.isPii
  }));
  return {
    status: record.status,
    sessionId: record.sessionId,
    schemaTitle: record.schema.title || "",
    revision: record.revision,
    collectedSummary,
    pendingConfirm: session.getPendingProposals(),
    dictionaries: session.dictionaries.allStates(),
    enrichmentLog: record.enrichmentLog || [],
    readiness,
    plan,
    cognitive: buildCognitiveBridgeMeta(record, core, session),
    activeContextSlice: buildActiveContextSlice(record.schema, session.core.fields, { locale: record.locale }),
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    finalSubmission: record.finalSubmission || null
  };
}
async function intakeEnrich(input) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir);
  if (record.status === "finalized") {
    throw Object.assign(new Error("\u8BE5 Intake \u4F1A\u8BDD\u5DF2\u5B8C\u6210\u6700\u7EC8\u63D0\u4EA4\uFF0C\u4E0D\u53EF\u7EE7\u7EED\u8865\u5168\u3002"), { code: "INVALID_STATE" });
  }
  const hasPatch = Boolean(input.patch && typeof input.patch === "object" && Object.keys(input.patch).length > 0);
  if (!hasPatch && !input.autoLookup) {
    throw Object.assign(new Error("\u8BF7\u63D0\u4F9B patch\uFF08\u5BBF\u4E3B\u5916\u90E8\u68C0\u7D22\u7ED3\u679C\uFF09\u6216\u5C06 autoLookup \u8BBE\u4E3A true\u3002"), {
      code: "INVALID_ARGUMENT"
    });
  }
  const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
  const itemsByKey = new Map(collectSchemaItems(record.schema).map((i) => [i.key, i]));
  const applied = [];
  const proposed = [];
  const rejected = [];
  const nextLog = [...record.enrichmentLog || []];
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const candidates = [];
  if (hasPatch && input.patch) {
    const src = String(input.sourceSummary || "\u5916\u90E8\u68C0\u7D22 MCP").trim();
    const why = String(input.reason || `\u7531\u300C${src}\u300D\u8865\u5168\u5EFA\u8BAE\uFF0C\u8BF7\u786E\u8BA4`).trim();
    for (const [key, value] of Object.entries(input.patch)) {
      candidates.push({ key, value, sourceSummary: src, reason: why });
    }
  }
  if (input.autoLookup) {
    const providers = [createDeterministicDerivationProvider(), createLocalEntityEnrichmentProvider()];
    if (input.allowExternalLookup) {
      providers.push(
        createExternalEnrichmentProvider({
          lookup: createConfiguredEnrichmentLookup({ allowPublicLookup: true }),
          timeoutMs: 3e3
        })
      );
    }
    const ctx = buildDerivationContextForIntake(record, core, session);
    for (const provider of providers) {
      try {
        const res = await Promise.resolve(provider.derive(ctx));
        for (const p of res || []) {
          if (candidates.some((c) => c.key === p.key)) continue;
          candidates.push({
            key: p.key,
            value: p.value,
            sourceSummary: p.sourceSummary || provider.id,
            reason: p.reason,
            forceConfirmImmediately: p.tier === "VERIFIED_FACT"
          });
        }
      } catch {
      }
    }
  }
  for (const cand of candidates) {
    const item = itemsByKey.get(cand.key);
    if (!item) {
      rejected.push({ key: cand.key, value: cand.value, code: "UNKNOWN_FIELD", message: `\u5B57\u6BB5\u300C${cand.key}\u300D\u4E0D\u5728\u5F53\u524D\u8868\u5355\u4E2D\u3002` });
      continue;
    }
    const policy = classifyFieldPolicy(item);
    if (policy === "forbidden") {
      rejected.push({
        key: cand.key,
        value: cand.value,
        code: "FORBIDDEN_FIELD",
        message: `\u300C${item.label || cand.key}\u300D\u5C5E\u4E8E\u672C\u4EBA\u4E3B\u6743\u7EA2\u7EBF\u5B57\u6BB5\uFF0C\u4E25\u7981\u5916\u90E8\u68C0\u7D22\u81EA\u52A8\u8865\u5168\u3002`
      });
      continue;
    }
    const field = core.fields[cand.key];
    if (!field || field.visible === false) {
      rejected.push({
        key: cand.key,
        value: cand.value,
        code: "FIELD_NOT_WRITABLE",
        message: `\u5B57\u6BB5\u300C${item.label || cand.key}\u300D\u5F53\u524D\u4E0D\u53EF\u89C1\u6216\u4E0D\u53EF\u5199\u3002`
      });
      continue;
    }
    const coerced = coerceValueForIntake(item, cand.value);
    if (!coerced.ok) {
      rejected.push({ key: cand.key, value: cand.value, code: coerced.code, message: coerced.message });
      continue;
    }
    const shouldApplyNow = Boolean(
      (input.confirmImmediately || cand.forceConfirmImmediately) && policy === "extractable" && classifyFieldRisk(item) !== "CRITICAL"
    );
    const prevVal = field.value;
    const displayValue = formatDisplayForIntake(item, coerced.value, record.locale);
    if (shouldApplyNow) {
      try {
        core.setControlData(cand.key, coerced.value);
        session.touchedKeys.add(cand.key);
        session.pendingMap.delete(cand.key);
        applied.push({
          key: cand.key,
          label: item.label || cand.key,
          value: coerced.value,
          displayValue,
          previousValue: isEmptyFieldValue(prevVal) ? null : prevVal
        });
        nextLog.push({
          key: cand.key,
          value: coerced.value,
          sourceSummary: cand.sourceSummary,
          reason: cand.reason,
          confirmed: true,
          appliedAt: now
        });
      } catch (err) {
        rejected.push({
          key: cand.key,
          value: coerced.value,
          code: "VALIDATION_FAILED",
          message: err?.message || `\u5B57\u6BB5\u300C${item.label || cand.key}\u300D\u5199\u5165\u6821\u9A8C\u5931\u8D25\u3002`
        });
      }
    } else {
      const proposal = {
        key: cand.key,
        label: item.label || cand.key,
        value: coerced.value,
        displayValue,
        previousValue: isEmptyFieldValue(prevVal) ? null : prevVal,
        risk: classifyFieldRisk(item),
        reason: "EXTERNAL_ENRICHMENT",
        sourceSummary: cand.sourceSummary,
        explanation: cand.reason
      };
      session.pendingMap.set(cand.key, proposal);
      proposed.push(proposal);
      nextLog.push({
        key: cand.key,
        value: coerced.value,
        sourceSummary: cand.sourceSummary,
        reason: cand.reason,
        confirmed: false,
        appliedAt: now
      });
    }
  }
  session.revision += 1;
  const saved = snapshotRecordFromRuntime(record, core, session, {
    enrichmentLog: nextLog.slice(-100)
  });
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
  const plan = session.getFillPlan();
  const readiness = session.inspectReadiness();
  const handoffRecommended = readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.invalidFields.length === 0 && readiness.manualOnlyPending.length > 0;
  return {
    status: "enriched",
    sessionId: record.sessionId,
    sessionStatus: saved.status,
    revision: saved.revision,
    applied,
    proposed,
    pendingConfirm: session.getPendingProposals(),
    rejected,
    enrichmentLog: saved.enrichmentLog || [],
    readiness,
    plan,
    cognitive: buildCognitiveBridgeMeta(saved, core, session),
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    handoffRecommended
  };
}
async function intakeHandoff(input) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir);
  const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
  const itemsByKey = new Map(collectSchemaItems(record.schema).map((i) => [i.key, i]));
  const handoffs = [...record.handoffs || []];
  const buildScopedView = (grant2) => {
    const fields = [];
    for (const k of grant2.allowedKeys) {
      const item = itemsByKey.get(k);
      if (!item) continue;
      const cur = core.fields[k]?.value;
      fields.push({
        key: item.key,
        label: item.label || item.key,
        type: item.type,
        required: Boolean(item.required),
        placeholder: item.placeholder,
        options: extractStaticOptions(item) || null,
        props: item.props ? { ...item.props } : void 0,
        currentValue: isEmptyFieldValue(cur) ? void 0 : cur
      });
    }
    return {
      grant: grant2,
      formTitle: record.schema.title || "",
      fields
    };
  };
  if (input.action === "create") {
    if (record.status === "finalized") {
      throw Object.assign(new Error("\u8BE5 Intake \u4F1A\u8BDD\u5DF2\u5B8C\u6210\u6700\u7EC8\u63D0\u4EA4\uFF0C\u65E0\u6CD5\u7B7E\u53D1\u534F\u4F5C\u79FB\u4EA4\u3002"), { code: "INVALID_STATE" });
    }
    const requested = Array.isArray(input.allowedKeys) ? input.allowedKeys : [];
    const allowedKeys = [];
    const strippedForbiddenKeys = [];
    for (const rawKey of requested) {
      const k = String(rawKey || "").trim();
      if (!k || allowedKeys.includes(k)) continue;
      const item = itemsByKey.get(k);
      if (!item) continue;
      if (classifyFieldPolicy(item) === "forbidden") {
        strippedForbiddenKeys.push(k);
        continue;
      }
      allowedKeys.push(k);
    }
    if (allowedKeys.length === 0) {
      throw Object.assign(new Error("\u672A\u63D0\u4F9B\u53EF\u59D4\u6D3E\u7684\u975E\u4E3B\u6743\u5B57\u6BB5\uFF08\u534F\u8BAE\u4E0E\u7B7E\u540D\u7B49\u4E3B\u6743\u7EA2\u7EBF\u5B57\u6BB5\u4E0D\u53EF\u8F6C\u4EA4\uFF09\u3002"), {
        code: "INVALID_ARGUMENT"
      });
    }
    const nowMs = Date.now();
    const ttlMs = Math.max(5, Number(input.ttlMinutes || 1440)) * 60 * 1e3;
    const grant2 = {
      grantId: `hnd_${nowMs.toString(36)}_${crypto.randomBytes(3).toString("hex")}`,
      sessionId: record.sessionId,
      allowedKeys,
      assigneeHint: input.assigneeHint ? String(input.assigneeHint).trim() : void 0,
      note: input.note ? String(input.note).trim() : void 0,
      createdBy: "initiator",
      createdAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + ttlMs).toISOString(),
      status: "open"
    };
    handoffs.push(grant2);
    const saved = snapshotRecordFromRuntime(record, core, session, { handoffs });
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
    return {
      status: "created",
      sessionId: record.sessionId,
      grant: grant2,
      strippedForbiddenKeys,
      view: buildScopedView(grant2),
      cognitive: buildCognitiveBridgeMeta(saved, core, session)
    };
  }
  const grantId = String(input.grantId || "").trim();
  const idx = handoffs.findIndex((g) => g.grantId === grantId);
  if (idx === -1) {
    throw Object.assign(new Error(`\u672A\u627E\u5230\u534F\u4F5C\u6388\u6743\u7801\uFF1A${grantId}`), { code: "NOT_FOUND" });
  }
  const grant = handoffs[idx];
  if (input.action === "get") {
    return {
      status: "fetched",
      sessionId: record.sessionId,
      view: buildScopedView(grant)
    };
  }
  if (input.action === "revoke") {
    const revoked = { ...grant, status: "revoked" };
    handoffs[idx] = revoked;
    const saved = snapshotRecordFromRuntime(record, core, session, { handoffs });
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
    return {
      status: "revoked",
      sessionId: record.sessionId,
      grant: revoked,
      cognitive: buildCognitiveBridgeMeta(saved, core, session)
    };
  }
  if (input.action === "submit") {
    if (record.status === "finalized") {
      throw Object.assign(new Error("\u8BE5 Intake \u4F1A\u8BDD\u5DF2\u5B8C\u6210\u6700\u7EC8\u63D0\u4EA4\uFF0C\u4E0D\u53EF\u518D\u63A5\u6536\u534F\u4F5C\u8865\u586B\u3002"), { code: "INVALID_STATE" });
    }
    if (grant.status !== "open") {
      return {
        status: "rejected",
        ok: false,
        sessionId: record.sessionId,
        reason: grant.status === "completed" ? "\u8BE5\u534F\u4F5C\u94FE\u63A5\u5DF2\u5B8C\u6210\u8865\u586B\uFF0C\u4E0D\u53EF\u91CD\u590D\u63D0\u4EA4\u3002" : "\u8BE5\u534F\u4F5C\u94FE\u63A5\u5DF2\u88AB\u64A4\u9500\u3002",
        grant,
        appliedKeys: [],
        rejectedKeys: Object.keys(input.values || {})
      };
    }
    if (Date.parse(grant.expiresAt) < Date.now()) {
      return {
        status: "rejected",
        ok: false,
        sessionId: record.sessionId,
        reason: "\u8BE5\u534F\u4F5C\u94FE\u63A5\u5DF2\u8FC7\u671F\u3002",
        grant,
        appliedKeys: [],
        rejectedKeys: Object.keys(input.values || {})
      };
    }
    const allowedSet = new Set(grant.allowedKeys);
    const values = input.values && typeof input.values === "object" ? input.values : {};
    const appliedKeys = [];
    const rejectedKeys = [];
    const actor = String(input.actorLabel || grant.assigneeHint || "\u534F\u4F5C\u8005").trim();
    const validEntries = [];
    for (const [k, rawVal] of Object.entries(values)) {
      if (!allowedSet.has(k)) {
        rejectedKeys.push(k);
        continue;
      }
      const item = itemsByKey.get(k);
      if (!item || classifyFieldPolicy(item) === "forbidden") {
        rejectedKeys.push(k);
        continue;
      }
      const coerced = coerceValueForIntake(item, rawVal);
      if (!coerced.ok) {
        rejectedKeys.push(k);
        continue;
      }
      validEntries.push([k, coerced.value]);
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const [k, val] of validEntries) {
        if (appliedKeys.includes(k)) continue;
        const f = core.fields[k];
        if (f && (pass === 0 || f.visible !== false)) {
          try {
            core.setControlData(k, val);
            session.touchedKeys.add(k);
            session.pendingMap.delete(k);
            appliedKeys.push(k);
          } catch {
            if (pass === 1) rejectedKeys.push(k);
          }
        }
      }
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const completedGrant = {
      ...grant,
      status: "completed",
      completedBy: actor,
      completedAt: now,
      submittedKeys: appliedKeys
    };
    handoffs[idx] = completedGrant;
    session.revision += 1;
    const nextLog = [
      ...record.enrichmentLog || [],
      ...appliedKeys.map((k) => ({
        key: k,
        value: core.fields[k]?.value,
        sourceSummary: `\u534F\u4F5C\u8865\u586B\uFF08${actor}\uFF09`,
        reason: `\u7531\u53D7\u9650\u534F\u4F5C\u6388\u6743 ${grant.grantId} \u56DE\u6D41`,
        confirmed: true,
        appliedAt: now
      }))
    ].slice(-100);
    const saved = snapshotRecordFromRuntime(record, core, session, { handoffs, enrichmentLog: nextLog });
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
    const plan = session.getFillPlan();
    const readiness = session.inspectReadiness();
    const handoffRecommended = readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.invalidFields.length === 0 && readiness.manualOnlyPending.length > 0;
    return {
      status: "submitted",
      ok: true,
      sessionId: record.sessionId,
      sessionStatus: saved.status,
      revision: saved.revision,
      grant: completedGrant,
      appliedKeys,
      rejectedKeys,
      readiness,
      plan,
      cognitive: buildCognitiveBridgeMeta(saved, core, session),
      nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
      handoffRecommended
    };
  }
  throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684 handoff action\uFF1A${String(input.action)}`), {
    code: "INVALID_ARGUMENT"
  });
}
async function intakeFinalize(input) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir);
  const { core, session } = await hydrateRuntime(record, NOOP_ADAPTER);
  if (input.manualValues && typeof input.manualValues === "object") {
    for (const [k, v] of Object.entries(input.manualValues)) {
      if (core.fields[k]) {
        session.manualEdit(k, v);
      }
    }
  }
  const readiness = session.inspectReadiness();
  const coreOk = core.validateAll();
  if (!readiness.complete || !coreOk) {
    const savedPartial = snapshotRecordFromRuntime(record, core, session);
    writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), savedPartial);
    return {
      status: "blocked",
      sessionId: record.sessionId,
      sessionStatus: savedPartial.status,
      reason: readiness.nextPrompt,
      readiness,
      nextQuestionForUser: buildAgentQuestion(session.getFillPlan(), readiness, record.locale)
    };
  }
  const data = core.collectFormData({ skipVerify: true });
  const submissionId = `sub_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
  const finalSubmission = {
    submissionId,
    submittedAt: (/* @__PURE__ */ new Date()).toISOString(),
    storageKey: record.schema.storageKey || "",
    schemaVersion: record.schema.version || "1.0.0",
    data
  };
  const plan = session.getFillPlan();
  let persistedFinalSubmission = finalSubmission;
  let persistedValuesOverride;
  if (!input.persistRawSubmission) {
    const piiMasks = /* @__PURE__ */ new Map();
    for (const f of plan.crystallizedFields) {
      if (f.isPii && f.maskedDisplayValue) piiMasks.set(f.key, f.maskedDisplayValue);
    }
    const maskedData = { ...data };
    for (const [k, masked] of piiMasks.entries()) {
      if (k in maskedData) maskedData[k] = masked;
    }
    persistedFinalSubmission = { ...finalSubmission, data: maskedData };
    persistedValuesOverride = { ...record.values };
    for (const k of Object.keys(core.fields)) {
      const cur = core.fields[k]?.value;
      if (cur !== void 0 && cur !== "" && cur !== null) {
        persistedValuesOverride[k] = piiMasks.has(k) ? piiMasks.get(k) : cur;
      }
    }
  }
  const saved = snapshotRecordFromRuntime(record, core, session, {
    status: "finalized",
    finalSubmission: persistedFinalSubmission,
    rawUtterances: input.persistRawSubmission ? record.rawUtterances : []
  });
  if (persistedValuesOverride) {
    saved.values = persistedValuesOverride;
  }
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
  return {
    status: "finalized",
    sessionId: record.sessionId,
    sessionStatus: "finalized",
    submission: finalSubmission,
    readableSummary: plan.crystallizedFields.map((f) => ({
      key: f.key,
      label: f.label,
      displayValue: f.isPii ? f.maskedDisplayValue : f.displayValue
    }))
  };
}
function loadIntakeRecordRaw(sessionId, dataDir) {
  return loadPersistedRecord(sessionId, dataDir);
}
function saveIntakeRecordRaw(record, dataDir) {
  writeJsonAtomic(sessionFilePath(record.sessionId, dataDir), record);
}
export {
  BROWSER_VAULT_STORAGE_KEY,
  BUILT_IN_SKIN_PRESETS,
  CognitiveIntakeSession,
  DEFAULT_PRISM_BFF_ALLOWED_PATHS,
  DEFAULT_PRISM_BFF_MAX_BODY_BYTES,
  DEFAULT_PRISM_BFF_TIMEOUT_MS,
  DEMO_VAULT_SNAPSHOT,
  DictionaryMatcher,
  INTAKE_VIEWS,
  IntentFillSession,
  PrismGatewayError,
  SemanticProfileVault,
  applyThemeVarsToElement,
  buildActiveContextSlice,
  buildEnrichmentRequests,
  buildFillPlan,
  buildFocusDeckPlan,
  buildLandmarkAddressEnrichmentRequests,
  buildLivingProseDocument,
  buildSliceJsonSchema,
  buildWorkbenchStateFromSession,
  classifyFieldPolicy,
  classifyFieldRisk,
  classifyOrgTypeKeywords,
  clearBrowserVault,
  collectSchemaItems,
  compileCompactIntentPrompt,
  compileIntentPrompt,
  createAmapPoiLookup,
  createBrowserLocalVaultProvider,
  createConfiguredEnrichmentLookup,
  createDeterministicDerivationProvider,
  createEnrichmentProviderFromSpis,
  createExternalEnrichmentProvider,
  createFormCoreIntakeBridge,
  createHostProfileVaultProvider,
  createHttpCognitiveTransport,
  createHttpIntentAdapter,
  createIntakeController,
  createLocalCognitiveTransport,
  createLocalEntityEnrichmentProvider,
  createMemoryProfileStorage,
  createOllamaIntentAdapter,
  createOnDeviceBridgeAdapter,
  createOpenAICompatibleIntentAdapter,
  createPrismBffProxy,
  createPrismOcrProvider,
  createPrismSpeechProvider,
  createPublicEntityLookup,
  createSemanticCorrelationProvider,
  createSpeedFillController,
  createStdioMcpEntityLookup,
  ensureFormSchema,
  extractPrismHotwordsFromSchema,
  extractRuntimeOptions,
  extractSpokenAddressMention,
  extractStaticOptions,
  extractVerbatimWave0Facts,
  findNextUnfilledSlot,
  formatHumanSourceTag,
  fromJsonSchema,
  getViewMeta,
  inferSceneCategory,
  inferSemanticSlot,
  intakeConfirm,
  intakeEnrich,
  intakeFinalize,
  intakeHandoff,
  intakeStart,
  intakeStatus,
  intakeSubmitTurn,
  isDormitoryOrTenureOnlyAddress,
  isEmptyFieldValue,
  isGenericOrDescriptiveOrgName,
  isJsonSchema,
  loadIntakeRecordRaw,
  lookupChinaAdminDivision,
  lookupChinaBankByBin,
  maskSensitiveValue,
  matchVaultToState,
  normalizeBase64Image,
  normalizeChinaAddress,
  normalizeIntakeView,
  parseJsonFromModelText,
  parseSimpleNumber,
  parseUnifiedSocialCreditCode,
  registerDefaultFormCoreFactory,
  resolveFieldOptions,
  resolveIntakeTheme,
  resolveInteractionConfig,
  resolveProfileValueForItem,
  resolveSliceFieldOptions,
  resolveVaultSnapshot,
  sanitizeEntityForEnrichment,
  sanitizeRawExtraction,
  saveIntakeRecordRaw,
  saveStateToVaultProvider,
  stripHtmlFootnotes,
  tryFastPathExtract
};
