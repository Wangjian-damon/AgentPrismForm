var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});

// output/oss-release/agentprismform-2.0.0-stage/packages/intent-fill/src/slicer.ts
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
var MENTION_ONLY_TYPES = /* @__PURE__ */ new Set(["address", "search", "cascader"]);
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
function classifyFieldPolicy(item, dictionaryFields = /* @__PURE__ */ new Set()) {
  if (item.extractable === false) return "forbidden";
  if (FORBIDDEN_TYPES.has(item.type)) return "forbidden";
  if (dictionaryFields.has(item.key)) return "mention_only";
  if (MENTION_ONLY_TYPES.has(item.type)) return "mention_only";
  if ((item.type === "select" || item.type === "radioGroup" || item.type === "checkboxGroup") && !extractStaticOptions(item)) {
    return "mention_only";
  }
  if (item.type === "list") return "forbidden";
  return "extractable";
}
function classifyFieldRisk(item, criticalFields = /* @__PURE__ */ new Set()) {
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
  const items = collectSchemaItems(schema);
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
  const extractableFields = [];
  const conditionalFields = [];
  const mentionFields = [];
  const forbiddenFields = [];
  for (const item of items) {
    const f = runtimeFields[item.key];
    const visible = typeof f?.visible === "boolean" ? f.visible : item.visible !== false;
    const disabled = Boolean(f?.disabled ?? item.disabled);
    const readonly = Boolean(item.readonly || item.readOnly);
    const policy = classifyFieldPolicy(item, dictSet);
    const risk = classifyFieldRisk(item, critSet);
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
      options: extractStaticOptions(item),
      min: typeof item.props?.min === "number" ? item.props.min : void 0,
      max: typeof item.props?.max === "number" ? item.props.max : void 0,
      triggerHint: conditionallyReachable ? visibleTriggerHints.get(item.key) : void 0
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
function formatFieldLine(f, locale) {
  const isEn = locale === "en-US";
  const valType = f.type === "number" || f.type === "stepper" || f.type === "slider" ? isEn ? "number" : "\u6570\u5B57" : f.type === "switch" ? isEn ? "boolean" : "\u5E03\u5C14" : f.type === "checkboxGroup" ? isEn ? "string[]" : "\u5B57\u7B26\u4E32\u6570\u7EC4" : isEn ? "string" : "\u5B57\u7B26\u4E32";
  const optsStr = f.options ? (isEn ? " Options: " : " \u53EF\u9009\u4EE3\u7801\uFF1A") + f.options.map((o) => `${JSON.stringify(o.code)}=${o.name}`).join(isEn ? ", " : "\u3001") : "";
  const rangeStr = f.min !== void 0 || f.max !== void 0 ? isEn ? ` Range:[${f.min ?? ""},${f.max ?? ""}]` : ` \u8303\u56F4:[${f.min ?? ""},${f.max ?? ""}]` : "";
  const hintStr = f.help ? isEn ? ` Note: ${f.help}` : ` \u8BF4\u660E\uFF1A${f.help}` : "";
  const condStr = f.triggerHint ? isEn ? ` (Only if ${f.triggerHint})` : `\uFF08\u4EC5\u5F53 ${f.triggerHint} \u6EE1\u8DB3\u65F6\u8F93\u51FA\uFF09` : "";
  return `- ${f.key} (${f.label}, ${valType}${f.required ? isEn ? ", required" : ", \u5FC5\u586B" : ""})${optsStr}${rangeStr}${hintStr}${condStr}`;
}
function compileIntentPrompt(slice) {
  const isEn = slice.locale === "en-US";
  const lines = [
    ...slice.extractableFields.map((f) => formatFieldLine(f, slice.locale)),
    ...slice.conditionalFields.map((f) => formatFieldLine(f, slice.locale))
  ];
  const mentionLines = slice.mentionFields.map(
    (f) => isEn ? `- ${f.key}_raw (${f.label}, verbatim string only; NEVER invent codes)` : `- ${f.key}_raw\uFF08${f.label}\uFF0C\u4EC5\u4FDD\u7559\u7528\u6237\u539F\u8BDD\u6587\u672C\uFF0C\u7981\u6B62\u7F16\u9020\u4EE3\u7801\uFF09`
  );
  const forbiddenKeys = slice.forbiddenFields.map((f) => f.key);
  if (isEn) {
    return [
      `Convert the user's utterance for "${slice.schemaTitle}" into a SPARSE JSON patch object (not the full form).`,
      "Only include keys explicitly stated by the user. Omit unmentioned keys completely. Never output null or empty strings.",
      "Available fields:",
      ...lines.length ? lines : ["- (none)"],
      ...mentionLines.length ? ["Verbatim mention fields (use <key>_raw only, never guess option/area codes):", ...mentionLines] : [],
      ...forbiddenKeys.length ? [`Forbidden keys (NEVER output): ${forbiddenKeys.join(", ")}`] : [],
      "Rules:",
      '- For option fields, output ONLY the exact option code string listed above (e.g., "team" not "Team").',
      '- For numeric/stepper/slider fields, output a JSON number (convert spoken words like "three" -> 3).',
      "- For boolean switch fields, output true or false.",
      "- Return ONE compact JSON object with no markdown or explanation. Return {} if nothing can be extracted."
    ].join("\n");
  }
  return [
    `\u628A\u672C\u8F6E\u7528\u6237\u9488\u5BF9\u300C${slice.schemaTitle}\u300D\u7684\u8F93\u5165\u8F6C\u6362\u4E3A\u7A00\u758F JSON \u5B57\u6BB5\u8865\u4E01\uFF0C\u4E0D\u662F\u5B8C\u6574\u8868\u5355\u3002`,
    "\u4EC5\u8FD4\u56DE\u7528\u6237\u660E\u786E\u63D0\u5230\u7684\u5B57\u6BB5\uFF1B\u6CA1\u8BF4\u7684 key \u7EDD\u5BF9\u4E0D\u8981\u51FA\u73B0\uFF0C\u7981\u6B62\u7528 null\u3001\u7A7A\u5B57\u7B26\u4E32\u6216\u731C\u6D4B\u503C\u8865\u9F50\u3002",
    "\u5F53\u524D\u53EF\u63D0\u53D6\u5B57\u6BB5\u4E0E\u53D6\u503C\uFF1A",
    ...lines.length ? lines : ["- \uFF08\u6682\u65E0\u53EF\u63D0\u53D6\u5B57\u6BB5\uFF09"],
    ...mentionLines.length ? ["\u539F\u8BDD\u6682\u5B58\u5B57\u6BB5\uFF08\u4EC5\u8F93\u51FA <key>_raw \u4FDD\u7559\u539F\u8BDD\uFF0C\u4E25\u7981\u7F16\u9020\u884C\u653F\u533A\u7801\u6216\u5B57\u5178\u4EE3\u7801\uFF09\uFF1A", ...mentionLines] : [],
    ...forbiddenKeys.length ? [`\u4E25\u7981\u8F93\u51FA\u7684\u9AD8\u5371\u5B57\u6BB5\uFF08\u5FC5\u987B\u7528\u6237\u672C\u4EBA\u64CD\u4F5C\uFF09\uFF1A${forbiddenKeys.join("\u3001")}`] : [],
    "\u6267\u884C\u89C4\u5219\uFF1A",
    '- \u9009\u9879\u5B57\u6BB5\u53EA\u8F93\u51FA\u4E0A\u65B9\u5217\u51FA\u7684\u7CBE\u786E\u4EE3\u7801\u5B57\u7B26\u4E32\uFF08\u4F8B\u5982\u8F93\u51FA "team" \u800C\u975E "\u7EC4\u961F\u53C2\u8D5B"\uFF09\u3002',
    "- \u6570\u5B57 / \u6B65\u8FDB\u5668 / \u6ED1\u5757\u5B57\u6BB5\u8F93\u51FA JSON \u6570\u5B57\uFF08\u5C06\u4E2D\u6587\u53E3\u8BED\u6570\u5B57\u8F6C\u4E3A\u963F\u62C9\u4F2F\u6570\u5B57\uFF0C\u5982\u201C\u4E09\u201D\u21923\u3001\u201C\u516B\u5343\u201D\u21928000\u3001\u201C\u4E8C\u5341\u56DB\u4E07\u201D\u2192240000\uFF09\u3002",
    "- \u5F00\u5173\uFF08switch\uFF09\u5B57\u6BB5\u8F93\u51FA\u5E03\u5C14\u503C true \u6216 false\u3002",
    "- \u9010\u9879\u63D0\u53D6\u53E5\u4E2D\u6240\u6709\u660E\u786E\u63D0\u5230\u7684\u5B57\u6BB5\uFF08\u542B\u540C\u53E5\u89E6\u53D1\u7684\u6761\u4EF6\u5B57\u6BB5\uFF09\uFF0C\u4E0D\u9057\u6F0F\u53E5\u5C3E\u4FE1\u606F\u3002",
    "- \u53EA\u8FD4\u56DE\u4E00\u4E2A\u7D27\u51D1 JSON \u5BF9\u8C61\uFF0C\u4E0D\u89E3\u91CA\u3001\u4E0D\u8FFD\u95EE\u3001\u4E0D\u8F93\u51FA Markdown \u4EE3\u7801\u5757\uFF1B\u65E0\u53EF\u586B\u4FE1\u606F\u8FD4\u56DE {}\u3002"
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

// output/oss-release/agentprismform-2.0.0-stage/packages/intent-fill/src/dictionaries.ts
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

// output/oss-release/agentprismform-2.0.0-stage/packages/intent-fill/src/adapters.ts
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
  const omittedEmptyFields = [];
  for (const [key, value] of Object.entries(rawObj)) {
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
  return { patch, mentions, omittedEmptyFields };
}
function createOllamaIntentAdapter(options = {}) {
  const baseUrl = String(options.baseUrl || "http://127.0.0.1:11434").replace(/\/+$/, "");
  const model = options.model || "qwen3.5:4b-q4_K_M";
  const visionModel = options.visionModel || model;
  const think = options.think ?? false;
  const structuredOutput = options.structuredOutput ?? false;
  const temperature = options.temperature ?? 0;
  const numCtx = options.numCtx ?? 4096;
  const numPredict = options.numPredict ?? 384;
  const keepAlive = options.keepAlive ?? "5m";
  const fetchImpl = options.fetchImpl;
  async function runChat(targetModel, messages, slice, signal) {
    const started = Date.now();
    const format = structuredOutput ? buildSliceJsonSchema(slice) : "json";
    const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: targetModel,
        stream: false,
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
    const data = await res.json();
    if (data?.done === false || data?.done_reason === "length" || typeof data?.message?.content !== "string") {
      throw new Error("\u6A21\u578B\u8F93\u51FA\u672A\u5B8C\u6574\u7ED3\u675F\uFF0C\u8BF7\u91CD\u8BD5\u3002");
    }
    const rawObj = parseJsonFromModelText(data.message.content);
    const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
    return {
      patch,
      mentions,
      rawText: data.message.content,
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
      const systemPrompt = compileIntentPrompt(slice);
      return runChat(
        model,
        [
          { role: "system", content: systemPrompt },
          { role: "user", content: text }
        ],
        slice,
        opts?.signal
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
  const baseUrl = String(options.baseUrl || "").replace(/\/+$/, "");
  const model = options.model;
  const visionModel = options.visionModel || model;
  const fetchImpl = options.fetchImpl;
  async function runOpenAiChat(targetModel, messages, slice, signal) {
    const started = Date.now();
    const headers = { "content-type": "application/json" };
    if (options.apiKey) headers.authorization = `Bearer ${options.apiKey}`;
    const res = await getGlobalFetch(fetchImpl)(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: targetModel,
        temperature: options.temperature ?? 0,
        max_tokens: options.maxTokens ?? 384,
        response_format: { type: "json_object" },
        messages
      }),
      signal
    });
    if (!res.ok) {
      throw new Error(`\u6A21\u578B\u63A5\u53E3\u8C03\u7528\u5931\u8D25\uFF08HTTP ${res.status}\uFF09`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
      throw new Error("\u6A21\u578B\u54CD\u5E94\u7F3A\u5C11\u6709\u6548\u6587\u672C\u5185\u5BB9\u3002");
    }
    const rawObj = parseJsonFromModelText(content);
    const { patch, mentions, omittedEmptyFields } = sanitizeRawExtraction(rawObj, slice);
    return {
      patch,
      mentions,
      rawText: content,
      model: targetModel,
      elapsedMs: Date.now() - started,
      omittedEmptyFields
    };
  }
  return {
    name: `openai-compat:${model}`,
    async extract(text, slice, opts) {
      const systemPrompt = compileIntentPrompt(slice);
      return runOpenAiChat(
        model,
        [
          { role: "system", content: systemPrompt },
          { role: "user", content: text }
        ],
        slice,
        opts?.signal
      );
    },
    async extractFromImage(imageBase64, slice, opts) {
      const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || "image/png");
      const systemPrompt = compileIntentPrompt(slice);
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
        opts?.signal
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

// output/oss-release/agentprismform-2.0.0-stage/packages/intent-fill/src/planner.ts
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
        const isUntouchedDefault = !touched.has(item.key) && triggerTargets.has(item.key) && item.defaultValue !== void 0 && JSON.stringify(val) === JSON.stringify(item.defaultValue);
        if (isUntouchedDefault) return true;
        return req && !isItemFilled(item, val) || Boolean(f?.errMsg);
      });
      const pendingForBeat = pendingList.filter((p) => chunk.some((i) => i.key === p.key));
      const beatDone = missingItems.length === 0 && pendingForBeat.length === 0;
      const chipCandidates = chunk.filter(
        (item) => missingItems.some((m) => m.key === item.key) || triggerTargets.has(item.key)
      );
      beats.push({
        id: `beat_${grp.key || gi}_${chunkIdx}`,
        title,
        kind: isBranchOnly ? "branch" : "collect",
        status: beatDone ? "done" : "upcoming",
        fieldKeys: chunk.map((i) => i.key),
        missingKeys: missingItems.map((i) => i.key),
        guidance: buildBeatGuidance(title, isBranchOnly ? "branch" : "collect", missingItems, pendingForBeat, locale),
        spokenExample: synthesizeSpokenExample(missingItems.length ? missingItems : chunk, locale),
        quickChips: buildQuickChipsForItems(chipCandidates.length ? chipCandidates : chunk, runtimeFields, locale),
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

// output/oss-release/agentprismform-2.0.0-stage/packages/intent-fill/src/fastPath.ts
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

// output/oss-release/agentprismform-2.0.0-stage/packages/intent-fill/src/session.ts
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
    const items = collectSchemaItems(this.schema);
    const mentionKeys = [...this.dictionaryFieldSet];
    for (const item of items) {
      this.itemsByKey.set(item.key, item);
      if (classifyFieldPolicy(item, this.dictionaryFieldSet) === "mention_only") {
        mentionKeys.push(item.key);
      }
    }
    this.dictionaries = new DictionaryMatcher(mentionKeys);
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
      criticalFields: [...this.criticalFieldSet]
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
      if (!item || classifyFieldPolicy(item, this.dictionaryFieldSet) !== "mention_only") {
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
      const policy = classifyFieldPolicy(item, this.dictionaryFieldSet);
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
      const policy = classifyFieldPolicy(item, this.dictionaryFieldSet);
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

// output/oss-release/agentprismform-2.0.0-stage/packages/intent-fill/src/intakeManager.ts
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
function resolveSessionsDir(dataDir) {
  const base = path.resolve(
    dataDir || process.env.FORM_SCHEMA_AGENT_DATA_DIR || path.join(os.homedir(), ".form-schema-agent")
  );
  const dir = path.join(base, "intake-sessions");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
function sessionFilePath(sessionId, dataDir) {
  const safeId = String(sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeId) throw Object.assign(new Error("\u65E0\u6548\u7684 intake sessionId"), { code: "INVALID_ARGUMENT" });
  return path.join(resolveSessionsDir(dataDir), `${safeId}.json`);
}
function writeJsonAtomic(filePath, payload) {
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + "\n", "utf8");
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
function loadPersistedRecord(sessionId, dataDir) {
  const fp = sessionFilePath(sessionId, dataDir);
  if (!fs.existsSync(fp)) {
    throw Object.assign(new Error(`\u672A\u627E\u5230 Intake \u4F1A\u8BDD\uFF1A${sessionId}`), { code: "NOT_FOUND" });
  }
  return JSON.parse(fs.readFileSync(fp, "utf8"));
}
async function intakeStart(input) {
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
  const saved = snapshotRecordFromRuntime(record, core, session);
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
  const plan = turn.plan;
  const readiness = turn.readiness;
  const handoffRecommended = readiness.missingRequired.length === 0 && readiness.pendingConfirmations.length === 0 && readiness.invalidFields.length === 0 && readiness.manualOnlyPending.length > 0;
  return {
    status: turn.status,
    sessionId: record.sessionId,
    sessionStatus: saved.status,
    revision: saved.revision,
    route: hasDirectPatch ? "agent-patch" : turn.route,
    applied: turn.applied,
    pendingConfirm: turn.pendingConfirm,
    mentions: turn.mentions,
    rejected: turn.rejected,
    readiness,
    plan,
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
    confirmed,
    resolvedDictionaries,
    pendingConfirm: session.getPendingProposals(),
    readiness,
    plan,
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    handoffRecommended
  };
}
async function intakeStatus(input) {
  const record = loadPersistedRecord(input.sessionId, input.dataDir);
  const { session } = await hydrateRuntime(record, NOOP_ADAPTER);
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
    readiness,
    plan,
    activeContextSlice: buildActiveContextSlice(record.schema, session.core.fields, { locale: record.locale }),
    nextQuestionForUser: buildAgentQuestion(plan, readiness, record.locale),
    finalSubmission: record.finalSubmission || null
  };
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
  const saved = snapshotRecordFromRuntime(record, core, session, {
    status: "finalized",
    finalSubmission
  });
  writeJsonAtomic(sessionFilePath(record.sessionId, input.dataDir), saved);
  const plan = session.getFillPlan();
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
  DictionaryMatcher,
  IntentFillSession,
  buildActiveContextSlice,
  buildFillPlan,
  buildSliceJsonSchema,
  classifyFieldPolicy,
  classifyFieldRisk,
  collectSchemaItems,
  compileIntentPrompt,
  createHttpIntentAdapter,
  createOllamaIntentAdapter,
  createOnDeviceBridgeAdapter,
  createOpenAICompatibleIntentAdapter,
  extractStaticOptions,
  intakeConfirm,
  intakeFinalize,
  intakeStart,
  intakeStatus,
  intakeSubmitTurn,
  isEmptyFieldValue,
  loadIntakeRecordRaw,
  maskSensitiveValue,
  normalizeBase64Image,
  parseJsonFromModelText,
  parseSimpleNumber,
  sanitizeRawExtraction,
  saveIntakeRecordRaw,
  tryFastPathExtract
};
