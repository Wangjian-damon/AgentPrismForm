// output/oss-release/agentprismform-2.10.0/packages/core/src/expression/types.ts
var ExpressionError = class extends Error {
  constructor(code, message) {
    super(message);
    this.name = "ExpressionError";
    this.code = code;
  }
};
var DEFAULT_MAX_LENGTH = 512;
var DEFAULT_MAX_DEPTH = 32;

// output/oss-release/agentprismform-2.10.0/packages/core/src/expression/safeV1.ts
var BLOCKED_IDENTS = /* @__PURE__ */ new Set([
  "globalThis",
  "window",
  "process",
  "Function",
  "eval",
  "this",
  "constructor",
  "__proto__",
  "prototype",
  "require",
  "module",
  "exports",
  "document",
  "self",
  "Deno",
  "Buffer",
  "setTimeout",
  "setInterval",
  "fetch",
  "XMLHttpRequest"
]);
var WHITELIST_FNS = /* @__PURE__ */ new Set([
  "isEmpty",
  "len",
  "includes",
  "min",
  "max",
  "abs",
  "str",
  "num",
  "bool"
]);
function isIdentStart(ch) {
  return /[A-Za-z_$]/.test(ch);
}
function isIdentPart(ch) {
  return /[A-Za-z0-9_$]/.test(ch);
}
function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "lparen", value: ch });
      i += 1;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "rparen", value: ch });
      i += 1;
      continue;
    }
    if (ch === ",") {
      tokens.push({ type: "comma", value: ch });
      i += 1;
      continue;
    }
    if (ch === "'" || ch === '"') {
      const quote = ch;
      i += 1;
      let value = "";
      while (i < input.length && input[i] !== quote) {
        if (input[i] === "\\" && i + 1 < input.length) {
          value += input[i + 1];
          i += 2;
          continue;
        }
        value += input[i];
        i += 1;
      }
      if (i >= input.length) {
        throw new ExpressionError("EXPR_UNTERMINATED_STRING", "\u5B57\u7B26\u4E32\u672A\u6B63\u786E\u7ED3\u675F");
      }
      i += 1;
      tokens.push({ type: "string", value });
      continue;
    }
    if (/[0-9]/.test(ch) || ch === "." && /[0-9]/.test(input[i + 1] || "")) {
      let value = "";
      while (i < input.length && /[0-9.]/.test(input[i])) {
        value += input[i];
        i += 1;
      }
      if (!/^\d+(\.\d+)?$/.test(value)) {
        throw new ExpressionError("EXPR_INVALID_NUMBER", `\u975E\u6CD5\u6570\u5B57: ${value}`);
      }
      tokens.push({ type: "number", value });
      continue;
    }
    const two = input.slice(i, i + 2);
    const three = input.slice(i, i + 3);
    if (["===", "!=="].includes(three)) {
      tokens.push({ type: "op", value: three });
      i += 3;
      continue;
    }
    if (["==", "!=", "<=", ">=", "&&", "||"].includes(two)) {
      tokens.push({ type: "op", value: two });
      i += 2;
      continue;
    }
    if (["+", "-", "*", "/", "%", "<", ">", "!"].includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i += 1;
      continue;
    }
    if (ch === "." || ch === "[" || ch === "]" || ch === "{" || ch === "}" || ch === ";") {
      throw new ExpressionError("EXPR_FORBIDDEN_TOKEN", `\u7981\u6B62\u7684\u7B26\u53F7: ${ch}`);
    }
    if (isIdentStart(ch)) {
      let value = "";
      while (i < input.length && isIdentPart(input[i])) {
        value += input[i];
        i += 1;
      }
      tokens.push({ type: "ident", value });
      continue;
    }
    throw new ExpressionError("EXPR_UNEXPECTED_CHAR", `\u610F\u5916\u5B57\u7B26: ${ch}`);
  }
  tokens.push({ type: "eof", value: "" });
  return tokens;
}
var Parser = class {
  constructor(tokens, maxDepth) {
    this.tokens = tokens;
    this.maxDepth = maxDepth;
    this.pos = 0;
  }
  parse() {
    const node = this.parseOr(0);
    if (this.current().type !== "eof") {
      throw new ExpressionError("EXPR_TRAILING", `\u591A\u4F59\u5185\u5BB9: ${this.current().value}`);
    }
    return node;
  }
  current() {
    return this.tokens[this.pos] || { type: "eof", value: "" };
  }
  eat() {
    const t = this.current();
    this.pos += 1;
    return t;
  }
  parseOr(depth) {
    this.assertDepth(depth);
    let left = this.parseAnd(depth + 1);
    while (this.current().type === "op" && this.current().value === "||") {
      const op = this.eat().value;
      const right = this.parseAnd(depth + 1);
      left = { kind: "binary", op, left, right };
    }
    return left;
  }
  parseAnd(depth) {
    this.assertDepth(depth);
    let left = this.parseEquality(depth + 1);
    while (this.current().type === "op" && this.current().value === "&&") {
      const op = this.eat().value;
      const right = this.parseEquality(depth + 1);
      left = { kind: "binary", op, left, right };
    }
    return left;
  }
  parseEquality(depth) {
    this.assertDepth(depth);
    let left = this.parseCompare(depth + 1);
    while (this.current().type === "op" && ["==", "!=", "===", "!=="].includes(this.current().value)) {
      const op = this.eat().value;
      const right = this.parseCompare(depth + 1);
      left = { kind: "binary", op, left, right };
    }
    return left;
  }
  parseCompare(depth) {
    this.assertDepth(depth);
    let left = this.parseAdd(depth + 1);
    while (this.current().type === "op" && ["<", ">", "<=", ">="].includes(this.current().value)) {
      const op = this.eat().value;
      const right = this.parseAdd(depth + 1);
      left = { kind: "binary", op, left, right };
    }
    return left;
  }
  parseAdd(depth) {
    this.assertDepth(depth);
    let left = this.parseMul(depth + 1);
    while (this.current().type === "op" && ["+", "-"].includes(this.current().value)) {
      const op = this.eat().value;
      const right = this.parseMul(depth + 1);
      left = { kind: "binary", op, left, right };
    }
    return left;
  }
  parseMul(depth) {
    this.assertDepth(depth);
    let left = this.parseUnary(depth + 1);
    while (this.current().type === "op" && ["*", "/", "%"].includes(this.current().value)) {
      const op = this.eat().value;
      const right = this.parseUnary(depth + 1);
      left = { kind: "binary", op, left, right };
    }
    return left;
  }
  parseUnary(depth) {
    this.assertDepth(depth);
    if (this.current().type === "op" && ["!", "-", "+"].includes(this.current().value)) {
      const op = this.eat().value;
      return { kind: "unary", op, arg: this.parseUnary(depth + 1) };
    }
    return this.parsePrimary(depth + 1);
  }
  parsePrimary(depth) {
    this.assertDepth(depth);
    const t = this.current();
    if (t.type === "number") {
      this.eat();
      return { kind: "literal", value: Number(t.value) };
    }
    if (t.type === "string") {
      this.eat();
      return { kind: "literal", value: t.value };
    }
    if (t.type === "ident") {
      this.eat();
      if (t.value === "true") return { kind: "literal", value: true };
      if (t.value === "false") return { kind: "literal", value: false };
      if (t.value === "null") return { kind: "literal", value: null };
      if (t.value === "undefined") return { kind: "literal", value: void 0 };
      if (BLOCKED_IDENTS.has(t.value)) {
        throw new ExpressionError("EXPR_FORBIDDEN_IDENT", `\u7981\u6B62\u6807\u8BC6\u7B26: ${t.value}`);
      }
      if (this.current().type === "lparen") {
        if (!WHITELIST_FNS.has(t.value)) {
          throw new ExpressionError("EXPR_FORBIDDEN_CALL", `\u975E\u767D\u540D\u5355\u51FD\u6570: ${t.value}`);
        }
        this.eat();
        const args = [];
        if (this.current().type !== "rparen") {
          args.push(this.parseOr(depth + 1));
          while (this.current().type === "comma") {
            this.eat();
            args.push(this.parseOr(depth + 1));
          }
        }
        if (this.current().type !== "rparen") {
          throw new ExpressionError("EXPR_MISSING_RPAREN", "\u7F3A\u5C11 )");
        }
        this.eat();
        return { kind: "call", name: t.value, args };
      }
      return { kind: "ident", name: t.value };
    }
    if (t.type === "lparen") {
      this.eat();
      const node = this.parseOr(depth + 1);
      if (this.current().type !== "rparen") {
        throw new ExpressionError("EXPR_MISSING_RPAREN", "\u7F3A\u5C11 )");
      }
      this.eat();
      return node;
    }
    throw new ExpressionError("EXPR_UNEXPECTED_TOKEN", `\u610F\u5916 token: ${t.value || t.type}`);
  }
  assertDepth(depth) {
    if (depth > this.maxDepth) {
      throw new ExpressionError("EXPR_TOO_DEEP", `\u8868\u8FBE\u5F0F\u5D4C\u5957\u8D85\u8FC7 ${this.maxDepth}`);
    }
  }
};
var SAFE_V1_HELPERS = {
  isEmpty: (v) => v == null || v === "" || Array.isArray(v) && v.length === 0,
  len: (v) => typeof v === "string" || Array.isArray(v) ? v.length : 0,
  includes: (hay, needle) => {
    if (typeof hay === "string") return hay.includes(String(needle));
    if (Array.isArray(hay)) return hay.includes(needle);
    return false;
  },
  min: (...args) => Math.min(...args.map(Number)),
  max: (...args) => Math.max(...args.map(Number)),
  abs: (v) => Math.abs(Number(v)),
  str: (v) => String(v ?? ""),
  num: (v) => Number(v),
  bool: (v) => v === "0" ? false : !!v
};
function callFn(name, args) {
  const fn = SAFE_V1_HELPERS[name];
  if (!fn) {
    throw new ExpressionError("EXPR_FORBIDDEN_CALL", `\u975E\u767D\u540D\u5355\u51FD\u6570: ${name}`);
  }
  return fn(...args);
}
function evalAst(node, context) {
  switch (node.kind) {
    case "literal":
      return node.value;
    case "ident": {
      if (BLOCKED_IDENTS.has(node.name)) {
        throw new ExpressionError("EXPR_FORBIDDEN_IDENT", `\u7981\u6B62\u6807\u8BC6\u7B26: ${node.name}`);
      }
      if (!(node.name in context)) return void 0;
      const value = context[node.name];
      if (typeof value === "function") {
        throw new ExpressionError("EXPR_FORBIDDEN_VALUE", `\u5B57\u6BB5 ${node.name} \u4E0D\u53EF\u4E3A\u51FD\u6570`);
      }
      return value;
    }
    case "unary": {
      const v = evalAst(node.arg, context);
      if (node.op === "!") return !v;
      if (node.op === "-") return -Number(v);
      if (node.op === "+") return +Number(v);
      throw new ExpressionError("EXPR_UNKNOWN_OP", `\u672A\u77E5\u4E00\u5143\u8FD0\u7B97: ${node.op}`);
    }
    case "binary": {
      if (node.op === "&&") {
        const left2 = evalAst(node.left, context);
        return left2 ? evalAst(node.right, context) : left2;
      }
      if (node.op === "||") {
        const left2 = evalAst(node.left, context);
        return left2 ? left2 : evalAst(node.right, context);
      }
      const left = evalAst(node.left, context);
      const right = evalAst(node.right, context);
      switch (node.op) {
        case "==":
        case "===":
          return left === right;
        case "!=":
        case "!==":
          return left !== right;
        case "<":
          return left < right;
        case ">":
          return left > right;
        case "<=":
          return left <= right;
        case ">=":
          return left >= right;
        case "+":
          return left + right;
        case "-":
          return Number(left) - Number(right);
        case "*":
          return Number(left) * Number(right);
        case "/":
          return Number(left) / Number(right);
        case "%":
          return Number(left) % Number(right);
        default:
          throw new ExpressionError("EXPR_UNKNOWN_OP", `\u672A\u77E5\u8FD0\u7B97: ${node.op}`);
      }
    }
    case "call":
      return callFn(
        node.name,
        node.args.map((a) => evalAst(a, context))
      );
  }
}
function parseSafeV1(expression, maxDepth = DEFAULT_MAX_DEPTH) {
  const tokens = tokenize(expression);
  return new Parser(tokens, maxDepth).parse();
}
function evalSafeV1(expression, context, options) {
  const maxLength = options?.maxLength ?? DEFAULT_MAX_LENGTH;
  const maxDepth = options?.maxDepth ?? DEFAULT_MAX_DEPTH;
  if (typeof expression !== "string") {
    throw new ExpressionError("EXPR_NOT_STRING", "\u8868\u8FBE\u5F0F\u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
  }
  if (expression.length > maxLength) {
    throw new ExpressionError("EXPR_TOO_LONG", `\u8868\u8FBE\u5F0F\u957F\u5EA6\u8D85\u8FC7 ${maxLength}`);
  }
  const ast = parseSafeV1(expression, maxDepth);
  return evalAst(ast, context || {});
}
function isSafeV1Expression(expression, options) {
  if (typeof expression !== "string") return false;
  const maxLength = options?.maxLength ?? DEFAULT_MAX_LENGTH;
  if (expression.length > maxLength) return false;
  try {
    parseSafeV1(expression, options?.maxDepth ?? DEFAULT_MAX_DEPTH);
    return true;
  } catch {
    return false;
  }
}

// output/oss-release/agentprismform-2.10.0/packages/core/src/expression/index.ts
function evalLegacyTrusted(expression, context) {
  const trimmed = String(expression).trim();
  const body = trimmed.startsWith("return") ? trimmed : `return ${trimmed}`;
  const merged = { ...SAFE_V1_HELPERS, ...context };
  const keys = Object.keys(merged);
  const values = Object.values(merged);
  const fn = new Function(...keys, body);
  return fn(...values);
}
function evaluateExpression(expression, context = {}, options = {}) {
  const trust = options.trust ?? "untrusted";
  const dialect = options.dialect ?? (trust === "untrusted" ? "safe-v1" : "legacy");
  if (trust === "untrusted" && dialect === "legacy") {
    throw new ExpressionError(
      "UNTRUSTED_LEGACY",
      "\u4E0D\u53EF\u4FE1\u8DEF\u5F84\u7981\u6B62\u6267\u884C legacy \u8868\u8FBE\u5F0F\uFF1B\u8BF7\u8F6C\u6362\u4E3A safe-v1 \u6216\u6807\u8BB0\u4E3A\u53EF\u4FE1\u73AF\u5883"
    );
  }
  if (dialect === "safe-v1" || trust === "untrusted") {
    return evalSafeV1(expression, context, {
      maxLength: options.maxLength,
      maxDepth: options.maxDepth
    });
  }
  try {
    return evalLegacyTrusted(expression, context);
  } catch (e) {
    if (e instanceof ExpressionError) throw e;
    throw new ExpressionError("LEGACY_EVAL_FAILED", e?.message || "legacy \u8868\u8FBE\u5F0F\u6267\u884C\u5931\u8D25");
  }
}
function classifyExpression(expression) {
  if (typeof expression !== "string" || !expression.trim()) {
    return { kind: "legacy/untrusted", convertible: false, reason: "\u7A7A\u8868\u8FBE\u5F0F" };
  }
  if (isSafeV1Expression(expression)) {
    return { kind: "safe-v1", convertible: true, safeExpression: expression };
  }
  const converted = tryConvertToSafeV1(expression);
  if (converted.ok) {
    return {
      kind: "legacy/convertible",
      convertible: true,
      safeExpression: converted.expression,
      reason: "\u53EF\u81EA\u52A8\u8F6C\u6362\u4E3A safe-v1"
    };
  }
  return {
    kind: "legacy/untrusted",
    convertible: false,
    reason: converted.reason
  };
}
function tryConvertToSafeV1(expression) {
  if (typeof expression !== "string") {
    return { ok: false, reason: "\u8868\u8FBE\u5F0F\u4E0D\u662F\u5B57\u7B26\u4E32" };
  }
  const trimmed = expression.trim();
  if (!trimmed) return { ok: false, reason: "\u7A7A\u8868\u8FBE\u5F0F" };
  const banned = /\b(Function|eval|globalThis|window|process|require|constructor|__proto__|prototype)\b|\=\>|new\s+|=>|\[[^\]]*\]|\.\s*[A-Za-z_$]/;
  if (banned.test(trimmed)) {
    return { ok: false, reason: "\u5305\u542B\u4E0D\u53EF\u8F6C\u6362\u7684\u5371\u9669\u6216\u6210\u5458\u8BBF\u95EE\u8BED\u6CD5" };
  }
  const normalized = trimmed.replace(/\s*===\s*/g, " === ").replace(/\s*!==\s*/g, " !== ").replace(/\s*==\s*/g, " == ").replace(/\s*!=\s*/g, " != ").replace(/\s*&&\s*/g, " && ").replace(/\s*\|\|\s*/g, " || ").replace(/\s+/g, " ").trim();
  if (!isSafeV1Expression(normalized)) {
    return { ok: false, reason: "\u65E0\u6CD5\u89E3\u6790\u4E3A safe-v1" };
  }
  try {
    parseSafeV1(normalized);
  } catch (e) {
    return { ok: false, reason: e?.message || "\u89E3\u6790\u5931\u8D25" };
  }
  return { ok: true, expression: normalized };
}
function classifySchemaExpressions(schema) {
  const out = [];
  if (!schema || !Array.isArray(schema.groups)) return out;
  schema.groups.forEach((group, gi) => {
    const items = group?.items;
    if (!Array.isArray(items)) return;
    items.forEach((item, ii) => {
      const base = `groups[${gi}].items[${ii}]`;
      if (item?.defaultValueMode !== "literal" && typeof item?.defaultValue === "string" && looksLikeExpr(item.defaultValue)) {
        out.push({
          path: `${base}.defaultValue`,
          expression: item.defaultValue,
          classification: classifyExpression(item.defaultValue)
        });
      }
      if (typeof item?.showValueTemplate === "string") {
        out.push({
          path: `${base}.showValueTemplate`,
          expression: item.showValueTemplate,
          classification: classifyExpression(item.showValueTemplate)
        });
      }
      if (Array.isArray(item?.rules)) {
        item.rules.forEach((rule, ri) => {
          if (rule?.type === "logic" && typeof rule.logic === "string") {
            out.push({
              path: `${base}.rules[${ri}].logic`,
              expression: rule.logic,
              classification: classifyExpression(rule.logic)
            });
          }
        });
      }
      if (Array.isArray(item?.relations)) {
        item.relations.forEach((rel, ri) => {
          if (typeof rel?.logic === "string") {
            out.push({
              path: `${base}.relations[${ri}].logic`,
              expression: rel.logic,
              classification: classifyExpression(rel.logic)
            });
          }
        });
      }
    });
  });
  return out;
}
function looksLikeExpr(value) {
  return /[!=<>]|&&|\|\||\?|:|return\s|function\s|\(/.test(value);
}

// output/oss-release/agentprismform-2.10.0/packages/core/src/utils.ts
function generateFunctionFromStr(args, body) {
  try {
    const trimmed = body.trim();
    const expression = trimmed.startsWith("return") ? trimmed : `return ${trimmed}`;
    return new Function(...args, expression);
  } catch {
    return () => void 0;
  }
}
function calculateValueFromLogicStr(injects, logic, options) {
  try {
    return evaluateExpression(logic, injects || {}, {
      trust: options?.trust ?? "trusted",
      dialect: options?.dialect ?? "legacy",
      maxLength: options?.maxLength,
      maxDepth: options?.maxDepth
    });
  } catch {
    return void 0;
  }
}
function getByteLen(str) {
  if (str == null) return 0;
  if (typeof str !== "string") str = String(str);
  return str.replace(/[^\x00-\xff]/g, "01").length;
}
function cloneObj(obj) {
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch {
    return obj;
  }
}
function isValidValue(value) {
  if (value == null) return false;
  if (Array.isArray(value) && value.length === 0) return false;
  return true;
}
function adjustValueType(value, valueType) {
  switch (valueType) {
    case "number":
      return Number(value) || 0;
    case "string":
      return String(value ?? "");
    case "boolean":
      return value === "0" ? false : !!value;
    case "object":
      return value && typeof value === "object" ? value : {};
    case "array":
      return Array.isArray(value) ? value : [];
    case "no":
    default:
      return value;
  }
}
function findNodePath(data, targetCode) {
  function search(node, path) {
    const current = [...path, { code: node.code, name: node.name }];
    if (node.code === targetCode) return current;
    if (node.child) {
      for (const child of node.child) {
        const found = search(child, current);
        if (found) return found;
      }
    }
    return null;
  }
  for (const item of data) {
    const found = search(item, []);
    if (found) return found;
  }
  return [];
}

// output/oss-release/agentprismform-2.10.0/packages/core/src/validate.ts
function isEmptyValue(value) {
  return value === void 0 || value === null || typeof value === "string" && value === "" || Array.isArray(value) && value.length === 0;
}
function isCollectionRule(rule) {
  return rule.type === "collection" && rule.collectionType === "unique-within-items";
}
function isRepeatableRelationRule(rule) {
  return rule.type === "logic" && (rule.repeatableRelation?.type === "not-equal" || rule.repeatableRelation?.type === "unique-within-items");
}
function collectionValueKey(value) {
  if (typeof value === "number" && Number.isNaN(value)) return "number:NaN";
  try {
    return `${typeof value}:${JSON.stringify(value)}`;
  } catch {
    return `${typeof value}:${String(value)}`;
  }
}
function validateCollectionRules(item, listKey, value, trigger = "submit", formValues = {}) {
  if (item.type !== "list" || !Array.isArray(value)) return [];
  const rules = (item.rules ?? []).filter(
    (rule) => isCollectionRule(rule) && (trigger === "submit" || rule.trigger !== "submit")
  );
  const issues = [];
  for (const rule of rules) {
    const target = item.subItems?.find((subItem) => subItem.key === rule.fieldKey);
    if (!target) continue;
    const groups = /* @__PURE__ */ new Map();
    value.forEach((entry, itemIndex) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
      const fieldValue = entry[rule.fieldKey];
      if (isEmptyValue(fieldValue)) return;
      if (target.required === false && rule.includeOptionalFields === false) return;
      if (target.visible === false && rule.includeHiddenFields !== true) return;
      const key = collectionValueKey(fieldValue);
      const indexes = groups.get(key) ?? [];
      indexes.push(itemIndex);
      groups.set(key, indexes);
    });
    for (const indexes of groups.values()) {
      if (indexes.length < 2) continue;
      for (const itemIndex of indexes) {
        issues.push({
          path: `${listKey}[${itemIndex}].${rule.fieldKey}`,
          listKey,
          itemIndex,
          fieldKey: rule.fieldKey,
          message: rule.message
        });
      }
    }
  }
  for (const target of item.subItems ?? []) {
    const relationRules = (target.rules ?? []).filter(
      (rule) => isRepeatableRelationRule(rule) && (trigger === "submit" || rule.trigger !== "submit")
    );
    for (const rule of relationRules) {
      const relation = rule.repeatableRelation;
      if (relation.type === "unique-within-items") {
        const groups = /* @__PURE__ */ new Map();
        value.forEach((entry, itemIndex) => {
          if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
          const fieldValue = entry[relation.fieldKey];
          if (isEmptyValue(fieldValue)) return;
          if (target.required === false && relation.includeOptionalFields === false) return;
          if (target.visible === false && relation.includeHiddenFields !== true) return;
          const valueKey = collectionValueKey(fieldValue);
          groups.set(valueKey, [...groups.get(valueKey) ?? [], itemIndex]);
        });
        for (const indexes of groups.values()) {
          if (indexes.length < 2) continue;
          for (const itemIndex of indexes) {
            issues.push({
              path: `${listKey}[${itemIndex}].${relation.fieldKey}`,
              listKey,
              itemIndex,
              fieldKey: relation.fieldKey,
              message: rule.message
            });
          }
        }
        continue;
      }
      value.forEach((entry, itemIndex) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return;
        const leftValue = entry[relation.fieldKey];
        if (isEmptyValue(leftValue)) return;
        const right = relation.right;
        const rightValue = right.scope === "form" ? formValues[right.runtimeKey ?? right.businessFieldId] : entry[right.fieldKey];
        if (isEmptyValue(rightValue)) return;
        if (collectionValueKey(leftValue) !== collectionValueKey(rightValue)) return;
        issues.push({
          path: `${listKey}[${itemIndex}].${relation.fieldKey}`,
          listKey,
          itemIndex,
          fieldKey: relation.fieldKey,
          message: rule.message
        });
      });
    }
  }
  return [...new Map(issues.map((issue) => [`${issue.path}:${issue.message}`, issue])).values()];
}
function validateControlValue(input) {
  const { item, value, formValues = {}, expressionOptions } = input;
  let errMsg = "";
  let popMsg = "";
  const empty = isEmptyValue(value);
  if (item.required) {
    if (empty) {
      errMsg = item.rules?.find((r) => r.type === "required")?.message || "\u5B57\u6BB5\u4E0D\u80FD\u4E3A\u7A7A";
    }
  }
  if (item.required === false && empty) {
    return { errMsg, popMsg, value };
  }
  if (!errMsg && item.rules) {
    for (const rule of item.rules) {
      if (rule.type === "required") continue;
      const msg = checkRule(rule, value, formValues, expressionOptions);
      if (msg) {
        errMsg = msg;
        break;
      }
    }
  }
  if (item.warningRules) {
    for (const rule of item.warningRules) {
      const msg = checkRule(rule, value, formValues, expressionOptions);
      if (msg) {
        popMsg = msg;
        break;
      }
    }
  }
  return { errMsg, popMsg, value };
}
function checkRule(rule, value, formValues, expressionOptions) {
  switch (rule.type) {
    case "regex": {
      if (!rule.regex) return null;
      const str = value != null ? String(value) : "";
      const re = new RegExp(rule.regex);
      if (!re.test(str)) return rule.message || "\u683C\u5F0F\u4E0D\u6B63\u786E";
      return null;
    }
    case "logic": {
      if (!rule.logic) return null;
      try {
        const injects = { ...formValues, value };
        const result = calculateValueFromLogicStr(injects, rule.logic, expressionOptions);
        if (!result) return rule.message || "\u6821\u9A8C\u4E0D\u901A\u8FC7";
        return null;
      } catch {
        return rule.message || "\u6821\u9A8C\u5F02\u5E38";
      }
    }
    case "byteLength": {
      if (!rule.byteLength) return null;
      const len = getByteLen(value);
      if (len > rule.byteLength) return rule.message || `\u4E0D\u5F97\u8D85\u8FC7${rule.byteLength}\u5B57\u8282`;
      return null;
    }
    default:
      return null;
  }
}

// output/oss-release/agentprismform-2.10.0/packages/core/src/relations.ts
function normalizeRelationLogic(logic, expressionOptions) {
  const isSafe = expressionOptions?.dialect === "safe-v1" || expressionOptions?.trust === "untrusted";
  if (!isSafe) return logic;
  return logic.replace(/^\s*value\s*=\s*(?!=)/, "");
}
function resolveRelations(input) {
  const { sourceKey, value, formSnapshot, relations, expressionOptions } = input;
  const results = [];
  for (const rel of relations) {
    if (rel.type === "remote") continue;
    const target = rel.target;
    if (!target || target === sourceKey) continue;
    const targetSnapshot = formSnapshot[target] || { value: void 0, visible: true, disabled: false };
    const injects = {
      ...buildFormInject(formSnapshot),
      value,
      [sourceKey]: value,
      target: targetSnapshot.value
    };
    if (rel.effect === "value") {
      if (rel.logic) {
        try {
          const newVal = calculateValueFromLogicStr(
            injects,
            normalizeRelationLogic(rel.logic, expressionOptions),
            expressionOptions
          );
          if (newVal !== void 0) {
            results.push({ target, effect: "value", newValue: newVal });
          }
        } catch {
        }
      }
    }
    if (rel.effect === "visible") {
      if (rel.logic) {
        try {
          const newVisible = calculateValueFromLogicStr(
            injects,
            normalizeRelationLogic(rel.logic, expressionOptions),
            expressionOptions
          );
          if (typeof newVisible === "boolean") {
            results.push({ target, effect: "visible", newValue: newVisible });
          }
        } catch {
        }
      }
    }
    if (rel.effect === "disabled") {
      if (rel.logic) {
        try {
          const newDisabled = calculateValueFromLogicStr(
            injects,
            normalizeRelationLogic(rel.logic, expressionOptions),
            expressionOptions
          );
          if (typeof newDisabled === "boolean") {
            results.push({ target, effect: "disabled", newValue: newDisabled });
          }
        } catch {
        }
      }
    }
  }
  return results;
}
function buildFormInject(snapshot) {
  const injects = {};
  for (const key of Object.keys(snapshot)) {
    const s = snapshot[key];
    injects[key] = s.value;
  }
  return injects;
}
function resolveRelationChain(sourceKey, value, allRelations, formSnapshot, expressionOptions) {
  const allEffects = [];
  const visited = /* @__PURE__ */ new Set();
  let queue = [{ key: sourceKey, value }];
  while (queue.length > 0) {
    const next = [];
    for (const item of queue) {
      const rels = allRelations[item.key] || [];
      const effects = resolveRelations({
        sourceKey: item.key,
        value: item.value,
        formSnapshot,
        relations: rels,
        expressionOptions
      });
      for (const effect of effects) {
        const dedupKey = `${effect.target}.${effect.effect}`;
        if (visited.has(dedupKey)) continue;
        visited.add(dedupKey);
        allEffects.push(effect);
        if (effect.effect === "value") {
          next.push({ key: effect.target, value: effect.newValue });
        }
      }
    }
    queue = next;
  }
  return allEffects;
}

// output/oss-release/agentprismform-2.10.0/packages/core/src/FormCore.ts
var noopStorage = {
  get: () => ({}),
  set: () => {
  },
  remove: () => {
  }
};
var FormCore = class {
  constructor(schema, storage, expressionOptions) {
    this._fields = {};
    this._itemMap = {};
    this._relationsMap = {};
    this._listeners = /* @__PURE__ */ new Map();
    this._isInit = false;
    this._dirtyTracking = false;
    this._queue = [];
    this._pendingAsyncTasks = [];
    this._isProcessing = false;
    this._lastRelationTrace = null;
    this._lastValidateFails = [];
    this.schema = schema;
    this._storage = storage || noopStorage;
    this._expressionOptions = expressionOptions ?? { trust: "trusted", dialect: "legacy" };
    for (const group of schema.groups) {
      for (const item of group.items) {
        this._itemMap[item.key] = item;
        if (item.relations && item.relations.length > 0) {
          this._relationsMap[item.key] = item.relations;
        }
      }
    }
  }
  // ─── 公开 API ───────────────────────────────────────────────
  get fields() {
    return this._fields;
  }
  get isInit() {
    return this._isInit;
  }
  getItem(key) {
    return this._itemMap[key];
  }
  /** 最近一次联动轨迹（无则 null） */
  getLastRelationTrace() {
    return this._lastRelationTrace ? cloneObj(this._lastRelationTrace) : null;
  }
  /** 最近一批校验失败明细（按发生顺序；新的 setControlData 校验会追加/覆盖同 key） */
  getLastValidateFails() {
    return cloneObj(this._lastValidateFails);
  }
  clearDebugTraces() {
    this._lastRelationTrace = null;
    this._lastValidateFails = [];
  }
  /**
   * explainField（字段可调试快照）：当前态 + 规则摘要 + 作为 source/target 的 relations
   */
  explainField(key) {
    const item = this._itemMap[key];
    const field = this._fields[key];
    if (!item) {
      return { key, exists: false, asSource: [], asTarget: [] };
    }
    const asSource = this._relationsMap[key] ? cloneObj(this._relationsMap[key]) : [];
    const asTarget = [];
    for (const [sourceKey, rels] of Object.entries(this._relationsMap)) {
      for (const relation of rels) {
        if (relation.target === key) {
          asTarget.push({ sourceKey, relation: cloneObj(relation) });
        }
      }
    }
    return {
      key,
      exists: true,
      type: item.type,
      label: item.label,
      value: field?.value,
      visible: field?.visible,
      disabled: field?.disabled,
      errMsg: field?.errMsg || "",
      warningMsg: field?.warningMsg || "",
      required: item.required === true,
      dataKey: key,
      rules: (item.rules || []).map((r) => ({
        type: r.type,
        message: r.message,
        trigger: r.trigger
      })),
      asSource,
      asTarget
    };
  }
  /**
   * 统一表达式 seam；AI/不可信预览传入 untrusted + safe-v1
   */
  _evalLogic(injects, logic) {
    return calculateValueFromLogicStr(injects, logic, this._expressionOptions);
  }
  _recordValidateFail(detail) {
    const entry = { ...detail, at: Date.now() };
    this._lastValidateFails = this._lastValidateFails.filter((d) => d.key !== detail.key);
    this._lastValidateFails.push(entry);
  }
  /**
   * 初始化表单
   * 数据源优先级：initData > storedData > paybackData > defaultValue > defaultSelectCode
   */
  async init(initData) {
    const storageKey = this.schema.storageKey;
    this._global = { SL: {}, selectors: {}, admittanceData: [] };
    const HTTP_SCENES = ["enumeration", "payback", "admittance"];
    const httpApis = (this.schema.apis || []).filter((a) => HTTP_SCENES.includes(a.scene));
    let enumData = {};
    let paybackData = {};
    let admittanceData = [];
    for (const api of httpApis) {
      try {
        const result = await this._fetchAPI(api);
        if (api.scene === "enumeration" && result) {
          enumData = { ...enumData, ...result };
        } else if (api.scene === "payback" && result) {
          paybackData = { ...paybackData, ...result };
        } else if (api.scene === "admittance" && result) {
          admittanceData = Array.isArray(result) ? result : [result];
        }
      } catch {
      }
    }
    ;
    this._admittanceData = admittanceData;
    this._enumData = enumData;
    const localApis = (this.schema.apis || []).filter((a) => a.scene === "localData");
    const sl = {};
    for (const api of localApis) {
      try {
        const params = api.params || [];
        for (const p of params) {
          if (p.source === "inject" || p.key) {
            sl[p.name] = this._storage.get(p.key || p.name);
          }
        }
      } catch {
      }
    }
    ;
    this._global = { SL: sl, selectors: enumData, admittanceData };
    let storedData = {};
    if (storageKey) {
      storedData = this._storage.get(storageKey) || {};
    }
    for (const group of this.schema.groups) {
      for (const item of group.items) {
        const key = item.key;
        let initVal = void 0;
        if (initData?.[key] !== void 0) initVal = initData[key];
        else if (storedData[key] !== void 0) initVal = storedData[key];
        else if (paybackData[key] !== void 0) initVal = paybackData[key];
        if (initVal === void 0 && item.defaultValue !== void 0) {
          initVal = item.defaultValue;
          if (typeof initVal === "string" && item.defaultValueMode !== "literal") {
            try {
              const useSafe = this._expressionOptions.dialect === "safe-v1" || this._expressionOptions.trust === "untrusted";
              const expr = useSafe ? initVal : initVal.startsWith("return ") ? initVal : "return " + initVal;
              const calcVal = this._evalLogic(
                { ...this._global || {} },
                expr
              );
              initVal = calcVal !== void 0 ? calcVal : initVal;
            } catch {
            }
          }
        }
        if (initVal === void 0) {
          initVal = this._resolveSelectDefault(item);
        }
        if (item.backfillable === false && storedData[key] !== void 0) {
          initVal = item.defaultValue;
        }
        if (item.initOptions && item.initOptions.length > 0 && initVal != null && initVal !== "" && typeof initVal === "object" && !item.isJustValidate) {
          const opts = item.initOptions;
          const isSingle = item.props?.isSingle !== false;
          const isMultiStep = item.extra?.defaultMultiStepCodes;
          const isSelectCode = item.extra?.defaultSelectCode;
          if (isMultiStep || isSelectCode) {
            if (Array.isArray(initVal) && isMultiStep) {
              let children = opts;
              let isMatch = true;
              for (const v of initVal) {
                const idx = children.findIndex(
                  (c) => c.code === v.code && c.name === v.name
                );
                if (idx === -1) {
                  isMatch = false;
                  break;
                }
                children = children[idx]?.child || [];
              }
              initVal = isMatch ? initVal : "";
            } else if (Array.isArray(initVal) && isSelectCode && !isSingle) {
              const contains = initVal.every(
                (v) => opts.some((o) => o.code === v.code && o.name === v.name)
              );
              initVal = contains ? initVal : "";
            } else {
              initVal = opts.some(
                (o) => o.code === initVal.code && o.name === initVal.name
              ) ? initVal : "";
            }
          }
        }
        let showValue = "";
        if (initVal != null && initVal !== "" && item.showValueTemplate) {
          try {
            const injects = { ...this._buildFormValues(), value: initVal, global: this._global };
            showValue = String(this._evalLogic(injects, item.showValueTemplate) || "");
          } catch {
          }
        }
        if (!showValue && initVal != null && initVal !== "") {
          if (Array.isArray(initVal)) {
            showValue = initVal.map((v) => v.name || v).join("");
          } else {
            showValue = String(initVal);
          }
        }
        this._fields[key] = {
          value: initVal !== void 0 ? initVal : "",
          showValue,
          visible: item.visible !== false,
          disabled: item.disabled === true,
          focused: false,
          errMsg: "",
          warningMsg: "",
          valueType: item.valueType,
          defaultValue: item.defaultValue
        };
        if (item.extra) {
          for (const ek of Object.keys(item.extra)) {
            if (ek.startsWith("init") && typeof item.extra[ek] === "string") {
              try {
                const computed = this._evalLogic(
                  { ...this._buildFormValues(), global: this._global, value: initVal },
                  item.extra[ek]
                );
                if (computed !== void 0) {
                  this._fields[key][ek.replace(/^init/, "")] = computed;
                }
              } catch {
              }
            }
          }
        }
      }
    }
    for (const group of this.schema.groups) {
      for (const item of group.items) {
        const field = this._fields[item.key];
        if (!field) continue;
        const shouldFire = item.initRelationsAtStart && this._relationsMap[item.key] && (field.visible || item.relationsWhenHidden) && !field.errMsg;
        if (shouldFire) {
          const value = field.value;
          if (isValidValue(value)) {
            this._trackAsync(this._applyRelations(item.key, value));
          } else {
            this._trackAsync(this._applyRelations(item.key, value, true));
          }
        }
      }
    }
    while (this._pendingAsyncTasks.length > 0) {
      const tasks = this._pendingAsyncTasks.splice(0);
      await Promise.all(tasks);
    }
    this._isInit = true;
    this._dirtyTracking = true;
    await this._emit("afterInit", cloneObj(this._fields));
  }
  /**
   * 设置控件数据 — 完整中间件管道
   * eventType 控制校验/存储时机（对标 parser IGNORE_FORMEVENTTYPES）
   */
  setControlData(key, value, opts) {
    if (!this._fields[key] && !this._itemMap[key]) return;
    const IGNORED = ["inputChange", "inputFocus", "pickShow"];
    if (opts?.eventType && IGNORED.includes(opts.eventType) && !(this._itemMap[key]?.type === "list" && opts.eventType === "inputChange")) {
      this._emit("controlAction", { key, eventType: opts.eventType, value });
      return;
    }
    if (opts?.eventType === "searchChange") {
      opts = { ...opts, skipRelation: true };
    }
    const task = () => {
      const item = this._itemMap[key];
      if (opts?.changeType === "clear") {
        const extra = item?.extra || {};
        const clearBoth = extra["clearBoth"];
        const clearVal = extra["clearValue"];
        value = clearVal !== void 0 ? clearVal : item?.defaultValue ?? "";
        if (Array.isArray(clearBoth)) {
          for (const target of clearBoth) {
            if (this._fields[target]) {
              if (this._dirtyTracking && this._fields[target].value !== "") this._fields[target]._dirty = true;
              this._fields[target].value = "";
              this._fields[target].showValue = "";
              this._fields[target].errMsg = "";
            }
          }
        }
      }
      if (this._dirtyTracking && this._fields[key]) {
        const oldVal = this._fields[key].value;
        if (oldVal !== value) {
          this._fields[key]._dirty = true;
        }
      }
      if (opts?.extraFields) {
        Object.assign(this._fields[key], opts.extraFields);
      }
      this._fields[key].value = value;
      this._computeShowValue(key, value, item);
      if (!opts?.skipVerify && item?.type === "list" && (opts?.eventType === void 0 || opts.eventType === "inputChange" || opts.eventType === "inputBlur" || opts.eventType === "confirm")) {
        this._validateListCollections(key, value, "blur", true);
      }
      if (!opts?.skipVerify) {
        const hasRules = item?.rules && item.rules.length > 0;
        const hasWarnings = item?.warningRules && item.warningRules.length > 0;
        const hasRequired = item?.required;
        if (hasRules || hasWarnings || hasRequired) {
          const result = validateControlValue({
            expressionOptions: this._expressionOptions,
            item,
            value,
            formValues: this._buildFormValues()
          });
          const allSubmitOnly = item?.rules && item.rules.length > 0 && item.rules.every((r) => r.trigger === "submit");
          if (allSubmitOnly) {
            this._fields[key]._pendingErrMsg = result.errMsg;
          } else {
            this._fields[key].errMsg = result.errMsg;
            this._fields[key].warningMsg = result.popMsg;
          }
          if (result.errMsg || result.popMsg) {
            this._recordValidateFail({
              key,
              errMsg: result.errMsg,
              popMsg: result.popMsg,
              value,
              rules: (item?.rules || []).filter((r) => !allSubmitOnly || r.trigger === "submit").map((r) => ({ type: r.type, message: r.message, trigger: r.trigger }))
            });
            this._emit("checkFail", {
              key,
              errMsg: result.errMsg,
              popMsg: result.popMsg,
              value,
              rules: (item?.rules || []).map((r) => ({
                type: r.type,
                message: r.message,
                trigger: r.trigger
              }))
            });
          } else {
            this._lastValidateFails = this._lastValidateFails.filter((d) => d.key !== key);
          }
        }
      }
      this._persistField(key);
      const shouldRelate = !opts?.skipRelation && (this._fields[key].visible || item?.relationsWhenHidden);
      if (shouldRelate) {
        this._trackAsync(this._applyRelations(key, value));
      }
      this._emit("afterChange", { key, value });
      if (item?.type === "task" && !opts?.skipJump) {
        this._emit("controlJump", {
          key,
          value,
          taskType: item.props?.taskType,
          taskCategory: item.props?.taskCategory,
          props: item.props
        });
      }
    };
    this._queue.push(task);
    if (!this._isProcessing) this._drainQueue();
  }
  /**
   * 校验所有可见字段，设置 errMsg 并触发 afterChange
   * 用于提交前展示所有错误
   */
  validateAll() {
    let hasError = false;
    for (const key of Object.keys(this._fields)) {
      const field = this._fields[key];
      const item = this._itemMap[key];
      if (!item) continue;
      if (!field.visible) continue;
      if (item.type === "agreement") continue;
      if (!item.label) continue;
      if (field._pendingErrMsg) {
        field.errMsg = field._pendingErrMsg;
        delete field._pendingErrMsg;
      }
      const result = validateControlValue({
        expressionOptions: this._expressionOptions,
        item,
        value: field.value,
        formValues: this._buildFormValues()
      });
      if (result.errMsg) {
        field.errMsg = result.errMsg;
        hasError = true;
      } else {
        field.errMsg = "";
      }
      field.warningMsg = result.popMsg;
      if (result.errMsg || result.popMsg) {
        this._emit("checkFail", {
          key,
          errMsg: result.errMsg,
          popMsg: result.popMsg,
          value: field.value
        });
      }
      if (item.type === "list") {
        const hasCollectionError = this._validateListCollections(
          key,
          field.value,
          "submit",
          true
        );
        if (hasCollectionError) hasError = true;
      }
    }
    this._emit("afterChange", { validateAll: true, hasError });
    return !hasError;
  }
  getControlData(key) {
    return this._fields[key] ? cloneObj(this._fields[key]) : void 0;
  }
  /**
   * 【差异1+差异2 修复】收集表单数据 — 对标原 collectFormData
   */
  collectFormData(opts) {
    const result = {};
    const visiblePaths = [];
    for (const key of Object.keys(this._fields)) {
      const field = this._fields[key];
      const item = this._itemMap[key];
      if (!item) continue;
      if (!field.visible) {
        const value = item.collectWhenHidden ? field.value : item.defaultValue;
        if (isValidValue(value)) {
          result[key] = value;
        }
        if (!result[key] || Array.isArray(result[key]) && !result[key].length) {
          delete result[key];
          continue;
        }
      }
      if (field.visible) {
        visiblePaths.push(key);
      }
    }
    for (const key of visiblePaths) {
      const task = () => {
        const field = this._fields[key];
        const item = this._itemMap[key];
        if (!item) return;
        if (!opts?.skipVerify && item.rules && item.rules.length > 0) {
          const result2 = validateControlValue({
            expressionOptions: this._expressionOptions,
            item,
            value: field.value,
            formValues: this._buildFormValues()
          });
          field.errMsg = result2.errMsg;
          field.warningMsg = result2.popMsg;
        }
        if (!opts?.skipVerify && item.type === "list") {
          this._validateListCollections(key, field.value, "submit", true);
        }
      };
      task();
    }
    for (const key of visiblePaths) {
      const field = this._fields[key];
      const item = this._itemMap[key];
      if (!item) continue;
      if (item.submittable === false) continue;
      if (!opts?.skipVerify) {
        if (field._pendingErrMsg) {
          field.errMsg = field._pendingErrMsg;
          delete field._pendingErrMsg;
        }
        if (field.errMsg) {
          throw new Error(`\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${key}, \u9519\u8BEF\u4FE1\u606F: ${field.errMsg}`);
        }
        const collectionErrors = field.collectionErrors;
        const firstCollectionError = collectionErrors && Object.entries(collectionErrors)[0];
        if (firstCollectionError) {
          throw new Error(
            `\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${firstCollectionError[0]}, \u9519\u8BEF\u4FE1\u606F: ${firstCollectionError[1]}`
          );
        }
      }
      result[key] = item.emptyValuePolicy === "preserve" && isEmptyValue(field.value) ? field.value : adjustValueType(field.value, item.valueType);
    }
    this._emit("fetchFormFields", result);
    return result;
  }
  /**
   * 【缺口 9】异步收集（含 serverValidate）
   */
  async collectFormDataAsync(opts) {
    const result = {};
    for (const key of Object.keys(this._fields)) {
      const field = this._fields[key];
      const item = this._itemMap[key];
      if (!item) continue;
      if (!field.visible && !item.collectWhenHidden) continue;
      if (item.submittable === false) continue;
      if (!opts?.skipVerify && field.visible) {
        if (field._pendingErrMsg) {
          field.errMsg = field._pendingErrMsg;
          delete field._pendingErrMsg;
          throw new Error(`\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${key}, ${field.errMsg}`);
        }
        const valResult = validateControlValue({
          expressionOptions: this._expressionOptions,
          item,
          value: field.value,
          formValues: this._buildFormValues()
        });
        if (valResult.errMsg) {
          field.errMsg = valResult.errMsg;
          throw new Error(`\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${key}, ${valResult.errMsg}`);
        }
        if (item.type === "list" && this._validateListCollections(key, field.value, "submit", true)) {
          const collectionErrors = field.collectionErrors;
          const firstCollectionError = Object.entries(collectionErrors)[0];
          throw new Error(
            `\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${firstCollectionError[0]}, ${firstCollectionError[1]}`
          );
        }
        if (item.serverValidate && (item.required !== false || !isEmptyValue(field.value))) {
          try {
            const api = (this.schema.apis || []).find((a) => a.id === item.serverValidate);
            if (api) {
              const svResult = await this._fetchAPI(api, { key, value: field.value });
              if (svResult && svResult.code !== 0) {
                field.errMsg = svResult.msg || "\u670D\u52A1\u7AEF\u6821\u9A8C\u4E0D\u901A\u8FC7";
                throw new Error(`\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${key}, ${field.errMsg}`);
              }
              field.errMsg = "";
            }
          } catch (e) {
            if (e.message?.includes("\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25")) throw e;
          }
        }
      }
      result[key] = item.emptyValuePolicy === "preserve" && isEmptyValue(field.value) ? field.value : adjustValueType(field.value, item.valueType);
    }
    this._emit("fetchFormFields", result);
    return result;
  }
  /**
   * 【缺口 10】提交表单 — isClearStore
   */
  async submitForm(opts) {
    let formData = await this.collectFormDataAsync(opts);
    const beforeResult = await this._emitAsync("beforeSubmit", formData);
    if (beforeResult !== void 0) formData = beforeResult;
    let response;
    let err;
    try {
      const submitApi = (this.schema.apis || []).find((a) => a.id === this.schema.submitApi);
      if (submitApi) {
        response = await this._fetchAPI(submitApi, { submitData: formData });
      }
    } catch (e) {
      err = e;
    }
    await this._emitAsync("afterSubmit", { response, err });
    if (opts?.isClearStore) this.clearStore();
    if (err) throw err;
    return response;
  }
  clearStore() {
    if (this.schema.storageKey) {
      this._storage.remove(this.schema.storageKey);
    }
  }
  on(event, handler) {
    const list = this._listeners.get(event) || [];
    list.push(handler);
    this._listeners.set(event, list);
  }
  off(event, handler) {
    const list = this._listeners.get(event) || [];
    this._listeners.set(event, list.filter((h) => h !== handler));
  }
  destroy() {
    this._listeners.clear();
    this._fields = {};
    this._itemMap = {};
    this._relationsMap = {};
  }
  /**
   * 公开的 API 调用方法（供控件层主动发起请求：搜索、验证码等）
   * @param apiIdOrApi - API ID 字符串或 FormApi 对象
   * @param injects - 额外注入的上下文参数
   * @returns 经过 interptor 转换后的响应数据
   */
  async fetchApi(apiIdOrApi, injects) {
    let api;
    if (typeof apiIdOrApi === "string") {
      api = (this.schema.apis || []).find((a) => a.id === apiIdOrApi);
    } else {
      api = apiIdOrApi;
    }
    if (!api) {
      return this._emitAsync("fetchAPI", {
        id: typeof apiIdOrApi === "string" ? apiIdOrApi : apiIdOrApi.id,
        scene: "other",
        extraParams: injects || {},
        injects: { ...this._buildFormValues(), global: this._global, ...injects }
      });
    }
    return this._fetchAPI(api, injects);
  }
  flush() {
    while (this._queue.length > 0) {
      const task = this._queue.shift();
      if (task) {
        try {
          task();
        } catch {
        }
      }
    }
    this._isProcessing = false;
  }
  async flushAsync() {
    this.flush();
    while (this._pendingAsyncTasks.length > 0) {
      const tasks = this._pendingAsyncTasks.splice(0);
      await Promise.all(tasks);
    }
  }
  /**
   * 搜集增量字段数据，转换为 interrupt item 格式。
   * 仅返回 _dirty=true 且值与原始 answer 不同的字段。
   *
   * @param interruptItems - AI 对话返回的原始 interrupt.data.items（作为模板和基线）
   * @returns 仅包含被修改字段的 InterruptItem[]（与入参格式一致）
   */
  collectDirtyData(interruptItems) {
    const results = [];
    for (const template of interruptItems) {
      const key = template.item_key;
      const field = this._fields[key];
      if (!field) continue;
      if (!field._dirty) continue;
      if (!field.visible) continue;
      const formatted = this._formatInterruptAnswer(key, field.value);
      if (formatted.answer === template.answer) continue;
      const newItem = {
        ...template,
        answer: formatted.answer,
        answered: true
      };
      if (template.answer_items !== void 0 || formatted.answerItems !== void 0) {
        newItem.answer_items = formatted.answerItems || template.answer_items;
      }
      if (template.answer_extra_json !== void 0 || formatted.extraJson !== void 0) {
        newItem.answer_extra_json = formatted.extraJson || template.answer_extra_json;
      }
      results.push(newItem);
    }
    return results;
  }
  /**
   * 重置 dirty 标记。
   * 不带参数：重置所有字段
   * 带参数：重置指定字段
   */
  resetDirty(key) {
    if (key) {
      if (this._fields[key]) {
        delete this._fields[key]._dirty;
      }
    } else {
      for (const k of Object.keys(this._fields)) {
        delete this._fields[k]._dirty;
      }
    }
  }
  _trackAsync(promise) {
    this._pendingAsyncTasks.push(promise);
    promise.finally(() => {
      const idx = this._pendingAsyncTasks.indexOf(promise);
      if (idx >= 0) this._pendingAsyncTasks.splice(idx, 1);
    });
  }
  // ─── 内部方法 ────────────────────────────────────────────────
  _drainQueue() {
    if (this._isProcessing) return;
    this._isProcessing = true;
    while (this._queue.length > 0) {
      const task = this._queue.shift();
      if (task) {
        try {
          task();
        } catch {
        }
      }
    }
    this._isProcessing = false;
  }
  _computeShowValue(key, value, item) {
    const it = item || this._itemMap[key];
    if (it?.showValueTemplate && value != null && value !== "") {
      try {
        const injects = { ...this._buildFormValues(), value, global: this._global };
        this._fields[key].showValue = String(
          this._evalLogic(injects, it.showValueTemplate) || ""
        );
      } catch {
      }
    } else if (Array.isArray(value) && value.length > 0) {
      this._fields[key].showValue = value.map((v) => v.name || v).join("");
      if (value[0]?.adcode) {
        this._fields[key].province = value[0].name;
        this._fields[key].province_code = value[0].adcode;
      }
      if (value[1]?.adcode) {
        this._fields[key].city = value[1].name;
        this._fields[key].city_code = value[1].adcode;
      }
      if (value[2]?.adcode) {
        this._fields[key].country = value[2].name;
        this._fields[key].country_code = value[2].adcode;
      }
      this._computeExtraJson(key);
    } else if (value != null && value !== "") {
      if (typeof value === "object" && value.name) {
        this._fields[key].showValue = value.name;
      } else {
        this._fields[key].showValue = String(value);
      }
    } else {
      this._fields[key].showValue = "";
    }
  }
  _computeExtraJson(key) {
    const field = this._fields[key];
    if (!field) return;
    field.extraJson = JSON.stringify({
      province_code: field.province_code || "",
      province_name: field.province || "",
      city_code: field.city_code || "",
      city_name: field.city || "",
      district_code: field.country_code || "",
      district_name: field.country || "",
      rd_code: "",
      rd_name: "",
      location: "",
      town_code: "",
      town_name: ""
    });
  }
  async _applyRelations(sourceKey, value, localStateOnly = false) {
    const relations = this._relationsMap[sourceKey]?.filter(
      (relation) => !localStateOnly || relation.type === "local" && (relation.effect === "visible" || relation.effect === "disabled")
    );
    if (!relations || relations.length === 0) return;
    const whenActiveFlags = /* @__PURE__ */ new Map();
    const activeRels = relations.filter((r) => {
      let active = true;
      if (!r.when) active = true;
      else if (typeof r.when === "boolean") active = r.when;
      else if (typeof r.when === "object" && "logic" in r.when) {
        try {
          active = !!this._evalLogic(
            { ...this._buildFormValues(), value },
            r.when.logic
          );
        } catch {
          active = false;
        }
      }
      whenActiveFlags.set(r, active);
      return active;
    });
    const localRels = activeRels.filter((r) => r.type === "local");
    const remoteRels = activeRels.filter((r) => r.type === "remote");
    let remoteData = {};
    for (const rel of remoteRels) {
      if (rel.api) {
        try {
          const api = (this.schema.apis || []).find((a) => a.id === rel.api);
          if (api) {
            const result = await this._fetchAPI(api, { sourceKey, value });
            if (result) remoteData = { ...remoteData, ...result };
          }
        } catch {
        }
      }
    }
    const snapshot = this._buildSnapshot();
    for (const k of Object.keys(remoteData)) {
      if (snapshot[k]) snapshot[k].value = remoteData[k];
    }
    const effects = resolveRelations({
      sourceKey,
      value,
      formSnapshot: snapshot,
      relations: localRels,
      expressionOptions: this._expressionOptions
    });
    const applied = [];
    for (const rel of remoteRels) {
      const target = rel.target;
      if (!target || !this._fields[target]) continue;
      const field = this._fields[target];
      switch (rel.effect) {
        case "value": {
          const oldValue = field.value;
          const newVal = snapshot[target]?.value;
          if (newVal !== void 0 && newVal !== oldValue) {
            if (this._dirtyTracking) field._dirty = true;
            field.value = newVal;
            this._computeShowValue(target, newVal);
            this._persistField(target);
            this._emit("afterChange", { key: target, value: newVal });
            applied.push({
              target,
              effect: "value",
              type: "remote",
              oldValue,
              newValue: newVal,
              logic: rel.logic
            });
          }
          break;
        }
        case "visible":
          if (typeof snapshot[target]?.visible === "boolean") {
            const oldValue = field.visible;
            const newValue = snapshot[target].visible;
            field.visible = newValue;
            if (oldValue !== newValue) {
              applied.push({
                target,
                effect: "visible",
                type: "remote",
                oldValue,
                newValue,
                logic: rel.logic
              });
            }
          }
          break;
        case "disabled":
          if (typeof snapshot[target]?.disabled === "boolean") {
            const oldValue = field.disabled;
            const newValue = snapshot[target].disabled;
            field.disabled = newValue;
            if (oldValue !== newValue) {
              applied.push({
                target,
                effect: "disabled",
                type: "remote",
                oldValue,
                newValue,
                logic: rel.logic
              });
            }
          }
          break;
      }
    }
    for (const effect of effects) {
      const field = this._fields[effect.target];
      if (!field) continue;
      const oldValue = effect.effect === "value" ? field.value : effect.effect === "visible" ? field.visible : field.disabled;
      switch (effect.effect) {
        case "value":
          if (this._dirtyTracking) field._dirty = true;
          field.value = effect.newValue;
          this._computeShowValue(effect.target, effect.newValue);
          this._persistField(effect.target);
          this._emit("afterChange", { key: effect.target, value: effect.newValue });
          break;
        case "visible":
          field.visible = effect.newValue;
          break;
        case "disabled":
          field.disabled = effect.newValue;
          break;
      }
      if (oldValue !== effect.newValue) {
        const matched = localRels.find(
          (r) => r.target === effect.target && r.effect === effect.effect
        );
        applied.push({
          target: effect.target,
          effect: effect.effect,
          type: "local",
          oldValue,
          newValue: effect.newValue,
          logic: matched?.logic
        });
      }
    }
    const trace = {
      sourceKey,
      sourceValue: value,
      at: Date.now(),
      evaluated: relations.map((r) => ({
        target: r.target,
        effect: r.effect,
        type: r.type,
        whenActive: whenActiveFlags.get(r) !== false,
        logic: r.logic
      })),
      applied
    };
    this._lastRelationTrace = trace;
    this._emit("relationTrace", cloneObj(trace));
  }
  _persistField(key) {
    const item = this._itemMap[key];
    if (!item || item.persistable === false) return;
    if (!this.schema.storageKey) return;
    const stored = this._storage.get(this.schema.storageKey) || {};
    stored[key] = this._fields[key]?.value;
    this._storage.set(this.schema.storageKey, stored);
  }
  _buildSnapshot() {
    const s = {};
    for (const k of Object.keys(this._fields)) {
      const f = this._fields[k];
      s[k] = { value: f.value, visible: f.visible, disabled: f.disabled };
    }
    return s;
  }
  _buildFormValues() {
    const v = {};
    for (const k of Object.keys(this._fields)) v[k] = this._fields[k].value;
    return v;
  }
  _buildFormValuesWithBusinessFields() {
    const values = this._buildFormValues();
    for (const key of Object.keys(this._fields)) {
      const businessField = this._itemMap[key]?.extra?.businessField;
      if (typeof businessField === "string" && !(businessField in values)) {
        values[businessField] = this._fields[key].value;
      }
    }
    return values;
  }
  _validateListCollections(key, value, trigger, emitErrors) {
    const item = this._itemMap[key];
    const field = this._fields[key];
    if (!item || !field || item.type !== "list") return false;
    const issues = validateCollectionRules(
      item,
      key,
      value,
      trigger,
      this._buildFormValuesWithBusinessFields()
    );
    const collectionErrors = {};
    for (const issue of issues) {
      collectionErrors[issue.path] = issue.message;
      if (emitErrors) {
        this._emit("checkFail", {
          key: issue.path,
          errMsg: issue.message,
          popMsg: "",
          value
        });
      }
    }
    if (Object.keys(collectionErrors).length > 0) {
      field.collectionErrors = collectionErrors;
    } else {
      delete field.collectionErrors;
    }
    return issues.length > 0;
  }
  /**
   * 将当前字段值转换为 interrupt item 格式
   * select → "code: name" + answer_items
   * address → 拼接名 + answer_extra_json
   * input/text → String(value)
   */
  _formatInterruptAnswer(key, value) {
    const item = this._itemMap[key];
    const type = item?.type || "input";
    const result = {
      answer: ""
    };
    if (/^address/.test(type) && Array.isArray(value) && value.length > 0) {
      const names = value.map((v) => v.name || "").filter(Boolean);
      result.answer = names.join("");
      const extra = {
        province_code: value[0]?.adcode || "",
        province_name: value[0]?.name || "",
        city_code: value[1]?.adcode || "",
        city_name: value[1]?.name || "",
        district_code: value[2]?.adcode || "",
        district_name: value[2]?.name || "",
        rd_code: "",
        rd_name: "",
        location: "",
        town_code: "",
        town_name: ""
      };
      result.extraJson = JSON.stringify(extra);
      return result;
    }
    if ((type === "select" || type === "cascader" || type === "search") && value != null && typeof value === "object" && !Array.isArray(value) && value.code !== void 0) {
      result.answer = `${value.code}: ${value.name || ""}`;
      result.answerItems = [{ code: String(value.code), name: value.name || "" }];
      return result;
    }
    if ((type === "select" || type === "cascader") && Array.isArray(value) && value.length > 0 && value[0]?.code !== void 0) {
      result.answer = value.map((v) => `${v.code}: ${v.name || ""}`).join(", ");
      result.answerItems = value.map((v) => ({ code: String(v.code), name: v.name || "" }));
      return result;
    }
    if (value != null && value !== "") {
      if (typeof value === "object" && value.name) {
        result.answer = String(value.name);
      } else {
        result.answer = String(value);
      }
    }
    return result;
  }
  /**
   * 【差异7】选择器默认值解析 — 对标 getDefaultValue
   */
  _resolveSelectDefault(item) {
    const extra = item.extra || {};
    if (extra.defaultSelectCode !== void 0 || item.props?.defaultSelectCode !== void 0) {
      return this._normalSelectDefault(item);
    }
    if (extra.defaultMultiStepCodes !== void 0 || item.props?.defaultMultiStepCodes !== void 0) {
      return this._multiStepSelectDefault(item);
    }
    if (item.initOptions && item.initOptions.length > 0) return [];
    return item.defaultValue;
  }
  _normalSelectDefault(item) {
    const code = String(item.extra?.defaultSelectCode ?? item.props?.defaultSelectCode ?? "");
    const codes = code.trim().split(",");
    const opts = item.initOptions || [];
    const isSingle = item.props?.isSingle !== false;
    if (!isSingle) {
      return opts.filter((o) => codes.includes(String(o.code)));
    }
    return opts.find((o) => o.code === code) || null;
  }
  _multiStepSelectDefault(item) {
    const code = String(item.extra?.defaultMultiStepCodes ?? item.props?.defaultMultiStepCodes ?? "");
    const codes = code.trim().split(",");
    if (codes.length < 2) return [];
    const opts = item.initOptions || [];
    const l1 = opts.find((o) => o.code === codes[0]);
    if (!l1 || !Array.isArray(l1.child)) return [];
    const l2 = l1.child.find((c) => c.code === codes[1]);
    if (!l2) return [];
    return [{ code: l1.code, name: l1.name }, { code: l2.code, name: l2.name }];
  }
  /**
   * 对标原 legacy-form-core processRequest + parser-mixin doSpecificFetch：
   * 0. accessMode 校验（非前端直调 → 跳过）
   * 1. additionParams → 从 injects 计算额外请求参数
   * 2. api.params → 逐参数注入，emit addApiParam 让消费者处理，回退到 default
   * 3. 发射 fetchAPI 事件 → 消费者执行 HTTP 调用
   * 4. interptor → 转换响应数据
   * 5. extraLogic → 副作用（如弹窗提示）
   * 6. failback → 错误时兜底返回
   */
  async _fetchAPI(api, extraInjects) {
    const injects = {
      ...this._buildFormValues(),
      global: this._global,
      ...extraInjects
    };
    let extraParams = {};
    if (api.additionParams) {
      try {
        const computed = this._evalLogic(injects, api.additionParams);
        if (computed && typeof computed === "object") {
          extraParams = computed;
        }
      } catch {
      }
    }
    if (api.params && api.params.length > 0) {
      for (const param of api.params) {
        if (extraParams[param.name] !== void 0) continue;
        const injected = await this._emitAsync("addApiParam", {
          api,
          paramName: param.name,
          defaultValue: param.default,
          injects
        });
        if (injected !== void 0) {
          extraParams[param.name] = injected;
        } else if (param.default !== void 0) {
          extraParams[param.name] = param.default;
        }
      }
    }
    let res;
    let fetchErr;
    try {
      res = await this._emitAsync("fetchAPI", {
        id: api.id,
        scene: api.scene,
        api,
        extraParams,
        injects
      });
    } catch (err) {
      fetchErr = err;
    }
    if (fetchErr || res === void 0) {
      if (api.failback) {
        try {
          return this._evalLogic(injects, api.failback);
        } catch {
        }
      }
      if (fetchErr) throw fetchErr;
      return void 0;
    }
    let response = res;
    if (api.interptor) {
      try {
        const transformed = this._evalLogic(
          { ...injects, res },
          api.interptor
        );
        if (transformed !== void 0) {
          response = transformed;
        }
      } catch {
      }
    }
    if (api.extraLogic) {
      try {
        this._evalLogic({ ...injects, response }, api.extraLogic);
      } catch {
      }
    }
    return response;
  }
  _emit(event, ...args) {
    const list = this._listeners.get(event) || [];
    for (const h of list) {
      try {
        h(...args);
      } catch {
      }
    }
  }
  async _emitAsync(event, ...args) {
    const list = this._listeners.get(event) || [];
    let result;
    for (const h of list) {
      try {
        const r = await h(...args);
        if (r !== void 0) result = r;
      } catch {
      }
    }
    return result;
  }
};

// output/oss-release/agentprismform-2.10.0/packages/core/src/questionnaire.ts
function buildValidation(rules) {
  const isSensitiveWordRule = (r) => {
    if (r.type !== "regex" || !r.regex) return false;
    return r.regex.length > 200 && /^\(\?:/.test(r.regex);
  };
  const messages = rules.filter((r) => !isSensitiveWordRule(r) && r.type !== "required").map((r) => r.message);
  return messages.length > 0 ? messages.join("; ") : void 0;
}
function schemaToQuestionnaire(schema) {
  const groups = [];
  let seq = 0;
  for (const group of schema.groups) {
    const fields = [];
    for (const item of group.items) {
      if (item.type === "agreement") continue;
      seq++;
      const field = {
        key: item.key,
        question: item.label || item.key,
        question_seq: seq,
        type: item.type,
        required: item.required
      };
      if (item.description) {
        field.description = item.description;
      }
      if (item.initOptions && item.initOptions.length > 0) {
        field.options = item.initOptions;
      }
      if (item.rules && item.rules.length > 0) {
        const validation = buildValidation(item.rules);
        if (validation) {
          field.validation = validation;
        }
      }
      fields.push(field);
    }
    groups.push({
      key: group.key,
      title: group.title,
      description: group.description,
      fields
    });
  }
  return groups;
}

// output/oss-release/agentprismform-2.10.0/packages/core/src/jsonSchemaAdapter.ts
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
export {
  DEFAULT_MAX_DEPTH,
  DEFAULT_MAX_LENGTH,
  ExpressionError,
  FormCore,
  adjustValueType,
  calculateValueFromLogicStr,
  classifyExpression,
  classifySchemaExpressions,
  cloneObj,
  ensureFormSchema,
  evaluateExpression,
  findNodePath,
  fromJsonSchema,
  generateFunctionFromStr,
  getByteLen,
  isJsonSchema,
  isSafeV1Expression,
  isValidValue,
  parseSafeV1,
  resolveRelationChain,
  resolveRelations,
  schemaToQuestionnaire,
  tokenize,
  tryConvertToSafeV1,
  validateControlValue
};
