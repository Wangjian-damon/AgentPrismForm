var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui.ts
import { FormCore } from "@agentprismform/core";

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

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/fastPath.ts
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
  const esc2 = val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const enMatch = txt.match(
    new RegExp(
      `(${esc2}(?:,?\\s+(?:Inc\\.|LLC|L\\.L\\.C\\.|Ltd\\.|Limited|Corp\\.|Corporation|Co\\.?,?\\s*Ltd\\.?|GmbH|Pte\\.?\\s*Ltd\\.?|PLC)))`,
      "i"
    )
  );
  if (enMatch?.[1] && enMatch[1].trim().length > val.length) {
    return enMatch[1].trim();
  }
  const zhMatch = txt.match(
    new RegExp(`(${esc2}(?:\u6709\u9650\u8D23\u4EFB\u516C\u53F8|\u80A1\u4EFD\u6709\u9650\u516C\u53F8|\u6709\u9650\u516C\u53F8|\u96C6\u56E2\u80A1\u4EFD\u6709\u9650\u516C\u53F8|\u96C6\u56E2\u6709\u9650\u516C\u53F8))`)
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
    const esc2 = cleanLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`${esc2}\\s*[\uFF1A:]`, "i").test(txt)) return true;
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
  const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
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
          const em = raw.match(EMAIL_RE);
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
      const emailMatch = raw.match(EMAIL_RE);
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

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/transport.ts
function createHttpCognitiveTransport(options = {}) {
  const base = String(options.baseUrl || "").replace(/\/+$/, "");
  const doFetch = options.fetchImpl || ((...args) => fetch(...args));
  async function post(path, body) {
    const res = await doFetch(`${base}${path}`, {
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

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/styles.ts
var CIP_UI_STYLES = `
:root {
  --bg: #f7f6f2;
  --surface: #ffffff;
  --surface-soft: #faf9f6;
  --paper: #fcfaf4;
  --ink: #181613;
  --ink-2: #3f3b36;
  --muted: #78716c;
  --muted-2: #a8a29e;
  --line: #e6e1d6;
  --line-strong: #d4cdc0;
  --primary: #181613;
  --primary-ink: #faf6ee;
  --accent: #2347a6;
  --accent-soft: #f0f4ff;
  --green-bg: #eefaf4;
  --green-line: #b7e4cc;
  --green-border: #b7e4cc;
  --green-ink: #0d6e52;
  --indigo-bg: #f0f4ff;
  --indigo-line: #c4d3fb;
  --indigo-ink: #2347a6;
  --amber-bg: #fffbeb;
  --amber-line: #fcd34d;
  --amber-ink: #b45309;
  --red-ink: #dc2626;
  --seal: #b91c1c;
  --radius-lg: 18px;
  --radius-md: 12px;
  --radius-sm: 8px;
  --font-sans: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --font-serif: "Songti SC", "Noto Serif SC", "Source Han Serif SC", Georgia, serif;
  --card-pad: 18px;
  --field-gap: 15px;
  --input-h: 44px;
  --shadow-card: 0 1px 2px rgba(24,24,27,0.04), 0 8px 24px rgba(24,24,27,0.03);
}
.apf-cip-host, .apf-cip-host * { box-sizing: border-box; }
.apf-cip-host {
  min-height: 100vh; background: var(--bg); color: var(--ink);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}
.apf-cip-host button, .apf-cip-host input, .apf-cip-host textarea, .apf-cip-host select { font-family: inherit; }

/* Top Minimal Header */
.topbar {
  position: sticky; top: 0; z-index: 30;
  background: rgba(247, 246, 242, 0.88);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--line);
}
.topbar-inner {
  max-width: 780px; margin: 0 auto; padding: 12px 20px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
}
.brand { display: flex; align-items: center; gap: 10px; }
.brand-dot {
  width: 26px; height: 26px; border-radius: 8px; background: var(--ink); color: #fff;
  display: grid; place-items: center; font-size: 13px; font-weight: 700; letter-spacing: -0.03em;
}
.scene-select {
  -webkit-appearance: none; appearance: none; background: var(--surface); border: 1px solid var(--line-strong);
  border-radius: 10px; padding: 7px 30px 7px 12px; font-size: 13px; font-weight: 500; color: var(--ink);
  cursor: pointer; max-width: 340px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2371717a' stroke-width='2.2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 10px center;
}
.top-actions { display: flex; align-items: center; gap: 8px; }
.ghost-btn {
  border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink-2);
  border-radius: 999px; padding: 6px 14px; font-size: 12.5px; font-weight: 500; cursor: pointer;
  white-space: nowrap; flex-shrink: 0; transition: all 0.15s ease;
}
.ghost-btn:hover { border-color: var(--ink); color: var(--ink); }
.ghost-btn.subtle { border-color: transparent; background: transparent; color: var(--muted); }
.ghost-btn.subtle:hover { color: var(--ink); background: rgba(24,24,27,0.05); }

/* Main Container */
.stage { max-width: 780px; margin: 0 auto; padding: 28px 20px 104px; }
.card {
  background: var(--surface); border: 1px solid var(--line);
  border-radius: var(--radius-lg); box-shadow: var(--shadow-card);
}

/* Progress Bar */
.progress-header { margin-bottom: 18px; }
.progress-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 8px; flex-wrap: wrap; }
.page-title { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; margin: 0; }
.page-sub { font-size: 13.5px; color: var(--muted); margin: 6px 0 0; line-height: 1.55; }
.progress-meta { font-size: 13px; color: var(--ink-2); font-weight: 500; }
.progress-track { height: 5px; background: #e8e6df; border-radius: 999px; overflow: hidden; }
.progress-fill { height: 100%; background: var(--ink); border-radius: 999px; transition: width 0.35s ease; }

/* Mode 2: Evidence Canvas */
.hero-head { margin-bottom: 18px; }
.topic-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 12px; }
.topic-prefix { font-size: 12.5px; color: var(--muted); font-weight: 500; }
.topic-pill {
  font-size: 12px; color: var(--ink-2); background: var(--surface); border: 1px solid var(--line);
  padding: 4px 10px; border-radius: 999px;
}

.recall-banner {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  background: var(--green-bg); border: 1px solid var(--green-line); border-radius: var(--radius-md);
  padding: 12px 16px; margin-bottom: 16px; color: var(--green-ink); font-size: 13.5px;
}
.recall-btn {
  background: var(--green-ink); color: #fff; border: none; border-radius: 999px;
  padding: 7px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap;
}
.recall-btn:hover { opacity: 0.92; }

.drop-canvas {
  border: 1.5px dashed var(--line-strong); border-radius: var(--radius-lg);
  background: var(--surface); padding: 24px; transition: all 0.2s ease;
}
.drop-canvas.dragover { border-color: var(--indigo-ink); background: var(--indigo-bg); }
.drop-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
.drop-hint { font-size: 14px; font-weight: 600; color: var(--ink); }
.drop-sub { font-size: 12.5px; color: var(--muted); margin-top: 3px; }
.media-btns { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.media-btn {
  display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; flex-shrink: 0;
  background: var(--surface-soft); border: 1px solid var(--line-strong); color: var(--ink);
  border-radius: 999px; padding: 8px 14px; font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.15s ease;
}
.media-btn:hover { border-color: var(--ink); background: #fff; }
.media-btn.recording { background: #fef2f2; border-color: #ef4444; color: #b91c1c; animation: apfPulse 1.2s infinite; }
@keyframes apfPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.65; } }

.canvas-textarea {
  width: 100%; min-height: 108px; resize: vertical;
  border: 1px solid var(--line); border-radius: var(--radius-md);
  padding: 14px 16px; font-size: 14.5px; line-height: 1.65; color: var(--ink);
  background: var(--surface-soft); outline: none; transition: border-color 0.15s;
}
.canvas-textarea:focus { border-color: var(--ink); background: #fff; }
.canvas-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; flex-wrap: wrap; }
.shortcut-tip { font-size: 12px; color: var(--muted); }

.primary-btn {
  background: var(--ink); color: #fff; border: none; border-radius: 999px;
  padding: 10px 22px; font-size: 14px; font-weight: 600; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  white-space: nowrap; transition: opacity 0.15s;
}
.primary-btn:hover { opacity: 0.9; }
.primary-btn:disabled { opacity: 0.42; cursor: not-allowed; }
.primary-btn.full { width: 100%; padding: 13px 24px; border-radius: var(--radius-md); font-size: 15px; }

.sample-row { margin-top: 14px; display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-start; }
.sample-pill {
  background: transparent; border: 1px dashed var(--line-strong); color: var(--ink-2);
  border-radius: 999px; padding: 8px 14px; font-size: 12.5px; cursor: pointer; transition: all 0.15s;
}
.sample-pill:hover { border-color: var(--ink); color: var(--ink); background: var(--surface); }

/* Mode 3: Review & Exceptions */
.stack { display: flex; flex-direction: column; gap: 14px; }
.verified-bar { background: var(--green-bg); border: 1px solid var(--green-line); border-radius: var(--radius-md); overflow: hidden; }
.verified-bar-head {
  width: 100%; border: none; background: transparent; padding: 12px 16px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  cursor: pointer; text-align: left; color: var(--green-ink); font-size: 13.5px; font-weight: 600;
}
.verified-preview { font-weight: 400; color: #065f46; opacity: 0.85; font-size: 13px; margin-left: 6px; }
.verified-grid {
  border-top: 1px solid var(--green-line); background: #fff;
  padding: 12px 16px; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px;
}
.fact-chip {
  border: 1px solid #e6f4ea; background: #fbfefc; border-radius: 10px; padding: 8px 11px;
  display: flex; flex-direction: column; gap: 3px; cursor: pointer; transition: border-color 0.15s;
}
.fact-chip:hover { border-color: var(--green-ink); }
.fact-chip-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.fact-label { font-size: 11.5px; color: var(--muted); }
.source-tag { font-size: 10.5px; color: var(--green-ink); background: var(--green-bg); padding: 1px 6px; border-radius: 999px; white-space: nowrap; }
.fact-val { font-size: 13.5px; font-weight: 600; color: var(--ink); word-break: break-word; }
.fact-quote { font-size: 11px; color: #059669; opacity: 0.85; margin-top: 2px; line-height: 1.35; }

/* Conflict Card */
.conflict-card {
  background: var(--amber-bg); border: 1.5px solid var(--amber-line); border-radius: var(--radius-lg); padding: 16px 18px;
  animation: apfFadeSlide 0.22s ease;
}
.conflict-head { display: flex; align-items: center; gap: 8px; color: var(--amber-ink); font-weight: 700; font-size: 14px; margin-bottom: 10px; }
.conflict-item { background: #fff; border: 1px solid #fde68a; border-radius: var(--radius-md); padding: 12px 14px; margin-top: 8px; }
.conflict-reason { font-size: 13px; color: var(--ink-2); margin-bottom: 10px; }
.conflict-choices { display: flex; flex-wrap: wrap; gap: 8px; }
.choice-btn {
  flex: 1 1 200px; text-align: left; background: #fffdf5; border: 1.5px solid #f59e0b;
  border-radius: 10px; padding: 10px 14px; cursor: pointer; transition: all 0.15s;
}
.choice-btn:hover { background: #fef3c7; transform: translateY(-1px); }
.choice-val { font-size: 14px; font-weight: 700; color: var(--ink); }
.choice-src { font-size: 11.5px; color: var(--amber-ink); margin-top: 2px; }

/* Hypotheses Card */
.hypo-card { background: var(--indigo-bg); border: 1px solid var(--indigo-line); border-radius: var(--radius-lg); padding: 16px 18px; }
.hypo-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
.hypo-title { font-size: 14px; font-weight: 700; color: var(--indigo-ink); display: flex; align-items: center; gap: 6px; }
.hypo-sub { font-size: 12px; color: #6366f1; margin-top: 2px; }
.confirm-all-btn {
  background: var(--indigo-ink); color: #fff; border: none; border-radius: 999px;
  padding: 6px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer; white-space: nowrap;
}
.confirm-all-btn:hover { opacity: 0.92; }
.hypo-list { display: flex; flex-direction: column; gap: 6px; }
.hypo-row {
  background: #fff; border: 1px solid #e0e7ff; border-radius: 10px; padding: 10px 12px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  animation: apfFadeSlide 0.22s ease;
}
.hypo-main { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; flex: 1; min-width: 200px; }
.hypo-label { font-size: 12.5px; color: var(--muted); min-width: 84px; }
.hypo-val { font-size: 14px; font-weight: 700; color: var(--ink); }
.hypo-reason { font-size: 12px; color: #6366f1; }
.hypo-actions { display: flex; align-items: center; gap: 6px; }
.mini-btn {
  border: 1px solid var(--line-strong); background: #fff; color: var(--ink-2);
  border-radius: 7px; padding: 4px 9px; font-size: 12px; cursor: pointer;
}
.mini-btn:hover { border-color: var(--ink); color: var(--ink); }
.mini-btn.danger:hover { border-color: var(--red-ink); color: var(--red-ink); }

.shimmer-row {
  margin-top: 8px; padding: 9px 12px; border-radius: 10px; background: rgba(255,255,255,0.65);
  border: 1px dashed #a5b4fc; font-size: 12.5px; color: var(--indigo-ink); display: flex; align-items: center; gap: 8px;
}
.spinner {
  width: 13px; height: 13px; border: 2px solid #c7d2fe; border-top-color: var(--indigo-ink);
  border-radius: 50%; animation: apfSpin 0.7s linear infinite; flex-shrink: 0;
}
@keyframes apfSpin { to { transform: rotate(360deg); } }
@keyframes apfFadeSlide { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }

.weak-divider { border-top: 1px dashed #c7d2fe; margin-top: 12px; padding-top: 10px; }
.weak-label { font-size: 12px; color: var(--muted); margin-bottom: 7px; }
.weak-list { display: flex; flex-wrap: wrap; gap: 8px; }
.weak-pill {
  border: 1.5px dashed #cbd5e1; background: #f8fafc; color: var(--ink-2);
  border-radius: 999px; padding: 6px 13px; font-size: 12.5px; cursor: pointer; transition: all 0.15s;
}
.weak-pill:hover { border-color: var(--indigo-ink); color: var(--indigo-ink); background: #fff; }

/* Handoff Active Banner & Colleague Surface */
.handoff-banner {
  background: #f8fafc; border: 1px solid #cbd5e1; border-radius: var(--radius-md);
  padding: 12px 14px; display: flex; flex-direction: column; gap: 8px;
}
.handoff-banner.done { background: var(--green-bg); border-color: var(--green-line); color: var(--green-ink); }
.handoff-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 13px; font-weight: 600; }
.handoff-url {
  font-size: 12px; color: var(--ink-2); background: #fff; border: 1px solid var(--line);
  border-radius: 8px; padding: 6px 10px; word-break: break-all;
}
.handoff-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.privacy-shield {
  background: var(--green-bg); border: 1px solid var(--green-line); color: var(--green-ink);
  border-radius: var(--radius-md); padding: 10px 14px; font-size: 12.5px; line-height: 1.5; margin-bottom: 14px;
}

/* Remaining Exceptions */
.exception-card { padding: 18px 20px; }
.sec-head-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.section-title { font-size: 14.5px; font-weight: 700; color: var(--ink); margin: 0; }
.field-stack { display: flex; flex-direction: column; gap: 16px; }
.field-block { display: flex; flex-direction: column; gap: 7px; }
.field-label-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.field-label { font-size: 13.5px; font-weight: 600; color: var(--ink); }
.req-star { color: var(--red-ink); margin-left: 3px; }
.field-err { font-size: 12px; color: var(--red-ink); }
.text-input-row { display: flex; gap: 8px; align-items: center; }
.text-input {
  width: 100%; border: 1px solid var(--line-strong); border-radius: 10px;
  padding: 10px 13px; font-size: 14px; color: var(--ink); background: #fff; outline: none; transition: border-color 0.15s;
}
.text-input:focus { border-color: var(--ink); }
.text-input.error { border-color: var(--red-ink); }
.pill-group { display: flex; flex-wrap: wrap; gap: 8px; }
.opt-pill {
  border: 1px solid var(--line-strong); background: #fff; color: var(--ink-2);
  border-radius: 999px; padding: 8px 15px; font-size: 13.5px; font-weight: 500; cursor: pointer; transition: all 0.14s;
}
.opt-pill:hover { border-color: var(--ink); color: var(--ink); }
.opt-pill.active { background: var(--ink); border-color: var(--ink); color: #fff; }
.stepper { display: inline-flex; align-items: center; gap: 12px; border: 1px solid var(--line-strong); border-radius: 10px; padding: 4px 8px; width: fit-content; }
.step-btn { width: 30px; height: 30px; border: none; background: var(--surface-soft); border-radius: 8px; font-size: 16px; cursor: pointer; }
.step-val { min-width: 44px; text-align: center; font-weight: 600; font-size: 14px; }

/* Mode 4: Sovereign Signoff */
.dossier-card { overflow: hidden; }
.dossier-head { padding: 18px 22px 14px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.dossier-title { font-size: 16px; font-weight: 700; margin: 0; }
.dossier-grid { padding: 18px 22px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 22px; }
@media (max-width: 580px) { .dossier-grid { grid-template-columns: 1fr; } }
.dossier-cell { display: flex; flex-direction: column; gap: 3px; padding: 8px 10px; border-radius: 10px; border: 1px solid transparent; cursor: pointer; transition: all 0.15s; }
.dossier-cell:hover { background: var(--surface-soft); border-color: var(--line); }
.dossier-k { font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 6px; }
.dossier-v { font-size: 14.5px; font-weight: 600; color: var(--ink); word-break: break-word; }
.micro-src { font-size: 10.5px; color: var(--muted); background: #f1f0ec; padding: 1px 6px; border-radius: 999px; white-space: nowrap; }
.tear-line { border-top: 1.5px dashed var(--line-strong); margin: 0 18px; }
.sign-zone { padding: 18px 22px 22px; display: flex; flex-direction: column; gap: 16px; }
.agree-row {
  display: flex; align-items: flex-start; gap: 10px; cursor: pointer;
  padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface-soft);
  font-size: 13.5px; line-height: 1.5; color: var(--ink);
}
.agree-row input { width: 17px; height: 17px; margin-top: 2px; accent-color: var(--ink); flex-shrink: 0; }
.sig-box { border: 1px solid var(--line-strong); border-radius: 12px; background: #fff; overflow: hidden; }
.sig-head { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: var(--surface-soft); border-bottom: 1px solid var(--line); font-size: 12.5px; color: var(--muted); }
.sig-canvas { width: 100%; height: 138px; display: block; touch-action: none; cursor: crosshair; }

/* Mode 1: Micro Direct */
.accel-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md); padding: 10px 14px; margin-bottom: 14px; }
.accel-left { font-size: 13px; color: var(--muted); }
.accel-btns { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.group-card { padding: 18px 20px; margin-bottom: 14px; }
.group-title { font-size: 13px; font-weight: 700; color: var(--muted); letter-spacing: 0.02em; margin: 0 0 14px; }

/* Ambient Bottom Bar */
.ambient-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 25; background: rgba(247, 246, 242, 0.94); backdrop-filter: blur(12px); border-top: 1px solid var(--line); }
.ambient-inner { max-width: 780px; margin: 0 auto; padding: 10px 20px; display: flex; align-items: center; gap: 8px; }
.ambient-input { flex: 1; border: 1px solid var(--line-strong); background: #fff; border-radius: 999px; padding: 8px 14px; font-size: 13.5px; color: var(--ink); outline: none; }
.ambient-input:focus { border-color: var(--ink); }
.inline-edit-box { margin-top: 8px; padding: 10px; background: var(--surface-soft); border: 1px solid var(--line-strong); border-radius: 10px; width: 100%; }

/* Finalized Receipt */
.receipt-hero { text-align: center; padding: 28px 22px 20px; border-bottom: 1px solid var(--line); }
.receipt-check { width: 48px; height: 48px; border-radius: 50%; background: var(--green-bg); color: var(--green-ink); border: 1px solid var(--green-line); display: inline-grid; place-items: center; font-size: 22px; margin-bottom: 10px; }
.ledger-table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-top: 10px; }
.ledger-table th, .ledger-table td { text-align: left; padding: 7px 10px; border-bottom: 1px solid var(--line); }
.ledger-table th { color: var(--muted); font-weight: 600; }

.toast { position: fixed; top: 64px; left: 50%; transform: translateX(-50%); z-index: 80; background: #181613; color: #faf6ee; padding: 8px 16px; border-radius: 999px; font-size: 12.5px; font-weight: 500; box-shadow: 0 10px 28px rgba(0,0,0,0.22); display: none; max-width: min(340px, calc(100vw - 24px)); text-align: center; pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.toast.show { display: block; animation: apfFadeSlide 0.2s cubic-bezier(0.22, 1, 0.36, 1); }
.apf-cip-host.native-mobile .toast,
.apf-cip-host.mobile-preview .toast { top: 8px; bottom: auto; padding: 7px 14px; font-size: 12px; }
.apf-ico { display: inline-block; vertical-align: -0.15em; flex-shrink: 0; }
.busy-overlay { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: var(--indigo-ink); background: var(--indigo-bg); border: 1px solid var(--indigo-line); padding: 8px 14px; border-radius: 999px; margin-top: 10px; }
.hidden { display: none !important; }

/* Desktop Modal for Delegate Handoff */
.modal-mask {
  position: fixed; inset: 0; z-index: 70; background: rgba(24,24,27,0.42); backdrop-filter: blur(2px);
  display: flex; align-items: center; justify-content: center; padding: 18px;
}
.modal-box {
  width: 100%; max-width: 460px; background: #fff; border-radius: 20px; overflow: hidden;
  box-shadow: 0 24px 64px rgba(0,0,0,0.2); animation: apfFadeSlide 0.18s ease;
}

/* Desktop / Mobile Viewport Segmented Switch */
.view-seg { display: inline-flex; align-items: center; background: #eceae3; padding: 3px; border-radius: 999px; gap: 2px; flex-shrink: 0; }
.view-seg-btn { border: none; background: transparent; color: var(--muted); border-radius: 999px; padding: 5px 11px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; transition: all 0.15s; }
.view-seg-btn.active { background: var(--surface); color: var(--ink); box-shadow: 0 1px 3px rgba(0,0,0,0.08); }

/* Mobile Preview Shell & Native Mobile H5 */
.apf-cip-host.mobile-preview { background: #ebe9e2; height: 100vh; overflow: hidden; }
.apf-cip-host.native-mobile { background: var(--bg); height: 100dvh; overflow: hidden; }
.apf-cip-host.native-mobile .topbar { display: none; }
.apf-cip-host.mobile-preview .stage, .apf-cip-host.native-mobile .stage { max-width: none; padding: 0; margin: 0; }

.m-preview-wrap { display: flex; align-items: center; justify-content: center; height: calc(100vh - 59px); padding: 14px 16px; }
.apf-cip-host.native-mobile .m-preview-wrap { height: 100dvh; padding: 0; display: block; }
.m-phone-frame {
  width: 390px; height: min(812px, calc(100vh - 86px));
  background: var(--bg); border-radius: 40px; border: 7px solid #202024;
  box-shadow: 0 26px 68px rgba(24,24,27,0.18), 0 0 0 1px rgba(255,255,255,0.4) inset;
  position: relative; overflow: hidden; display: flex; flex-direction: column;
}
.apf-cip-host.native-mobile .m-phone-frame { width: 100vw; height: 100dvh; border-radius: 0; border: none; box-shadow: none; }

.m-status { height: 30px; padding: 0 22px; display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; font-weight: 700; color: var(--ink); background: var(--bg); flex-shrink: 0; user-select: none; }
.m-notch { width: 76px; height: 18px; background: #18181b; border-radius: 999px; }
.apf-cip-host.native-mobile .m-status { display: none; }

.m-nav { height: 48px; padding: 0 14px; display: flex; align-items: center; justify-content: space-between; gap: 8px; background: rgba(247,246,242,0.95); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line); flex-shrink: 0; }
.m-scene-btn { display: inline-flex; align-items: center; gap: 6px; border: none; background: transparent; color: var(--ink); font-size: 15px; font-weight: 700; padding: 6px 4px; cursor: pointer; min-width: 0; max-width: 250px; }
.m-scene-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.m-nav-link { border: 1px solid var(--line-strong); background: #fff; color: var(--ink-2); border-radius: 999px; padding: 5px 11px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; flex-shrink: 0; }

.m-scroll { flex: 1; overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; padding: 14px 14px 26px; display: flex; flex-direction: column; gap: 12px; }
.m-scroll > * { flex-shrink: 0; }
.m-h1 { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; margin: 0; color: var(--ink); }
.m-sub { font-size: 13px; color: var(--muted); margin: 4px 0 0; line-height: 1.5; }
.m-topic-scroll { display: flex; gap: 6px; overflow-x: auto; padding: 2px 0; scrollbar-width: none; -webkit-overflow-scrolling: touch; flex-shrink: 0; align-items: center; }
.m-topic-scroll::-webkit-scrollbar { display: none; }
.m-topic-chip { font-size: 12px; color: var(--ink-2); background: #fff; border: 1px solid var(--line); padding: 5px 10px; border-radius: 999px; white-space: nowrap; flex-shrink: 0; }

.m-camera-hero { width: 100%; border: 1.5px dashed var(--line-strong); border-radius: 18px; background: #fff; padding: 24px 18px; text-align: center; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.m-camera-icon { width: 52px; height: 52px; border-radius: 16px; background: var(--surface-soft); border: 1px solid var(--line); display: grid; place-items: center; font-size: 24px; }
.m-camera-title { font-size: 15.5px; font-weight: 700; color: var(--ink); }
.m-camera-sub { font-size: 12.5px; color: var(--muted); line-height: 1.45; }
.m-quick-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.m-quick-card { min-height: 46px; border: 1px solid var(--line-strong); background: #fff; color: var(--ink); border-radius: 12px; padding: 10px 12px; font-size: 13px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
.m-quick-card.dashed { border-style: dashed; background: transparent; color: var(--ink-2); }

.m-verified-pill { width: 100%; min-height: 44px; border: 1px solid var(--green-line); background: var(--green-bg); color: var(--green-ink); border-radius: 12px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; gap: 8px; cursor: pointer; text-align: left; font-size: 13px; font-weight: 600; }
.m-verified-trunc { font-weight: 400; opacity: 0.85; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; min-width: 0; font-size: 12.5px; }

.m-hypo-card { background: var(--indigo-bg); border: 1px solid var(--indigo-line); border-radius: 16px; padding: 14px; }
.m-hypo-row { background: #fff; border: 1px solid #e0e7ff; border-radius: 12px; padding: 11px 12px; display: flex; flex-direction: column; gap: 5px; animation: apfFadeSlide 0.22s ease; }
.m-hypo-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.m-hypo-kv { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex: 1; flex-wrap: wrap; }
.m-hypo-k { font-size: 12px; color: var(--muted); white-space: nowrap; }
.m-hypo-v { font-size: 14.5px; font-weight: 700; color: var(--ink); word-break: break-word; }
.m-hypo-reason { font-size: 12px; color: #6366f1; line-height: 1.4; }
.m-touch-mini { min-width: 34px; min-height: 32px; border: 1px solid var(--line-strong); background: #fff; color: var(--ink-2); border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; display: inline-grid; place-items: center; padding: 0 9px; flex-shrink: 0; }

.m-phone-frame .opt-pill { min-height: 44px; padding: 10px 15px; font-size: 14px; display: inline-flex; align-items: center; }
.m-phone-frame .text-input { min-height: 44px; font-size: 15px; padding: 10px 12px; }
.m-phone-frame .text-input-row .ghost-btn { min-height: 44px; padding: 0 16px; font-size: 13.5px; }
.m-phone-frame .weak-pill { min-height: 44px; padding: 10px 14px; font-size: 13px; text-align: left; }
.m-phone-frame .choice-btn { min-height: 54px; flex: 1 1 100%; }
.m-phone-frame .sig-canvas { height: 164px; }

.m-dossier-list { display: flex; flex-direction: column; }
.m-list-row { min-height: 48px; padding: 11px 16px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 12px; background: #fff; border-left: none; border-right: none; border-top: none; width: 100%; cursor: pointer; text-align: left; }
.m-list-row:last-child { border-bottom: none; }
.m-list-k { font-size: 13px; color: var(--muted); white-space: nowrap; flex-shrink: 0; }
.m-list-r { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; min-width: 0; flex: 1; text-align: right; }
.m-list-r-top { display: flex; align-items: center; gap: 6px; justify-content: flex-end; flex-wrap: wrap; }
.m-list-v { font-size: 14px; font-weight: 600; color: var(--ink); word-break: break-word; }

.m-dock { flex-shrink: 0; background: rgba(255,255,255,0.96); backdrop-filter: blur(14px); border-top: 1px solid var(--line); padding: 10px 14px calc(12px + env(safe-area-inset-bottom)); display: flex; align-items: center; gap: 8px; }
.m-fab { width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--line-strong); background: var(--surface-soft); color: var(--ink); font-size: 17px; cursor: pointer; display: grid; place-items: center; flex-shrink: 0; }
.m-fab.recording { background: #fef2f2; border-color: #ef4444; color: #b91c1c; animation: apfPulse 1.2s infinite; }
.m-hold-voice { flex: 1; height: 46px; border-radius: 999px; border: none; background: var(--ink); color: #fff; font-size: 15px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; user-select: none; -webkit-user-select: none; }
.m-hold-voice.recording { background: #dc2626; animation: apfPulse 1.2s infinite; }
.m-dock-cta { flex: 1; min-height: 46px; border-radius: 999px; border: none; background: var(--ink); color: #fff; font-size: 14.5px; font-weight: 600; cursor: pointer; padding: 0 16px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; white-space: nowrap; }
.m-dock-cta.muted { background: #eceae3; color: var(--muted); cursor: default; }
.m-dock-cta.amber { background: #fef3c7; color: var(--amber-ink); border: 1px solid #fcd34d; cursor: default; }

.m-sheet-layer { position: absolute; inset: 0; z-index: 50; display: flex; flex-direction: column; justify-content: flex-end; background: rgba(24,24,27,0.38); backdrop-filter: blur(2px); }
.m-sheet { background: #fff; border-radius: 22px 22px 0 0; max-height: 78%; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 -10px 36px rgba(0,0,0,0.18); padding-bottom: env(safe-area-inset-bottom); }
.m-sheet-handle { width: 38px; height: 4px; background: #d4d1c7; border-radius: 999px; margin: 10px auto 4px; flex-shrink: 0; }
.m-sheet-head { padding: 8px 18px 12px; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-shrink: 0; }
.m-sheet-title { font-size: 15.5px; font-weight: 700; color: var(--ink); margin: 0; }
.m-sheet-body { padding: 14px 18px 20px; overflow-y: auto; -webkit-overflow-scrolling: touch; display: flex; flex-direction: column; gap: 12px; }
.m-sheet-body > * { flex-shrink: 0; }
.m-scene-opt { width: 100%; min-height: 50px; border: 1px solid var(--line); border-radius: 12px; background: #fff; padding: 11px 14px; text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.m-scene-opt.active { border-color: var(--ink); background: var(--surface-soft); }
.m-scene-opt-title { font-size: 13.5px; font-weight: 600; color: var(--ink); }
.m-scene-opt-badge { font-size: 11.5px; color: var(--muted); margin-top: 2px; }

.m-voice-hud { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -50%); z-index: 60; width: 276px; max-width: calc(100% - 36px); padding: 18px 16px; border-radius: 20px; text-align: center; background: rgba(24,24,27,0.92); color: #fff; backdrop-filter: blur(14px); box-shadow: 0 20px 48px rgba(0,0,0,0.32); pointer-events: none; }
.m-voice-hud.cancel { background: rgba(185,28,28,0.94); }
.m-voice-hud-top { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 10px; font-size: 12px; color: rgba(255,255,255,0.78); font-variant-numeric: tabular-nums; }
.m-voice-hud-live { margin-top: 10px; padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,0.09); font-size: 13px; line-height: 1.5; color: #fff; text-align: left; max-height: 76px; overflow: hidden; word-break: break-word; }
.m-voice-hud-live.empty { color: rgba(255,255,255,0.58); text-align: center; font-size: 12px; }
.m-eq { display: flex; align-items: center; justify-content: center; gap: 4px; height: 28px; margin-bottom: 8px; }
.m-eq i { width: 3.5px; height: 6px; border-radius: 999px; background: linear-gradient(180deg, #93c5fd 0%, #ffffff 100%); transition: height 70ms linear; }
.m-voice-hud-title { font-size: 14px; font-weight: 700; }
.m-voice-hud-sub { font-size: 11.5px; opacity: 0.78; margin-top: 5px; }

/* Antigravity-style Live Streaming Voice Capsule (Desktop & Inline) */
.voice-capsule { margin-top: 12px; border-radius: 16px; background: #18181b; color: #fafafa; padding: 14px 16px; box-shadow: 0 16px 40px rgba(24,24,27,0.22); border: 1px solid rgba(255,255,255,0.1); display: flex; flex-direction: column; gap: 10px; }
.voice-capsule-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.voice-capsule-left { display: flex; align-items: center; gap: 10px; }
.live-dot { width: 9px; height: 9px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 0 0 rgba(239,68,68,0.65); animation: apfLiveDot 1.3s ease-out infinite; flex-shrink: 0; }
@keyframes apfLiveDot { 0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.65); } 70% { box-shadow: 0 0 0 9px rgba(239,68,68,0); } 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); } }
.live-clock { font-size: 12.5px; font-weight: 600; color: rgba(255,255,255,0.85); font-variant-numeric: tabular-nums; letter-spacing: 0.02em; }
.live-wave { display: inline-flex; align-items: center; gap: 3px; height: 22px; padding: 0 4px; }
.live-wave i { width: 3px; height: 5px; border-radius: 999px; background: linear-gradient(180deg, #818cf8 0%, #e0e7ff 100%); transition: height 65ms linear; display: block; }
.live-status-tag { font-size: 11.5px; color: rgba(255,255,255,0.62); }
.live-status-tag.warn { color: #fcd34d; }
.voice-capsule-actions { display: flex; align-items: center; gap: 8px; }
.voice-cap-cancel { border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.85); border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 500; cursor: pointer; }
.voice-cap-cancel:hover { background: rgba(255,255,255,0.14); }
.voice-cap-done { border: none; background: #fff; color: #18181b; border-radius: 999px; padding: 6px 14px; font-size: 12.5px; font-weight: 700; cursor: pointer; }
.voice-cap-done:hover { background: #f4f4f5; }
.live-transcript { min-height: 26px; padding: 9px 12px; border-radius: 10px; background: rgba(255,255,255,0.07); font-size: 14px; line-height: 1.55; color: #fff; word-break: break-word; }
.live-transcript.placeholder { color: rgba(255,255,255,0.48); font-size: 13px; }
.live-caret { display: inline-block; width: 2px; height: 14px; background: #818cf8; vertical-align: -2px; margin-left: 3px; animation: apfBlink 0.9s steps(2, start) infinite; }
@keyframes apfBlink { to { opacity: 0; } }

/* Live 3-Stage Processing Strip & Speed Receipt Pill */
.pipeline-strip { margin-top: 12px; padding: 12px 14px; border-radius: 14px; background: #fff; border: 1px solid var(--line-strong); box-shadow: 0 6px 20px rgba(24,24,27,0.05); display: flex; flex-direction: column; gap: 8px; }
.pipeline-steps { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pipe-step { display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); background: var(--surface-soft); font-variant-numeric: tabular-nums; }
.pipe-step.active { border-color: #c7d2fe; background: var(--accent-soft); color: var(--accent); font-weight: 600; }
.pipe-step.done { border-color: var(--green-border); background: var(--green-bg); color: var(--green-ink); font-weight: 600; }
.pipe-arrow { color: var(--muted-2); font-size: 11px; }
.pipe-quote { font-size: 12.5px; color: var(--ink-2); background: var(--surface-soft); border-radius: 8px; padding: 7px 10px; line-height: 1.5; border-left: 3px solid var(--accent); }
.timing-receipt { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; background: var(--surface-soft); border: 1px solid var(--line); font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; flex-shrink: 0; }
.timing-receipt strong { color: var(--ink-2); font-weight: 600; }

.m-evidence-strip { display: flex; flex-wrap: wrap; gap: 6px; }
.m-evidence-chip { font-size: 11.5px; color: var(--ink-2); background: var(--surface-soft); border: 1px solid var(--line); border-radius: 999px; padding: 4px 10px; }

/* ==================== vNext: Warm Editorial Living Dossier + Contextual Focus Stage ==================== */
.apf-cip-host.vnext-mode {
  background:
    radial-gradient(960px 440px at 14% -4%, rgba(196, 178, 146, 0.16), transparent 62%),
    radial-gradient(720px 380px at 88% 8%, rgba(35, 71, 166, 0.045), transparent 60%),
    #f5f2eb;
}
.apf-cip-host.vnext-mode .topbar {
  background: rgba(245, 242, 235, 0.86);
  border-bottom: 1px solid #e4dfd3;
}
.apf-cip-host.vnext-mode .topbar-inner { max-width: 1140px; padding: 11px 24px; }
.apf-cip-host.vnext-mode .stage { max-width: 1140px; padding: 24px 24px 64px; }
.apf-cip-host.vnext-mode.mobile-preview .topbar-inner { max-width: 1020px; }
.apf-cip-host.vnext-mode.native-mobile .topbar-inner { max-width: 780px; }
.apf-cip-host.vnext-mode.mobile-preview .stage,
.apf-cip-host.vnext-mode.native-mobile .stage { max-width: none; padding: 0; margin: 0; }

.vn-shell {
  display: grid;
  grid-template-columns: minmax(0, 1.32fr) 392px;
  gap: 24px;
  align-items: start;
}
@media (max-width: 1020px) {
  .vn-shell { grid-template-columns: minmax(0, 1.2fr) 326px; gap: 16px; }
}
@media (max-width: 760px) {
  .vn-shell { grid-template-columns: 1fr; }
  .vn-dossier { position: static !important; }
}

.vn-left { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

/* Editorial Welcome / Focus Card */
.vn-card {
  background: #fffdf9;
  border: 1px solid #e4dfd3;
  border-radius: 20px;
  box-shadow: 0 1px 2px rgba(28,25,23,0.03), 0 16px 40px -16px rgba(28,25,23,0.09);
  padding: 24px 26px;
}
@keyframes apfVnLift {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

.vn-kicker {
  display: inline-flex; align-items: center; gap: 7px;
  font-size: 11.5px; font-weight: 600; letter-spacing: 0.04em; color: #78716c;
  margin-bottom: 10px;
}
.vn-kicker-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--green-ink); }
.vn-hero-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 27px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.28;
  color: #1c1917; margin: 0 0 8px;
}
.vn-hero-sub { font-size: 14px; line-height: 1.65; color: #57534e; margin: 0 0 18px; }

/* Chapter Stepper Rail */
.vn-chapter-rail {
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
}
.vn-chap-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 12px; border-radius: 999px;
  border: 1px solid #e4dfd3; background: rgba(255,253,249,0.82);
  color: #57534e; font-size: 12.5px; font-weight: 500;
  cursor: pointer; transition: all 0.16s ease; white-space: nowrap;
}
.vn-chap-pill:hover { border-color: #a8a29e; color: #1c1917; background: #fffdf9; }
.vn-chap-pill.active {
  background: #1c1917; border-color: #1c1917; color: #faf8f4; font-weight: 600;
  box-shadow: 0 4px 12px rgba(28,25,23,0.14);
}
.vn-chap-pill.done {
  background: var(--green-bg); border-color: var(--green-line); color: var(--green-ink);
}
.vn-chap-badge {
  font-size: 11px; font-variant-numeric: tabular-nums;
  padding: 1px 6px; border-radius: 999px; background: rgba(28,25,23,0.07); color: inherit;
}
.vn-chap-pill.active .vn-chap-badge { background: rgba(255,255,255,0.18); color: #fff; }
.vn-chap-pill.done .vn-chap-badge { background: rgba(13,110,82,0.12); color: var(--green-ink); }

/* Contextual Advisor Echo */
.vn-echo {
  padding: 13px 16px; border-radius: 14px;
  background: #f8f5ee; border: 1px solid #eae4d7; border-left: 3px solid #1c1917;
  margin-bottom: 20px; display: flex; flex-direction: column; gap: 4px;
}
.vn-echo.cobalt { background: #f4f7ff; border-color: #dbe6fe; border-left-color: var(--indigo-ink); }
.vn-echo-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.vn-echo-head { font-size: 14px; font-weight: 700; color: #1c1917; }
.vn-echo-detail { font-size: 13px; color: #44403c; line-height: 1.55; }
.vn-echo-prompt { font-size: 13px; color: var(--indigo-ink); font-weight: 600; margin-top: 2px; line-height: 1.5; }

/* Inline Hypothesis Row inside Focus Card */
.vn-inline-hyp {
  padding: 14px 16px; border-radius: 14px;
  background: var(--indigo-bg); border: 1px solid var(--indigo-line);
  display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px;
}
.vn-inline-hyp-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.vn-inline-hyp-k { font-size: 12px; color: var(--indigo-ink); font-weight: 600; margin-bottom: 3px; }
.vn-inline-hyp-v { font-size: 16px; font-weight: 700; color: #1c1917; line-height: 1.35; }
.vn-inline-hyp-r { font-size: 12.5px; color: #435585; line-height: 1.45; margin-top: 3px; }
.vn-inline-hyp-btns { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.vn-confirm-btn {
  border: none; background: var(--indigo-ink); color: #fff;
  border-radius: 999px; padding: 7px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer;
  transition: opacity 0.15s;
}
.vn-confirm-btn:hover { opacity: 0.9; }

.vn-focus-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin-bottom: 16px;
}
.vn-focus-title { font-size: 16px; font-weight: 700; color: #1c1917; margin: 0; }
.vn-focus-foot {
  margin-top: 20px; padding-top: 14px; border-top: 1px solid #ede9df;
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
}

/* Unified Ambient Command Composer */
.vn-composer {
  background: #fffdf9;
  border: 1.5px solid #dfd9cb;
  border-radius: 18px;
  padding: 12px 14px;
  box-shadow: 0 6px 24px -10px rgba(28,25,23,0.09);
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
  display: flex; flex-direction: column; gap: 10px;
}
.vn-composer:focus-within {
  border-color: #1c1917;
  box-shadow: 0 10px 30px -12px rgba(28,25,23,0.15);
}
.vn-composer.dragover {
  border-color: var(--indigo-ink);
  background: var(--indigo-bg);
}
.vn-composer-input {
  width: 100%; border: none; background: transparent; resize: none; outline: none;
  font-size: 14.5px; line-height: 1.6; color: #1c1917; min-height: 54px; padding: 2px 4px;
}
.vn-composer-input.compact { min-height: 36px; }
.vn-composer-input::placeholder { color: #9a9387; }
.vn-composer-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
}
.vn-composer-tools { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.vn-tool-pill {
  display: inline-flex; align-items: center; gap: 5px;
  border: 1px solid #e4dfd3; background: #f8f6f0; color: #292524;
  border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 500;
  cursor: pointer; transition: all 0.15s ease; white-space: nowrap;
}
.vn-tool-pill:hover { border-color: #1c1917; background: #fff; }
.vn-tool-pill.recording { background: #fef2f2; border-color: #dc2626; color: #b91c1c; animation: apfPulse 1.2s infinite; }

.vn-starters { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.vn-starter-chip {
  border: 1px solid #e4dfd3; background: #f8f5ee; color: #44403c;
  border-radius: 12px; padding: 8px 12px; font-size: 12.5px; line-height: 1.4;
  cursor: pointer; text-align: left; transition: all 0.15s ease;
}
.vn-starter-chip:hover { border-color: #1c1917; background: #fffdf9; color: #1c1917; transform: translateY(-1px); }

/* Right Sticky Living Dossier (Apple Wallet / Archival Paper Aesthetic) */
.vn-dossier {
  position: sticky; top: 74px;
  background: #fffdf9;
  border: 1px solid #e2dccf;
  border-top: 3px solid #1c1917;
  border-radius: 18px;
  box-shadow: 0 2px 4px rgba(28,25,23,0.03), 0 18px 44px -18px rgba(28,25,23,0.11);
  overflow: hidden;
}
.vn-dossier.complete { border-top-color: var(--green-ink); }
.vn-dossier-head {
  padding: 16px 18px 14px;
  border-bottom: 1px solid #ede9df;
  background: linear-gradient(180deg, #faf7f0 0%, #fffdf9 100%);
}
.vn-dossier-title-row {
  display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
}
.vn-dossier-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 17px; font-weight: 700; color: #1c1917; margin: 0;
}
.vn-dossier-ratio {
  font-family: "SF Mono", ui-monospace, Menlo, monospace;
  font-size: 12px; font-weight: 600; color: var(--green-ink);
  background: var(--green-bg); border: 1px solid var(--green-line);
  padding: 2px 8px; border-radius: 999px; font-variant-numeric: tabular-nums;
}
.vn-dossier-meta {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-top: 10px; font-size: 11.5px; color: #78716c;
}
.vn-dossier-track { height: 4px; background: #ebe6da; border-radius: 999px; overflow: hidden; margin-top: 8px; }
.vn-dossier-fill { height: 100%; background: var(--green-ink); border-radius: 999px; transition: width 0.4s cubic-bezier(0.22, 1, 0.36, 1); }

.vn-dossier-hyp-banner {
  padding: 10px 16px; background: var(--indigo-bg); border-bottom: 1px solid var(--indigo-line);
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12px; color: var(--indigo-ink); font-weight: 600;
}
.vn-dossier-body { max-height: calc(100vh - 250px); overflow-y: auto; padding: 8px 0; }
.vn-d-sec { padding: 6px 18px 8px; }
.vn-d-sec + .vn-d-sec { border-top: 1px dashed #ece7dc; }
.vn-d-sec-head {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 11px; font-weight: 700; letter-spacing: 0.04em; color: #8a8378;
  margin-bottom: 4px; cursor: pointer;
}
.vn-d-sec-head:hover { color: #1c1917; }
.vn-row {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
  padding: 6px 8px; margin: 0 -8px; border-radius: 9px;
  cursor: pointer; transition: background 0.14s ease;
}
.vn-row:hover { background: #f6f3eb; }
.vn-row.active-focus { background: #f3efe4; }
.vn-row.hyp { background: rgba(240, 244, 255, 0.72); }
.vn-row.hyp:hover { background: #e8efff; }
.vn-row.conflict { background: #fffbeb; }
.vn-row.just-settled {
  position: relative; overflow: hidden;
  animation: apfSettleGlow 1.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.vn-row.just-settled::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(90deg, transparent 0%, rgba(13, 110, 82, 0.14) 50%, transparent 100%);
  transform: translateX(-100%);
  animation: apfInkSweep 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes apfSettleGlow {
  0% { background: rgba(209, 250, 229, 0.85); }
  100% { background: transparent; }
}
@keyframes apfInkSweep {
  0% { transform: translateX(-100%); opacity: 1; }
  100% { transform: translateX(100%); opacity: 0; }
}
.vn-row-k {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: 12.5px; color: #6b655c; white-space: nowrap; flex-shrink: 0; padding-top: 1px;
}
.vn-dot { width: 6px; height: 6px; border-radius: 50%; background: #d6d0c4; flex-shrink: 0; }
.vn-dot.verified { background: var(--green-ink); }
.vn-dot.hyp { background: var(--indigo-ink); }
.vn-dot.partial { background: #d97706; }
.vn-dot.conflict { background: #dc2626; }
.vn-row-v {
  text-align: right; min-width: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;
}
.vn-val-text { font-size: 13px; font-weight: 600; color: #1c1917; word-break: break-word; line-height: 1.38; }
.vn-val-empty { font-size: 12px; color: #b0a99d; font-weight: 400; }
.vn-val-partial { font-size: 12.5px; color: #9a6700; font-weight: 500; }
.vn-val-hyp { font-size: 13px; font-weight: 600; color: var(--indigo-ink); word-break: break-word; line-height: 1.38; }
.vn-row-meta { font-size: 10.5px; color: #8a8378; }
.vn-dossier-foot {
  padding: 10px 18px 12px; border-top: 1px solid #ede9df; background: #faf8f2;
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
}
.vn-ev-pills { display: flex; flex-wrap: wrap; gap: 5px; }
.vn-ev-pill {
  font-size: 11px; color: #57534e; background: #fffdf9; border: 1px solid #e4dfd3;
  border-radius: 999px; padding: 2px 8px;
}

/* Mobile vNext: Live Wallet Bar + Concierge Stream + 1-Thumb Inline Dock */
.apf-cip-host.vnext-mode .m-phone-frame,
.apf-cip-host.vnext-mode .m-status,
.apf-cip-host.vnext-mode .m-nav { background: #f5f2eb; }
.m-wallet-wrap { padding: 10px 14px 4px; background: #f5f2eb; flex-shrink: 0; }
.m-wallet-bar {
  width: 100%; border: 1px solid #e0dacd; border-top: 2.5px solid #1c1917; border-radius: 15px;
  background: linear-gradient(180deg, #fffdf9 0%, #faf7f0 100%);
  padding: 10px 13px 11px; text-align: left; cursor: pointer;
  box-shadow: 0 4px 16px -8px rgba(28,25,23,0.1);
  display: flex; flex-direction: column; gap: 8px; flex-shrink: 0;
  transition: border-color 0.16s ease;
}
.m-wallet-bar.complete { border-top-color: var(--green-ink); }
.m-wallet-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.m-wallet-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 14.5px; font-weight: 700; color: #1c1917;
}
.m-wallet-meta { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: #78716c; }
.m-wallet-segs { display: flex; gap: 4px; width: 100%; }
.m-wallet-seg {
  flex: 1; height: 4px; border-radius: 999px; background: #e6e0d3;
  transition: background 0.3s ease, transform 0.25s ease;
}
.m-wallet-seg.done { background: var(--green-ink); }
.m-wallet-seg.active { background: #1c1917; }
.m-wallet-seg.hyp { background: var(--indigo-ink); }

.m-stream { display: flex; flex-direction: column; gap: 11px; }
.m-bubble-ai {
  background: #fffdf9; border: 1px solid #e4dfd3; border-radius: 18px 18px 18px 6px;
  padding: 14px 15px; box-shadow: 0 4px 18px -10px rgba(28,25,23,0.08);
  display: flex; flex-direction: column; gap: 8px;
}
.m-bubble-ai-head {
  display: flex; align-items: center; gap: 7px;
  font-size: 12px; font-weight: 700; color: #57534e;
}
.m-bubble-ai-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 18px; font-weight: 700; color: #1c1917; line-height: 1.35; margin: 0;
}
.m-bubble-ai-text { font-size: 13.5px; line-height: 1.6; color: #44403c; margin: 0; }

.m-bubble-user-row { display: flex; justify-content: flex-end; }
.m-bubble-user {
  max-width: 86%; padding: 9px 13px; border-radius: 16px 16px 4px 16px;
  background: #1c1917; color: #faf8f4; font-size: 13.5px; line-height: 1.5;
  box-shadow: 0 4px 14px -6px rgba(28,25,23,0.28); word-break: break-word;
}

.m-settled-pill {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 12px; border-radius: 12px;
  background: var(--green-bg); border: 1px solid var(--green-line);
  font-size: 12px; color: var(--green-ink); cursor: pointer; text-align: left;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background 0.15s ease;
}
.m-settled-pill strong { font-weight: 700; white-space: nowrap; display: inline-flex; align-items: center; gap: 5px; }
.m-settled-val {
  flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  color: #166534; font-weight: 500;
}

.m-quick-chips { display: flex; flex-direction: column; gap: 7px; margin-top: 2px; }
.m-quick-chip {
  width: 100%; border: 1px solid #e4dfd3; background: #f8f5ee; color: #292524;
  border-radius: 13px; padding: 10px 13px; font-size: 13px; font-weight: 500; line-height: 1.4;
  text-align: left; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 8px;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.m-quick-chip:hover { border-color: #b8b0a2; background: #fffdf9; }

.m-focus-card {
  background: #fffdf9; border: 1px solid #e0dacd; border-radius: 18px;
  padding: 15px 14px 16px;
  box-shadow: 0 8px 26px -12px rgba(28,25,23,0.12);
  display: flex; flex-direction: column; gap: 12px;
}
.m-focus-card .pill-group {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px;
}
.m-focus-card .opt-pill {
  min-height: 44px; border-radius: 12px; justify-content: center; text-align: center;
  padding: 9px 10px; font-size: 13.5px; font-weight: 500;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.m-focus-card .text-input {
  min-height: 44px; border-radius: 12px; font-size: 15px;
}

.m-vn-chap-scroll { display: flex; gap: 6px; overflow-x: auto; padding: 2px 0; scrollbar-width: none; flex-shrink: 0; }
.m-vn-chap-scroll::-webkit-scrollbar { display: none; }

/* Mobile Inline Thumb Dock (Voice <-> Text 1-tap toggle, ZERO modal popup!) */
.m-dock-inline-input {
  flex: 1; min-width: 0; height: 44px; border-radius: 999px;
  border: 1.5px solid #d9d3c6; background: #fffdf9; color: #1c1917;
  padding: 0 14px; font-size: 14.5px; outline: none;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.m-dock-inline-input:focus { border-color: #1c1917; box-shadow: 0 0 0 3px rgba(28,25,23,0.06); }
.m-dock-send {
  width: 44px; height: 44px; border-radius: 50%; border: none; flex-shrink: 0;
  background: #1c1917; color: #fff; font-size: 16px; font-weight: 700; cursor: pointer;
  display: grid; place-items: center;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.15s ease;
}
.m-dock-send:disabled { opacity: 0.4; }
.m-vn-dossier-pill {
  width: 100%; border: 1px solid #dfd9cb; border-radius: 14px;
  background: #fffdf9; padding: 11px 14px;
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  cursor: pointer; text-align: left; box-shadow: 0 4px 16px -8px rgba(28,25,23,0.09);
}
.m-vn-pill-title { font-family: "Songti SC", "Noto Serif SC", Georgia, serif; font-size: 14px; font-weight: 700; color: #1c1917; }
.m-vn-pill-sub { font-size: 11.5px; color: #78716c; margin-top: 2px; }

/* ==================== Choreographed Spring Motion System (Diff-Gated \xB7 Zero Replay Flicker) ==================== */
/* Tactile Press Physics */
.m-wallet-bar:active,
.m-quick-chip:active,
.m-settled-pill:active,
.vn-chap-pill:active,
.opt-pill:active,
.vn-confirm-btn:active,
.m-fab:active,
.m-dock-send:active,
.m-dock-cta:active,
.vn-tool-pill:active,
.vn-starter-chip:active,
.primary-btn:active {
  transform: scale(0.968);
}
.m-hold-voice {
  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, box-shadow 0.2s ease;
}
.m-hold-voice:active { transform: scale(0.975); }
.m-hold-voice.recording {
  background: #dc2626;
  animation: apfVoiceSonar 1.4s cubic-bezier(0.22, 1, 0.36, 1) infinite;
}
@keyframes apfVoiceSonar {
  0% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.42); }
  70% { box-shadow: 0 0 0 11px rgba(220, 38, 38, 0); }
  100% { box-shadow: 0 0 0 0 rgba(220, 38, 38, 0); }
}

/* 1) Initial Welcome Stagger (fires ONLY on initial scene load) */
.anim-welcome-in {
  animation: apfWelcomeIn 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.anim-welcome-in .m-quick-chip {
  animation: apfWelcomeIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.anim-welcome-in .m-quick-chip:nth-child(1) { animation-delay: 55ms; }
.anim-welcome-in .m-quick-chip:nth-child(2) { animation-delay: 105ms; }
.anim-welcome-in .m-quick-chip:nth-child(3) { animation-delay: 155ms; }
@keyframes apfWelcomeIn {
  from { opacity: 0; transform: translateY(9px) scale(0.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* 2) Directional Chapter Glide (fires ONLY when active chapter changes) */
.anim-card-glide {
  animation: apfCardGlide 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
}
@keyframes apfCardGlide {
  from { opacity: 0; transform: translateX(16px) scale(0.986); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}

/* 3) New User Bubble Spring-In (fires ONLY on newly added utterance) */
.anim-bubble-in {
  transform-origin: right bottom;
  animation: apfBubbleIn 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfBubbleIn {
  from { opacity: 0; transform: translateY(8px) scale(0.92); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* 4) Newly Settled Emerald Pill + SVG Checkmark Stroke Draw */
.anim-settle-pop {
  animation: apfSettlePop 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfSettlePop {
  from { opacity: 0; transform: translateY(6px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
.apf-check-svg { width: 14px; height: 14px; flex-shrink: 0; }
.apf-check-svg path {
  fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round;
}
.anim-settle-pop .apf-check-svg path {
  stroke-dasharray: 24;
  stroke-dashoffset: 24;
  animation: apfCheckDraw 0.38s cubic-bezier(0.22, 1, 0.36, 1) 80ms forwards;
}
@keyframes apfCheckDraw {
  to { stroke-dashoffset: 0; }
}

/* 5) Newly Arrived Hypothesis Card + Subtle Cobalt Sheen */
.anim-hyp-reveal {
  position: relative; overflow: hidden;
  animation: apfHypReveal 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.anim-hyp-reveal::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(105deg, transparent 20%, rgba(35, 71, 166, 0.09) 50%, transparent 80%);
  transform: translateX(-100%);
  animation: apfInkSweep 0.78s cubic-bezier(0.22, 1, 0.36, 1) 60ms forwards;
}
@keyframes apfHypReveal {
  from { opacity: 0; transform: translateY(8px) scale(0.975); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* 6) Wallet Bar Ratio Bump & Segment Fill Sweep */
.anim-ratio-bump {
  animation: apfRatioBump 0.44s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes apfRatioBump {
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(13, 110, 82, 0.35); }
  40% { transform: scale(1.14); box-shadow: 0 0 0 6px rgba(13, 110, 82, 0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(13, 110, 82, 0); }
}
.m-wallet-seg.anim-seg-sweep {
  transform-origin: left center;
  animation: apfSegSweep 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes apfSegSweep {
  0% { transform: scaleX(0.25); opacity: 0.6; }
  100% { transform: scaleX(1); opacity: 1; }
}

/* 7) iOS Spring Bottom Sheet & Voice HUD Pop-In */
.m-sheet-layer.anim-sheet-open {
  animation: apfFadeIn 0.2s ease both;
}
.m-sheet-layer.anim-sheet-open .m-sheet {
  animation: apfSheetSpring 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes apfSheetSpring {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.m-voice-hud.anim-hud-in {
  animation: apfHudPop 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfHudPop {
  from { opacity: 0; transform: translate(-50%, -44%) scale(0.92); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}

/* 8) Voice <-> Inline Text Dock Morph */
.anim-dock-morph {
  animation: apfDockMorph 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
}
@keyframes apfDockMorph {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}

/* 9) Restrained Warm-Cobalt Liquid Sheen on Active Pipeline Strip */
.pipeline-strip {
  position: relative; overflow: hidden;
}
.pipeline-strip::before {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(100deg, transparent 25%, rgba(35, 71, 166, 0.055) 50%, transparent 75%);
  transform: translateX(-100%);
  animation: apfPipelineSheen 1.8s ease-in-out infinite;
}
@keyframes apfPipelineSheen {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}

@media (prefers-reduced-motion: reduce) {
  .apf-cip-host *, .apf-cip-host *::before, .apf-cip-host *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* ==================== Living Prose Stationery (\u8A00\u7B3A \xB7 \u81EA\u7136\u8BED\u8A00\u5B8C\u5F62\u624B\u8D26) ==================== */
.apf-cip-host.prose-mode {
  background:
    radial-gradient(880px 420px at 50% -8%, rgba(214, 198, 168, 0.22), transparent 65%),
    #f2eee5;
}
.apf-cip-host.prose-mode .topbar {
  background: rgba(242, 238, 229, 0.88);
  border-bottom: 1px solid #e3ddd0;
}
.apf-cip-host.prose-mode .topbar-inner { max-width: 1060px; padding: 11px 24px; }
.apf-cip-host.prose-mode .stage { max-width: 720px; padding: 24px 20px 210px; }
.apf-cip-host.prose-mode.mobile-preview .topbar-inner { max-width: 980px; }
.apf-cip-host.prose-mode.mobile-preview .stage,
.apf-cip-host.prose-mode.native-mobile .stage { max-width: none; padding: 0; margin: 0; }
.apf-cip-host.prose-mode .m-phone-frame,
.apf-cip-host.prose-mode .m-status,
.apf-cip-host.prose-mode .m-nav { background: #f8f5ee; }

/* Hairline Progress Filament */
.lp-filament-track {
  position: relative; width: 100%; height: 2.5px; background: rgba(28, 25, 23, 0.07);
  overflow: hidden; flex-shrink: 0;
}
.lp-filament-fill {
  height: 100%; background: var(--green-ink);
  transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

/* Desktop Floating Cotton Stationery Sheet */
.lp-stationery {
  position: relative;
  background: #fdfbf6;
  border: 1px solid #e5dfd2;
  border-radius: 24px;
  padding: 36px 42px 42px;
  box-shadow:
    0 1px 2px rgba(28, 25, 23, 0.04),
    0 24px 60px -24px rgba(28, 25, 23, 0.14);
  overflow: hidden;
}
.lp-stationery::before {
  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px;
  background: linear-gradient(90deg, #1c1917 0%, #44403c 60%, rgba(28,25,23,0.18) 100%);
}
.lp-stationery.complete::before {
  background: linear-gradient(90deg, var(--green-ink) 0%, #10b981 100%);
}

/* Mobile Full-Bleed Cotton Paper Page */
.lp-mobile-page {
  padding: 14px 20px 28px;
  display: flex; flex-direction: column; gap: 16px;
}

.lp-doc-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 10px;
  padding-bottom: 12px; border-bottom: 1px solid rgba(28, 25, 23, 0.08);
}
.lp-doc-kicker {
  font-size: 11px; font-weight: 600; letter-spacing: 0.06em; color: #8c8478;
  display: flex; align-items: center; gap: 6px; margin-bottom: 4px;
}
.lp-doc-title {
  font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
  font-size: 22px; font-weight: 700; letter-spacing: -0.015em; color: #181613; margin: 0; line-height: 1.25;
}
.lp-mobile-page .lp-doc-title { font-size: 20px; }
.lp-doc-sub {
  font-size: 12px; color: #857d71; margin: 4px 0 0; line-height: 1.45;
  font-variant-numeric: tabular-nums;
}
.lp-doc-tools {
  display: flex; align-items: center; gap: 6px; flex-shrink: 0;
}

/* The Living Prose Typography */
.lp-prose {
  display: flex; flex-direction: column; gap: 16px;
  font-family: "Songti SC", "Noto Serif SC", "STSong", "PingFang SC", Georgia, serif;
  font-size: 19.5px; line-height: 2.12; letter-spacing: 0.012em; color: #433e38;
}
.lp-mobile-page .lp-prose {
  font-size: 18px; line-height: 2.08; gap: 14px;
}
.lp-para { margin: 0; }
.lp-atom { white-space: nowrap; }
.lp-para-relay-btn {
  display: inline-flex; align-items: center; gap: 4px;
  margin-left: 6px; padding: 2px 9px; border-radius: 999px;
  border: 1px solid rgba(28, 25, 23, 0.13); background: rgba(255, 253, 249, 0.85);
  color: #6b6359; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
  font-size: 11.5px; font-weight: 500; line-height: 1.5; vertical-align: 0.08em;
  cursor: pointer; white-space: nowrap;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.16s ease, color 0.16s ease;
}
@media (hover: hover) {
  .lp-para-relay-btn:hover { border-color: #1c1917; color: #1c1917; background: #fff; }
}
.lp-para-relay-btn:active { transform: scale(0.95); }

/* Inline Living Capsules -> Dissolve into Ink! */
.lp-slot {
  display: inline;
  border: none; cursor: pointer; vertical-align: baseline;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
  transition:
    background-color 0.28s cubic-bezier(0.22, 1, 0.36, 1),
    color 0.24s ease,
    border-color 0.24s ease,
    box-shadow 0.24s ease,
    transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
.lp-slot:active { opacity: 0.78; }

.lp-slot.empty {
  font-size: 0.76em; font-weight: 500; color: var(--muted);
  background: var(--surface-soft);
  border-bottom: 1.5px dashed var(--line-strong);
  border-radius: 7px; padding: 2px 9px 3px; margin: 0 2px;
}
.lp-slot.empty:hover { background: var(--accent-soft); color: var(--ink); }
.lp-slot.empty.focused {
  color: #2347a6; background: rgba(35, 71, 166, 0.085);
  border-bottom: 1.5px solid #2347a6;
  box-shadow: 0 0 0 3px rgba(35, 71, 166, 0.08);
  animation: apfSlotBreathe 2.2s ease-in-out infinite;
}
@keyframes apfSlotBreathe {
  0%, 100% { box-shadow: 0 0 0 2px rgba(35, 71, 166, 0.08); }
  50% { box-shadow: 0 0 0 5px rgba(35, 71, 166, 0.13); }
}

.lp-slot.partial {
  font-size: 0.8em; font-weight: 600; color: #9a5b00;
  background: #fef5e2; border-bottom: 1.5px dashed #d99326;
  border-radius: 7px; padding: 2px 9px 3px; margin: 0 2px;
}
.lp-slot.hyp {
  font-size: 0.82em; font-weight: 600; color: #2347a6;
  background: #edf2ff; border-bottom: 1.5px solid #9db7f5;
  border-radius: 7px; padding: 2px 9px 3px; margin: 0 2px;
}
.lp-slot.hyp.anim-hyp-slot {
  animation: apfHypSlotGlow 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes apfHypSlotGlow {
  0% { background: #c7d9ff; box-shadow: 0 0 0 5px rgba(35, 71, 166, 0.18); }
  100% { background: #edf2ff; box-shadow: 0 0 0 0 rgba(35, 71, 166, 0); }
}

.lp-slot.conflict {
  font-size: 0.8em; font-weight: 700; color: #b45309;
  background: #fef3c7; border-bottom: 1.5px solid #f59e0b;
  border-radius: 7px; padding: 2px 9px 3px; margin: 0 2px;
}

/* Dissolved Verified State: Melts right into Printed Editorial Ink! */
.lp-slot.verified {
  font-family: var(--font-serif, "Songti SC", "Noto Serif SC", "STSong", "PingFang SC", Georgia, serif);
  font-size: 1em; font-weight: 700; color: var(--ink);
  background: transparent;
  border-bottom: 1px dotted var(--line-strong);
  border-radius: 3px; padding: 0 1px 1px; margin: 0 1px;
}
@media (hover: hover) {
  .lp-slot.verified:hover {
    background: var(--accent-soft);
    border-bottom-color: var(--ink);
  }
}
.lp-slot.verified.just-dissolved {
  animation: apfInkDissolve 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes apfInkDissolve {
  0% { background: var(--green-bg); color: var(--green-ink); border-bottom-color: var(--green-line); border-radius: 6px; }
  50% { background: var(--accent-soft); color: var(--ink); }
  100% { background: transparent; color: var(--ink); border-bottom-color: var(--line-strong); }
}

/* Starter Whisper Strip inside Letter (0-filled welcome) */
.lp-starter-strip {
  display: flex; flex-direction: column; gap: 7px;
  padding-top: 14px; border-top: 1px dashed rgba(28, 25, 23, 0.12);
}
.lp-starter-label {
  font-size: 11.5px; font-weight: 600; color: #8c8478; letter-spacing: 0.03em;
}
.lp-starter-pills { display: flex; flex-wrap: wrap; gap: 7px; }
.lp-starter-pill {
  border: 1px solid #e2dbcd; background: #fffdf9; color: #3a3530;
  border-radius: 999px; padding: 7px 12px; font-size: 12.5px; font-weight: 500;
  cursor: pointer; text-align: left;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.16s ease, background 0.16s ease;
}
.lp-starter-pill:hover { border-color: #1c1917; background: #fff; }
.lp-starter-pill:active { transform: scale(0.968); }

/* Floating Contextual Whisper Shelf (Anchored right above Thumb Dock) */
.lp-whisper-shelf {
  flex-shrink: 0;
  background: rgba(253, 251, 246, 0.94);
  backdrop-filter: blur(14px);
  border-top: 1px solid #e5dfd2;
  padding: 10px 14px 10px;
  display: flex; flex-direction: column; gap: 8px;
}
.lp-whisper-shelf.cobalt {
  background: rgba(242, 246, 255, 0.96);
  border-top-color: #c9d8fb;
}
.lp-whisper-shelf.amber {
  background: rgba(255, 251, 235, 0.96);
  border-top-color: #fcd34d;
}
.lp-whisper-shelf.anim-whisper-in {
  animation: apfWhisperUp 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfWhisperUp {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.lp-whisper-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12px; font-weight: 600; color: #57534e;
}
.lp-whisper-shelf.cobalt .lp-whisper-head { color: #2347a6; }
.lp-whisper-shelf.amber .lp-whisper-head { color: #b45309; }
.lp-whisper-val {
  font-size: 14.5px; font-weight: 700; color: #181613; line-height: 1.35;
}
.lp-whisper-pills {
  display: flex; gap: 7px; overflow-x: auto; padding-bottom: 1px; scrollbar-width: none;
}
.lp-whisper-pills::-webkit-scrollbar { display: none; }
.lp-quick-pill {
  flex-shrink: 0; min-height: 36px; padding: 6px 13px; border-radius: 999px;
  border: 1px solid #d9d2c4; background: #fffdf9; color: #1c1917;
  font-size: 13px; font-weight: 500; cursor: pointer;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.15s ease, background 0.15s ease;
}
.lp-quick-pill:hover { border-color: #1c1917; background: #fff; }
.lp-quick-pill:active { transform: scale(0.95); background: #1c1917; color: #fff; }

/* Single-Field Bottom Thumb Tray (Blur-Free Live Spotlight \xB7 Tap ANY capsule in the letter!) */
.lp-tray-layer {
  position: absolute; inset: 0; z-index: 52;
  display: flex; flex-direction: column; justify-content: flex-end;
  background: linear-gradient(to top, rgba(24, 22, 19, 0.22) 0%, rgba(24, 22, 19, 0.04) 48%, transparent 100%);
  transition: opacity 200ms cubic-bezier(0.22, 1, 0.36, 1);
}
.lp-tray-layer.fixed-desktop { position: fixed; align-items: center; }
.lp-tray {
  width: 100%; max-width: 560px;
  background: var(--paper); border-radius: 22px 22px 0 0;
  border-top: 1px solid var(--line);
  padding: 6px 18px calc(18px + env(safe-area-inset-bottom) + var(--vv-kb, 0px));
  box-shadow: 0 -14px 40px rgba(24, 22, 19, 0.16);
  display: flex; flex-direction: column; gap: 12px;
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
.lp-tray-layer.anim-sheet-open { animation: apfFadeIn 0.18s ease both; }
.lp-tray-layer.anim-sheet-open .lp-tray { animation: apfSheetSpring 0.3s cubic-bezier(0.22, 1, 0.36, 1) both; }
.lp-tray-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
}
.lp-tray-title { font-size: 15px; font-weight: 700; color: #181613; margin: 0; }
.lp-tray .pill-group { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.lp-tray .opt-pill { min-height: 44px; border-radius: 12px; justify-content: center; text-align: center; }
.lp-tray-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding-top: 4px;
}

/* Desktop Floating Bottom Bar for Living Prose */
.lp-desktop-dock {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 25;
  display: flex; flex-direction: column; align-items: center;
  padding: 0 20px 14px; pointer-events: none;
}
.lp-desktop-dock-inner {
  width: 100%; max-width: 680px; pointer-events: auto;
  border-radius: 20px; overflow: hidden;
  border: 1px solid #dfd8ca;
  background: rgba(253, 251, 246, 0.94);
  backdrop-filter: blur(16px);
  box-shadow: 0 12px 36px -12px rgba(28, 25, 23, 0.18);
}
.lp-desktop-input-row {
  display: flex; align-items: center; gap: 8px; padding: 10px 12px;
}

/* Inline Sign-Off Footer right inside the Stationery Letter */
.lp-signoff-section {
  margin-top: 22px; padding-top: 20px;
  border-top: 1px dashed rgba(28, 25, 23, 0.16);
  display: flex; flex-direction: column; gap: 12px;
}
.lp-seal-stamp {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 11px; border-radius: 999px;
  border: 1.5px solid var(--green-ink); color: var(--green-ink);
  font-size: 12px; font-weight: 700; letter-spacing: 0.04em;
  background: var(--green-bg);
}

/* ==================== Compact Bottom Scan Sheet (\u62CD\u56FE\u5373\u62BD \xB7 \u968F\u7528\u968F\u9000) ==================== */
.sn-viewfinder {
  position: relative; overflow: hidden;
  background: linear-gradient(165deg, #22201e 0%, #161514 100%);
  color: #f7f3eb; border-radius: 18px; padding: 16px;
  display: flex; flex-direction: column; gap: 12px;
}
.sn-viewfinder.dragover { box-shadow: 0 0 0 2.5px #34d399; }
.sn-frame-box {
  position: relative; border-radius: 14px; padding: 18px 14px; text-align: center;
  background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08);
  overflow: hidden; cursor: pointer;
  display: flex; flex-direction: column; align-items: center; gap: 7px;
}
.sn-corner {
  position: absolute; width: 14px; height: 14px; border-color: rgba(245, 239, 228, 0.65); border-style: solid;
}
.sn-corner.tl { top: 9px; left: 9px; border-width: 2px 0 0 2px; border-radius: 4px 0 0 0; }
.sn-corner.tr { top: 9px; right: 9px; border-width: 2px 2px 0 0; border-radius: 0 4px 0 0; }
.sn-corner.bl { bottom: 9px; left: 9px; border-width: 0 0 2px 2px; border-radius: 0 0 0 4px; }
.sn-corner.br { bottom: 9px; right: 9px; border-width: 0 2px 2px 0; border-radius: 0 0 4px 0; }

.sn-laser {
  position: absolute; left: 8px; right: 8px; height: 2px;
  background: linear-gradient(90deg, transparent 0%, #34d399 50%, transparent 100%);
  box-shadow: 0 0 16px 3px rgba(52, 211, 153, 0.55);
  animation: apfScanLaser 1.65s ease-in-out infinite;
}
@keyframes apfScanLaser {
  0%, 100% { top: 14%; opacity: 0.45; }
  50% { top: 84%; opacity: 1; }
}
.sn-doc-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.sn-doc-chip {
  font-size: 11px; color: rgba(247, 243, 235, 0.8);
  background: rgba(255, 255, 255, 0.09); border-radius: 999px; padding: 2px 9px;
}
.sn-shutter-row {
  display: flex; flex-direction: column; align-items: center; gap: 8px;
}
.sn-shutter-btn {
  display: inline-flex; align-items: center; gap: 8px; min-height: 44px;
  padding: 0 22px; border-radius: 999px; border: none;
  background: #f7f3eb; color: #161514; font-size: 14px; font-weight: 700; cursor: pointer;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
}
.sn-shutter-btn:active { transform: scale(0.96); }
.sn-filmstrip { display: flex; gap: 8px; overflow-x: auto; padding-top: 2px; scrollbar-width: none; }
.sn-thumb-chip {
  display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
  padding: 5px 10px; border-radius: 10px;
  background: rgba(52, 211, 153, 0.14); border: 1px solid rgba(52, 211, 153, 0.34);
  color: #d1fae5; font-size: 11.5px; font-weight: 600;
}
.sn-thumb-img { width: 28px; height: 20px; border-radius: 4px; object-fit: cover; border: 1px solid rgba(255,255,255,0.25); }
.sn-kv-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.sn-kv-cell {
  border: 1px solid #ebe6da; background: #faf8f2; border-radius: 12px; padding: 9px 11px;
  text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 2px; min-width: 0;
  transition: border-color 0.15s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
}

/* ==================== Embedded Chromeless Mode (chrome: 'embedded' \xB7 \u65E0\u58F3\u5D4C\u5165\u5BBF\u4E3B) ==================== */
.apf-cip-host.embedded-mode {
  background: transparent;
  min-height: 0;
  height: auto;
  overflow: visible;
  min-width: 0;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.apf-cip-host.embedded-mode .topbar { display: none; }
.apf-cip-host.embedded-mode .stage {
  max-width: 100%; padding: 0; margin: 0; min-width: 0;
  display: flex; flex-direction: column; flex: 1;
}
.apf-embedded-wrap {
  display: flex; flex-direction: column; gap: 12px; flex: 1;
  position: relative; width: 100%; max-width: 100%; min-width: 0;
}
.apf-embedded-wrap .m-vn-chap-scroll,
.apf-embedded-wrap .m-focus-card,
.apf-embedded-wrap .apf-classic-stack,
.apf-embedded-wrap .apf-classic-group,
.apf-embedded-wrap .vault-entry-card,
.apf-embedded-wrap .apf-emb-action-bar {
  max-width: 100%;
  min-width: 0;
}
.apf-emb-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 8px 12px; border-radius: 14px;
  background: #f8f5ee; border: 1px solid #e6e0d4;
}
.apf-emb-segs { display: flex; gap: 4px; flex: 1; min-width: 0; }
.apf-emb-tools {
  display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
  padding-top: 4px;
}
.apf-emb-action-bar {
  margin-top: auto;
  display: flex; align-items: center; gap: 8px;
  padding: 8px 10px; border-radius: 14px;
  background: #f8f5ee; border: 1px solid #e6e0d4;
}
.apf-emb-input {
  flex: 1; min-width: 0; height: 40px; border-radius: 999px;
  border: 1px solid #dfd8ca; background: #fff; padding: 0 14px;
  font-size: 14px; color: #181613; outline: none;
}
.apf-emb-input:focus { border-color: #181613; }

/* ==================== Continuous Auto-Advance & BBox Photo Cross-Check ==================== */
.tray-progress-tag {
  font-size: 11px; font-weight: 600; color: #0d6e52;
  background: #ecf7f2; border: 1px solid rgba(13, 110, 82, 0.22);
  padding: 2px 8px; border-radius: 999px; font-variant-numeric: tabular-nums;
}
.tray-photo-stage {
  position: relative; width: 104px; height: 62px; border-radius: 8px; overflow: hidden;
  border: 1px solid rgba(28, 25, 23, 0.16); flex-shrink: 0; background: #fff;
}
.tray-photo-stage img { width: 100%; height: 100%; object-fit: cover; display: block; }
.tray-photo-bbox {
  position: absolute; border: 2px solid #10b981; background: rgba(16, 185, 129, 0.18);
  border-radius: 3px; pointer-events: none;
}
.flow-helper-strip {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 9px 12px; border-radius: 13px;
  background: #f6f2e8; border: 1px solid #e7e0d3;
  font-size: 12px; color: #57534e;
}
.flow-demo-strip {
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
  padding: 4px 2px 0;
}
.flow-demo-chip {
  border: 1px dashed #cfc7b8; background: rgba(255, 253, 249, 0.72); color: #6b6359;
  border-radius: 999px; padding: 5px 11px; font-size: 11.5px; font-weight: 500; cursor: pointer;
  display: inline-flex; align-items: center; gap: 5px;
  transition: border-color 0.15s ease, color 0.15s ease;
}
.flow-demo-chip:active { transform: scale(0.96); }
.sn-kv-cell.wide { grid-column: 1 / -1; }
@media (hover: hover) {
  .sn-kv-cell:hover { border-color: #1c1917; }
}
.sn-kv-cell:active { transform: scale(0.97); }
.sn-kv-k { font-size: 11px; color: #8c8478; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.sn-kv-v { font-size: 13.5px; font-weight: 700; color: #181613; overflow-wrap: anywhere; line-height: 1.4; }
.sn-demo-link {
  border: none; background: transparent; color: rgba(247, 243, 235, 0.72);
  font-size: 12px; font-weight: 500; cursor: pointer; padding: 4px 10px; border-radius: 999px;
  display: inline-flex; align-items: center; gap: 5px;
  transition: color 0.15s ease, background 0.15s ease;
}
.sn-demo-link:active { background: rgba(255, 255, 255, 0.1); color: #fff; }

/* ==================== Local Privacy Personal Vault (\u672C\u5730\u8D44\u6599\u888B \xB7 \u6388\u6743\u79D2\u586B) ==================== */
.vault-entry-card {
  width: 100%; border: 1px solid #2b2723;
  background: linear-gradient(135deg, #211f1c 0%, #161513 100%);
  color: #f7f3eb; border-radius: 16px; padding: 13px 15px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  text-align: left; cursor: pointer;
  box-shadow: 0 12px 28px -16px rgba(20, 19, 18, 0.45);
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease;
}
.vault-entry-card:active { transform: scale(0.985); }
.vault-entry-left { display: flex; align-items: center; gap: 11px; min-width: 0; }
.vault-icon-badge {
  width: 36px; height: 36px; border-radius: 11px; flex-shrink: 0;
  background: rgba(245, 239, 228, 0.12); border: 1px solid rgba(245, 239, 228, 0.2);
  display: grid; place-items: center; color: #f5efe4;
}
.vault-entry-title { font-size: 13.5px; font-weight: 700; color: #faf6ee; line-height: 1.3; }
.vault-entry-sub { font-size: 11.5px; color: rgba(247, 243, 235, 0.66); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vault-entry-cta {
  flex-shrink: 0; padding: 6px 12px; border-radius: 999px;
  background: #f5efe4; color: #161513; font-size: 12px; font-weight: 700;
  display: inline-flex; align-items: center; gap: 4px;
}

.vault-diff-list {
  display: flex; flex-direction: column; gap: 6px;
  max-height: min(310px, 42vh); overflow-y: auto; padding-right: 2px;
}
.vault-diff-row {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  min-height: 44px; padding: 9px 12px; border-radius: 12px;
  border: 1px solid #e6e0d4; background: #fffdf9; cursor: pointer;
  transition: border-color 0.14s ease, background 0.14s ease;
}
.vault-diff-row.checked { border-color: rgba(13, 110, 82, 0.38); background: #f4faf7; }
.vault-diff-row input { width: 17px; height: 17px; accent-color: #0d6e52; flex-shrink: 0; }
.vault-diff-k { font-size: 12px; color: #78716c; }
.vault-diff-v { font-size: 13.5px; font-weight: 600; color: #181613; font-variant-numeric: tabular-nums; }
.vault-delta-banner {
  padding: 10px 12px; border-radius: 12px;
  background: #f6f2e9; border: 1px dashed #d5cdc0;
  font-size: 12.5px; color: #44403c; line-height: 1.5;
}
.vault-save-card {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 14px; border-radius: 14px;
  background: #f4faf7; border: 1px solid rgba(13, 110, 82, 0.28);
  font-size: 12.5px; color: #0d6e52;
}

/* ==================== Physical Editorial Seal (\u843D\u6B3E\u5370\u7AE0) ==================== */
.lp-editorial-seal {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 12px; border-radius: 8px;
  border: 1.5px solid #b91c1c; color: #b91c1c; background: rgba(185, 28, 28, 0.045);
  font-family: "Songti SC", "Noto Serif SC", Georgia, serif;
  font-size: 12.5px; font-weight: 700; letter-spacing: 0.08em;
  transform: rotate(-3deg);
  animation: apfSealStamp 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes apfSealStamp {
  0% { opacity: 0; transform: scale(1.28) rotate(-9deg); }
  70% { opacity: 1; transform: scale(0.96) rotate(-2.5deg); }
  100% { opacity: 1; transform: scale(1) rotate(-3deg); }
}

/* ==================== Scoped Multiplayer Relay Micro-Card (\u591A\u4EBA 5 \u79D2\u63A5\u529B) ==================== */
.relay-card {
  border: 1px solid rgba(13, 110, 82, 0.28); background: #f6fbf8;
  border-radius: 16px; padding: 13px 14px;
  display: flex; flex-direction: column; gap: 10px;
}
.relay-card-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 13px; font-weight: 700; color: #0d6e52;
}
.relay-card-desc { font-size: 12px; color: #4b5563; line-height: 1.5; }
.relay-card-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.relay-shield-bar {
  display: flex; align-items: flex-start; gap: 8px;
  padding: 10px 12px; border-radius: 12px;
  background: #edf7f2; border: 1px solid rgba(13, 110, 82, 0.24);
  font-size: 12px; color: #0d6e52; line-height: 1.48;
}

/* ==================== Compact Mobile vNext Header (No 4-Layer Stack!) ==================== */
.m-vnext-compact {
  flex-shrink: 0; padding: 8px 14px 6px;
  background: rgba(248, 245, 238, 0.94); border-bottom: 1px solid #e6e0d4;
  display: flex; flex-direction: column; gap: 7px;
}
.m-vnext-compact-top {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  border: none; background: transparent; padding: 0; width: 100%; cursor: pointer; text-align: left;
}
.m-vnext-compact-segs { display: flex; gap: 4px; flex: 1; min-width: 0; }

/* ==================== Source Photo Cross-Check inside Single-Field Tray ==================== */
.tray-photo-ref {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 10px; border-radius: 12px;
  background: #f4f0e6; border: 1px solid #e2dbcd;
}
.tray-photo-thumb {
  width: 84px; height: 50px; border-radius: 7px; object-fit: cover;
  border: 1px solid rgba(28, 25, 23, 0.14); flex-shrink: 0; background: #fff;
}
.surf-group-label {
  font-size: 11.5px; font-weight: 700; color: var(--muted); letter-spacing: 0.04em;
  margin-top: 4px;
}

/* ==================== Scoped Multi-Skin, Brand Token & Density Layer ==================== */
.apf-cip-host .primary-btn,
.apf-cip-host .m-dock-send,
.apf-cip-host .m-dock-cta,
.apf-cip-host .brand-dot {
  background: var(--primary);
  color: var(--primary-ink);
  border-color: var(--primary);
}
.apf-cip-host .opt-pill {
  background: var(--surface);
  color: var(--ink-2);
  border-color: var(--line-strong);
  border-radius: var(--radius-md);
}
.apf-cip-host .opt-pill:hover {
  border-color: var(--primary);
  color: var(--ink);
}
.apf-cip-host .opt-pill.active,
.apf-cip-host .vn-chap-pill.active,
.apf-cip-host .view-seg-btn.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-ink);
}
.apf-cip-host .vn-chap-pill {
  background: var(--surface);
  border-color: var(--line);
  color: var(--ink-2);
}
.apf-cip-host .vn-chap-pill.active .vn-chap-badge {
  background: rgba(255, 255, 255, 0.22);
  color: var(--primary-ink);
}
.apf-cip-host .m-wallet-seg.active,
.apf-cip-host .progress-fill,
.apf-cip-host .vn-dossier-fill,
.apf-cip-host .lp-filament-fill {
  background: var(--primary);
}
.apf-cip-host .m-wallet-seg.done {
  background: var(--green-ink);
}
.apf-cip-host .text-input,
.apf-cip-host .apf-emb-input {
  background: var(--surface);
  color: var(--ink);
  border-color: var(--line-strong);
  border-radius: var(--radius-md);
}
.apf-cip-host .text-input:focus,
.apf-cip-host .apf-emb-input:focus {
  border-color: var(--primary);
}
.apf-cip-host .card,
.apf-cip-host .m-focus-card,
.apf-cip-host .vn-card,
.apf-cip-host .vn-dossier,
.apf-cip-host .modal-box,
.apf-cip-host .m-sheet {
  background: var(--surface);
  border-color: var(--line);
  border-radius: var(--radius-lg);
  color: var(--ink);
}
.apf-cip-host .apf-emb-bar,
.apf-cip-host .apf-emb-action-bar,
.apf-cip-host .vn-echo,
.apf-cip-host .flow-helper-strip {
  background: var(--surface-soft);
  border-color: var(--line);
  color: var(--ink-2);
  border-radius: var(--radius-md);
}
.apf-cip-host .vn-echo {
  border-left-color: var(--primary);
}
.apf-cip-host .vn-echo-head,
.apf-cip-host .vn-focus-title,
.apf-cip-host .lp-doc-title,
.apf-cip-host .lp-tray-title {
  color: var(--ink);
}
.apf-cip-host .vn-echo-detail,
.apf-cip-host .lp-doc-sub {
  color: var(--muted);
}
.apf-cip-host .lp-stationery,
.apf-cip-host .lp-mobile-sheet,
.apf-cip-host .lp-tray {
  background: var(--paper);
  border-color: var(--line);
  color: var(--ink);
  border-radius: var(--radius-lg);
}
.apf-cip-host .lp-para {
  font-family: var(--font-serif);
  color: var(--ink);
}
.apf-cip-host .lp-slot.verified {
  font-family: var(--font-serif);
  color: var(--ink);
  border-bottom-color: var(--line-strong);
}
.apf-cip-host .lp-slot.empty {
  background: var(--surface-soft);
  border-color: var(--line-strong);
  color: var(--muted);
}
.apf-cip-host .lp-slot.empty.focused {
  border-color: var(--primary);
  color: var(--ink);
}
.apf-cip-host .lp-editorial-seal {
  border-color: var(--seal);
  color: var(--seal);
  font-family: var(--font-serif);
}
.apf-cip-host .vault-entry-card {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-ink);
  border-radius: var(--radius-lg);
}
.apf-cip-host .vault-entry-title { color: var(--primary-ink); }
.apf-cip-host .vault-entry-sub { color: var(--primary-ink); opacity: 0.76; }
.apf-cip-host .vault-entry-cta {
  background: var(--primary-ink);
  color: var(--primary);
}
.apf-cip-host .vault-icon-badge {
  background: rgba(255, 255, 255, 0.14);
  border-color: rgba(255, 255, 255, 0.24);
  color: var(--primary-ink);
}
.apf-cip-host .m-fab,
.apf-cip-host .ghost-btn {
  background: var(--surface);
  border-color: var(--line-strong);
  color: var(--ink-2);
}
.apf-cip-host .m-fab:hover,
.apf-cip-host .ghost-btn:hover {
  border-color: var(--primary);
  color: var(--ink);
}

/* Compact Density Override */
.apf-cip-host.density-compact .card,
.apf-cip-host.density-compact .m-focus-card,
.apf-cip-host.density-compact .vn-card {
  padding: 13px;
}
.apf-cip-host.density-compact .field-stack { gap: 10px; }
.apf-cip-host.density-compact .text-input { padding: 7px 11px; font-size: 13.5px; }
.apf-cip-host.density-compact .opt-pill { padding: 6px 12px; font-size: 12.5px; }
.apf-cip-host.density-compact .vault-entry-card { padding: 10px 13px; }
.apf-cip-host.density-compact .lp-para { font-size: 16px; line-height: 1.95; }

/* Dark Obsidian Contrast Polish */
.apf-cip-host.theme-dark .topbar {
  background: rgba(18, 19, 22, 0.88);
}
.apf-cip-host.theme-dark .agree-row,
.apf-cip-host.theme-dark .vault-diff-row,
.apf-cip-host.theme-dark .vault-delta-banner,
.apf-cip-host.theme-dark .sn-kv-cell {
  background: var(--surface-soft);
  border-color: var(--line);
  color: var(--ink);
}
.apf-cip-host.theme-dark .vault-diff-v,
.apf-cip-host.theme-dark .sn-kv-v { color: var(--ink); }
.apf-cip-host.theme-dark .vault-diff-k,
.apf-cip-host.theme-dark .sn-kv-k { color: var(--muted); }
.apf-cip-host.theme-dark .sig-box {
  background: #f8fafc;
  border-color: var(--line-strong);
}
.apf-cip-host.theme-dark .sig-head {
  background: var(--surface-soft);
  color: var(--muted);
}
.apf-cip-host.theme-dark .m-wallet-seg { background: var(--line); }
.apf-cip-host.theme-dark .vn-dossier-ratio {
  background: var(--green-bg);
  color: var(--green-ink);
  border-color: var(--green-line);
}
.apf-cip-host.theme-dark .vault-icon-badge {
  background: rgba(18, 19, 22, 0.14);
  border-color: rgba(18, 19, 22, 0.22);
}
.apf-cip-host.theme-dark .lp-slot.hyp {
  background: var(--accent-soft);
  color: var(--accent);
}
.apf-cip-host.theme-dark .lp-whisper-shelf,
.apf-cip-host.theme-dark .lp-desktop-dock-inner,
.apf-cip-host.theme-dark .m-vnext-compact,
.apf-cip-host.theme-dark .m-dock {
  background: var(--surface);
  border-color: var(--line);
}
.apf-cip-host.theme-dark .lp-quick-pill,
.apf-cip-host.theme-dark .lp-starter-pill,
.apf-cip-host.theme-dark .m-dock-input,
.apf-cip-host.theme-dark .text-input,
.apf-cip-host.theme-dark .opt-pill,
.apf-cip-host.theme-dark .apf-emb-input,
.apf-cip-host.theme-dark .m-fab,
.apf-cip-host.theme-dark .ghost-btn,
.apf-cip-host.theme-dark .vn-chap-pill,
.apf-cip-host.theme-dark .m-touch-mini {
  background: var(--surface-soft);
  border-color: var(--line-strong);
  color: var(--ink);
}
.apf-cip-host.theme-dark .text-input:focus,
.apf-cip-host.theme-dark .apf-emb-input:focus {
  background: var(--surface);
  border-color: var(--primary);
  color: var(--ink);
}
.apf-cip-host.theme-dark .opt-pill.active,
.apf-cip-host.theme-dark .vn-chap-pill.active {
  background: var(--primary);
  border-color: var(--primary);
  color: var(--primary-ink);
}
.apf-cip-host.theme-dark .m-focus-card,
.apf-cip-host.theme-dark .m-sheet,
.apf-cip-host.theme-dark .apf-emb-bar,
.apf-cip-host.theme-dark .apf-emb-action-bar,
.apf-cip-host.theme-dark .vn-card,
.apf-cip-host.theme-dark .pipeline-strip {
  background: var(--surface);
  border-color: var(--line);
  color: var(--ink);
}
.apf-cip-host.theme-dark .vn-focus-title,
.apf-cip-host.theme-dark .vn-echo-head,
.apf-cip-host.theme-dark .vn-inline-hyp-v,
.apf-cip-host.theme-dark .vn-val-text,
.apf-cip-host.theme-dark .field-label {
  color: var(--ink);
}
.apf-cip-host.theme-dark .vn-echo,
.apf-cip-host.theme-dark .vn-inline-hyp {
  background: var(--surface-soft);
  border-color: var(--line-strong);
  color: var(--ink);
}
.apf-cip-host.theme-dark .source-tag,
.apf-cip-host.theme-dark .micro-src {
  background: var(--surface-soft);
  border: 1px solid var(--line);
  color: var(--muted);
}
.apf-cip-host.theme-dark .stepper {
  background: var(--surface-soft);
  border-color: var(--line-strong);
}
.apf-cip-host.theme-dark .step-btn {
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--line-strong);
}
.apf-cip-host.theme-dark .step-val {
  color: var(--ink);
}

/* ==================== Confidence-Tier Badges, Hypothesis Banner & Weak Suggestions ==================== */
.apf-tier-badge {
  display: inline-flex; align-items: center; gap: 3px;
  font-size: 10.5px; font-weight: 600; padding: 1px 7px; border-radius: 999px;
  white-space: nowrap; vertical-align: middle;
}
.apf-tier-badge.verified {
  background: var(--green-bg, #ecf7f2); color: var(--green-ink, #0d6e52);
  border: 1px solid var(--green-line, rgba(13, 110, 82, 0.24));
}
.apf-tier-badge.hyp {
  background: var(--indigo-bg, #eef2ff); color: var(--indigo-ink, #4338ca);
  border: 1px solid var(--indigo-line, #c7d2fe);
}
.apf-tier-badge.weak {
  background: transparent; color: var(--muted);
  border: 1px dashed var(--line-strong);
}
.apf-tier-badge.conflict {
  background: #fffbeb; color: #b45309; border: 1px solid #fde68a;
}
.apf-emb-hyp-card {
  border-radius: var(--radius-md); padding: 11px 12px;
  background: var(--indigo-bg, #eef2ff); border: 1px solid var(--indigo-line, #c7d2fe);
  display: flex; flex-direction: column; gap: 8px;
}
.apf-emb-hyp-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-size: 12px; font-weight: 700; color: var(--indigo-ink, #4338ca);
}
.apf-emb-hyp-row {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding-top: 7px; border-top: 1px solid rgba(99, 102, 241, 0.16);
}
.apf-emb-hyp-info { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
.apf-emb-hyp-main { font-size: 12.5px; color: var(--ink); line-height: 1.4; }
.apf-emb-hyp-reason { font-size: 11.5px; color: var(--muted); line-height: 1.35; }
.apf-emb-hyp-acts { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }

.apf-weak-strip {
  border-radius: var(--radius-md); padding: 10px 12px;
  background: var(--surface-soft); border: 1px dashed var(--line-strong);
  display: flex; flex-direction: column; gap: 7px;
}
.apf-weak-title { font-size: 11.5px; font-weight: 600; color: var(--muted); }
.apf-weak-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.apf-weak-pill {
  display: inline-flex; align-items: center; max-width: 100%;
  border-radius: 999px; border: 1px dashed var(--line-strong);
  background: var(--surface); overflow: hidden;
}
.apf-weak-accept {
  border: 0; background: transparent; color: var(--ink);
  font-size: 12px; padding: 5px 8px 5px 10px; cursor: pointer;
  max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.apf-weak-dismiss {
  border: 0; border-left: 1px dashed var(--line); background: transparent;
  color: var(--muted); font-size: 13px; padding: 5px 8px; cursor: pointer;
}
.apf-cip-host.theme-dark .apf-tier-badge.hyp {
  background: rgba(99, 102, 241, 0.16); color: #a5b4fc; border-color: rgba(129, 140, 248, 0.35);
}
.apf-cip-host.theme-dark .apf-tier-badge.conflict {
  background: rgba(245, 158, 11, 0.14); color: #fbbf24; border-color: rgba(245, 158, 11, 0.35);
}
.apf-cip-host.theme-dark .apf-emb-hyp-card {
  background: rgba(99, 102, 241, 0.1); border-color: rgba(129, 140, 248, 0.32);
}
.apf-cip-host.theme-dark .apf-emb-hyp-head { color: #a5b4fc; }
.apf-cip-host.theme-dark .apf-weak-strip {
  background: rgba(255, 255, 255, 0.03); border-color: rgba(255, 255, 255, 0.18);
}
.apf-cip-host.theme-dark .apf-weak-pill {
  background: var(--surface); border-color: rgba(255, 255, 255, 0.22);
}
.apf-cip-host.theme-dark .apf-embedded-wrap {
  background: var(--bg);
}
.apf-cip-host.theme-dark .relay-card,
.apf-cip-host.theme-dark .relay-shield-bar,
.apf-cip-host.theme-dark .vault-save-card {
  background: var(--green-bg);
  border-color: var(--green-line);
  color: var(--green-ink);
}

/* ==================== Mobile Ergonomics, Omnibar, Gestures & Spotlight ==================== */
.apf-input-wrap {
  position: relative; flex: 1; min-width: 0; display: flex; align-items: center;
}
.apf-input-wrap .text-input.has-clear { padding-right: 36px; }
.apf-input-clear {
  position: absolute; right: 6px; width: 26px; height: 26px; border-radius: 999px;
  border: none; background: var(--line); color: var(--ink-2);
  font-size: 15px; line-height: 1; cursor: pointer;
  display: grid; place-items: center;
  transition: transform 0.12s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.12s ease;
}
.apf-input-clear:active { transform: scale(0.9); }

.apf-quick-chips {
  display: flex; gap: 6px; overflow-x: auto; padding-top: 2px; scrollbar-width: none;
}
.apf-quick-chips::-webkit-scrollbar { display: none; }
.apf-quick-chip {
  flex-shrink: 0; border: 1px solid var(--line-strong); background: var(--surface-soft);
  color: var(--ink-2); border-radius: 999px; padding: 5px 11px;
  font-size: 12px; font-weight: 500; cursor: pointer; min-height: 30px;
  transition: transform 0.12s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.14s ease;
}
.apf-quick-chip:active { transform: scale(0.95); }
.apf-quick-chip.active { background: var(--primary); border-color: var(--primary); color: var(--primary-ink); }

.apf-smart-paste-bar {
  margin-top: 4px; padding: 8px 10px; border-radius: var(--radius-md);
  background: var(--accent-soft); border: 1px solid var(--indigo-line);
  color: var(--accent); font-size: 12px; font-weight: 600;
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
}
.apf-smart-paste-cta {
  border: none; background: var(--accent); color: #fff;
  border-radius: 999px; padding: 5px 11px; font-size: 12px; font-weight: 600; cursor: pointer;
}
.apf-smart-paste-close {
  border: none; background: transparent; color: var(--muted);
  font-size: 16px; line-height: 1; padding: 2px 5px; cursor: pointer;
}

/* Unified Mobile Omnibar Thumb Dock (Zero mode-switch cognitive load) */
.m-omni-pill {
  flex: 1; min-width: 0; min-height: 44px;
  display: flex; align-items: center; gap: 6px;
  padding: 4px 5px 4px 14px; border-radius: 999px;
  background: var(--surface); border: 1px solid var(--line-strong);
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.m-omni-pill:focus-within {
  border-color: var(--primary);
  box-shadow: 0 0 0 2px rgba(24, 22, 19, 0.08);
}
.m-omni-input {
  flex: 1; min-width: 0; border: none; background: transparent; outline: none;
  font-size: 14.5px; color: var(--ink); padding: 4px 0;
}
.m-omni-input::placeholder { color: var(--muted); }
.m-omni-send {
  width: 34px; height: 34px; border-radius: 999px; border: none; flex-shrink: 0;
  background: var(--line); color: var(--ink-2);
  display: grid; place-items: center; cursor: pointer;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.16s ease, color 0.16s ease;
}
.m-omni-pill.has-text .m-omni-send,
.m-omni-pill:focus-within .m-omni-send {
  background: var(--primary); color: var(--primary-ink);
}
.m-omni-send:active { transform: scale(0.92); }
.m-omni-mic { flex-shrink: 0; touch-action: none; }

/* Draggable Sheet Grabber (96x32px hit target per iOS bottom-sheet physics) */
.m-sheet-grabber {
  position: relative; width: 96px; padding: 10px 0 6px; margin: -6px auto 0;
  display: flex; justify-content: center; cursor: grab; touch-action: none;
  flex-shrink: 0;
}
.m-sheet-grabber:active { cursor: grabbing; }
.m-sheet-grabber .m-sheet-handle { width: 40px; height: 4px; margin: 0; }
.m-sheet {
  padding-bottom: calc(18px + env(safe-area-inset-bottom) + var(--vv-kb, 0px));
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* Focus Card Horizontal Swipe & Thumb Footer */
.m-focus-card {
  touch-action: pan-y;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}
.m-focus-foot {
  display: flex; flex-direction: column; gap: 10px;
  padding-top: 6px; margin-top: 2px;
  border-top: 1px dashed var(--line);
}
.m-focus-pager {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
}
.m-pager-link {
  border: none; background: transparent; color: var(--ink-2);
  font-size: 12.5px; font-weight: 600; padding: 6px 4px; min-height: 36px; cursor: pointer;
}
.m-pager-hint { font-size: 11.5px; color: var(--muted); font-variant-numeric: tabular-nums; }

/* Blur-Free Prose Active Spotlight Slot */
.lp-slot.active-spotlight {
  box-shadow: 0 0 0 2px var(--primary);
  background: var(--accent-soft);
  color: var(--ink);
  border-color: var(--primary);
}

/* Ready-to-Submit Green Confidence CTA */
.apf-cip-host .m-dock-cta.ready-green,
.apf-cip-host .primary-btn.ready-green {
  background: var(--green-ink);
  border-color: var(--green-ink);
  color: #ffffff;
}

/* Non-Colliding Mobile Toast (Floats cleanly right below 52px .m-nav, never covers title or bottom sheets!) */
.apf-cip-host.native-mobile .toast,
.apf-cip-host.mobile-preview .toast {
  top: calc(60px + env(safe-area-inset-top));
  bottom: auto;
  max-width: calc(100% - 28px);
}

/* ==================== Mobile Bottom-Pinned Input Dock & Zero-Scale Focus Guarantee ==================== */
@media (max-width: 820px) {
  .apf-cip-host.embedded-mode .apf-embedded-wrap {
    padding-bottom: calc(90px + env(safe-area-inset-bottom) + var(--vv-kb, 0px));
  }
  .apf-cip-host.embedded-mode .apf-emb-action-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: var(--vv-kb, 0px);
    z-index: 35;
    margin-top: 0;
    border-radius: 0;
    border-left: 0;
    border-right: 0;
    border-bottom: 0;
    padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
    background: var(--surface, #fffdf9);
    border-top: 1px solid var(--line-strong, rgba(24, 22, 19, 0.14));
    box-shadow: 0 -10px 28px -12px rgba(0, 0, 0, 0.28);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
  }
  .apf-cip-host.embedded-mode.theme-dark .apf-emb-action-bar {
    background: rgba(16, 18, 25, 0.96);
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    box-shadow: 0 -12px 32px -10px rgba(0, 0, 0, 0.65);
  }
  .apf-cip-host.embedded-mode .apf-emb-input {
    height: 42px;
  }
}

/* Prevent iOS Safari / Mobile WebKit auto-zoom & scale shift on input focus (requires >= 16px computed font-size) */
@media (max-width: 820px), (pointer: coarse) {
  .apf-cip-host input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]),
  .apf-cip-host textarea,
  .apf-cip-host select,
  .apf-cip-host .text-input,
  .apf-cip-host.density-compact .text-input,
  .apf-cip-host .apf-emb-input,
  .apf-cip-host .m-omni-input,
  .apf-cip-host .m-dock-input,
  .apf-cip-host .m-dock-inline-input,
  .apf-cip-host .ambient-input {
    font-size: 16px !important;
    line-height: 1.4;
    transform: none !important;
  }
  .apf-cip-host input:focus,
  .apf-cip-host textarea:focus,
  .apf-cip-host select:focus,
  .apf-cip-host .m-focus-card:focus-within,
  .apf-cip-host .card:focus-within {
    transform: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .apf-cip-host *,
  .apf-cip-host *::before,
  .apf-cip-host *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
`;
function ensureCipStyles(doc) {
  const targetDoc = doc || (typeof document !== "undefined" ? document : null);
  if (!targetDoc || targetDoc.getElementById("apf-cip-ui-styles")) return;
  const style = targetDoc.createElement("style");
  style.id = "apf-cip-ui-styles";
  style.textContent = CIP_UI_STYLES;
  targetDoc.head.appendChild(style);
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/icons.ts
var PATHS = {
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0"/><path d="M12 17.5V21"/><path d="M8.5 21h7"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" stroke="none"/>',
  camera: '<path d="M3.5 8.5a2 2 0 0 1 2-2h2.2l1.4-2h5.8l1.4 2h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.4"/>',
  keyboard: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M6.5 9.5h.01M10 9.5h.01M13.5 9.5h.01M17 9.5h.01M6.5 13h.01M10 13h.01M13.5 13h.01M17 13h.01M8 16h8"/>',
  sparkles: '<path d="M12 3l1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  vault: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M15 14h2.5"/>',
  relay: '<path d="M15 5l5 5-5 5"/><path d="M20 10H9a5 5 0 0 0-5 5v4"/>',
  check: '<path d="M4.5 12.5l5 5 10-10.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c6 0 9.5 6 9.5 6a16.8 16.8 0 0 1-3.3 4.1"/><path d="M6.5 6.8C4 8.5 2.5 12 2.5 12s3.5 6 9.5 6c1.6 0 3.1-.4 4.4-1"/>',
  volumeOn: '<path d="M11 5.5L6.5 9.5H3.5v5h3L11 18.5z"/><path d="M15.2 9.2a4.2 4.2 0 0 1 0 5.6"/><path d="M18 6.5a8 8 0 0 1 0 11"/>',
  volumeOff: '<path d="M11 5.5L6.5 9.5H3.5v5h3L11 18.5z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>',
  layers: '<path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z"/><path d="M3.5 12.5L12 17l8.5-4.5"/><path d="M3.5 16.5L12 21l8.5-4.5"/>',
  list: '<path d="M8 6.5h12M8 12h12M8 17.5h12"/><circle cx="4.5" cy="6.5" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="17.5" r="1" fill="currentColor" stroke="none"/>',
  doc: '<path d="M6.5 3.5h8l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-10.5a1.5 1.5 0 0 1-1.5-1.5v-15.5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M14 3.5v4.5h4.5"/><path d="M8.5 12h7M8.5 16h5"/>',
  send: '<path d="M12 19V5"/><path d="M6.5 10.5L12 5l5.5 5.5"/>',
  chevronDown: '<path d="M6.5 9.5L12 15l5.5-5.5"/>',
  chevronRight: '<path d="M9.5 6.5L15 12l-5.5 5.5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="M13.5 6.5L19 12l-5.5 5.5"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="M10.5 6.5L5 12l5.5 5.5"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.3-7.5 9.5-4.4-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M9 12.2l2 2 4-4.2"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="8.8" cy="10" r="1.4"/><path d="M20.5 16l-4.5-4.5-6.5 6.5"/>',
  edit: '<path d="M15.8 4.2l4 4L9.5 18.5 4.5 19.5l1-5z"/>',
  desktop: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18h3"/>',
  seal: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.8" stroke-dasharray="2 2"/><path d="M9 12.3l2 2 4.2-4.3"/>',
  upload: '<path d="M12 15.5V4.5"/><path d="M7.5 9L12 4.5 16.5 9"/><path d="M4 15.5v3a1.5 1.5 0 0 0 1.5 1.5h13a1.5 1.5 0 0 0 1.5-1.5v-3"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 9.5h17M8 3v3.5M16 3v3.5"/>',
  pin: '<path d="M12 21s6.5-5.8 6.5-11a6.5 6.5 0 1 0-13 0c0 5.2 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L20.5 20.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4.5 6.5h15"/><path d="M9.5 6.5V4.8A1.3 1.3 0 0 1 10.8 3.5h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7"/><path d="M6.5 6.5l1 13a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4l1-13"/><path d="M10 11v5.5M14 11v5.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5.5 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v.5"/>',
  clipboard: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z"/><path d="M8.5 11.5h7M8.5 15.5h4.5"/>',
  undo: '<path d="M8.5 7L4 11.5 8.5 16"/><path d="M4.5 11.5h10a5 5 0 1 1 0 10H12"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.1-5.2L20 9.5"/><path d="M20 4.5v5h-5"/>',
  sliders: '<path d="M4 7h3M11 7h9M4 12h9.5M17.5 12H20M4 17h4.5M12.5 17H20"/><circle cx="9" cy="7" r="2"/><circle cx="15.5" cy="12" r="2"/><circle cx="10.5" cy="17" r="2"/>',
  alert: '<path d="M12 3.8L21 19.5H3z"/><path d="M12 10v4.2"/><circle cx="12" cy="16.8" r=".7" fill="currentColor" stroke="none"/>',
  info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.2"/><circle cx="12" cy="8" r=".7" fill="currentColor" stroke="none"/>',
  clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7.5V12l3.2 2"/>',
  save: '<path d="M5 4.5h11.5L19.5 7.5v12a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-14A1 1 0 0 1 5 4.5z"/><path d="M8.5 4.5v5h6v-5"/><path d="M8 15h8"/>',
  wifiOff: '<path d="M3 3l18 18"/><path d="M5 9.8a11.5 11.5 0 0 1 5.2-2.2"/><path d="M14.5 7.7a11.5 11.5 0 0 1 4.5 2.1"/><path d="M8.5 13.5a6.5 6.5 0 0 1 2.8-1"/><path d="M15.8 13.8a6.5 6.5 0 0 0-.8-.5"/><circle cx="12" cy="18.2" r="1" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>'
};
function uiIcon(name, opts = {}) {
  const size = opts.size ?? 16;
  const cls = opts.cls ? ` ${opts.cls}` : "";
  return `<svg class="apf-ico${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;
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

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui/mountCognitiveIntake.ts
function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function mountCognitiveIntake(container, options) {
  ensureCipStyles(container.ownerDocument);
  const initialTransport = options.transport || (options.schema ? createLocalCognitiveTransport({
    schema: options.schema,
    meta: options.sceneMeta,
    providers: options.providers,
    extractionAdapter: options.extractionAdapter
  }) : null);
  if (!initialTransport) {
    throw new Error("mountCognitiveIntake requires either `transport` or `schema`.");
  }
  let transport = initialTransport;
  let dynamicSchema = options.schema ? ensureFormSchema(options.schema) : null;
  let dynamicMeta = options.sceneMeta;
  let dynamicDataHubFormKey = options.dataHubFormKey;
  const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
  let state = null;
  let handoffView = null;
  let handoffDone = false;
  let handoffValues = {};
  let handoffError = "";
  let busyLabel = "";
  let isEnriching = false;
  let factsExpanded = false;
  let showFullPii = false;
  let editingKey = null;
  let editingZone = "dossier";
  let microDrawerOpen = false;
  let ledgerExpanded = false;
  let recording = false;
  let voiceSlideCancel = false;
  let voiceDiscardNext = false;
  let voiceGesture = null;
  let mediaRecorder = null;
  let audioChunks = [];
  let voiceLiveText = "";
  let voiceStartAt = 0;
  let voiceLastSoundAt = 0;
  let voiceHasSound = false;
  let voiceStreamBusy = false;
  let voiceStreamSentChunks = 0;
  let voiceGotLocalStreamText = false;
  let voiceRafId = null;
  let voiceClockTimer = null;
  let voiceStreamTimer = null;
  let voiceAudioCtx = null;
  let voiceAnalyser = null;
  let voiceSpeechRec = null;
  const createIdlePipeline = () => ({
    active: false,
    fromVoice: false,
    transcript: "",
    asrState: "idle",
    asrMs: null,
    ingestState: "idle",
    ingestMs: null,
    enrichState: "idle",
    enrichMs: null,
    activeStepStartedAt: 0
  });
  let pipeline = createIdlePipeline();
  let pipelineTickTimer = null;
  let lastTimings = null;
  let smsHintCode = "";
  const dirtyInputs = /* @__PURE__ */ new Map();
  const isEmbedded = options.chrome === "embedded";
  const demoExtras = options.demoExtras || {};
  const effectiveVaultProvider = options.vaultProvider || options.providers?.vault || (options.hostProfile ? createHostProfileVaultProvider(options.hostProfile) : null);
  let resolvedTheme = resolveIntakeTheme(options.theme);
  let policy = resolveInteractionConfig(options.interaction, resolvedTheme.submitTextOverride);
  const slotRenderers = options.renderers || {};
  let forcedView = isEmbedded ? null : options.viewport === "mobile" || options.viewport === "desktop" ? options.viewport : params.get("view");
  const rawUiParam = options.uiMode || (!isEmbedded ? params.get("ui") : null);
  let uiExperience = rawUiParam ? normalizeIntakeView(rawUiParam) : policy.defaultView;
  if (!policy.allowedViews.includes(uiExperience) && !rawUiParam) {
    uiExperience = policy.defaultView;
  }
  let selectedChapterId = null;
  let activeTrayKey = null;
  let lastUtterance = "";
  let mobileComposerMode = "voice";
  let mobileTurns = [];
  let shouldScrollMobileStream = false;
  let snapThumbnails = [];
  let recentTouchedKeys = /* @__PURE__ */ new Set();
  let justSettledKeys = /* @__PURE__ */ new Set();
  let settleTimer = null;
  let prevRenderMeta = {
    sceneId: "",
    mode: "",
    activeChapId: "",
    settledCount: 0,
    completedChapIds: /* @__PURE__ */ new Set(),
    hypKeys: /* @__PURE__ */ new Set(),
    turnCount: 0,
    sheetType: "",
    trayKey: "",
    whisperSig: "",
    composerMode: "voice",
    recording: false
  };
  let frameMotion = {
    welcomeJustEntered: false,
    chapterJustChanged: false,
    ratioJustIncreased: false,
    newlyCompletedChapIds: /* @__PURE__ */ new Set(),
    newlyArrivedHypKeys: /* @__PURE__ */ new Set(),
    newestTurnJustAdded: false,
    sheetJustOpened: false,
    trayJustOpened: false,
    whisperJustChanged: false,
    dockJustMorphed: false,
    hudJustOpened: false
  };
  const CHECK_SVG = '<svg class="apf-check-svg" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8.4l3.1 3.1 6.5-6.6"/></svg>';
  let activeSheet = null;
  let smartPasteSuggestion = null;
  let delegateSelectedKeys = /* @__PURE__ */ new Set();
  let delegateRole = "\u534F\u4F5C\u540C\u4E8B";
  let delegateNote = "";
  let vaultSelection = /* @__PURE__ */ new Map();
  let vaultApplying = false;
  let vaultSavedJustNow = 0;
  let relaySimGrantId = null;
  let relaySimView = null;
  let relaySimValues = {};
  let relaySimBusy = false;
  const activeHandoffId = options.handoffId || params.get("handoff") || "";
  container.innerHTML = "";
  const host = document.createElement("div");
  host.className = "apf-cip-host";
  host.innerHTML = '<header class="topbar"><div class="topbar-inner"><div class="brand"><div class="brand-dot">\u667A</div><select class="scene-select" data-el="sceneSelect" aria-label="\u5207\u6362\u8868\u5355\u573A\u666F"></select></div><div class="top-actions" data-el="topActions"></div></div></header><main class="stage" data-el="app"></main><div data-el="ambientHost"></div><div data-el="modalHost"></div><div class="toast" data-el="toast"></div><input type="file" accept="image/*,.pdf" multiple class="hidden" data-el="fileInput" />';
  container.appendChild(host);
  function applyThemeToHost(theme) {
    resolvedTheme = theme;
    applyThemeVarsToElement(host, theme);
    host.classList.toggle("theme-dark", theme.isDark);
    host.classList.toggle("density-compact", theme.density === "compact");
    host.dataset.skin = theme.skin;
    host.dataset.density = theme.density;
  }
  applyThemeToHost(resolvedTheme);
  function buildProseDoc(st, selectedKey = activeTrayKey) {
    return buildLivingProseDocument(st, {
      selectedKey,
      recentTouchedKeys,
      customTemplates: policy.proseTemplates
    });
  }
  function getSubmitCta(st) {
    return policy.copy.submitCta || resolvedTheme.submitTextOverride || st.scene.submitCta;
  }
  function triggerHaptic(ms = 8) {
    try {
      if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(ms);
    } catch {
    }
  }
  function isChapterDelegatable(chap) {
    if (!chap) return false;
    if (chap.id === "topic_identity" || chap.id === "topic_reach") return false;
    return true;
  }
  function looksLikeMultiFieldPaste(raw) {
    const t = raw.trim();
    if (t.length < 14) return false;
    let cues = 0;
    if (/1[3-9]\d{9}/.test(t)) cues++;
    if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(t)) cues++;
    if (/(省|市|区|县|街道|路|号|小区|大厦|新城|公寓)/.test(t)) cues++;
    if (/[，,\n;；]/.test(t) || /[:：]/.test(t)) cues++;
    if (/\s+/.test(t) && t.split(/\s+/).length >= 3) cues++;
    return cues >= 2;
  }
  function areSovereignFieldsComplete(st) {
    if (!st) return false;
    for (const sf of st.sovereignFields || []) {
      if (!sf.required) continue;
      if (sf.type === "agreement") {
        if (!(sf.value === true || sf.value === 1 || sf.value === "1")) return false;
      } else if (sf.type === "signature") {
        if (!(typeof sf.value === "string" && sf.value.startsWith("data:image"))) return false;
      } else if (!sf.value) {
        return false;
      }
    }
    return true;
  }
  const $el = (name) => host.querySelector(`[data-el="${name}"]`);
  let toastTimer = null;
  function showToast(msg) {
    const el = $el("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function isNativeMobile() {
    return typeof window !== "undefined" && window.innerWidth <= 760;
  }
  function isMobileUi() {
    return isNativeMobile() || forcedView === "mobile";
  }
  function setViewportMode(mode) {
    forcedView = mode;
    activeSheet = null;
    editingKey = null;
    render();
  }
  function buildHandoffUrl(grantId) {
    const base = options.handoffBaseUrl || (typeof location !== "undefined" ? `${location.origin}${location.pathname}` : "/");
    const sep = base.includes("?") ? "&" : "?";
    return `${base}${sep}handoff=${encodeURIComponent(grantId)}`;
  }
  function snapshotFieldStates(st) {
    const snap = /* @__PURE__ */ new Map();
    if (!st) return snap;
    for (const grp of st.allGroups || []) {
      for (const f of grp.fields || []) {
        snap.set(f.key, `${f.tier}|${f.displayValue || ""}|${String(f.value ?? "")}|${f.claimReason || ""}`);
      }
    }
    return snap;
  }
  function captureStateDiff(prevSnap, nextState, opts = {}) {
    if (!nextState) return;
    const changed = /* @__PURE__ */ new Set();
    for (const grp of nextState.allGroups || []) {
      for (const f of grp.fields || []) {
        const sig = `${f.tier}|${f.displayValue || ""}|${String(f.value ?? "")}|${f.claimReason || ""}`;
        if (prevSnap.get(f.key) !== sig && (f.tier !== "empty" || Boolean(f.claimReason))) {
          changed.add(f.key);
        }
      }
    }
    if (changed.size > 0) {
      recentTouchedKeys = /* @__PURE__ */ new Set([...recentTouchedKeys, ...changed]);
      justSettledKeys = /* @__PURE__ */ new Set([...justSettledKeys, ...changed]);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        justSettledKeys = /* @__PURE__ */ new Set();
      }, 1700);
      if (opts.resetChapter) selectedChapterId = null;
    }
  }
  function isProseActive() {
    if (activeHandoffId || !state || state.forceAllFieldsView) return false;
    if (uiExperience === "prose") return true;
    if (state.scene.category !== "evidence") return false;
    if (!policy.allowedViews.includes("prose")) return false;
    if (policy.autoProseOnReady && uiExperience === "flow" && (state.directive.mode === "sovereign_signoff" || Boolean(state.finalized))) return true;
    return false;
  }
  function isFlowActive() {
    return Boolean(
      uiExperience === "flow" && !activeHandoffId && state && !state.forceAllFieldsView && state.scene.category === "evidence" && !isProseActive()
    );
  }
  async function triggerDemoSnapCard() {
    if (!state || !demoExtras.enableDemoSnapCard) return;
    const isEnterprise = state.scene.id === "saas" || state.scene.id === "expense";
    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 440;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fdfbf6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#181613";
    ctx.fillRect(0, 0, canvas.width, 16);
    ctx.strokeStyle = "#d6cfc2";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 34, canvas.width - 48, canvas.height - 58);
    ctx.fillStyle = "#181613";
    const bboxes = {};
    if (isEnterprise) {
      ctx.font = 'bold 34px "PingFang SC", sans-serif';
      ctx.fillText("\u661F\u6CB3\u667A\u9020\u79D1\u6280\u6709\u9650\u516C\u53F8", 54, 108);
      ctx.font = '24px "PingFang SC", sans-serif';
      ctx.fillStyle = "#3f3f46";
      ctx.fillText("\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\uFF1A91440300MA5F00000X", 54, 168);
      ctx.fillText("\u6CD5\u5B9A\u4EE3\u8868\u4EBA\uFF1A\u6797\u5C0F\u79BE    \u8054\u7CFB\u4EBA\u624B\u673A\uFF1A13800138000", 54, 224);
      ctx.fillText("\u6CE8\u518C\u5730\u5740\uFF1A\u5E7F\u4E1C\u7701\u6DF1\u5733\u5E02\u5357\u5C71\u533A\u9AD8\u65B0\u5357\u4E00\u905388\u53F7", 54, 280);
      ctx.fillText("\u4F01\u4E1A\u90AE\u7BB1\uFF1Aops@xinghe.example.test", 54, 336);
      bboxes.company_name = [0.06, 0.16, 0.62, 0.12];
      bboxes.credit_code = [0.06, 0.31, 0.84, 0.1];
      bboxes.legal_rep = [0.06, 0.44, 0.38, 0.1];
      bboxes.mobile = [0.46, 0.44, 0.46, 0.1];
    } else {
      ctx.font = 'bold 40px "PingFang SC", sans-serif';
      ctx.fillText("\u6797\u5C0F\u79BE", 54, 108);
      ctx.font = '24px "PingFang SC", sans-serif';
      ctx.fillStyle = "#52525b";
      ctx.fillText("\u8D44\u6DF1\u7814\u53D1\u5DE5\u7A0B\u5E08 \xB7 \u817E\u8BAF\u79D1\u6280\uFF08\u6DF1\u5733\uFF09\u6709\u9650\u516C\u53F8", 54, 156);
      ctx.fillStyle = "#181613";
      ctx.font = '600 26px "PingFang SC", sans-serif';
      ctx.fillText("\u624B\u673A\uFF1A13800138000", 54, 224);
      ctx.fillText("\u90AE\u7BB1\uFF1Alinxiaohe@example.test", 54, 276);
      ctx.fillText("\u5E38\u4F4F\u5730\u5740\uFF1A\u5E7F\u4E1C\u7701\u73E0\u6D77\u5E02\u9999\u6D32\u533A\u534E\u53D1\u65B0\u57CE", 54, 328);
      ctx.fillText("\u5165\u804C\u5E74\u4EFD\uFF1A2021", 54, 380);
      bboxes.full_name = [0.06, 0.15, 0.28, 0.13];
      bboxes.company = [0.06, 0.29, 0.86, 0.1];
      bboxes.mobile = [0.06, 0.44, 0.56, 0.11];
      bboxes.email = [0.06, 0.56, 0.72, 0.11];
      bboxes.address = [0.06, 0.68, 0.86, 0.11];
      bboxes.work_start_time = [0.06, 0.8, 0.4, 0.11];
    }
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    const fileName = isEnterprise ? "\u6A21\u62DF\u8425\u4E1A\u6267\u7167.png" : "\u6797\u5C0F\u79BE-\u540D\u7247.png";
    const file = new File([blob], fileName, { type: "image/png" });
    await ingestFiles([file], bboxes);
  }
  async function startScene(sceneId) {
    busyLabel = "";
    isEnriching = false;
    factsExpanded = false;
    editingKey = null;
    microDrawerOpen = false;
    ledgerExpanded = false;
    smsHintCode = "";
    activeSheet = null;
    smartPasteSuggestion = null;
    selectedChapterId = null;
    activeTrayKey = null;
    vaultSelection = /* @__PURE__ */ new Map();
    vaultApplying = false;
    vaultSavedJustNow = 0;
    relaySimGrantId = null;
    relaySimView = null;
    relaySimValues = {};
    relaySimBusy = false;
    lastUtterance = "";
    mobileTurns = [];
    snapThumbnails = [];
    if (recording) stopVoiceRecord(true);
    shouldScrollMobileStream = false;
    recentTouchedKeys = /* @__PURE__ */ new Set();
    justSettledKeys = /* @__PURE__ */ new Set();
    prevRenderMeta = {
      sceneId: "",
      mode: "",
      activeChapId: "",
      settledCount: 0,
      completedChapIds: /* @__PURE__ */ new Set(),
      hypKeys: /* @__PURE__ */ new Set(),
      turnCount: 0,
      sheetType: "",
      trayKey: "",
      whisperSig: "",
      composerMode: mobileComposerMode,
      recording: false
    };
    lastTimings = null;
    pipeline = createIdlePipeline();
    stopPipelineTicker();
    dirtyInputs.clear();
    if (dynamicSchema && transport.startSchema) {
      state = await transport.startSchema({
        schema: dynamicSchema,
        meta: dynamicMeta,
        dataHubFormKey: dynamicDataHubFormKey
      });
    } else {
      state = await transport.start(sceneId);
    }
    render();
  }
  async function loadDynamicSchema(rawNextSchema, meta, dataHubFormKey) {
    const nextSchema = ensureFormSchema(rawNextSchema);
    dynamicSchema = nextSchema;
    dynamicMeta = meta;
    dynamicDataHubFormKey = dataHubFormKey;
    if (!transport.startSchema) {
      transport = createLocalCognitiveTransport({
        schema: nextSchema,
        meta,
        providers: options.providers,
        extractionAdapter: options.extractionAdapter
      });
    }
    await startScene(meta?.id || nextSchema.storageKey || "dynamic_schema");
  }
  async function refreshState() {
    if (!state || !transport.refresh) return;
    try {
      state = await transport.refresh(state.sessionId);
      render();
    } catch {
    }
  }
  async function loadHandoff(grantId) {
    if (!transport.getHandoff) {
      handoffError = "\u5F53\u524D\u5D4C\u5165\u6A21\u5F0F\u672A\u914D\u7F6E\u534F\u4F5C\u63A5\u68D2\u670D\u52A1";
      render();
      return;
    }
    try {
      const res = await transport.getHandoff(grantId);
      handoffView = res.view;
      handoffDone = res.view.grant.status === "completed";
      handoffValues = {};
      for (const f of res.view.fields) {
        if (f.currentValue !== void 0) handoffValues[f.key] = f.currentValue;
      }
      handoffError = "";
    } catch (e) {
      handoffError = e?.message || "\u534F\u4F5C\u94FE\u63A5\u65E0\u6548\u6216\u5DF2\u8FC7\u671F";
    }
    render();
  }
  async function flushDirtyInputs() {
    if (dirtyInputs.size === 0 || !state) return;
    const entries = [...dirtyInputs.entries()];
    dirtyInputs.clear();
    for (const [k, v] of entries) {
      state = await transport.edit(state.sessionId, k, v);
    }
  }
  function formatClock(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1e3));
    const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const ss = String(totalSec % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }
  function formatSec(ms) {
    return `${Math.max(0.1, ms / 1e3).toFixed(1)}s`;
  }
  function stopPipelineTicker() {
    if (pipelineTickTimer) {
      clearInterval(pipelineTickTimer);
      pipelineTickTimer = null;
    }
  }
  function startPipelineTicker() {
    stopPipelineTicker();
    pipelineTickTimer = setInterval(() => {
      if (!pipeline.active) return stopPipelineTicker();
      const el = host.querySelector('[data-el="pipeActiveTime"]');
      if (el && pipeline.activeStepStartedAt > 0) {
        el.textContent = formatSec(Date.now() - pipeline.activeStepStartedAt);
      }
    }, 100);
  }
  function syncLiveVoiceTextDom() {
    const nodes = host.querySelectorAll('[data-el="voiceLiveText"]');
    nodes.forEach((node) => {
      if (voiceLiveText) {
        node.classList.remove("placeholder", "empty");
        node.innerHTML = `${esc(voiceLiveText)}<span class="live-caret"></span>`;
      } else {
        node.classList.add(node.classList.contains("m-voice-hud-live") ? "empty" : "placeholder");
        node.innerHTML = '\u8BF7\u76F4\u63A5\u81EA\u7136\u8BF4\u8BDD\uFF0C\u8BC6\u522B\u6587\u5B57\u4F1A\u5B9E\u65F6\u663E\u793A\u5728\u8FD9\u91CC\u2026<span class="live-caret"></span>';
      }
    });
  }
  function renderVoiceCapsuleHtml() {
    if (!recording) return "";
    const bars = Array.from({ length: 14 }, () => "<i></i>").join("");
    const silentTooLong = Date.now() - voiceLastSoundAt > 2800 && !voiceLiveText;
    const statusText = silentTooLong ? "\u672A\u68C0\u6D4B\u5230\u4EBA\u58F0\uFF0C\u8BF7\u9760\u8FD1\u9EA6\u514B\u98CE" : voiceLiveText ? "\u6B63\u5728\u5B9E\u65F6\u8F6C\u5199\u2026" : "\u6B63\u5728\u8046\u542C\u2026";
    return `<div class="voice-capsule" data-el="voiceCapsule"><div class="voice-capsule-head"><div class="voice-capsule-left"><span class="live-dot"></span><span class="live-clock" data-el="voiceClock">${formatClock(Date.now() - voiceStartAt)}</span><span class="live-wave" data-el="voiceWave">${bars}</span><span class="live-status-tag${silentTooLong ? " warn" : ""}" data-el="voiceStatusTag">${statusText}</span></div><div class="voice-capsule-actions"><button type="button" class="voice-cap-cancel" data-action="cancel-voice">\u53D6\u6D88</button><button type="button" class="voice-cap-done" data-action="finish-voice">\u5B8C\u6210\u5E76\u6574\u7406 \u2191</button></div></div><div class="live-transcript${voiceLiveText ? "" : " placeholder"}" data-el="voiceLiveText">` + (voiceLiveText ? `${esc(voiceLiveText)}<span class="live-caret"></span>` : '\u8BF7\u76F4\u63A5\u81EA\u7136\u8BF4\u8BDD\uFF0C\u8BC6\u522B\u6587\u5B57\u4F1A\u5B9E\u65F6\u663E\u793A\u5728\u8FD9\u91CC\u2026<span class="live-caret"></span>') + "</div></div>";
  }
  function renderPipelineStripHtml() {
    if (!pipeline.active) {
      return busyLabel ? `<div class="busy-overlay"><span class="spinner"></span>${esc(busyLabel)}</div>` : "";
    }
    const elapsedNow = pipeline.activeStepStartedAt ? formatSec(Date.now() - pipeline.activeStepStartedAt) : "0.1s";
    const stepHtml = (label, st, ms) => {
      if (st === "done") {
        return `<span class="pipe-step done">\u2713 ${label}${ms !== null ? ` ${formatSec(ms)}` : ""}</span>`;
      }
      if (st === "running") {
        return `<span class="pipe-step active"><span class="spinner" style="width:11px;height:11px;border-width:1.8px;"></span>${label} <span data-el="pipeActiveTime">${elapsedNow}</span></span>`;
      }
      return `<span class="pipe-step">\u25CB ${label}</span>`;
    };
    const isEn = isEnglishScene(state);
    const parts = [];
    if (pipeline.fromVoice) {
      parts.push(stepHtml(isEn ? "ASR" : "\u8BED\u97F3\u8F6C\u5199", pipeline.asrState, pipeline.asrMs));
      parts.push('<span class="pipe-arrow">\u2192</span>');
    }
    parts.push(stepHtml(isEn ? "Wave 0/1 Extract" : "\u5206\u6CE2\u62BD\u53D6", pipeline.ingestState, pipeline.ingestMs));
    if (pipeline.enrichState !== "idle") {
      parts.push('<span class="pipe-arrow">\u2192</span>');
      parts.push(stepHtml(isEn ? "Enrich" : "\u5173\u8054\u8865\u5168", pipeline.enrichState, pipeline.enrichMs));
    }
    return `<div class="pipeline-strip" data-el="pipelineStrip"><div class="pipeline-steps">${parts.join("")}</div>` + (pipeline.transcript ? `<div class="pipe-quote">\u201C${esc(pipeline.transcript.slice(0, 120))}${pipeline.transcript.length > 120 ? "\u2026" : ""}\u201D</div>` : "") + "</div>";
  }
  function renderTimingReceiptHtml() {
    if (!lastTimings || pipeline.active || recording) return "";
    const segs = [];
    if (typeof lastTimings.asrMs === "number") segs.push(`\u8BED\u97F3 <strong>${formatSec(lastTimings.asrMs)}</strong>`);
    if (typeof lastTimings.ingestMs === "number") segs.push(`\u6574\u7406 <strong>${formatSec(lastTimings.ingestMs)}</strong>`);
    if (typeof lastTimings.enrichMs === "number") segs.push(`\u8865\u5168 <strong>${formatSec(lastTimings.enrichMs)}</strong>`);
    if (segs.length === 0) return "";
    return `<span class="timing-receipt" data-el="timingReceipt">\u26A1 ${segs.join(" \xB7 ")}</span>`;
  }
  async function triggerWave2Enrichment() {
    if (!state || !state.directive?.enrichmentRequests?.length) return;
    isEnriching = true;
    const t0 = Date.now();
    const prevSnap = snapshotFieldStates(state);
    if (pipeline.active) {
      pipeline.enrichState = "running";
      pipeline.activeStepStartedAt = t0;
      startPipelineTicker();
    }
    render();
    try {
      state = await transport.enrich(state.sessionId);
      captureStateDiff(prevSnap, state, { resetChapter: true });
      const ms = state.timings?.enrichMs ?? Date.now() - t0;
      lastTimings = { ...lastTimings || {}, enrichMs: ms };
      if (pipeline.active) {
        pipeline.enrichState = "done";
        pipeline.enrichMs = ms;
      }
    } catch {
    } finally {
      isEnriching = false;
      pipeline = createIdlePipeline();
      stopPipelineTicker();
      render();
    }
  }
  async function ingestText(text, summary, opts = {}) {
    const clean = String(text || "").trim();
    if (!clean || !state) return;
    const t0 = Date.now();
    const baseSnap = snapshotFieldStates(state);
    lastUtterance = clean;
    mobileTurns.push({ kind: "user", text: clean });
    if (mobileTurns.length > 8) mobileTurns = mobileTurns.slice(-8);
    shouldScrollMobileStream = true;
    recentTouchedKeys = /* @__PURE__ */ new Set();
    selectedChapterId = null;
    busyLabel = "\u6B63\u5728\u6574\u7406\u4F60\u63D0\u4F9B\u7684\u4FE1\u606F\u5E76\u63A8\u6F14\u5173\u8054\u9879\u2026";
    pipeline = {
      active: true,
      fromVoice: Boolean(opts.fromVoice),
      transcript: clean,
      asrState: opts.fromVoice ? "done" : "idle",
      asrMs: typeof opts.asrMs === "number" ? opts.asrMs : null,
      ingestState: "running",
      ingestMs: null,
      enrichState: "idle",
      enrichMs: null,
      activeStepStartedAt: t0
    };
    startPipelineTicker();
    render();
    if (transport.ingestStream) {
      let streamHandledWave2 = false;
      try {
        await transport.ingestStream(
          {
            sessionId: state.sessionId,
            kind: "utterance",
            text: clean,
            summary: summary || "\u53E3\u8FF0/\u6587\u672C"
          },
          (frame) => {
            if (frame.state) {
              const prevFrameSnap = snapshotFieldStates(state);
              state = frame.state;
              captureStateDiff(prevFrameSnap, state, { resetChapter: true });
              captureStateDiff(baseSnap, state, { resetChapter: false });
            }
            options.onProgressFrame?.(frame);
            if (frame.stage === "wave0") {
              microDrawerOpen = false;
              busyLabel = "";
              render();
            } else if (frame.stage === "llm_field") {
              render();
            } else if (frame.stage === "wave1") {
              const ingestMs = frame.state?.timings?.ingestMs ?? frame.elapsedMs ?? Date.now() - t0;
              lastTimings = {
                ...typeof opts.asrMs === "number" ? { asrMs: opts.asrMs } : {},
                ingestMs
              };
              pipeline.ingestState = "done";
              pipeline.ingestMs = ingestMs;
              microDrawerOpen = false;
              if (state?.directive?.enrichmentRequests?.length) {
                isEnriching = true;
                pipeline.enrichState = "running";
                pipeline.activeStepStartedAt = Date.now();
              }
              render();
            } else if (frame.stage === "wave2") {
              streamHandledWave2 = true;
              isEnriching = false;
              const enrichMs = frame.state?.timings?.enrichMs ?? frame.elapsedMs ?? 0;
              lastTimings = { ...lastTimings || {}, enrichMs };
              pipeline.enrichState = "done";
              pipeline.enrichMs = enrichMs;
              render();
            }
          }
        );
      } catch (e) {
        showToast(e?.message || "\u6574\u7406\u5931\u8D25");
      } finally {
        busyLabel = "";
        isEnriching = false;
        pipeline = createIdlePipeline();
        stopPipelineTicker();
        render();
      }
      if (!streamHandledWave2 && state?.directive?.enrichmentRequests?.length) {
        triggerWave2Enrichment();
      }
      return;
    }
    let hasWave2 = false;
    try {
      state = await transport.ingest({
        sessionId: state.sessionId,
        kind: "utterance",
        text: clean,
        summary: summary || "\u53E3\u8FF0/\u6587\u672C"
      });
      captureStateDiff(baseSnap, state, { resetChapter: true });
      const ingestMs = state.timings?.ingestMs ?? Date.now() - t0;
      lastTimings = {
        ...typeof opts.asrMs === "number" ? { asrMs: opts.asrMs } : {},
        ingestMs
      };
      pipeline.ingestState = "done";
      pipeline.ingestMs = ingestMs;
      microDrawerOpen = false;
      hasWave2 = Boolean(state?.directive?.enrichmentRequests?.length);
      if (hasWave2) {
        pipeline.enrichState = "running";
        pipeline.activeStepStartedAt = Date.now();
      }
    } catch (e) {
      showToast(e?.message || "\u6574\u7406\u5931\u8D25");
      pipeline = createIdlePipeline();
      stopPipelineTicker();
    } finally {
      busyLabel = "";
      if (!hasWave2) {
        pipeline = createIdlePipeline();
        stopPipelineTicker();
      }
      render();
    }
    if (hasWave2) {
      triggerWave2Enrichment();
    }
  }
  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("\u8BFB\u53D6\u56FE\u7247\u5931\u8D25"));
      reader.readAsDataURL(file);
    });
  }
  async function ingestFiles(fileList, bboxes) {
    const files = Array.from(fileList || []).filter(Boolean);
    if (files.length === 0 || !state) return;
    const baseSnap = snapshotFieldStates(state);
    mobileTurns.push({
      kind: "media",
      text: files.length > 1 ? `\u5DF2\u4E0A\u4F20 ${files.length} \u4EFD\u6750\u6599` : `${files[0]?.name || "\u4E0A\u4F20\u56FE\u7247"}`
    });
    if (mobileTurns.length > 8) mobileTurns = mobileTurns.slice(-8);
    shouldScrollMobileStream = true;
    recentTouchedKeys = /* @__PURE__ */ new Set();
    selectedChapterId = null;
    try {
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx];
        busyLabel = files.length > 1 ? `\u6B63\u5728\u4F9D\u6B21\u8BC6\u522B\u7B2C ${idx + 1}/${files.length} \u4EFD\u6750\u6599\uFF08${file.name || "\u56FE\u7247"}\uFF09\u2026` : "\u6B63\u5728\u8BC6\u522B\u56FE\u7247\u5185\u5BB9\u5E76\u81EA\u52A8\u5173\u8054\u9644\u4EF6\u2026";
        render();
        const dataUrl = await readFileAsDataUrl(file);
        if (dataUrl.startsWith("data:image/")) {
          snapThumbnails.push({ name: file.name || "\u5DF2\u62CD\u6750\u6599.png", dataUrl, bboxes });
          if (snapThumbnails.length > 6) snapThumbnails = snapThumbnails.slice(-6);
        }
        state = await transport.ingest({
          sessionId: state.sessionId,
          kind: "image",
          imageBase64: dataUrl,
          fileName: file.name || "\u4E0A\u4F20\u56FE\u7247.png",
          mimeType: file.type || "image/png",
          summary: file.name || "\u4E0A\u4F20\u56FE\u7247"
        });
        captureStateDiff(baseSnap, state, { resetChapter: true });
        microDrawerOpen = false;
      }
      showToast(files.length > 1 ? `\u5DF2\u6279\u91CF\u8BC6\u522B ${files.length} \u4EFD\u6750\u6599\u5E76\u81EA\u52A8\u5F52\u6863` : "\u5DF2\u8BC6\u522B\u6750\u6599\u5E76\u81EA\u52A8\u5173\u8054\u9644\u4EF6");
    } catch (e) {
      showToast(e?.message || "\u56FE\u7247\u8BC6\u522B\u5931\u8D25");
    } finally {
      busyLabel = "";
      render();
    }
    if (state?.directive?.enrichmentRequests?.length) {
      triggerWave2Enrichment();
    }
  }
  async function applyProfileRecall() {
    if (!state) return;
    const prevSnap = snapshotFieldStates(state);
    try {
      const res = await transport.recall(state.sessionId);
      state = res;
      captureStateDiff(prevSnap, state, { resetChapter: true });
      showToast((res.appliedCount || 0) > 0 ? `\u5DF2\u4ECE\u672C\u673A\u6863\u6848\u4E00\u952E\u5E26\u5165 ${res.appliedCount} \u9879` : "\u6682\u65E0\u53EF\u5E26\u5165\u7684\u65B0\u5B57\u6BB5");
      render();
      if (state?.directive?.enrichmentRequests?.length) triggerWave2Enrichment();
    } catch (e) {
      showToast(e?.message || "\u5E26\u5165\u5931\u8D25");
    }
  }
  async function confirmHypotheses(keys) {
    if (!state) return;
    await flushDirtyInputs();
    const prevSnap = snapshotFieldStates(state);
    try {
      state = await transport.confirmHypotheses(state.sessionId, keys);
      captureStateDiff(prevSnap, state, { resetChapter: false });
      editingKey = null;
      activeTrayKey = null;
      render();
    } catch (e) {
      showToast(e?.message || "\u786E\u8BA4\u5931\u8D25");
    }
  }
  async function rejectHypotheses(keys) {
    if (!state) return;
    try {
      state = await transport.rejectHypotheses(state.sessionId, keys);
      editingKey = null;
      render();
    } catch (e) {
      showToast(e?.message || "\u64A4\u9500\u5931\u8D25");
    }
  }
  async function resolveConflict(key, value) {
    if (!state) return;
    const prevSnap = snapshotFieldStates(state);
    try {
      state = await transport.resolveConflict(state.sessionId, key, value);
      captureStateDiff(prevSnap, state, { resetChapter: false });
      showToast("\u5DF2\u91C7\u7EB3\u4F60\u9009\u5B9A\u7684\u5185\u5BB9");
      render();
    } catch (e) {
      showToast(e?.message || "\u88C1\u51B3\u5931\u8D25");
    }
  }
  async function editField(key, value, opts = {}) {
    if (!state) return;
    dirtyInputs.delete(key);
    const prevSnap = snapshotFieldStates(state);
    const wasInTray = activeTrayKey === key;
    try {
      state = await transport.edit(state.sessionId, key, value);
      captureStateDiff(prevSnap, state, { resetChapter: false });
      editingKey = null;
      if (activeSheet && activeSheet.type === "edit" && !opts.keepSheet) activeSheet = null;
      if (wasInTray && !opts.keepSheet) {
        if (opts.autoAdvanceTray && policy.continuousTrayAdvance && state.directive.mode !== "sovereign_signoff" && !state.finalized) {
          const doc = buildProseDoc(state, null);
          const nextSlot = findNextUnfilledSlot(doc, state, key);
          activeTrayKey = nextSlot ? nextSlot.key : null;
        } else {
          activeTrayKey = null;
        }
      }
      render();
      if (activeTrayKey && wasInTray) {
        const nextInp = host.querySelector('[data-el="proseTray"] [data-role="text-field"]');
        if (nextInp) {
          nextInp.focus();
          if (typeof nextInp.setSelectionRange === "function") {
            const len = nextInp.value.length;
            nextInp.setSelectionRange(len, len);
          }
        }
      }
      if (state?.directive?.enrichmentRequests?.length && !isEnriching) {
        triggerWave2Enrichment();
      }
    } catch (e) {
      showToast(e?.message || "\u4FDD\u5B58\u5931\u8D25");
    }
  }
  async function toggleAllFieldsView(force) {
    if (!state) return;
    await flushDirtyInputs();
    state = await transport.toggleMode(state.sessionId, force);
    render();
  }
  async function finalizeForm(confirmPending = false) {
    if (!state) return;
    await flushDirtyInputs();
    try {
      state = await transport.finalize(state.sessionId, confirmPending);
      if (state.finalizeBlockedReason) {
        if (!isEmbedded && isMobileUi() && state.directive.mode === "sovereign_signoff" && !areSovereignFieldsComplete(state)) {
          activeSheet = { type: "signoff" };
        }
        showToast(state.finalizeBlockedReason);
      } else {
        activeSheet = null;
        triggerHaptic(18);
        showToast(state.scene.issuedTitle);
        if (state.finalized && options.onComplete) {
          try {
            options.onComplete(state.finalized);
          } catch {
          }
        }
      }
      render();
    } catch (e) {
      showToast(e?.message || "\u63D0\u4EA4\u5931\u8D25");
    }
  }
  async function clearSavedProfile() {
    if (!state) return;
    state = await transport.clearProfile(state.sessionId);
    showToast("\u5DF2\u6E05\u9664\u672C\u673A\u8BED\u4E49\u6863\u6848");
    render();
  }
  async function createHandoffGrant() {
    if (!state || !transport.createHandoff) return;
    const keys = [...delegateSelectedKeys];
    if (keys.length === 0) {
      showToast("\u8BF7\u81F3\u5C11\u52FE\u9009 1 \u4E2A\u9700\u8981\u540C\u4E8B\u534F\u52A9\u7684\u680F\u4F4D");
      return;
    }
    try {
      const res = await transport.createHandoff({
        sessionId: state.sessionId,
        allowedKeys: keys,
        assigneeHint: delegateRole.trim() || "\u534F\u4F5C\u540C\u4E8B",
        note: delegateNote.trim() || void 0
      });
      state = res.state;
      activeSheet = null;
      showToast("\u5DF2\u751F\u6210\u53D7\u9650\u534F\u4F5C\u94FE\u63A5\uFF08\u5176\u4F59\u9690\u79C1\u5DF2\u81EA\u52A8\u9694\u79BB\uFF09");
      render();
    } catch (e) {
      showToast(e?.message || "\u751F\u6210\u534F\u4F5C\u94FE\u63A5\u5931\u8D25");
    }
  }
  async function submitColleagueHandoff() {
    if (!handoffView || !transport.submitHandoff) return;
    try {
      const res = await transport.submitHandoff({
        grantId: handoffView.grant.grantId,
        values: handoffValues,
        actorLabel: handoffView.grant.assigneeHint || "\u534F\u4F5C\u540C\u4E8B"
      });
      if (!res.ok) {
        showToast(res.reason || "\u8BF7\u81F3\u5C11\u586B\u5199 1 \u9879\u53D7\u9080\u4FE1\u606F");
        return;
      }
      handoffDone = true;
      if (res.view) handoffView = res.view;
      try {
        localStorage.setItem(
          "apf_cip_handoff_sync",
          JSON.stringify({ grantId: handoffView.grant.grantId, ts: Date.now() })
        );
      } catch {
      }
      showToast("\u5DF2\u5B89\u5168\u63D0\u4EA4\u5E76\u56DE\u6D41\u81F3\u53D1\u8D77\u4EBA");
      render();
    } catch (e) {
      showToast(e?.message || "\u63D0\u4EA4\u5931\u8D25");
    }
  }
  function getCurrentVaultSnapshot() {
    return resolveVaultSnapshot(effectiveVaultProvider, { allowDemoSeed: Boolean(demoExtras.enableDemoVault) });
  }
  function openVaultConsentSheet() {
    if (!state) return;
    const plan = matchVaultToState(state, getCurrentVaultSnapshot());
    if (!plan || plan.matched.length === 0) {
      showToast("\u5F53\u524D\u6682\u65E0\u53EF\u81EA\u52A8\u9884\u586B\u7684\u8D44\u6599");
      return;
    }
    vaultSelection = new Map(plan.matched.map((m) => [m.fieldKey, m.selected]));
    activeTrayKey = null;
    activeSheet = { type: "vault" };
    render();
  }
  async function applyVaultConsent() {
    if (!state || vaultApplying) return;
    const plan = matchVaultToState(state, getCurrentVaultSnapshot(), vaultSelection);
    if (!plan) return;
    const chosen = plan.matched.filter((m) => m.selected);
    if (chosen.length === 0) {
      showToast("\u8BF7\u81F3\u5C11\u52FE\u9009 1 \u9879\u8981\u586B\u5165\u7684\u8D44\u6599");
      return;
    }
    vaultApplying = true;
    render();
    const baseSnap = snapshotFieldStates(state);
    try {
      const ordered = [...chosen].sort((a, b) => {
        if (a.fieldKey === "work_status") return -1;
        if (b.fieldKey === "work_status") return 1;
        return 0;
      });
      for (const item of ordered) {
        if (!state) break;
        state = await transport.edit(state.sessionId, item.fieldKey, item.resolvedValue);
      }
      captureStateDiff(baseSnap, state, { resetChapter: true });
      activeSheet = null;
      const remain = state?.directive?.missingExceptions?.length ?? 0;
      showToast(
        remain > 0 ? `\u5DF2\u6388\u6743\u9884\u586B ${ordered.length} \u9879\uFF0C\u4EC5\u5269 ${remain} \u9879\u5DEE\u91CF` : `\u5DF2\u6388\u6743\u9884\u586B ${ordered.length} \u9879\uFF0C\u5168\u90E8\u4FE1\u606F\u5DF2\u5C31\u4F4D`
      );
    } catch (e) {
      showToast(e?.message || "\u6388\u6743\u586B\u5165\u5931\u8D25");
    } finally {
      vaultApplying = false;
      render();
    }
  }
  function saveCurrentToLocalVault() {
    if (!state) return;
    const count = saveStateToVaultProvider(state, effectiveVaultProvider);
    if (count > 0) {
      vaultSavedJustNow = count;
      showToast(`\u5DF2\u5C06 ${count} \u9879\u5E38\u7528\u8D44\u6599\u5B58\u5165\u672C\u673A\u8D44\u6599\u888B`);
      render();
    } else {
      showToast("\u6682\u65E0\u53EF\u4FDD\u5B58\u7684\u57FA\u7840\u8D44\u6599");
    }
  }
  function openParagraphRelay(keys, role) {
    if (!state) return;
    const missingSet = new Set((state.directive.missingExceptions || []).map((m) => m.key));
    const validKeys = keys.filter((k) => missingSet.has(k));
    delegateSelectedKeys = new Set(validKeys.length > 0 ? validKeys : keys);
    delegateRole = role || "\u7D27\u6025\u8054\u7CFB\u4EBA";
    delegateNote = "";
    activeTrayKey = null;
    activeSheet = { type: "handoff" };
    render();
  }
  async function openRelaySimulator(grantId) {
    if (!transport.getHandoff) {
      showToast("\u5F53\u524D\u73AF\u5883\u672A\u542F\u7528\u534F\u4F5C\u56DE\u6D41\u670D\u52A1");
      return;
    }
    relaySimGrantId = grantId;
    relaySimView = null;
    relaySimValues = {};
    relaySimBusy = true;
    activeTrayKey = null;
    activeSheet = { type: "relay_sim" };
    render();
    try {
      const res = await transport.getHandoff(grantId);
      relaySimView = res.view;
      for (const f of res.view.fields) {
        if (f.currentValue !== void 0) relaySimValues[f.key] = f.currentValue;
      }
    } catch (e) {
      showToast(e?.message || "\u6253\u5F00\u63A5\u529B\u5FAE\u5361\u5931\u8D25");
      activeSheet = null;
    } finally {
      relaySimBusy = false;
      render();
    }
  }
  function fillRelaySampleValues() {
    if (!relaySimView) return;
    for (const f of relaySimView.fields) {
      if (f.key === "contact_type") relaySimValues[f.key] = "10201";
      else if (f.key === "contact_name") relaySimValues[f.key] = "\u6797\u82B3";
      else if (f.key === "contact_mobile" || f.key === "contact_phone") relaySimValues[f.key] = "13700137000";
      else if (f.key === "spouse_company") relaySimValues[f.key] = "\u661F\u6CB3\u8BBE\u8BA1\u4E8B\u52A1\u6240";
      else if (f.key === "company") relaySimValues[f.key] = "\u817E\u8BAF\u79D1\u6280\uFF08\u6DF1\u5733\uFF09\u6709\u9650\u516C\u53F8";
      else if (f.key === "indiv_emp_type") relaySimValues[f.key] = "40";
      else if (f.key === "work_start_time") relaySimValues[f.key] = "2021";
      else if (f.key === "company_address") relaySimValues[f.key] = "\u5E7F\u4E1C\u7701\u6DF1\u5733\u5E02\u5357\u5C71\u533A\u6D77\u5929\u4E8C\u8DEF33\u53F7";
      else if (Array.isArray(f.options) && f.options.length > 0) relaySimValues[f.key] = f.options[0].code;
      else relaySimValues[f.key] = "\u5DF2\u6838\u5B9E\u586B\u5199";
    }
    render();
  }
  async function submitRelaySimulator() {
    if (!state || !relaySimView || !relaySimGrantId || !transport.submitHandoff || relaySimBusy) return;
    relaySimBusy = true;
    render();
    const baseSnap = snapshotFieldStates(state);
    try {
      const res = await transport.submitHandoff({
        grantId: relaySimGrantId,
        values: relaySimValues,
        actorLabel: relaySimView.grant.assigneeHint || "\u53D7\u9080\u534F\u4F5C\u4EBA"
      });
      if (!res.ok) {
        showToast(res.reason || "\u8BF7\u5148\u586B\u5199\u53D7\u9080\u4FE1\u606F");
        return;
      }
      activeSheet = null;
      relaySimGrantId = null;
      relaySimView = null;
      if (transport.refresh) {
        state = await transport.refresh(state.sessionId);
        captureStateDiff(baseSnap, state, { resetChapter: false });
      }
      showToast("\u534F\u4F5C\u4EBA\u5DF2\u63D0\u4EA4\uFF0C\u76F8\u5173\u6BB5\u843D\u5DF2\u539F\u5730\u843D\u58A8");
    } catch (e) {
      showToast(e?.message || "\u63D0\u4EA4\u56DE\u6D41\u5931\u8D25");
    } finally {
      relaySimBusy = false;
      render();
    }
  }
  function renderVaultEntryBanner() {
    if (!state || state.finalized || !policy.capabilities.vault) return "";
    const plan = matchVaultToState(state, getCurrentVaultSnapshot());
    if (!plan || plan.matched.length === 0) return "";
    const hasEvidence = (state.directive.evidenceList || []).length > 0;
    if (hasEvidence || (state.directive.pendingHypotheses || []).length > 0) return "";
    if (plan.alreadySettled > 0 && plan.sourceKind !== "host_account") return "";
    const deltaDesc = plan.deltaLabels.length > 0 ? `\u4EC5\u5269 ${plan.deltaLabels.slice(0, 2).join("\u3001")}${plan.deltaLabels.length > 2 ? ` \u7B49 ${plan.deltaLabels.length} \u9879` : ""}\u5F85\u8865` : "\u53EF\u4E00\u6B21\u6027\u8865\u9F50\u5168\u90E8\u57FA\u7840\u9879";
    const isHost = plan.sourceKind === "host_account";
    const isDemo = plan.sourceKind === "demo_seed";
    const title = isHost ? `${plan.ownerLabel} \xB7 \u53EF\u4E00\u952E\u9884\u586B ${plan.matched.length} \u9879` : isDemo ? `\u4F53\u9A8C\u8D44\u6599\u888B \xB7 1 \u79D2\u6388\u6743\u586B ${plan.matched.length} \u9879` : `${plan.ownerLabel} \xB7 \u53EF\u79D2\u586B ${plan.matched.length} \u9879`;
    const sub = isHost ? `\u5DF2\u5BF9\u63A5\u5F53\u524D\u767B\u5F55\u8D26\u53F7\uFF0C\u6388\u6743\u540E${deltaDesc}` : `\u6388\u6743\u540E${deltaDesc} \xB7 \u4EC5\u7559\u672C\u673A`;
    const renderDefault = () => `<button type="button" class="vault-entry-card" data-action="open-vault-sheet" data-el="vaultEntryCard"><div class="vault-entry-left"><span class="vault-icon-badge">${uiIcon(isHost ? "shield" : "vault", { size: 18 })}</span><div style="min-width:0;"><div class="vault-entry-title">${esc(title)}</div><div class="vault-entry-sub">${esc(sub)}</div></div></div><span class="vault-entry-cta">\u6388\u6743 ${uiIcon("arrowRight", { size: 12 })}</span></button>`;
    if (slotRenderers.renderVaultBanner) {
      const custom = slotRenderers.renderVaultBanner(plan, {
        state,
        requestRender: () => render(),
        renderDefault
      });
      if (custom !== null && custom !== void 0) return custom;
    }
    return renderDefault();
  }
  function renderVaultConsentBody() {
    if (!state) return "";
    const plan = matchVaultToState(state, getCurrentVaultSnapshot(), vaultSelection);
    if (!plan) return "";
    const selectedCount = plan.matched.filter((m) => m.selected).length;
    const deltaHtml = plan.deltaLabels.length > 0 ? `\u6388\u6743\u540E\u672C\u8868\u4EC5\u5269 <strong>${plan.deltaLabels.length} \u9879\u5DEE\u91CF</strong>\uFF1A${esc(plan.deltaLabels.slice(0, 4).join("\u3001"))}${plan.deltaLabels.length > 4 ? " \u7B49" : ""}` : "\u6388\u6743\u540E\u5168\u90E8\u5FC5\u586B\u9879\u5373\u53EF\u9F50\u5907\uFF0C\u76F4\u63A5\u6838\u5BF9\u7B7E\u5B57";
    const shieldCopy = plan.sourceKind === "host_account" ? `\u5DF2\u63A5\u5165\u5BBF\u4E3B\u8D26\u53F7\u8D44\u6599\uFF08${plan.ownerLabel}\uFF09\uFF0C\u6309\u672C\u6B21\u52FE\u9009\u8303\u56F4\u5B89\u5168\u5199\u5165\uFF0C\u654F\u611F\u5B57\u6BB5\u53EF\u968F\u65F6\u53D6\u6D88\u3002` : plan.sourceKind === "demo_seed" ? "\u6F14\u793A\u4F53\u9A8C\u8D44\u6599\u888B\uFF08\u6797\u5C0F\u79BE\u793A\u4F8B\uFF09\uFF1A\u751F\u4EA7\u73AF\u5883\u5C06\u63A5\u5165\u5BBF\u4E3B\u8D26\u53F7\u6216\u4F60\u7684\u672C\u673A\u5DF2\u5B58\u8D44\u6599\uFF0C\u6309\u52FE\u9009\u8303\u56F4\u6388\u6743\u5199\u5165\u3002" : "\u4F60\u7684\u672C\u673A\u9690\u79C1\u8D44\u6599\u888B\uFF1A\u6570\u636E 100% \u7559\u5728\u672C\u673A\u6D4F\u89C8\u5668\uFF0C\u4EC5\u6309\u672C\u6B21\u52FE\u9009\u8303\u56F4\u6388\u6743\u5199\u5165\u5F53\u524D\u8868\u5355\u3002";
    return `<div class="relay-shield-bar">${uiIcon("shield", { size: 16 })}<span>${esc(shieldCopy)}</span></div><div class="vault-diff-list" data-el="vaultDiffList">` + plan.matched.map(
      (m) => `<label class="vault-diff-row${m.selected ? " checked" : ""}"><div style="display:flex;align-items:center;gap:10px;min-width:0;"><input type="checkbox" data-action="toggle-vault-key" data-key="${esc(m.fieldKey)}"${m.selected ? " checked" : ""} /><div style="min-width:0;"><div class="vault-diff-k">${esc(m.label)}</div><div class="vault-diff-v">${esc(showFullPii ? m.displayValue : m.maskedValue)}</div></div></div>` + (m.isPii ? '<span class="micro-src">\u8131\u654F</span>' : "") + "</label>"
    ).join("") + `</div><div class="vault-delta-banner">${deltaHtml}</div><button type="button" class="primary-btn full" data-action="apply-vault-consent" data-el="applyVaultBtn" style="min-height:46px;"${vaultApplying || selectedCount === 0 ? " disabled" : ""}>${vaultApplying ? "\u6B63\u5728\u5199\u5165\u2026" : `\u6388\u6743\u5199\u5165\u5DF2\u9009 ${selectedCount} \u9879 \u2192`}</button>` + (plan.sourceKind === "local_storage" ? '<button type="button" class="ghost-btn subtle" data-action="clear-local-vault" style="min-height:36px;font-size:12px;">\u6E05\u7A7A\u672C\u673A\u8D44\u6599\u888B</button>' : "");
  }
  function renderScanSheetBody() {
    if (!state) return "";
    const d = state.directive;
    const isScanning = Boolean(busyLabel || pipeline.active || isEnriching);
    const docs = d.suggestedArtifacts && d.suggestedArtifacts.length > 0 ? d.suggestedArtifacts : ["\u540D\u7247", "\u8BC1\u4EF6", "\u8425\u4E1A\u6267\u7167 / \u53D1\u7968"];
    const verifiedFromPhoto = state.allGroups.flatMap((g) => g.fields).filter((f) => f.visible && !f.isSovereign && (f.tier === "verified" || Boolean(f.displayValue)));
    const filmstripHtml = snapThumbnails.length > 0 ? '<div class="sn-filmstrip" data-el="snapFilmstrip">' + snapThumbnails.map((th) => `<span class="sn-thumb-chip"><img class="sn-thumb-img" src="${esc(th.dataUrl)}" alt="" /><span>${esc(th.name)}</span></span>`).join("") + "</div>" : "";
    const extractedHtml = snapThumbnails.length > 0 && verifiedFromPhoto.length > 0 ? '<div style="display:flex;flex-direction:column;gap:8px;" data-el="scanExtractedList"><div style="font-size:12px;font-weight:700;color:#44403c;">\u5DF2\u8BC6\u522B\u5E76\u5199\u5165\u4EE5\u4E0B\u5B57\u6BB5\uFF08\u8F7B\u70B9\u4EFB\u4E00\u9879\u5BF9\u7167\u539F\u56FE\u5FAE\u8C03\uFF09\uFF1A</div><div class="sn-kv-grid">' + verifiedFromPhoto.map((f) => {
      const val = showFullPii ? f.displayValue : f.maskedValue;
      const isWide = val.length > 13 || f.key === "email" || f.key === "address" || f.key === "company_address";
      return `<button type="button" class="sn-kv-cell${isWide ? " wide" : ""}" data-action="open-tray" data-key="${esc(f.key)}"><span class="sn-kv-k"><span>${esc(f.label)}</span><span style="opacity:0.75;">\u539F\u56FE\u5BF9\u7167</span></span><span class="sn-kv-v">${esc(val)}</span></button>`;
    }).join("") + "</div></div>" : "";
    return '<section class="sn-viewfinder" data-el="dropZone"><div class="sn-frame-box" data-action="pick-file" data-el="snapViewfinder"><span class="sn-corner tl"></span><span class="sn-corner tr"></span><span class="sn-corner bl"></span><span class="sn-corner br"></span>' + (isScanning ? '<div class="sn-laser" data-el="snapLaser"></div>' : "") + `<div style="color:rgba(247,243,235,0.88);">${isScanning ? uiIcon("sparkles", { size: 26 }) : uiIcon("camera", { size: 26 })}</div><div style="font-size:14.5px;font-weight:700;color:#faf6ee;">${isScanning ? esc(busyLabel || "\u6B63\u5728\u8BC6\u522B\u6750\u6599\u5E76\u5199\u5165\u8868\u5355\u2026") : "\u62CD\u7167\u6216\u6279\u91CF\u9009\u62E9\u8BC1\u4EF6 / \u540D\u7247 / \u53D1\u7968"}</div><div class="sn-doc-chips">` + docs.map((docName) => `<span class="sn-doc-chip">${esc(docName)}</span>`).join("") + `</div></div><div class="sn-shutter-row"><button type="button" class="sn-shutter-btn" data-action="pick-file"${isScanning ? " disabled" : ""}>${uiIcon("camera", { size: 17 })} \u62CD\u7167 / \u6279\u91CF\u9009\u76F8\u518C</button>` + (demoExtras.enableDemoSnapCard ? `<button type="button" class="sn-demo-link" data-action="trigger-demo-snap" data-el="demoSnapBtn"${isScanning ? " disabled" : ""}>${uiIcon("photo", { size: 13 })} \u4F53\u9A8C\u793A\u4F8B\u540D\u7247\u8BC6\u522B</button>` : "") + "</div>" + filmstripHtml + "</section>" + extractedHtml;
  }
  function renderRelaySimulatorBody() {
    if (relaySimBusy && !relaySimView) {
      return '<div style="padding:26px 0;text-align:center;color:var(--muted);"><span class="spinner"></span> \u6B63\u5728\u8F7D\u5165\u534F\u4F5C\u5FAE\u5361\u2026</div>';
    }
    if (!relaySimView) return "";
    const hv = relaySimView;
    const fakeFields = hv.fields.map((f) => ({
      key: f.key,
      label: f.label,
      type: f.type,
      required: f.required,
      visible: true,
      isSovereign: false,
      policy: "extractable",
      placeholder: f.placeholder || "",
      props: f.props || {},
      options: f.options || null,
      value: relaySimValues[f.key],
      displayValue: "",
      maskedValue: "",
      isPii: false,
      errMsg: "",
      tier: "empty",
      sourceTag: "",
      claimReason: ""
    }));
    return `<div class="relay-shield-bar">${uiIcon("shield", { size: 16 })}<span><strong>\u5BF9\u65B9\u89C6\u89D2 \xB7 \u6700\u5C0F\u6743\u9650\u9694\u79BB</strong>\uFF1A\u53D7\u9080\u4EBA\uFF08${esc(hv.grant.assigneeHint || "\u534F\u4F5C\u4EBA")}\uFF09\u4EC5\u53EF\u89C1\u4EE5\u4E0B <strong>${hv.fields.length}</strong> \u9879\uFF0C\u4F60\u7684\u4F4F\u5740\u3001\u5B66\u5386\u3001\u5DE5\u4F5C\u4E0E\u5176\u4F59\u9690\u79C1\u5B8C\u5168\u4E0D\u53EF\u89C1\u3002</span></div><div class="field-stack" style="gap:12px;" data-el="relaySimFields">` + fakeFields.map(
      (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}</label></div>` + renderControlHtml(f, { handoffMode: true }) + "</div>"
    ).join("") + `</div><div style="display:flex;gap:8px;align-items:center;"><button type="button" class="ghost-btn" data-action="fill-relay-sample" data-el="fillRelaySampleBtn" style="min-height:44px;flex-shrink:0;">\u586B\u5165 TA \u7684\u793A\u4F8B</button><button type="button" class="primary-btn full" data-action="submit-relay-sim" data-el="submitRelaySimBtn" style="min-height:44px;"${relaySimBusy ? " disabled" : ""}>${relaySimBusy ? "\u56DE\u6D41\u4E2D\u2026" : "\u63D0\u4EA4\u5E76\u56DE\u6D41\u5230\u4FE1\u7B3A \u2713"}</button></div>`;
  }
  function pickRecorderMimeType() {
    if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return "";
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/ogg",
      "audio/mp4"
    ];
    for (const mime of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(mime)) return mime;
      } catch {
      }
    }
    return "";
  }
  function cleanupVoiceMonitors() {
    if (voiceRafId !== null) {
      cancelAnimationFrame(voiceRafId);
      voiceRafId = null;
    }
    if (voiceClockTimer) {
      clearInterval(voiceClockTimer);
      voiceClockTimer = null;
    }
    if (voiceStreamTimer) {
      clearInterval(voiceStreamTimer);
      voiceStreamTimer = null;
    }
    if (voiceSpeechRec) {
      try {
        voiceSpeechRec.abort();
      } catch {
      }
      voiceSpeechRec = null;
    }
    voiceAnalyser = null;
    if (voiceAudioCtx) {
      try {
        voiceAudioCtx.close();
      } catch {
      }
      voiceAudioCtx = null;
    }
    voiceStreamBusy = false;
  }
  function startVoiceMonitors(stream, actualMime) {
    cleanupVoiceMonitors();
    voiceLiveText = "";
    voiceStartAt = Date.now();
    voiceLastSoundAt = Date.now();
    voiceHasSound = false;
    voiceStreamSentChunks = 0;
    voiceGotLocalStreamText = false;
    try {
      const AudioCtxCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtxCtor) {
        voiceAudioCtx = new AudioCtxCtor();
        const src = voiceAudioCtx.createMediaStreamSource(stream);
        voiceAnalyser = voiceAudioCtx.createAnalyser();
        voiceAnalyser.fftSize = 64;
        voiceAnalyser.smoothingTimeConstant = 0.72;
        src.connect(voiceAnalyser);
        const bins = new Uint8Array(voiceAnalyser.frequencyBinCount);
        const waveTick = () => {
          if (!recording || !voiceAnalyser) {
            voiceRafId = null;
            return;
          }
          voiceAnalyser.getByteFrequencyData(bins);
          let sum = 0;
          for (let i = 0; i < 16 && i < bins.length; i++) sum += bins[i];
          const avg = sum / 16 / 255;
          if (avg > 0.035) {
            voiceLastSoundAt = Date.now();
            voiceHasSound = true;
          }
          const desktopBars = host.querySelectorAll('[data-el="voiceWave"] i');
          if (desktopBars.length > 0) {
            const half = Math.ceil(desktopBars.length / 2);
            desktopBars.forEach((bar, idx) => {
              const mirrorIdx = idx < half ? half - 1 - idx : idx - half;
              const binVal = (bins[Math.min(bins.length - 1, mirrorIdx + 1)] || 0) / 255;
              const h = Math.round(4 + Math.min(1, binVal * 1.45) * 18);
              bar.style.height = `${h}px`;
            });
          }
          const mobBars = host.querySelectorAll(".m-eq i");
          if (mobBars.length > 0) {
            mobBars.forEach((bar, idx) => {
              const binVal = (bins[Math.min(bins.length - 1, idx + 1)] || 0) / 255;
              const h = Math.round(5 + Math.min(1, binVal * 1.5) * 22);
              bar.style.height = `${h}px`;
            });
          }
          const orb = host.querySelector('[data-el="voiceOrbBtn"]');
          if (orb) {
            const sc = (1 + Math.min(0.14, avg * 0.7)).toFixed(3);
            orb.style.transform = `scale(${sc})`;
          }
          voiceRafId = requestAnimationFrame(waveTick);
        };
        voiceRafId = requestAnimationFrame(waveTick);
      }
    } catch {
    }
    voiceClockTimer = setInterval(() => {
      if (!recording) return;
      const elapsed = Date.now() - voiceStartAt;
      host.querySelectorAll('[data-el="voiceClock"]').forEach((el) => {
        el.textContent = formatClock(elapsed);
      });
      const silentTooLong = Date.now() - voiceLastSoundAt > 2800 && !voiceLiveText;
      const tag = host.querySelector('[data-el="voiceStatusTag"]');
      if (tag) {
        tag.classList.toggle("warn", silentTooLong);
        tag.textContent = silentTooLong ? "\u672A\u68C0\u6D4B\u5230\u4EBA\u58F0\uFF0C\u8BF7\u9760\u8FD1\u9EA6\u514B\u98CE" : voiceLiveText ? "\u6B63\u5728\u5B9E\u65F6\u8F6C\u5199\u2026" : "\u6B63\u5728\u8046\u542C\u2026";
      }
    }, 200);
    try {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        const rec = new SR();
        rec.lang = "zh-CN";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (ev) => {
          if (!recording || voiceGotLocalStreamText) return;
          let combined = "";
          for (let i = 0; i < ev.results.length; i++) {
            combined += String(ev.results[i]?.[0]?.transcript || "");
          }
          const clean = combined.trim();
          if (clean && clean !== voiceLiveText) {
            voiceLiveText = clean;
            voiceHasSound = true;
            voiceLastSoundAt = Date.now();
            syncLiveVoiceTextDom();
          }
        };
        rec.onerror = () => {
        };
        rec.start();
        voiceSpeechRec = rec;
      }
    } catch {
    }
    voiceStreamTimer = setInterval(async () => {
      if (!recording || voiceStreamBusy || !transport.transcribe) return;
      if (audioChunks.length <= voiceStreamSentChunks) return;
      if (!voiceHasSound && Date.now() - voiceStartAt < 1800) return;
      const snapChunks = audioChunks.slice();
      const snapCount = snapChunks.length;
      const blob = new Blob(snapChunks, { type: actualMime });
      if (blob.size < 1200) return;
      voiceStreamBusy = true;
      voiceStreamSentChunks = snapCount;
      try {
        const dataUrl = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(String(r.result || ""));
          r.onerror = () => reject(new Error("read"));
          r.readAsDataURL(blob);
        });
        if (!recording) return;
        const res = await transport.transcribe(dataUrl, {
          partial: true,
          sessionId: state?.sessionId,
          mimeType: actualMime
        });
        if (!recording) return;
        if (!res?.busy && res?.text) {
          voiceGotLocalStreamText = true;
          voiceLiveText = String(res.text).trim();
          syncLiveVoiceTextDom();
        }
      } catch {
      } finally {
        voiceStreamBusy = false;
      }
    }, 1050);
  }
  async function startVoiceRecord() {
    if (recording) return true;
    if (!transport.transcribe) {
      showToast("\u5F53\u524D\u73AF\u5883\u672A\u542F\u7528\u8BED\u97F3\u8F6C\u5199\uFF0C\u8BF7\u76F4\u63A5\u8D34\u6587\u5B57\u6216\u6253\u5B57");
      return false;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      showToast("\u5F53\u524D\u6D4F\u89C8\u5668\u4E0D\u652F\u6301\u9EA6\u514B\u98CE\u5F55\u97F3\uFF0C\u53EF\u76F4\u63A5\u6253\u5B57\u6216\u7C98\u8D34");
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunks = [];
      voiceSlideCancel = false;
      voiceDiscardNext = false;
      const preferredMime = pickRecorderMimeType();
      mediaRecorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
      const actualMime = mediaRecorder.mimeType || preferredMime || "audio/webm";
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };
      mediaRecorder.onstop = async () => {
        cleanupVoiceMonitors();
        stream.getTracks().forEach((t) => t.stop());
        const discard = voiceDiscardNext;
        const fallbackPreview = voiceLiveText;
        voiceDiscardNext = false;
        voiceSlideCancel = false;
        voiceLiveText = "";
        if (discard) {
          showToast("\u5DF2\u53D6\u6D88\u5F55\u97F3");
          render();
          return;
        }
        if (audioChunks.length === 0) {
          showToast("\u5F55\u97F3\u65F6\u95F4\u592A\u77ED\uFF0C\u8BF7\u518D\u8BF4\u4E00\u6B21");
          render();
          return;
        }
        const blob = new Blob(audioChunks, { type: actualMime });
        if (blob.size < 120) {
          showToast("\u5F55\u97F3\u65F6\u95F4\u592A\u77ED\uFF0C\u8BF7\u9760\u8FD1\u9EA6\u514B\u98CE\u8BF4\u5B8C\u6574\u4E00\u53E5\u8BDD");
          render();
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => {
          busyLabel = "";
          pipeline = createIdlePipeline();
          stopPipelineTicker();
          showToast("\u8BFB\u53D6\u5F55\u97F3\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5");
          render();
        };
        reader.onload = async () => {
          const tAsr = Date.now();
          busyLabel = "\u6B63\u5728\u5B9A\u7A3F\u8BED\u97F3\u8F6C\u5199\u2026";
          pipeline = {
            active: true,
            fromVoice: true,
            transcript: fallbackPreview,
            asrState: "running",
            asrMs: null,
            ingestState: "idle",
            ingestMs: null,
            enrichState: "idle",
            enrichMs: null,
            activeStepStartedAt: tAsr
          };
          startPipelineTicker();
          render();
          try {
            const tr = await transport.transcribe(String(reader.result || ""), {
              partial: false,
              sessionId: state?.sessionId,
              mimeType: actualMime
            });
            const asrMs = tr?.elapsedMs ?? Date.now() - tAsr;
            const spoken = String(tr?.text || "").trim() || fallbackPreview;
            if (spoken) {
              await ingestText(spoken, "\u8BED\u97F3\u53E3\u8FF0", { fromVoice: true, asrMs });
            } else {
              busyLabel = "";
              pipeline = createIdlePipeline();
              stopPipelineTicker();
              showToast("\u6CA1\u6709\u542C\u5230\u6E05\u6670\u4EBA\u58F0\uFF0C\u8BF7\u9760\u8FD1\u9EA6\u514B\u98CE\u518D\u8BD5\u4E00\u6B21");
              render();
            }
          } catch (e) {
            busyLabel = "";
            pipeline = createIdlePipeline();
            stopPipelineTicker();
            showToast(e?.message || "\u8BED\u97F3\u8F6C\u5199\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5");
            render();
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorder.start(250);
      recording = true;
      startVoiceMonitors(stream, actualMime);
      render();
      return true;
    } catch (err) {
      cleanupVoiceMonitors();
      const name = String(err?.name || "");
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        showToast("\u9EA6\u514B\u98CE\u6743\u9650\u672A\u5F00\u542F\uFF1A\u8BF7\u5728\u6D4F\u89C8\u5668\u5730\u5740\u680F\u5141\u8BB8\u9EA6\u514B\u98CE\u8BBF\u95EE\u540E\u91CD\u8BD5");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        showToast("\u672A\u68C0\u6D4B\u5230\u53EF\u7528\u9EA6\u514B\u98CE\u8BBE\u5907\uFF0C\u53EF\u76F4\u63A5\u6253\u5B57\u6216\u7C98\u8D34\u6587\u5B57");
      } else {
        showToast("\u65E0\u6CD5\u8BBF\u95EE\u9EA6\u514B\u98CE\uFF0C\u8BF7\u68C0\u67E5\u6D4F\u89C8\u5668\u6743\u9650\u6216\u6539\u7528\u6587\u5B57\u8F93\u5165");
      }
      return false;
    }
  }
  function stopVoiceRecord(discard = false) {
    if (!recording || !mediaRecorder) return;
    voiceDiscardNext = Boolean(discard);
    recording = false;
    voiceSlideCancel = false;
    cleanupVoiceMonitors();
    try {
      mediaRecorder.stop();
    } catch {
    }
    render();
  }
  function toggleVoiceRecord() {
    if (recording) return stopVoiceRecord(false);
    return startVoiceRecord();
  }
  function openFilePicker() {
    const inp = $el("fileInput");
    inp.value = "";
    inp.click();
  }
  function openDelegateModal() {
    if (!state) return;
    const missKeys = (state.directive.missingExceptions || []).map((m) => m.key);
    delegateSelectedKeys = new Set(missKeys);
    delegateRole = state.scene.id === "saas" ? "\u8D22\u52A1\u540C\u4E8B" : "\u534F\u4F5C\u540C\u4E8B";
    delegateNote = "";
    activeSheet = { type: "handoff" };
    render();
  }
  function renderControlHtml(field, opts = {}) {
    if (!opts.handoffMode && state && slotRenderers.renderFieldControl) {
      const custom = slotRenderers.renderFieldControl(field, {
        state,
        editField: (k, v) => editField(k, v),
        requestRender: () => render(),
        renderDefault: () => renderBuiltInControlHtml(field, opts)
      });
      if (custom !== null && custom !== void 0) return custom;
    }
    return renderBuiltInControlHtml(field, opts);
  }
  function renderBuiltInControlHtml(field, opts = {}) {
    const key = field.key;
    const val = opts.handoffMode ? handoffValues[key] : field.value;
    const options2 = field.options;
    const errCls = field.errMsg ? " error" : "";
    const rolePrefix = opts.handoffMode ? "handoff-" : "";
    if (field.type === "radioGroup" || field.type === "select" && options2 && options2.length <= 6) {
      return '<div class="pill-group">' + (options2 || []).map((o) => {
        const active = String(val ?? "") === String(o.code) ? " active" : "";
        return `<button type="button" class="opt-pill${active}" data-action="${rolePrefix}set-opt" data-key="${esc(key)}" data-val="${esc(o.code)}">${esc(o.name)}</button>`;
      }).join("") + "</div>";
    }
    if (field.type === "select" && options2 && options2.length > 6) {
      return `<select class="text-input${errCls}" data-action="${rolePrefix}change-field" data-key="${esc(key)}"><option value="">\u8BF7\u9009\u62E9${esc(field.label)}</option>` + options2.map(
        (o) => `<option value="${esc(o.code)}"${String(val ?? "") === String(o.code) ? " selected" : ""}>${esc(o.name)}</option>`
      ).join("") + "</select>";
    }
    if (field.type === "checkboxGroup" && options2) {
      const arr = Array.isArray(val) ? val.map(String) : [];
      return '<div class="pill-group">' + options2.map((o) => {
        const active = arr.includes(String(o.code)) ? " active" : "";
        return `<button type="button" class="opt-pill${active}" data-action="${rolePrefix}toggle-multi" data-key="${esc(key)}" data-val="${esc(o.code)}">${esc(o.name)}</button>`;
      }).join("") + "</div>";
    }
    if (field.type === "switch") {
      const isOn = val === true || val === "true" || val === 1;
      const onTxt = field.props?.activeText || "\u662F";
      const offTxt = field.props?.inactiveText || "\u5426";
      return `<div class="pill-group"><button type="button" class="opt-pill${isOn ? " active" : ""}" data-action="${rolePrefix}set-bool" data-key="${esc(key)}" data-val="true">${esc(onTxt)}</button><button type="button" class="opt-pill${!isOn && val !== void 0 && val !== "" ? " active" : ""}" data-action="${rolePrefix}set-bool" data-key="${esc(key)}" data-val="false">${esc(offTxt)}</button></div>`;
    }
    if (field.type === "rate") {
      const max = Number(field.props?.max || 5);
      const cur = Number(val || 0);
      let html = '<div class="pill-group">';
      for (let i = 1; i <= max; i++) {
        html += `<button type="button" class="opt-pill${cur === i ? " active" : ""}" data-action="${rolePrefix}set-num" data-key="${esc(key)}" data-val="${i}">${"\u2605 ".repeat(i).trim()} (${i}\u5206)</button>`;
      }
      return html + "</div>";
    }
    if (field.type === "stepper") {
      const min = Number(field.props?.min ?? 1);
      const max = Number(field.props?.max ?? 10);
      const cur = Number(val ?? min);
      const unit = field.props?.suffix || field.props?.unit || "";
      return `<div class="stepper"><button type="button" class="step-btn" data-action="${rolePrefix}step" data-key="${esc(key)}" data-val="${Math.max(min, cur - 1)}">\u2212</button><span class="step-val">${esc(cur)}${esc(unit)}</span><button type="button" class="step-btn" data-action="${rolePrefix}step" data-key="${esc(key)}" data-val="${Math.min(max, cur + 1)}">+</button></div>`;
    }
    if (field.type === "dateRange") {
      const arr = Array.isArray(val) ? val : ["", ""];
      return `<div class="text-input-row"><input type="date" class="text-input" data-role="${rolePrefix}dr-start" data-key="${esc(key)}" value="${esc(arr[0] || "")}" /><span style="color:var(--muted);font-size:12px;">\u81F3</span><input type="text" class="text-input" data-role="${rolePrefix}dr-end" data-key="${esc(key)}" value="${esc(arr[1] || "")}" placeholder="YYYY-MM-DD \u6216 \u957F\u671F" /><button type="button" class="ghost-btn" data-action="${rolePrefix}set-dr-long" data-key="${esc(key)}">\u957F\u671F</button></div>`;
    }
    if (field.type === "verifyCode") {
      return `<div class="text-input-row"><input type="text" class="text-input${errCls}" data-role="${rolePrefix}text-field" data-key="${esc(key)}" value="${esc(val ?? "")}" placeholder="\u8BF7\u8F93\u5165 6 \u4F4D\u9A8C\u8BC1\u7801" /><button type="button" class="ghost-btn" data-action="send-sms" data-key="${esc(key)}">${smsHintCode ? "\u6F14\u793A\u7801 " + smsHintCode : "\u83B7\u53D6\u9A8C\u8BC1\u7801"}</button></div>`;
    }
    if (field.type === "imageUpload" || field.type === "fileUpload") {
      const attached = Array.isArray(val) && val.length > 0 ? val.map((x) => x.name || "\u5DF2\u4E0A\u4F20\u6750\u6599").join("\u3001") : "";
      return `<div class="text-input-row"><button type="button" class="media-btn" data-action="pick-file">\u{1F4F7} ${attached ? "\u5DF2\u5173\u8054\uFF1A" + esc(attached) + "\uFF08\u53EF\u91CD\u4F20\uFF09" : "\u4E0A\u4F20\u56FE\u7247/\u8BC1\u4EF6\u6587\u4EF6"}</button></div>`;
    }
    if (field.type === "textarea") {
      return `<textarea class="text-input${errCls}" rows="3" data-role="${rolePrefix}text-field" data-key="${esc(key)}" placeholder="${esc(field.placeholder || "\u8BF7\u8F93\u5165")}">${esc(val ?? "")}</textarea>`;
    }
    const keyLabel = `${key} ${field.label}`;
    const isPhoneField = field.type === "phone" || /(mobile|phone|tel|手机|电话)/i.test(keyLabel);
    const isEmailField = /(email|mail|邮箱)/i.test(keyLabel);
    const isYearField = /(start_time|join_year|hire_year|入职年份)/i.test(keyLabel);
    const isNumericField = field.type === "number" || isYearField || /(days|nights|天数|晚数|金额|amount)/i.test(keyLabel);
    const inputType = field.type === "date" ? field.props?.dateType === "month" ? "month" : "date" : isPhoneField ? "tel" : isEmailField ? "email" : "text";
    const inputMode = isPhoneField ? "tel" : isEmailField ? "email" : isNumericField ? "numeric" : "text";
    const autoComplete = isPhoneField ? "tel" : isEmailField ? "email" : /(name|姓名)/i.test(keyLabel) ? "name" : "off";
    const enterKeyHint = opts.enterKeyHint || "next";
    const strVal = String(val ?? "");
    const showClear = !opts.handoffMode && strVal.trim().length > 0 && field.type !== "date";
    const showSideCommit = Boolean(opts.inlineSaveBtn && !opts.fullWidth && !opts.handoffMode);
    const quickChipsHtml = !opts.handoffMode && isEmailField ? '<div class="apf-quick-chips" data-el="emailDomainChips">' + ["@qq.com", "@163.com", "@gmail.com", "@foxmail.com"].map(
      (dom) => `<button type="button" class="apf-quick-chip" data-action="append-email-domain" data-key="${esc(key)}" data-domain="${esc(dom)}">${esc(dom)}</button>`
    ).join("") + "</div>" : !opts.handoffMode && isYearField ? '<div class="apf-quick-chips" data-el="yearQuickChips">' + ["2025", "2024", "2023", "2022", "2021", "2020"].map(
      (yr) => `<button type="button" class="apf-quick-chip${strVal === yr ? " active" : ""}" data-action="set-opt" data-key="${esc(key)}" data-val="${yr}">${yr}</button>`
    ).join("") + "</div>" : "";
    const smartPasteHtml = !opts.handoffMode && smartPasteSuggestion && smartPasteSuggestion.fieldKey === key ? '<div class="apf-smart-paste-bar" data-el="smartPasteBanner"><span>\u2726 \u68C0\u6D4B\u5230\u7C98\u8D34\u4E86\u591A\u6761\u4FE1\u606F</span><div style="display:flex;align-items:center;gap:6px;flex-shrink:0;"><button type="button" class="apf-smart-paste-cta" data-action="apply-smart-paste">\u4E00\u952E\u62C6\u586B\u5230\u5BF9\u5E94\u680F\u4F4D \u2192</button><button type="button" class="apf-smart-paste-close" data-action="dismiss-smart-paste" aria-label="\u5FFD\u7565">\xD7</button></div></div>' : "";
    return `<div class="text-input-row"><div class="apf-input-wrap"><input type="${inputType}" inputmode="${inputMode}" autocomplete="${autoComplete}" enterkeyhint="${esc(enterKeyHint)}" autocapitalize="off" class="text-input${errCls}${showClear ? " has-clear" : ""}" data-role="${rolePrefix}text-field" data-key="${esc(key)}" value="${esc(strVal)}" placeholder="${esc(field.placeholder || "\u8BF7\u8F93\u5165" + field.label)}" />` + (showClear ? `<button type="button" class="apf-input-clear" data-action="clear-field" data-key="${esc(key)}" aria-label="\u6E05\u7A7A">\xD7</button>` : "") + "</div>" + (showSideCommit ? `<button type="button" class="ghost-btn" data-action="commit-field" data-key="${esc(key)}">${isEnglishScene(state) ? "Save" : "\u786E\u5B9A"}</button>` : "") + "</div>" + quickChipsHtml + smartPasteHtml;
  }
  function renderInlineEditor(key) {
    if (!state) return "";
    const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === key);
    if (!f) return "";
    return `<div class="inline-edit-box"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><span style="font-size:12.5px;font-weight:600;">\u4FEE\u6539\u300C${esc(f.label)}\u300D</span><button type="button" class="ghost-btn subtle" data-action="cancel-edit" style="padding:2px 8px;">\u53D6\u6D88</button></div>` + renderControlHtml(f, { inlineSaveBtn: true }) + "</div>";
  }
  function renderActiveHandoffsBar() {
    if (!state) return "";
    const grants = state.directive.activeHandoffs || [];
    if (grants.length === 0) return "";
    const fieldLabelMap = new Map(state.allGroups.flatMap((g) => g.fields).map((f) => [f.key, f.label]));
    return grants.map((g) => {
      const names = g.allowedKeys.map((k) => fieldLabelMap.get(k) || k).join("\u3001");
      const url = buildHandoffUrl(g.grantId);
      if (g.status === "completed") {
        return `<div class="relay-card" data-el="relayDoneBanner"><div class="relay-card-head"><span>${uiIcon("check", { size: 14 })} \u300C${esc(g.completedBy || g.assigneeHint || "\u534F\u4F5C\u4EBA")}\u300D\u5DF2\u534F\u540C\u8865\u9F50\uFF1A${esc(names)}</span></div></div>`;
      }
      return `<div class="relay-card" data-el="relayPendingCard"><div class="relay-card-head"><span>${uiIcon("shield", { size: 14 })} 5 \u79D2\u63A5\u529B\u5FAE\u5361\u5DF2\u5C31\u7EEA \xB7 \u7B49\u5F85\u300C${esc(g.assigneeHint || "\u534F\u4F5C\u4EBA")}\u300D</span></div><div class="relay-card-desc">\u5BF9\u65B9\u4EC5\u53EF\u89C1\u300C${esc(names)}\u300D\u5171 ${g.allowedKeys.length} \u9879\uFF0C\u4E3B\u8868\u5176\u4F59\u4E2A\u4EBA\u4FE1\u606F\u5B8C\u5168\u9694\u79BB\u3002</div><div class="relay-card-actions">` + (demoExtras.enableInFrameRelaySim ? `<button type="button" class="primary-btn" data-action="open-relay-sim" data-grant="${esc(g.grantId)}" data-el="openRelaySimBtn" style="min-height:36px;padding:6px 13px;font-size:12.5px;">\u540C\u5C4F\u6A21\u62DF TA \u586B\u5199</button>` : "") + `<button type="button" class="ghost-btn" data-action="copy-handoff" data-url="${esc(url)}" style="min-height:36px;padding:6px 11px;font-size:12px;">\u590D\u5236\u9080\u8BF7\u94FE\u63A5</button>` + (!demoExtras.enableInFrameRelaySim ? '<button type="button" class="ghost-btn" data-action="refresh-session" style="min-height:36px;padding:6px 11px;font-size:12px;">\u5237\u65B0\u72B6\u6001</button>' : "") + "</div></div>";
    }).join("");
  }
  function renderDelegateFormHtml() {
    if (!state) return "";
    const candidates = (state.directive.missingExceptions || []).map((m) => ({ key: m.key, label: m.label }));
    return '<div style="font-size:12.5px;color:var(--muted);line-height:1.5;">\u52FE\u9009\u9700\u8981\u540C\u4E8B\u534F\u52A9\u7684\u680F\u4F4D\uFF0C\u7CFB\u7EDF\u5C06\u751F\u6210\u6700\u5C0F\u6743\u9650\u534F\u4F5C\u94FE\u63A5\uFF1B\u540C\u4E8B\u4EC5\u80FD\u770B\u5230\u6240\u9009\u680F\u4F4D\uFF0C\u65E0\u6CD5\u67E5\u770B\u4F60\u7684\u5176\u4ED6\u4E2A\u4EBA\u4FE1\u606F\u3002</div><div style="display:flex;flex-direction:column;gap:8px;">' + candidates.map((c) => {
      const checked = delegateSelectedKeys.has(c.key);
      return `<label class="agree-row" style="padding:10px 12px;margin:0;"><input type="checkbox" data-action="toggle-delegate-key" data-key="${esc(c.key)}"${checked ? " checked" : ""} /><span style="font-weight:600;">${esc(c.label)}</span></label>`;
    }).join("") + '</div><div class="field-block"><label class="field-label" style="font-size:12.5px;">\u53D7\u9080\u534F\u4F5C\u89D2\u8272</label><div class="pill-group">' + ["\u8D22\u52A1\u540C\u4E8B", "\u4EBA\u4E8B\u540C\u4E8B", "\u6CD5\u52A1\u540C\u4E8B", "\u7D27\u6025\u8054\u7CFB\u4EBA"].map(
      (r) => `<button type="button" class="opt-pill${delegateRole === r ? " active" : ""}" data-action="set-delegate-role" data-val="${esc(r)}" style="min-height:36px;padding:6px 12px;font-size:12.5px;">${esc(r)}</button>`
    ).join("") + `</div></div><div class="field-block"><label class="field-label" style="font-size:12.5px;">\u9644\u8A00\uFF08\u9009\u586B\uFF09</label><input type="text" class="text-input" data-role="delegate-note" value="${esc(delegateNote)}" placeholder="\u4F8B\u5982\uFF1A\u9EBB\u70E6\u8865\u4E00\u4E0B\u5BF9\u516C\u7ED3\u7B97\u5361\u53F7\uFF0C\u8C22\u8C22" /></div><button type="button" class="primary-btn full" data-action="create-handoff" style="min-height:46px;">\u751F\u6210\u4E13\u5C5E\u534F\u4F5C\u94FE\u63A5 \u2192</button>`;
  }
  function renderColleagueHandoffPage() {
    if (handoffError) {
      return `<div class="card" style="padding:28px 22px;text-align:center;"><h1 class="page-title" style="font-size:18px;">\u65E0\u6CD5\u6253\u5F00\u534F\u4F5C\u94FE\u63A5</h1><p class="page-sub">${esc(handoffError)}</p></div>`;
    }
    if (!handoffView) {
      return '<div class="card" style="padding:28px 22px;text-align:center;"><span class="spinner"></span> \u6B63\u5728\u8F7D\u5165\u53D7\u9080\u534F\u4F5C\u4EFB\u52A1\u2026</div>';
    }
    const hv = handoffView;
    if (handoffDone) {
      return `<div class="card"><div class="receipt-hero" style="border-bottom:none;"><div class="receipt-check">\u2713</div><h1 class="page-title" style="font-size:20px;">\u5DF2\u5B89\u5168\u63D0\u4EA4\u5E76\u56DE\u6D41\u7ED9\u53D1\u8D77\u4EBA</h1><p class="page-sub">\u611F\u8C22\u300C${esc(hv.grant.assigneeHint || "\u534F\u4F5C\u540C\u4E8B")}\u300D\u534F\u52A9\u8865\u586B ${hv.fields.length} \u9879\u8D44\u6599\uFF0C\u53D1\u8D77\u4EBA\u6838\u5BF9\u540E\u5373\u53EF\u7B7E\u5B57\u5B8C\u6210\u3002\u4F60\u53EF\u4EE5\u5B89\u5168\u5173\u95ED\u6B64\u9875\u3002</p></div></div>`;
    }
    const fakeUiFields = hv.fields.map((f) => ({
      key: f.key,
      label: f.label,
      type: f.type,
      required: f.required,
      visible: true,
      isSovereign: false,
      policy: "extractable",
      placeholder: f.placeholder || "",
      props: f.props || {},
      options: f.options || null,
      value: handoffValues[f.key],
      displayValue: "",
      maskedValue: "",
      isPii: false,
      errMsg: "",
      tier: "empty",
      sourceTag: "",
      claimReason: ""
    }));
    return `<div class="hero-head"><h1 class="page-title">${esc(hv.formTitle)} \xB7 \u534F\u4F5C\u8865\u586B</h1><p class="page-sub">\u53D7\u9080\u89D2\u8272\uFF1A<strong>${esc(hv.grant.assigneeHint || "\u534F\u4F5C\u540C\u4E8B")}</strong>${hv.grant.note ? " \xB7 \u53D1\u8D77\u4EBA\u9644\u8A00\uFF1A\u300C" + esc(hv.grant.note) + "\u300D" : ""}</p></div><div class="privacy-shield">\u{1F512} \u6700\u5C0F\u6743\u9650\u9690\u79C1\u9694\u79BB\uFF1A\u5F53\u524D\u9875\u9762\u4EC5\u5C55\u793A\u53D7\u9080\u534F\u52A9\u7684 <strong>${hv.fields.length}</strong> \u9879\uFF0C\u4E3B\u8868\u5176\u4F59\u4E2A\u4EBA\u4FE1\u606F\u4E0E\u7B7E\u5B57\u5185\u5BB9\u5B8C\u5168\u4E0D\u53EF\u89C1\u3002</div><div class="card exception-card"><div class="field-stack">` + fakeUiFields.map(
      (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}</label></div>` + renderControlHtml(f, { handoffMode: true }) + "</div>"
    ).join("") + '</div><div style="margin-top:20px;"><button type="button" class="primary-btn full" data-action="submit-handoff">\u63D0\u4EA4\u7ED9\u53D1\u8D77\u4EBA \u2713</button></div></div>';
  }
  function renderTopBar() {
    if (activeHandoffId) {
      $el("sceneSelect").classList.add("hidden");
      $el("topActions").innerHTML = '<span style="font-size:12.5px;color:var(--green-ink);font-weight:600;">\u{1F512} \u53D7\u9650\u534F\u4F5C\u89C6\u56FE</span>';
      return;
    }
    if (!state) return;
    const sel = $el("sceneSelect");
    sel.classList.remove("hidden");
    const evScenes = state.scenes.filter((s) => s.category === "evidence");
    const dirScenes = state.scenes.filter((s) => s.category === "direct");
    sel.innerHTML = '<optgroup label="\u4E2D\u957F\u8868 / \u6750\u6599\u9A71\u52A8\uFF08\u96F6\u7A7A\u767D\u4F53\u9A8C\uFF09">' + evScenes.map((s) => `<option value="${esc(s.id)}"${s.id === state.scene.id ? " selected" : ""}>${esc(s.menuLabel)}</option>`).join("") + '</optgroup><optgroup label="\u8F7B\u77ED\u8868\u76F4\u8FBE\uFF08\u96F6\u963B\u529B\uFF09">' + dirScenes.map((s) => `<option value="${esc(s.id)}"${s.id === state.scene.id ? " selected" : ""}>${esc(s.menuLabel)}</option>`).join("") + "</optgroup>";
    const mode = state.directive.mode;
    const mobileActive = isMobileUi();
    let html = "";
    if (state.scene.category === "evidence" && !state.finalized && policy.allowedViews.length > 1) {
      const topViews = INTAKE_VIEWS.filter((v) => policy.allowedViews.includes(v.id) || v.id === uiExperience);
      html += '<div class="view-seg" role="group" aria-label="\u5207\u6362\u586B\u5199\u4E0E\u6838\u5BF9\u89C6\u56FE">' + topViews.map((s) => {
        const label = s.id === "prose" && policy.copy.proseToggleLabel ? policy.copy.proseToggleLabel : s.id === "flow" && policy.copy.flowToggleLabel ? policy.copy.flowToggleLabel : s.shortName;
        return `<button type="button" class="view-seg-btn${uiExperience === s.id ? " active" : ""}" data-action="set-ui-mode" data-ui="${s.id}">${uiIcon(s.iconName, { size: 13 })} ${esc(label)}</button>`;
      }).join("") + "</div>";
    }
    if (!isNativeMobile()) {
      html += `<div class="view-seg" role="group" aria-label="\u5207\u6362\u89C6\u56FE"><button type="button" class="view-seg-btn${!mobileActive ? " active" : ""}" data-action="set-view" data-view="desktop">${uiIcon("desktop", { size: 13 })} \u684C\u9762</button><button type="button" class="view-seg-btn${mobileActive ? " active" : ""}" data-action="set-view" data-view="mobile">${uiIcon("phone", { size: 13 })} \u624B\u673A</button></div>`;
    }
    if (!state.finalized && !mobileActive) {
      if (mode === "evidence_canvas") {
        html += '<button type="button" class="ghost-btn" data-action="toggle-all" data-force="true">\u76F4\u63A5\u9010\u9879\u586B\u5199 \u2192</button>';
      } else if (state.forceAllFieldsView && state.scene.category === "evidence") {
        html += '<button type="button" class="ghost-btn" data-action="toggle-all" data-force="false">\u2190 \u8FD4\u56DE\u8BA4\u77E5\u5DE5\u4F5C\u53F0</button>';
      } else if (mode === "review_and_exceptions" || mode === "sovereign_signoff") {
        html += `<button type="button" class="ghost-btn" data-action="toggle-all" data-force="true">\u5B8C\u6574\u660E\u7EC6 (${state.scene.totalFields})</button>`;
      }
    }
    if (state.hasSavedProfile) {
      html += '<button type="button" class="ghost-btn subtle" data-action="clear-profile" title="\u6E05\u7A7A\u672C\u673A\u4FDD\u5B58\u7684\u901A\u7528\u6863\u6848">\u6E05\u9664\u6863\u6848</button>';
    }
    $el("topActions").innerHTML = html;
  }
  function renderConflictCard(conflicts) {
    if (!conflicts || conflicts.length === 0) return "";
    return `<div class="conflict-card"><div class="conflict-head">\u26A0 \u53D1\u73B0 ${conflicts.length} \u5904\u6750\u6599\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u4F60\u88C1\u51B3</div>` + conflicts.map(
      (c) => `<div class="conflict-item"><div class="conflict-reason"><strong>${esc(c.label)}</strong>\uFF1A${esc(c.reason)}</div><div class="conflict-choices">` + (c.alternatives || []).map(
        (alt) => `<button type="button" class="choice-btn" data-action="resolve-conflict" data-key="${esc(c.key)}" data-val="${esc(JSON.stringify(alt.value))}"><div class="choice-val">${esc(alt.displayValue)}</div><div class="choice-src">\u6765\u81EA ${esc(alt.sourceHint)}</div></button>`
      ).join("") + "</div></div>"
    ).join("") + "</div>";
  }
  function renderHypothesesCard(d) {
    const hyps = d.pendingHypotheses || [];
    const weaks = d.weakSuggestions || [];
    if (hyps.length === 0 && weaks.length === 0 && !isEnriching) return "";
    return `<div class="hypo-card"><div class="hypo-head"><div><div class="hypo-title">\u2726 \u987A\u624B\u5E2E\u4F60\u63A8\u6F14\u4E86 ${hyps.length} \u9879</div><div class="hypo-sub">${hyps.length > 0 ? "\u6709\u9519\u70B9\u300C\u6539\u300D\u6216\u300C\xD7\u300D\uFF0C\u5168\u5BF9\u53EF\u76F4\u63A5\u586B\u5B8C\u4E0B\u65B9\u540E\u4E00\u5E76\u786E\u8BA4" : "\u4EE5\u4E0B\u4E3A\u5F31\u5173\u8054\u53EF\u9009\u5EFA\u8BAE\uFF0C\u6309\u9700\u70B9\u9009"}</div></div>` + (hyps.length > 0 ? '<button type="button" class="confirm-all-btn" data-action="confirm-all-hyps">\u90FD\u5BF9 \u2713</button>' : "") + "</div>" + (hyps.length > 0 ? '<div class="hypo-list">' + hyps.map(
      (h) => `<div class="hypo-row"><div class="hypo-main"><span class="hypo-label">${esc(h.label)}</span><span class="hypo-val">${esc(h.displayValue)}</span><span class="hypo-reason">\xB7 ${esc(h.reason)}</span></div><div class="hypo-actions"><button type="button" class="mini-btn" data-action="edit-inline" data-key="${esc(h.key)}">\u6539</button><button type="button" class="mini-btn danger" data-action="reject-hyp" data-key="${esc(h.key)}">\xD7</button></div>` + (editingKey === h.key ? renderInlineEditor(h.key) : "") + "</div>"
    ).join("") + "</div>" : "") + (isEnriching ? '<div class="shimmer-row"><span class="spinner"></span>\u6B63\u5728\u6839\u636E\u5355\u4F4D\u540D\u79F0\u8865\u5145\u529E\u516C\u6240\u5728\u5730\u4E0E\u5355\u4F4D\u6027\u8D28\u2026</div>' : "") + (weaks.length > 0 ? '<div class="weak-divider"><div class="weak-label">\u53EF\u9009\u5F31\u5173\u8054\u5EFA\u8BAE\uFF08\u9ED8\u8BA4\u4E0D\u91C7\u7528\uFF0C\u70B9\u4E00\u4E0B\u5373\u586B\u5165\uFF09\uFF1A</div><div class="weak-list">' + weaks.map(
      (w) => `<button type="button" class="weak-pill" data-action="adopt-weak" data-key="${esc(w.key)}" title="${esc(w.reason)}">+ ${esc(w.label)}\uFF1A${esc(w.displayValue)}</button>`
    ).join("") + "</div></div>" : "") + "</div>";
  }
  function renderDesktopEvidenceCanvas() {
    if (!state) return "";
    const d = state.directive;
    const hints = (d.topicHints || []).map((t) => `<span class="topic-pill">${esc(t)}</span>`).join("");
    const artifacts = (d.suggestedArtifacts || ["\u540D\u7247 / \u8425\u4E1A\u6267\u7167 / \u622A\u56FE"]).join("\u3001");
    return `<div class="hero-head"><h1 class="page-title">${esc(state.scene.title)}</h1><p class="page-sub">\u4E0D\u7528\u4E00\u683C\u683C\u624B\u586B\u3002\u628A\u73B0\u6210\u6750\u6599\u3001\u622A\u56FE\u6216\u4E00\u6BB5\u65E5\u5E38\u53E3\u8FF0\u6254\u8FDB\u6765\uFF0C\u5176\u4F59\u6211\u6765\u62C6\u89E3\u5E76\u63A8\u6F14\u5173\u8054\u9879\uFF0C\u4F60\u53EA\u9700\u6838\u5BF9\u3002</p>` + (hints ? `<div class="topic-row"><span class="topic-prefix">\u9700\u8981\u4E86\u89E3\uFF1A</span>${hints}</div>` : "") + "</div>" + (d.recallCount > 0 ? `<div class="recall-banner"><span>\u2728 \u672C\u673A\u6863\u6848\u53EF\u4E00\u952E\u514D\u586B <strong>${d.recallCount}</strong> \u9879\uFF08${esc((d.recallLabels || []).slice(0, 4).join("\u3001"))}${d.recallCount > 4 ? " \u7B49" : ""}\uFF09</span><button type="button" class="recall-btn" data-action="apply-recall">\u4E00\u952E\u5E26\u5165</button></div>` : "") + `<div class="drop-canvas" data-el="dropZone"><div class="drop-top"><div><div class="drop-hint">\u62D6\u5165\u6216\u7C98\u8D34 ${esc(artifacts)}</div><div class="drop-sub">\u652F\u6301\u4E00\u6B21\u62D6\u5165\u591A\u5F20\u56FE\u7247\u6216 Ctrl/Cmd+V \u8D34\u622A\u56FE\uFF0C\u81EA\u52A8\u5F52\u6863\u9644\u4EF6\u5E76\u4EA4\u53C9\u6838\u9A8C</div></div><div class="media-btns"><button type="button" class="media-btn" data-action="pick-file">\u{1F4F7} \u9009\u56FE / \u8BC1\u4EF6</button><button type="button" class="media-btn${recording ? " recording" : ""}" data-action="toggle-voice">${recording ? "\u23F9 \u8BF4\u5B8C\u4E86\uFF0C\u70B9\u6B64\u6574\u7406" : "\u{1F399} \u70B9\u51FB\u8BF4\u8BDD"}</button></div></div><textarea data-el="canvasText" class="canvas-textarea" placeholder="\u4E5F\u53EF\u4EE5\u76F4\u63A5\u968F\u53E3\u6253\u5B57\u6216\u8D34\u4E00\u6BB5\u5FAE\u4FE1\u7B80\u4ECB\uFF08\u6BD4\u5982\u5B66\u5386\u3001\u5DE5\u4F5C\u5355\u4F4D\u3001\u5165\u804C\u65F6\u95F4\u3001\u8054\u7CFB\u4EBA\u7B49\uFF09\u2026"></textarea><div class="canvas-foot"><span class="shortcut-tip">\u63D0\u793A\uFF1A\u6309 Cmd/Ctrl + Enter \u7ACB\u5373\u6574\u7406 \xB7 \u6240\u6709\u63A8\u6D4B\u5747\u4F1A\u6807\u660E\u6765\u6E90\uFF0C\u7531\u4F60\u62CD\u677F</span><button type="button" class="primary-btn" data-action="submit-canvas"${busyLabel ? " disabled" : ""}>${busyLabel ? "\u6B63\u5728\u6574\u7406\u2026" : "\u5F00\u59CB\u6574\u7406 \u2192"}</button></div>` + renderVoiceCapsuleHtml() + renderPipelineStripHtml() + "</div>" + (state.scene.samplePasteText ? `<div class="sample-row"><button type="button" class="sample-pill" data-action="use-sample">\u2726 ${esc(state.scene.samplePasteLabel || "\u8BD5\u4E00\u8BD5\u793A\u4F8B\u53E3\u8FF0")}</button>` + (state.scene.id === "credit_intake" ? '<button type="button" class="sample-pill" data-action="use-live-entity-sample">\u{1F310} \u8BD5\u8BD5\u8054\u7F51\u53CD\u67E5\u964C\u751F\u4F01\u4E1A\uFF1A\u56FD\u5BB6\u7535\u7F51</button>' : "") + "</div>" : "");
  }
  function renderDesktopReviewAndExceptions() {
    if (!state) return "";
    const d = state.directive;
    const facts = d.verifiedClaims || [];
    const allFieldsMap = new Map(state.allGroups.flatMap((g) => g.fields).map((f) => [f.key, f]));
    const previewNames = facts.slice(0, 4).map((c) => {
      const mf = allFieldsMap.get(c.key);
      return mf ? showFullPii ? mf.displayValue : mf.maskedValue : c.displayValue;
    }).join(" \xB7 ");
    const exceptionKeys = [];
    const seen = /* @__PURE__ */ new Set();
    for (const e of [...d.validationErrors || [], ...d.missingExceptions || []]) {
      if (!seen.has(e.key)) {
        seen.add(e.key);
        exceptionKeys.push(e.key);
      }
    }
    const exceptionFields = exceptionKeys.map((k) => allFieldsMap.get(k)).filter(Boolean);
    const remainingText = d.conflicts.length > 0 ? `\u8BF7\u5148\u88C1\u51B3 ${d.conflicts.length} \u5904\u4E0D\u4E00\u81F4` : exceptionFields.length > 0 ? `\u5DF2\u6536\u9F50 ${facts.length + d.pendingHypotheses.length} \u9879 \xB7 \u4EC5\u5269 ${exceptionFields.length} \u9879\u9700\u4F60\u586B\u5199` : `\u5DF2\u6536\u9F50\u5168\u90E8\u4FE1\u606F \xB7 \u5F85\u786E\u8BA4 ${d.pendingHypotheses.length} \u9879\u63A8\u6F14`;
    const canOneClickAdvance = d.conflicts.length === 0 && exceptionFields.length === 0 && d.pendingHypotheses.length > 0;
    return `<div class="progress-header"><div class="progress-top"><h1 class="page-title">${esc(state.scene.title)}</h1><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;">${renderTimingReceiptHtml()}<span class="progress-meta">${esc(remainingText)}</span></div></div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(18, d.progress.percent)}%;"></div></div></div><div class="stack">` + renderPipelineStripHtml() + (facts.length > 0 ? `<div class="verified-bar"><button type="button" class="verified-bar-head" data-action="toggle-facts"><span>\u2713 \u5DF2\u6838\u9A8C ${facts.length} \u9879\u4E8B\u5B9E<span class="verified-preview">\uFF08${esc(previewNames)}${facts.length > 4 ? " \u7B49" : ""}\uFF09</span></span><span style="font-size:12px;font-weight:500;">${factsExpanded ? "\u6536\u8D77 \u25B4" : "\u5C55\u5F00\u67E5\u770B\u6765\u6E90 \u25BE"}</span></button>` + (factsExpanded ? '<div class="verified-grid">' + facts.map((c) => {
      const f = allFieldsMap.get(c.key);
      const disp = f ? showFullPii ? f.displayValue : f.maskedValue : c.displayValue;
      const quote = c.evidenceQuote || f?.evidenceQuote;
      return `<div class="fact-chip" data-action="edit-inline" data-key="${esc(c.key)}"><div class="fact-chip-top"><span class="fact-label">${esc(c.label)}</span><span class="source-tag">${esc(c.sourceTag || "\u5DF2\u6838\u9A8C")}</span></div><div class="fact-val">${esc(disp)}</div>` + (quote ? `<div class="fact-quote">\u539F\u8BDD\uFF1A\u201C${esc(quote)}\u201D</div>` : "") + (editingKey === c.key ? renderInlineEditor(c.key) : "") + "</div>";
    }).join("") + "</div>" : "") + "</div>" : "") + renderActiveHandoffsBar() + renderConflictCard(d.conflicts) + renderHypothesesCard(d) + (exceptionFields.length > 0 ? `<div class="card exception-card"><div class="sec-head-row"><h2 class="section-title">\u8FD8\u5DEE\u8FD9 ${exceptionFields.length} \u9879\u9700\u8981\u4F60\u76F4\u63A5\u51B3\u5B9A</h2>` + (transport.createHandoff ? '<button type="button" class="ghost-btn" data-action="open-delegate">\u2197 \u8F6C\u7ED9\u540C\u4E8B\u8865\u586B</button>' : "") + '</div><div class="field-stack">' + exceptionFields.map(
      (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + (f.tier === "empty" && f.claimReason ? `<div style="font-size:12px;color:var(--accent);margin:-2px 0 4px;">\u2726 ${esc(f.claimReason)}</div>` : "") + renderControlHtml(f, { inlineSaveBtn: true }) + "</div>"
    ).join("") + "</div></div>" : "") + (canOneClickAdvance ? `<button type="button" class="primary-btn full" data-action="confirm-all-hyps">\u786E\u8BA4\u4E0A\u8FF0 ${d.pendingHypotheses.length} \u9879\u63A8\u6F14\u5E76\u524D\u5F80\u7B7E\u5B57 \u2192</button>` : "") + "</div>";
  }
  function renderDesktopSovereignSignoff() {
    if (!state) return "";
    const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
    const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
    return `<div class="progress-header"><div class="progress-top"><h1 class="page-title">${esc(state.scene.title)}</h1><span class="progress-meta" style="color:var(--green-ink);">\u5168\u90E8\u4FE1\u606F\u5DF2\u6838\u9A8C\u5C31\u7EEA\uFF0C\u8BF7\u6838\u5BF9\u540E\u7B7E\u5B57</span></div><div class="progress-track"><div class="progress-fill" style="width:100%;background:var(--green-ink);"></div></div></div><div class="card dossier-card"><div class="dossier-head"><h2 class="dossier-title">\u786E\u8BA4\u51ED\u8BC1\uFF08\u8F7B\u70B9\u4EFB\u610F\u9879\u53EF\u4FEE\u6539\uFF09</h2><button type="button" class="ghost-btn" data-action="toggle-pii">${showFullPii ? "\u9690\u85CF\u654F\u611F\u53F7\u7801" : "\u663E\u793A\u5B8C\u6574\u53F7\u7801"}</button></div><div class="dossier-grid">` + state.dossierFields.map(
      (f) => `<div class="dossier-cell" data-action="edit-inline" data-key="${esc(f.key)}"><span class="dossier-k">${esc(f.label)}${f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : ""}</span><span class="dossier-v">${esc(showFullPii ? f.displayValue : f.maskedValue)}</span>` + (editingKey === f.key ? renderInlineEditor(f.key) : "") + "</div>"
    ).join("") + "</div>" + (agreeFields.length > 0 || sigFields.length > 0 ? '<div class="tear-line"></div>' : "") + '<div class="sign-zone">' + agreeFields.map((af) => {
      const checked = af.value === true || af.value === 1 || af.value === "1";
      return `<label class="agree-row"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
    }).join("") + sigFields.map(
      (sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *\uFF08\u8BF7\u5728\u4E0B\u65B9\u6846\u5185\u624B\u5199\u7B7E\u540D\uFF09</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">\u91CD\u5199</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`
    ).join("") + `<button type="button" class="primary-btn full" data-action="finalize">${esc(state.scene.submitCta)}</button></div></div>`;
  }
  function renderDesktopMicroDirect() {
    if (!state) return "";
    const d = state.directive;
    const nonSovGroups = state.allGroups.map((g) => ({ ...g, fields: g.fields.filter((f) => !f.isSovereign && f.visible) })).filter((g) => g.fields.length > 0);
    const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
    const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
    const hasHyps = (d.pendingHypotheses || []).length > 0;
    return `<div class="progress-header"><div class="progress-top"><h1 class="page-title">${esc(state.scene.title)}</h1><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;">${renderTimingReceiptHtml()}<span class="progress-meta">${esc(state.scene.badge)}</span></div></div>` + (state.scene.description ? `<p class="page-sub">${esc(state.scene.description)}</p>` : "") + '</div><div class="accel-bar"><span class="accel-left">\u76F4\u63A5\u70B9\u9009\u5373\u53EF\u5B8C\u6210\uFF0C\u4E5F\u53EF\u987A\u624B\u52A0\u901F\uFF1A</span><div class="accel-btns">' + (d.recallCount > 0 ? `<button type="button" class="recall-btn" data-action="apply-recall">\u26A1 \u6CBF\u7528\u6863\u6848 (${d.recallCount}\u9879)</button>` : "") + '<button type="button" class="ghost-btn" data-action="toggle-micro-drawer">\u{1F399} \u53E3\u8FF0 / \u8D34\u6587\u5B57</button><button type="button" class="ghost-btn" data-action="pick-file">\u{1F4F7} \u62CD\u56FE</button></div></div>' + (microDrawerOpen ? `<div class="card" style="padding:14px 16px;margin-bottom:14px;"><div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;"><input data-el="microPasteInput" class="text-input" placeholder="\u8BF4\u4E00\u53E5\u6216\u8D34\u4E00\u6BB5\u6587\u5B57\uFF0C\u4F8B\u5982\uFF1A\u4E702\u5F20VIP\u7968\uFF0C\u7ED9\u516C\u53F8\u5F00\u7968\u2026" /><button type="button" class="primary-btn" data-action="submit-micro-paste" style="flex-shrink:0;">\u6574\u7406</button><button type="button" class="media-btn${recording ? " recording" : ""}" data-action="toggle-voice" style="flex-shrink:0;">${recording ? "\u23F9" : "\u{1F399}"}</button></div>` + (state.scene.samplePasteText ? `<button type="button" class="sample-pill" data-action="use-sample-micro">\u2726 ${esc(state.scene.samplePasteLabel)}</button>` : "") + renderVoiceCapsuleHtml() + renderPipelineStripHtml() + "</div>" : "") + (d.conflicts.length > 0 ? `<div style="margin-bottom:14px;">${renderConflictCard(d.conflicts)}</div>` : "") + (hasHyps || (d.weakSuggestions || []).length > 0 ? `<div style="margin-bottom:14px;">${renderHypothesesCard(d)}</div>` : "") + nonSovGroups.map(
      (grp) => '<div class="card group-card">' + (grp.title ? `<h2 class="group-title">${esc(grp.title)}</h2>` : "") + '<div class="field-stack">' + grp.fields.map(
        (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}${f.sourceTag ? ` <span class="micro-src">${esc(f.sourceTag)}</span>` : ""}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + renderControlHtml(f) + "</div>"
      ).join("") + "</div></div>"
    ).join("") + (agreeFields.length > 0 || sigFields.length > 0 ? '<div class="card group-card"><div class="field-stack">' + agreeFields.map((af) => {
      const checked = af.value === true || af.value === 1 || af.value === "1";
      return `<label class="agree-row"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
    }).join("") + sigFields.map(
      (sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">\u91CD\u5199</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`
    ).join("") + "</div></div>" : "") + `<button type="button" class="primary-btn full" data-action="finalize-micro">${hasHyps ? "\u786E\u8BA4\u63A8\u6F14\u5E76" + esc(state.scene.submitCta.replace(/^确认并?/, "")) : esc(state.scene.submitCta)}</button>`;
  }
  function renderDesktopFinalized() {
    if (!state || !state.finalized) return "";
    const fin = state.finalized;
    const rows = (fin.provenanceLedger || []).map((e) => {
      const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === e.key);
      const val = f ? showFullPii ? f.displayValue : f.maskedValue : String(fin.data?.[e.key] ?? "");
      return `<tr><td>${esc(e.label)}</td><td><strong>${esc(val)}</strong></td><td>${esc(e.sourceSummary)}</td><td style="color:var(--muted);">${esc(e.reason)}</td></tr>`;
    }).join("");
    return `<div class="card"><div class="receipt-hero"><div class="receipt-check">\u2713</div><h1 class="page-title">${esc(state.scene.issuedTitle)}</h1><p class="page-sub">\u5168\u90E8\u5FC5\u586B\u9879\u4E0E\u672C\u4EBA\u7B7E\u5B57\u5DF2\u6838\u9A8C\u5C01\u7BB1 \xB7 \u63D0\u4EA4\u65F6\u95F4 ${esc(new Date(fin.submittedAt).toLocaleTimeString("zh-CN"))}</p></div><div class="dossier-grid">` + state.dossierFields.map(
      (f) => `<div class="dossier-cell" style="cursor:default;"><span class="dossier-k">${esc(f.label)}${f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : ""}</span><span class="dossier-v">${esc(showFullPii ? f.displayValue : f.maskedValue)}</span></div>`
    ).join("") + `</div><div style="padding:0 22px 22px;display:flex;flex-direction:column;gap:12px;"><button type="button" class="ghost-btn" data-action="toggle-ledger" style="width:fit-content;">${ledgerExpanded ? "\u6536\u8D77\u4FE1\u606F\u6765\u6E90\u8BB0\u5F55 \u25B4" : `\u67E5\u770B\u5B8C\u6574\u4FE1\u606F\u6765\u6E90\u8BB0\u5F55 (${fin.provenanceLedger?.length || 0}\u9879) \u25BE`}</button>` + (ledgerExpanded ? `<table class="ledger-table"><thead><tr><th>\u680F\u4F4D</th><th>\u786E\u8BA4\u503C</th><th>\u6765\u6E90</th><th>\u4F9D\u636E</th></tr></thead><tbody>${rows}</tbody></table>` : "") + '<div style="display:flex;gap:10px;margin-top:8px;"><button type="button" class="primary-btn" data-action="restart-scene">\u518D\u586B\u4E00\u4EFD</button></div></div></div>';
  }
  function renderProseParagraphsHtml(doc) {
    if (!state) return "";
    const d = state.directive;
    const hypByKey = new Map((d.pendingHypotheses || []).map((h) => [h.key, h]));
    return '<div class="lp-prose" data-el="proseBody">' + doc.paragraphs.map((p) => {
      const segs = p.segments.map((s) => s.kind === "text" ? { ...s } : s);
      const parts = [];
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        if (seg.kind === "text") {
          let txt = seg.text;
          const nextSeg2 = segs[i + 1];
          if (nextSeg2 && nextSeg2.kind === "slot" && /[（(]$/.test(txt)) {
            txt = txt.slice(0, -1);
          }
          if (txt) parts.push(esc(txt));
          continue;
        }
        let prefixPunct = "";
        const prevSeg = segs[i - 1];
        if (prevSeg && prevSeg.kind === "text" && /[（(]$/.test(prevSeg.text)) {
          prefixPunct = prevSeg.text.slice(-1);
        }
        let suffixPunct = "";
        const nextSeg = segs[i + 1];
        if (nextSeg && nextSeg.kind === "text") {
          const m = nextSeg.text.match(/^([，。；：、）】》」』]+)/);
          if (m) {
            suffixPunct = m[1];
            nextSeg.text = nextSeg.text.slice(m[1].length);
          }
        }
        const f = seg.field;
        const hypObj = hypByKey.get(f.key);
        const isConflict = f.tier === "conflict";
        const isHyp = f.tier === "hypothesis" || Boolean(hypObj);
        const isVerified = f.tier === "verified" || Boolean(f.displayValue && !isHyp && !isConflict);
        const hasPartial = !isVerified && !isHyp && !isConflict && Boolean(f.claimReason && typeof f.value === "string" && f.value.trim());
        let slotHtml = "";
        const isSpotlight = activeTrayKey === f.key ? " active-spotlight" : "";
        if (isConflict) {
          slotHtml = `<button type="button" class="lp-slot conflict${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}">${esc(f.label)}\u5F85\u62CD\u677F</button>`;
        } else if (isVerified) {
          const text = showFullPii ? f.displayValue : f.maskedValue;
          const dissolve = justSettledKeys.has(f.key) ? " just-dissolved" : "";
          slotHtml = `<button type="button" class="lp-slot verified${dissolve}${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}" title="${esc(f.sourceTag || "\u70B9\u51FB\u5FAE\u8C03")}">${esc(text)}</button>`;
        } else if (isHyp) {
          const hypText = hypObj?.displayValue || f.displayValue || String(hypObj?.value ?? f.value ?? "");
          const glow = frameMotion.newlyArrivedHypKeys.has(f.key) ? " anim-hyp-slot" : "";
          slotHtml = `<button type="button" class="lp-slot hyp${glow}${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}" title="\u70B9\u51FB\u786E\u8BA4\u6216\u4FEE\u6539">\u2726 ${esc(hypText)}</button>`;
        } else if (hasPartial) {
          slotHtml = `<button type="button" class="lp-slot partial${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}" title="${esc(f.claimReason)}">${esc(String(f.value))} \xB7 \u8865\u95E8\u724C</button>`;
        } else {
          const isFocused = doc.focusedKey === f.key || activeTrayKey === f.key;
          slotHtml = `<button type="button" class="lp-slot empty${isFocused ? " focused" : ""}${isSpotlight}" data-action="open-tray" data-key="${esc(f.key)}" data-slot-key="${esc(f.key)}">${esc(seg.fallbackPlaceholder)}</button>`;
        }
        if (prefixPunct || suffixPunct) {
          parts.push(`<span class="lp-atom">${esc(prefixPunct)}${slotHtml}${esc(suffixPunct)}</span>`);
        } else {
          parts.push(slotHtml);
        }
      }
      const relayBtn = policy.capabilities.relay && p.relayHint && transport.createHandoff && !state.finalized && (doc.settledCount > 0 || p.id === "p_contact") ? `<button type="button" class="lp-para-relay-btn" data-action="open-para-relay" data-keys="${esc(p.relayHint.keys.join(","))}" data-role="${esc(p.relayHint.role)}" data-el="paraRelayBtn_${esc(p.id)}">${uiIcon("relay", { size: 12 })}<span>${esc(p.relayHint.buttonLabel)}</span></button>` : "";
      return `<p class="lp-para">${parts.join("")}${relayBtn}</p>`;
    }).join("") + "</div>";
  }
  function renderProseWhisperHtml(doc) {
    if (!state || state.finalized) return "";
    const w = doc.whisper;
    if (w.kind === "none") return "";
    const anim = frameMotion.whisperJustChanged ? " anim-whisper-in" : "";
    const d = state.directive;
    if (w.kind === "conflict" && d.conflicts.length > 0) {
      const c = d.conflicts[0];
      return `<div class="lp-whisper-shelf amber${anim}" data-el="proseWhisper"><div class="lp-whisper-head"><span>\u26A0 ${esc(w.headline)}</span></div><div class="lp-whisper-pills">` + (c.alternatives || []).map(
        (a) => `<button type="button" class="lp-quick-pill" data-action="resolve-conflict" data-key="${esc(c.key)}" data-val="${esc(JSON.stringify(a.value))}">${esc(a.displayValue)} \xB7 ${esc(a.sourceHint)}</button>`
      ).join("") + "</div></div>";
    }
    if (w.kind === "hypothesis" && w.field) {
      const k = w.field.key;
      return `<div class="lp-whisper-shelf cobalt${anim}" data-el="proseWhisper"><div class="lp-whisper-head"><span>\u2726 ${esc(w.headline)}</span>${(d.pendingHypotheses || []).length > 1 ? '<button type="button" class="ghost-btn subtle" data-action="confirm-all-hyps" style="padding:2px 8px;font-size:11.5px;color:var(--indigo-ink);">\u5168\u90E8\u786E\u8BA4 \u2713</button>' : ""}</div><div class="lp-whisper-val">${esc(w.hypValue || "")}</div><div class="lp-whisper-pills"><button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(k)}" style="min-height:36px;padding:6px 15px;">\u2713 \u5BF9\uFF0C\u5C31\u8FD9\u4E2A</button><button type="button" class="lp-quick-pill" data-action="open-tray" data-key="${esc(k)}">${/(address|地址)/i.test(k) ? "\u270E \u8865\u697C\u680B / \u6539" : "\u270E \u4FEE\u6539"}</button><button type="button" class="lp-quick-pill" data-action="reject-hyp" data-key="${esc(k)}">\xD7 \u64A4\u9500</button></div></div>`;
    }
    if (w.kind === "quick_pick" && w.field && Array.isArray(w.field.options) && w.field.options.length > 0) {
      const f = w.field;
      return `<div class="lp-whisper-shelf${anim}" data-el="proseWhisper"><div class="lp-whisper-head"><span>${esc(w.headline)}</span><button type="button" class="ghost-btn subtle" data-action="open-tray" data-key="${esc(f.key)}" style="padding:2px 6px;font-size:11.5px;">\u5C55\u5F00</button></div><div class="lp-whisper-pills">` + (f.options || []).map(
        (o) => `<button type="button" class="lp-quick-pill" data-action="set-opt" data-key="${esc(f.key)}" data-val="${esc(o.code)}">${esc(o.name)}</button>`
      ).join("") + "</div></div>";
    }
    if (w.kind === "partial_address" && w.field) {
      const f = w.field;
      return `<div class="lp-whisper-shelf${anim}" data-el="proseWhisper"><div class="lp-whisper-head"><span>\u2726 ${esc(w.headline)}</span></div><div class="lp-whisper-pills"><button type="button" class="lp-quick-pill" data-action="open-tray" data-key="${esc(f.key)}">\u270E \u8865\u5145\u8BE6\u7EC6\u95E8\u724C</button></div></div>`;
    }
    if (w.kind === "signoff_ready") {
      return `<div class="lp-whisper-shelf${anim}" data-el="proseWhisper"><div class="lp-whisper-head" style="color:var(--green-ink);"><span>\u2713 ${esc(w.headline)}</span></div></div>`;
    }
    return "";
  }
  function renderProseTrayHtml(doc, isDesktop) {
    if (!state || !activeTrayKey) return "";
    const f = doc.allSlots.find((s) => s.key === activeTrayKey);
    if (!f) return "";
    const d = state.directive;
    const hypObj = (d.pendingHypotheses || []).find((h) => h.key === f.key);
    const isHyp = f.tier === "hypothesis" || Boolean(hypObj);
    const conflictObj = (d.conflicts || []).find((c) => c.key === f.key);
    const missingKeys = new Set((d.missingExceptions || []).map((m) => m.key));
    const nextBlank = findNextUnfilledSlot(doc, state, f.key);
    const remainCount = doc.allSlots.filter((s) => missingKeys.has(s.key) || s.tier === "hypothesis").length;
    const reasonText = hypObj?.reason || f.claimReason || (f.evidenceQuote ? `\u539F\u8BDD\uFF1A\u201C${f.evidenceQuote}\u201D` : "");
    const layerCls = `lp-tray-layer${isDesktop ? " fixed-desktop" : ""}${frameMotion.trayJustOpened ? " anim-sheet-open" : ""}`;
    const latestPhoto = snapThumbnails.length > 0 && (/图|名片|证件|发票/.test(f.sourceTag || "") || Boolean(snapThumbnails[snapThumbnails.length - 1]?.bboxes?.[f.key])) ? snapThumbnails[snapThumbnails.length - 1] : null;
    const fieldBbox = latestPhoto?.bboxes?.[f.key];
    const bboxHtml = fieldBbox ? `<span class="tray-photo-bbox" data-el="trayPhotoBbox" style="left:${(fieldBbox[0] * 100).toFixed(1)}%;top:${(fieldBbox[1] * 100).toFixed(1)}%;width:${(fieldBbox[2] * 100).toFixed(1)}%;height:${(fieldBbox[3] * 100).toFixed(1)}%;"></span>` : "";
    const isTextLikeTrayField = !conflictObj && !(f.type === "radioGroup" || f.type === "checkboxGroup" || f.type === "switch" || f.type === "rate" || f.type === "stepper" || f.type === "imageUpload" || f.type === "fileUpload" || f.type === "select" && f.options && f.options.length > 0);
    return `<div class="${layerCls}" data-action="close-tray-backdrop" data-el="proseTrayLayer"><div class="lp-tray" data-stop="true" data-el="proseTray"><div class="m-sheet-grabber" data-role="sheet-grabber" aria-label="\u5411\u4E0B\u6ED1\u52A8\u5173\u95ED"><div class="m-sheet-handle"></div></div><div class="lp-tray-head"><div style="display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap;"><h3 class="lp-tray-title">${esc(f.label)}</h3>${f.sourceTag ? `<span class="source-tag">${esc(f.sourceTag)}</span>` : ""}${remainCount > 1 ? `<span class="tray-progress-tag" data-el="trayAutoAdvanceTag">\u8FDE\u586B \xB7 \u5269 ${remainCount} \u9879</span>` : ""}</div><button type="button" class="ghost-btn subtle" data-action="close-tray" style="padding:4px 10px;flex-shrink:0;">\u5B8C\u6210</button></div>` + (latestPhoto ? `<div class="tray-photo-ref" data-el="trayPhotoRef"><div class="tray-photo-stage"><img src="${esc(latestPhoto.dataUrl)}" alt="${esc(latestPhoto.name)}" />${bboxHtml}</div><div style="min-width:0;"><div style="font-size:12px;font-weight:700;color:var(--ink);">\u539F\u56FE\u5BF9\u7167 \xB7 ${esc(latestPhoto.name)}</div><div style="font-size:11.5px;color:var(--muted);margin-top:2px;">${fieldBbox ? "\u7EFF\u6846\u5DF2\u5B9A\u4F4D\u8BE5\u5B57\u6BB5\u539F\u56FE\u533A\u57DF\uFF0C\u6709\u504F\u5DEE\u76F4\u63A5\u6539" : "\u5BF9\u7167\u8BC6\u522B\u539F\u56FE\uFF0C\u6709\u5355\u4E2A\u5B57\u7B26\u504F\u5DEE\u76F4\u63A5\u4FEE\u6539\u5373\u53EF"}</div></div></div>` : "") + (reasonText ? `<div style="font-size:12.5px;color:${isHyp ? "var(--indigo-ink)" : "var(--ink-2)"};background:${isHyp ? "var(--indigo-bg)" : "var(--surface-soft)"};padding:8px 11px;border-radius:10px;line-height:1.45;">${esc(reasonText)}</div>` : "") + (conflictObj ? '<div class="conflict-choices">' + (conflictObj.alternatives || []).map(
      (a) => `<button type="button" class="choice-btn" data-action="resolve-conflict" data-key="${esc(f.key)}" data-val="${esc(JSON.stringify(a.value))}"><div class="choice-val">${esc(a.displayValue)}</div><div class="choice-src">\u6765\u81EA ${esc(a.sourceHint)}</div></button>`
    ).join("") + "</div>" : (isHyp ? `<div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(f.key)}" style="min-height:40px;flex:1;">${uiIcon("check", { size: 14 })} \u91C7\u7528\u300C${esc(hypObj?.displayValue || String(hypObj?.value ?? ""))}\u300D</button><button type="button" class="ghost-btn" data-action="reject-hyp" data-key="${esc(f.key)}" style="min-height:40px;color:var(--red-ink);border-color:#fecaca;">\u64A4\u9500</button></div>` : "") + renderControlHtml(f, { inlineSaveBtn: true, fullWidth: true, enterKeyHint: nextBlank ? "next" : "done" }) + (isTextLikeTrayField ? `<button type="button" class="primary-btn full" data-action="commit-field" data-key="${esc(f.key)}" style="min-height:44px;">${nextBlank ? `\u786E\u8BA4\u5E76\u586B\u300C${esc(nextBlank.label)}\u300D\u2192` : "\u786E\u8BA4\u586B\u5165 \u2713"}</button>` : "")) + '<div class="lp-tray-foot">' + (policy.capabilities.relay && transport.createHandoff && (d.missingExceptions || []).length > 0 && !/(full_name|name|mobile|phone)/i.test(f.key) ? `<button type="button" class="ghost-btn subtle" data-action="open-para-relay" data-keys="${esc(f.key)}" data-role="\u534F\u4F5C\u540C\u4E8B" style="font-size:12px;padding:4px 8px;">${uiIcon("relay", { size: 13 })} \u7529\u7ED9 TA \u8865\u8FD9\u9879</button>` : "<span></span>") + (nextBlank ? `<button type="button" class="ghost-btn" data-action="open-tray" data-key="${esc(nextBlank.key)}" style="font-size:12.5px;">\u8DF3\u8FC7 \u2192 ${esc(nextBlank.label)}</button>` : "") + "</div></div></div>";
  }
  function isEnglishScene(st) {
    if (!st) return false;
    const sample = [
      st.scene?.title || "",
      ...(st.allGroups?.[0]?.fields || []).slice(0, 3).map((f) => f.label || "")
    ].join(" ");
    return sample.trim().length > 0 && !/[\u4e00-\u9fff]/.test(sample);
  }
  function renderProseSignoffHtml(isMobile) {
    if (!state) return "";
    const readyForSignoff = state.directive.mode === "sovereign_signoff" || state.directive.mode === "micro_direct" && (state.directive.missingExceptions || []).length === 0 && (state.sovereignFields.length > 0 || (state.dossierFields || []).length > 0);
    if (!readyForSignoff) return "";
    const isEn = isEnglishScene(state);
    const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
    const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
    const submitAct = state.directive.mode === "micro_direct" ? "finalize-micro" : "finalize";
    return `<div class="lp-signoff-section" data-el="proseSignoff"><div style="font-size:12.5px;font-weight:700;color:var(--green-ink);">${isEn ? "\u2713 All details complete \u2014 review and confirm below" : "\u2713 \u6574\u7BC7\u9648\u8FF0\u5DF2\u9F50\uFF0C\u8BF7\u52FE\u9009\u5E76\u843D\u6B3E\u7B7E\u5B57"}</div>` + agreeFields.map((af) => {
      const checked = af.value === true || af.value === 1 || af.value === "1";
      return `<label class="agree-row" style="background:var(--surface);color:var(--ink);"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
    }).join("") + sigFields.map(
      (sf) => `<div class="sig-box" style="background:var(--surface);color:var(--ink);"><div class="sig-head"><span>${esc(sf.label)} *</span><div style="display:flex;gap:4px;">` + (isMobile ? `<button type="button" class="ghost-btn subtle" data-action="open-sheet" data-sheet="signature" data-key="${esc(sf.key)}" style="padding:2px 8px;">${isEn ? "\u26F6 Expand" : "\u26F6 \u653E\u5927\u7B7E"}</button>` : "") + `<button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">${isEn ? "Clear" : "\u91CD\u5199"}</button></div></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`
    ).join("") + (!isMobile ? `<button type="button" class="primary-btn full" data-action="${submitAct}">${esc(getSubmitCta(state))}</button>` : "") + "</div>";
  }
  function renderProseStartersHtml(isMobile) {
    if (!state || !demoExtras.enableSampleUtterances) return "";
    const d = state.directive;
    if (d.mode !== "evidence_canvas" || (d.verifiedClaims || []).length > 0 || (d.pendingHypotheses || []).length > 0) return "";
    const sampleAct = isMobile ? "use-sample-mobile" : "use-sample";
    return '<div class="lp-starter-strip" data-el="proseStarters"><div class="lp-starter-label">\u4F53\u9A8C\u793A\u4F8B\u53E3\u8FF0\uFF1A</div><div class="lp-starter-pills">' + (state.scene.id === "credit_intake" ? '<button type="button" class="lp-starter-pill" data-action="use-half-sample">\u201C\u6211\u53EB\u6797\u5C0F\u79BE\uFF0C\u6211\u4F4F\u5728\u73E0\u6D77\u201D</button>' : "") + (state.scene.samplePasteText ? `<button type="button" class="lp-starter-pill" data-action="${sampleAct}">\u4E00\u53E3\u6C14\u53E3\u8FF0 18 \u9879</button>` : "") + (state.scene.id === "credit_intake" ? '<button type="button" class="lp-starter-pill" data-action="use-live-entity-sample">\u53CD\u67E5\u5355\u4F4D\uFF1A\u56FD\u5BB6\u7535\u7F51</button>' : "") + "</div></div>";
  }
  function renderProseDesktop() {
    if (!state) return "";
    const d = state.directive;
    const doc = buildProseDoc(state);
    const isComplete = Boolean(state.finalized) || doc.settledCount >= doc.totalTracked && d.pendingHypotheses.length === 0 && d.conflicts.length === 0;
    const fin = state.finalized;
    const vaultBannerHtml = !fin ? `<div style="margin-bottom:14px;">${renderVaultEntryBanner()}</div>` : "";
    const recallHtml = !fin && d.mode === "evidence_canvas" && d.recallCount > 0 && !vaultBannerHtml ? `<div class="recall-banner" style="margin-bottom:16px;"><span>\u672C\u673A\u6863\u6848\u53EF\u4E00\u952E\u5199\u5B9E <strong>${d.recallCount}</strong> \u5904\uFF08${esc((d.recallLabels || []).slice(0, 4).join("\u3001"))}\uFF09</span><button type="button" class="recall-btn" data-action="apply-recall">\u4E00\u952E\u5E26\u5165\u4FE1\u4E2D</button></div>` : "";
    const ledgerRows = fin ? (fin.provenanceLedger || []).map((e) => {
      const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === e.key);
      const val = f ? showFullPii ? f.displayValue : f.maskedValue : String(fin.data?.[e.key] ?? "");
      return `<tr><td>${esc(e.label)}</td><td><strong>${esc(val)}</strong></td><td>${esc(e.sourceSummary)}</td><td style="color:var(--muted);">${esc(e.reason)}</td></tr>`;
    }).join("") : "";
    const saveVaultCardHtml = fin ? `<div class="vault-save-card"><span>${uiIcon("vault", { size: 16 })} ${vaultSavedJustNow > 0 ? `\u5DF2\u66F4\u65B0 ${vaultSavedJustNow} \u9879\u81F3\u672C\u673A\u8D44\u6599\u888B\uFF08\u4E0B\u6B21\u6253\u5F00\u4EFB\u610F\u8868\u53EF 1 \u79D2\u590D\u7528\uFF09` : "\u5C06\u672C\u6B21\u5DF2\u6838\u9A8C\u7684\u57FA\u7840\u8D44\u6599\u5B58\u5165\u672C\u673A\u8D44\u6599\u888B\uFF0C\u4E0B\u6B21\u586B\u8868 1 \u79D2\u590D\u7528\uFF1F"}</span>` + (vaultSavedJustNow > 0 ? `<span style="font-weight:700;">${uiIcon("check", { size: 14 })} \u5DF2\u5B58</span>` : '<button type="button" class="vn-confirm-btn" data-action="save-to-vault" style="padding:6px 12px;font-size:12px;">\u5B58\u5165\u8D44\u6599\u888B</button>') + "</div>" : "";
    return vaultBannerHtml + recallHtml + `<article class="lp-stationery${isComplete ? " complete" : ""}${frameMotion.welcomeJustEntered ? " anim-welcome-in" : ""}" data-el="proseStationery"><div class="lp-doc-head"><div><h1 class="lp-doc-title">${esc(fin ? state.scene.issuedTitle : doc.title)}</h1><p class="lp-doc-sub">${esc(fin ? `\u5168\u90E8\u5FC5\u586B\u9879\u4E0E\u672C\u4EBA\u7B7E\u5B57\u5DF2\u6838\u9A8C\u5C01\u7BB1 \xB7 ${new Date(fin.submittedAt).toLocaleTimeString("zh-CN")}` : doc.subtitle)}</p></div><div class="lp-doc-tools">` + (fin ? `<span class="lp-editorial-seal">${uiIcon("seal", { size: 14 })} \u5DF2\u6838\u9A8C \xB7 \u843D\u6B3E\u7B7E\u53D1</span>` : `<span class="vn-dossier-ratio${frameMotion.ratioJustIncreased ? " anim-ratio-bump" : ""}">${doc.settledCount} / ${doc.totalTracked}</span>`) + `<button type="button" class="ghost-btn subtle" data-action="toggle-pii" style="padding:4px 9px;font-size:12px;">${uiIcon(showFullPii ? "eyeOff" : "eye", { size: 13 })} ${showFullPii ? "\u9690\u53F7" : "\u660E\u6587"}</button></div></div><div style="margin-top:22px;display:flex;flex-direction:column;gap:14px;">` + renderActiveHandoffsBar() + renderProseParagraphsHtml(doc) + "</div>" + renderPipelineStripHtml() + (isEnriching ? '<div class="shimmer-row" style="margin-top:12px;"><span class="spinner"></span>\u6B63\u5728\u6838\u9A8C\u5730\u70B9\u4E0E\u5355\u4F4D\u516C\u5F00\u4FE1\u606F\u2026</div>' : "") + renderProseStartersHtml(false) + (!fin ? renderProseSignoffHtml(false) : "") + (fin ? '<div class="lp-signoff-section">' + saveVaultCardHtml + `<button type="button" class="ghost-btn" data-action="toggle-ledger" style="width:fit-content;">${ledgerExpanded ? "\u6536\u8D77\u4FE1\u606F\u6765\u6E90\u8BB0\u5F55 \u25B4" : `\u67E5\u770B\u4FE1\u606F\u6765\u6E90\u8BB0\u5F55 (${fin.provenanceLedger?.length || 0}\u9879) \u25BE`}</button>` + (ledgerExpanded ? `<table class="ledger-table"><thead><tr><th>\u680F\u4F4D</th><th>\u786E\u8BA4\u503C</th><th>\u6765\u6E90</th><th>\u4F9D\u636E</th></tr></thead><tbody>${ledgerRows}</tbody></table>` : "") + '<div><button type="button" class="primary-btn" data-action="restart-scene">\u518D\u5199\u4E00\u4EFD</button></div></div>' : "") + "</article>";
  }
  function renderProseDesktopDock() {
    if (!state || state.finalized) return "";
    const doc = buildProseDoc(state);
    const whisperHtml = renderProseWhisperHtml(doc);
    const showInputRow = policy.capabilities.voice || policy.capabilities.scan || policy.capabilities.textAssist;
    if (!whisperHtml && !showInputRow) return "";
    const ph = policy.copy.assistPlaceholder || "\u968F\u53E3\u8BF4\u4E00\u53E5\u6216\u8D34\u4E00\u6BB5\u8BDD\uFF0C\u81EA\u52A8\u5199\u8FDB\u4E0A\u65B9\u4FE1\u91CC\uFF08Enter \u53D1\u9001\uFF09\u2026";
    return '<div class="lp-desktop-dock"><div class="lp-desktop-dock-inner" data-el="dropZone">' + whisperHtml + (recording ? `<div style="padding:8px 12px 0;">${renderVoiceCapsuleHtml()}</div>` : "") + (showInputRow ? '<div class="lp-desktop-input-row">' + (policy.capabilities.voice ? `<button type="button" class="vn-tool-pill${recording ? " recording" : ""}" data-action="toggle-voice">${uiIcon(recording ? "stop" : "mic", { size: 14 })} ${recording ? "\u505C\u6B62" : "\u8BF4\u8BDD"}</button>` : "") + (policy.capabilities.scan ? `<button type="button" class="vn-tool-pill" data-action="open-scan-sheet">${uiIcon("camera", { size: 14 })} \u62CD\u8BC1\u4EF6</button>` : "") + (policy.capabilities.textAssist ? `<input type="text" data-el="proseDesktopInput" class="m-dock-inline-input" placeholder="${esc(ph)}" /><button type="button" class="m-dock-send" data-action="submit-prose-desktop" aria-label="\u53D1\u9001"${busyLabel ? " disabled" : ""}>${uiIcon("send", { size: 15 })}</button>` : "") + "</div>" : "") + "</div></div>";
  }
  function renderProseMobileShell() {
    if (!state) return "";
    const d = state.directive;
    const fin = state.finalized;
    const doc = buildProseDoc(state);
    const canOneClickAdvance = !fin && d.conflicts.length === 0 && (d.missingExceptions || []).length === 0 && d.pendingHypotheses.length > 0;
    const canSwitchFlow = policy.allowedViews.includes("flow");
    const flowLabel = policy.copy.flowToggleLabel || "\u586B\u5199";
    const navRight = !fin ? `<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;"><span class="vn-dossier-ratio${frameMotion.ratioJustIncreased ? " anim-ratio-bump" : ""}" style="font-size:11.5px;padding:2px 8px;">${doc.settledCount}/${doc.totalTracked}</span>` + (d.mode !== "sovereign_signoff" && canSwitchFlow ? `<button type="button" class="m-nav-link" data-action="set-ui-mode" data-ui="flow" data-el="toggleViewBtn">${uiIcon("layers", { size: 13 })} ${esc(flowLabel)}</button>` : "") + "</div>" : `<span class="lp-editorial-seal" style="padding:2px 8px;font-size:11px;transform:none;">\u5DF2\u843D\u6B3E</span>`;
    const vaultBannerHtml = !fin ? renderVaultEntryBanner() : "";
    const recallHtml = !fin && d.mode === "evidence_canvas" && d.recallCount > 0 && !vaultBannerHtml ? `<div class="recall-banner" style="margin:0;padding:9px 12px;"><span style="font-size:12.5px;">\u6863\u6848\u53EF\u5199\u5B9E <strong>${d.recallCount}</strong> \u5904</span><button type="button" class="recall-btn" data-action="apply-recall" style="min-height:32px;padding:4px 12px;">\u4E00\u952E\u5E26\u5165</button></div>` : "";
    const ledgerCards = fin ? (fin.provenanceLedger || []).map((e) => {
      const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === e.key);
      const val = f ? showFullPii ? f.displayValue : f.maskedValue : String(fin.data?.[e.key] ?? "");
      return `<div style="padding:9px 12px;border-bottom:1px solid var(--line);font-size:12px;"><div style="display:flex;justify-content:space-between;gap:8px;"><span style="color:var(--muted);">${esc(e.label)}</span><strong>${esc(val)}</strong></div><div style="color:var(--muted);margin-top:2px;font-size:11px;">${esc(e.sourceSummary)} \xB7 ${esc(e.reason)}</div></div>`;
    }).join("") : "";
    const bodyHtml = `<div class="lp-mobile-page${frameMotion.welcomeJustEntered ? " anim-welcome-in" : ""}" data-el="proseMobilePage"><div class="lp-doc-head"><div style="min-width:0;"><h1 class="lp-doc-title">${esc(fin ? state.scene.issuedTitle : doc.title)}</h1><p class="lp-doc-sub">${esc(fin ? `\u5DF2\u6838\u9A8C\u5C01\u7BB1 \xB7 ${new Date(fin.submittedAt).toLocaleTimeString("zh-CN")}` : doc.subtitle)}</p></div>` + (fin ? `<span class="lp-editorial-seal">${uiIcon("seal", { size: 13 })} \u5DF2\u843D\u6B3E</span>` : `<button type="button" class="ghost-btn subtle" data-action="toggle-pii" style="padding:4px 8px;font-size:11.5px;display:inline-flex;align-items:center;gap:4px;">${uiIcon(showFullPii ? "eyeOff" : "eye", { size: 13 })} ${showFullPii ? "\u9690\u53F7" : "\u660E\u6587"}</button>`) + "</div>" + vaultBannerHtml + recallHtml + renderActiveHandoffsBar() + renderProseParagraphsHtml(doc) + renderPipelineStripHtml() + (isEnriching ? '<div class="shimmer-row"><span class="spinner"></span>\u6B63\u5728\u6838\u9A8C\u5730\u70B9\u4E0E\u5355\u4F4D\u4FE1\u606F\u2026</div>' : "") + renderProseStartersHtml(true) + (!fin ? renderProseSignoffHtml(true) : "") + (fin ? `<div class="lp-signoff-section"><div class="vault-save-card"><span>${uiIcon("vault", { size: 15 })} ${vaultSavedJustNow > 0 ? `\u5DF2\u5B58\u5165\u672C\u673A\u8D44\u6599\u888B\uFF08${vaultSavedJustNow} \u9879\uFF09` : "\u5B58\u5165\u672C\u673A\u8D44\u6599\u888B\uFF0C\u4E0B\u6B21 1 \u79D2\u590D\u7528\uFF1F"}</span>` + (vaultSavedJustNow > 0 ? `<span style="font-weight:700;">${uiIcon("check", { size: 14 })}</span>` : '<button type="button" class="vn-confirm-btn" data-action="save-to-vault" style="padding:5px 11px;font-size:12px;">\u5B58\u5165</button>') + `</div><button type="button" class="ghost-btn" data-action="toggle-ledger" style="min-height:40px;">${ledgerExpanded ? "\u6536\u8D77\u4FE1\u606F\u6765\u6E90\u8BB0\u5F55 \u25B4" : `\u67E5\u770B\u4FE1\u606F\u6765\u6E90\u8BB0\u5F55 (${fin.provenanceLedger?.length || 0}\u9879) \u25BE`}</button>` + (ledgerExpanded ? `<div class="card" style="overflow:hidden;">${ledgerCards}</div>` : "") + "</div>" : "") + "</div>";
    const whisperHtml = !fin && !activeTrayKey ? renderProseWhisperHtml(doc) : "";
    const sovereignDone = areSovereignFieldsComplete(state);
    const hasSovereignStep = state.sovereignFields.some((sf) => sf.required);
    const dockHtml = fin ? '<button type="button" class="m-dock-cta" data-action="restart-scene">\u518D\u5199\u4E00\u4EFD</button>' : d.mode === "sovereign_signoff" ? hasSovereignStep && !sovereignDone ? `<button type="button" class="m-dock-cta" data-action="open-signoff-sheet" data-el="openSignoffSheetBtn">\u6838\u5BF9\u65E0\u8BEF\uFF0C\u53BB\u7B7E\u5B57\u843D\u6B3E \u2193</button>` : `<button type="button" class="m-dock-cta ready-green" data-action="finalize" data-el="mobileFinalizeBtn">\u2713 ${esc(getSubmitCta(state))}</button>` : renderMobileVNextThumbDock(canOneClickAdvance);
    const now = /* @__PURE__ */ new Date();
    const clock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    return `<div class="m-preview-wrap"><div class="m-phone-frame"><div class="m-status"><span>${clock}</span><div class="m-notch"></div><span>5G \xB7 100%</span></div><div class="m-nav"><button type="button" class="m-scene-btn" data-action="open-sheet" data-sheet="scene"><span class="brand-dot" style="width:22px;height:22px;font-size:11px;border-radius:6px;flex-shrink:0;">\u667A</span><span class="m-scene-name">${esc(state.scene.title)}</span><span style="font-size:11px;color:var(--muted);">\u25BE</span></button>${navRight}</div><div class="lp-filament-track"><div class="lp-filament-fill" style="width:${fin ? 100 : Math.max(doc.settledCount > 0 ? 8 : 0, doc.percent)}%;"></div></div><div class="m-scroll" data-el="mobileScroll" style="padding:0;">${bodyHtml}</div>` + whisperHtml + `<div class="m-dock">${dockHtml}</div>` + (recording ? `<div class="m-voice-hud${voiceSlideCancel ? " cancel" : ""}${frameMotion.hudJustOpened ? " anim-hud-in" : ""}"><div class="m-voice-hud-top"><span class="live-dot"></span><span data-el="voiceClock">${formatClock(Date.now() - voiceStartAt)}</span></div><div class="m-eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="m-voice-hud-title">${voiceSlideCancel ? "\u677E\u624B\u53D6\u6D88\u5F55\u97F3" : "\u6B63\u5728\u8046\u542C\u2026"}</div><div class="m-voice-hud-live${voiceLiveText ? "" : " empty"}" data-el="voiceLiveText">${voiceLiveText ? `${esc(voiceLiveText)}<span class="live-caret"></span>` : '\u8BF7\u76F4\u63A5\u8BF4\u8BDD\uFF0C\u5B57\u4F1A\u5199\u8FDB\u4FE1\u91CC\u2026<span class="live-caret"></span>'}</div><div class="m-voice-hud-sub">${voiceSlideCancel ? "\u5DF2\u4E0A\u6ED1\u81F3\u53D6\u6D88\u533A" : voiceGesture ? "\u677E\u5F00\u7ED3\u675F\u5E76\u843D\u58A8 \xB7 \u4E0A\u6ED1\u53D6\u6D88" : "\u8BF4\u5B8C\u70B9\u300C\u23F9 \u505C\u6B62\u300D\u843D\u58A8"}</div></div>` : "") + renderProseTrayHtml(doc, false) + renderMobileSheet() + "</div></div>";
  }
  function renderEmbeddedShell() {
    if (!state) return "";
    const d = state.directive;
    const fin = state.finalized;
    const isEn = isEnglishScene(state);
    const isDirect = state.scene.category === "direct" && uiExperience === "flow" && !policy.allowedViews.includes("prose") && !policy.allowedViews.includes("classic");
    const classicNow = !isDirect && uiExperience === "classic";
    const proseNow = !isDirect && !classicNow && isProseActive();
    const doc = buildProseDoc(state);
    const plan = buildFocusDeckPlan(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
    const ctaText = getSubmitCta(state);
    if (fin) {
      const renderDefaultFin = () => `<div class="apf-embedded-wrap" data-el="embeddedRoot"><div class="lp-stationery complete" style="padding:20px 18px;box-shadow:none;"><div class="lp-doc-head" style="padding-bottom:10px;"><div><h2 class="lp-doc-title" style="font-size:18px;">${esc(state.scene.issuedTitle)}</h2><p class="lp-doc-sub">${isEn ? "Verified & synced to host" : "\u5DF2\u6838\u9A8C\u56DE\u4F20\u5BBF\u4E3B\u7CFB\u7EDF"} \xB7 ${new Date(fin.submittedAt).toLocaleTimeString(isEn ? "en-US" : "zh-CN")}</p></div><span class="lp-editorial-seal" style="font-size:11.5px;padding:3px 9px;">${uiIcon("seal", { size: 13 })} ${isEn ? "Sealed" : "\u5DF2\u843D\u6B3E"}</span></div><div style="margin-top:14px;">${renderProseParagraphsHtml(doc)}</div><div style="margin-top:14px;"><button type="button" class="ghost-btn" data-action="restart-scene">${isEn ? "Start Over" : "\u91CD\u65B0\u586B\u5199"}</button></div></div></div>`;
      if (slotRenderers.renderFinalized) {
        const custom = slotRenderers.renderFinalized(state, {
          state,
          requestRender: () => render(),
          renderDefault: renderDefaultFin
        });
        if (custom !== null && custom !== void 0) return custom;
      }
      return renderDefaultFin();
    }
    if (isDirect) {
      const nonSovGroups = state.allGroups.map((g) => ({ ...g, fields: g.fields.filter((f) => !f.isSovereign && f.visible) })).filter((g) => g.fields.length > 0);
      const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
      const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
      return '<div class="apf-embedded-wrap" data-el="embeddedRoot">' + renderVaultEntryBanner() + renderConflictCard(d.conflicts) + '<div class="card" style="padding:var(--card-pad, 14px);"><div class="field-stack" style="gap:var(--field-gap, 12px);">' + nonSovGroups.flatMap((g) => g.fields).map(
        (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}${f.sourceTag ? ` <span class="micro-src">${esc(f.sourceTag)}</span>` : ""}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + renderControlHtml(f) + "</div>"
      ).join("") + agreeFields.map((af) => {
        const checked = af.value === true || af.value === 1 || af.value === "1";
        return `<label class="agree-row" style="padding:9px 11px;margin:0;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
      }).join("") + sigFields.map(
        (sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">\u91CD\u5199</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}" style="height:108px;"></canvas></div>`
      ).join("") + '</div><div style="margin-top:14px;display:flex;gap:8px;align-items:center;">' + (policy.capabilities.scan ? `<button type="button" class="ghost-btn" data-action="open-scan-sheet" style="min-height:40px;flex-shrink:0;">${uiIcon("camera", { size: 15 })} \u62CD\u56FE</button>` : "") + `<button type="button" class="primary-btn full" data-action="finalize-micro" style="min-height:40px;">${esc(ctaText)}</button></div></div></div>`;
    }
    const segs = plan.chapters.map((c) => {
      const isAct = plan.activeChapter?.id === c.id;
      const cls = c.isComplete ? " done" : c.hypFields.length > 0 ? " hyp" : isAct ? " active" : "";
      return `<span class="m-wallet-seg${cls}" title="${esc(c.title)}"></span>`;
    }).join("");
    const canSwitchProse = policy.allowedViews.includes("prose") && policy.allowedViews.includes("flow");
    const proseLabel = policy.copy.proseToggleLabel || (isEn ? "Prose Review" : "\u8A00\u7B3A\u6838\u5BF9");
    const flowLabel = policy.copy.flowToggleLabel || (isEn ? "Focus Flow" : "\u805A\u7126\u586B\u5199");
    const topBar = `<div class="apf-emb-bar"><div class="apf-emb-segs">${segs}</div><span class="vn-dossier-ratio" style="font-size:11.5px;padding:2px 8px;">${plan.settledCount}/${plan.totalTracked}</span>` + (classicNow ? `<span class="source-tag">${isEn ? "Classic List" : "\u5168\u91CF\u6E05\u5355"}</span>` : d.mode !== "sovereign_signoff" ? canSwitchProse ? `<button type="button" class="ghost-btn" data-action="set-ui-mode" data-ui="${proseNow ? "flow" : "prose"}" data-el="embToggleViewBtn" style="padding:4px 10px;font-size:12px;">${uiIcon(proseNow ? "layers" : "doc", { size: 13 })} ${esc(proseNow ? flowLabel : proseLabel)}</button>` : "" : `<span class="source-tag">${isEn ? "Final Review" : "\u7EC8\u5BA1\u6838\u5BF9"}</span>`) + "</div>";
    const renderEmbeddedConfidenceBadge = (f) => {
      if (f.tier === "conflict") {
        return `<span class="apf-tier-badge conflict">${isEn ? "\u26A0 Conflict" : "\u26A0 \u51B2\u7A81\u5F85\u88C1"}</span>`;
      }
      if (f.tier === "hypothesis") {
        return `<span class="apf-tier-badge hyp">${isEn ? "\u2726 Inferred" : "\u2726 \u63A8\u6F14\u5F85\u6838"}</span>`;
      }
      if (f.tier === "weak") {
        return `<span class="apf-tier-badge weak">${isEn ? "\u25CB Weak hint" : "\u25CB \u5F31\u5EFA\u8BAE"}</span>`;
      }
      if (f.tier === "verified" && f.displayValue) {
        return `<span class="apf-tier-badge verified">${isEn ? "\u2713 Verified" : "\u2713 \u5DF2\u6838\u9A8C"}</span>`;
      }
      return f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : "";
    };
    const renderEmbeddedHypothesesBanner = () => {
      const hyps = d.pendingHypotheses || [];
      if (hyps.length === 0) return "";
      return `<div class="apf-emb-hyp-card" data-el="embHypBanner"><div class="apf-emb-hyp-head"><span>${isEn ? `\u2726 Inferred (${hyps.length}) \xB7 Confirm or edit` : `\u2726 \u5173\u8054\u63A8\u6F14\uFF08${hyps.length} \u9879\uFF09\xB7 \u8BF7\u6838\u5BF9`}</span><button type="button" class="vn-confirm-btn" data-action="confirm-all-hyps" style="min-height:28px;padding:3px 10px;font-size:11.5px;">${isEn ? "\u2713 Confirm All" : "\u2713 \u5168\u90E8\u786E\u8BA4"}</button></div>` + hyps.map((h) => {
        const bandLabel = h.confidenceBand === "high" ? isEn ? "High" : "\u9AD8\u7F6E\u4FE1" : isEn ? "Medium" : "\u4E2D\u7F6E\u4FE1";
        return `<div class="apf-emb-hyp-row"><div class="apf-emb-hyp-info"><div class="apf-emb-hyp-main"><strong>${esc(h.label)}</strong>: <span>${esc(h.displayValue)}</span> <span class="apf-tier-badge hyp">${bandLabel}</span></div>` + (h.reason ? `<div class="apf-emb-hyp-reason">${esc(h.reason)}</div>` : "") + `</div><div class="apf-emb-hyp-acts"><button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(h.key)}" style="min-height:28px;padding:3px 9px;font-size:11.5px;">\u2713</button><button type="button" class="m-touch-mini" data-action="reject-hyp" data-key="${esc(h.key)}" style="min-height:28px;padding:3px 8px;">\xD7</button></div></div>`;
      }).join("") + "</div>";
    };
    const renderEmbeddedWeakSuggestions = () => {
      const weaks = d.weakSuggestions || [];
      if (weaks.length === 0) return "";
      return `<div class="apf-weak-strip" data-el="embWeakStrip"><div class="apf-weak-title">${isEn ? "\u25CB Optional weak suggestions (low confidence \xB7 tap to adopt)" : "\u25CB \u53EF\u9009\u5F31\u5EFA\u8BAE\uFF08\u4F4E\u7F6E\u4FE1 \xB7 \u4E0D\u9884\u9009\uFF0C\u8F7B\u70B9\u91C7\u7EB3\uFF09"}</div><div class="apf-weak-pills">` + weaks.map(
        (w) => `<span class="apf-weak-pill"><button type="button" class="apf-weak-accept" data-action="confirm-one-hyp" data-key="${esc(w.key)}" title="${esc(w.reason || "")}">+ ${esc(w.label)}\uFF1A<strong>${esc(w.displayValue)}</strong></button><button type="button" class="apf-weak-dismiss" data-action="reject-hyp" data-key="${esc(w.key)}" aria-label="${isEn ? "Dismiss" : "\u5FFD\u7565"}">\xD7</button></span>`
      ).join("") + "</div></div>";
    };
    let mainBlock = "";
    if (classicNow) {
      const nonSovGroups = state.allGroups.map((g) => ({ ...g, fields: g.fields.filter((f) => !f.isSovereign && f.visible) })).filter((g) => g.fields.length > 0);
      const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
      const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
      const groupsHtml = nonSovGroups.map(
        (g) => `<div class="card apf-classic-group" style="padding:var(--card-pad, 15px);box-shadow:none;"><div class="vn-focus-head" style="margin-bottom:10px;"><h3 class="vn-focus-title" style="font-size:14.5px;">${esc(g.title)}</h3><span style="font-size:11.5px;color:var(--muted);">${g.fields.length} ${isEn ? "fields" : "\u9879"}</span></div><div class="field-stack" style="gap:var(--field-gap, 12px);">` + g.fields.map(
          (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""} ${renderEmbeddedConfidenceBadge(f)}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + renderControlHtml(f) + "</div>"
        ).join("") + "</div></div>"
      ).join("");
      const sovBlock = agreeFields.length > 0 || sigFields.length > 0 ? `<div class="card" style="padding:var(--card-pad, 15px);box-shadow:none;display:flex;flex-direction:column;gap:10px;"><div style="font-size:12px;font-weight:700;color:var(--muted);">${isEn ? "Sovereign Red Line \xB7 Human Confirmation Only" : "\u4E3B\u6743\u7EA2\u7EBF \xB7 \u4EC5\u9650\u672C\u4EBA\u624B\u52A8\u786E\u8BA4"}</div>` + agreeFields.map((af) => {
        const checked = af.value === true || af.value === 1 || af.value === "1";
        return `<label class="agree-row" style="padding:9px 11px;margin:0;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
      }).join("") + sigFields.map(
        (sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">${isEn ? "Clear" : "\u91CD\u5199"}</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}" style="height:108px;"></canvas></div>`
      ).join("") + `<button type="button" class="primary-btn full" data-action="finalize-micro" style="min-height:42px;">${esc(ctaText)}</button></div>` : `<button type="button" class="primary-btn full" data-action="finalize-micro" style="min-height:42px;">${esc(ctaText)}</button>`;
      mainBlock = renderActiveHandoffsBar() + renderConflictCard(d.conflicts) + renderEmbeddedHypothesesBanner() + renderEmbeddedWeakSuggestions() + '<div class="apf-classic-stack" data-el="classicFormRoot" style="display:flex;flex-direction:column;gap:12px;">' + groupsHtml + sovBlock + "</div>";
    } else if (proseNow) {
      mainBlock = renderConflictCard(d.conflicts) + renderEmbeddedHypothesesBanner() + renderEmbeddedWeakSuggestions() + '<div class="lp-stationery" style="padding:18px 18px 20px;box-shadow:none;">' + renderActiveHandoffsBar() + renderProseParagraphsHtml(doc) + renderProseSignoffHtml(false) + "</div>";
    } else if (d.mode === "sovereign_signoff") {
      mainBlock = renderEmbeddedWeakSuggestions() + '<div class="card" style="padding:var(--card-pad, 16px);box-shadow:none;">' + renderProseSignoffHtml(false) + "</div>";
    } else {
      const activeChap = plan.activeChapter;
      const chapTabs = '<div class="m-vn-chap-scroll" style="padding:0;">' + plan.chapters.map((c) => {
        const isAct = activeChap?.id === c.id;
        const remain = c.pendingFields.length + c.hypFields.length;
        return `<button type="button" class="vn-chap-pill${isAct ? " active" : c.isComplete ? " done" : ""}" data-action="pick-chapter" data-chapter="${esc(c.id)}" style="padding:4px 10px;font-size:11.5px;"><span>${esc(c.title)}</span><span class="vn-chap-badge">${c.isComplete ? "\u2713" : remain}</span></button>`;
      }).join("") + "</div>";
      const echo = plan.echo;
      const hasLiveContext = Boolean(activeChap && (activeChap.hypFields.length > 0 || activeChap.hasPartialHint || plan.settledCount > 0 && recentTouchedKeys.size > 0));
      const settledSummaryFields = (state.dossierFields || []).slice(0, 8);
      const fallbackPendingCard = `<div class="m-focus-card" style="box-shadow:none;" data-el="focusCard"><div class="vn-focus-head" style="margin-bottom:4px;"><h3 class="vn-focus-title" style="font-size:15px;">${isEn ? "Extracted Dossier Summary" : "\u5DF2\u81EA\u52A8\u586B\u9F50\u4FE1\u606F\u6C47\u603B"}</h3><span class="vn-dossier-ratio" style="font-size:11.5px;padding:2px 8px;">${plan.settledCount}/${plan.totalTracked}</span></div>` + (settledSummaryFields.length > 0 ? '<div class="verified-grid" style="border-top:none;padding:2px 0;background:transparent;grid-template-columns:1fr;">' + settledSummaryFields.map(
        (sf) => `<div class="fact-chip" style="background:var(--surface-soft);border-color:var(--line);display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="font-size:12px;color:var(--muted);">${esc(sf.label)}</span><span style="font-size:13px;font-weight:600;color:var(--ink);text-align:right;">${esc(sf.maskedValue || sf.displayValue)}</span></div>`
      ).join("") + "</div>" : "") + (canSwitchProse ? `<button type="button" class="ghost-btn full" data-action="set-ui-mode" data-ui="prose" style="margin-top:4px;">${isEn ? "Open Living Prose Review \u2192" : "\u5207\u6362\u5230\u8A00\u7B3A\u5168\u6587\u6838\u5BF9 \u2192"}</button>` : "") + renderProseSignoffHtml(false) + "</div>";
      const chapExtraFields = activeChap && activeChap.pendingFields.length === 0 && activeChap.hypFields.length === 0 ? activeChap.fields : [];
      mainBlock = chapTabs + renderActiveHandoffsBar() + renderConflictCard(d.conflicts) + renderEmbeddedWeakSuggestions() + (activeChap ? `<div class="m-focus-card" style="box-shadow:none;" data-el="focusCard"><div class="vn-focus-head" style="margin-bottom:0;"><h3 class="vn-focus-title" style="font-size:15px;">${esc(activeChap.title)}</h3><div style="display:flex;align-items:center;gap:6px;"><span style="font-size:11.5px;color:var(--muted);">${isEn ? `${activeChap.pendingFields.length + activeChap.hypFields.length} left` : `\u5269 ${activeChap.pendingFields.length + activeChap.hypFields.length} \u9879`}</span>` + (policy.capabilities.relay && transport.createHandoff && activeChap.pendingFields.length > 0 && isChapterDelegatable(activeChap) ? `<button type="button" class="ghost-btn" data-action="open-para-relay" data-keys="${esc(activeChap.pendingFields.map((f) => f.key).join(","))}" data-role="${isEn ? "Teammate" : "\u534F\u4F5C\u540C\u4E8B"}" data-el="embRelayBtn" style="padding:4px 9px;font-size:11.5px;">${uiIcon("relay", { size: 12 })} ${isEn ? "Delegate" : "\u7529\u7ED9 TA"}</button>` : "") + "</div></div>" + (echo && hasLiveContext ? `<div class="vn-echo${activeChap.hypFields.length > 0 || activeChap.hasPartialHint ? " cobalt" : ""}" style="padding:9px 11px;margin-bottom:0;"><div class="vn-echo-head" style="font-size:12.5px;">${esc(echo.headline)}</div>` + (echo.detail ? `<div class="vn-echo-detail" style="font-size:12px;">${esc(echo.detail)}</div>` : "") + "</div>" : "") + activeChap.hypFields.map((hf) => {
        const hypObj = (d.pendingHypotheses || []).find((h) => h.key === hf.key);
        const disp = hypObj?.displayValue || hf.displayValue || String(hypObj?.value ?? hf.value ?? "");
        const reason = hypObj?.reason || hf.claimReason || (isEn ? "Inferred" : "\u5173\u8054\u63A8\u6F14");
        return `<div class="vn-inline-hyp" style="padding:11px;margin-bottom:0;"><div class="vn-inline-hyp-k">${isEn ? "Suggested \xB7 " : "\u987A\u624B\u5E2E\u4F60\u8865\u9F50 \xB7 "}${esc(hf.label)}</div><div class="vn-inline-hyp-v" style="font-size:15px;">${esc(disp)}</div><div class="vn-inline-hyp-r">${esc(reason)}</div><div class="vn-inline-hyp-btns"><button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(hf.key)}" style="min-height:34px;padding:5px 12px;">${isEn ? "\u2713 Confirm" : "\u2713 \u5BF9\uFF0C\u5C31\u8FD9\u4E2A"}</button><button type="button" class="m-touch-mini" data-action="open-tray" data-key="${esc(hf.key)}">${isEn ? "Edit" : "\u6539"}</button><button type="button" class="m-touch-mini" data-action="reject-hyp" data-key="${esc(hf.key)}">\xD7</button></div></div>`;
      }).join("") + (activeChap.pendingFields.length > 0 || chapExtraFields.length > 0 ? '<div class="field-stack" style="gap:var(--field-gap, 12px);">' + (activeChap.pendingFields.length > 0 ? activeChap.pendingFields : chapExtraFields).map(
        (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + renderControlHtml(f, { inlineSaveBtn: true }) + "</div>"
      ).join("") + "</div>" : "") + "</div>" : fallbackPendingCard);
    }
    const showAssistRow = policy.capabilities.scan || policy.capabilities.voice || policy.capabilities.textAssist;
    const assistPh = d.mode === "sovereign_signoff" ? isEn ? "Need a last-minute edit? Speak or type here\u2026" : "\u8FD8\u8981\u8865\u5145\u6216\u4FEE\u6539\u67D0\u4E00\u9879\uFF1F\u76F4\u63A5\u8BF4\u6216\u8F93\u5165\u2026" : policy.copy.assistPlaceholder || (isEn ? `Speak or paste details (e.g. "I'm Alice, alice@acme.dev...")` : "\u8D34\u4E00\u6BB5\u8BDD\u6216\u8BF4\u4E00\u53E5\uFF08\u5982\uFF1A\u51FA\u5DEE\u53BB\u4E0A\u6D77\uFF0C\u9AD8\u94C12\u4EBA\uFF09\u2026");
    const inlineAssist = showAssistRow ? '<div class="apf-emb-action-bar" data-el="dropZone">' + (policy.capabilities.scan ? `<button type="button" class="m-fab" data-action="open-scan-sheet" data-el="embScanBtn" aria-label="${isEn ? "Scan document or card" : "\u62CD\u8BC1\u4EF6\u6216\u540D\u7247"}" style="width:38px;height:38px;">${uiIcon("camera", { size: 17 })}</button>` : "") + (policy.capabilities.voice ? `<button type="button" class="m-fab${recording ? " recording" : ""}" data-action="toggle-voice" data-el="embVoiceBtn" aria-label="${isEn ? "Voice input" : "\u8BF4\u8BDD\u8F93\u5165"}" style="width:38px;height:38px;">${uiIcon(recording ? "stop" : "mic", { size: 17 })}</button>` : "") + (policy.capabilities.textAssist ? `<input type="text" data-el="embeddedInlineInput" class="apf-emb-input" placeholder="${esc(assistPh)}" /><button type="button" class="m-dock-send" data-action="submit-embedded-inline" aria-label="${isEn ? "Extract & Fill" : "\u6574\u7406\u586B\u5165"}" style="width:36px;height:36px;">${uiIcon("send", { size: 15 })}</button>` : "") + "</div>" : "";
    return '<div class="apf-embedded-wrap" data-el="embeddedRoot">' + topBar + renderVaultEntryBanner() + mainBlock + renderPipelineStripHtml() + inlineAssist + "</div>";
  }
  function renderVNextLivingDossier(plan) {
    if (!state) return "";
    const d = state.directive;
    const hyps = d.pendingHypotheses || [];
    const hypByKey = new Map(hyps.map((h) => [h.key, h]));
    const evList = (d.evidenceList || []).filter((ev) => ev.kind !== "manual_edit");
    const isAllReady = plan.pendingCount === 0 && hyps.length === 0 && d.conflicts.length === 0;
    const isWelcome = d.mode === "evidence_canvas" && !selectedChapterId;
    const activeChapId = isWelcome ? "" : plan.activeChapter?.id || "";
    const sectionsHtml = plan.chapters.map((chap) => {
      const rowsHtml = chap.fields.map((f) => {
        const hypObj = hypByKey.get(f.key);
        const isHyp = f.tier === "hypothesis" || Boolean(hypObj);
        const isConflict = f.tier === "conflict";
        const isVerified = f.tier === "verified" || Boolean(f.displayValue && !isHyp && !isConflict);
        const hasPartial = !isVerified && !isHyp && Boolean(f.claimReason && typeof f.value === "string" && f.value.trim());
        const settledGlow = justSettledKeys.has(f.key) ? " just-settled" : "";
        const inActiveChap = chap.id === activeChapId && !isVerified ? " active-focus" : "";
        const cls = isConflict ? " conflict" : isHyp ? " hyp" : "";
        const dotCls = isConflict ? " conflict" : isHyp ? " hyp" : isVerified ? " verified" : hasPartial ? " partial" : "";
        const hypDisp = hypObj?.displayValue || f.displayValue || String(hypObj?.value ?? f.value ?? "");
        const displayVal = isVerified ? showFullPii ? f.displayValue : f.maskedValue : isHyp ? hypDisp : hasPartial ? `${String(f.value)}\u2026` : "";
        const rowAction = isVerified || isHyp ? "edit-inline" : "focus-dossier-field";
        return `<div class="vn-row${cls}${inActiveChap}${settledGlow}" data-action="${rowAction}" data-key="${esc(f.key)}" data-chapter="${esc(chap.id)}"><span class="vn-row-k"><span class="vn-dot${dotCls}"></span>${esc(f.label)}</span><span class="vn-row-v">` + (isVerified ? `<span class="vn-val-text">${esc(displayVal)}</span>` + (f.sourceTag ? `<span class="vn-row-meta">${esc(f.sourceTag)}</span>` : "") : isHyp ? `<span class="vn-val-hyp">${esc(displayVal)}</span><span class="vn-row-meta" style="color:var(--indigo-ink);">\u5F85\u786E\u8BA4\u63A8\u6F14</span>` : hasPartial ? `<span class="vn-val-partial">${esc(displayVal)}</span><span class="vn-row-meta">\u5F85\u8865\u8BE6\u7EC6\u95E8\u724C</span>` : '<span class="vn-val-empty">\u5F85\u8865\u5145</span>') + "</span></div>" + (editingKey === f.key && editingZone === "dossier" ? `<div style="margin:6px 0 10px;">${renderInlineEditor(f.key)}</div>` : "");
      }).join("");
      return `<div class="vn-d-sec"><div class="vn-d-sec-head" data-action="pick-chapter" data-chapter="${esc(chap.id)}"><span>${esc(chap.title)}</span><span>${chap.isComplete ? "\u2713 \u5DF2\u9F50" : `${chap.filledCount}/${chap.totalCount}`}</span></div>` + rowsHtml + "</div>";
    }).join("");
    const dossierTitle = state.scene.title.replace(/补充表$|表$/, "\u51ED\u8BC1");
    return `<aside class="vn-dossier${isAllReady ? " complete" : ""}" data-el="livingDossier"><div class="vn-dossier-head"><div class="vn-dossier-title-row"><h2 class="vn-dossier-title">${esc(dossierTitle)}</h2><span class="vn-dossier-ratio${frameMotion.ratioJustIncreased ? " anim-ratio-bump" : ""}">${plan.settledCount} / ${plan.totalTracked}</span></div><div class="vn-dossier-track"><div class="vn-dossier-fill" style="width:${Math.max(plan.settledCount > 0 ? 10 : 0, plan.percent)}%;"></div></div><div class="vn-dossier-meta"><span>${isAllReady ? "\u2713 \u5168\u90E8\u4FE1\u606F\u5DF2\u5C31\u4F4D\uFF0C\u53EF\u7B7E\u5B57\u5C01\u7BB1" : "\u5B9E\u65F6\u51ED\u8BC1 \xB7 \u70B9\u4EFB\u610F\u884C\u76F4\u63A5\u4FEE\u6539\u6216\u8DF3\u8F6C"}</span><button type="button" class="ghost-btn subtle" data-action="toggle-pii" style="padding:2px 8px;font-size:11.5px;">${showFullPii ? "\u9690\u53F7" : "\u660E\u6587"}</button></div></div>` + (hyps.length > 0 ? `<div class="vn-dossier-hyp-banner"><span>\u2726 ${hyps.length} \u9879\u667A\u80FD\u63A8\u6F14\u5F85\u786E\u8BA4</span><button type="button" class="vn-confirm-btn" data-action="confirm-all-hyps" style="padding:4px 10px;font-size:11.5px;">\u5168\u90E8\u786E\u8BA4 \u2713</button></div>` : "") + `<div class="vn-dossier-body">${sectionsHtml}</div><div class="vn-dossier-foot">` + (evList.length > 0 ? '<div class="vn-ev-pills">' + evList.slice(-4).map((ev) => `<span class="vn-ev-pill">${ev.kind === "image" ? "\u{1F4F7} " : ev.kind === "handoff" ? "\u{1F91D} " : "\u{1F4AC} "}${esc(ev.summary)}</span>`).join("") + "</div>" : '<span style="font-size:11.5px;color:#8a8378;">\u6BCF\u9879\u6765\u6E90\u81EA\u52A8\u7559\u75D5\uFF0C\u63D0\u4EA4\u524D\u53EF\u968F\u65F6\u6838\u5BF9</span>') + (renderTimingReceiptHtml() || "") + "</div></aside>";
  }
  function renderVNextComposer(opts = {}) {
    const compact = Boolean(opts.compact);
    const ph = opts.placeholder || (compact ? "\u76F4\u63A5\u56DE\u7B54\u4E0A\u9762\u7684\u95EE\u9898\uFF0C\u6216\u8DE8\u9898\u968F\u53E3\u8865\u5145\u5176\u4ED6\u4FE1\u606F / \u62D6\u5165\u8BC1\u4EF6\u622A\u56FE\uFF08Enter \u53D1\u9001\uFF09\u2026" : "\u50CF\u548C\u987E\u95EE\u804A\u5929\u4E00\u6837\u968F\u53E3\u8BF4\u8BF4\uFF0C\u6216\u8D34\u4E00\u6BB5\u7B80\u4ECB\u3001\u62D6\u5165\u540D\u7247/\u8BC1\u4EF6\u622A\u56FE\uFF08Enter \u7ACB\u5373\u6574\u7406\uFF09\u2026");
    return `<div class="vn-composer" data-el="dropZone"><textarea data-el="vnComposerInput" class="vn-composer-input${compact ? " compact" : ""}" rows="${compact ? 2 : 3}" placeholder="${esc(ph)}"></textarea>` + renderVoiceCapsuleHtml() + `<div class="vn-composer-bar"><div class="vn-composer-tools"><button type="button" class="vn-tool-pill${recording ? " recording" : ""}" data-action="toggle-voice">${recording ? "\u23F9 \u505C\u6B62\u5E76\u6574\u7406" : "\u{1F399} \u70B9\u51FB\u8BF4\u8BDD"}</button><button type="button" class="vn-tool-pill" data-action="pick-file">\u{1F4F7} \u4F20\u8BC1\u4EF6 / \u622A\u56FE</button><span class="shortcut-tip">${compact ? "Enter \u53D1\u9001 \xB7 \u968F\u65F6\u652F\u6301\u8DE8\u9898\u53E3\u8FF0" : "Enter \u7ACB\u5373\u6574\u7406 \xB7 \u652F\u6301\u62D6\u62FD\u6216 Cmd+V \u8D34\u56FE"}</span></div><button type="button" class="primary-btn" data-action="submit-vn-composer" style="padding:8px 18px;font-size:13px;"${busyLabel ? " disabled" : ""}>${busyLabel ? "\u6574\u7406\u4E2D\u2026" : compact ? "\u8865\u5145 \u2191" : "\u5F00\u59CB\u6574\u7406 \u2191"}</button></div>` + renderPipelineStripHtml() + "</div>";
  }
  function renderVNextDesktop() {
    if (!state) return "";
    if (state.finalized) return renderDesktopFinalized();
    const d = state.directive;
    const plan = buildFocusDeckPlan(state, {
      selectedChapterId,
      recentTouchedKeys,
      lastUtterance
    });
    if (d.mode === "sovereign_signoff") {
      const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
      const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
      const leftSignoff = `<div class="vn-left"><div class="vn-card"><div class="vn-kicker"><span class="vn-kicker-dot"></span>\u5168\u90E8\u8D44\u6599\u5DF2\u6536\u9F50 \xB7 \u6700\u540E\u4E00\u6B65</div><h1 class="vn-hero-title">\u6838\u5BF9\u53F3\u4FA7\u51ED\u8BC1\u5E76\u5B8C\u6210\u672C\u4EBA\u7B7E\u5B57</h1><p class="vn-hero-sub">\u53F3\u4FA7\u4EFB\u610F\u4E00\u9879\u4ECD\u53EF\u70B9\u51FB\u5FAE\u8C03\uFF1B\u786E\u8BA4\u65E0\u8BEF\u540E\u52FE\u9009\u5E76\u624B\u5199\u7B7E\u5B57\u5373\u53EF\u751F\u6210\u6B63\u5F0F\u56DE\u6267\u3002</p><div class="sign-zone" style="padding:4px 0 0;">` + agreeFields.map((af) => {
        const checked = af.value === true || af.value === 1 || af.value === "1";
        return `<label class="agree-row"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
      }).join("") + sigFields.map(
        (sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *\uFF08\u8BF7\u5728\u4E0B\u65B9\u6846\u5185\u624B\u5199\u7B7E\u540D\uFF09</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">\u91CD\u5199</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`
      ).join("") + `<button type="button" class="primary-btn full" data-action="finalize">${esc(state.scene.submitCta)}</button></div></div></div>`;
      return `<div class="vn-shell">${leftSignoff}${renderVNextLivingDossier(plan)}</div>`;
    }
    const activeChap = plan.activeChapter;
    const chapterRailHtml = '<div class="vn-chapter-rail" data-el="chapterRail">' + plan.chapters.map((c) => {
      const isAct = activeChap?.id === c.id;
      const remain = c.pendingFields.length + c.hypFields.length;
      const badge = c.isComplete ? "\u2713" : String(remain);
      return `<button type="button" class="vn-chap-pill${isAct ? " active" : c.isComplete ? " done" : ""}" data-action="pick-chapter" data-chapter="${esc(c.id)}"><span>${esc(c.title)}</span><span class="vn-chap-badge">${badge}</span></button>`;
    }).join("") + "</div>";
    const weakSuggestions = d.weakSuggestions || [];
    const weakHtml = weakSuggestions.length > 0 ? '<div class="weak-divider" style="margin-top:16px;"><div class="weak-label">\u53EF\u9009\u5F31\u5173\u8054\u5EFA\u8BAE\uFF08\u9ED8\u8BA4\u4E0D\u91C7\u7528\uFF0C\u70B9\u4E00\u4E0B\u586B\u5165\uFF09\uFF1A</div><div class="weak-list">' + weakSuggestions.map(
      (w) => `<button type="button" class="weak-pill" data-action="adopt-weak" data-key="${esc(w.key)}" title="${esc(w.reason)}">+ ${esc(w.label)}\uFF1A${esc(w.displayValue)}</button>`
    ).join("") + "</div></div>" : "";
    let focusCardHtml = "";
    if (activeChap) {
      const echo = plan.echo;
      const hasCobalt = activeChap.hypFields.length > 0 || activeChap.hasPartialHint;
      const echoHtml = echo ? `<div class="vn-echo${hasCobalt ? " cobalt" : ""}" data-el="contextualEcho"><div class="vn-echo-top"><span class="vn-echo-head">${esc(echo.headline)}</span></div>` + (echo.detail ? `<div class="vn-echo-detail">${esc(echo.detail)}</div>` : "") + (echo.prompt ? `<div class="vn-echo-prompt">${esc(echo.prompt)}</div>` : "") + "</div>" : "";
      const hypRowsHtml = activeChap.hypFields.map((hf) => {
        const hypObj = (d.pendingHypotheses || []).find((h) => h.key === hf.key);
        const disp = hypObj?.displayValue || hf.displayValue || String(hf.value ?? "");
        const reason = hypObj?.reason || hf.claimReason || "\u6839\u636E\u4E0A\u4E0B\u6587\u63A8\u6F14";
        return `<div class="vn-inline-hyp${frameMotion.newlyArrivedHypKeys.has(hf.key) ? " anim-hyp-reveal" : ""}" data-el="focusHypothesis"><div class="vn-inline-hyp-top"><div><div class="vn-inline-hyp-k">\u2726 \u987A\u624B\u5E2E\u4F60\u8865\u9F50 \xB7 ${esc(hf.label)}</div><div class="vn-inline-hyp-v">${esc(disp)}</div><div class="vn-inline-hyp-r">${esc(reason)}</div></div><div class="vn-inline-hyp-btns"><button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(hf.key)}">\u2713 \u5BF9\uFF0C\u5C31\u8FD9\u4E2A</button><button type="button" class="mini-btn" data-action="edit-inline" data-zone="focus" data-key="${esc(hf.key)}">\u270E \u4FEE\u6539</button><button type="button" class="mini-btn danger" data-action="reject-hyp" data-key="${esc(hf.key)}">\xD7</button></div></div>` + (editingKey === hf.key && editingZone === "focus" ? renderInlineEditor(hf.key) : "") + "</div>";
      }).join("");
      const fieldsToShow = activeChap.pendingFields.length > 0 ? activeChap.pendingFields : [];
      const fieldsHtml = fieldsToShow.length > 0 ? '<div class="field-stack">' + fieldsToShow.map(
        (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + (f.tier === "empty" && f.claimReason && f.claimReason !== echo?.detail ? `<div style="font-size:12px;color:var(--accent);margin:-2px 0 4px;">\u2726 ${esc(f.claimReason)}</div>` : "") + renderControlHtml(f, { inlineSaveBtn: true }) + "</div>"
      ).join("") + "</div>" : "";
      const nextIncomplete = plan.chapters.find((c) => !c.isComplete && c.id !== activeChap.id);
      const canFinishToSignoff = d.conflicts.length === 0 && (d.missingExceptions || []).length === 0 && (d.pendingHypotheses || []).length > 0;
      focusCardHtml = `<div class="vn-card${frameMotion.chapterJustChanged ? " anim-card-glide" : ""}" data-el="focusCard"><div class="vn-focus-head"><h2 class="vn-focus-title">${esc(activeChap.title)}</h2><span style="font-size:12px;color:#78716c;">\u672C\u7EC4\u53EA\u9700\u5904\u7406 ${activeChap.pendingFields.length + activeChap.hypFields.length} \u9879</span></div>` + echoHtml + hypRowsHtml + fieldsHtml + (isEnriching ? '<div class="shimmer-row" style="margin-top:12px;"><span class="spinner"></span>\u6B63\u5728\u81EA\u52A8\u6838\u9A8C\u5730\u70B9\u4E0E\u5355\u4F4D\u4FE1\u606F\u2026</div>' : "") + weakHtml + '<div class="vn-focus-foot">' + (transport.createHandoff && (d.missingExceptions || []).length > 0 ? '<button type="button" class="ghost-btn" data-action="open-delegate">\u2197 \u8F6C\u7ED9\u540C\u4E8B\u8865\u586B</button>' : "<span></span>") + (canFinishToSignoff ? `<button type="button" class="primary-btn" data-action="confirm-all-hyps">\u786E\u8BA4\u5168\u90E8\u63A8\u6F14\u5E76\u524D\u5F80\u7B7E\u5B57 \u2192</button>` : nextIncomplete ? `<button type="button" class="ghost-btn" data-action="pick-chapter" data-chapter="${esc(nextIncomplete.id)}">\u5148\u770B\u4E0B\u4E00\u7EC4\uFF1A${esc(nextIncomplete.title)} \u2192</button>` : "") + "</div></div>";
    } else if ((d.pendingHypotheses || []).length > 0) {
      focusCardHtml = `<div class="vn-card${frameMotion.chapterJustChanged ? " anim-card-glide" : ""}" data-el="focusCard"><div class="vn-kicker"><span class="vn-kicker-dot"></span>\u4FE1\u606F\u5DF2\u5168\u90E8\u6536\u9F50</div><h2 class="vn-hero-title" style="font-size:21px;">\u6838\u5BF9\u6700\u540E ${d.pendingHypotheses.length} \u9879\u667A\u80FD\u63A8\u6F14\u5373\u53EF\u7B7E\u5B57</h2><p class="vn-hero-sub">\u53F3\u4FA7\u6D3B\u51ED\u8BC1\u91CC\u5DF2\u7528\u84DD\u8272\u6807\u51FA\u6240\u6709\u63A8\u6F14\u9879\uFF0C\u786E\u8BA4\u65E0\u8BEF\u4E00\u952E\u8FDB\u5165\u7B7E\u5B57\u3002</p><button type="button" class="primary-btn full" data-action="confirm-all-hyps">\u786E\u8BA4\u4E0A\u8FF0 ${d.pendingHypotheses.length} \u9879\u63A8\u6F14\u5E76\u524D\u5F80\u7B7E\u5B57 \u2192</button></div>`;
    }
    const leftStage = '<div class="vn-left">' + renderVaultEntryBanner() + chapterRailHtml + renderActiveHandoffsBar() + renderConflictCard(d.conflicts) + focusCardHtml + renderVNextComposer({ compact: true }) + "</div>";
    return `<div class="vn-shell">${leftStage}${renderVNextLivingDossier(plan)}</div>`;
  }
  function renderMobileSheet() {
    if (!activeSheet || !state) return "";
    const allFields = state.allGroups.flatMap((g) => g.fields);
    let title = "";
    let body = "";
    if (activeSheet.type === "scan") {
      title = "\u62CD\u8BC1\u4EF6 / \u540D\u7247 / \u53D1\u7968\u8BC6\u522B";
      body = renderScanSheetBody();
    } else if (activeSheet.type === "vault") {
      title = "\u672C\u673A\u8D44\u6599\u888B \xB7 \u6388\u6743\u586B\u5165";
      body = renderVaultConsentBody();
    } else if (activeSheet.type === "relay_sim") {
      title = "\u53D7\u9080\u534F\u4F5C\u5FAE\u5361\uFF08\u5BF9\u65B9\u89C6\u89D2\uFF09";
      body = renderRelaySimulatorBody();
    } else if (activeSheet.type === "scene") {
      title = "\u5207\u6362\u586B\u5199\u573A\u666F";
      const evScenes = state.scenes.filter((s) => s.category === "evidence");
      const dirScenes = state.scenes.filter((s) => s.category === "direct");
      body = '<div style="font-size:12px;color:var(--muted);font-weight:600;">\u4E2D\u957F\u8868 / \u6750\u6599\u9A71\u52A8\uFF08\u96F6\u7A7A\u767D\u4F53\u9A8C\uFF09</div>' + evScenes.map(
        (s) => `<button type="button" class="m-scene-opt${s.id === state.scene.id ? " active" : ""}" data-action="pick-scene" data-scene="${esc(s.id)}"><div><div class="m-scene-opt-title">${esc(s.menuLabel)}</div><div class="m-scene-opt-badge">${esc(s.badge)}</div></div>${s.id === state.scene.id ? '<span style="font-weight:700;">\u2713</span>' : ""}</button>`
      ).join("") + '<div style="font-size:12px;color:var(--muted);font-weight:600;margin-top:4px;">\u8F7B\u77ED\u8868\u76F4\u8FBE\uFF08\u96F6\u963B\u529B\uFF09</div>' + dirScenes.map(
        (s) => `<button type="button" class="m-scene-opt${s.id === state.scene.id ? " active" : ""}" data-action="pick-scene" data-scene="${esc(s.id)}"><div><div class="m-scene-opt-title">${esc(s.menuLabel)}</div><div class="m-scene-opt-badge">${esc(s.badge)}</div></div>${s.id === state.scene.id ? '<span style="font-weight:700;">\u2713</span>' : ""}</button>`
      ).join("") + (state.hasSavedProfile ? '<button type="button" class="ghost-btn" data-action="clear-profile" style="margin-top:6px;min-height:42px;">\u6E05\u7A7A\u672C\u673A\u4FDD\u5B58\u7684\u901A\u7528\u6863\u6848</button>' : "");
    } else if (activeSheet.type === "dossier") {
      const plan = buildFocusDeckPlan(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
      const hyps = state.directive.pendingHypotheses || [];
      const hypByKey = new Map(hyps.map((h) => [h.key, h]));
      title = `\u5B9E\u65F6\u6D3B\u51ED\u8BC1 (${plan.settledCount}/${plan.totalTracked})`;
      body = `<div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:12.5px;color:var(--muted);">\u8F7B\u70B9\u4EFB\u610F\u4E00\u9879\u53EF\u76F4\u63A5\u4FEE\u6539\u6216\u8DF3\u5230\u8BE5\u7EC4</span><button type="button" class="ghost-btn" data-action="toggle-pii">${showFullPii ? "\u9690\u85CF\u53F7\u7801" : "\u660E\u6587"}</button></div>` + (hyps.length > 0 ? `<div class="vn-dossier-hyp-banner" style="border-radius:12px;border:1px solid var(--indigo-line);"><span>\u2726 ${hyps.length} \u9879\u667A\u80FD\u63A8\u6F14\u5F85\u786E\u8BA4</span><button type="button" class="vn-confirm-btn" data-action="confirm-all-hyps" style="padding:5px 12px;font-size:12px;">\u5168\u90E8\u786E\u8BA4 \u2713</button></div>` : "") + plan.chapters.map(
        (chap) => `<div class="card" style="overflow:hidden;"><div style="padding:8px 14px;background:#faf8f2;border-bottom:1px solid var(--line);font-size:12px;font-weight:700;color:#6b655c;display:flex;justify-content:space-between;"><span>${esc(chap.title)}</span><span>${chap.isComplete ? "\u2713 \u5DF2\u9F50" : `${chap.filledCount}/${chap.totalCount}`}</span></div>` + chap.fields.map((f) => {
          const hypObj = hypByKey.get(f.key);
          const isHyp = f.tier === "hypothesis" || Boolean(hypObj);
          const isVerified = f.tier === "verified" || Boolean(f.displayValue && !isHyp);
          const disp = isVerified ? showFullPii ? f.displayValue : f.maskedValue : isHyp ? hypObj?.displayValue || f.displayValue || String(hypObj?.value ?? f.value ?? "") : "\u5F85\u8865\u5145";
          return `<button type="button" class="m-list-row" data-action="${isVerified || isHyp ? "open-sheet" : "focus-dossier-field"}" data-sheet="edit" data-key="${esc(f.key)}" data-chapter="${esc(chap.id)}"><span class="m-list-k">${esc(f.label)}</span><span class="m-list-r"><span class="m-list-r-top"><span class="m-list-v" style="${!isVerified && !isHyp ? "color:#a8a29e;font-weight:400;" : isHyp ? "color:var(--indigo-ink);" : ""}">${esc(disp)}</span>${f.sourceTag ? `<span class="source-tag">${esc(f.sourceTag)}</span>` : ""}</span></span></button>`;
        }).join("") + "</div>"
      ).join("");
    } else if (activeSheet.type === "facts") {
      const facts = state.directive.verifiedClaims || [];
      const evList = (state.directive.evidenceList || []).filter((ev) => ev.kind !== "manual_edit");
      const map = new Map(allFields.map((f) => [f.key, f]));
      title = `\u5DF2\u6838\u9A8C\u4E8B\u5B9E (${facts.length} \u9879)`;
      body = `<div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:12.5px;color:var(--muted);">\u8F7B\u70B9\u4EFB\u610F\u4E00\u9879\u53EF\u76F4\u63A5\u4FEE\u6539</span><button type="button" class="ghost-btn" data-action="toggle-pii">${showFullPii ? "\u9690\u85CF\u5B8C\u6574\u53F7\u7801" : "\u663E\u793A\u5B8C\u6574\u53F7\u7801"}</button></div>` + (evList.length > 0 ? '<div class="m-evidence-strip">' + evList.map((ev) => `<span class="m-evidence-chip">${ev.kind === "image" ? "\u{1F4F7} " : ev.kind === "handoff" ? "\u{1F91D} " : "\u{1F4AC} "}${esc(ev.summary)}</span>`).join("") + "</div>" : "") + '<div class="card" style="overflow:hidden;">' + facts.map((c) => {
        const f = map.get(c.key);
        const disp = f ? showFullPii ? f.displayValue : f.maskedValue : c.displayValue;
        const quote = c.evidenceQuote || f?.evidenceQuote;
        return `<button type="button" class="m-list-row" data-action="open-sheet" data-sheet="edit" data-key="${esc(c.key)}"><span class="m-list-k">${esc(c.label)}</span><span class="m-list-r"><span class="m-list-r-top"><span class="m-list-v">${esc(disp)}</span><span class="source-tag">${esc(c.sourceTag || "\u5DF2\u6838\u9A8C")}</span></span>` + (quote ? `<span class="fact-quote">\u539F\u8BDD\uFF1A\u201C${esc(quote)}\u201D</span>` : "") + "</span></button>";
      }).join("") + "</div>";
    } else if (activeSheet.type === "edit") {
      const f = allFields.find((x) => x.key === activeSheet.key);
      if (!f) return "";
      const isHyp = state.directive.pendingHypotheses.some((h) => h.key === f.key);
      title = `\u4FEE\u6539\u300C${f.label}\u300D`;
      body = (f.claimReason ? `<div style="font-size:12.5px;color:var(--indigo-ink);background:var(--indigo-bg);padding:8px 12px;border-radius:10px;">\u4F9D\u636E\uFF1A${esc(f.claimReason)}</div>` : "") + renderControlHtml(f, { inlineSaveBtn: true }) + (isHyp ? `<button type="button" class="ghost-btn" data-action="reject-hyp" data-key="${esc(f.key)}" style="min-height:42px;color:var(--red-ink);border-color:#fecaca;">\u64A4\u9500\u8FD9\u6761\u63A8\u6F14</button>` : "");
    } else if (activeSheet.type === "paste") {
      title = state.directive.mode === "evidence_canvas" ? "\u8D34\u4E00\u6BB5\u6587\u5B57\u6216\u81EA\u6211\u4ECB\u7ECD" : "\u8865\u5145\u4E00\u53E5\u6216\u7C98\u8D34\u65B0\u6750\u6599";
      body = '<textarea data-el="mobilePasteText" class="canvas-textarea" style="min-height:116px;font-size:15px;" placeholder="\u628A\u5FAE\u4FE1\u7B80\u4ECB\u3001\u804A\u5929\u8BB0\u5F55\u6216\u8865\u5145\u8BF4\u660E\u8D34\u5728\u8FD9\u91CC\u2026"></textarea>' + (state.scene.samplePasteText ? `<button type="button" class="sample-pill" data-action="use-sample-mobile" style="min-height:42px;text-align:left;">\u2726 ${esc(state.scene.samplePasteLabel || "\u586B\u5165\u793A\u4F8B\u53E3\u8FF0")}</button>` : "") + (state.scene.id === "credit_intake" ? '<button type="button" class="sample-pill" data-action="use-live-entity-sample" style="min-height:42px;text-align:left;">\u{1F310} \u8BD5\u8BD5\u8054\u7F51\u53CD\u67E5\u964C\u751F\u4F01\u4E1A\uFF1A\u56FD\u5BB6\u7535\u7F51\uFF08\u81EA\u52A8\u8BC6\u522B\u603B\u90E8\u4E0E\u56FD\u4F01\u6027\u8D28\uFF09</button>' : "") + '<button type="button" class="primary-btn full" data-action="submit-mobile-paste" style="min-height:46px;">\u5F00\u59CB\u6574\u7406 \u2192</button>';
    } else if (activeSheet.type === "signature") {
      const key = activeSheet.key || "signature";
      title = "\u653E\u5927\u624B\u5199\u7B7E\u540D";
      body = `<div class="sig-box"><div class="sig-head"><span>\u8BF7\u7528\u624B\u6307\u5728\u4E0B\u65B9\u7A7A\u767D\u5904\u4ECE\u5BB9\u4E66\u5199</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(key)}">\u91CD\u5199</button></div><canvas class="sig-canvas" id="sig_sheet_${esc(key)}" data-sig-key="${esc(key)}" style="height:220px;"></canvas></div><button type="button" class="primary-btn full" data-action="close-sheet" style="min-height:46px;">\u5B8C\u6210\u7B7E\u540D</button>`;
    } else if (activeSheet.type === "signoff") {
      const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
      const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
      const readyNow = areSovereignFieldsComplete(state);
      title = "\u6838\u9A8C\u843D\u6B3E\u4E0E\u7B7E\u5B57";
      body = '<div style="font-size:12.5px;color:var(--green-ink);background:var(--green-bg);border:1px solid var(--green-line);padding:9px 12px;border-radius:11px;">\u2713 \u5168\u90E8\u4FE1\u606F\u5DF2\u6838\u9A8C\u9F50\u5907\uFF0C\u5B8C\u6210\u4E0B\u65B9\u52FE\u9009\u4E0E\u7B7E\u5B57\u5373\u53EF\u6B63\u5F0F\u63D0\u4EA4</div>' + agreeFields.map((af) => {
        const checked = af.value === true || af.value === 1 || af.value === "1";
        return `<label class="agree-row" style="margin:0;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
      }).join("") + sigFields.map(
        (sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">\u91CD\u5199</button></div><canvas class="sig-canvas" id="sig_drawer_${esc(sf.key)}" data-sig-key="${esc(sf.key)}" style="height:170px;"></canvas></div>`
      ).join("") + `<button type="button" class="primary-btn full${readyNow ? " ready-green" : ""}" data-action="finalize" data-el="signoffDrawerSubmitBtn" style="min-height:48px;">${readyNow ? `\u2713 ${esc(getSubmitCta(state))}` : "\u52FE\u9009\u5E76\u7B7E\u5B57\u540E\u786E\u8BA4\u63D0\u4EA4"}</button>`;
    } else if (activeSheet.type === "handoff") {
      title = "\u8F6C\u7ED9\u540C\u4E8B\u8865\u586B\uFF08\u9690\u79C1\u9694\u79BB\uFF09";
      body = renderDelegateFormHtml();
    }
    return `<div class="m-sheet-layer${frameMotion.sheetJustOpened ? " anim-sheet-open" : ""}" data-action="sheet-backdrop"><div class="m-sheet" data-stop="true" data-el="mobileSheet"><div class="m-sheet-grabber" data-role="sheet-grabber" aria-label="\u5411\u4E0B\u6ED1\u52A8\u5173\u95ED"><div class="m-sheet-handle"></div></div><div class="m-sheet-head"><h3 class="m-sheet-title">${esc(title)}</h3><button type="button" class="ghost-btn subtle" data-action="close-sheet" style="padding:4px 10px;">\u5B8C\u6210</button></div><div class="m-sheet-body">${body}</div></div></div>`;
  }
  function renderMobileHypothesesCard(d) {
    const hyps = d.pendingHypotheses || [];
    const weaks = d.weakSuggestions || [];
    if (hyps.length === 0 && weaks.length === 0 && !isEnriching) return "";
    return `<div class="m-hypo-card"><div class="hypo-head" style="margin-bottom:8px;"><div><div class="hypo-title">\u2726 \u5E2E\u4F60\u63A8\u6F14\u4E86 ${hyps.length} \u9879</div><div class="hypo-sub">${hyps.length > 0 ? "\u70B9\u300C\u6539\u300D\u53EF\u547C\u51FA\u5E95\u90E8\u9762\u677F\u5FAE\u8C03" : "\u4EE5\u4E0B\u4E3A\u5F31\u5173\u8054\u5EFA\u8BAE\uFF0C\u6309\u9700\u70B9\u9009"}</div></div>` + (hyps.length > 0 ? '<button type="button" class="confirm-all-btn" data-action="confirm-all-hyps" style="min-height:34px;">\u90FD\u5BF9 \u2713</button>' : "") + "</div>" + (hyps.length > 0 ? '<div class="hypo-list">' + hyps.map(
      (h) => `<div class="m-hypo-row"><div class="m-hypo-top"><div class="m-hypo-kv"><span class="m-hypo-k">${esc(h.label)}</span><span class="m-hypo-v">${esc(h.displayValue)}</span></div><div style="display:flex;gap:6px;"><button type="button" class="m-touch-mini" data-action="open-sheet" data-sheet="edit" data-key="${esc(h.key)}">\u6539</button><button type="button" class="m-touch-mini" data-action="reject-hyp" data-key="${esc(h.key)}">\xD7</button></div></div><div class="m-hypo-reason">\xB7 ${esc(h.reason)}</div></div>`
    ).join("") + "</div>" : "") + (isEnriching ? '<div class="shimmer-row"><span class="spinner"></span>\u6B63\u5728\u8865\u5145\u529E\u516C\u6240\u5728\u5730\u4E0E\u5355\u4F4D\u6027\u8D28\u2026</div>' : "") + (weaks.length > 0 ? '<div class="weak-divider"><div class="weak-label">\u53EF\u9009\u5F31\u5EFA\u8BAE\uFF08\u9ED8\u8BA4\u4E0D\u91C7\u7528\uFF0C\u70B9\u4E00\u4E0B\u586B\u5165\uFF09\uFF1A</div><div class="weak-list">' + weaks.map((w) => `<button type="button" class="weak-pill" data-action="adopt-weak" data-key="${esc(w.key)}">+ ${esc(w.label)}\uFF1A${esc(w.displayValue)}</button>`).join("") + "</div></div>" : "") + "</div>";
  }
  function renderMobileWalletBar(plan) {
    if (!state) return "";
    const activeChap = plan.activeChapter;
    const activeId = activeChap?.id || "";
    const segs = plan.chapters.map((c) => {
      const cls = c.isComplete ? " done" : c.hypFields.length > 0 ? " hyp" : c.id === activeId ? " active" : "";
      const sweep = frameMotion.newlyCompletedChapIds.has(c.id) ? " anim-seg-sweep" : "";
      return `<span class="m-wallet-seg${cls}${sweep}" title="${esc(c.title)}"></span>`;
    }).join("");
    const chapPills = '<div class="m-vn-chap-scroll" data-el="chapterRail">' + plan.chapters.map((c) => {
      const isAct = activeChap?.id === c.id;
      const remain = c.pendingFields.length + c.hypFields.length;
      return `<button type="button" class="vn-chap-pill${isAct ? " active" : c.isComplete ? " done" : ""}" data-action="pick-chapter" data-chapter="${esc(c.id)}" style="padding:4px 10px;font-size:11.5px;"><span>${esc(c.title)}</span><span class="vn-chap-badge">${c.isComplete ? "\u2713" : remain}</span></button>`;
    }).join("") + "</div>";
    return `<div class="m-vnext-compact"><button type="button" class="m-vnext-compact-top" data-el="mobileWalletBar" data-action="open-sheet" data-sheet="dossier"><div class="m-vnext-compact-segs">${segs}</div><span class="vn-dossier-ratio${frameMotion.ratioJustIncreased ? " anim-ratio-bump" : ""}" style="font-size:11.5px;padding:2px 8px;">${plan.settledCount}/${plan.totalTracked} \u25BE</span></button>` + chapPills + "</div>";
  }
  function renderMobileVNextThumbDock(canOneClickAdvance) {
    if (!state) return "";
    const d = state.directive;
    const voiceBtn = policy.capabilities.voice ? `<button type="button" class="m-fab m-omni-mic${recording ? " recording" : ""}" data-role="hold-voice" aria-label="\u6309\u4F4F\u6216\u70B9\u6309\u8BF4\u8BDD">${uiIcon(recording ? "stop" : "mic", { size: 19 })}</button>` : "";
    const scanBtn = policy.capabilities.scan ? `<button type="button" class="m-fab" data-action="open-scan-sheet" aria-label="\u62CD\u8BC1\u4EF6\u6216\u540D\u7247">${uiIcon("camera", { size: 19 })}</button>` : "";
    if (canOneClickAdvance) {
      return `${scanBtn}<button type="button" class="m-dock-cta" data-action="confirm-all-hyps">\u786E\u8BA4 ${d.pendingHypotheses.length} \u9879\u63A8\u6F14\u5E76\u6838\u5BF9\u7B7E\u5B57 \u2192</button>${voiceBtn}`;
    }
    if (d.conflicts.length > 0) {
      return `${scanBtn}<button type="button" class="m-dock-cta amber" disabled>\u5148\u88C1\u51B3\u4E0A\u65B9 ${d.conflicts.length} \u5904\u51B2\u7A81</button>${voiceBtn}`;
    }
    if (!policy.capabilities.textAssist && !policy.capabilities.scan && !policy.capabilities.voice) return "";
    if (!policy.capabilities.textAssist && policy.capabilities.voice) {
      return scanBtn + `<button type="button" class="m-hold-voice${recording ? " recording" : ""}" data-role="hold-voice">${uiIcon(recording ? "stop" : "mic", { size: 17 })}<span>${recording ? voiceSlideCancel ? "\u677E\u5F00\u624B\u6307 \xB7 \u53D6\u6D88\u5F55\u97F3" : "\u677E\u5F00\u6574\u7406 \xB7 \u4E0A\u6ED1\u53D6\u6D88" : "\u6309\u4F4F\u8BF4\u8BDD \xB7 \u968F\u53E3\u586B"}</span></button>`;
    }
    const ph = policy.copy.assistPlaceholder || (policy.capabilities.voice ? "\u8D34\u4E00\u6BB5\u8BDD\uFF0C\u6216\u70B9\u53F3\u4FA7\u8BF4\u8BDD\u2026" : "\u8F93\u5165\u6216\u8D34\u4E00\u6BB5\u8BDD\u81EA\u52A8\u62C6\u586B\u2026");
    return scanBtn + `<div class="m-omni-pill" data-el="mobileOmnibar"><input type="text" data-el="mobileInlineInput" class="m-omni-input" enterkeyhint="send" placeholder="${esc(ph)}" /><button type="button" class="m-omni-send" data-action="submit-mobile-inline" aria-label="\u53D1\u9001\u6574\u7406"${busyLabel ? " disabled" : ""}>${uiIcon("send", { size: 15 })}</button></div>` + voiceBtn;
  }
  function renderMobileShell() {
    if (!state) return "";
    const mode = state.directive.mode;
    const flowOn = isFlowActive();
    let navRight = "";
    if (!state.finalized) {
      if (state.scene.category === "evidence" && !state.forceAllFieldsView && policy.allowedViews.includes("prose")) {
        navRight = `<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;"><button type="button" class="m-nav-link" data-action="set-ui-mode" data-ui="prose" data-el="toggleViewBtn">${uiIcon("doc", { size: 13 })} ${esc(policy.copy.proseToggleLabel || "\u8A00\u7B3A\u6838\u5BF9")}</button></div>`;
      } else if (state.forceAllFieldsView && state.scene.category === "evidence") {
        navRight = '<button type="button" class="m-nav-link" data-action="toggle-all" data-force="false">\u2190 \u8FD4\u56DE</button>';
      }
    }
    let stickyTop = "";
    let body = "";
    let dock = "";
    const d = state.directive;
    if (state.finalized) {
      const fin = state.finalized;
      const ledgerCards = (fin.provenanceLedger || []).map((e) => {
        const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === e.key);
        const val = f ? showFullPii ? f.displayValue : f.maskedValue : String(fin.data?.[e.key] ?? "");
        return `<div style="padding:10px 14px;border-bottom:1px solid var(--line);font-size:12.5px;"><div style="display:flex;justify-content:space-between;gap:8px;"><span style="color:var(--muted);">${esc(e.label)}</span><strong>${esc(val)}</strong></div><div style="color:var(--muted);margin-top:3px;font-size:11.5px;">${esc(e.sourceSummary)} \xB7 ${esc(e.reason)}</div></div>`;
      }).join("");
      body = `<div class="card" style="overflow:hidden;"><div class="receipt-hero" style="padding:22px 16px 16px;"><div class="receipt-check">\u2713</div><h1 class="m-h1">${esc(state.scene.issuedTitle)}</h1><p class="m-sub">\u63D0\u4EA4\u65F6\u95F4 ${esc(new Date(fin.submittedAt).toLocaleTimeString("zh-CN"))}</p></div><div class="m-dossier-list">` + state.dossierFields.map(
        (f) => `<div class="m-list-row" style="cursor:default;"><span class="m-list-k">${esc(f.label)}</span><span class="m-list-r"><span class="m-list-r-top"><span class="m-list-v">${esc(showFullPii ? f.displayValue : f.maskedValue)}</span>${f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : ""}</span></span></div>`
      ).join("") + `</div></div><button type="button" class="ghost-btn" data-action="toggle-ledger" style="min-height:42px;">${ledgerExpanded ? "\u6536\u8D77\u4FE1\u606F\u6765\u6E90\u8BB0\u5F55 \u25B4" : `\u67E5\u770B\u5B8C\u6574\u4FE1\u606F\u6765\u6E90\u8BB0\u5F55 (${fin.provenanceLedger?.length || 0}\u9879) \u25BE`}</button>` + (ledgerExpanded ? `<div class="card" style="overflow:hidden;">${ledgerCards}</div>` : "");
      dock = '<button type="button" class="m-dock-cta" data-action="restart-scene">\u518D\u586B\u4E00\u4EFD</button>';
    } else if (flowOn) {
      const plan = buildFocusDeckPlan(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
      const activeChap = plan.activeChapter;
      const canOneClickAdvance = d.conflicts.length === 0 && (d.missingExceptions || []).length === 0 && d.pendingHypotheses.length > 0;
      stickyTop = renderMobileWalletBar(plan);
      const latestTurn = mobileTurns.length > 0 ? mobileTurns[mobileTurns.length - 1] : null;
      const recentTurnsHtml = latestTurn ? `<div class="m-bubble-user-row"><div class="m-bubble-user${frameMotion.newestTurnJustAdded ? " anim-bubble-in" : ""}">${esc(latestTurn.text)}</div></div>` : "";
      const demoStripHtml = demoExtras.enableSampleUtterances && plan.settledCount === 0 ? '<div class="flow-demo-strip" data-el="flowDemoStrip">' + (state.scene.id === "credit_intake" ? '<button type="button" class="flow-demo-chip" data-action="use-half-sample">\u8BD5\u4E00\u53E5\uFF1A\u201C\u6211\u53EB\u6797\u5C0F\u79BE\uFF0C\u6211\u4F4F\u5728\u73E0\u6D77\u201D</button>' : "") + (state.scene.id === "credit_intake" ? '<button type="button" class="flow-demo-chip" data-action="use-live-entity-sample">\u53CD\u67E5\u5355\u4F4D\uFF1A\u56FD\u5BB6\u7535\u7F51</button>' : "") + "</div>" : "";
      const echo = plan.echo;
      const hasLiveContext = Boolean(
        latestTurn || activeChap && (activeChap.hypFields.length > 0 || activeChap.hasPartialHint) || plan.settledCount > 0 && recentTouchedKeys.size > 0
      );
      const chapIndex = activeChap ? plan.chapters.findIndex((c) => c.id === activeChap.id) : -1;
      const hasTextPending = Boolean(
        activeChap?.pendingFields.some(
          (f) => !(f.type === "radioGroup" || f.type === "checkboxGroup" || f.type === "switch" || f.type === "rate" || f.type === "stepper" || f.type === "select" && f.options && f.options.length <= 6)
        )
      );
      const prevChap = chapIndex > 0 ? plan.chapters[chapIndex - 1] : null;
      const nextChap = chapIndex >= 0 && chapIndex < plan.chapters.length - 1 ? plan.chapters[chapIndex + 1] : null;
      const mobFocusHtml = activeChap ? `<div class="m-focus-card${frameMotion.chapterJustChanged ? " anim-card-glide" : ""}" data-el="focusCard" data-chap-id="${esc(activeChap.id)}" data-chap-index="${chapIndex}" data-chap-count="${plan.chapters.length}"><div class="vn-focus-head" style="margin-bottom:0;"><h2 class="vn-focus-title" style="font-size:15.5px;">${esc(activeChap.title)}</h2><div style="display:flex;align-items:center;gap:6px;"><span style="font-size:11.5px;color:var(--muted);">\u5269 ${activeChap.pendingFields.length + activeChap.hypFields.length} \u9879</span>` + (policy.capabilities.relay && transport.createHandoff && activeChap.pendingFields.length > 0 && isChapterDelegatable(activeChap) ? `<button type="button" class="ghost-btn" data-action="open-para-relay" data-keys="${esc(activeChap.pendingFields.map((f) => f.key).join(","))}" data-role="\u534F\u4F5C\u540C\u4E8B" style="padding:4px 9px;font-size:11.5px;">${uiIcon("relay", { size: 12 })} \u7529\u7ED9 TA</button>` : "") + "</div></div>" + (echo && hasLiveContext ? `<div class="vn-echo${activeChap.hypFields.length > 0 || activeChap.hasPartialHint ? " cobalt" : ""}" style="padding:10px 12px;margin-bottom:0;" data-el="contextualEcho"><div class="vn-echo-head" style="font-size:13px;">${esc(echo.headline)}</div>` + (echo.detail ? `<div class="vn-echo-detail" style="font-size:12.5px;">${esc(echo.detail)}</div>` : "") + (echo.prompt ? `<div class="vn-echo-prompt" style="font-size:12.5px;">${esc(echo.prompt)}</div>` : "") + "</div>" : "") + activeChap.hypFields.map((hf) => {
        const hypObj = (d.pendingHypotheses || []).find((h) => h.key === hf.key);
        const disp = hypObj?.displayValue || hf.displayValue || String(hypObj?.value ?? hf.value ?? "");
        const reason = hypObj?.reason || hf.claimReason || "\u5173\u8054\u63A8\u6F14";
        return `<div class="vn-inline-hyp${frameMotion.newlyArrivedHypKeys.has(hf.key) ? " anim-hyp-reveal" : ""}" style="padding:12px;margin-bottom:0;" data-el="focusHypothesis"><div class="vn-inline-hyp-k">\u2726 \u987A\u624B\u5E2E\u4F60\u8865\u9F50 \xB7 ${esc(hf.label)}</div><div class="vn-inline-hyp-v" style="font-size:15.5px;">${esc(disp)}</div><div class="vn-inline-hyp-r">${esc(reason)}</div><div class="vn-inline-hyp-btns"><button type="button" class="vn-confirm-btn" data-action="confirm-one-hyp" data-key="${esc(hf.key)}" style="min-height:36px;padding:6px 14px;">\u2713 \u5BF9\uFF0C\u5C31\u8FD9\u4E2A</button><button type="button" class="m-touch-mini" data-action="open-tray" data-key="${esc(hf.key)}">\u6539</button><button type="button" class="m-touch-mini" data-action="reject-hyp" data-key="${esc(hf.key)}">\xD7</button></div></div>`;
      }).join("") + (activeChap.pendingFields.length > 0 ? '<div class="field-stack" style="gap:14px;">' + activeChap.pendingFields.map(
        (f, idx) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + (f.tier === "empty" && f.claimReason && f.claimReason !== echo?.detail ? `<div style="font-size:12px;color:var(--accent);margin:-2px 0 4px;">\u2726 ${esc(f.claimReason)}</div>` : "") + renderControlHtml(f, {
          inlineSaveBtn: false,
          fullWidth: true,
          enterKeyHint: idx < activeChap.pendingFields.length - 1 ? "next" : "done"
        }) + "</div>"
      ).join("") + "</div>" : "") + (isEnriching ? '<div class="shimmer-row"><span class="spinner"></span>\u6B63\u5728\u81EA\u52A8\u6838\u9A8C\u5730\u70B9\u4E0E\u5355\u4F4D\u4FE1\u606F\u2026</div>' : "") + (hasTextPending || plan.chapters.length > 1 ? '<div class="m-focus-foot">' + (hasTextPending ? `<button type="button" class="primary-btn full" data-action="save-focus-card" data-el="saveFocusCardBtn" style="min-height:44px;">${nextChap ? `\u4FDD\u5B58\u5E76\u7EE7\u7EED\u300C${esc(nextChap.title)}\u300D\u2192` : "\u4FDD\u5B58\u672C\u7EC4 \u2713"}</button>` : "") + (plan.chapters.length > 1 ? '<div class="m-focus-pager">' + (prevChap ? `<button type="button" class="m-pager-link" data-action="step-chapter" data-chapter="${esc(prevChap.id)}">\u2190 ${esc(prevChap.title)}</button>` : "<span></span>") + `<span class="m-pager-hint">${chapIndex + 1}/${plan.chapters.length} \xB7 \u5DE6\u53F3\u8F7B\u6ED1\u5207\u6362</span>` + (nextChap ? `<button type="button" class="m-pager-link" data-action="step-chapter" data-chapter="${esc(nextChap.id)}">\u8DF3\u8FC7 \u2192</button>` : "<span></span>") + "</div>" : "") + "</div>" : "") + "</div>" : "";
      body = '<div class="m-stream">' + renderVaultEntryBanner() + recentTurnsHtml + renderPipelineStripHtml() + renderActiveHandoffsBar() + renderConflictCard(d.conflicts) + mobFocusHtml + demoStripHtml + "</div>";
      dock = renderMobileVNextThumbDock(canOneClickAdvance);
    } else if (mode === "evidence_canvas") {
      const hints = (d.topicHints || []).map((t) => `<span class="m-topic-chip">${esc(t)}</span>`).join("");
      const artifacts = (d.suggestedArtifacts || ["\u540D\u7247 / \u8BC1\u4EF6 / \u622A\u56FE"]).join("\u3001");
      body = `<div><h1 class="m-h1">${esc(state.scene.title)}</h1><p class="m-sub">\u4E0D\u7528\u9010\u683C\u6572\u952E\u76D8\u3002\u62CD\u5F20\u6750\u6599\u6216\u6309\u4F4F\u8BF4\u51E0\u53E5\uFF0C\u5176\u4F59\u81EA\u52A8\u6574\u7406\u63A8\u6F14\u3002</p></div>` + (hints ? `<div class="m-topic-scroll">${hints}</div>` : "") + (d.recallCount > 0 ? `<div class="recall-banner" style="margin-bottom:0;padding:11px 12px;"><span style="font-size:13px;">\u2728 \u6863\u6848\u53EF\u514D\u586B <strong>${d.recallCount}</strong> \u9879</span><button type="button" class="recall-btn" data-action="apply-recall" style="min-height:36px;">\u4E00\u952E\u5E26\u5165</button></div>` : "") + `<button type="button" class="m-camera-hero" data-action="pick-file"><div class="m-camera-icon">\u{1F4F7}</div><div class="m-camera-title">\u62CD ${esc(artifacts)} / \u6279\u91CF\u9009\u76F8\u518C</div><div class="m-camera-sub">\u652F\u6301\u4E00\u6B21\u8FDE\u9009\u591A\u5F20\u56FE\u7247\uFF0C\u81EA\u52A8\u8BC6\u522B\u3001\u5F52\u6863\u9644\u4EF6\u5E76\u4EA4\u53C9\u6838\u9A8C</div></button><div class="m-quick-row"><button type="button" class="m-quick-card" data-action="open-sheet" data-sheet="paste">\u270E \u8D34\u6587\u5B57 / \u6253\u5B57</button>` + (state.scene.samplePasteText ? '<button type="button" class="m-quick-card dashed" data-action="use-sample-mobile">\u2726 \u8BD5\u4E00\u8BD5\u53E3\u8FF0</button>' : '<button type="button" class="m-quick-card dashed" data-action="toggle-all" data-force="true">\u76F4\u63A5\u9010\u9879\u586B\u5199</button>') + "</div>" + renderPipelineStripHtml();
      dock = `<button type="button" class="m-fab" data-action="pick-file" aria-label="\u62CD\u7167\u6216\u6279\u91CF\u9009\u56FE">\u{1F4F7}</button><button type="button" class="m-hold-voice${recording ? " recording" : ""}" data-role="hold-voice">${recording ? voiceSlideCancel ? "\u677E\u5F00\u624B\u6307 \xB7 \u53D6\u6D88\u5F55\u97F3" : voiceGesture ? "\u677E\u5F00\u6574\u7406 \xB7 \u4E0A\u6ED1\u53D6\u6D88" : "\u23F9 \u8BF4\u5B8C\u4E86\uFF0C\u70B9\u6B64\u6574\u7406" : "\u{1F399} \u6309\u4F4F\u8BF4\u8BDD\uFF08\u4E5F\u53EF\u8F7B\u70B9\uFF09"}</button>`;
    } else if (mode === "review_and_exceptions") {
      const facts = d.verifiedClaims || [];
      const allFieldsMap = new Map(state.allGroups.flatMap((g) => g.fields).map((f) => [f.key, f]));
      const previewNames = facts.slice(0, 3).map((c) => {
        const mf = allFieldsMap.get(c.key);
        return mf ? showFullPii ? mf.displayValue : mf.maskedValue : c.displayValue;
      }).join(" \xB7 ");
      const exceptionKeys = [];
      const seen = /* @__PURE__ */ new Set();
      for (const e of [...d.validationErrors || [], ...d.missingExceptions || []]) {
        if (!seen.has(e.key)) {
          seen.add(e.key);
          exceptionKeys.push(e.key);
        }
      }
      const exceptionFields = exceptionKeys.map((k) => allFieldsMap.get(k)).filter(Boolean);
      const canOneClickAdvance = d.conflicts.length === 0 && exceptionFields.length === 0 && d.pendingHypotheses.length > 0;
      const remainHint = d.conflicts.length > 0 ? `\u5F85\u88C1\u51B3 ${d.conflicts.length} \u5904\u51B2\u7A81` : exceptionFields.length > 0 ? `\u5DF2\u6536\u9F50 ${facts.length + d.pendingHypotheses.length} \u9879 \xB7 \u5269 ${exceptionFields.length} \u9879` : `\u5F85\u786E\u8BA4 ${d.pendingHypotheses.length} \u9879\u63A8\u6F14`;
      body = `<div><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;gap:6px;"><span style="font-size:13px;font-weight:700;">${esc(remainHint)}</span><span style="font-size:12px;color:var(--muted);">${d.progress.percent}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(18, d.progress.percent)}%;"></div></div>${lastTimings ? `<div style="margin-top:6px;">${renderTimingReceiptHtml()}</div>` : ""}</div>` + renderPipelineStripHtml() + (facts.length > 0 ? `<button type="button" class="m-verified-pill" data-action="open-sheet" data-sheet="facts"><span style="white-space:nowrap;">\u2713 \u5DF2\u6838\u9A8C ${facts.length} \u9879</span><span class="m-verified-trunc">${esc(previewNames)}</span><span style="white-space:nowrap;font-size:12px;">\u67E5\u770B \u25B8</span></button>` : "") + renderActiveHandoffsBar() + renderConflictCard(d.conflicts) + renderMobileHypothesesCard(d) + (exceptionFields.length > 0 ? `<div class="card" style="padding:14px;"><div class="sec-head-row" style="margin-bottom:12px;"><h2 class="section-title" style="font-size:14px;">\u8FD8\u5DEE\u8FD9 ${exceptionFields.length} \u9879\u9700\u8981\u4F60\u51B3\u5B9A</h2>` + (transport.createHandoff ? '<button type="button" class="ghost-btn" data-action="open-delegate" style="padding:5px 11px;font-size:12px;">\u2197 \u8F6C\u540C\u4E8B</button>' : "") + '</div><div class="field-stack" style="gap:14px;">' + exceptionFields.map(
        (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + (f.tier === "empty" && f.claimReason ? `<div style="font-size:12px;color:var(--accent);margin:-2px 0 4px;">\u2726 ${esc(f.claimReason)}</div>` : "") + renderControlHtml(f, { inlineSaveBtn: true }) + "</div>"
      ).join("") + "</div></div>" : "");
      const dockMain = canOneClickAdvance ? `<button type="button" class="m-dock-cta" data-action="confirm-all-hyps">\u786E\u8BA4 ${d.pendingHypotheses.length} \u9879\u63A8\u6F14\u5E76\u7B7E\u5B57 \u2192</button>` : d.conflicts.length > 0 ? `<button type="button" class="m-dock-cta amber" disabled>\u5148\u88C1\u51B3\u4E0A\u65B9 ${d.conflicts.length} \u5904\u51B2\u7A81</button>` : `<button type="button" class="m-dock-cta muted" disabled>\u5B8C\u6210\u4E0A\u65B9 ${exceptionFields.length} \u9879\u5373\u53EF\u7B7E\u5B57</button>`;
      dock = `<button type="button" class="m-fab${recording ? " recording" : ""}" data-action="toggle-voice" aria-label="\u8865\u5145\u8BF4\u8BDD">${recording ? "\u23F9" : "\u{1F399}"}</button><button type="button" class="m-fab" data-action="pick-file" aria-label="\u8865\u4F20\u56FE\u7247">\u{1F4F7}</button><button type="button" class="m-fab" data-action="open-sheet" data-sheet="paste" aria-label="\u8D34\u6587\u5B57\u8865\u5145">\u270E</button>` + dockMain;
    } else if (mode === "sovereign_signoff") {
      const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
      const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
      body = `<div><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px;"><span style="font-size:13.5px;font-weight:700;color:var(--green-ink);">\u5168\u90E8\u4FE1\u606F\u5DF2\u6838\u9A8C\u5C31\u7EEA\uFF0C\u8BF7\u6838\u5BF9\u540E\u7B7E\u5B57</span><button type="button" class="ghost-btn subtle" data-action="toggle-pii" style="padding:2px 6px;font-size:12px;">${showFullPii ? "\u9690\u85CF\u53F7\u7801" : "\u5B8C\u6574\u53F7\u7801"}</button></div><div class="progress-track"><div class="progress-fill" style="width:100%;background:var(--green-ink);"></div></div></div><div class="card" style="overflow:hidden;"><div style="padding:11px 16px;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--muted);display:flex;justify-content:space-between;"><span>\u786E\u8BA4\u51ED\u8BC1</span><span>\u8F7B\u70B9\u4EFB\u610F\u9879\u4FEE\u6539</span></div><div class="m-dossier-list">` + state.dossierFields.map(
        (f) => `<button type="button" class="m-list-row" data-action="open-sheet" data-sheet="edit" data-key="${esc(f.key)}"><span class="m-list-k">${esc(f.label)}</span><span class="m-list-r"><span class="m-list-r-top"><span class="m-list-v">${esc(showFullPii ? f.displayValue : f.maskedValue)}</span>${f.sourceTag ? `<span class="micro-src">${esc(f.sourceTag)}</span>` : ""}</span></span></button>`
      ).join("") + "</div></div>" + agreeFields.map((af) => {
        const checked = af.value === true || af.value === 1 || af.value === "1";
        return `<label class="agree-row" style="background:#fff;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
      }).join("") + sigFields.map(
        (sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *\uFF08\u624B\u6307\u8F7B\u7B7E\uFF09</span><div style="display:flex;gap:4px;"><button type="button" class="ghost-btn subtle" data-action="open-sheet" data-sheet="signature" data-key="${esc(sf.key)}" style="padding:2px 8px;">\u26F6 \u653E\u5927\u7B7E</button><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">\u91CD\u5199</button></div></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`
      ).join("");
      dock = `<button type="button" class="m-dock-cta" data-action="finalize">${esc(state.scene.submitCta)}</button>`;
    } else {
      const nonSovGroups = state.allGroups.map((g) => ({ ...g, fields: g.fields.filter((f) => !f.isSovereign && f.visible) })).filter((g) => g.fields.length > 0);
      const agreeFields = state.sovereignFields.filter((f) => f.type === "agreement");
      const sigFields = state.sovereignFields.filter((f) => f.type === "signature");
      const hasHyps = (d.pendingHypotheses || []).length > 0;
      body = '<div class="m-topic-scroll" style="padding-bottom:2px;">' + (d.recallCount > 0 ? `<button type="button" class="recall-btn" data-action="apply-recall" style="white-space:nowrap;flex-shrink:0;min-height:36px;">\u26A1 \u6CBF\u7528\u6863\u6848 (${d.recallCount})</button>` : "") + `<button type="button" class="ghost-btn" data-action="toggle-voice" style="min-height:36px;">${recording ? "\u23F9 \u505C\u6B62" : "\u{1F399} \u8BF4\u4E00\u53E5"}</button><button type="button" class="ghost-btn" data-action="open-sheet" data-sheet="paste" style="min-height:36px;">\u270E \u8D34\u6587\u5B57</button><button type="button" class="ghost-btn" data-action="pick-file" style="min-height:36px;">\u{1F4F7} \u62CD\u56FE</button></div>` + (lastTimings && !pipeline.active ? `<div>${renderTimingReceiptHtml()}</div>` : "") + renderPipelineStripHtml() + renderConflictCard(d.conflicts) + (hasHyps || (d.weakSuggestions || []).length > 0 ? renderMobileHypothesesCard(d) : "") + nonSovGroups.map(
        (grp) => '<div class="card" style="padding:14px;">' + (grp.title ? `<div class="group-title" style="margin-bottom:12px;">${esc(grp.title)}</div>` : "") + '<div class="field-stack" style="gap:14px;">' + grp.fields.map(
          (f) => `<div class="field-block"><div class="field-label-row"><label class="field-label">${esc(f.label)}${f.required ? '<span class="req-star">*</span>' : ""}${f.sourceTag ? ` <span class="micro-src">${esc(f.sourceTag)}</span>` : ""}</label>${f.errMsg ? `<span class="field-err">${esc(f.errMsg)}</span>` : ""}</div>` + renderControlHtml(f) + "</div>"
        ).join("") + "</div></div>"
      ).join("") + agreeFields.map((af) => {
        const checked = af.value === true || af.value === 1 || af.value === "1";
        return `<label class="agree-row" style="background:#fff;"><input type="checkbox" data-action="toggle-agree" data-key="${esc(af.key)}"${checked ? " checked" : ""} /><span>${esc(af.props?.text || af.label)}</span></label>`;
      }).join("") + sigFields.map(
        (sf) => `<div class="sig-box"><div class="sig-head"><span>${esc(sf.label)} *</span><button type="button" class="ghost-btn subtle" data-action="clear-sig" data-key="${esc(sf.key)}" style="padding:2px 8px;">\u91CD\u5199</button></div><canvas class="sig-canvas" id="sig_${esc(sf.key)}" data-sig-key="${esc(sf.key)}"></canvas></div>`
      ).join("");
      const ctaLabel = hasHyps ? "\u786E\u8BA4\u63A8\u6F14\u5E76" + state.scene.submitCta.replace(/^确认并?/, "") : state.scene.submitCta;
      dock = `<button type="button" class="m-dock-cta" data-action="finalize-micro">${esc(ctaLabel)}</button>`;
    }
    const now = /* @__PURE__ */ new Date();
    const clock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    return `<div class="m-preview-wrap"><div class="m-phone-frame"><div class="m-status"><span>${clock}</span><div class="m-notch"></div><span>5G \xB7 100%</span></div><div class="m-nav"><button type="button" class="m-scene-btn" data-action="open-sheet" data-sheet="scene"><span class="brand-dot" style="width:22px;height:22px;font-size:11px;border-radius:6px;flex-shrink:0;">\u667A</span><span class="m-scene-name">${esc(state.scene.title)}</span><span style="font-size:11px;color:var(--muted);">\u25BE</span></button>${navRight}</div>` + stickyTop + `<div class="m-scroll" data-el="mobileScroll">${body}</div><div class="m-dock">${dock}</div>` + (recording ? `<div class="m-voice-hud${voiceSlideCancel ? " cancel" : ""}${frameMotion.hudJustOpened ? " anim-hud-in" : ""}"><div class="m-voice-hud-top"><span class="live-dot"></span><span data-el="voiceClock">${formatClock(Date.now() - voiceStartAt)}</span></div><div class="m-eq"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="m-voice-hud-title">${voiceSlideCancel ? "\u677E\u624B\u53D6\u6D88\u5F55\u97F3" : "\u6B63\u5728\u8046\u542C\u2026"}</div><div class="m-voice-hud-live${voiceLiveText ? "" : " empty"}" data-el="voiceLiveText">${voiceLiveText ? `${esc(voiceLiveText)}<span class="live-caret"></span>` : '\u8BF7\u76F4\u63A5\u8BF4\u8BDD\uFF0C\u6587\u5B57\u5C06\u5B9E\u65F6\u51FA\u73B0\u2026<span class="live-caret"></span>'}</div><div class="m-voice-hud-sub">${voiceSlideCancel ? "\u5DF2\u4E0A\u6ED1\u81F3\u53D6\u6D88\u533A" : voiceGesture ? "\u677E\u5F00\u7ED3\u675F\u5E76\u6574\u7406 \xB7 \u4E0A\u6ED1\u53D6\u6D88" : "\u8BF4\u5B8C\u70B9\u300C\u23F9 \u505C\u6B62\u300D\u7ED3\u675F\u5E76\u6574\u7406"}</div></div>` : "") + (activeTrayKey ? renderProseTrayHtml(buildProseDoc(state), false) : "") + renderMobileSheet() + "</div></div>";
  }
  function renderAmbientBar() {
    const ambient = $el("ambientHost");
    if (isEmbedded || activeHandoffId || !state || state.finalized || isMobileUi()) {
      ambient.innerHTML = "";
      return;
    }
    if (isProseActive()) {
      ambient.innerHTML = renderProseDesktopDock();
      return;
    }
    if (isFlowActive() || state.directive.mode !== "review_and_exceptions") {
      ambient.innerHTML = "";
      return;
    }
    ambient.innerHTML = '<div class="ambient-bar">' + (recording ? `<div style="max-width:860px;margin:0 auto 10px;">${renderVoiceCapsuleHtml()}</div>` : "") + `<div class="ambient-inner"><button type="button" class="media-btn${recording ? " recording" : ""}" data-action="toggle-voice" style="padding:7px 12px;">${uiIcon(recording ? "stop" : "mic", { size: 14 })} ${recording ? "\u505C\u6B62" : "\u8865\u5145\u8BF4"}</button><button type="button" class="media-btn" data-action="open-scan-sheet" style="padding:7px 12px;">${uiIcon("camera", { size: 14 })} \u62CD\u8BC1\u4EF6</button><input data-el="ambientInput" class="ambient-input" placeholder="\u8865\u5145\u4E00\u53E5\u4FE1\u606F\u6216\u8D34\u4E00\u6BB5\u65B0\u6750\u6599\uFF08\u4E5F\u53EF\u76F4\u63A5\u62D6\u56FE/\u7C98\u8D34\u622A\u56FE\uFF09\u2026" /><button type="button" class="primary-btn" data-action="submit-ambient" style="padding:8px 16px;font-size:13px;">\u8865\u5145 \u2191</button></div></div>`;
  }
  function renderDesktopModal() {
    const modal = $el("modalHost");
    if (!isEmbedded && isMobileUi()) {
      modal.innerHTML = "";
      return;
    }
    if (activeSheet && (activeSheet.type === "handoff" || activeSheet.type === "vault" || activeSheet.type === "relay_sim" || activeSheet.type === "scan")) {
      const vaultPlanTitle = getCurrentVaultSnapshot()?.sourceKind === "host_account" ? "\u5BBF\u4E3B\u8D26\u53F7\u8D44\u6599 \xB7 \u6388\u6743\u586B\u5165" : "\u672C\u673A\u8D44\u6599\u888B \xB7 \u6388\u6743\u586B\u5165";
      const modalTitle = activeSheet.type === "vault" ? vaultPlanTitle : activeSheet.type === "relay_sim" ? "\u53D7\u9080\u534F\u4F5C\u5FAE\u5361\uFF08\u5BF9\u65B9\u89C6\u89D2\uFF09" : activeSheet.type === "scan" ? "\u62CD\u8BC1\u4EF6 / \u540D\u7247 / \u53D1\u7968\u8BC6\u522B" : "\u7529\u7ED9\u540C\u4E8B/\u8054\u7CFB\u4EBA\u8865\u586B\uFF08\u9690\u79C1\u9694\u79BB\uFF09";
      const modalBody = activeSheet.type === "vault" ? renderVaultConsentBody() : activeSheet.type === "relay_sim" ? renderRelaySimulatorBody() : activeSheet.type === "scan" ? renderScanSheetBody() : renderDelegateFormHtml();
      modal.innerHTML = `<div class="modal-mask" data-action="sheet-backdrop"><div class="modal-box" data-stop="true"><div class="m-sheet-head"><h3 class="m-sheet-title">${esc(modalTitle)}</h3><button type="button" class="ghost-btn subtle" data-action="close-sheet">\u5173\u95ED</button></div><div class="m-sheet-body">${modalBody}</div></div></div>`;
      return;
    }
    if (activeTrayKey && state) {
      const doc = buildProseDoc(state);
      modal.innerHTML = renderProseTrayHtml(doc, true);
      return;
    }
    modal.innerHTML = "";
  }
  function bindSignatureCanvases() {
    if (!state) return;
    host.querySelectorAll("canvas[data-sig-key]").forEach((canvas) => {
      const key = canvas.dataset.sigKey || "signature";
      const dpr = Math.max(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "#18181b";
      const sf = state.sovereignFields.find((x) => x.key === key);
      if (sf && typeof sf.value === "string" && sf.value.startsWith("data:image")) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
        img.src = sf.value;
      }
      let drawing = false;
      let hasInk = false;
      const pos = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      canvas.onpointerdown = (e) => {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
        }
        drawing = true;
        hasInk = true;
        const p = pos(e);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      };
      canvas.onpointermove = (e) => {
        if (!drawing) return;
        const p = pos(e);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };
      const finish = () => {
        if (!drawing) return;
        drawing = false;
        if (hasInk) editField(key, canvas.toDataURL("image/png"));
      };
      canvas.onpointerup = finish;
      canvas.onpointercancel = finish;
    });
  }
  let voiceStarting = false;
  let voicePendingRelease = null;
  const onWindowVoicePointerMove = (e) => {
    if (!voiceGesture || e.pointerId !== voiceGesture.pointerId) return;
    const nextCancel = voiceGesture.startY - e.clientY > 48;
    if (nextCancel !== voiceSlideCancel) {
      voiceSlideCancel = nextCancel;
      if (nextCancel && navigator.vibrate) navigator.vibrate(15);
      const hud = host.querySelector(".m-voice-hud");
      if (hud) {
        hud.classList.toggle("cancel", voiceSlideCancel);
        const t = hud.querySelector(".m-voice-hud-title");
        const s = hud.querySelector(".m-voice-hud-sub");
        if (t) t.textContent = voiceSlideCancel ? "\u677E\u624B\u53D6\u6D88\u5F55\u97F3" : "\u6B63\u5728\u8046\u542C\u2026";
        if (s) s.textContent = voiceSlideCancel ? "\u5DF2\u4E0A\u6ED1\u81F3\u53D6\u6D88\u533A" : "\u677E\u5F00\u7ED3\u675F\u5E76\u6574\u7406 \xB7 \u4E0A\u6ED1\u53D6\u6D88";
      }
      const btn = host.querySelector('[data-role="hold-voice"]');
      if (btn) btn.textContent = voiceSlideCancel ? "\u677E\u5F00\u624B\u6307 \xB7 \u53D6\u6D88\u5F55\u97F3" : "\u677E\u5F00\u6574\u7406 \xB7 \u4E0A\u6ED1\u53D6\u6D88";
    }
  };
  const onWindowVoicePointerUp = (e) => {
    if (!voiceGesture || e.pointerId !== voiceGesture.pointerId) return;
    const heldMs = Date.now() - voiceGesture.downAt;
    const shouldCancel = voiceSlideCancel;
    voiceGesture = null;
    if (voiceStarting) {
      voicePendingRelease = { heldMs, cancel: shouldCancel };
      return;
    }
    if (heldMs >= 280 && recording) {
      stopVoiceRecord(shouldCancel);
    } else if (recording) {
      render();
    }
  };
  const onWindowVoicePointerCancel = (e) => {
    if (!voiceGesture || e.pointerId !== voiceGesture.pointerId) return;
    voiceGesture = null;
    voicePendingRelease = null;
    if (recording) stopVoiceRecord(true);
  };
  function bindHoldToTalkGesture() {
    const btn = host.querySelector('[data-role="hold-voice"]');
    if (!btn) return;
    btn.onpointerdown = async (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (recording) {
        stopVoiceRecord(false);
        return;
      }
      if (voiceStarting) return;
      voiceStarting = true;
      voicePendingRelease = null;
      voiceGesture = { startY: e.clientY, downAt: Date.now(), pointerId: e.pointerId };
      const ok = await startVoiceRecord();
      voiceStarting = false;
      if (!ok) {
        voiceGesture = null;
        voicePendingRelease = null;
        return;
      }
      const rel = voicePendingRelease;
      if (rel) {
        voicePendingRelease = null;
        if (rel.heldMs >= 280 && recording) {
          stopVoiceRecord(rel.cancel);
        } else {
          render();
        }
      }
    };
  }
  function bindSheetDragGesture() {
    const grabbers = host.querySelectorAll('[data-role="sheet-grabber"]');
    grabbers.forEach((grabber) => {
      const sheet = grabber.closest(".m-sheet, .lp-tray");
      const layer = sheet?.closest(".m-sheet-layer, .lp-tray-layer");
      if (!sheet || !layer) return;
      let startY = 0;
      let lastY = 0;
      let lastTime = 0;
      let velocity = 0;
      let dragging = false;
      let pointerId = -1;
      const snapBack = () => {
        dragging = false;
        sheet.style.willChange = "";
        sheet.style.transition = "";
        sheet.style.transform = "";
        layer.style.transition = "";
        layer.style.opacity = "";
      };
      grabber.onpointerdown = (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        pointerId = e.pointerId;
        try {
          grabber.setPointerCapture(pointerId);
        } catch {
        }
        dragging = true;
        startY = e.clientY;
        lastY = e.clientY;
        lastTime = e.timeStamp;
        velocity = 0;
        sheet.style.willChange = "transform";
        sheet.style.transition = "none";
        layer.style.transition = "none";
      };
      grabber.onpointermove = (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        const h = Math.max(120, sheet.offsetHeight);
        const dy = Math.max(0, Math.min(h, e.clientY - startY));
        const dt = Math.max(1, e.timeStamp - lastTime);
        velocity = (e.clientY - lastY) / dt;
        lastY = e.clientY;
        lastTime = e.timeStamp;
        sheet.style.transform = `translate3d(0, ${dy}px, 0)`;
        layer.style.opacity = String(Math.max(0, Math.min(1, 1 - dy / (h * 1.5))));
      };
      grabber.onpointerup = (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        const h = Math.max(120, sheet.offsetHeight);
        const dy = Math.max(0, e.clientY - startY);
        const shouldDismiss = dy > 0 && (dy > h * 0.28 || velocity > 0.55);
        if (!shouldDismiss) {
          snapBack();
          return;
        }
        dragging = false;
        triggerHaptic(6);
        const isTray = sheet.dataset.el === "proseTray";
        sheet.style.transition = "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
        layer.style.transition = "opacity 200ms ease-out";
        requestAnimationFrame(() => {
          sheet.style.transform = `translate3d(0, ${h}px, 0)`;
          layer.style.opacity = "0";
        });
        setTimeout(() => {
          if (isTray) activeTrayKey = null;
          else activeSheet = null;
          render();
        }, 210);
      };
      grabber.onpointercancel = () => {
        if (dragging) snapBack();
      };
    });
  }
  function bindFocusCardSwipeGesture() {
    if (!state) return;
    const card = host.querySelector(".m-focus-card[data-chap-count]");
    if (!card) return;
    const total = Number(card.dataset.chapCount || 0);
    if (total <= 1) return;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;
    let tracking = false;
    let lockedHorizontal = false;
    let pointerId = -1;
    const reset = () => {
      tracking = false;
      lockedHorizontal = false;
      card.style.transition = "";
      card.style.transform = "";
    };
    card.onpointerdown = (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const target = e.target;
      if (target.closest("input, textarea, select, button, canvas, label")) return;
      pointerId = e.pointerId;
      tracking = true;
      lockedHorizontal = false;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastTime = e.timeStamp;
      velocityX = 0;
    };
    card.onpointermove = (e) => {
      if (!tracking || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!lockedHorizontal) {
        if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
          tracking = false;
          return;
        }
        if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          lockedHorizontal = true;
          card.style.transition = "none";
        } else {
          return;
        }
      }
      const dt = Math.max(1, e.timeStamp - lastTime);
      velocityX = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastTime = e.timeStamp;
      const clamped = Math.max(-78, Math.min(78, dx * 0.36));
      card.style.transform = `translate3d(${clamped}px, 0, 0)`;
    };
    card.onpointerup = (e) => {
      if (!tracking || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const wasHoriz = lockedHorizontal;
      reset();
      if (!wasHoriz || !state) return;
      const plan = buildFocusDeckPlan(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
      const idx = Number(card.dataset.chapIndex ?? -1);
      if (idx < 0) return;
      if ((dx < -56 || velocityX < -0.42) && idx < plan.chapters.length - 1) {
        selectedChapterId = plan.chapters[idx + 1].id;
        triggerHaptic(8);
        render();
      } else if ((dx > 56 || velocityX > 0.42) && idx > 0) {
        selectedChapterId = plan.chapters[idx - 1].id;
        triggerHaptic(8);
        render();
      }
    };
    card.onpointercancel = () => {
      if (tracking) reset();
    };
  }
  function render() {
    const app = $el("app");
    if (activeHandoffId) {
      host.classList.remove("native-mobile", "mobile-preview");
      renderTopBar();
      app.innerHTML = renderColleagueHandoffPage();
      $el("ambientHost").innerHTML = "";
      $el("modalHost").innerHTML = "";
      return;
    }
    if (!state) return;
    const nativeMob = !isEmbedded && isNativeMobile();
    const mob = !isEmbedded && isMobileUi();
    const proseOn = isProseActive();
    const flowOn = isFlowActive();
    const prevMobileScrollEl = mob ? host.querySelector('[data-el="mobileScroll"]') : null;
    const prevMobileScrollTop = prevMobileScrollEl ? prevMobileScrollEl.scrollTop : 0;
    const plan = buildFocusDeckPlan(state, { selectedChapterId, recentTouchedKeys, lastUtterance });
    const proseDoc = proseOn ? buildProseDoc(state) : null;
    const curMode = state.finalized ? "finalized" : state.directive.mode;
    const curActiveChapId = plan.activeChapter?.id || "";
    const curCompletedChapIds = new Set(plan.chapters.filter((c) => c.isComplete).map((c) => c.id));
    const curHypKeys = new Set((state.directive.pendingHypotheses || []).map((h) => h.key));
    const curSheetType = activeSheet?.type || "";
    const curTrayKey = activeTrayKey || "";
    const curWhisperSig = proseDoc ? `${proseDoc.whisper.kind}|${proseDoc.whisper.field?.key || ""}|${proseDoc.whisper.hypValue || ""}` : "";
    const curSettledCount = proseDoc ? proseDoc.settledCount : plan.settledCount;
    const sameScene = prevRenderMeta.sceneId === state.scene.id;
    frameMotion = {
      welcomeJustEntered: curMode === "evidence_canvas" && !selectedChapterId && (!sameScene || prevRenderMeta.mode !== "evidence_canvas"),
      chapterJustChanged: Boolean(curActiveChapId) && (!sameScene || prevRenderMeta.activeChapId !== curActiveChapId),
      ratioJustIncreased: sameScene && curSettledCount > prevRenderMeta.settledCount,
      newlyCompletedChapIds: new Set(
        sameScene ? [...curCompletedChapIds].filter((id) => !prevRenderMeta.completedChapIds.has(id)) : []
      ),
      newlyArrivedHypKeys: new Set(
        sameScene ? [...curHypKeys].filter((k) => !prevRenderMeta.hypKeys.has(k)) : [...curHypKeys]
      ),
      newestTurnJustAdded: sameScene && mobileTurns.length > prevRenderMeta.turnCount,
      sheetJustOpened: Boolean(curSheetType) && prevRenderMeta.sheetType !== curSheetType,
      trayJustOpened: Boolean(curTrayKey) && !prevRenderMeta.trayKey,
      whisperJustChanged: Boolean(curWhisperSig) && prevRenderMeta.whisperSig !== curWhisperSig,
      dockJustMorphed: sameScene && prevRenderMeta.composerMode !== mobileComposerMode,
      hudJustOpened: recording && !prevRenderMeta.recording
    };
    host.classList.toggle("embedded-mode", isEmbedded);
    host.classList.toggle("native-mobile", nativeMob);
    host.classList.toggle("mobile-preview", mob && !nativeMob);
    host.classList.toggle("vnext-mode", !isEmbedded && flowOn);
    host.classList.toggle("prose-mode", !isEmbedded && proseOn);
    if (isEmbedded) {
      app.innerHTML = renderEmbeddedShell();
      $el("ambientHost").innerHTML = "";
      renderDesktopModal();
    } else {
      renderTopBar();
      if (mob) {
        if (proseOn) app.innerHTML = renderProseMobileShell();
        else app.innerHTML = renderMobileShell();
        $el("ambientHost").innerHTML = "";
        $el("modalHost").innerHTML = "";
      } else {
        if (proseOn) app.innerHTML = renderProseDesktop();
        else if (state.finalized) app.innerHTML = renderDesktopFinalized();
        else if (flowOn) app.innerHTML = renderVNextDesktop();
        else if (state.directive.mode === "evidence_canvas") app.innerHTML = renderDesktopEvidenceCanvas();
        else if (state.directive.mode === "review_and_exceptions") app.innerHTML = renderDesktopReviewAndExceptions();
        else if (state.directive.mode === "sovereign_signoff") app.innerHTML = renderDesktopSovereignSignoff();
        else app.innerHTML = renderDesktopMicroDirect();
        renderAmbientBar();
        renderDesktopModal();
      }
    }
    bindSignatureCanvases();
    bindHoldToTalkGesture();
    bindSheetDragGesture();
    bindFocusCardSwipeGesture();
    if (mob) {
      const sc = host.querySelector('[data-el="mobileScroll"]');
      if (sc) {
        if (proseOn && activeTrayKey && prevRenderMeta.trayKey !== activeTrayKey) {
          sc.scrollTop = prevMobileScrollTop;
          const slotEl = host.querySelector(`[data-slot-key="${activeTrayKey}"]`);
          if (slotEl) {
            requestAnimationFrame(() => {
              const scRect = sc.getBoundingClientRect();
              const slRect = slotEl.getBoundingClientRect();
              const targetTop = sc.scrollTop + (slRect.top - scRect.top) - Math.max(64, scRect.height * 0.22);
              try {
                sc.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
              } catch {
                sc.scrollTop = Math.max(0, targetTop);
              }
            });
          }
        } else if (!proseOn && (shouldScrollMobileStream || frameMotion.chapterJustChanged || frameMotion.newestTurnJustAdded)) {
          shouldScrollMobileStream = false;
          sc.scrollTop = prevMobileScrollTop;
          requestAnimationFrame(() => {
            try {
              sc.scrollTo({ top: sc.scrollHeight, behavior: "smooth" });
            } catch {
              sc.scrollTop = sc.scrollHeight;
            }
          });
        } else {
          shouldScrollMobileStream = false;
          sc.scrollTop = prevMobileScrollTop;
        }
      }
    }
    prevRenderMeta = {
      sceneId: state.scene.id,
      mode: curMode,
      activeChapId: curActiveChapId,
      settledCount: curSettledCount,
      completedChapIds: curCompletedChapIds,
      hypKeys: curHypKeys,
      turnCount: mobileTurns.length,
      sheetType: curSheetType,
      trayKey: curTrayKey,
      whisperSig: curWhisperSig,
      composerMode: mobileComposerMode,
      recording
    };
  }
  const onSceneChange = (e) => startScene(e.target.value);
  const onFileChange = (e) => {
    const files = e.target.files;
    if (files?.length) ingestFiles(files);
  };
  const onClick = (e) => {
    const btn = e.target?.closest("[data-action]");
    if (!btn) return;
    const act = btn.dataset.action || "";
    const targetHandoffMap = activeSheet?.type === "relay_sim" ? relaySimValues : handoffValues;
    if (act === "handoff-set-opt") {
      targetHandoffMap[btn.dataset.key] = btn.dataset.val;
      return render();
    }
    if (act === "handoff-set-bool") {
      targetHandoffMap[btn.dataset.key] = btn.dataset.val === "true";
      return render();
    }
    if (act === "handoff-set-num" || act === "handoff-step") {
      targetHandoffMap[btn.dataset.key] = Number(btn.dataset.val);
      return render();
    }
    if (act === "handoff-set-dr-long") {
      const k = btn.dataset.key;
      const s = host.querySelector(`[data-role="handoff-dr-start"][data-key="${k}"]`)?.value || "2020-05-01";
      targetHandoffMap[k] = [s, "\u957F\u671F"];
      return render();
    }
    if (act === "submit-handoff") return submitColleagueHandoff();
    if (!state) return;
    if (act === "set-view") return setViewportMode(btn.dataset.view);
    if (act === "open-scan-sheet") {
      activeTrayKey = null;
      activeSheet = { type: "scan" };
      return render();
    }
    if (act === "submit-embedded-inline") {
      const inp = host.querySelector('[data-el="embeddedInlineInput"]');
      const txt = inp?.value || "";
      if (inp) inp.value = "";
      return ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    }
    if (act === "open-vault-sheet") return openVaultConsentSheet();
    if (act === "apply-vault-consent") return applyVaultConsent();
    if (act === "save-to-vault") return saveCurrentToLocalVault();
    if (act === "clear-local-vault") {
      clearBrowserVault(effectiveVaultProvider);
      activeSheet = null;
      showToast("\u5DF2\u6E05\u7A7A\u672C\u673A\u8D44\u6599\u888B");
      return render();
    }
    if (act === "open-para-relay") {
      const keys = String(btn.dataset.keys || "").split(",").map((s) => s.trim()).filter(Boolean);
      return openParagraphRelay(keys, btn.dataset.role || "\u534F\u4F5C\u540C\u4E8B");
    }
    if (act === "open-relay-sim") {
      const gid = btn.dataset.grant || "";
      if (gid) return openRelaySimulator(gid);
      return;
    }
    if (act === "fill-relay-sample") return fillRelaySampleValues();
    if (act === "submit-relay-sim") return submitRelaySimulator();
    if (act === "set-ui-mode") {
      uiExperience = normalizeIntakeView(btn.dataset.ui);
      editingKey = null;
      activeSheet = null;
      activeTrayKey = null;
      options.onViewChange?.(uiExperience);
      return render();
    }
    if (act === "trigger-demo-snap") {
      return triggerDemoSnapCard();
    }
    if (act === "open-tray") {
      activeTrayKey = btn.dataset.key || null;
      activeSheet = null;
      render();
      if (activeTrayKey) {
        const inp = host.querySelector('[data-el="proseTray"] [data-role="text-field"]');
        if (inp) {
          inp.focus();
          if (typeof inp.setSelectionRange === "function") {
            const len = inp.value.length;
            inp.setSelectionRange(len, len);
          }
        }
      }
      return;
    }
    if (act === "close-tray") {
      activeTrayKey = null;
      return render();
    }
    if (act === "close-tray-backdrop") {
      if (e.target.closest('[data-stop="true"]')) return;
      activeTrayKey = null;
      return render();
    }
    if (act === "submit-prose-desktop") {
      const inp = host.querySelector('[data-el="proseDesktopInput"]');
      const txt = inp?.value || "";
      if (inp) inp.value = "";
      return ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    }
    if (act === "pick-chapter") {
      selectedChapterId = btn.dataset.chapter || null;
      editingKey = null;
      if (activeSheet?.type === "dossier") activeSheet = null;
      return render();
    }
    if (act === "focus-dossier-field") {
      selectedChapterId = btn.dataset.chapter || null;
      editingKey = null;
      if (activeSheet?.type === "dossier") activeSheet = null;
      render();
      const targetKey = btn.dataset.key || "";
      if (targetKey) {
        const inp = host.querySelector(`[data-el="focusCard"] [data-key="${targetKey}"]`);
        inp?.focus?.();
      }
      return;
    }
    if (act === "confirm-one-hyp") {
      const k = btn.dataset.key;
      if (k) return confirmHypotheses([k]);
      return;
    }
    if (act === "submit-vn-composer") {
      const inp = host.querySelector('[data-el="vnComposerInput"]');
      const txt = inp?.value || "";
      if (inp) inp.value = "";
      return ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    }
    if (act === "use-half-sample") {
      return ingestText("\u6211\u53EB\u6797\u5C0F\u79BE\uFF0C\u6211\u4F4F\u5728\u73E0\u6D77", "\u53E3\u8FF0\u793A\u4F8B");
    }
    if (act === "toggle-mobile-composer") {
      mobileComposerMode = mobileComposerMode === "voice" ? "text" : "voice";
      render();
      if (mobileComposerMode === "text") {
        host.querySelector('[data-el="mobileInlineInput"]')?.focus();
      }
      return;
    }
    if (act === "submit-mobile-inline") {
      const inp = host.querySelector('[data-el="mobileInlineInput"]');
      const txt = inp?.value || "";
      if (inp) inp.value = "";
      return ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    }
    if (act === "open-delegate") return openDelegateModal();
    if (act === "set-delegate-role") {
      delegateRole = btn.dataset.val || "\u534F\u4F5C\u540C\u4E8B";
      return render();
    }
    if (act === "create-handoff") return createHandoffGrant();
    if (act === "refresh-session") return refreshState();
    if (act === "copy-handoff") {
      const url = btn.dataset.url || "";
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).catch(() => {
      });
      showToast("\u5DF2\u590D\u5236\u53D7\u9650\u534F\u4F5C\u94FE\u63A5");
      return;
    }
    if (act === "open-sheet") {
      activeSheet = { type: btn.dataset.sheet, key: btn.dataset.key || void 0 };
      return render();
    }
    if (act === "close-sheet") {
      activeSheet = null;
      return render();
    }
    if (act === "sheet-backdrop") {
      if (e.target.closest('[data-stop="true"]')) return;
      activeSheet = null;
      return render();
    }
    if (act === "pick-scene") {
      activeSheet = null;
      return startScene(btn.dataset.scene);
    }
    if (act === "submit-mobile-paste") {
      const txt = host.querySelector('[data-el="mobilePasteText"]')?.value || "";
      activeSheet = null;
      return ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    }
    if (act === "use-sample-mobile") {
      activeSheet = null;
      return ingestText(state.scene.samplePasteText || "", "\u53E3\u8FF0\u793A\u4F8B");
    }
    if (act === "use-live-entity-sample") {
      activeSheet = null;
      return ingestText(
        "\u6211\u53EB\u6797\u5C0F\u79BE\uFF0C\u5927\u5B66\u6BD5\u4E1A\uFF0C\u5728\u56FD\u5BB6\u7535\u7F51\u505A\u7535\u529B\u5DE5\u7A0B\u5E08\uFF0C2020\u5E74\u5165\u804C\uFF0C\u5DF2\u5A5A\uFF0C\u624B\u673A13800138000\uFF0C\u7D27\u6025\u8054\u7CFB\u4EBA\u586B\u6211\u5988\u6797\u82B3\uFF0C\u7535\u8BDD13700137000",
        "\u53E3\u8FF0\u793A\u4F8B"
      );
    }
    if (act === "pick-file") return openFilePicker();
    if (act === "toggle-voice") return toggleVoiceRecord();
    if (act === "cancel-voice") return stopVoiceRecord(true);
    if (act === "finish-voice") return stopVoiceRecord(false);
    if (act === "apply-recall") return applyProfileRecall();
    if (act === "clear-profile") return clearSavedProfile();
    if (act === "toggle-all") return toggleAllFieldsView(btn.dataset.force === "true");
    if (act === "toggle-facts") {
      factsExpanded = !factsExpanded;
      return render();
    }
    if (act === "toggle-pii") {
      showFullPii = !showFullPii;
      return render();
    }
    if (act === "toggle-ledger") {
      ledgerExpanded = !ledgerExpanded;
      return render();
    }
    if (act === "toggle-micro-drawer") {
      microDrawerOpen = !microDrawerOpen;
      return render();
    }
    if (act === "restart-scene") return startScene(state.scene.id);
    if (act === "cancel-edit") {
      e.stopPropagation();
      editingKey = null;
      return render();
    }
    if (act === "edit-inline") {
      if (e.target.closest(".inline-edit-box")) return;
      const nextZone = btn.dataset.zone === "focus" ? "focus" : "dossier";
      if (editingKey === btn.dataset.key && editingZone === nextZone) {
        editingKey = null;
      } else {
        editingKey = btn.dataset.key || null;
        editingZone = nextZone;
      }
      return render();
    }
    if (act === "submit-canvas") {
      const txt = host.querySelector('[data-el="canvasText"]')?.value || "";
      return ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    }
    if (act === "use-sample") {
      const ta = host.querySelector('[data-el="canvasText"]');
      if (ta) ta.value = state.scene.samplePasteText || "";
      return ingestText(state.scene.samplePasteText || "", "\u53E3\u8FF0\u793A\u4F8B");
    }
    if (act === "submit-micro-paste") {
      const txt = host.querySelector('[data-el="microPasteInput"]')?.value || "";
      return ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    }
    if (act === "use-sample-micro") return ingestText(state.scene.samplePasteText || "", "\u53E3\u8FF0\u793A\u4F8B");
    if (act === "submit-ambient") {
      const inp = host.querySelector('[data-el="ambientInput"]');
      const txt = inp?.value || "";
      if (inp) inp.value = "";
      return ingestText(txt, "\u8865\u5145\u8BF4\u660E");
    }
    if (act === "confirm-all-hyps") return confirmHypotheses();
    if (act === "adopt-weak") {
      if (navigator.vibrate) navigator.vibrate(10);
      return confirmHypotheses([btn.dataset.key]);
    }
    if (act === "reject-hyp") {
      if (activeSheet?.type === "edit" && activeSheet.key === btn.dataset.key) activeSheet = null;
      return rejectHypotheses([btn.dataset.key]);
    }
    if (act === "resolve-conflict") {
      if (navigator.vibrate) navigator.vibrate(10);
      let val = btn.dataset.val;
      try {
        val = JSON.parse(String(val));
      } catch {
      }
      return resolveConflict(btn.dataset.key, val);
    }
    const inTray = Boolean(btn.closest('[data-el="proseTray"]'));
    if (act === "open-signoff-sheet") {
      triggerHaptic(8);
      activeTrayKey = null;
      activeSheet = { type: "signoff" };
      return render();
    }
    if (act === "clear-field") {
      triggerHaptic(6);
      const k = btn.dataset.key;
      dirtyInputs.delete(k);
      if (smartPasteSuggestion?.fieldKey === k) smartPasteSuggestion = null;
      return editField(k, "", { keepSheet: true });
    }
    if (act === "append-email-domain") {
      triggerHaptic(8);
      const k = btn.dataset.key;
      const dom = btn.dataset.domain || "@qq.com";
      const inp = host.querySelector(`[data-role="text-field"][data-key="${k}"]`);
      const rawPrefix = String(dirtyInputs.get(k) ?? inp?.value ?? "").trim();
      const cleanLocal = rawPrefix.replace(/@.*$/, "") || "name";
      const fullEmail = `${cleanLocal}${dom}`;
      if (inp) inp.value = fullEmail;
      return editField(k, fullEmail, { autoAdvanceTray: inTray });
    }
    if (act === "save-focus-card") {
      triggerHaptic(10);
      const card = host.querySelector('[data-el="focusCard"]');
      if (card) {
        const inputs = Array.from(card.querySelectorAll('[data-role="text-field"]'));
        void (async () => {
          for (const inp of inputs) {
            const k = inp.dataset.key;
            if (k && inp.value.trim()) {
              await editField(k, inp.value.trim());
            }
          }
        })();
      }
      return;
    }
    if (act === "step-chapter") {
      triggerHaptic(6);
      selectedChapterId = btn.dataset.chapter || null;
      return render();
    }
    if (act === "apply-smart-paste") {
      if (!smartPasteSuggestion) return;
      triggerHaptic(10);
      const txt = smartPasteSuggestion.text;
      smartPasteSuggestion = null;
      return ingestText(txt, "\u667A\u80FD\u526A\u8D34\u677F\u62C6\u586B");
    }
    if (act === "dismiss-smart-paste") {
      smartPasteSuggestion = null;
      return render();
    }
    if (act === "set-opt") {
      triggerHaptic(8);
      return editField(btn.dataset.key, btn.dataset.val, { autoAdvanceTray: inTray });
    }
    if (act === "set-bool") {
      triggerHaptic(8);
      return editField(btn.dataset.key, btn.dataset.val === "true", { autoAdvanceTray: inTray });
    }
    if (act === "set-num" || act === "step") {
      triggerHaptic(8);
      return editField(btn.dataset.key, Number(btn.dataset.val), { autoAdvanceTray: inTray });
    }
    if (act === "toggle-multi") {
      const f = state.allGroups.flatMap((g) => g.fields).find((x) => x.key === btn.dataset.key);
      const cur = Array.isArray(f?.value) ? f.value.map(String) : [];
      const v = btn.dataset.val;
      const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
      return editField(btn.dataset.key, next, { keepSheet: true });
    }
    if (act === "set-dr-long") {
      const k = btn.dataset.key;
      const s = host.querySelector(`[data-role="dr-start"][data-key="${k}"]`)?.value || "2020-05-01";
      return editField(k, [s, "\u957F\u671F"], { autoAdvanceTray: inTray });
    }
    if (act === "send-sms") {
      smsHintCode = "884210";
      showToast("\u672C\u5730\u6F14\u793A\u9A8C\u8BC1\u7801\uFF1A884210\uFF08\u5DF2\u663E\u793A\u5728\u6309\u94AE\u4E0A\uFF09");
      return render();
    }
    if (act === "commit-field") {
      const k = btn.dataset.key;
      const inp = host.querySelector(`[data-role="text-field"][data-key="${k}"]`);
      if (inp) return editField(k, inp.value, { autoAdvanceTray: inTray });
    }
    if (act === "clear-sig") return editField(btn.dataset.key, "");
    if (act === "finalize") return finalizeForm(false);
    if (act === "finalize-micro") return finalizeForm(true);
  };
  const onChange = (e) => {
    const el = e.target;
    if (el.dataset.action === "toggle-vault-key") {
      const k = el.dataset.key;
      vaultSelection.set(k, Boolean(el.checked));
      return render();
    }
    if (el.dataset.action === "toggle-delegate-key") {
      const k = el.dataset.key;
      if (el.checked) delegateSelectedKeys.add(k);
      else delegateSelectedKeys.delete(k);
      return;
    }
    const targetHandoffMap = activeSheet?.type === "relay_sim" ? relaySimValues : handoffValues;
    if (el.dataset.role === "handoff-text-field") {
      targetHandoffMap[el.dataset.key] = el.value;
      return;
    }
    if (el.dataset.role === "handoff-dr-start" || el.dataset.role === "handoff-dr-end") {
      const k = el.dataset.key;
      const s = host.querySelector(`[data-role="handoff-dr-start"][data-key="${k}"]`)?.value || "";
      const en = host.querySelector(`[data-role="handoff-dr-end"][data-key="${k}"]`)?.value || "";
      if (s && en) targetHandoffMap[k] = [s, en];
      return;
    }
    if (!state) return;
    const inTray = Boolean(el.closest('[data-el="proseTray"]'));
    if (el.dataset.action === "toggle-agree") return editField(el.dataset.key, el.checked);
    if (el.dataset.action === "change-field") return editField(el.dataset.key, el.value, { autoAdvanceTray: inTray });
    if (el.dataset.role === "text-field") return editField(el.dataset.key, el.value, { autoAdvanceTray: inTray });
    if (el.dataset.role === "dr-start" || el.dataset.role === "dr-end") {
      const k = el.dataset.key;
      const s = host.querySelector(`[data-role="dr-start"][data-key="${k}"]`)?.value || "";
      const en = host.querySelector(`[data-role="dr-end"][data-key="${k}"]`)?.value || "";
      if (s && en) return editField(k, [s, en], { autoAdvanceTray: inTray });
    }
  };
  const onInput = (e) => {
    const el = e.target;
    const targetHandoffMap = activeSheet?.type === "relay_sim" ? relaySimValues : handoffValues;
    if (el?.dataset?.role === "text-field") dirtyInputs.set(el.dataset.key, el.value);
    else if (el?.dataset?.role === "handoff-text-field") targetHandoffMap[el.dataset.key] = el.value;
    else if (el?.dataset?.role === "delegate-note") delegateNote = el.value;
    else if (el?.dataset?.el === "mobileInlineInput") {
      el.closest(".m-omni-pill")?.classList.toggle("has-text", el.value.trim().length > 0);
    }
  };
  const onKeydown = (e) => {
    if (recording && e.key === "Escape") {
      e.preventDefault();
      stopVoiceRecord(true);
      return;
    }
    const el = e.target;
    if (el?.dataset?.el === "vnComposerInput" && e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      const txt = el.value;
      el.value = "";
      ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    } else if (el?.dataset?.el === "mobileInlineInput" && e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      const txt = el.value;
      el.value = "";
      ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    } else if (el?.dataset?.el === "proseDesktopInput" && e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      const txt = el.value;
      el.value = "";
      ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    } else if (el?.dataset?.el === "embeddedInlineInput" && e.key === "Enter" && !e.isComposing) {
      e.preventDefault();
      const txt = el.value;
      el.value = "";
      ingestText(txt, "\u53E3\u8FF0/\u6587\u672C");
    } else if (el?.dataset?.el === "canvasText" && (e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      ingestText(el.value, "\u53E3\u8FF0/\u6587\u672C");
    } else if (el?.dataset?.el === "ambientInput" && e.key === "Enter") {
      e.preventDefault();
      const txt = el.value;
      el.value = "";
      ingestText(txt, "\u8865\u5145\u8BF4\u660E");
    } else if (el?.dataset?.el === "microPasteInput" && e.key === "Enter") {
      e.preventDefault();
      ingestText(el.value, "\u53E3\u8FF0/\u6587\u672C");
    } else if (el?.dataset?.role === "text-field" && e.key === "Enter" && el.tagName === "INPUT") {
      e.preventDefault();
      const inTray = Boolean(el.closest('[data-el="proseTray"]'));
      editField(el.dataset.key, el.value, { autoAdvanceTray: inTray });
    }
  };
  const onDragOver = (e) => {
    e.preventDefault();
    host.querySelector('[data-el="dropZone"]')?.classList.add("dragover");
  };
  const onDragLeave = () => host.querySelector('[data-el="dropZone"]')?.classList.remove("dragover");
  const onDrop = (e) => {
    e.preventDefault();
    host.querySelector('[data-el="dropZone"]')?.classList.remove("dragover");
    if (e.dataTransfer?.files?.length) ingestFiles(e.dataTransfer.files);
  };
  const onPaste = (e) => {
    if (activeHandoffId) return;
    const items = e.clipboardData?.items || [];
    for (const it of Array.from(items)) {
      if (it.type && it.type.startsWith("image/")) {
        const f = it.getAsFile();
        if (f) {
          e.preventDefault();
          ingestFiles([f]);
          return;
        }
      }
    }
    const targetEl = e.target;
    if (targetEl?.dataset?.role === "text-field" && targetEl.tagName === "INPUT") {
      const text = e.clipboardData?.getData("text/plain") || "";
      const fieldKey = targetEl.dataset.key || "";
      if (fieldKey && !/(address|addr|地址|desc|remark|reason|事由)/i.test(fieldKey) && looksLikeMultiFieldPaste(text)) {
        smartPasteSuggestion = { fieldKey, text: text.trim() };
        setTimeout(() => render(), 20);
      }
    }
  };
  const onFocusIn = (e) => {
    const el = e.target;
    if (!el || !isMobileUi()) return;
    if (el.matches("input, textarea, select") && !el.closest(".m-dock") && !el.closest(".apf-emb-action-bar")) {
      setTimeout(() => {
        try {
          el.scrollIntoView({ block: "center", behavior: "smooth" });
        } catch {
        }
      }, 260);
    }
  };
  const onVisualViewportResize = () => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const kb = Math.max(0, Math.round(window.innerHeight - window.visualViewport.height - window.visualViewport.offsetTop));
    host.style.setProperty("--vv-kb", kb > 60 ? `${kb}px` : "0px");
  };
  const onResize = () => {
    if (state || activeHandoffId) render();
  };
  const onWindowFocus = () => {
    if (!activeHandoffId && state?.directive?.activeHandoffs?.some((h) => h.status === "open")) {
      refreshState();
    }
  };
  const onVisibilityChange = () => {
    if (document.visibilityState === "visible" && !activeHandoffId && state?.directive?.activeHandoffs?.some((h) => h.status === "open")) {
      refreshState();
    }
  };
  const onStorageSync = (e) => {
    if (e.key === "apf_cip_handoff_sync" && !activeHandoffId && state?.directive?.activeHandoffs?.some((h) => h.status === "open")) {
      refreshState();
    }
  };
  $el("sceneSelect").addEventListener("change", onSceneChange);
  $el("fileInput").addEventListener("change", onFileChange);
  host.addEventListener("click", onClick);
  host.addEventListener("change", onChange);
  host.addEventListener("input", onInput);
  host.addEventListener("keydown", onKeydown);
  host.addEventListener("dragover", onDragOver);
  host.addEventListener("dragleave", onDragLeave);
  host.addEventListener("drop", onDrop);
  host.addEventListener("focusin", onFocusIn);
  document.addEventListener("paste", onPaste);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("resize", onResize);
  window.visualViewport?.addEventListener("resize", onVisualViewportResize);
  window.visualViewport?.addEventListener("scroll", onVisualViewportResize);
  window.addEventListener("focus", onWindowFocus);
  window.addEventListener("storage", onStorageSync);
  window.addEventListener("pointermove", onWindowVoicePointerMove);
  window.addEventListener("pointerup", onWindowVoicePointerUp);
  window.addEventListener("pointercancel", onWindowVoicePointerCancel);
  if (activeHandoffId) {
    loadHandoff(activeHandoffId);
  } else {
    startScene(options.initialSceneId || params.get("scene") || "credit_intake");
  }
  return {
    switchScene: async (sceneId) => {
      dynamicSchema = null;
      await startScene(sceneId);
    },
    loadSchema: loadDynamicSchema,
    ingestText: async (text, summary) => {
      await ingestText(text, summary);
    },
    editField: async (key, value) => {
      await editField(key, value);
    },
    setView(nextView) {
      uiExperience = normalizeIntakeView(nextView);
      editingKey = null;
      activeSheet = null;
      activeTrayKey = null;
      render();
    },
    getView() {
      return uiExperience;
    },
    refresh: refreshState,
    setTheme(nextTheme) {
      applyThemeToHost(resolveIntakeTheme(nextTheme));
      if (resolvedTheme.submitTextOverride && !options.interaction?.copy?.submitCta) {
        policy = resolveInteractionConfig({ ...policy, copy: { ...policy.copy, submitCta: resolvedTheme.submitTextOverride } });
      }
      render();
    },
    setInteraction(nextInteraction) {
      policy = resolveInteractionConfig(nextInteraction, resolvedTheme.submitTextOverride);
      if (!policy.allowedViews.includes(uiExperience)) {
        uiExperience = policy.defaultView;
      }
      render();
    },
    getState() {
      return state;
    },
    destroy() {
      clearTimeout(toastTimer);
      clearTimeout(settleTimer);
      if (recording) stopVoiceRecord(true);
      cleanupVoiceMonitors();
      stopPipelineTicker();
      host.removeEventListener("click", onClick);
      host.removeEventListener("change", onChange);
      host.removeEventListener("input", onInput);
      host.removeEventListener("keydown", onKeydown);
      host.removeEventListener("dragover", onDragOver);
      host.removeEventListener("dragleave", onDragLeave);
      host.removeEventListener("drop", onDrop);
      host.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onVisualViewportResize);
      window.visualViewport?.removeEventListener("scroll", onVisualViewportResize);
      window.removeEventListener("focus", onWindowFocus);
      window.removeEventListener("storage", onStorageSync);
      window.removeEventListener("pointermove", onWindowVoicePointerMove);
      window.removeEventListener("pointerup", onWindowVoicePointerUp);
      window.removeEventListener("pointercancel", onWindowVoicePointerCancel);
      container.innerHTML = "";
    }
  };
}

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
      let esc2 = false;
      while (i < n) {
        const c = partial[i];
        if (inStr) {
          if (esc2) esc2 = false;
          else if (c === "\\") esc2 = true;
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

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/ui.ts
registerDefaultFormCoreFactory((schema) => new FormCore(schema));
export {
  BUILT_IN_SKIN_PRESETS,
  CIP_UI_STYLES,
  DEMO_VAULT_SNAPSHOT,
  INTAKE_VIEWS,
  PrismGatewayError,
  applyThemeVarsToElement,
  buildFocusDeckPlan,
  buildLivingProseDocument,
  buildWorkbenchStateFromSession,
  clearBrowserVault,
  createHttpCognitiveTransport,
  createHttpIntentAdapter,
  createIntakeController,
  createLocalCognitiveTransport,
  createOllamaIntentAdapter,
  createOnDeviceBridgeAdapter,
  createOpenAICompatibleIntentAdapter,
  createPrismOcrProvider,
  createPrismSpeechProvider,
  ensureCipStyles,
  ensureFormSchema,
  extractPrismHotwordsFromSchema,
  findNextUnfilledSlot,
  formatHumanSourceTag,
  fromJsonSchema,
  getViewMeta,
  inferSceneCategory,
  isJsonSchema,
  matchVaultToState,
  mountCognitiveIntake,
  normalizeIntakeView,
  registerDefaultFormCoreFactory,
  resolveFieldOptions,
  resolveIntakeTheme,
  resolveInteractionConfig,
  resolveVaultSnapshot,
  saveStateToVaultProvider,
  uiIcon
};
