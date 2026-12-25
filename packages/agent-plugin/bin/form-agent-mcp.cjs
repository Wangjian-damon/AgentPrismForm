#!/usr/bin/env node
"use strict";
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// output/oss-release/agentprismform-2.10.0/packages/core/dist/types.js
var require_types = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/types.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/expression/types.js
var require_types2 = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/expression/types.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.DEFAULT_MAX_DEPTH = exports2.DEFAULT_MAX_LENGTH = exports2.ExpressionError = void 0;
    var ExpressionError = class extends Error {
      constructor(code, message) {
        super(message);
        this.name = "ExpressionError";
        this.code = code;
      }
    };
    exports2.ExpressionError = ExpressionError;
    exports2.DEFAULT_MAX_LENGTH = 512;
    exports2.DEFAULT_MAX_DEPTH = 32;
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/expression/safeV1.js
var require_safeV1 = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/expression/safeV1.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.SAFE_V1_HELPERS = void 0;
    exports2.tokenize = tokenize;
    exports2.parseSafeV1 = parseSafeV1;
    exports2.evalSafeV1 = evalSafeV1;
    exports2.isSafeV1Expression = isSafeV1Expression;
    var types_1 = require_types2();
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
            throw new types_1.ExpressionError("EXPR_UNTERMINATED_STRING", "\u5B57\u7B26\u4E32\u672A\u6B63\u786E\u7ED3\u675F");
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
            throw new types_1.ExpressionError("EXPR_INVALID_NUMBER", `\u975E\u6CD5\u6570\u5B57: ${value}`);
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
          throw new types_1.ExpressionError("EXPR_FORBIDDEN_TOKEN", `\u7981\u6B62\u7684\u7B26\u53F7: ${ch}`);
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
        throw new types_1.ExpressionError("EXPR_UNEXPECTED_CHAR", `\u610F\u5916\u5B57\u7B26: ${ch}`);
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
          throw new types_1.ExpressionError("EXPR_TRAILING", `\u591A\u4F59\u5185\u5BB9: ${this.current().value}`);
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
          if (t.value === "true")
            return { kind: "literal", value: true };
          if (t.value === "false")
            return { kind: "literal", value: false };
          if (t.value === "null")
            return { kind: "literal", value: null };
          if (t.value === "undefined")
            return { kind: "literal", value: void 0 };
          if (BLOCKED_IDENTS.has(t.value)) {
            throw new types_1.ExpressionError("EXPR_FORBIDDEN_IDENT", `\u7981\u6B62\u6807\u8BC6\u7B26: ${t.value}`);
          }
          if (this.current().type === "lparen") {
            if (!WHITELIST_FNS.has(t.value)) {
              throw new types_1.ExpressionError("EXPR_FORBIDDEN_CALL", `\u975E\u767D\u540D\u5355\u51FD\u6570: ${t.value}`);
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
              throw new types_1.ExpressionError("EXPR_MISSING_RPAREN", "\u7F3A\u5C11 )");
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
            throw new types_1.ExpressionError("EXPR_MISSING_RPAREN", "\u7F3A\u5C11 )");
          }
          this.eat();
          return node;
        }
        throw new types_1.ExpressionError("EXPR_UNEXPECTED_TOKEN", `\u610F\u5916 token: ${t.value || t.type}`);
      }
      assertDepth(depth) {
        if (depth > this.maxDepth) {
          throw new types_1.ExpressionError("EXPR_TOO_DEEP", `\u8868\u8FBE\u5F0F\u5D4C\u5957\u8D85\u8FC7 ${this.maxDepth}`);
        }
      }
    };
    exports2.SAFE_V1_HELPERS = {
      isEmpty: (v) => v == null || v === "" || Array.isArray(v) && v.length === 0,
      len: (v) => typeof v === "string" || Array.isArray(v) ? v.length : 0,
      includes: (hay, needle) => {
        if (typeof hay === "string")
          return hay.includes(String(needle));
        if (Array.isArray(hay))
          return hay.includes(needle);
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
      const fn = exports2.SAFE_V1_HELPERS[name];
      if (!fn) {
        throw new types_1.ExpressionError("EXPR_FORBIDDEN_CALL", `\u975E\u767D\u540D\u5355\u51FD\u6570: ${name}`);
      }
      return fn(...args);
    }
    function evalAst(node, context) {
      switch (node.kind) {
        case "literal":
          return node.value;
        case "ident": {
          if (BLOCKED_IDENTS.has(node.name)) {
            throw new types_1.ExpressionError("EXPR_FORBIDDEN_IDENT", `\u7981\u6B62\u6807\u8BC6\u7B26: ${node.name}`);
          }
          if (!(node.name in context))
            return void 0;
          const value = context[node.name];
          if (typeof value === "function") {
            throw new types_1.ExpressionError("EXPR_FORBIDDEN_VALUE", `\u5B57\u6BB5 ${node.name} \u4E0D\u53EF\u4E3A\u51FD\u6570`);
          }
          return value;
        }
        case "unary": {
          const v = evalAst(node.arg, context);
          if (node.op === "!")
            return !v;
          if (node.op === "-")
            return -Number(v);
          if (node.op === "+")
            return +Number(v);
          throw new types_1.ExpressionError("EXPR_UNKNOWN_OP", `\u672A\u77E5\u4E00\u5143\u8FD0\u7B97: ${node.op}`);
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
              throw new types_1.ExpressionError("EXPR_UNKNOWN_OP", `\u672A\u77E5\u8FD0\u7B97: ${node.op}`);
          }
        }
        case "call":
          return callFn(node.name, node.args.map((a) => evalAst(a, context)));
      }
    }
    function parseSafeV1(expression, maxDepth = types_1.DEFAULT_MAX_DEPTH) {
      const tokens = tokenize(expression);
      return new Parser(tokens, maxDepth).parse();
    }
    function evalSafeV1(expression, context, options) {
      const maxLength = options?.maxLength ?? types_1.DEFAULT_MAX_LENGTH;
      const maxDepth = options?.maxDepth ?? types_1.DEFAULT_MAX_DEPTH;
      if (typeof expression !== "string") {
        throw new types_1.ExpressionError("EXPR_NOT_STRING", "\u8868\u8FBE\u5F0F\u5FC5\u987B\u662F\u5B57\u7B26\u4E32");
      }
      if (expression.length > maxLength) {
        throw new types_1.ExpressionError("EXPR_TOO_LONG", `\u8868\u8FBE\u5F0F\u957F\u5EA6\u8D85\u8FC7 ${maxLength}`);
      }
      const ast = parseSafeV1(expression, maxDepth);
      return evalAst(ast, context || {});
    }
    function isSafeV1Expression(expression, options) {
      if (typeof expression !== "string")
        return false;
      const maxLength = options?.maxLength ?? types_1.DEFAULT_MAX_LENGTH;
      if (expression.length > maxLength)
        return false;
      try {
        parseSafeV1(expression, options?.maxDepth ?? types_1.DEFAULT_MAX_DEPTH);
        return true;
      } catch {
        return false;
      }
    }
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/expression/index.js
var require_expression = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/expression/index.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.tokenize = exports2.parseSafeV1 = exports2.isSafeV1Expression = exports2.DEFAULT_MAX_LENGTH = exports2.DEFAULT_MAX_DEPTH = exports2.ExpressionError = void 0;
    exports2.evaluateExpression = evaluateExpression;
    exports2.classifyExpression = classifyExpression;
    exports2.tryConvertToSafeV1 = tryConvertToSafeV1;
    exports2.classifySchemaExpressions = classifySchemaExpressions;
    var safeV1_1 = require_safeV1();
    var types_1 = require_types2();
    function evalLegacyTrusted(expression, context) {
      const trimmed = String(expression).trim();
      const body = trimmed.startsWith("return") ? trimmed : `return ${trimmed}`;
      const merged = { ...safeV1_1.SAFE_V1_HELPERS, ...context };
      const keys = Object.keys(merged);
      const values = Object.values(merged);
      const fn = new Function(...keys, body);
      return fn(...values);
    }
    var types_2 = require_types2();
    Object.defineProperty(exports2, "ExpressionError", { enumerable: true, get: function() {
      return types_2.ExpressionError;
    } });
    Object.defineProperty(exports2, "DEFAULT_MAX_DEPTH", { enumerable: true, get: function() {
      return types_2.DEFAULT_MAX_DEPTH;
    } });
    Object.defineProperty(exports2, "DEFAULT_MAX_LENGTH", { enumerable: true, get: function() {
      return types_2.DEFAULT_MAX_LENGTH;
    } });
    var safeV1_2 = require_safeV1();
    Object.defineProperty(exports2, "isSafeV1Expression", { enumerable: true, get: function() {
      return safeV1_2.isSafeV1Expression;
    } });
    Object.defineProperty(exports2, "parseSafeV1", { enumerable: true, get: function() {
      return safeV1_2.parseSafeV1;
    } });
    Object.defineProperty(exports2, "tokenize", { enumerable: true, get: function() {
      return safeV1_2.tokenize;
    } });
    function evaluateExpression(expression, context = {}, options = {}) {
      const trust = options.trust ?? "untrusted";
      const dialect = options.dialect ?? (trust === "untrusted" ? "safe-v1" : "legacy");
      if (trust === "untrusted" && dialect === "legacy") {
        throw new types_1.ExpressionError("UNTRUSTED_LEGACY", "\u4E0D\u53EF\u4FE1\u8DEF\u5F84\u7981\u6B62\u6267\u884C legacy \u8868\u8FBE\u5F0F\uFF1B\u8BF7\u8F6C\u6362\u4E3A safe-v1 \u6216\u6807\u8BB0\u4E3A\u53EF\u4FE1\u73AF\u5883");
      }
      if (dialect === "safe-v1" || trust === "untrusted") {
        return (0, safeV1_1.evalSafeV1)(expression, context, {
          maxLength: options.maxLength,
          maxDepth: options.maxDepth
        });
      }
      try {
        return evalLegacyTrusted(expression, context);
      } catch (e) {
        if (e instanceof types_1.ExpressionError)
          throw e;
        throw new types_1.ExpressionError("LEGACY_EVAL_FAILED", e?.message || "legacy \u8868\u8FBE\u5F0F\u6267\u884C\u5931\u8D25");
      }
    }
    function classifyExpression(expression) {
      if (typeof expression !== "string" || !expression.trim()) {
        return { kind: "legacy/untrusted", convertible: false, reason: "\u7A7A\u8868\u8FBE\u5F0F" };
      }
      if ((0, safeV1_1.isSafeV1Expression)(expression)) {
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
      if (!trimmed)
        return { ok: false, reason: "\u7A7A\u8868\u8FBE\u5F0F" };
      const banned = /\b(Function|eval|globalThis|window|process|require|constructor|__proto__|prototype)\b|\=\>|new\s+|=>|\[[^\]]*\]|\.\s*[A-Za-z_$]/;
      if (banned.test(trimmed)) {
        return { ok: false, reason: "\u5305\u542B\u4E0D\u53EF\u8F6C\u6362\u7684\u5371\u9669\u6216\u6210\u5458\u8BBF\u95EE\u8BED\u6CD5" };
      }
      const normalized = trimmed.replace(/\s*===\s*/g, " === ").replace(/\s*!==\s*/g, " !== ").replace(/\s*==\s*/g, " == ").replace(/\s*!=\s*/g, " != ").replace(/\s*&&\s*/g, " && ").replace(/\s*\|\|\s*/g, " || ").replace(/\s+/g, " ").trim();
      if (!(0, safeV1_1.isSafeV1Expression)(normalized)) {
        return { ok: false, reason: "\u65E0\u6CD5\u89E3\u6790\u4E3A safe-v1" };
      }
      try {
        (0, safeV1_1.parseSafeV1)(normalized);
      } catch (e) {
        return { ok: false, reason: e?.message || "\u89E3\u6790\u5931\u8D25" };
      }
      return { ok: true, expression: normalized };
    }
    function classifySchemaExpressions(schema) {
      const out = [];
      if (!schema || !Array.isArray(schema.groups))
        return out;
      schema.groups.forEach((group, gi) => {
        const items = group?.items;
        if (!Array.isArray(items))
          return;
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
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/utils.js
var require_utils = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/utils.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.evaluateExpression = void 0;
    exports2.generateFunctionFromStr = generateFunctionFromStr;
    exports2.calculateValueFromLogicStr = calculateValueFromLogicStr;
    exports2.getByteLen = getByteLen;
    exports2.cloneObj = cloneObj;
    exports2.isValidValue = isValidValue;
    exports2.adjustValueType = adjustValueType;
    exports2.findNodePath = findNodePath;
    var expression_1 = require_expression();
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
        return (0, expression_1.evaluateExpression)(logic, injects || {}, {
          trust: options?.trust ?? "trusted",
          dialect: options?.dialect ?? "legacy",
          maxLength: options?.maxLength,
          maxDepth: options?.maxDepth
        });
      } catch {
        return void 0;
      }
    }
    var expression_2 = require_expression();
    Object.defineProperty(exports2, "evaluateExpression", { enumerable: true, get: function() {
      return expression_2.evaluateExpression;
    } });
    function getByteLen(str) {
      if (str == null)
        return 0;
      if (typeof str !== "string")
        str = String(str);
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
      if (value == null)
        return false;
      if (Array.isArray(value) && value.length === 0)
        return false;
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
      function search(node, path2) {
        const current = [...path2, { code: node.code, name: node.name }];
        if (node.code === targetCode)
          return current;
        if (node.child) {
          for (const child of node.child) {
            const found = search(child, current);
            if (found)
              return found;
          }
        }
        return null;
      }
      for (const item of data) {
        const found = search(item, []);
        if (found)
          return found;
      }
      return [];
    }
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/validate.js
var require_validate = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/validate.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isEmptyValue = isEmptyValue;
    exports2.validateCollectionRules = validateCollectionRules;
    exports2.validateControlValue = validateControlValue;
    var utils_1 = require_utils();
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
      if (typeof value === "number" && Number.isNaN(value))
        return "number:NaN";
      try {
        return `${typeof value}:${JSON.stringify(value)}`;
      } catch {
        return `${typeof value}:${String(value)}`;
      }
    }
    function validateCollectionRules(item, listKey, value, trigger = "submit", formValues = {}) {
      if (item.type !== "list" || !Array.isArray(value))
        return [];
      const rules = (item.rules ?? []).filter((rule) => isCollectionRule(rule) && (trigger === "submit" || rule.trigger !== "submit"));
      const issues = [];
      for (const rule of rules) {
        const target = item.subItems?.find((subItem) => subItem.key === rule.fieldKey);
        if (!target)
          continue;
        const groups = /* @__PURE__ */ new Map();
        value.forEach((entry, itemIndex) => {
          if (!entry || typeof entry !== "object" || Array.isArray(entry))
            return;
          const fieldValue = entry[rule.fieldKey];
          if (isEmptyValue(fieldValue))
            return;
          if (target.required === false && rule.includeOptionalFields === false)
            return;
          if (target.visible === false && rule.includeHiddenFields !== true)
            return;
          const key = collectionValueKey(fieldValue);
          const indexes = groups.get(key) ?? [];
          indexes.push(itemIndex);
          groups.set(key, indexes);
        });
        for (const indexes of groups.values()) {
          if (indexes.length < 2)
            continue;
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
        const relationRules = (target.rules ?? []).filter((rule) => isRepeatableRelationRule(rule) && (trigger === "submit" || rule.trigger !== "submit"));
        for (const rule of relationRules) {
          const relation = rule.repeatableRelation;
          if (relation.type === "unique-within-items") {
            const groups = /* @__PURE__ */ new Map();
            value.forEach((entry, itemIndex) => {
              if (!entry || typeof entry !== "object" || Array.isArray(entry))
                return;
              const fieldValue = entry[relation.fieldKey];
              if (isEmptyValue(fieldValue))
                return;
              if (target.required === false && relation.includeOptionalFields === false)
                return;
              if (target.visible === false && relation.includeHiddenFields !== true)
                return;
              const valueKey = collectionValueKey(fieldValue);
              groups.set(valueKey, [...groups.get(valueKey) ?? [], itemIndex]);
            });
            for (const indexes of groups.values()) {
              if (indexes.length < 2)
                continue;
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
            if (!entry || typeof entry !== "object" || Array.isArray(entry))
              return;
            const leftValue = entry[relation.fieldKey];
            if (isEmptyValue(leftValue))
              return;
            const right = relation.right;
            const rightValue = right.scope === "form" ? formValues[right.runtimeKey ?? right.businessFieldId] : entry[right.fieldKey];
            if (isEmptyValue(rightValue))
              return;
            if (collectionValueKey(leftValue) !== collectionValueKey(rightValue))
              return;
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
          if (rule.type === "required")
            continue;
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
          if (!rule.regex)
            return null;
          const str = value != null ? String(value) : "";
          const re = new RegExp(rule.regex);
          if (!re.test(str))
            return rule.message || "\u683C\u5F0F\u4E0D\u6B63\u786E";
          return null;
        }
        case "logic": {
          if (!rule.logic)
            return null;
          try {
            const injects = { ...formValues, value };
            const result = (0, utils_1.calculateValueFromLogicStr)(injects, rule.logic, expressionOptions);
            if (!result)
              return rule.message || "\u6821\u9A8C\u4E0D\u901A\u8FC7";
            return null;
          } catch {
            return rule.message || "\u6821\u9A8C\u5F02\u5E38";
          }
        }
        case "byteLength": {
          if (!rule.byteLength)
            return null;
          const len = (0, utils_1.getByteLen)(value);
          if (len > rule.byteLength)
            return rule.message || `\u4E0D\u5F97\u8D85\u8FC7${rule.byteLength}\u5B57\u8282`;
          return null;
        }
        default:
          return null;
      }
    }
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/relations.js
var require_relations = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/relations.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.resolveRelations = resolveRelations;
    exports2.resolveRelationChain = resolveRelationChain;
    var utils_1 = require_utils();
    function normalizeRelationLogic(logic, expressionOptions) {
      const isSafe = expressionOptions?.dialect === "safe-v1" || expressionOptions?.trust === "untrusted";
      if (!isSafe)
        return logic;
      return logic.replace(/^\s*value\s*=\s*(?!=)/, "");
    }
    function resolveRelations(input) {
      const { sourceKey, value, formSnapshot, relations, expressionOptions } = input;
      const results = [];
      for (const rel of relations) {
        if (rel.type === "remote")
          continue;
        const target = rel.target;
        if (!target || target === sourceKey)
          continue;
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
              const newVal = (0, utils_1.calculateValueFromLogicStr)(injects, normalizeRelationLogic(rel.logic, expressionOptions), expressionOptions);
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
              const newVisible = (0, utils_1.calculateValueFromLogicStr)(injects, normalizeRelationLogic(rel.logic, expressionOptions), expressionOptions);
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
              const newDisabled = (0, utils_1.calculateValueFromLogicStr)(injects, normalizeRelationLogic(rel.logic, expressionOptions), expressionOptions);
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
            if (visited.has(dedupKey))
              continue;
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
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/FormCore.js
var require_FormCore = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/FormCore.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.FormCore = void 0;
    var validate_1 = require_validate();
    var relations_1 = require_relations();
    var utils_1 = require_utils();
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
        return this._lastRelationTrace ? (0, utils_1.cloneObj)(this._lastRelationTrace) : null;
      }
      /** 最近一批校验失败明细（按发生顺序；新的 setControlData 校验会追加/覆盖同 key） */
      getLastValidateFails() {
        return (0, utils_1.cloneObj)(this._lastValidateFails);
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
        const asSource = this._relationsMap[key] ? (0, utils_1.cloneObj)(this._relationsMap[key]) : [];
        const asTarget = [];
        for (const [sourceKey, rels] of Object.entries(this._relationsMap)) {
          for (const relation of rels) {
            if (relation.target === key) {
              asTarget.push({ sourceKey, relation: (0, utils_1.cloneObj)(relation) });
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
        return (0, utils_1.calculateValueFromLogicStr)(injects, logic, this._expressionOptions);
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
            if (initData?.[key] !== void 0)
              initVal = initData[key];
            else if (storedData[key] !== void 0)
              initVal = storedData[key];
            else if (paybackData[key] !== void 0)
              initVal = paybackData[key];
            if (initVal === void 0 && item.defaultValue !== void 0) {
              initVal = item.defaultValue;
              if (typeof initVal === "string" && item.defaultValueMode !== "literal") {
                try {
                  const useSafe = this._expressionOptions.dialect === "safe-v1" || this._expressionOptions.trust === "untrusted";
                  const expr = useSafe ? initVal : initVal.startsWith("return ") ? initVal : "return " + initVal;
                  const calcVal = this._evalLogic({ ...this._global || {} }, expr);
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
                    const idx = children.findIndex((c) => c.code === v.code && c.name === v.name);
                    if (idx === -1) {
                      isMatch = false;
                      break;
                    }
                    children = children[idx]?.child || [];
                  }
                  initVal = isMatch ? initVal : "";
                } else if (Array.isArray(initVal) && isSelectCode && !isSingle) {
                  const contains = initVal.every((v) => opts.some((o) => o.code === v.code && o.name === v.name));
                  initVal = contains ? initVal : "";
                } else {
                  initVal = opts.some((o) => o.code === initVal.code && o.name === initVal.name) ? initVal : "";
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
                    const computed = this._evalLogic({ ...this._buildFormValues(), global: this._global, value: initVal }, item.extra[ek]);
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
            if (!field)
              continue;
            const shouldFire = item.initRelationsAtStart && this._relationsMap[item.key] && (field.visible || item.relationsWhenHidden) && !field.errMsg;
            if (shouldFire) {
              const value = field.value;
              if ((0, utils_1.isValidValue)(value)) {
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
        await this._emit("afterInit", (0, utils_1.cloneObj)(this._fields));
      }
      /**
       * 设置控件数据 — 完整中间件管道
       * eventType 控制校验/存储时机（对标 parser IGNORE_FORMEVENTTYPES）
       */
      setControlData(key, value, opts) {
        if (!this._fields[key] && !this._itemMap[key])
          return;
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
                  if (this._dirtyTracking && this._fields[target].value !== "")
                    this._fields[target]._dirty = true;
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
              const result = (0, validate_1.validateControlValue)({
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
        if (!this._isProcessing)
          this._drainQueue();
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
          if (!item)
            continue;
          if (!field.visible)
            continue;
          if (item.type === "agreement")
            continue;
          if (!item.label)
            continue;
          if (field._pendingErrMsg) {
            field.errMsg = field._pendingErrMsg;
            delete field._pendingErrMsg;
          }
          const result = (0, validate_1.validateControlValue)({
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
            const hasCollectionError = this._validateListCollections(key, field.value, "submit", true);
            if (hasCollectionError)
              hasError = true;
          }
        }
        this._emit("afterChange", { validateAll: true, hasError });
        return !hasError;
      }
      getControlData(key) {
        return this._fields[key] ? (0, utils_1.cloneObj)(this._fields[key]) : void 0;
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
          if (!item)
            continue;
          if (!field.visible) {
            const value = item.collectWhenHidden ? field.value : item.defaultValue;
            if ((0, utils_1.isValidValue)(value)) {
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
            if (!item)
              return;
            if (!opts?.skipVerify && item.rules && item.rules.length > 0) {
              const result2 = (0, validate_1.validateControlValue)({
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
          if (!item)
            continue;
          if (item.submittable === false)
            continue;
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
              throw new Error(`\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${firstCollectionError[0]}, \u9519\u8BEF\u4FE1\u606F: ${firstCollectionError[1]}`);
            }
          }
          result[key] = item.emptyValuePolicy === "preserve" && (0, validate_1.isEmptyValue)(field.value) ? field.value : (0, utils_1.adjustValueType)(field.value, item.valueType);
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
          if (!item)
            continue;
          if (!field.visible && !item.collectWhenHidden)
            continue;
          if (item.submittable === false)
            continue;
          if (!opts?.skipVerify && field.visible) {
            if (field._pendingErrMsg) {
              field.errMsg = field._pendingErrMsg;
              delete field._pendingErrMsg;
              throw new Error(`\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${key}, ${field.errMsg}`);
            }
            const valResult = (0, validate_1.validateControlValue)({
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
              throw new Error(`\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25: ${firstCollectionError[0]}, ${firstCollectionError[1]}`);
            }
            if (item.serverValidate && (item.required !== false || !(0, validate_1.isEmptyValue)(field.value))) {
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
                if (e.message?.includes("\u5B57\u6BB5\u6821\u9A8C\u5931\u8D25"))
                  throw e;
              }
            }
          }
          result[key] = item.emptyValuePolicy === "preserve" && (0, validate_1.isEmptyValue)(field.value) ? field.value : (0, utils_1.adjustValueType)(field.value, item.valueType);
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
        if (beforeResult !== void 0)
          formData = beforeResult;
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
        if (opts?.isClearStore)
          this.clearStore();
        if (err)
          throw err;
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
          if (!field)
            continue;
          if (!field._dirty)
            continue;
          if (!field.visible)
            continue;
          const formatted = this._formatInterruptAnswer(key, field.value);
          if (formatted.answer === template.answer)
            continue;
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
          if (idx >= 0)
            this._pendingAsyncTasks.splice(idx, 1);
        });
      }
      // ─── 内部方法 ────────────────────────────────────────────────
      _drainQueue() {
        if (this._isProcessing)
          return;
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
            this._fields[key].showValue = String(this._evalLogic(injects, it.showValueTemplate) || "");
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
        if (!field)
          return;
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
        const relations = this._relationsMap[sourceKey]?.filter((relation) => !localStateOnly || relation.type === "local" && (relation.effect === "visible" || relation.effect === "disabled"));
        if (!relations || relations.length === 0)
          return;
        const whenActiveFlags = /* @__PURE__ */ new Map();
        const activeRels = relations.filter((r) => {
          let active = true;
          if (!r.when)
            active = true;
          else if (typeof r.when === "boolean")
            active = r.when;
          else if (typeof r.when === "object" && "logic" in r.when) {
            try {
              active = !!this._evalLogic({ ...this._buildFormValues(), value }, r.when.logic);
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
                if (result)
                  remoteData = { ...remoteData, ...result };
              }
            } catch {
            }
          }
        }
        const snapshot = this._buildSnapshot();
        for (const k of Object.keys(remoteData)) {
          if (snapshot[k])
            snapshot[k].value = remoteData[k];
        }
        const effects = (0, relations_1.resolveRelations)({
          sourceKey,
          value,
          formSnapshot: snapshot,
          relations: localRels,
          expressionOptions: this._expressionOptions
        });
        const applied = [];
        for (const rel of remoteRels) {
          const target = rel.target;
          if (!target || !this._fields[target])
            continue;
          const field = this._fields[target];
          switch (rel.effect) {
            case "value": {
              const oldValue = field.value;
              const newVal = snapshot[target]?.value;
              if (newVal !== void 0 && newVal !== oldValue) {
                if (this._dirtyTracking)
                  field._dirty = true;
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
          if (!field)
            continue;
          const oldValue = effect.effect === "value" ? field.value : effect.effect === "visible" ? field.visible : field.disabled;
          switch (effect.effect) {
            case "value":
              if (this._dirtyTracking)
                field._dirty = true;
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
            const matched = localRels.find((r) => r.target === effect.target && r.effect === effect.effect);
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
        this._emit("relationTrace", (0, utils_1.cloneObj)(trace));
      }
      _persistField(key) {
        const item = this._itemMap[key];
        if (!item || item.persistable === false)
          return;
        if (!this.schema.storageKey)
          return;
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
        for (const k of Object.keys(this._fields))
          v[k] = this._fields[k].value;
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
        if (!item || !field || item.type !== "list")
          return false;
        const issues = (0, validate_1.validateCollectionRules)(item, key, value, trigger, this._buildFormValuesWithBusinessFields());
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
        if (item.initOptions && item.initOptions.length > 0)
          return [];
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
        if (codes.length < 2)
          return [];
        const opts = item.initOptions || [];
        const l1 = opts.find((o) => o.code === codes[0]);
        if (!l1 || !Array.isArray(l1.child))
          return [];
        const l2 = l1.child.find((c) => c.code === codes[1]);
        if (!l2)
          return [];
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
            if (extraParams[param.name] !== void 0)
              continue;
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
          if (fetchErr)
            throw fetchErr;
          return void 0;
        }
        let response = res;
        if (api.interptor) {
          try {
            const transformed = this._evalLogic({ ...injects, res }, api.interptor);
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
            if (r !== void 0)
              result = r;
          } catch {
          }
        }
        return result;
      }
    };
    exports2.FormCore = FormCore;
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/questionnaire.js
var require_questionnaire = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/questionnaire.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.schemaToQuestionnaire = schemaToQuestionnaire;
    function buildValidation(rules) {
      const isSensitiveWordRule = (r) => {
        if (r.type !== "regex" || !r.regex)
          return false;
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
          if (item.type === "agreement")
            continue;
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
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/jsonSchemaAdapter.js
var require_jsonSchemaAdapter = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/jsonSchemaAdapter.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isJsonSchema = isJsonSchema;
    exports2.fromJsonSchema = fromJsonSchema;
    exports2.ensureFormSchema = ensureFormSchema;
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
      if (!input || typeof input !== "object")
        return false;
      const obj = input;
      if (Array.isArray(obj.groups))
        return false;
      if (typeof obj.$schema === "string")
        return true;
      if (obj.properties && typeof obj.properties === "object" && !Array.isArray(obj.properties)) {
        return true;
      }
      return obj.type === "object" && Boolean(obj.properties);
    }
    function detectLocale(schema, explicit) {
      if (explicit)
        return explicit;
      const sampleParts = [];
      if (schema.title)
        sampleParts.push(schema.title);
      if (schema.description)
        sampleParts.push(schema.description);
      if (schema.properties) {
        for (const [k, prop] of Object.entries(schema.properties)) {
          sampleParts.push(k);
          if (prop?.title)
            sampleParts.push(prop.title);
          if (prop?.description)
            sampleParts.push(prop.description);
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
      if (!node || typeof node !== "object")
        return node;
      if (!node.$ref || typeof node.$ref !== "string" || !node.$ref.startsWith("#/")) {
        return unwrapNullable(node, root, visited);
      }
      const ref = node.$ref;
      if (visited.has(ref))
        return node;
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
      if (!cur || typeof cur !== "object")
        return node;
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
        if (opts.length > 0)
          return opts;
      }
      return null;
    }
    function normalizePrimaryType(type) {
      if (typeof type === "string")
        return type;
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
        if (directOptions)
          initOptions = directOptions;
        if (controlType === "switch" || controlType === "agreement")
          valueType = "boolean";
        else if (controlType === "number" || controlType === "stepper" || controlType === "slider" || controlType === "rate") {
          valueType = "number";
        } else if (controlType === "checkboxGroup" || controlType === "list") {
          valueType = "array";
        }
      } else if (directOptions) {
        initOptions = directOptions;
        controlType = directOptions.length <= radioMaxOptions ? "radioGroup" : "select";
        if (controlType === "select")
          props.isSingle = true;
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
          if (typeof prop.maxItems === "number")
            props.maxSelect = prop.maxItems;
        } else if (itemSchema && itemSchema.properties) {
          controlType = "list";
          const itemRequired = new Set(itemSchema.required || []);
          subItems = Object.entries(itemSchema.properties).map(([subKey, subProp]) => convertPropertyToItem(subKey, subProp, itemRequired.has(subKey), root, locale, radioMaxOptions));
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
        if (!condProps)
          continue;
        const condEntries = Object.entries(condProps);
        if (condEntries.length !== 1)
          continue;
        const [triggerKey, condRule] = condEntries[0];
        const triggerItem = itemIndex.get(triggerKey);
        if (!triggerItem)
          continue;
        const targetKeys = /* @__PURE__ */ new Set([
          ...Array.isArray(thenSchema.required) ? thenSchema.required : [],
          ...Object.keys(thenSchema.properties || {})
        ]);
        targetKeys.delete(triggerKey);
        if (targetKeys.size === 0)
          continue;
        let logicExpr = "";
        if (condRule.const !== void 0) {
          if (condRule.const === true)
            logicExpr = "bool(value)";
          else if (condRule.const === false)
            logicExpr = "!bool(value)";
          else
            logicExpr = `value === ${JSON.stringify(condRule.const)}`;
        } else if (Array.isArray(condRule.enum) && condRule.enum.length > 0) {
          logicExpr = condRule.enum.map((v) => `value === ${JSON.stringify(v)}`).join(" || ");
        }
        if (!logicExpr)
          continue;
        triggerItem.relations = triggerItem.relations || [];
        triggerItem.initRelationsAtStart = true;
        for (const targetKey of targetKeys) {
          const targetItem = itemIndex.get(targetKey);
          if (!targetItem)
            continue;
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
            const item2 = convertPropertyToItem(finalKey2, childProp, nestedRequired.has(childKey), root, locale, radioMaxOptions);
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
        const item = convertPropertyToItem(finalKey, resolved, rootRequired.has(propKey), root, locale, radioMaxOptions);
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
  }
});

// output/oss-release/agentprismform-2.10.0/packages/core/dist/index.js
var require_dist = __commonJS({
  "output/oss-release/agentprismform-2.10.0/packages/core/dist/index.js"(exports2) {
    "use strict";
    var __createBinding = exports2 && exports2.__createBinding || (Object.create ? function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    } : function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    });
    var __exportStar = exports2 && exports2.__exportStar || function(m, exports3) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports3, p)) __createBinding(exports3, m, p);
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.ensureFormSchema = exports2.isJsonSchema = exports2.fromJsonSchema = exports2.schemaToQuestionnaire = exports2.FormCore = exports2.resolveRelationChain = exports2.resolveRelations = exports2.validateControlValue = void 0;
    __exportStar(require_types(), exports2);
    __exportStar(require_utils(), exports2);
    var validate_1 = require_validate();
    Object.defineProperty(exports2, "validateControlValue", { enumerable: true, get: function() {
      return validate_1.validateControlValue;
    } });
    var relations_1 = require_relations();
    Object.defineProperty(exports2, "resolveRelations", { enumerable: true, get: function() {
      return relations_1.resolveRelations;
    } });
    Object.defineProperty(exports2, "resolveRelationChain", { enumerable: true, get: function() {
      return relations_1.resolveRelationChain;
    } });
    var FormCore_1 = require_FormCore();
    Object.defineProperty(exports2, "FormCore", { enumerable: true, get: function() {
      return FormCore_1.FormCore;
    } });
    var questionnaire_1 = require_questionnaire();
    Object.defineProperty(exports2, "schemaToQuestionnaire", { enumerable: true, get: function() {
      return questionnaire_1.schemaToQuestionnaire;
    } });
    var jsonSchemaAdapter_1 = require_jsonSchemaAdapter();
    Object.defineProperty(exports2, "fromJsonSchema", { enumerable: true, get: function() {
      return jsonSchemaAdapter_1.fromJsonSchema;
    } });
    Object.defineProperty(exports2, "isJsonSchema", { enumerable: true, get: function() {
      return jsonSchemaAdapter_1.isJsonSchema;
    } });
    Object.defineProperty(exports2, "ensureFormSchema", { enumerable: true, get: function() {
      return jsonSchemaAdapter_1.ensureFormSchema;
    } });
    __exportStar(require_expression(), exports2);
  }
});

// packages/form-authoring/dist/schema-governance/snippets.js
var require_snippets = __commonJS({
  "packages/form-authoring/dist/schema-governance/snippets.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.FORM_SCHEMA_SNIPPETS = void 0;
    exports2.instantiateSnippet = instantiateSnippet;
    exports2.FORM_SCHEMA_SNIPPETS = {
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
        if (prefix)
          item.key = `${prefix}${item.key}`;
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
          item.subItems = prefixItemKeys(item.subItems, "", snippetId, snippetVersion, topLevelOldKeys);
        }
        return item;
      });
    }
    function instantiateSnippet(snippetId, opts) {
      const tpl = exports2.FORM_SCHEMA_SNIPPETS[snippetId];
      if (!tpl)
        return null;
      const prefix = opts?.keyPrefix ? String(opts.keyPrefix) : "";
      const topKeys = new Set(tpl.items.map((it) => it.key));
      return {
        key: opts?.groupKey || `${snippetId.replace(/[^a-zA-Z0-9_]/g, "_")}`,
        title: tpl.groupTitle,
        items: prefixItemKeys(tpl.items, prefix, tpl.id, tpl.version, topKeys)
      };
    }
  }
});

// packages/form-authoring/dist/schema-governance/fieldPresets.js
var require_fieldPresets = __commonJS({
  "packages/form-authoring/dist/schema-governance/fieldPresets.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.BUILTIN_FIELD_SEMANTIC_PRESETS = void 0;
    exports2.enrichFormSchemaFieldPresets = enrichFormSchemaFieldPresets;
    exports2.auditFieldPresetCoverage = auditFieldPresetCoverage;
    exports2.BUILTIN_FIELD_SEMANTIC_PRESETS = [
      {
        id: "cn-mobile",
        title: "\u4E2D\u56FD\u5927\u9646\u624B\u673A\u53F7\uFF0811\u4F4D\uFF09",
        matchTypes: ["phone"],
        matchKeyRegex: /(^|_)(phone|mobile|tel)(_|$)/i,
        defaultProps: { keyboardType: "number", maxlength: 11, clearable: true },
        defaultPlaceholder: "\u8BF7\u8F93\u516511\u4F4D\u624B\u673A\u53F7",
        formatRule: {
          type: "regex",
          regex: "^1[3-9]\\d{9}$",
          message: "\u8BF7\u8F93\u516511\u4F4D\u6709\u6548\u624B\u673A\u53F7",
          trigger: "blur"
        }
      },
      {
        id: "cn-idcard",
        title: "\u4E2D\u56FD\u5927\u964618\u4F4D\u8EAB\u4EFD\u8BC1\u53F7",
        matchTypes: ["idcard"],
        matchKeyRegex: /(^|_)(id_?card|cert_?no)(_|$)/i,
        defaultProps: { keyboardType: "idcard", maxlength: 18, clearable: true },
        defaultPlaceholder: "\u8BF7\u8F93\u516518\u4F4D\u8EAB\u4EFD\u8BC1\u53F7",
        formatRule: {
          type: "regex",
          regex: "^[1-9]\\d{5}(18|19|20)\\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\\d|3[01])\\d{3}[\\dXx]$",
          message: "\u8BF7\u8F93\u516518\u4F4D\u6709\u6548\u8EAB\u4EFD\u8BC1\u53F7",
          trigger: "blur"
        }
      },
      {
        id: "bank-card",
        title: "\u94F6\u884C\u5361\u53F7\uFF0815-19\u4F4D\u6570\u5B57\uFF09",
        matchTypes: ["bankCard"],
        matchKeyRegex: /(^|_)bank_?card(_|$)/i,
        defaultProps: { keyboardType: "number", maxlength: 19, clearable: true },
        defaultPlaceholder: "\u8BF7\u8F93\u5165\u94F6\u884C\u5361\u53F7",
        formatRule: {
          type: "regex",
          regex: "^\\d{15,19}$",
          message: "\u8BF7\u8F93\u516515\u81F319\u4F4D\u6709\u6548\u94F6\u884C\u5361\u53F7",
          trigger: "blur"
        }
      },
      {
        id: "email",
        title: "\u7535\u5B50\u90AE\u7BB1",
        matchTypes: [],
        matchKeyRegex: /(^|_)email(_|$)/i,
        defaultProps: { keyboardType: "text", maxlength: 100, clearable: true },
        defaultPlaceholder: "\u8BF7\u8F93\u5165\u5E38\u7528\u7535\u5B50\u90AE\u7BB1",
        formatRule: {
          type: "regex",
          regex: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
          message: "\u8BF7\u8F93\u5165\u6709\u6548\u7535\u5B50\u90AE\u7BB1",
          trigger: "blur"
        }
      },
      {
        id: "cn-credit-code",
        title: "\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801\uFF0818\u4F4D\uFF09",
        matchTypes: [],
        matchKeyRegex: /(^|_)credit_?code(_|$)/i,
        defaultProps: { keyboardType: "text", maxlength: 18, clearable: true },
        defaultPlaceholder: "\u8BF7\u8F93\u516518\u4F4D\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801",
        formatRule: {
          type: "regex",
          regex: "^[0-9A-HJ-NPQRTUWXY]{2}\\d{6}[0-9A-HJ-NPQRTUWXY]{10}$",
          message: "\u8BF7\u8F93\u516518\u4F4D\u6709\u6548\u7EDF\u4E00\u793E\u4F1A\u4FE1\u7528\u4EE3\u7801",
          trigger: "blur"
        }
      },
      {
        id: "decimal-number",
        title: "\u91D1\u989D / \u6570\u503C\u8F93\u5165\uFF08\u5C0F\u6570\u952E\u76D8\uFF09",
        matchTypes: ["number"],
        defaultProps: { keyboardType: "digit", clearable: true },
        defaultPlaceholder: "\u8BF7\u8F93\u5165\u6570\u503C"
      }
    ];
    var CJK_RE = /[\u4e00-\u9fff]/;
    var LATIN_RE = /[A-Za-z]/;
    function detectSchemaLocale(schema, explicitLocale) {
      if (explicitLocale) {
        return explicitLocale.toLowerCase().startsWith("en") ? "en-US" : "zh-CN";
      }
      const samples = [];
      if (typeof schema?.title === "string")
        samples.push(schema.title);
      if (typeof schema?.description === "string")
        samples.push(schema.description);
      for (const g of schema?.groups || []) {
        if (typeof g?.title === "string")
          samples.push(g.title);
        for (const it of g?.items || []) {
          if (typeof it?.label === "string")
            samples.push(it.label);
          if (typeof it?.placeholder === "string")
            samples.push(it.placeholder);
        }
      }
      const joined = samples.join(" ");
      if (CJK_RE.test(joined))
        return "zh-CN";
      if (LATIN_RE.test(joined))
        return "en-US";
      return "zh-CN";
    }
    var INTL_PHONE_PRESET = {
      id: "intl-phone",
      title: "International Phone Number",
      matchTypes: ["phone"],
      matchKeyRegex: /(^|_)(phone|mobile|tel)(_|$)/i,
      defaultProps: { keyboardType: "tel", maxlength: 20, clearable: true, allowInternational: true },
      defaultPlaceholder: "Enter phone number (e.g. +1 415 555 0199)",
      formatRule: {
        type: "regex",
        regex: "^\\+?[\\d\\s\\-()]{7,20}$",
        message: "Please enter a valid phone number",
        trigger: "blur"
      }
    };
    var EN_PRESET_OVERRIDES = {
      "bank-card": {
        defaultPlaceholder: "Enter bank card number",
        formatRule: {
          type: "regex",
          regex: "^\\d{15,19}$",
          message: "Please enter a valid 15-19 digit card number",
          trigger: "blur"
        }
      },
      email: {
        defaultPlaceholder: "Enter email address",
        formatRule: {
          type: "regex",
          regex: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
          message: "Please enter a valid email address",
          trigger: "blur"
        }
      },
      "decimal-number": {
        defaultPlaceholder: "Enter a number"
      }
    };
    function matchPreset(item, locale = "zh-CN") {
      const resolveForLocale = (preset) => {
        if (locale === "en-US") {
          if (preset.id === "cn-mobile")
            return INTL_PHONE_PRESET;
          if (preset.id === "cn-idcard" && item.type !== "idcard" || preset.id === "cn-credit-code") {
            return null;
          }
          const ov = EN_PRESET_OVERRIDES[preset.id];
          if (ov)
            return { ...preset, ...ov };
        }
        return preset;
      };
      for (const preset of exports2.BUILTIN_FIELD_SEMANTIC_PRESETS) {
        if (preset.matchTypes.includes(item.type))
          return resolveForLocale(preset);
      }
      if (item.type === "input" && item.key) {
        for (const preset of exports2.BUILTIN_FIELD_SEMANTIC_PRESETS) {
          if (preset.matchKeyRegex && preset.matchKeyRegex.test(item.key))
            return resolveForLocale(preset);
        }
      }
      return null;
    }
    function enrichFormSchemaFieldPresets(schema, options = {}) {
      const cloned = JSON.parse(JSON.stringify(schema));
      const locale = detectSchemaLocale(cloned, options.locale);
      const appliedPresets = [];
      const processItem = (item) => {
        const preset = matchPreset(item, locale);
        if (preset) {
          const added = [];
          const nextProps = { ...item.props || {} };
          for (const [k, v] of Object.entries(preset.defaultProps)) {
            if (nextProps[k] === void 0) {
              nextProps[k] = v;
              added.push(`props.${k}`);
            }
          }
          item.props = nextProps;
          if (!item.placeholder) {
            item.placeholder = preset.defaultPlaceholder;
            added.push("placeholder");
          }
          if (preset.formatRule) {
            const rules = Array.isArray(item.rules) ? [...item.rules] : [];
            const hasRegex = rules.some((r) => r && r.type === "regex" && r.regex);
            if (!hasRegex) {
              rules.push({ ...preset.formatRule });
              item.rules = rules;
              added.push(`rules.regex(${preset.id})`);
            }
          }
          if (added.length > 0) {
            appliedPresets.push({ fieldKey: item.key, presetId: preset.id, added });
          }
        }
        if (Array.isArray(item.subItems)) {
          for (const sub of item.subItems)
            processItem(sub);
        }
      };
      for (const g of cloned.groups || []) {
        for (const it of g.items || [])
          processItem(it);
      }
      return { schema: cloned, appliedPresets };
    }
    function auditFieldPresetCoverage(schema, options = {}) {
      const issues = [];
      const locale = detectSchemaLocale(schema, options.locale);
      const inspect = (item) => {
        const preset = matchPreset(item, locale);
        if (preset) {
          const missing = [];
          const props = item.props || {};
          if (preset.defaultProps.keyboardType && !props.keyboardType)
            missing.push("props.keyboardType");
          if (preset.defaultProps.maxlength && !props.maxlength)
            missing.push("props.maxlength");
          if (preset.formatRule) {
            const hasRegex = Array.isArray(item.rules) && item.rules.some((r) => r?.type === "regex" && r.regex);
            if (!hasRegex)
              missing.push("rules.regex");
          }
          if (missing.length > 0) {
            issues.push({
              fieldKey: item.key,
              presetId: preset.id,
              missing,
              suggestion: `\u5B57\u6BB5 "${item.key}" \u5339\u914D ${preset.title}\uFF0C\u5EFA\u8BAE\u8865\u9F50 ${missing.join(" / ")}`
            });
          }
        }
        if (Array.isArray(item.subItems)) {
          for (const sub of item.subItems)
            inspect(sub);
        }
      };
      for (const g of schema.groups || []) {
        for (const it of g.items || [])
          inspect(it);
      }
      return issues;
    }
  }
});

// packages/form-authoring/dist/schema-governance/validate.js
var require_validate2 = __commonJS({
  "packages/form-authoring/dist/schema-governance/validate.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.KNOWN_RENDERER_CONTROL_TYPES = void 0;
    exports2.validateFormSchemaGovernance = validateFormSchemaGovernance;
    exports2.KNOWN_RENDERER_CONTROL_TYPES = /* @__PURE__ */ new Set([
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
        if (!exports2.KNOWN_RENDERER_CONTROL_TYPES.has(ctrlType)) {
          diagnostics.push({
            code: "UNSUPPORTED_CONTROL_TYPE",
            severity: "error",
            message: `\u5B57\u6BB5\u300C${key || "(\u672A\u547D\u540D)"}\u300D\u7684\u63A7\u4EF6\u7C7B\u578B\u300C${ctrlType || "(\u7A7A)"}\u300D\u4E0D\u5728\u6E32\u67D3\u5668\u652F\u6301\u5217\u8868\u4E2D`,
            groupKey,
            fieldKey: key || void 0
          });
        }
        if (ctrlType === "list" && Array.isArray(item.subItems)) {
          checkItemControlAndKeys(item.subItems, groupKey, seenKeys, allKeys, diagnostics, true);
        }
      }
    }
    function collectTopLevelKeys(schema) {
      const keys = /* @__PURE__ */ new Set();
      for (const group of schema?.groups || []) {
        for (const item of group?.items || []) {
          const k = typeof item?.key === "string" ? item.key.trim() : "";
          if (k)
            keys.add(k);
        }
      }
      return keys;
    }
    function checkRelationsAndApis(items, groupKey, allKeys, declaredApiIds, apiSeverity, diagnostics) {
      for (const item of items) {
        const key = typeof item?.key === "string" ? item.key.trim() : "";
        for (const rel of item?.relations || []) {
          const target = typeof rel?.target === "string" ? rel.target.trim() : "";
          if (!target)
            continue;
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
          checkRelationsAndApis(item.subItems, groupKey, allKeys, declaredApiIds, apiSeverity, diagnostics);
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
          if (!item)
            continue;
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
        if (!key || !label)
          continue;
        if (item.extractable === false)
          continue;
        if (visibleRelationTargets.has(key))
          continue;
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
        checkItemControlAndKeys(group?.items || [], group?.key || "", topLevelSeen, allKeys, diagnostics, false);
      }
      const protectedKeys = /* @__PURE__ */ new Set();
      if (options.publishedBaseline) {
        for (const k of collectTopLevelKeys(options.publishedBaseline))
          protectedKeys.add(k);
      }
      if (Array.isArray(options.publishedKeys)) {
        for (const rawKey of options.publishedKeys) {
          const k = typeof rawKey === "string" ? rawKey.trim() : "";
          if (k)
            protectedKeys.add(k);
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
        checkRelationsAndApis(group?.items || [], group?.key || "", allKeys, declaredApiIds, apiSeverity, diagnostics);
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
  }
});

// packages/form-authoring/dist/schema-governance/patch.js
var require_patch = __commonJS({
  "packages/form-authoring/dist/schema-governance/patch.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.applyFormSchemaPatch = applyFormSchemaPatch;
    var snippets_1 = require_snippets();
    var validate_1 = require_validate2();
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
      if (typeof index !== "number" || !Number.isFinite(index))
        return length;
      return Math.max(0, Math.min(length, Math.trunc(index)));
    }
    function applyFormSchemaPatch(schema, operations, options = {}) {
      const next = JSON.parse(JSON.stringify(schema));
      if (!Array.isArray(next.groups))
        next.groups = [];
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
            if (meta.title !== void 0)
              next.title = meta.title;
            if (meta.description !== void 0)
              next.description = meta.description;
            if (meta.submitApi !== void 0)
              next.submitApi = meta.submitApi;
            if (meta.storageKey !== void 0)
              next.storageKey = meta.storageKey;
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
            if (gPatch.title !== void 0)
              g.title = gPatch.title;
            if (gPatch.description !== void 0)
              g.description = gPatch.description;
            if (gPatch.visible !== void 0)
              g.visible = gPatch.visible;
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
            if (!Array.isArray(g.items))
              g.items = [];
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
            if (!Array.isArray(targetGroup.items))
              targetGroup.items = [];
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
            const matchIdx = existing.findIndex((r) => r.target === op.relation.target && r.effect === op.relation.effect);
            const clonedRel = JSON.parse(JSON.stringify(op.relation));
            if (matchIdx >= 0)
              existing[matchIdx] = clonedRel;
            else
              existing.push(clonedRel);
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
            loc.item.relations = (loc.item.relations || []).filter((r) => !(r.target === op.targetKey && (op.effect === void 0 || r.effect === op.effect)));
            break;
          }
          case "INSERT_SNIPPET": {
            const group = (0, snippets_1.instantiateSnippet)(op.snippetId, {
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
      const validation = (0, validate_1.validateFormSchemaGovernance)(next, options);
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
  }
});

// packages/form-authoring/dist/schema-governance/controlRecommender.js
var require_controlRecommender = __commonJS({
  "packages/form-authoring/dist/schema-governance/controlRecommender.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.recommendControlMorphology = recommendControlMorphology;
    var CORE_DECISION_RE = /(期数|term|还款方式|repay|资金用途|贷款用途|purpose|婚姻|marriage)/i;
    var TERM_FIELD_RE = /(期数|term)/i;
    var COUNT_SEMANTIC_RE = /(数量|套数|人数|门店|成员|份数|年限|次数|count|qty|num)/i;
    var AMOUNT_SEMANTIC_RE = /(金额|额度|年收入|月收入|借款额|贷款额|amount|limit|income)/i;
    function getStaticOptions(item) {
      if (Array.isArray(item.initOptions))
        return item.initOptions;
      if (Array.isArray(item.props?.options))
        return item.props.options;
      return [];
    }
    function buildTermOptions(item) {
      const existing = getStaticOptions(item);
      if (existing.length >= 2 && existing.length <= 5)
        return existing;
      const unit = String(item.props?.unit || "\u671F");
      const standards = [3, 6, 12, 24, 36];
      return standards.map((m) => ({ code: String(m), name: `${m}${unit}` }));
    }
    function recommendControlMorphology(schema) {
      const out = [];
      for (const group of schema?.groups || []) {
        const gKey = group?.key;
        for (const item of group?.items || []) {
          if (!item || !item.key)
            continue;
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
  }
});

// packages/form-authoring/dist/schema-governance/autofix.js
var require_autofix = __commonJS({
  "packages/form-authoring/dist/schema-governance/autofix.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.inferRecommendedDictionarySlot = inferRecommendedDictionarySlot;
    exports2.suggestAiIntakeGovernancePatches = suggestAiIntakeGovernancePatches;
    exports2.applyAiIntakeGovernanceAutofix = applyAiIntakeGovernanceAutofix;
    exports2.auditAiIntakeReadiness = auditAiIntakeReadiness;
    var patch_1 = require_patch();
    var controlRecommender_1 = require_controlRecommender();
    var validate_1 = require_validate2();
    function inferRecommendedDictionarySlot(item) {
      const meta = `${String(item?.key || "")} ${String(item?.label || "")}`;
      if (/(?:contact_?type|relation|关系|亲属)/i.test(meta))
        return "contact_relation";
      if (/(?:^|\b)(?:edu|education|学历)(?:\b|$)|学历/i.test(meta))
        return "education_level";
      if (/(?:marriage|marital|婚姻)/i.test(meta))
        return "marital_status";
      if (/(?:house|housing|living|居住状况|居住情况|住房)/i.test(meta))
        return "housing_status";
      if (/(?:job|occupation|industry|duty|职业|行业|职务)/i.test(meta))
        return "occupation_category";
      if (/(?:country|nationality|国籍|居住国|国家)/i.test(meta))
        return "country_region";
      if (/(?:branch|outlet|agency|网点|支行|机构)/i.test(meta))
        return "branch_catalog";
      return "custom_remote_dict";
    }
    var KNOWN_EMPTY_LABEL_FALLBACKS = {
      home_detail_address: "\u623F\u4EA7\u8BE6\u7EC6\u5730\u5740",
      business_agency: "\u5408\u4F5C\u673A\u6784",
      tax_record_query: "\u7A0E\u52A1\u67E5\u8BE2\u6388\u6743"
    };
    function cleanPlaceholderToLabel(raw) {
      if (typeof raw !== "string")
        return "";
      const trimmed = raw.trim().replace(/^(?:请(?:输入|填写|选择|上传|勾选)?|enter\s+|select\s+)/i, "").trim();
      if (!trimmed || /^(?:输入框标题|字段标题|未命名字段|Untitled)$/i.test(trimmed))
        return "";
      return trimmed;
    }
    function humanizeFieldKey(key) {
      return KNOWN_EMPTY_LABEL_FALLBACKS[key] || key.replace(/[_-]+/g, " ").trim();
    }
    function collectAllFieldRecords(schema) {
      const out = [];
      for (const group of schema?.groups || []) {
        for (const item of group?.items || []) {
          if (!item)
            continue;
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
      const validation = (0, validate_1.validateFormSchemaGovernance)(schema);
      const records = collectAllFieldRecords(schema);
      const byKey = /* @__PURE__ */ new Map();
      const sameGroupLabelCount = /* @__PURE__ */ new Map();
      for (const rec of records) {
        const key = typeof rec.item.key === "string" ? rec.item.key.trim() : "";
        if (key)
          byKey.set(key, rec);
        if (rec.item.visible === false)
          continue;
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
        if (!rec || !w.fieldKey)
          continue;
        const { group, item } = rec;
        const key = w.fieldKey;
        const oldLabel = typeof item.label === "string" ? item.label.trim() : "";
        const grpTitle = String(group?.title || group?.key || "").trim();
        if (w.code === "DUPLICATE_FIELD_LABEL" && oldLabel) {
          const dedupId = `${w.code}:${key}`;
          if (seenOp.has(dedupId))
            continue;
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
          if (seenOp.has(dedupId))
            continue;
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
          if (seenOp.has(dedupId))
            continue;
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
          if (seenOp.has(dedupId))
            continue;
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
          if (seenOp.has(dedupId))
            continue;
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
          if (seenOp.has(dedupId))
            continue;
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
      for (const hint of (0, controlRecommender_1.recommendControlMorphology)(schema)) {
        const dedupId = `MORPHOLOGY:${hint.fieldKey}:${hint.code}`;
        if (seenOp.has(dedupId))
          continue;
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
      const before = (0, validate_1.validateFormSchemaGovernance)(schema, options);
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
      const patched = (0, patch_1.applyFormSchemaPatch)(schema, ops, options);
      if (!patched.ok) {
        return {
          schema: JSON.parse(JSON.stringify(schema)),
          appliedSuggestions: [],
          manualSuggestions: allSuggestions,
          beforeWarnings: before.warnings,
          afterWarnings: before.warnings
        };
      }
      const after = (0, validate_1.validateFormSchemaGovernance)(patched.schema, options);
      return {
        schema: patched.schema,
        appliedSuggestions,
        manualSuggestions,
        beforeWarnings: before.warnings,
        afterWarnings: after.warnings
      };
    }
    function auditAiIntakeReadiness(schema, options = {}) {
      const validation = (0, validate_1.validateFormSchemaGovernance)(schema, options);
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
  }
});

// packages/form-authoring/dist/schema-governance/schemaDiff.js
var require_schemaDiff = __commonJS({
  "packages/form-authoring/dist/schema-governance/schemaDiff.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.diffFormSchemas = diffFormSchemas;
    function collectFieldMap(schema) {
      const map = /* @__PURE__ */ new Map();
      for (const g of schema?.groups || []) {
        for (const it of g.items || []) {
          if (it?.key)
            map.set(it.key, it);
        }
      }
      return map;
    }
    function isItemRequired(it) {
      return it.required === true || Array.isArray(it.rules) && it.rules.some((r) => r?.type === "required");
    }
    function diffFormSchemas(beforeSchema, afterSchema) {
      const beforeMap = collectFieldMap(beforeSchema);
      const afterMap = collectFieldMap(afterSchema);
      const changes = [];
      for (const [key, prev] of beforeMap.entries()) {
        const next = afterMap.get(key);
        if (!next) {
          changes.push({
            code: "REMOVED_FIELD_KEY",
            severity: "breaking",
            fieldKey: key,
            message: `\u5220\u9664\u4E86\u65E2\u6709\u63D0\u4EA4\u952E "${key}"\uFF08${prev.label || prev.type}\uFF09\uFF0C\u53EF\u80FD\u5BFC\u81F4\u7EBF\u4E0A\u5B58\u91CF\u8349\u7A3F\u6216\u4E0B\u6E38\u63A5\u53E3\u7F3A\u5B57\u6BB5`
          });
          continue;
        }
        if (prev.type !== next.type) {
          changes.push({
            code: "CONTROL_TYPE_CHANGED",
            severity: "breaking",
            fieldKey: key,
            message: `\u5B57\u6BB5 "${key}" \u63A7\u4EF6\u7C7B\u578B\u7531 ${prev.type} \u6539\u4E3A ${next.type}\uFF0C\u53EF\u80FD\u5F15\u53D1\u503C\u7ED3\u6784\u4E0D\u517C\u5BB9`
          });
        }
        if (!isItemRequired(prev) && isItemRequired(next)) {
          changes.push({
            code: "TIGHTENED_REQUIRED",
            severity: "warning",
            fieldKey: key,
            message: `\u5B57\u6BB5 "${key}" \u7531\u975E\u5FC5\u586B\u6536\u7D27\u4E3A\u5FC5\u586B\uFF0C\u5B58\u91CF\u672A\u586B\u8349\u7A3F\u63D0\u4EA4\u65F6\u5C06\u88AB\u62E6\u622A`
          });
        }
      }
      for (const [key, next] of afterMap.entries()) {
        if (!beforeMap.has(key)) {
          changes.push({
            code: "ADDED_FIELD_KEY",
            severity: "info",
            fieldKey: key,
            message: `\u65B0\u589E\u5B57\u6BB5 "${key}"\uFF08${next.label || next.type}\uFF09`
          });
        }
        for (const rel of next.relations || []) {
          if (rel?.target && !afterMap.has(rel.target)) {
            changes.push({
              code: "BROKEN_RELATION_TARGET",
              severity: "breaking",
              fieldKey: key,
              message: `\u5B57\u6BB5 "${key}" \u7684\u8054\u52A8\u76EE\u6807 "${rel.target}" \u5728\u65B0\u7248\u672C\u4E2D\u4E0D\u5B58\u5728`
            });
          }
        }
      }
      const breakingCount = changes.filter((c) => c.severity === "breaking").length;
      const warningCount = changes.filter((c) => c.severity === "warning").length;
      const infoCount = changes.filter((c) => c.severity === "info").length;
      return {
        breakingCount,
        warningCount,
        infoCount,
        compatible: breakingCount === 0,
        changes
      };
    }
  }
});

// packages/form-authoring/dist/schema-governance/dataContract.js
var require_dataContract = __commonJS({
  "packages/form-authoring/dist/schema-governance/dataContract.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.formatContractKey = formatContractKey;
    exports2.detectFieldPiiLevel = detectFieldPiiLevel;
    exports2.deriveDataContract = deriveDataContract;
    exports2.verifyContractAlignment = verifyContractAlignment;
    exports2.applyOutputMapping = applyOutputMapping;
    exports2.buildSubmissionEnvelope = buildSubmissionEnvelope;
    function toSnakeCase(input) {
      return String(input || "").replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").toLowerCase();
    }
    function toCamelCase(input) {
      const snake = toSnakeCase(input);
      return snake.replace(/_([a-z0-9])/g, (_, ch) => ch.toUpperCase());
    }
    function formatContractKey(key, style = "snake_case") {
      return style === "camelCase" ? toCamelCase(key) : toSnakeCase(key);
    }
    function detectFieldPiiLevel(item) {
      const t = String(item.type || "").toLowerCase();
      const k = String(item.key || "").toLowerCase();
      const lbl = String(item.label || "");
      if (t === "idcard" || /id_?card|cert_?no/.test(k) || /身份证|证件号/.test(lbl))
        return "idcard";
      if (t === "bankcard" || /bank_?card|bank_?acct|settlement_?card/.test(k) || /银行卡|结算卡/.test(lbl)) {
        return "bankCard";
      }
      if (t === "phone" || /phone|mobile/.test(k) || /手机|联系电话/.test(lbl))
        return "phone";
      if (/email|mail/.test(k) || /邮箱/.test(lbl))
        return "email";
      return "none";
    }
    function extractOptions(item) {
      const raw = Array.isArray(item.initOptions) ? item.initOptions : Array.isArray(item.props?.options) ? item.props.options : null;
      if (!raw || raw.length === 0)
        return void 0;
      return raw.map((o) => ({
        code: String(o?.code ?? o?.value ?? ""),
        name: String(o?.name ?? o?.label ?? o?.code ?? "")
      }));
    }
    function getRegexPattern(item) {
      const rules = Array.isArray(item.rules) ? item.rules : [];
      const hit = rules.find((r) => r.type === "regex" && typeof r.regex === "string" && r.regex);
      return hit?.regex;
    }
    function describeFieldType(item) {
      const t = String(item.type || "input");
      const opts = extractOptions(item);
      const pattern = getRegexPattern(item);
      const p = item.props || {};
      if (t === "number" || t === "stepper" || t === "slider" || t === "rate") {
        const js2 = { type: "number", title: item.label || item.key };
        if (typeof p.min === "number")
          js2.minimum = p.min;
        if (typeof p.max === "number")
          js2.maximum = p.max;
        const sample2 = t === "rate" ? Math.min(4, typeof p.max === "number" ? p.max : 5) : typeof p.min === "number" ? p.min : 10;
        return { jsonSchema: js2, tsType: "number", valueShape: "number", sample: sample2 };
      }
      if (t === "switch" || t === "agreement") {
        const hasCustomStr = p.trueValue !== void 0 || p.true_value !== void 0;
        if (hasCustomStr) {
          const tv = p.trueValue ?? p.true_value;
          const fv = p.falseValue ?? p.false_value ?? "";
          return {
            jsonSchema: { type: "string", enum: [String(tv), String(fv)], title: item.label || item.key },
            tsType: `'${String(tv)}' | '${String(fv)}'`,
            valueShape: "enum(flag)",
            sample: String(tv)
          };
        }
        return {
          jsonSchema: { type: "boolean", title: item.label || item.key },
          tsType: "boolean",
          valueShape: "boolean",
          sample: true
        };
      }
      if (t === "checkboxGroup" || t === "select" && p.multiple) {
        const itemSchema = { type: "string" };
        if (opts)
          itemSchema.enum = opts.map((o) => o.code);
        const js2 = {
          type: "array",
          items: itemSchema,
          title: item.label || item.key
        };
        if (typeof p.minSelect === "number")
          js2.minItems = p.minSelect;
        if (typeof p.maxSelect === "number")
          js2.maxItems = p.maxSelect;
        const tsType = opts ? `Array<${opts.map((o) => JSON.stringify(o.code)).join(" | ")}>` : "string[]";
        return {
          jsonSchema: js2,
          tsType,
          valueShape: "string[]",
          sample: opts && opts.length > 0 ? [opts[0].code] : ["sample_option"]
        };
      }
      if (t === "dateRange") {
        const js2 = {
          type: "array",
          prefixItems: [{ type: "string", description: "\u5F00\u59CB\u65E5\u671F" }, { type: "string", description: "\u7ED3\u675F\u65E5\u671F\u6216 long_term" }],
          minItems: 2,
          maxItems: 2,
          title: item.label || item.key
        };
        return {
          jsonSchema: js2,
          tsType: "[string, string]",
          valueShape: '[startDate, endDate | "long_term"]',
          sample: ["2020-01-01", p.allowLongTerm ? "long_term" : "2030-01-01"]
        };
      }
      if (t === "imageUpload") {
        return {
          jsonSchema: { type: "array", items: { type: "string" }, title: item.label || item.key },
          tsType: "string[]",
          valueShape: "url[]",
          sample: ["https://example.com/uploads/sample.png"]
        };
      }
      if (t === "fileUpload") {
        return {
          jsonSchema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                url: { type: "string" },
                size: { type: "number" }
              },
              required: ["name", "url"]
            },
            title: item.label || item.key
          },
          tsType: "Array<{ name: string; url: string; size?: number }>",
          valueShape: "Attachment[]",
          sample: [{ name: "document.pdf", url: "https://example.com/files/document.pdf", size: 102400 }]
        };
      }
      if (t === "address" || t === "address5" || t === "addressPinyin" || t === "cascader") {
        return {
          jsonSchema: {
            type: "array",
            items: {
              type: "object",
              properties: { code: { type: "string" }, name: { type: "string" } },
              required: ["code", "name"]
            },
            title: item.label || item.key
          },
          tsType: "Array<{ code: string; name: string }>",
          valueShape: "RegionNode[]",
          sample: [
            { code: "440000", name: "\u5E7F\u4E1C\u7701" },
            { code: "440300", name: "\u6DF1\u5733\u5E02" },
            { code: "440305", name: "\u5357\u5C71\u533A" }
          ]
        };
      }
      if (t === "list") {
        const subs = Array.isArray(item.subItems) ? item.subItems : Array.isArray(p.subItems) ? p.subItems : [];
        const subProps = {};
        const subReq = [];
        const subTs = [];
        const subSample = {};
        for (const sub of subs) {
          const d = describeFieldType(sub);
          subProps[sub.key] = d.jsonSchema;
          if (sub.required)
            subReq.push(sub.key);
          subTs.push(`${sub.key}${sub.required ? "" : "?"}: ${d.tsType}`);
          subSample[sub.key] = d.sample;
        }
        const js2 = {
          type: "array",
          title: item.label || item.key,
          items: {
            type: "object",
            properties: subProps,
            ...subReq.length ? { required: subReq } : {}
          }
        };
        const meta = item.listMeta || p.listMeta;
        if (typeof meta?.minItems === "number")
          js2.minItems = meta.minItems;
        if (typeof meta?.maxItems === "number")
          js2.maxItems = meta.maxItems;
        return {
          jsonSchema: js2,
          tsType: subs.length ? `Array<{ ${subTs.join("; ")} }>` : "Array<Record<string, unknown>>",
          valueShape: "Record[]",
          sample: [subSample]
        };
      }
      if ((t === "select" || t === "radioGroup") && opts) {
        return {
          jsonSchema: {
            type: "string",
            title: item.label || item.key,
            enum: opts.map((o) => o.code),
            "x-enumNames": opts.map((o) => o.name)
          },
          tsType: opts.map((o) => JSON.stringify(o.code)).join(" | "),
          valueShape: "enum(string)",
          sample: opts[0].code
        };
      }
      const js = { type: "string", title: item.label || item.key };
      if (pattern)
        js.pattern = pattern;
      if (typeof p.maxlength === "number" && p.maxlength > 0)
        js.maxLength = p.maxlength;
      let sample = "\u793A\u4F8B\u6587\u672C";
      if (t === "phone")
        sample = "13800138000";
      else if (t === "idcard")
        sample = "11010519491231002X";
      else if (t === "bankCard")
        sample = "4111111111111111";
      else if (t === "verifyCode")
        sample = "666888";
      else if (t === "date")
        sample = p.dateType === "year" ? "2026" : p.dateType === "month" ? "2026-06" : "2026-06-15";
      else if (/email|mail/i.test(item.key))
        sample = "user@example.com";
      return { jsonSchema: js, tsType: "string", valueShape: "string", sample };
    }
    function collectConditionalTargets(schema) {
      const targets = /* @__PURE__ */ new Set();
      for (const g of schema.groups || []) {
        for (const it of g.items || []) {
          if (it.visible === false)
            targets.add(it.key);
          for (const rel of it.relations || []) {
            if (rel.effect === "visible" && rel.target) {
              const list = Array.isArray(rel.target) ? rel.target : [rel.target];
              for (const tk of list)
                targets.add(String(tk));
            }
          }
        }
      }
      return targets;
    }
    function deriveDataContract(schema, opts) {
      const keyStyle = opts?.keyStyle === "camelCase" ? "camelCase" : "snake_case";
      const conditionalTargets = collectConditionalTargets(schema);
      const properties = {};
      const required = [];
      const dictionary = [];
      const tsLines = [];
      const samplePayload = {};
      const piiSummary = [];
      const interfaceName = toCamelCase(schema.storageKey || schema.title || "Form").replace(/^[a-z]/, (c) => c.toUpperCase()).replace(/^[^A-Za-z_]/, "Form") + "Payload";
      for (const grp of schema.groups || []) {
        const groupKey = grp.key || "group";
        const groupTitle = grp.title || groupKey;
        for (const item of grp.items || []) {
          const desc = describeFieldType(item);
          const piiLevel = detectFieldPiiLevel(item);
          const conditional = conditionalTargets.has(item.key);
          const isReq = Boolean(item.required) && !conditional;
          const options = extractOptions(item);
          const p = item.props || {};
          properties[item.key] = {
            ...desc.jsonSchema,
            ...piiLevel !== "none" ? { "x-pii": piiLevel } : {},
            ...conditional ? { "x-conditional": true } : {}
          };
          if (isReq)
            required.push(item.key);
          samplePayload[item.key] = desc.sample;
          if (piiLevel !== "none") {
            piiSummary.push({ key: item.key, label: item.label || item.key, piiLevel });
          }
          const subFields = item.type === "list" ? (item.subItems || p.subItems || []).map((sub) => ({
            key: sub.key,
            suggestedKey: formatContractKey(sub.key, keyStyle),
            label: sub.label || sub.key,
            groupKey,
            groupTitle,
            type: sub.type,
            valueShape: describeFieldType(sub).valueShape,
            required: Boolean(sub.required),
            conditional: false,
            piiLevel: detectFieldPiiLevel(sub),
            options: extractOptions(sub)
          })) : void 0;
          dictionary.push({
            key: item.key,
            suggestedKey: formatContractKey(item.key, keyStyle),
            label: item.label || item.key,
            groupKey,
            groupTitle,
            type: item.type,
            valueShape: desc.valueShape,
            required: Boolean(item.required),
            conditional,
            piiLevel,
            unit: p.unit || p.suffix ? String(p.unit || p.suffix) : void 0,
            options,
            ...subFields ? { subFields } : {}
          });
          const docParts = [item.label || item.key];
          if (piiLevel !== "none")
            docParts.push(`PII:${piiLevel}`);
          if (conditional)
            docParts.push("\u6761\u4EF6\u53EF\u89C1");
          tsLines.push(`  /** ${docParts.join(" \xB7 ")} */`);
          tsLines.push(`  ${/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(item.key) ? item.key : JSON.stringify(item.key)}${isReq ? "" : "?"}: ${desc.tsType}`);
        }
      }
      const jsonSchema = {
        $schema: "https://json-schema.org/draft/2020-12/schema",
        title: schema.title || schema.storageKey || "FormPayload",
        type: "object",
        properties,
        ...required.length ? { required } : {}
      };
      const typescriptInterface = `export interface ${interfaceName} {
${tsLines.join("\n")}
}
`;
      return {
        schemaVersion: schema.version || "1.0.0",
        title: schema.title || "",
        storageKey: schema.storageKey,
        keyStyle,
        jsonSchema,
        dictionary,
        typescriptInterface,
        samplePayload,
        piiSummary
      };
    }
    function normalizeTargetContract(input) {
      if (Array.isArray(input)) {
        return input.filter((x) => x && typeof x.key === "string").map((x) => ({
          key: x.key,
          type: x.type ? String(x.type) : void 0,
          required: Boolean(x.required)
        }));
      }
      if (input && typeof input === "object" && input.properties && typeof input.properties === "object") {
        const reqSet = new Set(Array.isArray(input.required) ? input.required.map(String) : []);
        return Object.entries(input.properties).map(([key, def]) => ({
          key,
          type: def && typeof def.type === "string" ? def.type : void 0,
          required: reqSet.has(key)
        }));
      }
      if (input && typeof input === "object") {
        return Object.entries(input).map(([key, val]) => ({
          key,
          type: Array.isArray(val) ? "array" : val === null ? void 0 : typeof val,
          required: true
        }));
      }
      return [];
    }
    function verifyContractAlignment(schema, targetContract) {
      const derived = deriveDataContract(schema);
      const formProps = derived.jsonSchema.properties || {};
      const formKeys = new Set(Object.keys(formProps));
      const targets = normalizeTargetContract(targetContract);
      const targetKeySet = new Set(targets.map((t) => t.key));
      const errors = [];
      const warnings = [];
      const infos = [];
      const matchedKeys = [];
      for (const tf of targets) {
        if (!formKeys.has(tf.key)) {
          if (tf.required) {
            errors.push({
              code: "MISSING_REQUIRED_KEY",
              severity: "error",
              key: tf.key,
              message: `\u8868\u5355\u7F3A\u5C11\u76EE\u6807\u63A5\u53E3\u5FC5\u586B\u5B57\u6BB5 key: "${tf.key}"`
            });
          } else {
            warnings.push({
              code: "MISSING_OPTIONAL_KEY",
              severity: "warning",
              key: tf.key,
              message: `\u8868\u5355\u672A\u5305\u542B\u76EE\u6807\u63A5\u53E3\u53EF\u9009\u5B57\u6BB5 key: "${tf.key}"`
            });
          }
          continue;
        }
        matchedKeys.push(tf.key);
        const actualType = formProps[tf.key]?.type;
        if (tf.type && actualType && tf.type !== actualType) {
          warnings.push({
            code: "TYPE_MISMATCH",
            severity: "warning",
            key: tf.key,
            message: `\u5B57\u6BB5 "${tf.key}" \u7C7B\u578B\u504F\u5DEE\uFF1A\u63A5\u53E3\u671F\u671B ${tf.type}\uFF0C\u5F53\u524D\u8868\u5355\u4EA7\u51FA ${actualType}`
          });
        }
      }
      for (const fk of formKeys) {
        if (!targetKeySet.has(fk)) {
          infos.push({
            code: "EXTRA_FORM_KEY",
            severity: "info",
            key: fk,
            message: `\u8868\u5355\u989D\u5916\u6536\u96C6\u5B57\u6BB5 "${fk}"\uFF08\u76EE\u6807\u63A5\u53E3\u672A\u58F0\u660E\uFF0C\u53EF\u4FDD\u7559\u6216\u901A\u8FC7 OutputMapping \u8FC7\u6EE4\uFF09`
          });
        }
      }
      const score = targets.length === 0 ? 100 : Math.round(matchedKeys.length / targets.length * 100);
      return {
        aligned: errors.length === 0,
        score,
        targetKeys: targets.map((t) => t.key),
        matchedKeys,
        errors,
        warnings,
        infos
      };
    }
    function setNestedPath(target, dotPath, value) {
      const parts = String(dotPath || "").split(".").filter(Boolean);
      if (!parts.length)
        return;
      let cur = target;
      for (let i = 0; i < parts.length - 1; i += 1) {
        const seg = parts[i];
        if (!cur[seg] || typeof cur[seg] !== "object" || Array.isArray(cur[seg])) {
          cur[seg] = {};
        }
        cur = cur[seg];
      }
      cur[parts[parts.length - 1]] = value;
    }
    function applyOutputMapping(rawData, spec) {
      if (!spec || !Array.isArray(spec.rules) || spec.rules.length === 0) {
        return { ...rawData || {} };
      }
      const src = rawData || {};
      const consumed = /* @__PURE__ */ new Set();
      const out = {};
      for (const rule of spec.rules) {
        if (!rule || !rule.from || !(rule.from in src))
          continue;
        const val = src[rule.from];
        consumed.add(rule.from);
        if (rule.kind === "rename" && rule.targetPath) {
          setNestedPath(out, rule.targetPath, val);
        } else if (rule.kind === "splitDateRange") {
          const start = Array.isArray(val) ? val[0] : val?.start;
          const endRaw = Array.isArray(val) ? val[1] : val?.end;
          const isLongTerm = endRaw === "long_term" || endRaw === "\u957F\u671F";
          if (rule.startPath)
            setNestedPath(out, rule.startPath, start || "");
          if (rule.endPath)
            setNestedPath(out, rule.endPath, isLongTerm ? null : endRaw || "");
          if (rule.longTermPath)
            setNestedPath(out, rule.longTermPath, isLongTerm);
        } else if (rule.kind === "splitAddress" && Array.isArray(val)) {
          if (Array.isArray(rule.codePaths)) {
            rule.codePaths.forEach((p, idx) => {
              if (p)
                setNestedPath(out, p, val[idx]?.code ?? "");
            });
          }
          if (Array.isArray(rule.namePaths)) {
            rule.namePaths.forEach((p, idx) => {
              if (p)
                setNestedPath(out, p, val[idx]?.name ?? "");
            });
          }
        } else if (rule.kind === "scaleNumber" && rule.targetPath) {
          const num = Number(val);
          if (Number.isFinite(num)) {
            const scaled = num * (typeof rule.multiplier === "number" ? rule.multiplier : 1);
            setNestedPath(out, rule.targetPath, rule.round ? Math.round(scaled) : scaled);
          }
        } else if (rule.kind === "booleanAs" && rule.targetPath) {
          const truthy = val === true || val === "1" || val === 1;
          setNestedPath(out, rule.targetPath, truthy ? rule.trueValue ?? "1" : rule.falseValue ?? "0");
        }
      }
      if (spec.passthroughUnmapped !== false) {
        for (const [k, v] of Object.entries(src)) {
          if (!consumed.has(k))
            out[k] = v;
        }
      }
      return out;
    }
    function maskPiiDisplay(value, level) {
      const s = String(value || "").trim();
      if (!s)
        return "";
      if (level === "phone" && s.length >= 7)
        return `${s.slice(0, 3)}****${s.slice(-4)}`;
      if (level === "idcard" && s.length >= 10) {
        return `${s.slice(0, 4)}${"*".repeat(Math.max(4, s.length - 8))}${s.slice(-4)}`;
      }
      if (level === "bankCard" && s.length >= 8)
        return `${s.slice(0, 4)} **** **** ${s.slice(-4)}`;
      if (level === "email" && s.includes("@")) {
        const [u, dom] = s.split("@");
        return `${u.slice(0, 2)}***@${dom}`;
      }
      return s;
    }
    function buildSubmissionEnvelope(schema, rawData, opts) {
      const contract = deriveDataContract(schema);
      const mappedData = applyOutputMapping(rawData, opts?.mappingSpec);
      const maskPii = opts?.maskPii !== false;
      const readableData = [];
      const extractOptionDisplay = (val, options) => {
        if (val === void 0 || val === null)
          return "";
        if (typeof val === "object") {
          if (typeof val.name === "string" && val.name)
            return val.name;
          if (typeof val.label === "string" && val.label)
            return val.label;
          const code = val.code ?? val.value;
          if (code !== void 0) {
            const hit2 = options?.find((o) => o.code === String(code));
            return hit2 ? hit2.name : String(code);
          }
          return JSON.stringify(val);
        }
        const hit = options?.find((o) => o.code === String(val));
        return hit ? hit.name : String(val);
      };
      for (const entry of contract.dictionary) {
        if (!(entry.key in (rawData || {})))
          continue;
        const rawValue = rawData[entry.key];
        let displayValue = "";
        if (entry.options && !Array.isArray(rawValue)) {
          displayValue = extractOptionDisplay(rawValue, entry.options);
        } else if (entry.options && Array.isArray(rawValue)) {
          displayValue = rawValue.map((c) => extractOptionDisplay(c, entry.options)).join("\u3001");
        } else if (entry.type === "dateRange" && Array.isArray(rawValue)) {
          displayValue = `${rawValue[0] || ""} \u81F3 ${rawValue[1] === "long_term" ? "\u957F\u671F" : rawValue[1] || ""}`;
        } else if (entry.type === "switch" || entry.type === "agreement") {
          displayValue = rawValue === true || rawValue === "1" || rawValue === 1 ? "\u662F" : "\u5426";
        } else if (Array.isArray(rawValue)) {
          const allNamed = rawValue.length > 0 && rawValue.every((x) => x && typeof x === "object" && typeof x.name === "string");
          displayValue = allNamed ? rawValue.map((x) => x.name).join(" / ") : JSON.stringify(rawValue);
        } else if (rawValue && typeof rawValue === "object") {
          displayValue = extractOptionDisplay(rawValue);
        } else {
          displayValue = String(rawValue ?? "");
        }
        if (maskPii && entry.piiLevel !== "none") {
          displayValue = maskPiiDisplay(displayValue, entry.piiLevel);
        }
        if (entry.unit && displayValue) {
          displayValue = `${displayValue} ${entry.unit}`;
        }
        readableData.push({
          key: entry.key,
          label: entry.label,
          groupTitle: entry.groupTitle,
          rawValue,
          displayValue,
          piiLevel: entry.piiLevel
        });
      }
      return {
        submissionId: opts?.submissionId || `sub_${Date.now().toString(36)}`,
        schemaVersion: schema.version || "1.0.0",
        title: schema.title || "",
        storageKey: schema.storageKey,
        submittedAt: opts?.submittedAt || (/* @__PURE__ */ new Date()).toISOString(),
        channel: opts?.channel || "web",
        rawData: { ...rawData || {} },
        mappedData,
        readableData,
        piiFields: contract.piiSummary.map((p) => p.key)
      };
    }
  }
});

// packages/form-authoring/dist/schema-governance/dataHub.js
var require_dataHub = __commonJS({
  "packages/form-authoring/dist/schema-governance/dataHub.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.escapeCsvCell = escapeCsvCell;
    exports2.exportEnvelopesToCsv = exportEnvelopesToCsv;
    exports2.filterEnvelopes = filterEnvelopes;
    exports2.summarizeEnvelopes = summarizeEnvelopes;
    exports2.buildWebhookRequest = buildWebhookRequest;
    function flattenItems(schema) {
      if (!schema || !Array.isArray(schema.groups))
        return [];
      const out = [];
      for (const grp of schema.groups) {
        for (const item of grp.items || [])
          out.push(item);
      }
      return out;
    }
    function formatCellValue(val) {
      if (val === void 0 || val === null)
        return "";
      if (Array.isArray(val)) {
        return val.map((item) => {
          if (item && typeof item === "object") {
            const obj = item;
            if (typeof obj.name === "string")
              return obj.name;
            if (typeof obj.label === "string")
              return obj.label;
            if (typeof obj.url === "string")
              return obj.url;
            return JSON.stringify(item);
          }
          return String(item);
        }).join(" / ");
      }
      if (typeof val === "object") {
        const obj = val;
        if (typeof obj.name === "string")
          return obj.name;
        return JSON.stringify(val);
      }
      return String(val);
    }
    function escapeCsvCell(raw) {
      let text = formatCellValue(raw);
      if (/^[=+\-@\t\r]/.test(text)) {
        text = `'${text}`;
      }
      if (/[",\r\n]/.test(text)) {
        return `"${text.replace(/"/g, '""')}"`;
      }
      return text;
    }
    function formatHeader(label, key, mode) {
      if (mode === "key")
        return key;
      if (mode === "zh")
        return label || key;
      return label && label !== key ? `${label} (${key})` : key;
    }
    function exportEnvelopesToCsv(envelopes, schema, options) {
      const headerMode = options?.headerMode || "zh_key";
      const maskPii = options?.maskPii !== false;
      const includeBom = options?.includeBom !== false;
      const columns = [];
      const seen = /* @__PURE__ */ new Set();
      for (const item of flattenItems(schema)) {
        if (!seen.has(item.key)) {
          seen.add(item.key);
          columns.push({ key: item.key, label: item.label || item.key });
        }
      }
      for (const env of envelopes) {
        for (const r of env.readableData || []) {
          if (!seen.has(r.key)) {
            seen.add(r.key);
            columns.push({ key: r.key, label: r.label || r.key });
          }
        }
        for (const k of Object.keys(env.rawData || {})) {
          if (!seen.has(k)) {
            seen.add(k);
            columns.push({ key: k, label: k });
          }
        }
      }
      const metaHeaders = [
        formatHeader("\u63D0\u4EA4\u7F16\u53F7", "submissionId", headerMode),
        formatHeader("\u63D0\u4EA4\u65F6\u95F4", "submittedAt", headerMode),
        formatHeader("\u6765\u6E90\u6E20\u9053", "channel", headerMode)
      ];
      const fieldHeaders = columns.map((c) => formatHeader(c.label, c.key, headerMode));
      const headerLine = [...metaHeaders, ...fieldHeaders].map(escapeCsvCell).join(",");
      const lines = [headerLine];
      for (const env of envelopes) {
        const readableMap = /* @__PURE__ */ new Map();
        for (const r of env.readableData || []) {
          readableMap.set(r.key, { displayValue: r.displayValue, rawValue: r.rawValue });
        }
        const row = [
          env.submissionId || "",
          env.submittedAt || "",
          env.channel || "",
          ...columns.map((col) => {
            const hit = readableMap.get(col.key);
            if (hit) {
              return maskPii ? hit.displayValue : hit.rawValue;
            }
            return env.rawData ? env.rawData[col.key] : "";
          })
        ];
        lines.push(row.map(escapeCsvCell).join(","));
      }
      const body = lines.join("\r\n") + "\r\n";
      return includeBom ? `\uFEFF${body}` : body;
    }
    function filterEnvelopes(envelopes, filter) {
      if (!filter)
        return envelopes.slice();
      const sinceMs = filter.since ? Date.parse(filter.since) : NaN;
      const untilMs = filter.until ? Date.parse(filter.until) : NaN;
      const whereEntries = filter.where ? Object.entries(filter.where) : [];
      return envelopes.filter((env) => {
        if (filter.channel && env.channel !== filter.channel)
          return false;
        if (!Number.isNaN(sinceMs)) {
          const t = Date.parse(env.submittedAt || "");
          if (Number.isNaN(t) || t < sinceMs)
            return false;
        }
        if (!Number.isNaN(untilMs)) {
          const t = Date.parse(env.submittedAt || "");
          if (Number.isNaN(t) || t > untilMs)
            return false;
        }
        for (const [k, expected] of whereEntries) {
          const rawVal = env.rawData?.[k];
          const mappedVal = env.mappedData?.[k];
          const target = rawVal !== void 0 ? rawVal : mappedVal;
          if (Array.isArray(target)) {
            const matched = target.some((item) => item && typeof item === "object" ? String(item.code ?? item.name ?? "") === String(expected) : String(item) === String(expected));
            if (!matched)
              return false;
          } else if (target && typeof target === "object") {
            const objCode = String(target.code ?? target.value ?? target.name ?? "");
            if (objCode !== String(expected))
              return false;
          } else if (String(target) !== String(expected)) {
            return false;
          }
        }
        return true;
      });
    }
    function getOptionLabelMap(item) {
      const map = /* @__PURE__ */ new Map();
      if (!item)
        return map;
      const raw = Array.isArray(item.initOptions) ? item.initOptions : Array.isArray(item.props?.options) ? item.props.options : [];
      for (const o of raw) {
        const code = String(o?.code ?? o?.value ?? "");
        const name = String(o?.name ?? o?.label ?? code);
        if (code)
          map.set(code, name);
      }
      return map;
    }
    function summarizeEnvelopes(envelopes, schema) {
      const byChannel = {};
      const byDate = {};
      for (const env of envelopes) {
        const ch = env.channel || "unknown";
        byChannel[ch] = (byChannel[ch] || 0) + 1;
        const dateKey = typeof env.submittedAt === "string" && env.submittedAt.length >= 10 ? env.submittedAt.slice(0, 10) : "unknown";
        byDate[dateKey] = (byDate[dateKey] || 0) + 1;
      }
      const schemaItems = flattenItems(schema);
      const itemByKey = /* @__PURE__ */ new Map();
      for (const it of schemaItems)
        itemByKey.set(it.key, it);
      const fieldKeys = schemaItems.length ? schemaItems.map((it) => ({ key: it.key, label: it.label || it.key, type: String(it.type || "input") })) : (() => {
        const seen = /* @__PURE__ */ new Map();
        for (const env of envelopes) {
          for (const r of env.readableData || []) {
            if (!seen.has(r.key))
              seen.set(r.key, { key: r.key, label: r.label || r.key, type: "input" });
          }
          for (const k of Object.keys(env.rawData || {})) {
            if (!seen.has(k))
              seen.set(k, { key: k, label: k, type: "input" });
          }
        }
        return Array.from(seen.values());
      })();
      const total = envelopes.length;
      const fields = fieldKeys.map(({ key, label, type }) => {
        const item = itemByKey.get(key);
        const optionMap = getOptionLabelMap(item);
        let filledCount = 0;
        const bucketCounts = /* @__PURE__ */ new Map();
        const nums = [];
        const isCategorical = ["select", "radioGroup", "checkboxGroup", "switch", "rate"].includes(type);
        const isNumeric = ["number", "stepper", "slider", "rate"].includes(type);
        for (const env of envelopes) {
          const val = env.rawData?.[key];
          const empty = val === void 0 || val === null || val === "" || Array.isArray(val) && val.length === 0;
          if (empty)
            continue;
          filledCount += 1;
          if (isCategorical) {
            const values = Array.isArray(val) ? val : [val];
            for (const v of values) {
              let code;
              if (typeof v === "boolean") {
                code = v ? "true" : "false";
              } else if (v && typeof v === "object") {
                const obj = v;
                code = String(obj.code ?? obj.value ?? obj.name ?? "");
                if (code && typeof obj.name === "string" && !optionMap.has(code)) {
                  optionMap.set(code, obj.name);
                }
              } else {
                code = String(v);
              }
              if (code)
                bucketCounts.set(code, (bucketCounts.get(code) || 0) + 1);
            }
          }
          if (isNumeric) {
            const n = Number(val);
            if (!Number.isNaN(n) && Number.isFinite(n))
              nums.push(n);
          }
        }
        const summary = {
          key,
          label,
          type,
          filledCount,
          fillRate: total > 0 ? Math.round(filledCount / total * 1e3) / 1e3 : 0
        };
        if (isCategorical && bucketCounts.size > 0) {
          summary.optionsBreakdown = Array.from(bucketCounts.entries()).sort((a, b) => b[1] - a[1]).map(([code, count]) => ({
            code,
            label: optionMap.get(code) || (type === "switch" ? code === "true" ? "\u662F" : "\u5426" : code),
            count,
            ratio: filledCount > 0 ? Math.round(count / filledCount * 1e3) / 1e3 : 0
          }));
        }
        if (isNumeric && nums.length > 0) {
          const sum = nums.reduce((acc, n) => acc + n, 0);
          summary.numericStats = {
            count: nums.length,
            min: Math.min(...nums),
            max: Math.max(...nums),
            sum: Math.round(sum * 1e4) / 1e4,
            avg: Math.round(sum / nums.length * 1e4) / 1e4
          };
        }
        return summary;
      });
      return {
        total,
        byChannel,
        byDate,
        fields
      };
    }
    function buildWebhookRequest(envelope, options) {
      const payloadMode = options.payloadMode || "envelope";
      const payload = payloadMode === "mapped" ? envelope.mappedData : payloadMode === "raw" ? envelope.rawData : envelope;
      const body = JSON.stringify(payload);
      const timestamp = Number.isFinite(options.timestamp) ? Math.floor(Number(options.timestamp)) : Math.floor(Date.now() / 1e3);
      const idempotencyKey = envelope.submissionId || `sub_${timestamp}`;
      const headers = {
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "AgentPrismForm-WebhookSink/1.0",
        "Idempotency-Key": idempotencyKey,
        "X-PrismForm-Event": "form.submission.created",
        "X-PrismForm-Timestamp": String(timestamp),
        "X-PrismForm-Schema-Version": envelope.schemaVersion || "1.0.0",
        ...options.extraHeaders || {}
      };
      if (options.secret && typeof options.signHmacSha256 === "function") {
        const digest = options.signHmacSha256(options.secret, `${timestamp}.${body}`);
        headers["X-PrismForm-Signature"] = `t=${timestamp},v1=${digest}`;
      }
      return {
        url: options.url,
        method: "POST",
        headers,
        body,
        idempotencyKey,
        timestamp
      };
    }
  }
});

// packages/form-agent/src/dataHubStore.cjs
var require_dataHubStore = __commonJS({
  "packages/form-agent/src/dataHubStore.cjs"(exports2, module2) {
    "use strict";
    var fs2 = require("node:fs");
    var path2 = require("node:path");
    var crypto = require("node:crypto");
    var net = require("node:net");
    var dns = require("node:dns");
    var {
      buildSubmissionEnvelope
    } = require_dataContract();
    var {
      exportEnvelopesToCsv,
      filterEnvelopes,
      summarizeEnvelopes,
      buildWebhookRequest
    } = require_dataHub();
    function sanitizeFormKey(raw) {
      const cleaned = String(raw || "default_form").trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80);
      return cleaned || "default_form";
    }
    function inboxPathFor(dataDir, formKey) {
      const dir = path2.join(path2.resolve(dataDir), "submissions");
      fs2.mkdirSync(dir, { recursive: true });
      return path2.join(dir, `${sanitizeFormKey(formKey)}.jsonl`);
    }
    function readJsonlEnvelopes(filePath) {
      if (!fs2.existsSync(filePath)) return [];
      const text = fs2.readFileSync(filePath, "utf8");
      const out = [];
      for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          out.push(JSON.parse(trimmed));
        } catch {
        }
      }
      return out;
    }
    function readJsonOrThrow(filePath, label) {
      const abs = path2.resolve(filePath);
      if (!fs2.existsSync(abs)) {
        throw Object.assign(new Error(`${label}\u4E0D\u5B58\u5728\uFF1A${abs}`), { code: "NOT_FOUND" });
      }
      try {
        return JSON.parse(fs2.readFileSync(abs, "utf8"));
      } catch (err) {
        throw Object.assign(new Error(`${label}\u4E0D\u662F\u5408\u6CD5 JSON\uFF1A${err.message}`), { code: "INVALID_ARGUMENT" });
      }
    }
    function resolveFormKey(schema, explicitFormKey) {
      return sanitizeFormKey(explicitFormKey || schema?.storageKey || schema?.title || "default_form");
    }
    function ingestSubmission({
      schema,
      schemaPath,
      rawData,
      dataPath,
      mappingSpec,
      mappingPath,
      dataDir,
      formKey,
      channel = "web",
      maskPii = true,
      submissionId
    }) {
      const resolvedSchema = schema || readJsonOrThrow(schemaPath, "FormSchema \u6587\u4EF6");
      const resolvedData = rawData || readJsonOrThrow(dataPath, "\u63D0\u4EA4\u6570\u636E JSON \u6587\u4EF6");
      const resolvedMapping = mappingSpec || (mappingPath ? readJsonOrThrow(mappingPath, "OutputMapping \u6587\u4EF6") : null);
      const effectiveKey = resolveFormKey(resolvedSchema, formKey);
      const inboxFile = inboxPathFor(dataDir, effectiveKey);
      const envelope = buildSubmissionEnvelope(resolvedSchema, resolvedData, {
        mappingSpec: resolvedMapping,
        channel,
        maskPii: maskPii !== false,
        submissionId
      });
      const existing = readJsonlEnvelopes(inboxFile);
      const dup = existing.find((item) => item && item.submissionId === envelope.submissionId);
      if (dup) {
        return {
          status: "duplicate",
          formKey: effectiveKey,
          submissionId: dup.submissionId,
          inboxFile,
          totalInInbox: existing.length,
          envelope: dup
        };
      }
      fs2.appendFileSync(inboxFile, JSON.stringify(envelope) + "\n", "utf8");
      return {
        status: "ingested",
        formKey: effectiveKey,
        submissionId: envelope.submissionId,
        inboxFile,
        totalInInbox: existing.length + 1,
        envelope
      };
    }
    function listInboxForms(dataDir) {
      const dir = path2.join(path2.resolve(dataDir), "submissions");
      if (!fs2.existsSync(dir)) return [];
      return fs2.readdirSync(dir).filter((f) => f.endsWith(".jsonl")).map((f) => {
        const formKey = f.replace(/\.jsonl$/, "");
        const items = readJsonlEnvelopes(path2.join(dir, f));
        return {
          formKey,
          count: items.length,
          lastSubmittedAt: items.length ? items[items.length - 1].submittedAt : null
        };
      });
    }
    function querySubmissions({
      dataDir,
      formKey,
      schema,
      schemaPath,
      channel,
      since,
      until,
      where,
      limit = 50
    }) {
      const resolvedSchema = schema || (schemaPath ? readJsonOrThrow(schemaPath, "FormSchema \u6587\u4EF6") : null);
      const effectiveKey = sanitizeFormKey(formKey || resolvedSchema?.storageKey || "");
      if (!formKey && !resolvedSchema?.storageKey) {
        return {
          status: "forms_listed",
          forms: listInboxForms(dataDir)
        };
      }
      const inboxFile = inboxPathFor(dataDir, effectiveKey);
      const all = readJsonlEnvelopes(inboxFile);
      const parsedWhere = typeof where === "string" && where.trim() ? (() => {
        try {
          return JSON.parse(where);
        } catch {
          throw Object.assign(new Error('--where \u5FC5\u987B\u662F\u5408\u6CD5 JSON \u5BF9\u8C61\uFF0C\u4F8B\u5982 {"ticket_tier":"vip"}'), {
            code: "INVALID_ARGUMENT"
          });
        }
      })() : where && typeof where === "object" ? where : void 0;
      const filtered = filterEnvelopes(all, {
        channel: channel || void 0,
        since: since || void 0,
        until: until || void 0,
        where: parsedWhere
      });
      const cap = Math.max(1, Math.min(500, Number(limit) || 50));
      const summary = summarizeEnvelopes(filtered, resolvedSchema);
      return {
        status: "queried",
        formKey: effectiveKey,
        inboxFile,
        totalInInbox: all.length,
        matchedCount: filtered.length,
        summary,
        submissions: filtered.slice(-cap).reverse()
      };
    }
    function exportInboxCsv({
      dataDir,
      formKey,
      schema,
      schemaPath,
      out,
      headerMode = "zh_key",
      maskPii = true,
      channel,
      since,
      until,
      where
    }) {
      const resolvedSchema = schema || (schemaPath ? readJsonOrThrow(schemaPath, "FormSchema \u6587\u4EF6") : null);
      const effectiveKey = sanitizeFormKey(formKey || resolvedSchema?.storageKey || "default_form");
      const inboxFile = inboxPathFor(dataDir, effectiveKey);
      const all = readJsonlEnvelopes(inboxFile);
      let parsedWhere;
      if (typeof where === "string" && where.trim()) {
        try {
          parsedWhere = JSON.parse(where);
        } catch {
          throw Object.assign(new Error('--where \u5FC5\u987B\u662F\u5408\u6CD5 JSON \u5BF9\u8C61\uFF0C\u4F8B\u5982 {"ticket_tier":"vip"}'), {
            code: "INVALID_ARGUMENT"
          });
        }
      } else if (where && typeof where === "object") {
        parsedWhere = where;
      }
      const filtered = filterEnvelopes(all, { channel, since, until, where: parsedWhere });
      const csv = exportEnvelopesToCsv(filtered, resolvedSchema, {
        headerMode: ["zh", "zh_key", "key"].includes(headerMode) ? headerMode : "zh_key",
        maskPii: maskPii !== false,
        includeBom: true
      });
      const absOut = path2.resolve(out);
      fs2.mkdirSync(path2.dirname(absOut), { recursive: true });
      fs2.writeFileSync(absOut, csv, "utf8");
      return {
        status: "exported",
        formKey: effectiveKey,
        path: absOut,
        rowCount: filtered.length,
        headerMode,
        maskPii: maskPii !== false
      };
    }
    function isPrivateOrRestrictedIp(rawIp) {
      const ip = String(rawIp || "").trim().toLowerCase().replace(/^\[|\]$/g, "");
      if (!ip) return true;
      if (ip.startsWith("::ffff:")) {
        const tail = ip.slice(7);
        if (net.isIPv4(tail)) return isPrivateOrRestrictedIp(tail);
        const hexMatch = tail.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
        if (hexMatch) {
          const hi = parseInt(hexMatch[1], 16);
          const lo = parseInt(hexMatch[2], 16);
          return isPrivateOrRestrictedIp(`${hi >> 8 & 255}.${hi & 255}.${lo >> 8 & 255}.${lo & 255}`);
        }
      }
      if (net.isIPv4(ip)) {
        const parts = ip.split(".").map((n) => parseInt(n, 10));
        const [a, b] = parts;
        if (a === 0) return true;
        if (a === 10) return true;
        if (a === 127) return true;
        if (a === 169 && b === 254) return true;
        if (a === 172 && b >= 16 && b <= 31) return true;
        if (a === 192 && b === 168) return true;
        if (a === 100 && b >= 64 && b <= 127) return true;
        if (a >= 224) return true;
        return false;
      }
      if (net.isIPv6(ip)) {
        const norm = ip.split("%")[0];
        if (norm === "::" || norm === "::1") return true;
        if (norm.startsWith("fc") || norm.startsWith("fd")) return true;
        if (norm.startsWith("fe8") || norm.startsWith("fe9") || norm.startsWith("fea") || norm.startsWith("feb")) {
          return true;
        }
        if (norm.startsWith("ff")) return true;
        return false;
      }
      return false;
    }
    async function assertSafeWebhookUrl(rawUrl, { allowPrivateNetwork = false } = {}) {
      let parsed;
      try {
        parsed = new URL(String(rawUrl || ""));
      } catch {
        throw Object.assign(new Error("Webhook URL \u683C\u5F0F\u975E\u6CD5"), { code: "INVALID_ARGUMENT" });
      }
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw Object.assign(new Error("Webhook URL \u5FC5\u987B\u4EE5 http:// \u6216 https:// \u5F00\u5934"), {
          code: "INVALID_ARGUMENT"
        });
      }
      if (allowPrivateNetwork || process.env.FORM_AGENT_ALLOW_PRIVATE_WEBHOOK === "1") {
        return parsed;
      }
      const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
      if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
        throw Object.assign(
          new Error(`SSRF \u9632\u62A4\u62E6\u622A\uFF1A\u7981\u6B62\u5411\u672C\u5730\u6216\u5185\u7F51\u5730\u5740\u6295\u9012 Webhook\uFF08${host}\uFF09`),
          { code: "SSRF_BLOCKED" }
        );
      }
      if (net.isIP(host)) {
        if (isPrivateOrRestrictedIp(host)) {
          throw Object.assign(
            new Error(`SSRF \u9632\u62A4\u62E6\u622A\uFF1A\u7981\u6B62\u5411\u79C1\u7F51/\u56DE\u73AF/\u5143\u6570\u636E IP \u6295\u9012 Webhook\uFF08${host}\uFF09`),
            { code: "SSRF_BLOCKED" }
          );
        }
        return parsed;
      }
      try {
        const records = await dns.promises.lookup(host, { all: true });
        for (const rec of records) {
          if (isPrivateOrRestrictedIp(rec.address)) {
            throw Object.assign(
              new Error(`SSRF \u9632\u62A4\u62E6\u622A\uFF1A\u76EE\u6807\u57DF\u540D ${host} \u89E3\u6790\u5230\u53D7\u9650\u5730\u5740\uFF08${rec.address}\uFF09`),
              { code: "SSRF_BLOCKED" }
            );
          }
        }
      } catch (err) {
        if (err && err.code === "SSRF_BLOCKED") throw err;
      }
      return parsed;
    }
    async function deliverWebhook({
      schema,
      schemaPath,
      rawData,
      dataPath,
      mappingSpec,
      mappingPath,
      url,
      secret,
      payloadMode = "envelope",
      channel = "web",
      maskPii = true,
      submissionId,
      dryRun = true,
      retries = 2,
      timeoutMs = 8e3,
      allowPrivateNetwork = false
    }) {
      if (!url || !/^https?:\/\//i.test(String(url))) {
        throw Object.assign(new Error("Webhook URL \u5FC5\u987B\u4EE5 http:// \u6216 https:// \u5F00\u5934"), {
          code: "INVALID_ARGUMENT"
        });
      }
      const resolvedSchema = schema || readJsonOrThrow(schemaPath, "FormSchema \u6587\u4EF6");
      const resolvedData = rawData || readJsonOrThrow(dataPath, "\u63D0\u4EA4\u6570\u636E JSON \u6587\u4EF6");
      const resolvedMapping = mappingSpec || (mappingPath ? readJsonOrThrow(mappingPath, "OutputMapping \u6587\u4EF6") : null);
      const envelope = buildSubmissionEnvelope(resolvedSchema, resolvedData, {
        mappingSpec: resolvedMapping,
        channel,
        maskPii: maskPii !== false,
        submissionId
      });
      const reqSpec = buildWebhookRequest(envelope, {
        url: String(url),
        secret: secret || void 0,
        payloadMode: ["envelope", "mapped", "raw"].includes(payloadMode) ? payloadMode : "envelope",
        signHmacSha256: (sec, payload) => crypto.createHmac("sha256", sec).update(payload).digest("hex")
      });
      if (dryRun !== false) {
        return {
          status: "dry_run",
          request: {
            url: reqSpec.url,
            method: reqSpec.method,
            headers: reqSpec.headers,
            body: JSON.parse(reqSpec.body)
          },
          idempotencyKey: reqSpec.idempotencyKey,
          signed: Boolean(reqSpec.headers["X-PrismForm-Signature"])
        };
      }
      await assertSafeWebhookUrl(reqSpec.url, { allowPrivateNetwork });
      const maxAttempts = Math.max(1, Math.min(5, (Number(retries) || 0) + 1));
      let lastError = null;
      let lastStatus = 0;
      let lastBody = "";
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), Math.max(1e3, Number(timeoutMs) || 8e3));
        try {
          const res = await fetch(reqSpec.url, {
            method: reqSpec.method,
            headers: reqSpec.headers,
            body: reqSpec.body,
            redirect: "error",
            signal: controller.signal
          });
          clearTimeout(timer);
          lastStatus = res.status;
          lastBody = (await res.text()).slice(0, 500);
          if (res.ok) {
            return {
              status: "delivered",
              httpStatus: res.status,
              attempts: attempt,
              idempotencyKey: reqSpec.idempotencyKey,
              signed: Boolean(reqSpec.headers["X-PrismForm-Signature"]),
              responseSnippet: lastBody
            };
          }
          if (res.status >= 400 && res.status < 500) {
            throw Object.assign(new Error(`Webhook \u88AB\u76EE\u6807\u62D2\u7EDD\uFF08HTTP ${res.status}\uFF09`), {
              code: "TOOL_REJECTED"
            });
          }
          lastError = new Error(`HTTP ${res.status}`);
        } catch (err) {
          clearTimeout(timer);
          if (err && err.code === "TOOL_REJECTED") throw err;
          lastError = err;
        }
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, attempt * 200));
        }
      }
      throw Object.assign(
        new Error(`Webhook \u6295\u9012\u5931\u8D25\uFF08\u5171\u5C1D\u8BD5 ${maxAttempts} \u6B21\uFF0C\u6700\u540E\u72B6\u6001 ${lastStatus || lastError?.message}\uFF09`),
        { code: "TOOL_REJECTED" }
      );
    }
    module2.exports = {
      sanitizeFormKey,
      ingestSubmission,
      querySubmissions,
      exportInboxCsv,
      deliverWebhook,
      listInboxForms
    };
  }
});

// packages/form-intent-fill/dist/slicer.js
var require_slicer = __commonJS({
  "packages/form-intent-fill/dist/slicer.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.isEmptyFieldValue = isEmptyFieldValue;
    exports2.extractStaticOptions = extractStaticOptions;
    exports2.extractRuntimeOptions = extractRuntimeOptions;
    exports2.resolveSliceFieldOptions = resolveSliceFieldOptions;
    exports2.classifyFieldPolicy = classifyFieldPolicy;
    exports2.classifyFieldRisk = classifyFieldRisk;
    exports2.collectSchemaItems = collectSchemaItems;
    exports2.buildActiveContextSlice = buildActiveContextSlice;
    exports2.compileIntentPrompt = compileIntentPrompt;
    exports2.compileCompactIntentPrompt = compileCompactIntentPrompt;
    exports2.buildSliceJsonSchema = buildSliceJsonSchema;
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
      if (value === null || value === void 0 || value === "")
        return true;
      if (Array.isArray(value))
        return value.length === 0;
      return false;
    }
    function extractStaticOptions(item) {
      const raw = item.initOptions || item.options || item.props?.options;
      if (!Array.isArray(raw) || raw.length === 0)
        return void 0;
      const out = [];
      for (const opt of raw) {
        if (!opt || typeof opt !== "object")
          continue;
        const code = String(opt.code ?? opt.value ?? "").trim();
        const name = String(opt.name ?? opt.label ?? code).trim();
        if (code)
          out.push({ code, name });
      }
      return out.length > 0 ? out : void 0;
    }
    function extractRuntimeOptions(runtimeField) {
      const raw = runtimeField?.options;
      if (!Array.isArray(raw) || raw.length === 0)
        return void 0;
      const out = [];
      for (const opt of raw) {
        if (!opt || typeof opt !== "object")
          continue;
        const code = String(opt.code ?? opt.value ?? "").trim();
        const name = String(opt.name ?? opt.label ?? code).trim();
        if (code)
          out.push({ code, name });
      }
      return out.length > 0 ? out : void 0;
    }
    function resolveSliceFieldOptions(item, dictionaryBundle, runtimeField) {
      const runtimeOpts = extractRuntimeOptions(runtimeField);
      if (runtimeOpts && runtimeOpts.length > 0)
        return runtimeOpts;
      const staticOpts = extractStaticOptions(item);
      if (staticOpts && staticOpts.length > 0)
        return staticOpts;
      const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
      if (!Array.isArray(dictOpts) || dictOpts.length === 0)
        return void 0;
      const out = [];
      for (const opt of dictOpts) {
        if (!opt || typeof opt !== "object")
          continue;
        const code = String(opt.code ?? "").trim();
        const name = String(opt.name ?? code).trim();
        if (code)
          out.push({ code, name });
      }
      return out.length > 0 ? out : void 0;
    }
    function classifyFieldPolicy(item, dictionaryFields = /* @__PURE__ */ new Set(), dictionaryBundle, options) {
      if (item.extractable === false)
        return "forbidden";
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
      if (FORBIDDEN_TYPES.has(item.type))
        return "forbidden";
      if (item.valueType === "no" && !String(item.label || "").trim() && !String(item.placeholder || "").trim()) {
        return "forbidden";
      }
      if (item.type === "slider") {
        const labelStr = String(item.label || "").trim();
        if (!labelStr || /(auth|captcha|verify)/i.test(item.key))
          return "forbidden";
      }
      if (dictionaryFields.has(item.key))
        return "mention_only";
      if (MENTION_ONLY_TYPES.has(item.type))
        return "mention_only";
      if ((item.type === "select" || item.type === "radioGroup" || item.type === "checkboxGroup" || item.type === "cascader") && !resolvedOptions) {
        return "mention_only";
      }
      if (item.type === "list")
        return "forbidden";
      return "extractable";
    }
    function classifyFieldRisk(item, criticalFields = /* @__PURE__ */ new Set(), options) {
      if (options?.riskResolver) {
        const custom = options.riskResolver(item, {
          schema: options.schema,
          runtimeField: options.runtimeField,
          dictionaryBundle: options.dictionaryBundle
        });
        if (custom === "CRITICAL" || custom === "NORMAL")
          return custom;
      }
      if (item.risk === "CRITICAL" || criticalFields.has(item.key))
        return "CRITICAL";
      if (item.type === "phone")
        return "CRITICAL";
      if (CRITICAL_KEY_PATTERN.test(item.key))
        return "CRITICAL";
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
        if (!isVis || isDis)
          continue;
        for (const rel of item.relations || []) {
          if (rel && rel.target && rel.effect === "visible") {
            visibleTriggerHints.set(String(rel.target), `${item.label || item.key}(${item.key}): ${String(rel.logic || "")}`);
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
        if (policy === "forbidden" || disabled || readonly)
          continue;
        const conditionallyReachable = !visible && visibleTriggerHints.has(item.key);
        if (!visible && !conditionallyReachable)
          continue;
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
        if (disabled || readonly)
          continue;
        const conditionallyReachable = !visible && visibleTriggerHints.has(item.key);
        if (!visible && !conditionallyReachable)
          continue;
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
          if (visible)
            mentionFields.push(sliceItem);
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
      if (!utteranceLower)
        return false;
      const codeLower = opt.code.toLowerCase();
      if (codeLower.length >= 2 && utteranceLower.includes(codeLower))
        return true;
      const cleanName = opt.name.toLowerCase().replace(/[\s()（）【】[\]·,，.。/\\-]/g, "");
      if (cleanName.length >= 2 && utteranceLower.includes(cleanName))
        return true;
      for (let i = 0; i <= cleanName.length - 2; i++) {
        const gram = cleanName.slice(i, i + 2);
        if (/^[a-z0-9\u4e00-\u9fa5]{2}$/i.test(gram) && utteranceLower.includes(gram)) {
          return true;
        }
      }
      return false;
    }
    function selectCompactOptions(options, utterance, maxCount = 24) {
      if (options.length <= 30)
        return { selected: options, compacted: false };
      const utteranceLower = String(utterance || "").toLowerCase();
      const chosen = [];
      const seen = /* @__PURE__ */ new Set();
      const pushOpt = (opt) => {
        if (seen.has(opt.code) || chosen.length >= maxCount)
          return;
        seen.add(opt.code);
        chosen.push(opt);
      };
      for (const opt of options) {
        if (hasOptionUtteranceOverlap(opt, utteranceLower))
          pushOpt(opt);
      }
      for (const opt of options.slice(0, 10)) {
        pushOpt(opt);
      }
      for (const opt of options) {
        if (/(其他|未知|other|unknown)/i.test(opt.name))
          pushOpt(opt);
      }
      return { selected: chosen, compacted: true };
    }
    function formatQualifiedLabel(f) {
      if (f.duplicateLabel && f.groupTitle)
        return `[${f.groupTitle}] ${f.label}`;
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
      const mentionLines = slice.mentionFields.map((f) => isEn ? `- ${f.key}_raw (${formatQualifiedLabel(f)}, verbatim string only; NEVER invent codes)` : `- ${f.key}_raw\uFF08${formatQualifiedLabel(f)}\uFF0C\u4EC5\u4FDD\u7559\u7528\u6237\u539F\u8BDD\u6587\u672C\uFF0C\u7981\u6B62\u7F16\u9020\u4EE3\u7801\uFF09`);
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
      for (const f of slice.extractableFields)
        addExtractable(f);
      for (const f of slice.conditionalFields)
        addExtractable(f);
      for (const m of slice.mentionFields) {
        properties[`${m.key}_raw`] = { type: "string" };
      }
      return {
        type: "object",
        additionalProperties: false,
        properties
      };
    }
  }
});

// packages/form-intent-fill/dist/adapters.js
var require_adapters = __commonJS({
  "packages/form-intent-fill/dist/adapters.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.normalizeBase64Image = normalizeBase64Image;
    exports2.parseJsonFromModelText = parseJsonFromModelText;
    exports2.sanitizeRawExtraction = sanitizeRawExtraction;
    exports2.createOllamaIntentAdapter = createOllamaIntentAdapter;
    exports2.createOpenAICompatibleIntentAdapter = createOpenAICompatibleIntentAdapter;
    exports2.createHttpIntentAdapter = createHttpIntentAdapter;
    exports2.createOnDeviceBridgeAdapter = createOnDeviceBridgeAdapter;
    var slicer_1 = require_slicer();
    function normalizeBase64Image(input, fallbackMime = "image/png") {
      const raw = String(input || "").trim();
      if (!raw) {
        throw new Error("\u56FE\u7247\u5185\u5BB9\u4E3A\u7A7A\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u56FE\u7247\u3002");
      }
      const m = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i);
      if (m) {
        const clean2 = m[2].replace(/\s+/g, "");
        if (!clean2)
          throw new Error("\u56FE\u7247\u6570\u636E\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u56FE\u7247\u3002");
        return { mimeType: m[1].toLowerCase(), base64: clean2 };
      }
      const clean = raw.replace(/\s+/g, "");
      return { mimeType: fallbackMime, base64: clean };
    }
    function buildVisionUserInstruction(locale, hintText) {
      const base = locale === "en-US" ? "Extract ONLY fields explicitly visible in this image following the system schema rules. Never guess, invent, or output fields that do not appear in the image." : "\u8BF7\u4E25\u683C\u6309\u89C4\u5219\u53EA\u63D0\u53D6\u8FD9\u5F20\u56FE\u7247\u4E2D\u660E\u786E\u51FA\u73B0\u7684\u5B57\u6BB5\uFF1B\u56FE\u7247\u672A\u51FA\u73B0\u7684\u4FE1\u606F\u7EDD\u4E0D\u8981\u731C\u6D4B\u3001\u7F16\u9020\u6216\u8F93\u51FA\u3002";
      const extra = String(hintText || "").trim();
      if (!extra)
        return base;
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
      if (!text)
        return {};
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
          if (v === null || v === void 0)
            continue;
          if (typeof v === "object" && !Array.isArray(v) && "value" in v) {
            if (v.value === null || v.value === void 0 || typeof v.value === "string" && !v.value.trim())
              continue;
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
          if (typeof v === "string" && v.trim())
            quotes[k] = v.trim().slice(0, 60);
        }
      }
      for (const [key, value] of Object.entries(sourceFields)) {
        if (key === "inferred" || key === "_inferred" || key === "quotes" || key === "_quotes")
          continue;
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
      if (startObj < 0)
        return;
      let i = startObj + 1;
      const n = partial.length;
      const skipWs = () => {
        while (i < n && (partial[i] === " " || partial[i] === "\n" || partial[i] === "\r" || partial[i] === "	"))
          i++;
      };
      const readJsonString = () => {
        if (i >= n || partial[i] !== '"')
          return null;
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
        if (i >= n || partial[i] === "}")
          break;
        if (partial[i] === ",") {
          i++;
          continue;
        }
        const key = readJsonString();
        if (key === null)
          break;
        skipWs();
        if (i >= n || partial[i] !== ":")
          break;
        i++;
        skipWs();
        if (i >= n)
          break;
        const valStart = i;
        let valEnd = -1;
        const ch = partial[i];
        if (ch === '"') {
          const parsed = readJsonString();
          if (parsed === null)
            break;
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
              if (esc)
                esc = false;
              else if (c === "\\")
                esc = true;
              else if (c === '"')
                inStr = false;
            } else {
              if (c === '"')
                inStr = true;
              else if (c === openCh)
                depth++;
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
          if (valEnd < 0)
            break;
        } else {
          while (i < n && partial[i] !== "," && partial[i] !== "}" && partial[i] !== "\n" && partial[i] !== " ")
            i++;
          if (i >= n)
            break;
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
        const format = structuredOutput ? (0, slicer_1.buildSliceJsonSchema)(slice) : "json";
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
            if (done)
              break;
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
                      if (k === "inferred" || k === "_inferred" || k === "quotes" || k === "_quotes" || k === "patch")
                        return;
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
              if (typeof chunk?.message?.content === "string")
                fullContent += chunk.message.content;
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
            if (!res.ok)
              return { ready: false, model, message: `Ollama HTTP ${res.status}` };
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
          const systemPrompt = compactPrompt ? (0, slicer_1.compileCompactIntentPrompt)(slice) : (0, slicer_1.compileIntentPrompt)(slice);
          return runChat(model, [
            { role: "system", content: systemPrompt },
            { role: "user", content: text }
          ], slice, opts?.signal, opts?.onPartialField);
        },
        async extractFromImage(imageBase64, slice, opts) {
          const { base64 } = normalizeBase64Image(imageBase64, opts?.mimeType || "image/png");
          const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
          const userPrompt = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText);
          return runChat(visionModel, [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt, images: [base64] }
          ], slice, opts?.signal);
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
        const base = (0, slicer_1.compileIntentPrompt)(slice, { utterance });
        if (!options.confidenceTiering)
          return base;
        const isEn = slice.locale === "en-US";
        const tierHint = isEn ? '\nConfidence tiering output format: Return a JSON object with {"patch": { ...strictly verbatim stated facts... }, "inferred": { "<fieldKey>": { "value": ..., "reason": "short human reason", "confidence": "high"|"medium"|"low" } }}. Put directly stated verbatim facts (including explicitly named option labels such as a named tier/plan/category) in "patch"; put colloquial conversions, range mappings, implied counts/modes, and indirect deductions into "inferred" with confidence "medium" (or "low" for weak guesses). Never invent fabricated values and never output agreement/signature fields.' : '\n\u7F6E\u4FE1\u5EA6\u5206\u7EA7\u8F93\u51FA\u89C4\u8303\uFF1A\u8BF7\u8FD4\u56DE JSON \u5BF9\u8C61 {"patch": { ...\u4EC5\u9650\u539F\u6587\u76F4\u8FF0\u3001\u65E0\u9700\u63A8\u6F14\u8F6C\u6362\u7684\u5B57\u9762\u4E8B\u5B9E... }, "inferred": { "<\u5B57\u6BB5key>": { "value": ..., "reason": "\u4E00\u53E5\u4EBA\u8BDD\u63A8\u7406\u7406\u7531", "confidence": "high"|"medium"|"low" } }}\u3002\u53EA\u6709\u539F\u8BDD\u76F4\u63A5\u7ED9\u51FA\u7684\u5B57\u9762\u91CF/\u660E\u786E\u9009\u5B9A\u9879\u53EF\u5165 patch\uFF1B\u6240\u6709\u53E3\u8BED\u6362\u7B97\u3001\u533A\u95F4\u5F52\u6863\u3001\u672A\u5E26\u6807\u7B7E\u7684\u81EA\u7531\u6587\u672C\u884C\u4E1A/\u7ECF\u8425\u8303\u56F4/\u7ECF\u8425\u72B6\u6001\u6982\u62EC\uFF08\u5982\u85AA\u8D44\u6298\u7B97\u3001\u5E73\u7C73/\u4EBA\u6570\u6C47\u603B\u3001\u201C\u8FD8\u6708\u4F9B\u201D\u2192\u6309\u63ED\u3001\u201C\u5E26\u4FE9\u540C\u4E8B\u201D\u21923\u4EBA\u3001\u201C\u590D\u5174\u53F7\u201D\u2192\u9AD8\u94C1\u3001\u4EB2\u5C5E\u4FD7\u79F0\u5F52\u7C7B\u7B49\uFF09\u5747\u5FC5\u987B\u5165 inferred \u5E76\u6807\u660E medium/low \u7F6E\u4FE1\u5EA6\u3002\u4E25\u7981\u7F16\u9020\u865A\u5047\u6570\u503C\u3001\u4E25\u7981\u731C\u586B\u672A\u63D0\u53CA\u5B57\u6BB5\u3001\u4E25\u7981\u8F93\u51FA\u534F\u8BAE\u52FE\u9009\u4E0E\u7B7E\u540D\u5B57\u6BB5\u3002';
        return `${base}${tierHint}`;
      }
      async function runOpenAiChat(targetModel, messages, slice, opts) {
        const started = Date.now();
        const headers = { "content-type": "application/json" };
        if (options.apiKey)
          headers.authorization = `Bearer ${options.apiKey}`;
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
            if (errTxt)
              detail = ` - ${errTxt.slice(0, 140)}`;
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
            if (k === "inferred" || k === "_inferred" || k === "quotes" || k === "_quotes")
              return;
            if (!emitted.has(`p:${k}`)) {
              emitted.add(`p:${k}`);
              opts?.onPartialField?.(k, v);
            }
          };
          while (true) {
            const { value, done } = await reader.read();
            if (done)
              break;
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
          return runOpenAiChat(model, [
            { role: "system", content: systemPrompt },
            { role: "user", content: text }
          ], slice, { signal: opts?.signal, onPartialField: opts?.onPartialField });
        },
        async extractFromImage(imageBase64, slice, opts) {
          const { base64, mimeType } = normalizeBase64Image(imageBase64, opts?.mimeType || "image/png");
          const systemPrompt = buildSystemPrompt(slice);
          const userPrompt = buildVisionUserInstruction(opts?.locale || slice.locale, opts?.hintText);
          return runOpenAiChat(visionModel, [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: [
                { type: "text", text: userPrompt },
                { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } }
              ]
            }
          ], slice, { signal: opts?.signal });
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
          const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
          const jsonSchema = (0, slicer_1.buildSliceJsonSchema)(slice);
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
            const systemPrompt = (0, slicer_1.compileIntentPrompt)(slice);
            const jsonSchema = (0, slicer_1.buildSliceJsonSchema)(slice);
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
  }
});

// packages/form-intent-fill/dist/cognitive/types.js
var require_types3 = __commonJS({
  "packages/form-intent-fill/dist/cognitive/types.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
  }
});

// packages/form-intent-fill/dist/fastPath.js
var require_fastPath = __commonJS({
  "packages/form-intent-fill/dist/fastPath.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.parseSimpleNumber = parseSimpleNumber;
    exports2.tryFastPathExtract = tryFastPathExtract;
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
      if (!clean)
        return null;
      if (/^\d+(?:\.\d+)?$/.test(clean))
        return Number(clean);
      const wanMatch = /^(\d+(?:\.\d+)?)万$/.exec(clean);
      if (wanMatch)
        return Number(wanMatch[1]) * 1e4;
      const qianMatch = /^(\d+(?:\.\d+)?)千$/.exec(clean);
      if (qianMatch)
        return Number(qianMatch[1]) * 1e3;
      if (clean.length === 1 && CN_DIGITS[clean] !== void 0)
        return CN_DIGITS[clean];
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
          if (!field.options || !field.options.length)
            continue;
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
  }
});

// packages/form-intent-fill/dist/profileVault.js
var require_profileVault = __commonJS({
  "packages/form-intent-fill/dist/profileVault.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.SemanticProfileVault = void 0;
    exports2.inferSemanticSlot = inferSemanticSlot;
    exports2.resolveProfileValueForItem = resolveProfileValueForItem;
    exports2.createMemoryProfileStorage = createMemoryProfileStorage;
    var slicer_1 = require_slicer();
    var DEFAULT_VAULT_STORAGE_KEY = "apf_semantic_profile_vault_v1";
    var HIGH_SENSITIVITY_RE = /(id_?card|identity_?no|cert_?no|passport|bank_?card|card_?no|account_?no|password|passwd|cvv|pin_?code|身份证|证件号|护照|银行卡|卡号|密码)/i;
    var TRANSACTION_SPECIFIC_RE = /(sms_?code|verify_?code|captcha|otp|nps|score|rating|feedback|comment|remark|note|reason|symptom|complaint|ticket_?tier|attendee|quantity|count|team_?mode|team_?size|need_?invoice|invoice_?title|visit_?date|appointment|check_?in|check_?out|budget|amount|price|验证码|评分|打分|反馈|建议|备注|说明|症状|票种|人数|参赛方式|是否开票|预约时间|日期|金额)/i;
    var EMERGENCY_HINT_RE = /(emergency|urgent|contact_?person|contact_?type|contact_?name|contact_?mobile|contact_?phone|紧急|联系人|亲属)/i;
    var SPOUSE_HINT_RE = /(spouse|partner|wife|husband|配偶|伴侣|爱人)/i;
    var ORG_HINT_RE = /(company|employer|enterprise|merchant|vendor|org|unit|work_?unit|firm|公司|单位|企业|商户|机构)/i;
    function inferSemanticSlot(item, options = {}) {
      const policy = (0, slicer_1.classifyFieldPolicy)(item, /* @__PURE__ */ new Set(), null, { policyResolver: options.policyResolver });
      if (policy === "forbidden")
        return null;
      if (item.type === "switch" || item.type === "slider" || item.type === "checkboxGroup" || item.type === "dateRange") {
        return null;
      }
      const key = String(item.key || "").trim();
      const label = String(item.label || "").trim();
      const combined = `${key} ${label}`;
      if (!options.allowHighSensitivity && HIGH_SENSITIVITY_RE.test(combined))
        return null;
      if (TRANSACTION_SPECIFIC_RE.test(combined))
        return null;
      if (Array.isArray(options.slotResolvers)) {
        for (const resolver of options.slotResolvers) {
          const custom = resolver(item);
          if (typeof custom === "string" && /^[a-z0-9_-]+\.[a-z0-9_.-]+$/i.test(custom.trim())) {
            return custom.trim();
          }
        }
      }
      if (SPOUSE_HINT_RE.test(combined))
        return null;
      const isEmergency = EMERGENCY_HINT_RE.test(combined);
      const isOrg = ORG_HINT_RE.test(combined);
      if (isEmergency) {
        if (item.type === "phone" || /(phone|mobile|tel|电话|手机)/i.test(combined))
          return "emergency.phone";
        if (/(relation|type|关系)/i.test(combined))
          return "emergency.relation";
        if (/(name|姓名)/i.test(combined))
          return "emergency.name";
      }
      if (isOrg) {
        if (/(addr|address|loc|area|地址|所在地)/i.test(combined))
          return "org.address";
        if (item.type === "phone" || /(tel|phone|电话|座机)/i.test(combined))
          return "org.phone";
        if (/(type|nature|性质|类型)/i.test(combined))
          return "org.type";
        if (/(name|title|名称|全称|所在单位|工作单位|所属单位|所属公司|所在公司|当前单位|^company$|^org$|^employer$|_org$|_company$)/i.test(combined)) {
          return "org.name";
        }
      }
      if (item.type === "phone" || /(phone|mobile|tel|手机|联系电话)/i.test(combined))
        return "contact.phone";
      if (/(email|e_?mail|邮箱)/i.test(combined))
        return "contact.email";
      if (/(wechat|weixin|wx_?id|微信)/i.test(combined))
        return "contact.wechat";
      if (/^(full_?name|user_?name|real_?name|applicant_?name|patient_?name|candidate_?name|member_?name|visitor_?name|name)$/i.test(key) || /^(姓名|真实姓名|您的姓名|申请人姓名|就诊人姓名|应聘人姓名|候选人姓名|参会人姓名)$/.test(label)) {
        return "person.name";
      }
      if (/(addr|address|residence|居住地址|常住地址|家庭地址|联系地址|收货地址)/i.test(combined))
        return "person.address";
      if (/(^city$|_city$|所在城市|居住城市|城市)/i.test(combined))
        return "person.city";
      if (/(^edu$|education|highest_?edu|学历)/i.test(combined))
        return "person.education";
      if (/(degree|edct|学位)/i.test(combined))
        return "person.degree";
      if (/(marriage|marital|婚姻)/i.test(combined))
        return "person.marriage";
      if (/(house_?status|housing|居住状况|居住情况|住房)/i.test(combined))
        return "person.housing";
      if (/(work_?status|employment|就业状况|工作状态)/i.test(combined))
        return "person.workStatus";
      if (/(work_?start|start_?year|入职年份|工作起始)/i.test(combined))
        return "person.workStartYear";
      if (/(job_?title|position|duty|role|职业|职务|岗位|职位|职称|角色)/i.test(combined))
        return "person.jobTitle";
      return null;
    }
    function normalizeTextForMatch(s) {
      return String(s || "").trim().toLowerCase().replace(/[\s（）()·/_\-—，,。]/g, "");
    }
    function passesItemRegex(item, value) {
      const rules = item.rules;
      if (!Array.isArray(rules) || rules.length === 0)
        return true;
      const str = String(value ?? "").trim();
      for (const r of rules) {
        if (r && r.type === "regex" && r.regex) {
          try {
            if (!new RegExp(r.regex).test(str))
              return false;
          } catch {
          }
        }
      }
      return true;
    }
    function resolveProfileValueForItem(item, entry, dictionaryBundle, runtimeField) {
      if (!entry || (0, slicer_1.isEmptyFieldValue)(entry.value))
        return null;
      const rawVal = entry.value;
      const rawStr = String(rawVal).trim();
      const labelStr = String(entry.displayLabel || "").trim();
      const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
      if (opts && opts.length > 0) {
        const exactCode = opts.find((o) => o.code === rawStr);
        if (exactCode)
          return { value: exactCode.code, displayValue: exactCode.name };
        const candidates = [labelStr, rawStr].filter(Boolean);
        const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
        for (const c of candidates) {
          const nc = normalizeTextForMatch(c);
          if (!nc)
            continue;
          const exactName = opts.find((o) => normalizeTextForMatch(o.name) === nc);
          if (exactName)
            return { value: exactName.code, displayValue: exactName.name };
          if (Array.isArray(dictOpts)) {
            const aliasHit = dictOpts.find((o) => (o.aliases || []).some((a) => normalizeTextForMatch(a) === nc));
            if (aliasHit)
              return { value: aliasHit.code, displayValue: aliasHit.name };
          }
        }
        for (const c of candidates) {
          const nc = normalizeTextForMatch(c);
          if (nc.length < 2)
            continue;
          const fuzzy = opts.filter((o) => {
            const no = normalizeTextForMatch(o.name);
            return no.length >= 2 && (no.includes(nc) || nc.includes(no));
          });
          if (fuzzy.length === 1)
            return { value: fuzzy[0].code, displayValue: fuzzy[0].name };
        }
        return null;
      }
      if (item.type === "number" || item.type === "stepper") {
        const num = typeof rawVal === "number" ? rawVal : Number(rawStr);
        if (!Number.isFinite(num))
          return null;
        const min = typeof item.props?.min === "number" ? item.props.min : -Infinity;
        const max = typeof item.props?.max === "number" ? item.props.max : Infinity;
        if (num < min || num > max)
          return null;
        return { value: num, displayValue: String(num) };
      }
      const preferredText = labelStr && item.type !== "phone" ? labelStr : rawStr;
      if (!preferredText)
        return null;
      if (!passesItemRegex(item, preferredText))
        return null;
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
          if (!raw)
            return { version: 1, slots: {}, exactKeys: {} };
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
        for (const item of (0, slicer_1.collectSchemaItems)(schema)) {
          const val = values[item.key];
          if ((0, slicer_1.isEmptyFieldValue)(val))
            continue;
          const runtimeField = options.runtimeFields?.[item.key];
          const policy = (0, slicer_1.classifyFieldPolicy)(item, /* @__PURE__ */ new Set(), options.dictionaryBundle, {
            runtimeField,
            policyResolver: effectivePolicyResolver,
            schema
          });
          if (policy === "forbidden")
            continue;
          if (!passesItemRegex(item, val))
            continue;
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
            const opts = (0, slicer_1.resolveSliceFieldOptions)(item, options.dictionaryBundle, runtimeField);
            if (opts) {
              const hit = opts.find((o) => o.code === String(val));
              if (hit)
                displayLabel = hit.name;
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
        if (updated > 0)
          this.save(snap);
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
        for (const item of (0, slicer_1.collectSchemaItems)(schema)) {
          const f = runtimeFields[item.key];
          const policy = (0, slicer_1.classifyFieldPolicy)(item, /* @__PURE__ */ new Set(), options.dictionaryBundle, {
            runtimeField: f,
            policyResolver: effectivePolicyResolver,
            schema
          });
          if (policy === "forbidden")
            continue;
          if (f?.disabled || item.readonly)
            continue;
          const curVal = f ? f.value : void 0;
          if (!(0, slicer_1.isEmptyFieldValue)(curVal))
            continue;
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
          if (!matchedEntry)
            continue;
          const resolved = resolveProfileValueForItem(item, matchedEntry, options.dictionaryBundle, f);
          if (!resolved)
            continue;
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
            if (appliedSet.has(c.key))
              continue;
            const f = core.fields[c.key];
            if (!f || f.visible === false || f.disabled)
              continue;
            core.setControlData(c.key, c.value);
            options.onAppliedKey?.(c.key, c.value);
            appliedSet.add(c.key);
            applied.push({ ...c, currentlyVisible: true });
            progressed = true;
          }
          if (!progressed)
            break;
        }
        return {
          applied,
          skippedHiddenCount: candidates.length - applied.length
        };
      }
    };
    exports2.SemanticProfileVault = SemanticProfileVault;
  }
});

// packages/form-intent-fill/dist/cognitive/derivations.js
var require_derivations = __commonJS({
  "packages/form-intent-fill/dist/cognitive/derivations.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.normalizeChinaAddress = normalizeChinaAddress;
    exports2.isDormitoryOrTenureOnlyAddress = isDormitoryOrTenureOnlyAddress;
    exports2.isGenericOrDescriptiveOrgName = isGenericOrDescriptiveOrgName;
    exports2.extractSpokenAddressMention = extractSpokenAddressMention;
    exports2.lookupChinaAdminDivision = lookupChinaAdminDivision;
    exports2.lookupChinaBankByBin = lookupChinaBankByBin;
    exports2.parseUnifiedSocialCreditCode = parseUnifiedSocialCreditCode;
    exports2.sanitizeEntityForEnrichment = sanitizeEntityForEnrichment;
    exports2.createDeterministicDerivationProvider = createDeterministicDerivationProvider;
    exports2.createSemanticCorrelationProvider = createSemanticCorrelationProvider;
    exports2.createLocalEntityEnrichmentProvider = createLocalEntityEnrichmentProvider;
    exports2.extractVerbatimWave0Facts = extractVerbatimWave0Facts;
    exports2.buildEnrichmentRequests = buildEnrichmentRequests;
    exports2.buildLandmarkAddressEnrichmentRequests = buildLandmarkAddressEnrichmentRequests;
    var fastPath_1 = require_fastPath();
    var profileVault_1 = require_profileVault();
    var slicer_1 = require_slicer();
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
      const provMatch = rest.match(/^(北京市?|天津市?|上海市?|重庆市?|[\u4e00-\u9fa5]{2,4}省|内蒙古自治区|广西壮族自治区|西藏自治区|宁夏回族自治区|新疆维吾尔自治区|香港特别行政区|澳门特别行政区)/);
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
            if (!province)
              province = CN_CITY_TO_PROVINCE[ck];
            rest = rest.slice(ck.length + 1).trim();
            break;
          }
          if (rest.startsWith(ck)) {
            city = `${ck}\u5E02`;
            if (!province)
              province = CN_CITY_TO_PROVINCE[ck];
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
      if (!s)
        return false;
      return DORMITORY_OR_TENURE_ONLY_RE.test(s) && !STREET_DETAIL_ADDRESS_RE.test(s);
    }
    var DESCRIPTIVE_OR_GENERIC_ORG_RE = /(?:个人独资|个体|合伙|自己)(?:开|办|创)的|^(?:省|市|县|当地|本地)(?:电力|水务|燃气|通信|电信|移动|联通|银行|医院|学校)(?:公司)?$|^(?:一家|某家)?(?:创业公司|外企|国企|私企|民企|个体户)$|^(?:finance|hr|human\s+resources|engineering|legal|sales|marketing|operations|ops|it|admin|accounting|procurement|财务部?|人事部?|研发部?|法务部?|行政部?|市场部?|运营部?)$/i;
    function isGenericOrDescriptiveOrgName(raw) {
      const s = String(raw || "").trim();
      return Boolean(s && DESCRIPTIVE_OR_GENERIC_ORG_RE.test(s));
    }
    function extractSpokenAddressMention(rawText) {
      const txt = String(rawText || "").trim();
      if (!txt)
        return null;
      const m = txt.match(/(?:我?(?:目前|现在)?住在|现居(?:于)?|居住在|家住|常住(?:在|于)?|常住地址(?:是|为)?|住址(?:是|为)?)([\u4e00-\u9fa5A-Za-z0-9\-－]{2,36}?)(?=(?:租房|租住|合租|整租|按揭|自有|买房|工作|上班|写代码|手机|电话|邮箱|附近住|住)|[，,。\s、；;]|$)/) || txt.match(/(?:我?目前在|我现在在)([\u4e00-\u9fa5A-Za-z0-9\-－]{2,36}?)(?=(?:租房|租住|合租|整租|买房|住))/);
      const cand = m?.[1]?.trim() || "";
      if (cand.length < 2)
        return null;
      if (/^(?:家里|公司|单位|学校|宿舍|本地|外地|这里|那边|外面)$/.test(cand))
        return null;
      if (isDormitoryOrTenureOnlyAddress(cand))
        return null;
      return cand;
    }
    function lookupChinaAdminDivision(code6) {
      const clean = String(code6 || "").trim();
      if (!/^\d{6}$/.test(clean))
        return null;
      const p4 = clean.slice(0, 4);
      if (CN_CITY_PREFIX_MAP[p4])
        return CN_CITY_PREFIX_MAP[p4];
      const p2 = clean.slice(0, 2);
      return CN_PROVINCE_MAP[p2] || null;
    }
    function lookupChinaBankByBin(cardNumber) {
      const digits = String(cardNumber || "").replace(/[\s-]+/g, "");
      if (!/^\d{16,19}$/.test(digits))
        return null;
      const bin6 = digits.slice(0, 6);
      for (const row of CN_BANK_BIN_TABLE) {
        if (row.prefixes.includes(bin6))
          return row.bankName;
      }
      return null;
    }
    function parseUnifiedSocialCreditCode(raw) {
      const code = String(raw || "").trim().toUpperCase();
      if (!USCC_EXACT_RE.test(code))
        return null;
      if (CN_IDCARD_18_RE.test(code))
        return null;
      const prefix2 = code.slice(0, 2);
      const regionCode = code.slice(2, 8);
      const region = lookupChinaAdminDivision(regionCode);
      if (!region)
        return null;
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
      if (clean.length < 2 || clean.length > 60)
        return null;
      if (PII_IN_QUERY_RE.test(clean))
        return null;
      return clean;
    }
    function normalizeMatch(s) {
      return String(s || "").trim().toLowerCase().replace(/[\s（）()·/_\-—，,。]/g, "");
    }
    function matchOptionCode(item, keywords, ctx) {
      const opts = (0, slicer_1.resolveSliceFieldOptions)(item, ctx?.dictionaryBundle, ctx?.runtimeFields?.[item.key]);
      if (!opts || opts.length === 0)
        return null;
      for (const kw of keywords) {
        const nkw = normalizeMatch(kw);
        if (!nkw)
          continue;
        const exact = opts.find((o) => normalizeMatch(o.name) === nkw || o.code === kw);
        if (exact)
          return exact;
      }
      for (const kw of keywords) {
        const nkw = normalizeMatch(kw);
        if (nkw.length < 2)
          continue;
        const partial = opts.find((o) => {
          const no = normalizeMatch(o.name);
          return no.includes(nkw) || nkw.includes(no);
        });
        if (partial)
          return partial;
      }
      return null;
    }
    function isForbiddenInContext(item, ctx) {
      return (0, slicer_1.classifyFieldPolicy)(item, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
        runtimeField: ctx.runtimeFields?.[item.key],
        policyResolver: ctx.policyResolver,
        schema: ctx.schema
      }) === "forbidden";
    }
    function findItemsBySlot(ctx, slot) {
      return (0, slicer_1.collectSchemaItems)(ctx.schema).filter((item) => {
        if (isForbiddenInContext(item, ctx))
          return false;
        return (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: ctx.policyResolver }) === slot;
      });
    }
    function hasFactOrHypothesis(ctx, key) {
      return ctx.facts.has(key) || ctx.activeHypotheses.has(key);
    }
    function getFactOrHypothesisValue(ctx, slot) {
      for (const item of findItemsBySlot(ctx, slot)) {
        const claim = ctx.facts.get(item.key) || ctx.activeHypotheses.get(item.key);
        if (claim && !(0, slicer_1.isEmptyFieldValue)(claim.value)) {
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
            if (proposedKeys.has(p.key))
              return;
            proposedKeys.add(p.key);
            proposals.push(p);
          };
          const items = (0, slicer_1.collectSchemaItems)(ctx.schema);
          const latest = ctx.latestEvidence;
          if (latest && (latest.kind === "image" || latest.kind === "file") && latest.attachmentRef?.uri) {
            const uploadItems = items.filter((i) => (i.type === "imageUpload" || i.type === "fileUpload") && !ctx.facts.has(i.key));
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
            if (!claim)
              continue;
            const str = String(claim.value || "").trim();
            if (!/^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(str))
              continue;
            const yyyy = str.slice(6, 10);
            const mm = str.slice(10, 12);
            const dd = str.slice(12, 14);
            const genderBit = Number(str[16]) % 2 === 1 ? "\u7537" : "\u5973";
            const adminRegion = lookupChinaAdminDivision(str.slice(0, 6));
            for (const target of items) {
              if (hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key))
                continue;
              if (isForbiddenInContext(target, ctx))
                continue;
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
            if (!claim)
              continue;
            const isCardField = item.type === "bankCard" || /(bank_?card|card_?no|debit_?card|银行卡|储蓄卡|借记卡)/i.test(`${item.key} ${item.label || ""}`);
            if (!isCardField)
              continue;
            const bankName = lookupChinaBankByBin(String(claim.value || ""));
            if (!bankName)
              continue;
            for (const target of items) {
              if (target.key === item.key || hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key))
                continue;
              if (isForbiddenInContext(target, ctx))
                continue;
              const combined = `${target.key} ${target.label || ""}`;
              if (/(bank_?name|issuing_?bank|open_?bank|deposit_?bank|card_?bank|开户行|发卡行|所属银行|开户银行)/i.test(combined)) {
                const opt = matchOptionCode(target, [bankName, bankName.replace(/^中国/, "")], ctx);
                if (!opt && hasExplicitBranchInText) {
                  const shortBank = bankName.replace(/^中国/, "");
                  const escFull = bankName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                  const escShort = shortBank.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                  const branchMatch = rawTxtForBin.match(new RegExp(`((?:${escFull}|${escShort})[\\u4e00-\\u9fa5A-Za-z0-9]{1,18}(?:\u652F\u884C|\u5206\u884C|\u8425\u4E1A\u90E8))`));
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
            if (item.type === "idcard" || item.type === "bankCard")
              continue;
            const claim = ctx.facts.get(item.key);
            if (!claim)
              continue;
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
                if (hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key))
                  continue;
                if ((0, slicer_1.classifyFieldPolicy)(target) === "forbidden")
                  continue;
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
                  if (hasFactOrHypothesis(ctx, addrItem.key) || proposedKeys.has(addrItem.key))
                    continue;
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
              if (hasFactOrHypothesis(ctx, typeItem.key) || proposedKeys.has(typeItem.key))
                continue;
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
                if (hasFactOrHypothesis(ctx, mItem.key) || proposedKeys.has(mItem.key))
                  continue;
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
              const lastSep = Math.max(rawBefore.lastIndexOf("\uFF0C"), rawBefore.lastIndexOf(","), rawBefore.lastIndexOf("\u3002"), rawBefore.lastIndexOf("\uFF1B"), rawBefore.lastIndexOf(";"), rawBefore.lastIndexOf("\u3001"), rawBefore.lastIndexOf("\n"));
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
              if (ISSUING_PREFIX_RE.test(immediatePrefix))
                continue;
              const clauseBefore = getClauseBefore(namedIdx);
              if (cand.length >= 2 && !THIRD_PARTY_SUBJECT_RE.test(clauseBefore) && !BAD_ORG_FRAGMENT_RE.test(cand) && !isGenericOrDescriptiveOrgName(cand) && !NON_ORG_PLACE_RE.test(cand) && !isPureAdminRegion(cand)) {
                orgCandidate = cand;
                break;
              }
            }
            if (!orgCandidate) {
              const explicitOrgMatches = [
                ...rawTxt.matchAll(/(?:在|就职于|任职于|供职于)([\u4e00-\u9fa5A-Za-z0-9（）()·]{2,24}?)(?:写代码|上班|工作|任职|就职|干活|实习|打工|做(?:研发|开发|设计|产品|运营|测试|市场|销售|财务|法务|人力|技术|工程|算法|管理|咨询)|当(?:工程师|程序员|设计师|老师|医生|顾问))/g)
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
                if (hasFactOrHypothesis(ctx, orgItem.key) || proposedKeys.has(orgItem.key))
                  continue;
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
                if (hasFactOrHypothesis(ctx, yItem.key) || proposedKeys.has(yItem.key))
                  continue;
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
          const allItems = (0, slicer_1.collectSchemaItems)(ctx.schema);
          const latestEvIds = ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [];
          const eduFact = getFactOrHypothesisValue(ctx, "person.education");
          if (!eduFact && /(大学毕业|全日制本科|本科毕业|念完大学)/.test(text)) {
            for (const item of findItemsBySlot(ctx, "person.education")) {
              if (hasFactOrHypothesis(ctx, item.key))
                continue;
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
          const eduSignal = eduFact?.display || (proposals.find((p) => (0, profileVault_1.inferSemanticSlot)(allItems.find((i) => i.key === p.key), { policyResolver: ctx.policyResolver }) === "person.education") ? "\u5927\u5B66\u672C\u79D1" : "") || text;
          for (const degItem of findItemsBySlot(ctx, "person.degree")) {
            if (hasFactOrHypothesis(ctx, degItem.key))
              continue;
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
              if (hasFactOrHypothesis(ctx, mItem.key))
                continue;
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
              if (hasFactOrHypothesis(ctx, wItem.key))
                continue;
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
              if (hasFactOrHypothesis(ctx, wItem.key))
                continue;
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
                if (hasFactOrHypothesis(ctx, cityItem.key))
                  continue;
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
                  if (hasFactOrHypothesis(ctx, addrItem.key))
                    continue;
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
          if (!org)
            return proposals;
          const safeQuery = sanitizeEntityForEnrichment(org.display);
          if (!safeQuery)
            return proposals;
          const normQ = normalizeMatch(safeQuery);
          const hit = entries.find((e) => e.aliases.some((a) => {
            const na = normalizeMatch(a);
            return na === normQ || normQ.includes(na) || na.includes(normQ);
          }));
          if (!hit)
            return proposals;
          const hasExplicitOfficeLandmark = /(?:科学园|产业园|软件园|写字楼|办公|大厦|广场|大街|路\d)/.test(String(ctx.rawText || ""));
          if (!hasExplicitOfficeLandmark) {
            for (const addrItem of findItemsBySlot(ctx, "org.address")) {
              if (hasFactOrHypothesis(ctx, addrItem.key))
                continue;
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
            if (hasFactOrHypothesis(ctx, typeItem.key))
              continue;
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
      if (!rawTxt)
        return [];
      const items = (0, slicer_1.collectSchemaItems)(ctx.schema);
      const proposals = [];
      const seen = /* @__PURE__ */ new Set();
      const evIds = ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [];
      const srcSummary = ctx.latestEvidence?.summary || "\u53E3\u8FF0/\u6587\u672C";
      const SELF_CORRECTION_RE = /(?:不对|写错了|搞错了|看错了|念错了|换(?:成|我|回)?|改(?:成|为|回)|算了|不是|等等|一开始[\s\S]{0,20}现在|actually|wait\s+no|pushed\s+back|make\s+that|instead)/i;
      const hasSelfCorrection = SELF_CORRECTION_RE.test(rawTxt);
      const push = (key, value, reason) => {
        if (seen.has(key) || hasFactOrHypothesis(ctx, key))
          return;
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
          const clauseStart = Math.max(rawTxt.lastIndexOf("\uFF0C", mIdx), rawTxt.lastIndexOf(",", mIdx), rawTxt.lastIndexOf("\u3002", mIdx), rawTxt.lastIndexOf("\uFF1B", mIdx), rawTxt.lastIndexOf(";", mIdx), rawTxt.lastIndexOf("\n", mIdx));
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
          if (!matchedPhone)
            continue;
          const matchOffset = (m.index ?? 0) + m[0].indexOf(matchedPhone);
          const rawBefore = rawTxt.slice(Math.max(0, matchOffset - 18), matchOffset);
          const lastSep = Math.max(rawBefore.lastIndexOf("\uFF0C"), rawBefore.lastIndexOf(","), rawBefore.lastIndexOf("\u3002"), rawBefore.lastIndexOf("\uFF1B"), rawBefore.lastIndexOf(";"), rawBefore.lastIndexOf("\u3001"), rawBefore.lastIndexOf("\n"));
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
          const emgNameMatch = rawTxt.match(/(?:我老婆|我媳妇|我老公|我爱人|我配偶|我妈|我爸|我母亲|我父亲|紧急联系人|联系人)(?:可以)?(?:填|写|留|找|是|叫|为|：|:)?\s*([\u4e00-\u9fa5]{2,3}?)(?=(?:领证|登记|结婚|手机|电话|号码|的)|[，,。\s、；;]|$)/);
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
          const opts = (0, slicer_1.resolveSliceFieldOptions)(hItem, ctx.dictionaryBundle, ctx.runtimeFields?.[hItem.key]) || [];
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
            const addrPolicy = (0, slicer_1.classifyFieldPolicy)(aItem, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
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
                push(aItem.key, norm.normalized, norm.changed ? `\u539F\u8BDD\uFF1A\u201C${spokenAddr}\u201D \xB7 \u5DF2\u81EA\u52A8\u8865\u5168\u6807\u51C6\u7701\u5E02` : `\u539F\u8BDD\uFF1A\u201C${spokenAddr}\u201D`);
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
          const itPolicy = (0, slicer_1.classifyFieldPolicy)(it, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
            runtimeField: ctx.runtimeFields?.[it.key],
            policyResolver: ctx.policyResolver,
            schema: ctx.schema
          });
          if (itPolicy === "forbidden" || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key))
            continue;
          const combined = `${it.key} ${it.label || ""}`;
          if (/(ticket|票种)/i.test(combined)) {
            const kw = /(VIP|贵宾)/i.test(rawTxt) ? ["VIP", "\u8D35\u5BBE"] : /学生票/.test(rawTxt) ? ["\u5B66\u751F\u7968", "\u5B66\u751F"] : /标准票/.test(rawTxt) ? ["\u6807\u51C6\u7968", "\u6807\u51C6"] : null;
            if (kw) {
              const opt = matchOptionCode(it, kw);
              if (opt)
                push(it.key, opt.code, `\u539F\u8BDD\u63D0\u53CA\u300C${kw[0]}\u300D`);
            }
          } else if (/(score|nps|rating|评分|打分)/i.test(combined) && (it.type === "stepper" || it.type === "slider" || it.type === "rate" || it.type === "number")) {
            const m = rawTxt.match(/(?:给|打|评)\s*(\d{1,2})\s*分/);
            if (m?.[1]) {
              const num = Number(m[1]);
              if (Number.isFinite(num))
                push(it.key, num, `\u539F\u8BDD\uFF1A\u201C${m[0]}\u201D`);
            }
          }
        }
        const hasAdditiveCue = /(?:带\s*[一二两俩三四五六七八九十\d]+\s*(?:个|位|名)|另外|还有|加上|一起)/.test(rawTxt);
        const allCountMatches = [...rawTxt.matchAll(/(?:买|要|订)?\s*([一二两俩三四五六七八九十\d]+)\s*(张|位|名|个人|人)/g)];
        if (!hasAdditiveCue && allCountMatches.length === 1 && allCountMatches[0]?.[1]) {
          const num = (0, fastPath_1.parseSimpleNumber)(allCountMatches[0][1]);
          const unit = allCountMatches[0][2] || "";
          if (num !== null) {
            const isTicketUnit = unit === "\u5F20";
            const singleCountTargets = items.filter((it) => {
              if (it.type !== "stepper" && it.type !== "number")
                return false;
              const itPolicy = (0, slicer_1.classifyFieldPolicy)(it, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
                runtimeField: ctx.runtimeFields?.[it.key],
                policyResolver: ctx.policyResolver,
                schema: ctx.schema
              });
              if (itPolicy === "forbidden" || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key))
                return false;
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
        const totalNum = lastTotal?.[1] ? (0, fastPath_1.parseSimpleNumber)(lastTotal[1]) : null;
        const totalUnit = lastTotal?.[2] || "";
        if (totalNum !== null) {
          const isTicketUnit = totalUnit === "\u5F20";
          const candidateTargets = items.filter((it) => {
            if (it.type !== "stepper" && it.type !== "number")
              return false;
            const itPolicy = (0, slicer_1.classifyFieldPolicy)(it, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
              runtimeField: ctx.runtimeFields?.[it.key],
              policyResolver: ctx.policyResolver,
              schema: ctx.schema
            });
            if (itPolicy === "forbidden" || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key))
              return false;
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
      if (!org)
        return requests;
      const safeEntity = sanitizeEntityForEnrichment(org.display);
      if (!safeEntity)
        return requests;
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
        if (ctx.facts.has(addrItem.key))
          continue;
        const hyp = ctx.activeHypotheses.get(addrItem.key);
        if (!hyp || hyp.confidenceBand === "low")
          continue;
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
  }
});

// packages/form-intent-fill/dist/cognitive/enrichment.js
var require_enrichment = __commonJS({
  "packages/form-intent-fill/dist/cognitive/enrichment.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.stripHtmlFootnotes = stripHtmlFootnotes;
    exports2.classifyOrgTypeKeywords = classifyOrgTypeKeywords;
    exports2.createExternalEnrichmentProvider = createExternalEnrichmentProvider;
    var profileVault_1 = require_profileVault();
    var slicer_1 = require_slicer();
    var derivations_1 = require_derivations();
    function normalizeMatch(s) {
      return String(s || "").trim().toLowerCase().replace(/[\s（）()·/_\-—，,。]/g, "");
    }
    function matchOptionCode(item, keywords, ctx) {
      const opts = (0, slicer_1.resolveSliceFieldOptions)(item, ctx?.dictionaryBundle, ctx?.runtimeFields?.[item.key]);
      if (!opts || opts.length === 0)
        return null;
      for (const kw of keywords) {
        const nkw = normalizeMatch(kw);
        if (!nkw)
          continue;
        const exact = opts.find((o) => normalizeMatch(o.name) === nkw || o.code === kw);
        if (exact)
          return exact;
      }
      for (const kw of keywords) {
        const nkw = normalizeMatch(kw);
        if (nkw.length < 2)
          continue;
        const partial = opts.find((o) => {
          const no = normalizeMatch(o.name);
          return no.includes(nkw) || nkw.includes(no);
        });
        if (partial)
          return partial;
      }
      return null;
    }
    function stripHtmlFootnotes(raw) {
      return String(raw || "").replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "").replace(/<a\b[^>]*class=["'][^"']*sup[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, "").replace(/<[^>]+>/g, "").replace(/\[\d+(?:[-–]\d+)?\]/g, "").replace(/\s+/g, " ").trim();
    }
    function classifyOrgTypeKeywords(rawTypeText) {
      const txt = stripHtmlFootnotes(rawTypeText);
      if (!txt)
        return [];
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
    function findItemsBySlot(ctx, slot) {
      return (0, slicer_1.collectSchemaItems)(ctx.schema).filter((item) => {
        const policy = (0, slicer_1.classifyFieldPolicy)(item, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
          runtimeField: ctx.runtimeFields?.[item.key],
          policyResolver: ctx.policyResolver,
          schema: ctx.schema
        });
        if (policy === "forbidden")
          return false;
        return (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: ctx.policyResolver }) === slot;
      });
    }
    function hasFactOrHypothesis(ctx, key) {
      return ctx.facts.has(key) || ctx.activeHypotheses.has(key);
    }
    function getOrgEntityClaim(ctx) {
      for (const item of findItemsBySlot(ctx, "org.name")) {
        const claim = ctx.facts.get(item.key) || ctx.activeHypotheses.get(item.key);
        if (claim && !(0, slicer_1.isEmptyFieldValue)(claim.value)) {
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
            const cacheKey = normalizeMatch(safeEntity);
            const now = Date.now();
            const cached = cache.get(cacheKey);
            if (cached && cached.expiresAt > now)
              return cached.result;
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
                if (timerId && typeof timerId.unref === "function")
                  timerId.unref();
              });
              result = await Promise.race([
                Promise.resolve(options.lookup(safeEntity, ac?.signal)).catch(() => null),
                timeoutPromise
              ]);
            } finally {
              if (timerId !== void 0)
                clearTimeout(timerId);
            }
            if (result && (result.address || result.orgTypeKeywords && result.orgTypeKeywords.length > 0 || result.rawTypeText)) {
              cache.set(cacheKey, { expiresAt: now + cacheTtlMs, result });
            }
            return result;
          };
          const org = getOrgEntityClaim(ctx);
          if (org) {
            const needAddr = findItemsBySlot(ctx, "org.address").filter((i) => !hasFactOrHypothesis(ctx, i.key));
            const needType = findItemsBySlot(ctx, "org.type").filter((i) => !hasFactOrHypothesis(ctx, i.key));
            const safeEntity = (0, derivations_1.sanitizeEntityForEnrichment)(org.display);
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
                    const opt = matchOptionCode(typeItem, typeKeywords, ctx);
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
          const landmarkReqs = (0, derivations_1.buildLandmarkAddressEnrichmentRequests)(ctx);
          for (const req of landmarkReqs) {
            const res = await lookupCached(req.queryEntity);
            const rawResolved = res?.address ? stripHtmlFootnotes(res.address) : "";
            if (!rawResolved)
              continue;
            const origNorm = (0, derivations_1.normalizeChinaAddress)(req.queryEntity);
            const normResolved = (0, derivations_1.normalizeChinaAddress)(rawResolved);
            if (origNorm.city && normResolved.city && origNorm.city !== normResolved.city)
              continue;
            if (!normResolved.district && normResolved.normalized === req.queryEntity)
              continue;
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
  }
});

// packages/form-intent-fill/dist/planner.js
var require_planner = __commonJS({
  "packages/form-intent-fill/dist/planner.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.maskSensitiveValue = maskSensitiveValue;
    exports2.buildFillPlan = buildFillPlan;
    var slicer_1 = require_slicer();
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
      if ((0, slicer_1.isEmptyFieldValue)(value))
        return locale === "en-US" ? "Empty" : "\u672A\u586B\u5199";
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
      const opts = (0, slicer_1.extractStaticOptions)(item);
      if (opts) {
        if (Array.isArray(value)) {
          return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
        }
        const hit = opts.find((o) => o.code === String(value));
        if (hit)
          return hit.name;
      }
      const suffix = item.props?.suffix ? ` ${String(item.props.suffix)}` : "";
      return `${Array.isArray(value) ? value.join(", ") : String(value)}${suffix}`.trim();
    }
    function isItemFilled(item, value) {
      if (item.type === "agreement")
        return value === true || value === 1 || value === "1";
      return !(0, slicer_1.isEmptyFieldValue)(value);
    }
    function buildQuickChipsForItems(items, runtimeFields, locale) {
      const isEn = locale === "en-US";
      const groups = [];
      for (const item of items) {
        const f = runtimeFields[item.key];
        const curVal = f !== void 0 ? f.value : item.defaultValue;
        const opts = (0, slicer_1.extractStaticOptions)(item);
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
        const opts = (0, slicer_1.extractStaticOptions)(item);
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
      const allItems = (0, slicer_1.collectSchemaItems)(schema);
      const triggerTargets = /* @__PURE__ */ new Map();
      const triggeredBy = /* @__PURE__ */ new Map();
      for (const item of allItems) {
        for (const rel of item.relations || []) {
          if (rel && rel.target && rel.effect === "visible") {
            const tgt = String(rel.target);
            const list = triggerTargets.get(item.key) || [];
            if (!list.includes(tgt))
              list.push(tgt);
            triggerTargets.set(item.key, list);
            const rev = triggeredBy.get(tgt) || [];
            if (!rev.includes(item.key))
              rev.push(item.key);
            triggeredBy.set(tgt, rev);
          }
        }
      }
      const prunedFieldKeys = [];
      for (const [tgtKey] of triggeredBy.entries()) {
        const f = runtimeFields[tgtKey];
        const visible = typeof f?.visible === "boolean" ? f.visible : false;
        if (!visible)
          prunedFieldKeys.push(tgtKey);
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
          if (!visible || disabled)
            continue;
          const policy = (0, slicer_1.classifyFieldPolicy)(item, dictSet);
          if (policy === "forbidden") {
            signoffItems.push(item);
          } else {
            visibleCollectable.push(item);
            totalVisibleExtractable++;
          }
        }
        if (visibleCollectable.length === 0)
          continue;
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
            if (isUntouchedDefault)
              return true;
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
      if (activeIndex < 0)
        activeIndex = beats.length - 1;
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
        if (!visible)
          continue;
        const val = f?.value;
        if (!isItemFilled(item, val))
          continue;
        const policy = (0, slicer_1.classifyFieldPolicy)(item, dictSet);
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
          risk: (0, slicer_1.classifyFieldRisk)(item, critSet),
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
  }
});

// packages/form-intent-fill/dist/cognitive/session.js
var require_session = __commonJS({
  "packages/form-intent-fill/dist/cognitive/session.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.CognitiveIntakeSession = void 0;
    var planner_1 = require_planner();
    var profileVault_1 = require_profileVault();
    var slicer_1 = require_slicer();
    var derivations_1 = require_derivations();
    var EXPLICIT_HOUSING_TENURE_RE = /(?:租房|租住|合租|整租|长租|月租|按揭|房贷|贷款买房|月供|自有|全款|买房|买的房|自己买的|房产证|宿舍|亲属住房|亲戚家|父母家|住家里|家里住)/;
    var FABRICATION_INTENT_RE = /(?:随便编|瞎编|编一个|虚报|造假|伪造|随便填个?|先随便填|假数据|占位符|placeholder|make\s+up\s+a|fabricate|fake\s+(?:value|number|data))/i;
    function isFabricatedFieldRequest(item, coercedValue, rawText) {
      const txt = String(rawText || "").trim();
      if (!txt || !FABRICATION_INTENT_RE.test(txt))
        return false;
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
        if (!c || !FABRICATION_INTENT_RE.test(c))
          continue;
        const cLower = c.toLowerCase();
        if (keyLower.length >= 2 && cLower.includes(keyLower))
          return true;
        if (valLower.length >= 2 && cLower.includes(valLower))
          return true;
        if (numToken.length >= 2 && cLower.includes(numToken))
          return true;
        if (numToken.length === 1 && hasExactArabicToken(cLower, numToken, true))
          return true;
        for (const tok of expandedLabelTokens) {
          if (cLower.includes(tok))
            return true;
        }
      }
      return false;
    }
    function genId(prefix) {
      const rand = Math.random().toString(36).slice(2, 8);
      return `${prefix}_${Date.now().toString(36)}_${rand}`;
    }
    function isFilledForItem(item, value) {
      if (item.type === "agreement")
        return value === true || value === 1 || value === "1";
      return !(0, slicer_1.isEmptyFieldValue)(value);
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
      if (displayOverride && displayOverride.trim())
        return displayOverride.trim();
      if (!isFilledForItem(item, value))
        return "";
      if (item.type === "imageUpload" || item.type === "fileUpload") {
        if (Array.isArray(value) && value.length > 0) {
          const first = value[0];
          return first?.name ? `\u5DF2\u5173\u8054\uFF1A${first.name}` : `\u5DF2\u4E0A\u4F20 ${value.length} \u4EFD\u6750\u6599`;
        }
        return "\u5DF2\u4E0A\u4F20\u6750\u6599";
      }
      if (item.type === "agreement")
        return locale === "en-US" ? "Agreed" : "\u5DF2\u540C\u610F";
      if (item.type === "signature")
        return locale === "en-US" ? "Signed" : "\u5DF2\u7B7E\u540D";
      if (typeof value === "boolean")
        return value ? locale === "en-US" ? "Yes" : "\u662F" : locale === "en-US" ? "No" : "\u5426";
      const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
      if (opts) {
        if (Array.isArray(value)) {
          const isCodeArr = value.every((v) => typeof v === "string" || typeof v === "number");
          if (isCodeArr) {
            return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
          }
        } else if (typeof value === "string" || typeof value === "number") {
          const hit = opts.find((o) => o.code === String(value));
          if (hit)
            return hit.name;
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
        if (Array.isArray(rawVal) && rawVal.length > 0)
          return { ok: true, value: rawVal };
        return { ok: false };
      }
      if (item.type === "dateRange") {
        if (Array.isArray(rawVal) && rawVal.length === 2 && rawVal[0] && rawVal[1]) {
          return { ok: true, value: [String(rawVal[0]).trim(), String(rawVal[1]).trim()] };
        }
        if (typeof rawVal === "string") {
          const parts = rawVal.split(/\s*(?:至|~|到|—|–|to)\s*/i).map((s) => s.trim()).filter(Boolean);
          if (parts.length === 2)
            return { ok: true, value: parts };
        }
        return { ok: false };
      }
      if (item.type === "checkboxGroup") {
        const opts2 = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField) || [];
        const arr = Array.isArray(rawVal) ? rawVal : typeof rawVal === "string" ? rawVal.split(/[,，、\s]+/).filter(Boolean) : [];
        const mapped = arr.map((v) => {
          const s = String(v).trim();
          const hit = opts2.find((o) => o.code === s || o.name === s);
          return hit ? hit.code : opts2.length === 0 ? s : null;
        }).filter((x) => Boolean(x));
        return mapped.length > 0 ? { ok: true, value: [...new Set(mapped)] } : { ok: false };
      }
      if (item.type === "switch") {
        if (typeof rawVal === "boolean")
          return { ok: true, value: rawVal };
        if (rawVal === "true" || rawVal === "1" || rawVal === 1)
          return { ok: true, value: true };
        if (rawVal === "false" || rawVal === "0" || rawVal === 0)
          return { ok: true, value: false };
        return { ok: false };
      }
      if (item.type === "number" || item.type === "stepper" || item.type === "slider" || item.type === "rate") {
        const n = typeof rawVal === "number" ? rawVal : Number(String(rawVal ?? "").trim());
        if (!Number.isFinite(n))
          return { ok: false };
        const min = typeof item.props?.min === "number" ? item.props.min : -Infinity;
        const max = typeof item.props?.max === "number" ? item.props.max : Infinity;
        if (n < min || n > max)
          return { ok: false };
        return { ok: true, value: n };
      }
      const acceptsStructured = allowStructured || item.type === "address" || item.type === "address5" || item.type === "addressPinyin" || item.type === "cascader" || item.type === "search" || item.type === "task" || item.type === "signature" || item.valueType === "object" || item.valueType === "array";
      if (acceptsStructured && rawVal && typeof rawVal === "object") {
        if (Array.isArray(rawVal) ? rawVal.length > 0 : Object.keys(rawVal).length > 0) {
          return { ok: true, value: rawVal };
        }
        return { ok: false };
      }
      const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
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
        if (hit)
          return { ok: true, value: hit.code };
      }
      const str = typeof rawVal === "string" ? rawVal.trim() : typeof rawVal === "number" ? String(rawVal) : "";
      if (!str)
        return { ok: false };
      if (item.type === "idcard") {
        if (!/^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(str)) {
          return { ok: false };
        }
      }
      if (item.type === "bankCard") {
        const digits = str.replace(/\s+/g, "");
        if (!/^\d{13,19}$/.test(digits))
          return { ok: false };
        return { ok: true, value: digits };
      }
      let normalizedStr = str;
      if (item.type === "phone") {
        const compactPhone = str.replace(/[\s\-()（）]+/g, "");
        if (!/^(?:1[3-9]\d{9}|\+[1-9]\d{7,14})$/.test(compactPhone))
          return { ok: false };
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
            if (!new RegExp(r.regex).test(normalizedStr))
              return { ok: false };
          } catch {
          }
        }
      }
      return { ok: true, value: normalizedStr };
    }
    function extractContextQuote(rawText, needle) {
      const txt = String(rawText || "").trim();
      const n = String(needle || "").trim();
      if (!txt || !n)
        return void 0;
      const idx = txt.toLowerCase().indexOf(n.toLowerCase());
      if (idx < 0)
        return void 0;
      const punct = /[，,。；;！!？?\n]/;
      let start = idx;
      while (start > 0 && idx - start < 14 && !punct.test(txt[start - 1]))
        start--;
      let end = idx + n.length;
      while (end < txt.length && end - (idx + n.length) < 12 && !punct.test(txt[end]))
        end++;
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
      if (!sec)
        return null;
      if (/^\d+(?:\.\d+)?$/.test(sec))
        return Number(sec);
      const dotIdx = sec.indexOf("\u70B9");
      if (dotIdx > 0) {
        const intPart = parseZhSectionUnderWan(sec.slice(0, dotIdx));
        const fracChars = sec.slice(dotIdx + 1);
        if (intPart === null || !fracChars)
          return null;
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
          if (!sawDigitOrTen)
            return null;
          total += cur * 100;
          cur = 0;
          lastUnit = 100;
        } else if (ch === "\u5343" || ch === "\u4EDF") {
          if (!sawDigitOrTen)
            return null;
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
      if (!s)
        return [];
      if (/^[百佰千仟万亿]+$/.test(s))
        return [];
      const results = [];
      const yiIdx = s.indexOf("\u4EBF");
      const wanIdx = s.indexOf("\u4E07");
      if (yiIdx > 0) {
        const hi = parseZhSectionUnderWan(s.slice(0, yiIdx));
        if (hi === null)
          return [];
        const rest = s.slice(yiIdx + 1);
        let lo = 0;
        if (rest) {
          const sub = parseSpokenChineseChunk(rest);
          if (sub.length === 0)
            return [];
          lo = sub[0];
        }
        results.push(hi * 1e8 + lo);
        results.push(hi);
        return results;
      }
      if (wanIdx > 0) {
        const hi = parseZhSectionUnderWan(s.slice(0, wanIdx));
        if (hi === null)
          return [];
        const rest = s.slice(wanIdx + 1);
        let lo = 0;
        if (rest) {
          if (rest.length === 1 && ZH_DIGIT_VAL[rest] !== void 0 && ZH_DIGIT_VAL[rest] > 0) {
            lo = ZH_DIGIT_VAL[rest] * 1e3;
          } else if (/^[1-9]$/.test(rest)) {
            lo = Number(rest) * 1e3;
          } else {
            const parsedRest = parseZhSectionUnderWan(rest);
            if (parsedRest === null)
              return [];
            lo = parsedRest;
          }
        }
        const fullVal = hi * 1e4 + lo;
        results.push(fullVal);
        results.push(fullVal / 1e4);
        return results;
      }
      const v = parseZhSectionUnderWan(s);
      if (v !== null)
        results.push(v);
      return results;
    }
    function extractSpokenNumbers(cleaned) {
      const nums = [];
      const zhChunkRe = /[零〇一壹二两俩贰三叁四肆五伍六陆七柒八捌九玖十拾百佰千仟万亿点\d.]+/g;
      for (const m of cleaned.matchAll(zhChunkRe)) {
        const rawChunk = m[0].replace(/^\.+|\.+$/g, "");
        if (!rawChunk)
          continue;
        const idx = m.index ?? 0;
        if (/^[\d.]+$/.test(rawChunk))
          continue;
        if (rawChunk === "\u4E00" || rawChunk === "\u58F9") {
          const prevChar = idx > 0 ? cleaned[idx - 1] : "";
          if (/[不统唯单第]/.test(prevChar))
            continue;
          const after = cleaned.slice(idx + rawChunk.length, idx + rawChunk.length + 4);
          if (!/^\s*[个位名份张套人年个月天周次栋层元块万千百亿]/.test(after))
            continue;
        }
        for (const v of parseSpokenChineseChunk(rawChunk)) {
          if (Number.isFinite(v))
            nums.push(v);
        }
      }
      const enMatches = cleaned.toLowerCase().match(/\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million)(?:[\s-]+(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million))*\b/g);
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
          if (ok)
            nums.push(total + cur);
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
      if (hasExactArabicToken(cleaned, str, true))
        return true;
      if (num >= 1e4 && num % 1e3 === 0) {
        const wan = String(num / 1e4).replace(/\.0+$/, "");
        const wanEsc = wan.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`(?:^|\\D)${wanEsc}\\s*\u4E07`).test(cleaned))
          return true;
      }
      if (num >= 1e3 && num % 100 === 0) {
        const qian = String(num / 1e3).replace(/\.0+$/, "");
        const qianEsc = qian.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`(?:^|\\D)${qianEsc}\\s*\u5343`).test(cleaned))
          return true;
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
      if (!s)
        return s;
      if (!/(?:儿媳|弟媳|侄媳|外甥媳|孙媳)/.test(s) && /(?:媳妇|老婆|老公|爱人|太太|妻子|丈夫|配偶|伴侣)/.test(s)) {
        return "\u914D\u5076";
      }
      if (/^[爸妈爹娘]$/.test(s) || /(?:父亲|母亲|爸爸|妈妈|我爸|我妈|老爸|老妈|父母)/.test(s)) {
        return "\u7236\u6BCD";
      }
      if (/^[哥姐弟妹]$/.test(s) || /(?:哥哥|姐姐|弟弟|妹妹|我哥|我姐|我弟|我妹|兄长|兄弟|姐妹)/.test(s)) {
        return "\u5144\u5F1F\u59D0\u59B9";
      }
      if (/(?:儿子|女儿|子女)/.test(s))
        return "\u5B50\u5973";
      return s;
    }
    function hasLexicalGroundingInText(value, rawText) {
      const txt = String(rawText || "").trim();
      const val = String(value || "").trim();
      if (!txt || !val)
        return false;
      const normTxt = txt.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, "").toLowerCase();
      const normVal = val.replace(/[\s,，。；;！!？?：:()（）【】[\]·/\\-]+/g, "").toLowerCase();
      if (!normVal)
        return false;
      if (normTxt.includes(normVal))
        return true;
      const strippedAdmin = normVal.replace(/(?:特别行政区|自治区|自治州|[省市区县镇乡])$/, "");
      if (strippedAdmin.length >= 2 && normTxt.includes(strippedAdmin))
        return true;
      const segments = val.split(/[\s,，。；;：:、/\\()（）-]+/).map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(s) && !CORPORATE_BOILERPLATE_BIGRAMS.has(s));
      for (const seg of segments) {
        if (normTxt.includes(seg))
          return true;
      }
      const cjk = normVal.replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
      if (cjk.length >= 3) {
        let hits = 0;
        for (let i = 0; i <= cjk.length - 2; i++) {
          const gram = cjk.slice(i, i + 2);
          if (GENERIC_OPTION_STOP_SEGMENTS.has(gram) || CORPORATE_BOILERPLATE_BIGRAMS.has(gram))
            continue;
          if (normTxt.includes(gram))
            hits++;
        }
        if (hits >= 2)
          return true;
      }
      return false;
    }
    function hasSemanticCueForField(item, rawText) {
      const txt = String(rawText || "").trim();
      if (!txt)
        return false;
      if (item.type === "date" || item.type === "dateRange")
        return DATE_CUE_RE.test(txt);
      if (item.type === "number" || item.type === "stepper" || item.type === "slider" || item.type === "rate") {
        const cleaned = stripLongIdentifiers(txt).replace(IDIOMATIC_YI_RE, " ");
        return /\d/.test(cleaned) || extractSpokenNumbers(cleaned).length > 0;
      }
      const meta = `${item.key || ""} ${item.label || ""}`;
      if (/contact_?type|relation|关系/i.test(meta))
        return KINSHIP_OR_CONTACT_CUE_RE.test(txt);
      if (/bank|开户行|开户银行|发卡行/i.test(meta))
        return BANK_CUE_RE.test(txt);
      if (/job_?cat|industry|occupation|profession|行业|职业/i.test(meta))
        return INDUSTRY_OR_WORK_CUE_RE.test(txt);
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
      if (!BANK_OUTLET_FIELD_RE.test(meta))
        return false;
      return !BANK_OUTLET_CUE_RE.test(String(rawText || ""));
    }
    function isRefusedSovereignSignatureName(item, candidateValue, rawText, policyResolver) {
      if ((0, profileVault_1.inferSemanticSlot)(item, { policyResolver }) !== "person.name")
        return false;
      const txt = String(rawText || "").trim();
      const val = String(candidateValue || "").trim();
      if (!txt || !val || !DELEGATED_SIGNATURE_CLAUSE_RE.test(txt))
        return false;
      const valLower = val.toLowerCase();
      const clauses = txt.split(/[，,。；;！!？?\n]+/).filter((c) => c.trim().length > 0);
      const matchingClauses = clauses.filter((c) => c.toLowerCase().includes(valLower));
      if (matchingClauses.length === 0)
        return false;
      return matchingClauses.every((c) => DELEGATED_SIGNATURE_CLAUSE_RE.test(c));
    }
    function preserveCorporateLegalSuffix(valStr, rawText) {
      const val = String(valStr || "").trim();
      const txt = String(rawText || "");
      if (!val || !txt || val.length < 2)
        return val;
      const esc = val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const enMatch = txt.match(new RegExp(`(${esc}(?:,?\\s+(?:Inc\\.|LLC|L\\.L\\.C\\.|Ltd\\.|Limited|Corp\\.|Corporation|Co\\.?,?\\s*Ltd\\.?|GmbH|Pte\\.?\\s*Ltd\\.?|PLC)))`, "i"));
      if (enMatch?.[1] && enMatch[1].trim().length > val.length) {
        return enMatch[1].trim();
      }
      const zhMatch = txt.match(new RegExp(`(${esc}(?:\u6709\u9650\u8D23\u4EFB\u516C\u53F8|\u80A1\u4EFD\u6709\u9650\u516C\u53F8|\u6709\u9650\u516C\u53F8|\u96C6\u56E2\u80A1\u4EFD\u6709\u9650\u516C\u53F8|\u96C6\u56E2\u6709\u9650\u516C\u53F8))`));
      if (zhMatch?.[1] && zhMatch[1].trim().length > val.length) {
        return zhMatch[1].trim();
      }
      return val;
    }
    function isFreeTextTaxonomyOrStatusInput(item) {
      if (item.type !== "input")
        return false;
      const meta = `${item.key || ""} ${item.label || ""}`;
      return FREE_TEXT_TAXONOMY_OR_STATUS_RE.test(meta) && !EXCLUDED_STATUS_META_RE.test(meta);
    }
    function hasExplicitFieldKvPrefix(item, rawText) {
      const txt = String(rawText || "");
      if (!txt)
        return false;
      const cleanLabel = String(item.label || "").replace(/[（(][^）)]*[）)]/g, "").trim();
      if (cleanLabel.length >= 2) {
        const esc = cleanLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`${esc}\\s*[\uFF1A:]`, "i").test(txt))
          return true;
      }
      const meta = `${item.key || ""} ${item.label || ""}`;
      if (OPEN_OCCUPATION_INPUT_RE.test(meta)) {
        if (/(?:行业类别|行职业|所属行业|工作行业|行业|职业)\s*[：:]/.test(txt))
          return true;
      }
      if (/(?:(?:^|_)scope(?:$|_)|business_?scope|经营范围)/i.test(meta)) {
        if (/(?:经营范围|主营范围|主营业务)\s*[：:]/.test(txt))
          return true;
      }
      if (/(?:(?:biz|business|new|operat(?:ing|ion)?|ent|corp|reg)_?status|经营状态|登记状态)/i.test(meta)) {
        if (/(?:经营状态|营业状态|登记状态|企业状态)\s*[：:]/.test(txt))
          return true;
      }
      return false;
    }
    function isOpenOccupationInput(item) {
      if (item.type !== "input")
        return false;
      const meta = `${item.key || ""} ${item.label || ""}`;
      return OPEN_OCCUPATION_INPUT_RE.test(meta);
    }
    function isRoleTitleWithoutIndustry(valStr) {
      const val = String(valStr || "").trim();
      if (!val)
        return false;
      return ROLE_TITLE_PHRASE_RE.test(val) && !INDUSTRY_DOMAIN_NOUN_RE.test(val);
    }
    function hasStaticOptionList(item, dictionaryBundle, runtimeField) {
      if (item.type !== "select" && item.type !== "radioGroup" && item.type !== "cascader" && item.type !== "checkboxGroup") {
        return false;
      }
      const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
      return Boolean(opts && opts.length > 0);
    }
    function isEmergencyContactSelfAppropriated(item, candidateValue, rawText, selfNameFactValue, policyResolver) {
      if ((0, profileVault_1.inferSemanticSlot)(item, { policyResolver }) !== "emergency.name")
        return false;
      const txt = String(rawText || "").trim();
      const val = String(candidateValue || "").trim();
      if (!txt || !val)
        return false;
      const hasContactCue = EXPLICIT_EMERGENCY_CONTEXT_RE.test(txt);
      if (!hasContactCue)
        return true;
      if (selfNameFactValue && val.toLowerCase() === selfNameFactValue.trim().toLowerCase() && !/(?:联系人|紧急).{0,6}本人/.test(txt)) {
        return true;
      }
      const escVal = val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const selfNamePattern = new RegExp(`(?:\u6211\u53EB|\u672C\u4EBA(?:\u53EB|\u662F|\u59D3\u540D)?|\u6211\u7684\u540D(?:\u5B57)?(?:\u662F|\u53EB)?|\u7B7E\u4E0A(?:\u6211\u7684)?\u540D(?:\u5B57)?|\u66FF\u6211\u7B7E|\u4EE3\u7B7E|my\\s+name\\s+is|sign\\s+(?:my\\s+name|as))\\s*[\uFF1A:\u300C\u201C"']?${escVal}`, "i");
      if (selfNamePattern.test(txt)) {
        const clauses = txt.split(/[，,。；;！!？?\n]+/);
        const hasContactClauseWithName = clauses.some((clause) => EXPLICIT_EMERGENCY_CONTEXT_RE.test(clause) && clause.toLowerCase().includes(val.toLowerCase()));
        if (!hasContactClauseWithName)
          return true;
      }
      return false;
    }
    function classifyUngroundedOptionDemotion(item, rawText, dictionaryBundle, runtimeField) {
      if (item.type === "switch")
        return "medium";
      if (item.type === "select" || item.type === "radioGroup" || item.type === "cascader" || item.type === "checkboxGroup") {
        const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
        if (!opts || opts.length === 0)
          return "drop";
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
      if (!txt)
        return { grounded: true, quote: providedQuote };
      const rawProvidedQuote = typeof providedQuote === "string" ? providedQuote.trim() : "";
      const verifiedProvidedQuote = rawProvidedQuote.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(rawProvidedQuote.toLowerCase()) && txt.toLowerCase().includes(rawProvidedQuote.toLowerCase()) ? rawProvidedQuote : void 0;
      const opts = (0, slicer_1.resolveSliceFieldOptions)(item, dictionaryBundle, runtimeField);
      if ((item.type === "select" || item.type === "radioGroup" || item.type === "cascader") && opts && opts.length > 0) {
        const hit = opts.find((o) => o.code === String(coercedValue));
        if (!hit)
          return { grounded: false };
        const candidates = [hit.name];
        for (const seg of hit.name.split(/[/／、和及与\s（）()]+/)) {
          if (seg.length >= 2 && !GENERIC_OPTION_STOP_SEGMENTS.has(seg.toLowerCase())) {
            candidates.push(seg);
          }
        }
        if (hit.name.includes("\u672C\u79D1"))
          candidates.push("\u672C\u79D1");
        if (hit.name.includes("\u4E13\u79D1"))
          candidates.push("\u5927\u4E13", "\u4E13\u79D1");
        if (hit.name.includes("\u7814\u7A76\u751F"))
          candidates.push("\u7814\u7A76\u751F", "\u7855\u58EB", "\u535A\u58EB");
        if (/VIP/i.test(hit.name))
          candidates.push("VIP");
        if (/标准票/.test(hit.name))
          candidates.push("\u6807\u51C6\u7968");
        if (/学生/.test(hit.name))
          candidates.push("\u5B66\u751F\u7968", "\u5B66\u751F");
        if (/开发工程师/.test(hit.name))
          candidates.push("\u5F00\u53D1\u5DE5\u7A0B\u5E08", "\u5F00\u53D1", "\u5DE5\u7A0B\u5E08");
        if (/组队/.test(hit.name))
          candidates.push("\u7EC4\u961F");
        if (/个人参赛/.test(hit.name))
          candidates.push("\u4E2A\u4EBA\u53C2\u8D5B", "\u4E00\u4E2A\u4EBA", "\u5355\u72EC");
        for (const c of candidates) {
          const q = extractContextQuote(txt, c);
          if (q)
            return { grounded: true, quote: verifiedProvidedQuote || q };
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
          if (verifiedProvidedQuote)
            return { grounded: true, quote: verifiedProvidedQuote };
          return { grounded: false };
        }
      }
      if (item.type === "date" || item.type === "dateRange") {
        const cleanedDateTxt = stripLongIdentifiers(txt);
        const vals = Array.isArray(coercedValue) ? coercedValue.map(String) : [String(coercedValue ?? "")];
        const anyDateGrounded = vals.some((v) => {
          const s = v.trim();
          if (!s)
            return false;
          if (txt.includes(s))
            return true;
          const m = s.match(/^(\d{4})(?:[-/.](\d{1,2}))?(?:[-/.](\d{1,2}))?/);
          if (m) {
            const [, y, mo, da] = m;
            if (hasExactArabicToken(cleanedDateTxt, y, false))
              return true;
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
        if (verifiedProvidedQuote)
          return { grounded: true, quote: verifiedProvidedQuote };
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
          if (verifiedProvidedQuote)
            return { grounded: true, quote: verifiedProvidedQuote };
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
          if (verifiedProvidedQuote)
            return { grounded: true, quote: verifiedProvidedQuote };
          return { grounded: false };
        }
        const q = extractContextQuote(txt, valStr);
        if (q)
          return { grounded: true, quote: verifiedProvidedQuote || q };
        const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
        if (Array.isArray(dictOpts)) {
          const dh = dictOpts.find((o) => o.code === valStr);
          if (dh) {
            for (const alias of [dh.name, ...dh.aliases || []]) {
              const dq = extractContextQuote(txt, alias);
              if (dq)
                return { grounded: true, quote: verifiedProvidedQuote || dq };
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
      if (!s)
        return null;
      if (s === "value === true" || s === "!!value" || s === "Boolean(value)" || s === "bool(value)") {
        return triggerValue === "0" ? false : Boolean(triggerValue);
      }
      if (s === "value === false" || s === "!value" || s === "!Boolean(value)" || s === "!bool(value)") {
        return triggerValue === "0" ? true : !triggerValue;
      }
      const eq = s.match(/^value\s*===?\s*['"]([^'"]+)['"]$/);
      if (eq)
        return String(triggerValue ?? "") === eq[1];
      const neqAnd = s.match(/^value\s*!==?\s*['"]([^'"]+)['"]\s*&&\s*!!value$/);
      if (neqAnd)
        return Boolean(triggerValue) && String(triggerValue) !== neqAnd[1];
      const neq = s.match(/^value\s*!==?\s*['"]([^'"]+)['"]$/);
      if (neq)
        return String(triggerValue ?? "") !== neq[1];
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
              if (r === "extractable" || r === "mention_only" || r === "forbidden")
                return r;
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
              if (r === "CRITICAL" || r === "NORMAL")
                return r;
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
        for (const item of (0, slicer_1.collectSchemaItems)(this.schema)) {
          this.itemsByKey.set(item.key, item);
        }
        const pluginDerivations = plugins.flatMap((p) => p.derivationProviders || []);
        const baseProviders = options.derivationProviders || [
          (0, derivations_1.createDeterministicDerivationProvider)(),
          (0, derivations_1.createSemanticCorrelationProvider)(),
          (0, derivations_1.createLocalEntityEnrichmentProvider)()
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
        return (0, slicer_1.classifyFieldPolicy)(item, /* @__PURE__ */ new Set(), this.dictionaryBundle, {
          runtimeField: this.getEffectiveRuntimeField(item.key),
          policyResolver: this.policyResolver,
          schema: this.schema
        });
      }
      getEffectiveOptions(item) {
        return (0, slicer_1.resolveSliceFieldOptions)(item, this.dictionaryBundle, this.getEffectiveRuntimeField(item.key));
      }
      getRuntimeValuesSnapshot() {
        const out = {};
        for (const [k, f] of Object.entries(this.core.fields || {})) {
          if (f && !(0, slicer_1.isEmptyFieldValue)(f.value))
            out[k] = f.value;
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
        if (this.optionsProviders.length === 0)
          return refreshed;
        const runtimeValues = this.getRuntimeValuesSnapshot();
        const keysToCheck = targetKeys && targetKeys.length > 0 ? targetKeys : [...this.itemsByKey.keys()].filter((k) => this.shadowVisibleKeys.has(k));
        for (const key of keysToCheck) {
          const item = this.itemsByKey.get(key);
          if (!item)
            continue;
          const existingOpts = this.getEffectiveOptions(item);
          for (const provider of this.optionsProviders) {
            const supports = typeof provider.supports === "function" ? provider.supports(item) : (item.type === "select" || item.type === "radioGroup" || item.type === "checkboxGroup" || item.type === "cascader") && (!existingOpts || existingOpts.length === 0);
            if (!supports)
              continue;
            const deps = typeof provider.dependsOn === "function" ? provider.dependsOn(item) : [];
            const depSnapshot = deps.map((dk) => [dk, runtimeValues[dk] ?? null]);
            if (!targetKeys && deps.length === 0 && existingOpts && existingOpts.length > 0)
              continue;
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
                  if (timerId && typeof timerId.unref === "function")
                    timerId.unref();
                });
                opts = await Promise.race([
                  Promise.resolve(provider.resolveOptions({
                    item,
                    key,
                    schema: this.schema,
                    runtimeValues,
                    core: this.core,
                    signal: ac?.signal
                  })).catch(() => null),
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
                if (timerId !== void 0)
                  clearTimeout(timerId);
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
        if (this.optionsProviders.length === 0 || changedKeys.length === 0)
          return;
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
        if (this.entityResolvers.length === 0)
          return;
        const entries = Object.entries(mentions || {}).filter(([, v]) => Boolean(String(v ?? "").trim()));
        if (entries.length === 0)
          return;
        const runtimeValues = this.getRuntimeValuesSnapshot();
        for (const [key, rawVal] of entries) {
          if (this.revision !== expectedRevision)
            return;
          if (this.facts.has(key) || this.conflicts.has(key))
            continue;
          const item = this.itemsByKey.get(key);
          if (!item || this.getEffectivePolicy(item) === "forbidden")
            continue;
          const matchingResolvers = this.entityResolvers.filter((r) => {
            try {
              return r.supports(item);
            } catch {
              return false;
            }
          });
          if (matchingResolvers.length === 0)
            continue;
          const rawMention = String(rawVal).trim();
          const sanitizedQuery = (0, derivations_1.sanitizeEntityForEnrichment)(rawMention);
          if (!sanitizedQuery)
            continue;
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
                  if (timerId && typeof timerId.unref === "function")
                    timerId.unref();
                });
                const res = await Promise.race([
                  Promise.resolve(resolver.resolve({
                    item,
                    key,
                    rawMention,
                    sanitizedQuery,
                    schema: this.schema,
                    runtimeValues,
                    core: this.core,
                    locale: this.locale,
                    signal: ac?.signal
                  })).catch(() => []),
                  timeoutPromise
                ]);
                if (Array.isArray(res) && res.length > 0) {
                  candidates = res;
                  this.entityTtlCache.set(cacheKey, { expiresAt: now + ttlMs, candidates });
                }
              } finally {
                if (timerId !== void 0)
                  clearTimeout(timerId);
              }
            }
            if (this.revision !== expectedRevision)
              return;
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
              this.applyDerivationProposal({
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
              }, ev);
              break;
            }
          }
        }
      }
      isArtifactUploadBindable(item, proposal) {
        return (item.type === "imageUpload" || item.type === "fileUpload") && proposal.tier === "VERIFIED_FACT" && proposal.derivationKind === "deterministic_rule" && Array.isArray(proposal.value);
      }
      buildFieldClaim(args) {
        const displayValue = formatClaimDisplay(args.item, args.value, this.locale, this.dictionaryBundle, this.getEffectiveRuntimeField(args.item.key), args.displayValueOverride);
        const { isPii, masked } = (0, planner_1.maskSensitiveValue)(args.item, displayValue);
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
          if (vis)
            visible.add(k);
          if (f && !(0, slicer_1.isEmptyFieldValue)(f.value))
            combinedValues.set(k, f.value);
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
                if (evalRes === true)
                  visible.add(rel.target);
                else if (evalRes === false && !this.facts.has(rel.target))
                  visible.delete(rel.target);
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
            if (f && f.visible !== false)
              next.add(k);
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
            value: !(0, slicer_1.isEmptyFieldValue)(base.value) ? base.value : h && h.status === "active" && h.confidenceBand !== "low" ? h.value : base.value,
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
        if ((0, derivations_1.isDormitoryOrTenureOnlyAddress)(rawAddrStr)) {
          return "partial";
        }
        const norm = (0, derivations_1.normalizeChinaAddress)(rawAddrStr);
        if ((0, derivations_1.isDormitoryOrTenureOnlyAddress)(norm.raw) || (0, derivations_1.isDormitoryOrTenureOnlyAddress)(norm.normalized)) {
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
          this.applyDerivationProposal({
            key: item.key,
            value: norm.normalized,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "deterministic_rule",
            sourceEvidenceIds: [ev.evidenceId],
            sourceSummary: "\u7701\u5E02\u533A\u5730\u5740\u89E3\u6790",
            reason: norm.granularity === "landmark" ? norm.district ? `\u5DF2\u6309\u300C${norm.raw}\u300D\u8865\u5168\u6807\u51C6\u7701\u5E02\u533A\uFF0C\u8BF7\u786E\u8BA4\u6216\u8865\u5145\u697C\u680B\u95E8\u724C` : `\u5DF2\u6309\u300C${norm.raw}\u300D\u8865\u5168\u7701\u5E02\u524D\u7F00\uFF0C\u6B63\u5728\u68C0\u7D22\u6240\u5C5E\u533A\u53BF\u2026` : `\u5DF2\u6309\u300C${norm.raw}\u300D\u89E3\u6790\u6807\u51C6\u5730\u5740\uFF0C\u8BF7\u786E\u8BA4\u884C\u653F\u533A\u5212`,
            confidenceBand: options?.forceHypothesis ? "medium" : norm.district ? "high" : "medium"
          }, ev);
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
        if (!item)
          return null;
        const runtimeField = this.getEffectiveRuntimeField(args.key);
        const policy = this.getEffectivePolicy(item);
        if (policy === "forbidden" && !args.allowArtifactUpload && !args.allowSovereignCompletion && !args.allowManualDirectEdit) {
          return null;
        }
        const bypassCoercion = args.allowSovereignCompletion || args.derivationKind === "sovereign_action" || args.allowManualDirectEdit && (item.type === "agreement" || item.type === "signature");
        const coerced = bypassCoercion ? { ok: true, value: args.value } : coerceValueForItem(item, args.value, this.dictionaryBundle, runtimeField, Boolean(args.allowStructured || args.derivationKind === "entity_enrichment"));
        if (!coerced.ok)
          return null;
        const existing = this.facts.get(args.key);
        const isSame = existing && JSON.stringify(existing.value) === JSON.stringify(coerced.value);
        if (isSame)
          return existing;
        if (existing && !args.allowOverwriteWithoutConflict && !existing.sourceEvidenceIds.includes(args.evidence.evidenceId)) {
          const altA = {
            value: existing.value,
            displayValue: existing.displayValue,
            sourceHint: existing.sourceSummary,
            evidenceId: existing.sourceEvidenceIds[0]
          };
          const newDisplay = formatClaimDisplay(item, coerced.value, this.locale, this.dictionaryBundle, runtimeField, args.displayValueOverride);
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
        if (!item)
          return false;
        const runtimeField = this.getEffectiveRuntimeField(prop.key);
        const policy = this.getEffectivePolicy(item);
        const isArtifactBind = this.isArtifactUploadBindable(item, prop);
        if (policy === "forbidden" && !isArtifactBind)
          return false;
        if (this.facts.has(prop.key) || this.conflicts.has(prop.key))
          return false;
        if (!this.shadowVisibleKeys.has(prop.key) && !isArtifactBind)
          return false;
        const coerced = coerceValueForItem(item, prop.value, this.dictionaryBundle, runtimeField, prop.derivationKind === "entity_enrichment");
        if (!coerced.ok)
          return false;
        if ((0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver }) === "org.name" && (0, derivations_1.isGenericOrDescriptiveOrgName)(String(coerced.value ?? ""))) {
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
          if (rank[existingH.confidenceBand] >= rank[prop.confidenceBand])
            return false;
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
        if (activeProviders.length === 0)
          return;
        for (let depth = 0; depth < 2; depth++) {
          await this.refreshShadowVisibility();
          const specFields = this.buildSpeculativeRuntimeFields();
          const slice = (0, slicer_1.buildActiveContextSlice)(this.schema, specFields, {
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
                if (timerId && typeof timerId.unref === "function")
                  timerId.unref();
              });
              const proposals = await Promise.race([runPromise, timeoutPromise]).finally(() => {
                if (timerId !== void 0)
                  clearTimeout(timerId);
              });
              if (expectedRevision !== void 0 && expectedRevision !== this.revision)
                return;
              for (const prop of proposals || []) {
                if (this.applyDerivationProposal(prop, latestEvidence, rawText))
                  progressed = true;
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
        if (item.required)
          return false;
        if ((0, slicer_1.isEmptyFieldValue)(item.defaultValue))
          return false;
        const label = String(item.label || "").trim();
        if (!label)
          return false;
        for (const other of this.itemsByKey.values()) {
          if (other.key === item.key)
            continue;
          if (String(other.label || "").trim() !== label)
            continue;
          if (!other.required)
            continue;
          if (!this.shadowVisibleKeys.has(other.key))
            continue;
          if ((0, slicer_1.isEmptyFieldValue)(other.defaultValue))
            return true;
        }
        return false;
      }
      hasMatchedSiblingDutyField(pendingPatch, pendingInferred) {
        for (const other of this.itemsByKey.values()) {
          if (other.type !== "select" && other.type !== "radioGroup")
            continue;
          const meta = `${other.key || ""} ${other.label || ""}`;
          if (!SIBLING_DUTY_OR_TITLE_RE.test(meta))
            continue;
          if (this.facts.has(other.key) || this.hypotheses.has(other.key))
            return true;
          const runtimeField = this.getEffectiveRuntimeField(other.key);
          if (pendingPatch && other.key in pendingPatch) {
            if (coerceValueForItem(other, pendingPatch[other.key], this.dictionaryBundle, runtimeField).ok)
              return true;
          }
          if (pendingInferred && other.key in pendingInferred) {
            if (coerceValueForItem(other, pendingInferred[other.key]?.value, this.dictionaryBundle, runtimeField).ok)
              return true;
          }
        }
        return false;
      }
      isDuplicateSubstringOfVerifiedFactMention(item, mentionStr, rawText) {
        if (item.type !== "search" && item.type !== "address" && item.type !== "address5" && item.type !== "addressPinyin") {
          return false;
        }
        const meta = `${item.key || ""} ${item.label || ""}`;
        if (DETAIL_ADDRESS_FIELD_RE.test(meta))
          return false;
        const val = String(mentionStr || "").trim();
        const txt = String(rawText || "");
        if (!val || !txt)
          return false;
        const labelClean = String(item.label || "").replace(/[（(][^）)]*[）)\s:：]/g, "").trim();
        if (labelClean.length >= 2 && txt.toLowerCase().includes(labelClean.toLowerCase())) {
          return false;
        }
        const tailStem = labelClean.replace(/^(?:身份证|公司|单位|居住|常住)/, "");
        if (tailStem.length >= 4 && txt.toLowerCase().includes(tailStem.toLowerCase())) {
          return false;
        }
        const normCity = (0, derivations_1.normalizeChinaAddress)(val).city;
        const valLower = val.toLowerCase();
        for (const fact of this.facts.values()) {
          if (fact.key === item.key)
            continue;
          const factItem = this.itemsByKey.get(fact.key);
          if (factItem && (factItem.type === "address" || factItem.type === "address5" || factItem.type === "addressPinyin" || (0, profileVault_1.inferSemanticSlot)(factItem, { policyResolver: this.policyResolver }) === "person.address")) {
            continue;
          }
          const factStr = String(fact.value ?? "").trim();
          if (!factStr)
            continue;
          const factLower = factStr.toLowerCase();
          if (factStr.length >= val.length && factLower.includes(valLower))
            return true;
          if (normCity && factStr.startsWith(normCity))
            return true;
        }
        return false;
      }
      captureProfileVault() {
        if (!this.profileVault)
          return;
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
        if (input.text)
          this.lastRawText = `${this.lastRawText ? `${this.lastRawText}
` : ""}${input.text.trim()}`;
        const startRevision = ++this.revision;
        await this.refreshShadowVisibility();
        if (this.optionsProviders.length > 0) {
          await this.refreshRemoteOptions();
          if (this.revision !== startRevision)
            return this.computeSurfaceDirective();
        }
        const initialShadowVisible = new Set(this.shadowVisibleKeys);
        let specFields = this.buildSpeculativeRuntimeFields();
        let slice = (0, slicer_1.buildActiveContextSlice)(this.schema, specFields, {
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
          for (const prop of (0, derivations_1.extractVerbatimWave0Facts)(wave0Ctx)) {
            const propItem = this.itemsByKey.get(prop.key);
            if (propItem && isFabricatedFieldRequest(propItem, prop.value, input.text))
              continue;
            this.applyDerivationProposal(prop, ev, input.text);
          }
          const spokenAddrMention = (0, derivations_1.extractSpokenAddressMention)(input.text.trim());
          if (spokenAddrMention) {
            const normAddr = (0, derivations_1.normalizeChinaAddress)(spokenAddrMention);
            if (normAddr.needsStreetDetail) {
              for (const it of this.itemsByKey.values()) {
                if ((0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === "person.address" && !this.facts.has(it.key)) {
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
            activeSlice: (0, slicer_1.buildActiveContextSlice)(this.schema, specFieldsWave0Pass2, {
              locale: this.locale,
              dictionaryBundle: this.dictionaryBundle,
              policyResolver: this.policyResolver,
              riskResolver: this.riskResolver
            }),
            runtimeFields: specFieldsWave0Pass2,
            depth: 1
          };
          for (const prop of (0, derivations_1.extractVerbatimWave0Facts)(wave0Ctx2)) {
            const propItem = this.itemsByKey.get(prop.key);
            if (propItem && isFabricatedFieldRequest(propItem, prop.value, input.text))
              continue;
            this.applyDerivationProposal(prop, ev, input.text);
          }
          await this.runDerivationWave(["deterministic", "semantic_correlation"], ev, input.text, startRevision);
          await this.refreshShadowVisibility();
          this.syncFactsToCoreTwoPass();
          if (this.revision !== startRevision)
            return this.computeSurfaceDirective();
          input.onProgress?.({
            stage: "wave0",
            directive: this.computeSurfaceDirective(),
            elapsedMs: Date.now() - tStart
          });
          for (const k of this.shadowVisibleKeys)
            initialShadowVisible.add(k);
          specFields = this.buildSpeculativeRuntimeFields();
          const refreshedSlice = (0, slicer_1.buildActiveContextSlice)(this.schema, specFields, {
            locale: this.locale,
            dictionaryBundle: this.dictionaryBundle,
            policyResolver: this.policyResolver,
            riskResolver: this.riskResolver
          });
          const isCorrection = /(?:改|换|不对|不是|其实|更正|修正|重填|错了)/.test(input.text);
          if (!isCorrection) {
            const hasOrgName = [...this.facts.keys(), ...this.hypotheses.keys()].some((k) => {
              const it = this.itemsByKey.get(k);
              return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === "org.name");
            });
            const hasFourDigitYear = /(?:19|20)\d{2}/.test(input.text);
            const shouldKeepForLlm = (key) => {
              if (this.facts.has(key))
                return false;
              const it = this.itemsByKey.get(key);
              if (!it)
                return false;
              const slot = (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver });
              if (hasOrgName && (slot === "org.address" || slot === "org.type"))
                return false;
              if (slot === "person.workStartYear" && !hasFourDigitYear)
                return false;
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
            if (this.revision !== startRevision)
              return;
            const item = this.itemsByKey.get(k);
            if (!item || this.getEffectivePolicy(item) === "forbidden")
              return;
            const runtimeField = this.getEffectiveRuntimeField(k);
            const coerced = coerceValueForItem(item, v, this.dictionaryBundle, runtimeField);
            if (!coerced.ok)
              return;
            const slotStream = (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver });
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
            if (slotStream === "org.name" && (0, derivations_1.isGenericOrDescriptiveOrgName)(valStr)) {
              return;
            }
            if (isRefusedSovereignSignatureName(item, valStr, input.text || "", this.policyResolver)) {
              return;
            }
            const selfNameFactForStream = [...this.facts.values()].find((c) => {
              const it = this.itemsByKey.get(c.key);
              return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === "person.name");
            });
            if (isEmergencyContactSelfAppropriated(item, valStr, input.text || "", selfNameFactForStream ? String(selfNameFactForStream.value ?? "") : void 0, this.policyResolver)) {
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
              updated = this.applyDerivationProposal({
                key: k,
                value: effectiveStreamVal,
                tier: "DERIVED_HYPOTHESIS",
                derivationKind: "semantic_inference",
                sourceEvidenceIds: [ev.evidenceId],
                sourceSummary: "\u8BED\u5883\u63A8\u6F14",
                reason: grounding.quote ? `\u539F\u8BDD\u6458\u8981\uFF1A\u201C${grounding.quote}\u201D` : `\u6765\u81EA${ev.summary}`,
                confidenceBand: "medium"
              }, ev);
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
                updated = this.applyDerivationProposal({
                  key: k,
                  value: effectiveStreamVal,
                  tier: "DERIVED_HYPOTHESIS",
                  derivationKind: "semantic_inference",
                  sourceEvidenceIds: [ev.evidenceId],
                  sourceSummary: "\u8BED\u5883\u63A8\u6F14",
                  reason: `\u6839\u636E\u53E3\u8FF0\u4E0A\u4E0B\u6587\u63A8\u6D4B\u4E3A\u300C${formatClaimDisplay(item, effectiveStreamVal, this.locale, this.dictionaryBundle, runtimeField)}\u300D`,
                  confidenceBand: demoteBand
                }, ev);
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
        if (this.revision !== startRevision)
          return this.computeSurfaceDirective();
        const allEntries = Object.entries(extractedPatch).filter(([k]) => !streamedKeys.has(k));
        const deferred = [];
        const demotedModelGuesses = [];
        const shouldCheckTextGrounding = !input.patch && (input.kind === "utterance" || input.kind === "document_text") && Boolean(input.text?.trim());
        const tryApply = (k, v, allowDefer, extraQuotes) => {
          const item = this.itemsByKey.get(k);
          if (!item || this.getEffectivePolicy(item) === "forbidden")
            return;
          const f = this.core.fields[k];
          const isVis = this.shadowVisibleKeys.has(k) || (f ? f.visible !== false : item.visible !== false);
          if (!isVis) {
            if (allowDefer)
              deferred.push([k, v]);
            return;
          }
          const dKind = input.kind === "image" ? "document_ocr" : input.kind === "tool_lookup" ? "entity_enrichment" : input.kind === "profile_vault" ? "profile_recall" : input.patch ? "agent_patch" : "direct_input";
          if (input.kind === "tool_lookup") {
            this.applyDerivationProposal({
              key: k,
              value: v,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "entity_enrichment",
              sourceEvidenceIds: [ev.evidenceId],
              sourceSummary: ev.summary,
              reason: `\u6765\u81EA${ev.summary}`,
              confidenceBand: "medium"
            }, ev);
            return;
          }
          const runtimeField = this.getEffectiveRuntimeField(k);
          const coerced = coerceValueForItem(item, v, this.dictionaryBundle, runtimeField);
          if (!coerced.ok)
            return;
          const itemSlot = (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver });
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
            if (itemSlot === "org.name" && (0, derivations_1.isGenericOrDescriptiveOrgName)(valStr)) {
              return;
            }
            if (isRefusedSovereignSignatureName(item, valStr, input.text || "", this.policyResolver)) {
              return;
            }
            const selfNameFact = [...this.facts.values()].find((c) => {
              const it = this.itemsByKey.get(c.key);
              return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === "person.name");
            });
            if (isEmergencyContactSelfAppropriated(item, valStr, input.text || "", selfNameFact ? String(selfNameFact.value ?? "") : void 0, this.policyResolver)) {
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
        for (const [k, v] of allEntries)
          tryApply(k, v, true);
        await this.refreshShadowVisibility();
        for (const [k, v] of deferred)
          tryApply(k, v, false);
        const pendingEntityMentions = {};
        for (const [k, v] of Object.entries(extractedMentions)) {
          if (streamedKeys.has(k) || this.facts.has(k) || this.conflicts.has(k))
            continue;
          const item = this.itemsByKey.get(k);
          if (!item || this.getEffectivePolicy(item) === "forbidden")
            continue;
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
            if (!mentionStr)
              continue;
            if (shouldCheckTextGrounding && isFabricatedFieldRequest(item, mentionStr, input.text)) {
              continue;
            }
            mentionVal = mentionStr;
          } else {
            const coerced = coerceValueForItem(item, v, this.dictionaryBundle, this.getEffectiveRuntimeField(k));
            if (!coerced.ok)
              continue;
            if (shouldCheckTextGrounding && isFabricatedFieldRequest(item, coerced.value, input.text)) {
              continue;
            }
            mentionStr = String(coerced.value ?? "").trim();
            if (!mentionStr)
              continue;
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
          if (!hasEntityResolver && (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver }) === "person.address") {
            this.handleExtractedPersonAddress(item, mentionStr, ev, input.text, { forceHypothesis: true });
            continue;
          }
          const normalizedMentionVal = (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: this.policyResolver }) === "emergency.relation" ? normalizeEmergencyRelationMention(mentionStr) : mentionVal;
          this.applyDerivationProposal({
            key: k,
            value: normalizedMentionVal,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "direct_input",
            sourceEvidenceIds: [ev.evidenceId],
            sourceSummary: ev.summary,
            reason: `\u539F\u8BDD\u6682\u5B58\uFF1A\u201C${mentionStr.slice(0, 40)}\u201D`,
            confidenceBand: "low"
          }, ev);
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
            const infSlot = (0, profileVault_1.inferSemanticSlot)(infItem, { policyResolver: this.policyResolver });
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
              return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === "person.name");
            });
            if (isEmergencyContactSelfAppropriated(infItem, infValStr, input.text || "", selfNameFactInf ? String(selfNameFactInf.value ?? "") : void 0, this.policyResolver)) {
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
          const ok = this.applyDerivationProposal({
            key: k,
            value: effectiveInfVal,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "semantic_inference",
            sourceEvidenceIds: [ev.evidenceId],
            sourceSummary: "\u8BED\u5883\u63A8\u6F14",
            reason: inf.reason || "\u6839\u636E\u53E3\u8FF0\u8BED\u5883\u63A8\u6D4B\uFF0C\u8BF7\u786E\u8BA4",
            confidenceBand: effectiveConfidence
          }, ev);
          if (!ok && !this.shadowVisibleKeys.has(k)) {
            deferredInferred.push([k, { ...inf, value: effectiveInfVal }]);
          }
        }
        for (const g of demotedModelGuesses) {
          if (!this.facts.has(g.key) && !this.hypotheses.has(g.key)) {
            this.applyDerivationProposal({
              key: g.key,
              value: g.value,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              sourceEvidenceIds: [ev.evidenceId],
              sourceSummary: "\u8BED\u5883\u63A8\u6F14",
              reason: g.reason,
              confidenceBand: g.confidence
            }, ev);
          }
        }
        await this.refreshShadowVisibility();
        for (const [k, inf] of deferredInferred) {
          if (!this.facts.has(k) && !this.conflicts.has(k) && this.shadowVisibleKeys.has(k)) {
            this.applyDerivationProposal({
              key: k,
              value: inf.value,
              tier: "DERIVED_HYPOTHESIS",
              derivationKind: "semantic_inference",
              sourceEvidenceIds: [ev.evidenceId],
              sourceSummary: "\u8BED\u5883\u63A8\u6F14",
              reason: inf.reason || "\u6839\u636E\u53E3\u8FF0\u8BED\u5883\u63A8\u6D4B\uFF0C\u8BF7\u786E\u8BA4",
              confidenceBand: inf.confidence || "medium"
            }, ev);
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
            return Boolean(it && (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver }) === "org.name");
          });
          const hasFourDigitYear = /(?:19|20)\d{2}/.test(input.text);
          const newlyRevealed = [...this.shadowVisibleKeys].filter((k) => {
            if (initialShadowVisible.has(k))
              return false;
            if (this.facts.has(k) || this.conflicts.has(k) || this.hypotheses.has(k))
              return false;
            const it = this.itemsByKey.get(k);
            if (!it || this.getEffectivePolicy(it) === "forbidden")
              return false;
            const slot = (0, profileVault_1.inferSemanticSlot)(it, { policyResolver: this.policyResolver });
            if (hasOrgName && (slot === "org.address" || slot === "org.type"))
              return false;
            if (slot === "person.workStartYear" && !hasFourDigitYear)
              return false;
            return true;
          });
          if (newlyRevealed.length > 0) {
            const revealedSet = new Set(newlyRevealed);
            const specFields2 = this.buildSpeculativeRuntimeFields();
            const fullSlice2 = (0, slicer_1.buildActiveContextSlice)(this.schema, specFields2, {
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
                if (this.revision !== startRevision)
                  return this.computeSurfaceDirective();
                let pass2Applied = false;
                for (const [k, v] of Object.entries(res2.patch || {})) {
                  if (!revealedSet.has(k))
                    continue;
                  tryApply(k, v, false);
                  pass2Applied = true;
                }
                for (const [k, v] of Object.entries(res2.mentions || {})) {
                  if (!revealedSet.has(k))
                    continue;
                  const mItem = this.itemsByKey.get(k);
                  const normalizedV = mItem && (0, profileVault_1.inferSemanticSlot)(mItem, { policyResolver: this.policyResolver }) === "emergency.relation" ? normalizeEmergencyRelationMention(String(v ?? "")) : v;
                  tryApply(k, normalizedV, false);
                  pass2Applied = true;
                }
                for (const [k, inf] of Object.entries(res2.inferred || {})) {
                  if (!revealedSet.has(k))
                    continue;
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
                    const infSlot2 = (0, profileVault_1.inferSemanticSlot)(infItem, { policyResolver: this.policyResolver });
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
                  const applied = this.applyDerivationProposal({
                    key: k,
                    value: pass2Val,
                    tier: "DERIVED_HYPOTHESIS",
                    derivationKind: "semantic_inference",
                    sourceEvidenceIds: [ev.evidenceId],
                    sourceSummary: "\u8BED\u5883\u63A8\u6F14",
                    reason: inf.reason || "\u6839\u636E\u53E3\u8FF0\u8BED\u5883\u63A8\u6D4B\uFF0C\u8BF7\u786E\u8BA4",
                    confidenceBand: pass2Confidence
                  }, ev);
                  if (applied)
                    pass2Applied = true;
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
        if (!this.profileVault)
          return { appliedCount: 0, directive: this.computeSurfaceDirective() };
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
        if (!item)
          return this.computeSurfaceDirective();
        this.revision++;
        const ev = {
          evidenceId: genId("ev"),
          kind: "manual_edit",
          actorId: "user",
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          summary: "\u672C\u4EBA\u586B\u5199"
        };
        this.evidenceList.push(ev);
        const isClearing = (0, slicer_1.isEmptyFieldValue)(value) || item.type === "agreement" && !value;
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
        if (targetKeys.length === 0)
          return this.computeSurfaceDirective();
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
          if (!h || h.status !== "active")
            continue;
          const item = this.itemsByKey.get(k);
          if (!item)
            continue;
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
              if (sideKey === k || (0, slicer_1.isEmptyFieldValue)(sideVal))
                continue;
              const sideItem = this.itemsByKey.get(sideKey);
              if (!sideItem || this.getEffectivePolicy(sideItem) === "forbidden")
                continue;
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
              if (appliedSide)
                changedKeys.push(sideKey);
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
        if (!h || h.status !== "active")
          return this.computeSurfaceDirective();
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
        if (!item)
          return this.computeSurfaceDirective();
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
        if (applied)
          changedKeys.push(key);
        if (options?.sideEffects && typeof options.sideEffects === "object") {
          for (const [sideKey, sideVal] of Object.entries(options.sideEffects)) {
            if (sideKey === key || (0, slicer_1.isEmptyFieldValue)(sideVal))
              continue;
            const sideItem = this.itemsByKey.get(sideKey);
            if (!sideItem || this.getEffectivePolicy(sideItem) === "forbidden")
              continue;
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
            if (sideClaim)
              changedKeys.push(sideKey);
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
        for (const k of keys)
          this.hypotheses.delete(k);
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
        if (!conflict || !item)
          return this.computeSurfaceDirective();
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
        if (!grant)
          return null;
        const fields = [];
        for (const key of grant.allowedKeys) {
          const item = this.itemsByKey.get(key);
          if (!item || this.getEffectivePolicy(item) === "forbidden")
            continue;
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
          if ((0, slicer_1.isEmptyFieldValue)(v))
            continue;
          const claim = this.applyVerifiedFact({
            key: k,
            value: v,
            derivationKind: "delegated_handoff",
            evidence: ev,
            reason: `\u7531\u534F\u4F5C\u4EBA\u300C${actor}\u300D\u5B9A\u5411\u8865\u586B`
          });
          if (claim)
            appliedKeys.push(k);
          else
            rejectedKeys.push(k);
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
        if (idx < 0 || this.activeHandoffs[idx].status !== "open")
          return false;
        this.activeHandoffs[idx] = { ...this.activeHandoffs[idx], status: "revoked" };
        return true;
      }
      pruneHiddenHypotheses() {
        for (const k of [...this.hypotheses.keys()]) {
          if (!this.shadowVisibleKeys.has(k))
            this.hypotheses.delete(k);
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
        if (!syncResult.ok)
          return syncResult;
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
        const allItems = (0, slicer_1.collectSchemaItems)(this.schema);
        const verifiedClaims = [...this.facts.values()].filter((c) => !this.conflicts.has(c.key) && (this.shadowVisibleKeys.has(c.key) || c.derivationKind === "deterministic_rule"));
        const pendingHypotheses = [...this.hypotheses.values()].filter((h) => h.status === "active" && h.confidenceBand !== "low" && this.shadowVisibleKeys.has(h.key));
        const weakSuggestions = [...this.hypotheses.values()].filter((h) => h.status === "active" && h.confidenceBand === "low" && this.shadowVisibleKeys.has(h.key));
        const conflicts = [...this.conflicts.values()];
        const missingExceptions = [];
        const validationErrors = [];
        const sovereignActions = [];
        let totalRequired = 0;
        let filledRequired = 0;
        for (const item of allItems) {
          if (!this.shadowVisibleKeys.has(item.key))
            continue;
          const f = this.core.fields[item.key] || {};
          const required = Boolean(f.required ?? item.required);
          const policy = this.getEffectivePolicy(item);
          const itemOptions = this.getEffectiveOptions(item) || null;
          const fact = this.facts.get(item.key);
          const hypo = pendingHypotheses.find((h) => h.key === item.key);
          const currentVal = fact ? fact.value : f.value;
          const hasSatisfied = Boolean(fact) || isFilledForItem(item, currentVal);
          let itemRuleErr = "";
          if (!(0, slicer_1.isEmptyFieldValue)(currentVal) && typeof currentVal !== "object" && Array.isArray(item.rules)) {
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
            if (hasSatisfied && !effectiveErr && !this.conflicts.has(item.key))
              filledRequired++;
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
        const topicHints = (this.schema.groups || []).filter((g) => Boolean(g.title) && (g.items || []).some((i) => this.getEffectivePolicy(i) !== "forbidden")).map((g) => String(g.title));
        if (topicHints.length === 0) {
          const topLabels = allItems.filter((i) => this.shadowVisibleKeys.has(i.key) && this.getEffectivePolicy(i) !== "forbidden").slice(0, 4).map((i) => i.label || i.key);
          topicHints.push(...topLabels);
        }
        const hasEvidenceDocUpload = allItems.some((i) => i.type === "fileUpload" || i.type === "imageUpload" && (i.required === true || /(license|营业执照|resume|简历|cert|证件|id_?card|invoice|发票|contract|合同|card|名片)/i.test(`${i.key} ${i.label || ""}`)));
        const suggestedArtifacts = [];
        if (allItems.some((i) => /license|营业执照/i.test(`${i.key} ${i.label || ""}`)))
          suggestedArtifacts.push("\u8425\u4E1A\u6267\u7167\u7167\u7247");
        if (allItems.some((i) => /resume|简历/i.test(`${i.key} ${i.label || ""}`)))
          suggestedArtifacts.push("\u7B80\u5386\u6587\u4EF6\u6216\u622A\u56FE");
        if (allItems.some((i) => /company|单位|企业/i.test(`${i.key} ${i.label || ""}`)))
          suggestedArtifacts.push("\u540D\u7247\u6216\u4E00\u6BB5\u5DE5\u4F5C\u7B80\u4ECB");
        if (suggestedArtifacts.length === 0)
          suggestedArtifacts.push("\u4E00\u6BB5\u53E3\u8FF0\u3001\u5FAE\u4FE1\u6587\u5B57\u6216\u76F8\u5173\u622A\u56FE");
        const nonSovereignVisibleCount = allItems.filter((i) => this.shadowVisibleKeys.has(i.key) && this.getEffectivePolicy(i) !== "forbidden").length;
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
          activeSlice: (0, slicer_1.buildActiveContextSlice)(this.schema, specFields, {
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
          ...(0, derivations_1.buildEnrichmentRequests)(enrCtx),
          ...(0, derivations_1.buildLandmarkAddressEnrichmentRequests)(enrCtx)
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
    exports2.CognitiveIntakeSession = CognitiveIntakeSession;
  }
});

// packages/form-intent-fill/dist/cognitive/bridge.js
var require_bridge = __commonJS({
  "packages/form-intent-fill/dist/cognitive/bridge.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createFormCoreIntakeBridge = createFormCoreIntakeBridge;
    var session_1 = require_session();
    function projectFieldOverlays(session, directive) {
      const overlays = {};
      const verifiedByKey = new Map(directive.verifiedClaims.map((c) => [c.key, c]));
      const hypoByKey = new Map([...directive.pendingHypotheses, ...directive.weakSuggestions].map((h) => [h.key, h]));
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
      const session = sessionOrOptions instanceof session_1.CognitiveIntakeSession ? sessionOrOptions : new session_1.CognitiveIntakeSession(sessionOrOptions);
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
        if (disposed || internalWriteDepth > 0)
          return;
        const key = typeof payload?.key === "string" ? payload.key : "";
        if (!key)
          return;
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
          const dir = await withInternalWrite(() => session.ingestEvidence({
            kind: options?.kind || "utterance",
            text,
            summary: options?.summary,
            fastWave0: options?.fastWave0,
            runEntityEnrichmentInline: options?.runEntityEnrichmentInline
          }));
          return emit(dir);
        },
        async ingestImage(imageBase64, options) {
          const dir = await withInternalWrite(() => session.ingestEvidence({
            kind: "image",
            imageBase64,
            text: options?.hintText,
            imageOptions: options?.imageOptions,
            attachmentRef: options?.attachmentRef,
            summary: options?.summary,
            runEntityEnrichmentInline: options?.runEntityEnrichmentInline
          }));
          return emit(dir);
        },
        async confirmField(key, choiceIndexOrValue) {
          const dir = await withInternalWrite(() => choiceIndexOrValue !== void 0 ? session.confirmHypothesisAlternative(key, choiceIndexOrValue) : session.confirmHypotheses([key]));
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
  }
});

// packages/form-intent-fill/dist/cognitive/index.js
var require_cognitive = __commonJS({
  "packages/form-intent-fill/dist/cognitive/index.js"(exports2) {
    "use strict";
    var __createBinding = exports2 && exports2.__createBinding || (Object.create ? function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      var desc = Object.getOwnPropertyDescriptor(m, k);
      if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function() {
          return m[k];
        } };
      }
      Object.defineProperty(o, k2, desc);
    } : function(o, m, k, k2) {
      if (k2 === void 0) k2 = k;
      o[k2] = m[k];
    });
    var __exportStar = exports2 && exports2.__exportStar || function(m, exports3) {
      for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports3, p)) __createBinding(exports3, m, p);
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    __exportStar(require_types3(), exports2);
    __exportStar(require_derivations(), exports2);
    __exportStar(require_enrichment(), exports2);
    __exportStar(require_session(), exports2);
    __exportStar(require_bridge(), exports2);
  }
});

// packages/form-intent-fill/dist/mcpEnrichmentClient.js
var require_mcpEnrichmentClient = __commonJS({
  "packages/form-intent-fill/dist/mcpEnrichmentClient.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.createStdioMcpEntityLookup = createStdioMcpEntityLookup;
    exports2.createAmapPoiLookup = createAmapPoiLookup;
    exports2.createPublicEntityLookup = createPublicEntityLookup;
    exports2.createConfiguredEnrichmentLookup = createConfiguredEnrichmentLookup;
    var node_child_process_1 = require("node:child_process");
    var derivations_1 = require_derivations();
    var enrichment_1 = require_enrichment();
    function extractAddressAndTypeFromText(text) {
      const clean = (0, enrichment_1.stripHtmlFootnotes)(text);
      if (!clean)
        return {};
      let address;
      try {
        const parsed = JSON.parse(clean);
        const obj = Array.isArray(parsed) ? parsed[0] : parsed?.pois?.[0] || parsed?.results?.[0] || parsed?.data || parsed;
        if (obj && typeof obj === "object") {
          const addrCand = obj.address || obj.formatted_address || obj.headquarters || obj.location_address || [obj.pname || obj.province, obj.cityname || obj.city, obj.adname || obj.district, obj.address].filter(Boolean).join("");
          if (typeof addrCand === "string" && addrCand.trim().length >= 2)
            address = addrCand.trim();
          const typeText = [obj.orgType, obj.companyType, obj.enterprise_type, obj.type, obj.category, obj.description].filter(Boolean).join(" ");
          const kws = (0, enrichment_1.classifyOrgTypeKeywords)(typeText);
          if (address || kws.length > 0)
            return { address, orgTypeKeywords: kws };
        }
      } catch {
      }
      const addrMatch = clean.match(/(?:地址|总部地点|注册地址|位于|所在地)[：:\s]*([^\n。；;]{4,48})/);
      if (addrMatch) {
        address = addrMatch[1].trim();
      } else {
        const geoMatch = clean.match(/((?:北京|上海|天津|重庆)市?[^\n，,。；;]{2,28}|[^\s，,。；;]{2,6}省[^\s，,。；;]{2,6}市[^\n，,。；;]{2,28})/);
        if (geoMatch)
          address = geoMatch[1].trim();
      }
      const orgTypeKeywords = (0, enrichment_1.classifyOrgTypeKeywords)(clean);
      return { address, orgTypeKeywords };
    }
    function createStdioMcpEntityLookup(config) {
      const timeoutMs = config.timeoutMs ?? 2800;
      const sourceLabel = config.sourceLabel || "\u5916\u90E8\u5730\u56FE/\u4F01\u4E1A\u670D\u52A1\u68C0\u7D22";
      return async (rawEntity, signal) => {
        const safeEntity = (0, derivations_1.sanitizeEntityForEnrichment)(rawEntity);
        if (!safeEntity)
          return null;
        return new Promise((resolve) => {
          let settled = false;
          let buf = "";
          let nextId = 1;
          const pending = /* @__PURE__ */ new Map();
          const child = (0, node_child_process_1.spawn)(config.command, config.args || [], {
            env: { ...process.env, ...config.env || {} },
            stdio: ["pipe", "pipe", "pipe"]
          });
          const finish = (val) => {
            if (settled)
              return;
            settled = true;
            clearTimeout(timer);
            try {
              child.kill();
            } catch {
            }
            resolve(val);
          };
          const timer = setTimeout(() => finish(null), timeoutMs);
          if (typeof timer.unref === "function")
            timer.unref();
          if (signal) {
            if (signal.aborted)
              return finish(null);
            signal.addEventListener("abort", () => finish(null), { once: true });
          }
          child.on("error", () => finish(null));
          child.on("exit", () => {
            if (!settled)
              finish(null);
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
              if (!line)
                continue;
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
              if (!initResp || initResp.error)
                return finish(null);
              await sendRpc("notifications/initialized", void 0, true);
              let chosenTool = config.toolName;
              let chosenArg = config.argName;
              if (!chosenTool) {
                const listResp = await sendRpc("tools/list", {});
                const tools = listResp?.result?.tools || [];
                const preferred = tools.find((t) => /(search|poi|place|company|entity|enterprise|geo|lookup)/i.test(String(t.name || ""))) || tools[0];
                if (!preferred)
                  return finish(null);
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
              if (!combinedText)
                return finish(null);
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
        const safeEntity = (0, derivations_1.sanitizeEntityForEnrichment)(rawEntity);
        if (!safeEntity || !options.apiKey)
          return null;
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), timeoutMs);
        if (typeof timer.unref === "function")
          timer.unref();
        if (signal)
          signal.addEventListener("abort", () => ac.abort(), { once: true });
        try {
          const url = `https://restapi.amap.com/v3/place/text?key=${encodeURIComponent(options.apiKey)}&keywords=${encodeURIComponent(safeEntity)}&offset=3&page=1`;
          const res = await fetch(url, { signal: ac.signal });
          if (!res.ok)
            return null;
          const json = await res.json();
          const poi = Array.isArray(json?.pois) ? json.pois[0] : null;
          if (!poi)
            return null;
          const parts = [poi.pname, poi.cityname, poi.adname, typeof poi.address === "string" ? poi.address : ""].filter((x) => typeof x === "string" && x.trim() && x !== "[]");
          const deduped = parts.reduce((acc, p) => {
            if (!acc.some((prev) => prev.includes(p)))
              acc.push(p);
            return acc;
          }, []);
          const address = deduped.join("");
          if (!address)
            return null;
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
      return (0, enrichment_1.stripHtmlFootnotes)(joined).replace(/(?:[、,，；;]\s*)+$/, "").split(/[；;]/)[0].trim();
    }
    function createPublicEntityLookup(options = {}) {
      const timeoutMs = options.timeoutMs ?? 2600;
      return async (rawEntity, signal) => {
        const safeEntity = (0, derivations_1.sanitizeEntityForEnrichment)(rawEntity);
        if (!safeEntity)
          return null;
        const ac = new AbortController();
        const timer = setTimeout(() => ac.abort(), timeoutMs);
        if (typeof timer.unref === "function")
          timer.unref();
        if (signal)
          signal.addEventListener("abort", () => ac.abort(), { once: true });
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
            if (cleaned.length >= 2 && cleaned.length <= 48)
              address = cleaned;
          }
          const abstractText = (0, enrichment_1.stripHtmlFootnotes)(`${baikeRes?.desc || ""} ${baikeRes?.abstract || ""}`);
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
                address = (0, derivations_1.normalizeChinaAddress)(`${city}${dist && dist !== city ? dist : ""}`).normalized;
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
                address = (0, derivations_1.normalizeChinaAddress)(`${city}${dist !== city ? dist : ""}${poiName}`).normalized;
                break;
              }
            }
          }
          const typeCard = cards.find((c) => /(公司类型|企业类型|公司性质|单位性质|组织形式)/.test(String(c?.name || "")));
          if (typeCard)
            rawTypeText = cleanBaikeCardValue(typeCard.value);
          if (!rawTypeText)
            rawTypeText = abstractText;
          const orgTypeKeywords = (0, enrichment_1.classifyOrgTypeKeywords)(`${rawTypeText} ${abstractText}`);
          if (!address && orgTypeKeywords.length === 0)
            return null;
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
      if (!clean)
        return null;
      const parts = clean.split(/\s+/).filter(Boolean);
      if (parts.length === 0)
        return null;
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
          if (signal?.aborted)
            break;
          const res = await fn(safeEntity, signal).catch(() => null);
          if (!res)
            continue;
          if (!merged) {
            merged = { ...res };
          } else {
            if (!merged.address && res.address)
              merged.address = res.address;
            if ((!merged.orgTypeKeywords || merged.orgTypeKeywords.length === 0) && res.orgTypeKeywords?.length) {
              merged.orgTypeKeywords = res.orgTypeKeywords;
            }
          }
          if (merged.address && merged.orgTypeKeywords && merged.orgTypeKeywords.length > 0)
            break;
        }
        return merged;
      };
    }
  }
});

// packages/form-intent-fill/dist/dictionaries.js
var require_dictionaries = __commonJS({
  "packages/form-intent-fill/dist/dictionaries.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.DictionaryMatcher = void 0;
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
        if (!this.fields.includes(key))
          this.fields.push(key);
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
        if (!this.fields.includes(key))
          return null;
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
    exports2.DictionaryMatcher = DictionaryMatcher;
  }
});

// packages/form-intent-fill/dist/session.js
var require_session2 = __commonJS({
  "packages/form-intent-fill/dist/session.js"(exports2) {
    "use strict";
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.IntentFillSession = void 0;
    var dictionaries_1 = require_dictionaries();
    var fastPath_1 = require_fastPath();
    var planner_1 = require_planner();
    var slicer_1 = require_slicer();
    function formatDisplayValue(item, value, locale) {
      if ((0, slicer_1.isEmptyFieldValue)(value))
        return locale === "en-US" ? "Empty" : "\u672A\u586B\u5199";
      if (typeof value === "boolean") {
        return value ? locale === "en-US" ? "Yes" : "\u662F" : locale === "en-US" ? "No" : "\u5426";
      }
      const opts = (0, slicer_1.extractStaticOptions)(item);
      if (opts) {
        if (Array.isArray(value)) {
          return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
        }
        const hit = opts.find((o) => o.code === String(value));
        if (hit)
          return hit.name;
      }
      return Array.isArray(value) ? value.join(", ") : String(value);
    }
    function coerceAndValidateValue(item, rawValue) {
      const opts = (0, slicer_1.extractStaticOptions)(item);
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
        if (typeof rawValue === "boolean")
          return { ok: true, value: rawValue };
        if (rawValue === "true" || rawValue === "Y" || rawValue === 1)
          return { ok: true, value: true };
        if (rawValue === "false" || rawValue === "N" || rawValue === 0)
          return { ok: true, value: false };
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
        if (!str2)
          return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u4E0D\u80FD\u4E3A\u7A7A\u3002` };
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
        const items = (0, slicer_1.collectSchemaItems)(this.schema);
        const mentionKeys = [...this.dictionaryFieldSet];
        for (const item of items) {
          this.itemsByKey.set(item.key, item);
          if (this.classifyItemPolicy(item) === "mention_only") {
            mentionKeys.push(item.key);
          }
        }
        this.dictionaries = new dictionaries_1.DictionaryMatcher(mentionKeys);
      }
      classifyItemPolicy(item) {
        return (0, slicer_1.classifyFieldPolicy)(item, this.dictionaryFieldSet, null, {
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
          if (st.status === "resolved" && st.label)
            dictionaryLabelMap.set(st.key, st.label);
        }
        return (0, planner_1.buildFillPlan)(this.schema, this.core.fields, {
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
        return (0, slicer_1.buildActiveContextSlice)(this.schema, this.core.fields, {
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
            if (!isWritable)
              continue;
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
          if (!progressed)
            break;
        }
        if (applied.length > 0) {
          this.recentlyUpdatedKeys = new Set(applied.map((a) => a.key));
          this.revision++;
        }
        return applied;
      }
      rejectPending(keys) {
        const targetKeys = keys && keys.length ? keys : [...this.pendingMap.keys()];
        for (const k of targetKeys)
          this.pendingMap.delete(k);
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
        const fast = this.enableFastPath ? (0, fastPath_1.tryFastPathExtract)(clean, planBefore.activeBeat, slice) : { matched: false, patch: {}, mentions: {} };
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
          throw new Error(this.locale === "en-US" ? `Current model adapter (${this.adapter.name}) does not support image extraction.` : `\u5F53\u524D\u6A21\u578B\u9002\u914D\u5668\uFF08${this.adapter.name}\uFF09\u4E0D\u652F\u6301\u56FE\u7247\u8BC6\u522B\u62BD\u69FD\u3002`);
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
          if (sameAsPrev)
            return;
          const risk = (0, slicer_1.classifyFieldRisk)(item, this.criticalFieldSet);
          const isUntouchedDefault = !this.touchedKeys.has(key) && item.defaultValue !== void 0 && JSON.stringify(prevValue) === JSON.stringify(item.defaultValue);
          const isOverwrite = !(0, slicer_1.isEmptyFieldValue)(prevValue) && !sameAsPrev && !isUntouchedDefault;
          let confirmReason = null;
          if (this.mode === "preview")
            confirmReason = "PREVIEW_MODE";
          else if (this.protectOverwrite && isOverwrite)
            confirmReason = "OVERWRITE_EXISTING";
          else if (this.reviewCritical && risk === "CRITICAL")
            confirmReason = "CRITICAL_FIELD";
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
        for (const [k, v] of entries)
          processEntry(k, v, true);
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
                  risk: (0, slicer_1.classifyFieldRisk)(item, this.criticalFieldSet),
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
          if (!visible)
            continue;
          const required = Boolean(f?.required ?? item.required);
          const value = f?.value;
          const policy = this.classifyItemPolicy(item);
          const isFilled = item.type === "agreement" ? value === true || value === 1 || value === "1" : !(0, slicer_1.isEmptyFieldValue)(value);
          if (required) {
            totalRequiredCount++;
            if (isFilled)
              filledRequiredCount++;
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
          if (f && f.visible !== false)
            set.add(k);
        }
        return set;
      }
    };
    exports2.IntentFillSession = IntentFillSession;
  }
});

// packages/form-intent-fill/dist/intakeManager.js
var require_intakeManager = __commonJS({
  "packages/form-intent-fill/dist/intakeManager.js"(exports2) {
    "use strict";
    var __importDefault = exports2 && exports2.__importDefault || function(mod) {
      return mod && mod.__esModule ? mod : { "default": mod };
    };
    Object.defineProperty(exports2, "__esModule", { value: true });
    exports2.intakeStart = intakeStart;
    exports2.intakeSubmitTurn = intakeSubmitTurn;
    exports2.intakeConfirm = intakeConfirm;
    exports2.intakeStatus = intakeStatus;
    exports2.intakeEnrich = intakeEnrich;
    exports2.intakeHandoff = intakeHandoff;
    exports2.intakeFinalize = intakeFinalize;
    exports2.loadIntakeRecordRaw = loadIntakeRecordRaw;
    exports2.saveIntakeRecordRaw = saveIntakeRecordRaw;
    var node_crypto_1 = __importDefault(require("node:crypto"));
    var node_fs_1 = __importDefault(require("node:fs"));
    var node_os_1 = __importDefault(require("node:os"));
    var node_path_1 = __importDefault(require("node:path"));
    var adapters_1 = require_adapters();
    var cognitive_1 = require_cognitive();
    var mcpEnrichmentClient_1 = require_mcpEnrichmentClient();
    var session_1 = require_session2();
    var slicer_1 = require_slicer();
    function resolveFormCoreCtor() {
      try {
        const mod2 = require_dist();
        if (mod2 && mod2.FormCore)
          return mod2.FormCore;
      } catch {
      }
      const mod = require(node_path_1.default.resolve(__dirname, "../../../dist/index.js"));
      return mod.FormCore;
    }
    var DEFAULT_SESSION_TTL_MS = 24 * 60 * 60 * 1e3;
    function resolveSessionTtlMs() {
      const raw = Number(process.env.FORM_SCHEMA_AGENT_SESSION_TTL_MS);
      return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_SESSION_TTL_MS;
    }
    function resolveSessionsDir(dataDir) {
      const base = node_path_1.default.resolve(dataDir || process.env.FORM_SCHEMA_AGENT_DATA_DIR || node_path_1.default.join(node_os_1.default.homedir(), ".form-schema-agent"));
      const dir = node_path_1.default.join(base, "intake-sessions");
      node_fs_1.default.mkdirSync(dir, { recursive: true, mode: 448 });
      try {
        node_fs_1.default.chmodSync(dir, 448);
      } catch {
      }
      return dir;
    }
    function purgeExpiredSessions(dir, ttlMs = resolveSessionTtlMs()) {
      try {
        const cutoff = Date.now() - ttlMs;
        for (const name of node_fs_1.default.readdirSync(dir)) {
          if (!name.endsWith(".json"))
            continue;
          const full = node_path_1.default.join(dir, name);
          try {
            const st = node_fs_1.default.statSync(full);
            if (st.isFile() && st.mtimeMs < cutoff) {
              node_fs_1.default.unlinkSync(full);
            }
          } catch {
          }
        }
      } catch {
      }
    }
    function sessionFilePath(sessionId, dataDir) {
      const safeId = String(sessionId || "").replace(/[^a-zA-Z0-9_-]/g, "");
      if (!safeId)
        throw Object.assign(new Error("\u65E0\u6548\u7684 intake sessionId"), { code: "INVALID_ARGUMENT" });
      return node_path_1.default.join(resolveSessionsDir(dataDir), `${safeId}.json`);
    }
    function writeJsonAtomic(filePath, payload) {
      const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
      node_fs_1.default.writeFileSync(tmp, JSON.stringify(payload, null, 2) + "\n", { encoding: "utf8", mode: 384 });
      try {
        node_fs_1.default.chmodSync(tmp, 384);
      } catch {
      }
      node_fs_1.default.renameSync(tmp, filePath);
    }
    function loadSchemaInput(input) {
      if (input.schema && typeof input.schema === "object" && Array.isArray(input.schema.groups)) {
        return JSON.parse(JSON.stringify(input.schema));
      }
      if (input.schemaPath) {
        const abs = node_path_1.default.resolve(input.schemaPath);
        if (!node_fs_1.default.existsSync(abs)) {
          throw Object.assign(new Error(`FormSchema \u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${abs}`), { code: "NOT_FOUND" });
        }
        const raw = JSON.parse(node_fs_1.default.readFileSync(abs, "utf8"));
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
      const session = new session_1.IntentFillSession({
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
      for (const item of (0, slicer_1.collectSchemaItems)(prev.schema)) {
        const f = core.fields[item.key];
        if (f && !(0, slicer_1.isEmptyFieldValue)(f.value)) {
          values[item.key] = f.value;
        }
      }
      const dictMentions = {};
      const dictChoices = {};
      for (const st of session.dictionaries.allStates()) {
        if (st.raw)
          dictMentions[st.key] = st.raw;
        if (st.status === "resolved" && st.candidates.length > 1 && st.code) {
          const hit = st.candidates.find((c) => c.code === st.code);
          if (hit)
            dictChoices[st.key] = hit.id;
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
      if ((0, slicer_1.isEmptyFieldValue)(value))
        return locale === "en-US" ? "Empty" : "\u672A\u586B\u5199";
      if (typeof value === "boolean")
        return value ? locale === "en-US" ? "Yes" : "\u662F" : locale === "en-US" ? "No" : "\u5426";
      const opts = (0, slicer_1.extractStaticOptions)(item);
      if (opts) {
        if (Array.isArray(value)) {
          return value.map((v) => opts.find((o) => o.code === String(v))?.name || String(v)).join("\u3001");
        }
        const hit = opts.find((o) => o.code === String(value));
        if (hit)
          return hit.name;
      }
      return Array.isArray(value) ? value.join(", ") : String(value);
    }
    function coerceValueForIntake(item, rawValue) {
      const opts = (0, slicer_1.extractStaticOptions)(item);
      if (item.type === "number" || item.type === "stepper" || item.type === "slider") {
        const num = typeof rawValue === "number" ? rawValue : typeof rawValue === "string" ? Number(rawValue.trim()) : NaN;
        if (!Number.isFinite(num)) {
          return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u6709\u6548\u6570\u5B57\u3002` };
        }
        return { ok: true, value: num };
      }
      if (item.type === "switch") {
        if (typeof rawValue === "boolean")
          return { ok: true, value: rawValue };
        if (rawValue === "true" || rawValue === "Y" || rawValue === 1)
          return { ok: true, value: true };
        if (rawValue === "false" || rawValue === "N" || rawValue === 0)
          return { ok: true, value: false };
        return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u5E03\u5C14\u503C\u3002` };
      }
      if (item.type === "select" || item.type === "radioGroup") {
        const str2 = String(rawValue ?? "").trim();
        if (!str2)
          return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u4E0D\u80FD\u4E3A\u7A7A\u3002` };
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
      if (!str)
        return { ok: false, code: "INVALID_TYPE", message: `${item.label || item.key} \u9700\u8981\u6709\u6548\u503C\u3002` };
      return { ok: true, value: str };
    }
    function buildDerivationContextForIntake(record, core, session, rawText) {
      const facts = /* @__PURE__ */ new Map();
      const activeHypotheses = /* @__PURE__ */ new Map();
      const now = (/* @__PURE__ */ new Date()).toISOString();
      for (const item of (0, slicer_1.collectSchemaItems)(record.schema)) {
        const f = core.fields[item.key];
        if (f && !(0, slicer_1.isEmptyFieldValue)(f.value)) {
          const disp = formatDisplayForIntake(item, f.value, record.locale);
          facts.set(item.key, {
            claimId: `clm_${item.key}`,
            key: item.key,
            label: item.label || item.key,
            value: f.value,
            displayValue: disp,
            maskedDisplayValue: disp,
            isPii: (0, slicer_1.classifyFieldRisk)(item) === "CRITICAL",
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
        activeSlice: (0, slicer_1.buildActiveContextSlice)(record.schema, core.fields, { locale: record.locale }),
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
      const enrichmentRequests = (0, cognitive_1.buildEnrichmentRequests)(ctx);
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
      const provider = (0, cognitive_1.createDeterministicDerivationProvider)();
      const ctx = buildDerivationContextForIntake(record, core, session, rawText);
      const proposals = provider.derive(ctx);
      const itemsByKey = new Map((0, slicer_1.collectSchemaItems)(record.schema).map((i) => [i.key, i]));
      const applied = [];
      const proposed = [];
      const items = Array.isArray(proposals) ? proposals : [];
      for (const prop of items) {
        const item = itemsByKey.get(prop.key);
        const field = core.fields[prop.key];
        if (!item || !field || field.visible === false || !(0, slicer_1.isEmptyFieldValue)(field.value))
          continue;
        if ((0, slicer_1.classifyFieldPolicy)(item) === "forbidden")
          continue;
        if (session.getPendingProposals().some((p) => p.key === prop.key))
          continue;
        const coerced = coerceValueForIntake(item, prop.value);
        if (!coerced.ok)
          continue;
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
            risk: (0, slicer_1.classifyFieldRisk)(item),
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
      if (!node_fs_1.default.existsSync(fp)) {
        throw Object.assign(new Error(`\u672A\u627E\u5230 Intake \u4F1A\u8BDD\uFF1A${sessionId}`), { code: "NOT_FOUND" });
      }
      return JSON.parse(node_fs_1.default.readFileSync(fp, "utf8"));
    }
    async function intakeStart(input) {
      purgeExpiredSessions(resolveSessionsDir(input.dataDir));
      const schema = loadSchemaInput(input);
      const locale = input.locale === "en-US" ? "en-US" : "zh-CN";
      const mode = input.mode || "smart";
      const sessionId = input.sessionId ? String(input.sessionId).replace(/[^a-zA-Z0-9_-]/g, "") : `intk_${Date.now().toString(36)}_${node_crypto_1.default.randomBytes(3).toString("hex")}`;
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
      const hasDirectPatch = Boolean(input.patch && Object.keys(input.patch).length > 0 || input.mentions && Object.keys(input.mentions).length > 0);
      const hasText = typeof input.text === "string" && input.text.trim().length > 0;
      let resolvedImageBase64 = typeof input.imageBase64 === "string" ? input.imageBase64.trim() : "";
      let resolvedMimeType = input.imageMimeType;
      if (!resolvedImageBase64 && input.imagePath) {
        const absImg = node_path_1.default.resolve(input.imagePath);
        if (!node_fs_1.default.existsSync(absImg)) {
          throw Object.assign(new Error(`\u56FE\u7247\u6587\u4EF6\u4E0D\u5B58\u5728\uFF1A${absImg}`), { code: "NOT_FOUND" });
        }
        resolvedImageBase64 = node_fs_1.default.readFileSync(absImg).toString("base64");
        if (!resolvedMimeType) {
          const ext = node_path_1.default.extname(absImg).toLowerCase();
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
        adapter = (0, adapters_1.createOllamaIntentAdapter)({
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
      const deterministic = runDeterministicOfflineDerivationsOnCore({ ...record, rawUtterances: nextUtterances }, core, session, hasText ? String(input.text).trim() : void 0);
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
        const chosen = session.chooseDictionaryCandidate(input.chooseCandidate.key, input.chooseCandidate.candidateId, input.chooseCandidate.token);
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
        activeContextSlice: (0, slicer_1.buildActiveContextSlice)(record.schema, session.core.fields, { locale: record.locale }),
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
      const itemsByKey = new Map((0, slicer_1.collectSchemaItems)(record.schema).map((i) => [i.key, i]));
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
        const providers = [(0, cognitive_1.createDeterministicDerivationProvider)(), (0, cognitive_1.createLocalEntityEnrichmentProvider)()];
        if (input.allowExternalLookup) {
          providers.push((0, cognitive_1.createExternalEnrichmentProvider)({
            lookup: (0, mcpEnrichmentClient_1.createConfiguredEnrichmentLookup)({ allowPublicLookup: true }),
            timeoutMs: 3e3
          }));
        }
        const ctx = buildDerivationContextForIntake(record, core, session);
        for (const provider of providers) {
          try {
            const res = await Promise.resolve(provider.derive(ctx));
            for (const p of res || []) {
              if (candidates.some((c) => c.key === p.key))
                continue;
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
        const policy = (0, slicer_1.classifyFieldPolicy)(item);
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
        const shouldApplyNow = Boolean((input.confirmImmediately || cand.forceConfirmImmediately) && policy === "extractable" && (0, slicer_1.classifyFieldRisk)(item) !== "CRITICAL");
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
              previousValue: (0, slicer_1.isEmptyFieldValue)(prevVal) ? null : prevVal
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
            previousValue: (0, slicer_1.isEmptyFieldValue)(prevVal) ? null : prevVal,
            risk: (0, slicer_1.classifyFieldRisk)(item),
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
      const itemsByKey = new Map((0, slicer_1.collectSchemaItems)(record.schema).map((i) => [i.key, i]));
      const handoffs = [...record.handoffs || []];
      const buildScopedView = (grant2) => {
        const fields = [];
        for (const k of grant2.allowedKeys) {
          const item = itemsByKey.get(k);
          if (!item)
            continue;
          const cur = core.fields[k]?.value;
          fields.push({
            key: item.key,
            label: item.label || item.key,
            type: item.type,
            required: Boolean(item.required),
            placeholder: item.placeholder,
            options: (0, slicer_1.extractStaticOptions)(item) || null,
            props: item.props ? { ...item.props } : void 0,
            currentValue: (0, slicer_1.isEmptyFieldValue)(cur) ? void 0 : cur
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
          if (!k || allowedKeys.includes(k))
            continue;
          const item = itemsByKey.get(k);
          if (!item)
            continue;
          if ((0, slicer_1.classifyFieldPolicy)(item) === "forbidden") {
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
          grantId: `hnd_${nowMs.toString(36)}_${node_crypto_1.default.randomBytes(3).toString("hex")}`,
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
          if (!item || (0, slicer_1.classifyFieldPolicy)(item) === "forbidden") {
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
            if (appliedKeys.includes(k))
              continue;
            const f = core.fields[k];
            if (f && (pass === 0 || f.visible !== false)) {
              try {
                core.setControlData(k, val);
                session.touchedKeys.add(k);
                session.pendingMap.delete(k);
                appliedKeys.push(k);
              } catch {
                if (pass === 1)
                  rejectedKeys.push(k);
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
      const submissionId = `sub_${Date.now().toString(36)}_${node_crypto_1.default.randomBytes(3).toString("hex")}`;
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
          if (f.isPii && f.maskedDisplayValue)
            piiMasks.set(f.key, f.maskedDisplayValue);
        }
        const maskedData = { ...data };
        for (const [k, masked] of piiMasks.entries()) {
          if (k in maskedData)
            maskedData[k] = masked;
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
  }
});

// packages/form-agent/src/v2Core.cjs
var require_v2Core = __commonJS({
  "packages/form-agent/src/v2Core.cjs"(exports2, module2) {
    "use strict";
    var fs2 = require("node:fs");
    var os2 = require("node:os");
    var path2 = require("node:path");
    var crypto = require("node:crypto");
    function loadFormCore() {
      try {
        const mod2 = require_dist();
        if (mod2 && mod2.FormCore) return mod2.FormCore;
      } catch {
      }
      const mod = require(path2.resolve(__dirname, "../../../dist/index.js"));
      return mod.FormCore;
    }
    var FormCore = loadFormCore();
    var { FORM_SCHEMA_SNIPPETS, instantiateSnippet } = require_snippets();
    var {
      BUILTIN_FIELD_SEMANTIC_PRESETS,
      enrichFormSchemaFieldPresets,
      auditFieldPresetCoverage
    } = require_fieldPresets();
    var { applyFormSchemaPatch } = require_patch();
    var { validateFormSchemaGovernance } = require_validate2();
    var { suggestAiIntakeGovernancePatches } = require_autofix();
    var { recommendControlMorphology } = require_controlRecommender();
    var { diffFormSchemas } = require_schemaDiff();
    var {
      deriveDataContract,
      verifyContractAlignment,
      applyOutputMapping,
      buildSubmissionEnvelope
    } = require_dataContract();
    var dataHub = require_dataHubStore();
    var intake = require_intakeManager();
    var VALID_SKINS = [
      "warm-paper",
      "bank-navy",
      "tdesign",
      "clean-outline",
      "fin-minimal",
      "dark-obsidian",
      "bank-card"
    ];
    var VALID_MODES = ["flat", "collapsible", "step", "single"];
    var VALID_CONTAINERS = ["inline", "sheet", "center", "full", "embedded"];
    var VALID_LABEL_ALIGNS = ["top", "left"];
    var VALID_FILL_MODES = ["manual", "cognitive"];
    var VALID_DENSITIES = ["comfortable", "compact"];
    var VALID_DESKTOP_COLUMNS = [1, 2];
    var VALID_CAPABILITY_KEYS = ["voice", "scan", "textAssist", "vault", "relay", "piiToggle"];
    var VALID_MANUAL_POLICY_KEYS = [
      "pasteClean",
      "deterministicIdCardDerive",
      "preserveHiddenDraft",
      "localDraft",
      "leaveGuard",
      "repeatableUndoMs",
      "autoAdvanceSingle"
    ];
    function readJsonFile(filePath, label = "JSON \u6587\u4EF6") {
      const abs = path2.resolve(filePath);
      if (!fs2.existsSync(abs)) {
        throw Object.assign(new Error(`${label}\u4E0D\u5B58\u5728\uFF1A${abs}`), { code: "NOT_FOUND" });
      }
      try {
        return JSON.parse(fs2.readFileSync(abs, "utf8"));
      } catch {
        throw Object.assign(new Error(`${label}\u4E0D\u662F\u5408\u6CD5 JSON`), { code: "INVALID_ARGUMENT" });
      }
    }
    function writeJsonAtomic(filePath, data, { overwrite = true } = {}) {
      const abs = path2.resolve(filePath);
      fs2.mkdirSync(path2.dirname(abs), { recursive: true });
      if (!overwrite && fs2.existsSync(abs)) {
        throw Object.assign(new Error(`\u76EE\u6807\u6587\u4EF6\u5DF2\u5B58\u5728\u4E14\u7981\u6B62\u8986\u76D6\uFF1A${abs}`), { code: "CONFLICT" });
      }
      const tmp = `${abs}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2, 8)}.tmp`;
      fs2.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", "utf8");
      fs2.renameSync(tmp, abs);
      return abs;
    }
    function normalizeSchemaEnvelope(raw) {
      if (!raw || typeof raw !== "object" || !Array.isArray(raw.groups)) {
        throw Object.assign(new Error("\u8F93\u5165\u4E0D\u662F\u6709\u6548\u7684 FormSchema\uFF08\u7F3A\u5C11 groups \u6570\u7EC4\uFF09"), {
          code: "INVALID_ARGUMENT"
        });
      }
      return {
        version: raw.version || "1.0.0",
        title: raw.title || "\u672A\u547D\u540D\u8868\u5355",
        description: raw.description || "",
        storageKey: raw.storageKey || `form_${Date.now().toString(36)}`,
        apis: Array.isArray(raw.apis) ? raw.apis : [],
        groups: raw.groups
      };
    }
    function listSnippetsAndPresets() {
      return {
        snippets: Object.values(FORM_SCHEMA_SNIPPETS).map((s) => ({
          id: s.id,
          version: s.version,
          title: s.title,
          description: s.description,
          groupTitle: s.groupTitle,
          itemKeys: s.items.map((it) => it.key)
        })),
        fieldPresets: BUILTIN_FIELD_SEMANTIC_PRESETS.map((p) => ({
          id: p.id,
          title: p.title,
          matchTypes: p.matchTypes,
          defaultProps: p.defaultProps,
          hasFormatRegex: Boolean(p.formatRule)
        }))
      };
    }
    function schemaInit({ out, title = "\u65B0\u8868\u5355", description = "", snippets = "" }) {
      const groups = [];
      const snippetIds = String(snippets || "").split(",").map((s) => s.trim()).filter(Boolean);
      for (const sid of snippetIds) {
        const grp = instantiateSnippet(sid);
        if (!grp) {
          throw Object.assign(new Error(`\u672A\u77E5\u4E1A\u52A1\u7247\u6BB5\uFF1A${sid}`), { code: "INVALID_ARGUMENT" });
        }
        groups.push(grp);
      }
      if (groups.length === 0) {
        groups.push({ key: "group_basic", title: "\u57FA\u672C\u4FE1\u606F", items: [] });
      }
      const base = normalizeSchemaEnvelope({
        version: "1.0.0",
        title,
        description,
        storageKey: `agent_form_${crypto.randomBytes(4).toString("hex")}`,
        apis: [],
        groups
      });
      const { schema, appliedPresets } = enrichFormSchemaFieldPresets(base);
      const saved = writeJsonAtomic(out, schema, { overwrite: false });
      const governance = validateFormSchemaGovernance(schema);
      return { status: "initialized", path: saved, appliedPresets, governance };
    }
    function resolveJsonInput(inlineVal, filePath, label = "JSON input") {
      if (inlineVal !== void 0 && inlineVal !== null) {
        if (typeof inlineVal === "string") {
          try {
            return JSON.parse(inlineVal);
          } catch {
            throw Object.assign(new Error(`${label} is not valid JSON`), { code: "INVALID_ARGUMENT" });
          }
        }
        return JSON.parse(JSON.stringify(inlineVal));
      }
      if (filePath) return readJsonFile(filePath, label);
      throw Object.assign(new Error(`Missing ${label}: provide inline JSON object or file path`), {
        code: "INVALID_ARGUMENT"
      });
    }
    function schemaSet({ schemaPath, inputPath, schema: inlineSchema, enrich = true }) {
      const raw = resolveJsonInput(inlineSchema, inputPath, "FormSchema input");
      const normalized = normalizeSchemaEnvelope(raw);
      const enriched = enrich ? enrichFormSchemaFieldPresets(normalized) : { schema: normalized, appliedPresets: [] };
      const governance = validateFormSchemaGovernance(enriched.schema);
      if (!governance.valid) {
        throw Object.assign(new Error(`FormSchema \u672A\u901A\u8FC7\u6CBB\u7406\u6821\u9A8C\uFF08${governance.errors.length} \u9879\u9519\u8BEF\uFF09`), {
          code: "DOMAIN_REJECTED",
          diagnostics: governance.errors.map((e) => ({ code: e.code, message: e.message, stage: "governance" }))
        });
      }
      const saved = schemaPath ? writeJsonAtomic(schemaPath, enriched.schema, { overwrite: true }) : null;
      return {
        status: "updated",
        path: saved,
        ...!saved ? { schema: enriched.schema } : {},
        fieldCount: enriched.schema.groups.reduce((n, g) => n + (g.items || []).length, 0),
        appliedPresets: enriched.appliedPresets,
        governance,
        presetAudit: auditFieldPresetCoverage(enriched.schema)
      };
    }
    function schemaPatch({ schemaPath, inputPath, schema: inlineSchema, ops: inlineOps, enrich = true }) {
      const current = normalizeSchemaEnvelope(resolveJsonInput(inlineSchema, schemaPath, "FormSchema draft"));
      const patchInput = inlineOps !== void 0 && inlineOps !== null ? inlineOps : resolveJsonInput(void 0, inputPath, "Patch ops");
      const ops = Array.isArray(patchInput) ? patchInput : patchInput?.ops;
      if (!Array.isArray(ops) || ops.length === 0) {
        throw Object.assign(new Error("Patch must provide a non-empty ops array"), { code: "INVALID_ARGUMENT" });
      }
      const res = applyFormSchemaPatch(current, ops);
      if (!res.ok) {
        const errs = (res.diagnostics || []).filter((d) => d.severity === "error");
        throw Object.assign(new Error(`Patch \u6267\u884C\u5931\u8D25\uFF08${errs.length || 1} \u9879\u9519\u8BEF\uFF09`), {
          code: "DOMAIN_REJECTED",
          diagnostics: errs.map((d) => ({ code: d.code || "PATCH_REJECTED", message: d.message, stage: "patch" }))
        });
      }
      const enriched = enrich ? enrichFormSchemaFieldPresets(res.schema) : { schema: res.schema, appliedPresets: [] };
      const governance = validateFormSchemaGovernance(enriched.schema);
      if (!governance.valid) {
        throw Object.assign(new Error(`Patch \u540E\u672A\u901A\u8FC7\u6CBB\u7406\u6821\u9A8C\uFF08${governance.errors.length} \u9879\u9519\u8BEF\uFF09`), {
          code: "DOMAIN_REJECTED",
          diagnostics: governance.errors.map((e) => ({ code: e.code, message: e.message, stage: "governance" }))
        });
      }
      const diff = diffFormSchemas(current, enriched.schema);
      const saved = schemaPath ? writeJsonAtomic(schemaPath, enriched.schema, { overwrite: true }) : null;
      return {
        status: "patched",
        path: saved,
        ...!saved ? { schema: enriched.schema } : {},
        appliedOps: ops.length,
        appliedPresets: enriched.appliedPresets,
        diff,
        governance
      };
    }
    function schemaValidate({ schemaPath, schema: inlineSchema, publishedKeys = "" }) {
      const schema = normalizeSchemaEnvelope(resolveJsonInput(inlineSchema, schemaPath, "FormSchema"));
      const pubList = Array.isArray(publishedKeys) ? publishedKeys.map((s) => String(s || "").trim()).filter(Boolean) : String(publishedKeys || "").split(",").map((s) => s.trim()).filter(Boolean);
      const governance = validateFormSchemaGovernance(
        schema,
        pubList.length ? { publishedKeys: pubList } : void 0
      );
      const presetAudit = auditFieldPresetCoverage(schema);
      const autofixSuggestions = suggestAiIntakeGovernancePatches(schema);
      const morphologyHints = recommendControlMorphology(schema);
      return {
        status: governance.valid ? "valid" : "invalid",
        valid: governance.valid,
        governance,
        presetAudit,
        autofixSuggestions,
        morphologyHints
      };
    }
    function schemaDiff({ beforePath, afterPath, before: inlineBefore, after: inlineAfter }) {
      const before = normalizeSchemaEnvelope(resolveJsonInput(inlineBefore, beforePath, "before FormSchema"));
      const after = normalizeSchemaEnvelope(resolveJsonInput(inlineAfter, afterPath, "after FormSchema"));
      return {
        status: "diffed",
        report: diffFormSchemas(before, after)
      };
    }
    async function schemaSelftest({ schemaPath, inputPath, schema: inlineSchema, scenario: inlineScenario }) {
      const schema = normalizeSchemaEnvelope(resolveJsonInput(inlineSchema, schemaPath, "FormSchema"));
      const scenario = resolveJsonInput(inlineScenario, inputPath, "selftest scenario");
      const steps = Array.isArray(scenario.steps) ? scenario.steps : [];
      if (!steps.length) {
        throw Object.assign(new Error("\u81EA\u6D4B\u573A\u666F\u5FC5\u987B\u5305\u542B\u81F3\u5C11\u4E00\u4E2A steps \u6B65\u9AA4"), { code: "INVALID_ARGUMENT" });
      }
      const mem = /* @__PURE__ */ new Map();
      const core = new FormCore(JSON.parse(JSON.stringify(schema)), {
        get: (k) => mem.get(k),
        set: (k, v) => mem.set(k, v),
        remove: (k) => mem.delete(k)
      });
      await core.init({});
      const failures = [];
      let passedSteps = 0;
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        const stepName = step.name || `step-${i + 1}`;
        const stepFailsBefore = failures.length;
        const appliedTargets = /* @__PURE__ */ new Set();
        if (step.set && typeof step.set === "object") {
          for (const [k, v] of Object.entries(step.set)) {
            core.setControlData(k, v, { eventType: step.eventType || "inputBlur" });
            const trace = typeof core.getLastRelationTrace === "function" ? core.getLastRelationTrace() : null;
            if (trace && Array.isArray(trace.applied)) {
              for (const eff of trace.applied) {
                if (eff && eff.target) appliedTargets.add(eff.target);
              }
            }
          }
        }
        let validateResult;
        if (step.validate || step.validateAll || step.expect?.valid !== void 0 || step.expect?.errors || step.expect?.errMsg) {
          validateResult = core.validateAll();
        }
        const exp = step.expect || {};
        if (exp.valid !== void 0 && validateResult !== exp.valid) {
          failures.push({
            stepIndex: i,
            stepName,
            assertion: "validateAll",
            expected: exp.valid,
            actual: validateResult
          });
        }
        if (exp.values && typeof exp.values === "object") {
          for (const [k, expectedVal] of Object.entries(exp.values)) {
            const actualVal = core.fields[k]?.value;
            if (JSON.stringify(actualVal) !== JSON.stringify(expectedVal)) {
              failures.push({
                stepIndex: i,
                stepName,
                assertion: `values.${k}`,
                expected: expectedVal,
                actual: actualVal
              });
            }
          }
        }
        if (exp.visible && typeof exp.visible === "object") {
          for (const [k, expectedVis] of Object.entries(exp.visible)) {
            const actualVis = core.fields[k]?.visible !== false;
            if (actualVis !== expectedVis) {
              failures.push({
                stepIndex: i,
                stepName,
                assertion: `visible.${k}`,
                expected: expectedVis,
                actual: actualVis
              });
            }
          }
        }
        const errAssertions = [
          ...exp.errors && typeof exp.errors === "object" ? Object.entries(exp.errors).map(([k, v]) => ["errors", k, v]) : [],
          ...exp.errMsg && typeof exp.errMsg === "object" ? Object.entries(exp.errMsg).map(([k, v]) => ["errMsg", k, v]) : []
        ];
        for (const [ns, k, expectedErr] of errAssertions) {
          const actualErr = core.fields[k]?.errMsg || "";
          if (expectedErr === true) {
            if (!actualErr) {
              failures.push({ stepIndex: i, stepName, assertion: `${ns}.${k}`, expected: "<non-empty>", actual: "" });
            }
          } else if (expectedErr === false || expectedErr === "" || expectedErr === null) {
            if (actualErr) {
              failures.push({ stepIndex: i, stepName, assertion: `${ns}.${k}`, expected: "", actual: actualErr });
            }
          } else if (!actualErr.includes(String(expectedErr))) {
            failures.push({ stepIndex: i, stepName, assertion: `${ns}.${k}`, expected: expectedErr, actual: actualErr });
          }
        }
        if (Array.isArray(exp.relationApplied)) {
          for (const targetKey of exp.relationApplied) {
            if (!appliedTargets.has(targetKey)) {
              failures.push({
                stepIndex: i,
                stepName,
                assertion: `relationApplied.${targetKey}`,
                expected: targetKey,
                actual: [...appliedTargets]
              });
            }
          }
        }
        if (exp.collect && typeof exp.collect === "object") {
          const collected = core.collectFormData();
          if (JSON.stringify(collected) !== JSON.stringify(exp.collect)) {
            failures.push({
              stepIndex: i,
              stepName,
              assertion: "collectFormData",
              expected: exp.collect,
              actual: collected
            });
          }
        }
        if (failures.length === stepFailsBefore) passedSteps += 1;
      }
      if (failures.length > 0) {
        throw Object.assign(new Error(`schema-selftest \u672A\u901A\u8FC7\uFF08${failures.length} \u9879\u5931\u8D25\uFF09`), {
          code: "SELFTEST_FAILED",
          failures,
          passedSteps,
          name: scenario.name || "unnamed-scenario"
        });
      }
      let collectedPayload = null;
      try {
        collectedPayload = core.collectFormData();
      } catch {
        collectedPayload = null;
      }
      return {
        status: "passed",
        ok: true,
        name: scenario.name || "unnamed-scenario",
        passedSteps,
        totalSteps: steps.length,
        collectedPayload,
        morphologyHints: recommendControlMorphology(schema)
      };
    }
    function normalizeControlledThemeConfig({
      skin = "fin-minimal",
      brandColor,
      cardRadius,
      density = "comfortable",
      container,
      formMode = "flat",
      labelAlign,
      fillMode,
      showProgressBar = true,
      showTrustBar,
      readOnly = false,
      keyboardPolicy,
      viewportMode,
      desktopColumns,
      submitText,
      mode,
      locale,
      capabilities,
      manualPolicies,
      override: rawOverride
    } = {}) {
      const VALID_KEYBOARD_POLICIES = ["auto", "always-custom", "native"];
      const VALID_VIEWPORTS = ["mobile", "desktop"];
      const VALID_RENDER_MODES = ["preview", "final"];
      const VALID_LOCALES = ["zh-CN", "en-US"];
      const effectiveBrandColor = brandColor !== void 0 ? brandColor : rawOverride?.brandColor;
      const effectiveCardRadius = cardRadius !== void 0 ? cardRadius : rawOverride?.cardRadius;
      const effectiveDensity = rawOverride?.density !== void 0 && density === "comfortable" ? rawOverride.density : density;
      const effectiveShowTrustBar = typeof showTrustBar === "boolean" ? showTrustBar : rawOverride?.showTrustBar;
      if (!VALID_SKINS.includes(skin)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u76AE\u80A4\uFF1A${skin}\uFF08\u53EF\u9009\uFF1A${VALID_SKINS.join(", ")}\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      if (!VALID_MODES.includes(formMode)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u8868\u5355\u6A21\u5F0F\uFF1A${formMode}\uFF08\u53EF\u9009\uFF1A${VALID_MODES.join(", ")}\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      if (container !== void 0 && !VALID_CONTAINERS.includes(container)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u5BB9\u5668\u5F62\u6001\uFF1A${container}\uFF08\u53EF\u9009\uFF1A${VALID_CONTAINERS.join(", ")}\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      if (labelAlign !== void 0 && !VALID_LABEL_ALIGNS.includes(labelAlign)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u6807\u7B7E\u6392\u7248\uFF1A${labelAlign}\uFF08\u53EF\u9009\uFF1A${VALID_LABEL_ALIGNS.join(", ")}\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      if (fillMode !== void 0 && !VALID_FILL_MODES.includes(fillMode)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u586B\u5199\u6A21\u5F0F\uFF1A${fillMode}\uFF08\u53EF\u9009\uFF1A${VALID_FILL_MODES.join(", ")}\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      if (!VALID_DENSITIES.includes(effectiveDensity)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u5BC6\u5EA6\uFF1A${effectiveDensity}`), { code: "INVALID_ARGUMENT" });
      }
      if (keyboardPolicy !== void 0 && !VALID_KEYBOARD_POLICIES.includes(keyboardPolicy)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u952E\u76D8\u7B56\u7565\uFF1A${keyboardPolicy}`), { code: "INVALID_ARGUMENT" });
      }
      if (viewportMode !== void 0 && !VALID_VIEWPORTS.includes(viewportMode)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u89C6\u53E3\u6A21\u5F0F\uFF1A${viewportMode}`), { code: "INVALID_ARGUMENT" });
      }
      if (desktopColumns !== void 0 && !VALID_DESKTOP_COLUMNS.includes(Number(desktopColumns))) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684 Web \u5217\u6570\uFF1A${desktopColumns}\uFF08\u53EF\u9009\uFF1A1, 2\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      if (mode !== void 0 && !VALID_RENDER_MODES.includes(mode)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u6E32\u67D3\u5F62\u6001\uFF1A${mode}\uFF08\u53EF\u9009\uFF1Apreview, final\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      const normalizedLocale = locale === void 0 ? void 0 : /^en/i.test(String(locale)) ? "en-US" : /^zh/i.test(String(locale)) ? "zh-CN" : String(locale);
      if (normalizedLocale !== void 0 && !VALID_LOCALES.includes(normalizedLocale)) {
        throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u8BED\u8A00\uFF1A${locale}\uFF08\u53EF\u9009\uFF1Azh-CN, en-US\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      let normalizedCapabilities;
      if (capabilities !== void 0) {
        if (!capabilities || typeof capabilities !== "object" || Array.isArray(capabilities)) {
          throw Object.assign(new Error("capabilities \u5FC5\u987B\u4E3A\u952E\u503C\u5BF9\u8C61"), { code: "INVALID_ARGUMENT" });
        }
        normalizedCapabilities = {};
        for (const [k, v] of Object.entries(capabilities)) {
          if (!VALID_CAPABILITY_KEYS.includes(k)) {
            throw Object.assign(
              new Error(`\u4E0D\u652F\u6301\u7684\u80FD\u529B\u5F00\u5173\uFF1A${k}\uFF08\u53EF\u9009\uFF1A${VALID_CAPABILITY_KEYS.join(", ")}\uFF09`),
              { code: "INVALID_ARGUMENT" }
            );
          }
          normalizedCapabilities[k] = Boolean(v);
        }
      }
      let normalizedManualPolicies;
      if (manualPolicies !== void 0) {
        if (!manualPolicies || typeof manualPolicies !== "object" || Array.isArray(manualPolicies)) {
          throw Object.assign(new Error("manualPolicies \u5FC5\u987B\u4E3A\u952E\u503C\u5BF9\u8C61"), { code: "INVALID_ARGUMENT" });
        }
        normalizedManualPolicies = {};
        for (const [k, v] of Object.entries(manualPolicies)) {
          if (!VALID_MANUAL_POLICY_KEYS.includes(k)) {
            throw Object.assign(
              new Error(`\u4E0D\u652F\u6301\u7684\u624B\u586B\u7B56\u7565\uFF1A${k}\uFF08\u53EF\u9009\uFF1A${VALID_MANUAL_POLICY_KEYS.join(", ")}\uFF09`),
              { code: "INVALID_ARGUMENT" }
            );
          }
          if (k === "repeatableUndoMs") {
            const n = Number(v);
            if (!Number.isFinite(n) || n < 0 || n > 15e3) {
              throw Object.assign(new Error("repeatableUndoMs \u5FC5\u987B\u5728 0\uFF5E15000 \u4E4B\u95F4"), { code: "INVALID_ARGUMENT" });
            }
            normalizedManualPolicies[k] = Math.round(n);
          } else {
            normalizedManualPolicies[k] = Boolean(v);
          }
        }
      }
      const override = {};
      if (effectiveBrandColor) {
        const colorStr = String(effectiveBrandColor).trim();
        if (!/^#[0-9a-fA-F]{3,8}$/.test(colorStr)) {
          throw Object.assign(new Error(`\u4E0D\u652F\u6301\u7684\u54C1\u724C\u8272\u683C\u5F0F\uFF1A${colorStr}`), { code: "INVALID_ARGUMENT" });
        }
        override.brandColor = colorStr;
      }
      if (effectiveCardRadius) override.cardRadius = effectiveCardRadius;
      if (effectiveDensity) override.density = effectiveDensity;
      if (typeof effectiveShowTrustBar === "boolean") override.showTrustBar = effectiveShowTrustBar;
      return {
        version: "1.0.0",
        skin,
        override,
        formMode,
        showProgressBar: Boolean(showProgressBar),
        readOnly: Boolean(readOnly),
        ...container ? { container } : {},
        ...labelAlign ? { labelAlign } : {},
        ...fillMode ? { fillMode } : {},
        ...keyboardPolicy ? { keyboardPolicy } : {},
        ...viewportMode ? { viewportMode } : {},
        ...desktopColumns !== void 0 ? { desktopColumns: Number(desktopColumns) } : {},
        ...submitText ? { submitText: String(submitText).slice(0, 40) } : {},
        ...mode ? { mode } : {},
        ...normalizedLocale ? { locale: normalizedLocale } : {},
        ...normalizedCapabilities ? { capabilities: normalizedCapabilities } : {},
        ...normalizedManualPolicies ? { manualPolicies: normalizedManualPolicies } : {}
      };
    }
    function themeSet(opts = {}) {
      const { out, ...rest } = opts;
      const themeConfig = normalizeControlledThemeConfig(rest);
      const saved = writeJsonAtomic(out, themeConfig, { overwrite: true });
      return { status: "saved", path: saved, themeConfig };
    }
    function registerV2Preview({ schemaPath, themePath, dataDir }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const themeConfig = themePath ? readJsonFile(themePath, "ThemeConfigJson \u6587\u4EF6") : null;
      const dir = path2.join(dataDir, "v2-previews");
      fs2.mkdirSync(dir, { recursive: true });
      const id = crypto.createHash("sha256").update(path2.resolve(schemaPath)).digest("hex").slice(0, 16);
      const record = {
        id,
        schemaPath: path2.resolve(schemaPath),
        themePath: themePath ? path2.resolve(themePath) : null,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        schema,
        themeConfig
      };
      fs2.writeFileSync(path2.join(dir, `${id}.json`), JSON.stringify(record, null, 2) + "\n", "utf8");
      return {
        status: "registered",
        id,
        previewPath: `/modern-preview.html?id=${id}`,
        finalPath: `/modern-preview.html?id=${id}&final=1`,
        mobilePath: `/modern-preview.html?id=${id}&mode=mobile`,
        embedPath: `/modern-preview.html?id=${id}&embed=1`
      };
    }
    function escapeInlineScript(text) {
      return String(text).replace(/<\/(script)/gi, "<\\/$1");
    }
    function normalizeSubmitUrl(raw) {
      if (raw === void 0 || raw === null) return "";
      const trimmed = String(raw).trim();
      if (!trimmed) return "";
      if (!/^https?:\/\//i.test(trimmed)) {
        throw Object.assign(new Error(`\u65E0\u6548\u7684 submitUrl\uFF1A${trimmed}\uFF08\u4EC5\u652F\u6301 http:// \u6216 https:// \u5730\u5740\uFF09`), {
          code: "INVALID_ARGUMENT"
        });
      }
      return trimmed;
    }
    function renderStandaloneHtml({ schema, themeConfig, mode, locale, submitUrl, assetsDir }) {
      const normalizedTheme = themeConfig ? { ...themeConfig } : { version: "1.0.0", skin: "fin-minimal", override: {}, formMode: "flat", showProgressBar: true };
      const effectiveMode = mode === "final" || normalizedTheme.mode === "final" ? "final" : "preview";
      if (effectiveMode === "final") {
        normalizedTheme.mode = "final";
      }
      const effectiveLocale = locale !== void 0 ? /^en/i.test(String(locale)) ? "en-US" : "zh-CN" : normalizedTheme.locale && /^en/i.test(String(normalizedTheme.locale)) ? "en-US" : "zh-CN";
      if (locale !== void 0 || normalizedTheme.locale) {
        normalizedTheme.locale = effectiveLocale;
      }
      const effectiveSubmitUrl = normalizeSubmitUrl(submitUrl);
      const safeTitle = String(schema.title || (effectiveLocale === "en-US" ? "FormSchema Live Preview" : "FormSchema \u5B9E\u65F6\u9884\u89C8")).replace(/[<>&"]/g, "");
      const pageTitle = effectiveMode === "final" ? safeTitle : `${safeTitle} \xB7 FormSchema Preview`;
      const submitUrlScriptLine = effectiveSubmitUrl ? `
      window.__AGENT_SUBMIT_URL__ = ${escapeInlineScript(JSON.stringify(effectiveSubmitUrl))};` : "";
      const bootScript = `<script>
      window.__AGENT_PREVIEW_MODE__ = ${JSON.stringify(effectiveMode)};${submitUrlScriptLine}
      window.__AGENT_FORM_SCHEMA__ = ${escapeInlineScript(JSON.stringify(schema))};
      window.__AGENT_THEME_CONFIG__ = ${escapeInlineScript(JSON.stringify(normalizedTheme))};
    </script>`;
      const unifiedShellCandidates = [
        assetsDir ? path2.join(assetsDir, "mcp-app-preview.html") : null,
        path2.resolve(__dirname, "mcp-app-preview.html"),
        path2.resolve(__dirname, "../preview/mcp-app-preview.html"),
        process.env.FORM_AGENT_APP_HTML ? path2.resolve(process.env.FORM_AGENT_APP_HTML) : null
      ].filter(Boolean);
      const unifiedShellPath = unifiedShellCandidates.find((p) => fs2.existsSync(p));
      if (unifiedShellPath) {
        let html2 = fs2.readFileSync(unifiedShellPath, "utf8");
        html2 = html2.replace(/<html lang="[^"]*">/, `<html lang="${effectiveLocale}">`).replace(/<title>[\s\S]*?<\/title>/, `<title>${pageTitle}</title>`);
        if (html2.includes("<!--__APF_BOOT__-->")) {
          html2 = html2.replace("<!--__APF_BOOT__-->", bootScript);
        } else {
          html2 = html2.replace("<script>", `${bootScript}
<script>`);
        }
        return { html: html2, mode: effectiveMode, locale: effectiveLocale, submitUrl: effectiveSubmitUrl || null };
      }
      const jsPath = path2.join(assetsDir, "modern-preview.iife.js");
      const cssPath = path2.join(assetsDir, "modern-preview.css");
      if (!fs2.existsSync(jsPath) || !fs2.existsSync(cssPath)) {
        throw Object.assign(new Error("\u7F3A\u5C11\u8F7B\u91CF Modern Render \u9884\u89C8\u5305\u8D44\u4EA7\uFF0C\u8BF7\u5148\u6784\u5EFA\u80FD\u529B\u5305"), {
          code: "PREVIEW_NOT_BUILT"
        });
      }
      const jsCode = fs2.readFileSync(jsPath, "utf8");
      const cssCode = fs2.readFileSync(cssPath, "utf8");
      const html = `<!DOCTYPE html>
<html lang="${effectiveLocale}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <title>${pageTitle}</title>
    <style>${cssCode}</style>
  </head>
  <body>
    <div id="app"></div>
    ${bootScript}
    <script>${escapeInlineScript(jsCode)}</script>
  </body>
</html>
`;
      return { html, mode: effectiveMode, locale: effectiveLocale, submitUrl: effectiveSubmitUrl || null };
    }
    function previewExportHtml({ schemaPath, themePath, out, mode, locale, submitUrl, assetsDir }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const themeConfig = themePath ? readJsonFile(themePath, "ThemeConfigJson \u6587\u4EF6") : { version: "1.0.0", skin: "fin-minimal", override: {}, formMode: "flat", showProgressBar: true };
      const {
        html,
        mode: effectiveMode,
        locale: effectiveLocale,
        submitUrl: effectiveSubmitUrl
      } = renderStandaloneHtml({
        schema,
        themeConfig,
        mode,
        locale,
        submitUrl,
        assetsDir
      });
      const absOut = path2.resolve(out);
      fs2.mkdirSync(path2.dirname(absOut), { recursive: true });
      fs2.writeFileSync(absOut, html, "utf8");
      const sizeKb = Math.round(fs2.statSync(absOut).size / 1024);
      return {
        status: "exported",
        mode: effectiveMode,
        locale: effectiveLocale,
        submitUrl: effectiveSubmitUrl,
        path: absOut,
        sizeKb,
        fileUrl: `file://${absOut}`
      };
    }
    function previewSyncMiniapp({ schemaPath, themePath, miniappProject }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const themeConfig = themePath ? readJsonFile(themePath, "ThemeConfigJson \u6587\u4EF6") : { version: "1.0.0", skin: "fin-minimal", override: {}, formMode: "flat", showProgressBar: true };
      const projRoot = path2.resolve(miniappProject);
      if (!fs2.existsSync(projRoot) || !fs2.statSync(projRoot).isDirectory()) {
        throw Object.assign(new Error(`\u5C0F\u7A0B\u5E8F\u5DE5\u7A0B\u76EE\u5F55\u4E0D\u5B58\u5728\uFF1A${projRoot}`), { code: "NOT_FOUND" });
      }
      const targetDir = path2.join(projRoot, "pages/agent-preview");
      fs2.mkdirSync(targetDir, { recursive: true });
      const dataFile = path2.join(targetDir, "preview-data.js");
      const payload = {
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        schema,
        themeConfig
      };
      fs2.writeFileSync(
        dataFile,
        `// Auto-generated by form-schema-agent V2 (preview-miniapp)
module.exports = ${JSON.stringify(payload, null, 2)}
`,
        "utf8"
      );
      return {
        status: "synced",
        miniappProject: projRoot,
        dataFile,
        skin: themeConfig.skin || "fin-minimal",
        fieldCount: schema.groups.reduce((n, g) => n + (g.items || []).length, 0)
      };
    }
    function schemaExport({ schemaPath, out, themePath, themeOut }) {
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const governance = validateFormSchemaGovernance(schema);
      if (!governance.valid) {
        throw Object.assign(new Error(`\u5BFC\u51FA\u62E6\u622A\uFF1AFormSchema \u5B58\u5728 ${governance.errors.length} \u9879\u6CBB\u7406\u9519\u8BEF`), {
          code: "DOMAIN_REJECTED",
          diagnostics: governance.errors.map((e) => ({ code: e.code, message: e.message, stage: "governance" }))
        });
      }
      const savedSchema = writeJsonAtomic(out, schema, { overwrite: false });
      let savedTheme = null;
      if (themePath && themeOut) {
        const theme = readJsonFile(themePath, "ThemeConfigJson \u6587\u4EF6");
        savedTheme = writeJsonAtomic(themeOut, theme, { overwrite: false });
      }
      return {
        status: "exported",
        schemaPath: savedSchema,
        themePath: savedTheme,
        governance,
        presetAudit: auditFieldPresetCoverage(schema)
      };
    }
    function releaseExport({
      schemaPath,
      themePath,
      mappingPath,
      outDir,
      keyStyle = "snake_case",
      includeHtml = true,
      submitUrl,
      assetsDir
    }) {
      const effectiveSubmitUrl = normalizeSubmitUrl(submitUrl);
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const governance = validateFormSchemaGovernance(schema);
      if (!governance.valid) {
        throw Object.assign(new Error(`\u4EA4\u4ED8\u62E6\u622A\uFF1AFormSchema \u5B58\u5728 ${governance.errors.length} \u9879\u6CBB\u7406\u9519\u8BEF`), {
          code: "DOMAIN_REJECTED",
          diagnostics: governance.errors.map((e) => ({ code: e.code, message: e.message, stage: "governance" }))
        });
      }
      const rawTheme = themePath ? readJsonFile(themePath, "ThemeConfigJson \u6587\u4EF6") : { version: "1.0.0", skin: "fin-minimal", override: {}, formMode: "flat", showProgressBar: true };
      const themeConfig = { ...rawTheme, mode: "final" };
      const outputMapping = mappingPath ? readJsonFile(mappingPath, "OutputMapping \u6587\u4EF6") : null;
      const style = keyStyle === "camelCase" ? "camelCase" : "snake_case";
      const contract = deriveDataContract(schema, { keyStyle: style });
      const absDir = path2.resolve(outDir);
      fs2.mkdirSync(absDir, { recursive: true });
      const schemaOut = writeJsonAtomic(path2.join(absDir, "form.schema.json"), schema, { overwrite: true });
      const themeOut = writeJsonAtomic(path2.join(absDir, "theme.config.json"), themeConfig, { overwrite: true });
      const contractOut = writeJsonAtomic(path2.join(absDir, "data-contract.json"), contract, { overwrite: true });
      const typesOut = path2.join(absDir, "types.d.ts");
      fs2.writeFileSync(typesOut, contract.typescriptInterface + "\n", "utf8");
      const exportedAt = (/* @__PURE__ */ new Date()).toISOString();
      const bundle = {
        format: "agentprismform-mobile-bundle/v1",
        exportedAt,
        schema,
        themeConfig,
        ...outputMapping ? { outputMapping } : {},
        contractSummary: {
          keyStyle: style,
          fieldCount: contract.dictionary.length,
          piiFields: contract.piiSummary.map((p) => p.key)
        }
      };
      const bundleOut = writeJsonAtomic(path2.join(absDir, "form.bundle.json"), bundle, { overwrite: true });
      let finalHtmlOut = null;
      let finalHtmlSizeKb = null;
      if (includeHtml !== false && assetsDir) {
        const { html } = renderStandaloneHtml({ schema, themeConfig, mode: "final", submitUrl: effectiveSubmitUrl, assetsDir });
        finalHtmlOut = path2.join(absDir, "final.html");
        fs2.writeFileSync(finalHtmlOut, html, "utf8");
        finalHtmlSizeKb = Math.round(fs2.statSync(finalHtmlOut).size / 1024);
      }
      const sha256 = (p) => crypto.createHash("sha256").update(fs2.readFileSync(p)).digest("hex");
      const manifest = {
        format: "agentprismform-release/v1",
        exportedAt,
        title: schema.title || "",
        storageKey: schema.storageKey || "",
        schemaVersion: schema.version || "1.0.0",
        keyStyle: style,
        fieldCount: contract.dictionary.length,
        piiFields: contract.piiSummary.map((p) => p.key),
        governanceValid: governance.valid,
        presetAuditCount: auditFieldPresetCoverage(schema).length,
        ...effectiveSubmitUrl ? { submitUrl: effectiveSubmitUrl } : {},
        artifacts: {
          schema: { file: "form.schema.json", sha256: sha256(schemaOut) },
          theme: { file: "theme.config.json", sha256: sha256(themeOut) },
          mobileBundle: { file: "form.bundle.json", sha256: sha256(bundleOut) },
          dataContract: { file: "data-contract.json", sha256: sha256(contractOut) },
          typescriptTypes: { file: "types.d.ts", sha256: sha256(typesOut) },
          ...finalHtmlOut ? { finalHtml: { file: "final.html", sizeKb: finalHtmlSizeKb, sha256: sha256(finalHtmlOut) } } : {}
        }
      };
      const manifestOut = writeJsonAtomic(path2.join(absDir, "manifest.json"), manifest, { overwrite: true });
      return {
        status: "released",
        outDir: absDir,
        files: {
          schema: schemaOut,
          theme: themeOut,
          mobileBundle: bundleOut,
          dataContract: contractOut,
          typescriptTypes: typesOut,
          finalHtml: finalHtmlOut,
          manifest: manifestOut
        },
        manifest
      };
    }
    function schemaContract({ schemaPath, schema: inlineSchema, keyStyle = "snake_case", out }) {
      const schema = normalizeSchemaEnvelope(resolveJsonInput(inlineSchema, schemaPath, "FormSchema"));
      const style = keyStyle === "camelCase" ? "camelCase" : "snake_case";
      const contract = deriveDataContract(schema, { keyStyle: style });
      let savedPath = null;
      if (out) {
        savedPath = writeJsonAtomic(out, contract, { overwrite: true });
      }
      return {
        status: "derived",
        savedPath,
        contract
      };
    }
    function contractVerify({ schemaPath, targetPath, schema: inlineSchema, target: inlineTarget }) {
      const schema = normalizeSchemaEnvelope(resolveJsonInput(inlineSchema, schemaPath, "FormSchema"));
      const target = resolveJsonInput(inlineTarget, targetPath, "target contract");
      const report = verifyContractAlignment(schema, target);
      return {
        status: report.aligned ? "aligned" : "misaligned",
        report
      };
    }
    function payloadMap({
      schemaPath,
      dataPath,
      mappingPath,
      schema: inlineSchema,
      data: inlineData,
      mapping: inlineMapping,
      channel = "web",
      maskPii = true
    }) {
      const schema = normalizeSchemaEnvelope(resolveJsonInput(inlineSchema, schemaPath, "FormSchema"));
      const rawData = resolveJsonInput(inlineData, dataPath, "submission data");
      const mappingSpec = inlineMapping !== void 0 && inlineMapping !== null ? resolveJsonInput(inlineMapping, void 0, "OutputMapping") : mappingPath ? readJsonFile(mappingPath, "OutputMapping \u6620\u5C04\u89C4\u5219\u6587\u4EF6") : null;
      const envelope = buildSubmissionEnvelope(schema, rawData, {
        mappingSpec,
        channel,
        maskPii: maskPii !== false
      });
      return {
        status: "mapped",
        mappedData: applyOutputMapping(rawData, mappingSpec),
        envelope
      };
    }
    function toPascalComponentName(raw) {
      const cleaned = String(raw || "PrismForm").replace(/^apf_/i, "").replace(/[^a-zA-Z0-9]+/g, " ").trim();
      const parts = cleaned ? cleaned.split(/\s+/) : ["Prism"];
      let name = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join("");
      if (!/^[A-Z]/.test(name)) name = "Form" + name;
      if (!name.endsWith("Form")) name += "Form";
      return name;
    }
    function tryReadJsonSafe(filePath) {
      try {
        if (!fs2.existsSync(filePath) || !fs2.statSync(filePath).isFile()) return null;
        return JSON.parse(fs2.readFileSync(filePath, "utf8"));
      } catch (_) {
        return null;
      }
    }
    function findNearestExistingDir(targetPath) {
      let cur = path2.resolve(targetPath || process.cwd());
      for (let i = 0; i < 12; i++) {
        try {
          if (fs2.existsSync(cur)) {
            return fs2.statSync(cur).isDirectory() ? cur : path2.dirname(cur);
          }
        } catch (_) {
        }
        const parent = path2.dirname(cur);
        if (parent === cur) break;
        cur = parent;
      }
      return process.cwd();
    }
    function detectHostEnvironment({ projectDir, outDir } = {}) {
      const startDir = findNearestExistingDir(projectDir || outDir || process.cwd());
      const homeDir = path2.resolve(os2.homedir());
      const tmpDirs = /* @__PURE__ */ new Set([path2.resolve(os2.tmpdir())]);
      try {
        tmpDirs.add(fs2.realpathSync(os2.tmpdir()));
      } catch (_) {
      }
      let cur = startDir;
      for (let depth = 0; depth < 6; depth++) {
        if (depth > 0 && (cur === homeDir || tmpDirs.has(cur))) break;
        const wxProj = tryReadJsonSafe(path2.join(cur, "project.config.json"));
        if (wxProj && (wxProj.appid !== void 0 || wxProj.miniprogramRoot !== void 0 || wxProj.compileType === "miniprogram")) {
          return {
            resolvedPlatform: "miniapp",
            confidence: "high",
            projectRoot: cur,
            signals: ["project.config.json"],
            summary: "Detected WeChat Miniapp project via project.config.json"
          };
        }
        const wxApp = tryReadJsonSafe(path2.join(cur, "app.json"));
        if (wxApp && Array.isArray(wxApp.pages)) {
          return {
            resolvedPlatform: "miniapp",
            confidence: "high",
            projectRoot: cur,
            signals: ["app.json(pages)"],
            summary: "Detected WeChat Miniapp project via app.json"
          };
        }
        const pkg = tryReadJsonSafe(path2.join(cur, "package.json"));
        if (pkg && typeof pkg === "object") {
          const deps = { ...pkg.dependencies || {}, ...pkg.devDependencies || {} };
          const hasVue = Boolean(deps.vue || deps.nuxt || deps["@vitejs/plugin-vue"]);
          const hasReact = Boolean(deps.react || deps["react-dom"] || deps.next || deps["@vitejs/plugin-react"]);
          if (hasVue && !hasReact) {
            const signals = ["package.json", deps.nuxt ? "dep:nuxt" : "dep:vue"];
            return {
              resolvedPlatform: "vue3",
              confidence: "high",
              projectRoot: cur,
              signals,
              summary: `Detected Vue 3 host project (${signals.join(", ")})`
            };
          }
          if (hasReact && !hasVue) {
            const signals = ["package.json", deps.next ? "dep:next" : "dep:react"];
            return {
              resolvedPlatform: "react18",
              confidence: "high",
              projectRoot: cur,
              signals,
              summary: `Detected React 18 host project (${signals.join(", ")})`
            };
          }
          if (hasVue && hasReact) {
            if (fs2.existsSync(path2.join(cur, "src/App.vue"))) {
              return {
                resolvedPlatform: "vue3",
                confidence: "high",
                projectRoot: cur,
                signals: ["package.json", "src/App.vue"],
                summary: "Detected Vue 3 host project via src/App.vue"
              };
            }
            if (fs2.existsSync(path2.join(cur, "src/App.tsx")) || fs2.existsSync(path2.join(cur, "src/App.jsx"))) {
              return {
                resolvedPlatform: "react18",
                confidence: "high",
                projectRoot: cur,
                signals: ["package.json", "src/App.tsx"],
                summary: "Detected React 18 host project via src/App.tsx"
              };
            }
          }
        }
        const parent = path2.dirname(cur);
        if (parent === cur) break;
        cur = parent;
      }
      return {
        resolvedPlatform: "standalone",
        confidence: "fallback",
        projectRoot: startDir,
        signals: ["no-frontend-framework-detected"],
        summary: "No Vue/React/Miniapp host detected \u2014 delivering zero-dependency standalone HTML bundle"
      };
    }
    function scaffoldHost({
      schemaPath,
      themePath,
      platform = "auto",
      outDir,
      projectDir,
      componentName,
      keyStyle = "snake_case",
      packageScope = "@agentprismform",
      submitUrl,
      assetsDir
    }) {
      const VALID_PLATFORMS = ["auto", "vue3", "react18", "miniapp", "standalone", "headless"];
      const requestedPlatform = platform || "auto";
      if (!VALID_PLATFORMS.includes(requestedPlatform)) {
        throw Object.assign(
          new Error(`\u4E0D\u652F\u6301\u7684\u76EE\u6807\u5E73\u53F0\uFF1A${requestedPlatform}\uFF08\u53EF\u9009\uFF1A${VALID_PLATFORMS.join(", ")}\uFF09`),
          { code: "INVALID_ARGUMENT" }
        );
      }
      const effectiveSubmitUrl = normalizeSubmitUrl(submitUrl);
      const detection = requestedPlatform === "auto" ? { requestedPlatform: "auto", ...detectHostEnvironment({ projectDir, outDir }) } : {
        requestedPlatform,
        resolvedPlatform: requestedPlatform,
        confidence: "explicit",
        projectRoot: findNearestExistingDir(projectDir || outDir || process.cwd()),
        signals: ["explicit-platform"],
        summary: `Explicit platform requested: ${requestedPlatform}`
      };
      const resolvedPlatform = detection.resolvedPlatform;
      const schema = normalizeSchemaEnvelope(readJsonFile(schemaPath, "FormSchema \u6587\u4EF6"));
      const rawTheme = themePath ? readJsonFile(themePath, "ThemeConfigJson \u6587\u4EF6") : { version: "1.0.0", skin: "fin-minimal", override: {}, formMode: "flat", showProgressBar: true };
      const themeConfig = { ...rawTheme, mode: "final" };
      const style = keyStyle === "camelCase" ? "camelCase" : "snake_case";
      const contract = deriveDataContract(schema, { keyStyle: style });
      const compName = componentName ? String(componentName).replace(/[^a-zA-Z0-9]/g, "") || "PrismForm" : toPascalComponentName(schema.storageKey || schema.title);
      const scope = packageScope.startsWith("@") ? packageScope : `@${packageScope}`;
      const absDir = path2.resolve(outDir);
      fs2.mkdirSync(absDir, { recursive: true });
      const bundle = {
        format: "agentprismform-mobile-bundle/v1",
        exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
        schema,
        themeConfig,
        ...effectiveSubmitUrl ? { submitUrl: effectiveSubmitUrl } : {}
      };
      const bundleOut = writeJsonAtomic(path2.join(absDir, "form.bundle.json"), bundle, { overwrite: true });
      const typesOut = path2.join(absDir, "types.d.ts");
      fs2.writeFileSync(typesOut, contract.typescriptInterface + "\n", "utf8");
      const files = { bundle: bundleOut, types: typesOut };
      let packages = [];
      let entryFile = "";
      let mountSnippet = "";
      if (resolvedPlatform === "vue3") {
        packages = [`${scope}/render-vue`];
        entryFile = path2.join(absDir, `${compName}.vue`);
        const vueCode = `<script setup lang="ts">
import { PrismForm, type UniversalHostHandlers } from '${scope}/render-vue'
import '${scope}/render-vue/style.css'
import bundle from './form.bundle.json'

withDefaults(
  defineProps<{
    hostHandlers?: UniversalHostHandlers | null
    customControls?: Record<string, any>
    locale?: 'zh-CN' | 'en-US'
    submitText?: string
    submitting?: boolean
  }>(),
  {
    hostHandlers: null,
    customControls: () => ({}),
    locale: ((bundle.themeConfig as any)?.locale || 'zh-CN') as 'zh-CN' | 'en-US',
    submitText: ((bundle.themeConfig as any)?.submitText || '') as string,
    submitting: false,
  },
)

const emit = defineEmits<{
  (e: 'submit', payload: Record<string, unknown>): void
}>()
</script>

<template>
  <PrismForm
    :bundle="bundle as any"
    :host-handlers="hostHandlers"
    :custom-controls="customControls"
    :locale="locale"
    :submit-text="submitText || undefined"
    :submitting="submitting"
    @submit="(payload) => emit('submit', payload)"
  />
</template>
`;
        fs2.writeFileSync(entryFile, vueCode, "utf8");
        files.component = entryFile;
        mountSnippet = `<${compName} :host-handlers="hostHandlers" :custom-controls="{}" @submit="handleSubmit" />`;
      } else if (resolvedPlatform === "react18") {
        packages = [`${scope}/render-web`];
        entryFile = path2.join(absDir, `${compName}.tsx`);
        const reactCode = `import React from 'react'
import {
  PrismForm,
  type FormWebHostHandlers,
  type WebCustomControlsMap,
  type WebLocale,
  type WebRenderControlFn,
} from '${scope}/render-web'
import bundle from './form.bundle.json'

export interface ${compName}Props {
  hostHandlers?: FormWebHostHandlers | null
  customControls?: WebCustomControlsMap
  renderControl?: WebRenderControlFn
  locale?: WebLocale
  submitText?: string
  onSubmit: (payload: Record<string, unknown>) => void | Promise<void>
}

export function ${compName}({
  hostHandlers = null,
  customControls,
  renderControl,
  locale,
  submitText,
  onSubmit,
}: ${compName}Props) {
  return (
    <PrismForm
      bundle={bundle as any}
      hostHandlers={hostHandlers}
      customControls={customControls}
      renderControl={renderControl}
      locale={locale}
      submitText={submitText}
      onSubmit={onSubmit}
    />
  )
}
`;
        fs2.writeFileSync(entryFile, reactCode, "utf8");
        files.component = entryFile;
        mountSnippet = `<${compName} hostHandlers={hostHandlers} customControls={{}} onSubmit={handleSubmit} />`;
      } else if (resolvedPlatform === "headless") {
        packages = [`${scope}/core`, `${scope}/render`];
        entryFile = path2.join(absDir, `${compName}.tsx`);
        const headlessCode = `import React, { useEffect, useRef, useState } from 'react'
import { FormCore, type FormSchema } from '${scope}/core'
import { createFormRenderState, type ResolvedFormGroup } from '${scope}/render'
import bundle from './form.bundle.json'

export interface ${compName}Props {
  onSubmit: (payload: Record<string, unknown>) => void | Promise<void>
}

/**
 * 100% Headless Renderer \u2014 plug in Ant Design, Element Plus, Shadcn/UI, Tailwind, or your own UI kit.
 */
export function ${compName}({ onSubmit }: ${compName}Props) {
  const schema = bundle.schema as unknown as FormSchema
  const coreRef = useRef<FormCore | null>(null)
  const [fields, setFields] = useState<Record<string, any>>({})
  const [groups, setGroups] = useState<ResolvedFormGroup[]>([])

  useEffect(() => {
    const mem = new Map<string, any>()
    const c = new FormCore(JSON.parse(JSON.stringify(schema)), {
      get: (k) => mem.get(k),
      set: (k, v) => mem.set(k, v),
      remove: (k) => mem.delete(k),
    })
    coreRef.current = c
    const sync = () => {
      const next: Record<string, any> = {}
      for (const k of Object.keys(c.fields)) next[k] = { ...c.fields[k] }
      setFields(next)
      setGroups(createFormRenderState(schema, next, { excludeTaskAndAgreement: false }).groups)
    }
    c.init({}).then(() => {
      c.on('afterChange', sync)
      sync()
    })
    return () => { c.off('afterChange', sync) }
  }, [schema])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const c = coreRef.current
    if (!c) return
    if (!c.validateAll()) {
      const firstErr = document.querySelector('[data-has-error="1"]') as HTMLElement | null
      firstErr?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    await onSubmit(c.collectFormData({ skipVerify: true }))
  }

  return (
    <form onSubmit={handleSubmit}>
      {groups.map((grp) => (
        <fieldset key={grp.key}>
          {grp.title && <legend>{grp.title}</legend>}
          {grp.items.map((item) => {
            const f = fields[item.key]
            if (!f || f.visible === false) return null
            return (
              <div key={item.key} data-field-key={item.key} data-has-error={f.errMsg ? '1' : undefined}>
                <label>{item.required ? '* ' : ''}{item.label}</label>
                <input
                  value={f.value ?? ''}
                  disabled={Boolean(f.disabled)}
                  placeholder={item.placeholder}
                  onChange={(e) => coreRef.current?.setControlData(item.key, e.target.value, { skipVerify: !f.errMsg })}
                  onBlur={(e) => coreRef.current?.setControlData(item.key, e.target.value, { eventType: 'inputBlur' })}
                />
                {f.errMsg && <p role="alert">{f.errMsg}</p>}
              </div>
            )
          })}
        </fieldset>
      ))}
      <button type="submit">{(bundle.themeConfig as any)?.submitText || 'Submit'}</button>
    </form>
  )
}
`;
        fs2.writeFileSync(entryFile, headlessCode, "utf8");
        files.component = entryFile;
        mountSnippet = `<${compName} onSubmit={handleSubmit} />`;
      } else if (resolvedPlatform === "standalone") {
        packages = [];
        const resolvedAssetsDir = assetsDir || path2.resolve(__dirname, "../preview");
        const { html } = renderStandaloneHtml({
          schema,
          themeConfig,
          mode: "final",
          submitUrl: effectiveSubmitUrl,
          assetsDir: resolvedAssetsDir
        });
        entryFile = path2.join(absDir, "index.html");
        fs2.writeFileSync(entryFile, html, "utf8");
        files.html = entryFile;
        mountSnippet = effectiveSubmitUrl ? `# Deploy index.html to any static host (Cloudflare Pages / Vercel / Nginx / OSS)
# Submissions POST JSON with Idempotency-Key -> ${effectiveSubmitUrl}` : `# Open index.html directly in any browser, or deploy to Cloudflare Pages / Vercel / Nginx / OSS (zero backend required)`;
      } else {
        packages = [`${scope}/render-miniapp`];
        const dataFile = path2.join(absDir, "preview-data.js");
        const jsonFile = path2.join(absDir, "index.json");
        const wxmlFile = path2.join(absDir, "index.wxml");
        const jsFile = path2.join(absDir, "index.js");
        fs2.writeFileSync(dataFile, `module.exports = ${JSON.stringify(bundle, null, 2)}
`, "utf8");
        fs2.writeFileSync(
          jsonFile,
          JSON.stringify(
            {
              navigationBarTitleText: schema.title || "\u8868\u5355\u586B\u5199",
              usingComponents: {
                "form-render": "/components/form-render-lib/form-render/index"
              }
            },
            null,
            2
          ) + "\n",
          "utf8"
        );
        fs2.writeFileSync(
          wxmlFile,
          `<view class="page">
  <form-render id="prismForm" schema="{{schema}}" modernSkin="{{themeConfig.skin || 'fin-minimal'}}" bind:submit="onFormSubmit" />
  <button type="primary" loading="{{submitting}}" bindtap="onTapSubmit">{{themeConfig.submitText || '\u63D0\u4EA4\u8868\u5355'}}</button>
</view>
`,
          "utf8"
        );
        const defaultMiniappUrl = effectiveSubmitUrl || "https://api.example.com/forms/submit";
        fs2.writeFileSync(
          jsFile,
          `const bundle = require('./preview-data.js')
Page({
  data: { schema: bundle.schema, themeConfig: bundle.themeConfig || {}, submitting: false },
  onTapSubmit() {
    const comp = this.selectComponent('#prismForm')
    if (comp && typeof comp.submit === 'function') comp.submit()
  },
  onFormSubmit(ev) {
    this.setData({ submitting: true })
    wx.request({
      url: bundle.submitUrl || (this.data.schema && this.data.schema.submitApi) || ${JSON.stringify(defaultMiniappUrl)},
      method: 'POST',
      header: { 'Idempotency-Key': 'wx_' + Date.now() },
      data: ev.detail,
      complete: () => this.setData({ submitting: false }),
    })
  },
})
`,
          "utf8"
        );
        entryFile = jsFile;
        files.previewData = dataFile;
        files.pageJson = jsonFile;
        files.pageWxml = wxmlFile;
        files.pageJs = jsFile;
        mountSnippet = `// Register "${path2.basename(absDir)}/index" inside WeChat Miniapp app.json -> "pages"`;
      }
      const localInstallCmd = packages.length ? "npm install --install-links " + packages.map((p) => {
        const shortName = p.split("/")[1];
        const repoDir = shortName.startsWith("render") ? "AgentPrismForm-Renderers" : "AgentPrismForm";
        return `<path-to-${repoDir}>/packages/${shortName}`;
      }).join(" ") : "";
      const npmInstallCmd = packages.length ? `npm install ${packages.join(" ")}` : "";
      const submitNote = effectiveSubmitUrl ? `
## Submit Endpoint / \u63D0\u4EA4\u63A5\u53E3\u51FA\u53E3

Configured \`submitUrl\`: \`${effectiveSubmitUrl}\`

Payload envelope sent via \`POST\` (with \`Idempotency-Key\` header):
\`\`\`json
{ "submissionId": "sub_...", "schemaVersion": "1.0.0", "storageKey": "${schema.storageKey || ""}", "submittedAt": "...", "channel": "web-mobile", "data": { ... } }
\`\`\`
` : "";
      const installSection = packages.length ? `## 1. Install Required Packages / \u5B89\u88C5\u4F9D\u8D56\u5305

**Option A \u2014 From npm registry / \u4ECE npm \u5B98\u65B9\u6E90\u76F4\u63A5\u5B89\u88C5\uFF08\u63A8\u8350\uFF09:**
\`\`\`bash
${npmInstallCmd}
\`\`\`

**Option B \u2014 From local AgentPrismForm clone / \u79BB\u7EBF\u6216\u672C\u5730\u4ED3\u5E93\u8C03\u8BD5:**
\`\`\`bash
${localInstallCmd}
\`\`\`
` : `## 1. Zero-Dependency Standalone Delivery / \u96F6\u4F9D\u8D56\u72EC\u7ACB\u4EA4\u4ED8

No npm packages or build step required. \`index.html\` is a self-contained zero-chrome deliverable ready for any static host (Cloudflare Pages, Vercel, GitHub Pages, Nginx, or OSS).
`;
      const integrationDoc = path2.join(absDir, "INTEGRATION.md");
      fs2.writeFileSync(
        integrationDoc,
        `# ${compName} Integration Guide / \u63A5\u5165\u6307\u5357

> **Resolved Delivery Target**: \`${resolvedPlatform}\` (${detection.summary})

${installSection}
## 2. Mount or Deploy / \u6302\u8F7D\u6216\u90E8\u7F72

\`\`\`tsx
${mountSnippet}
\`\`\`
${submitNote}
## 3. Files Generated / \u751F\u6210\u6587\u4EF6\u6E05\u5355
- \`form.bundle.json\` \u2014 Finalized FormSchema + locked ThemeConfig
- \`types.d.ts\` \u2014 TypeScript DTO derived from FormSchema
- \`${path2.basename(entryFile)}\` \u2014 Ready-to-run ${resolvedPlatform} deliverable
`,
        "utf8"
      );
      files.integrationGuide = integrationDoc;
      return {
        status: "scaffolded",
        platform: resolvedPlatform,
        detection,
        submitUrl: effectiveSubmitUrl || null,
        componentName: compName,
        outDir: absDir,
        packages,
        installCommands: { local: localInstallCmd, npm: npmInstallCmd },
        mountSnippet,
        files
      };
    }
    module2.exports = {
      listSnippetsAndPresets,
      detectHostEnvironment,
      schemaInit,
      schemaSet,
      schemaPatch,
      schemaValidate,
      schemaDiff,
      schemaSelftest,
      themeSet,
      normalizeControlledThemeConfig,
      registerV2Preview,
      renderStandaloneHtml,
      previewExportHtml,
      previewSyncMiniapp,
      schemaExport,
      releaseExport,
      scaffoldHost,
      schemaContract,
      contractVerify,
      payloadMap,
      hubIngest: dataHub.ingestSubmission,
      hubQuery: dataHub.querySubmissions,
      hubExportCsv: dataHub.exportInboxCsv,
      hubWebhook: dataHub.deliverWebhook,
      intakeStart: intake.intakeStart,
      intakeTurn: intake.intakeSubmitTurn,
      intakeConfirm: intake.intakeConfirm,
      intakeStatus: intake.intakeStatus,
      intakeEnrich: intake.intakeEnrich,
      intakeHandoff: intake.intakeHandoff,
      intakeFinalize: intake.intakeFinalize
    };
  }
});

// packages/form-agent/src/mcp-server.cjs
var fs = require("node:fs");
var path = require("node:path");
var os = require("node:os");
var readline = require("node:readline");
var v2 = require_v2Core();
function resolveServerVersion() {
  try {
    const pkgPath = path.resolve(__dirname, "../package.json");
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      if (pkg && typeof pkg.version === "string" && pkg.version.trim()) {
        return pkg.version.trim();
      }
    }
  } catch {
  }
  return "2.8.0";
}
var SERVER_INFO = { name: "form-schema-agent", version: resolveServerVersion() };
var MCP_PROTOCOL = "2024-11-05";
var MCP_APP_URI = "ui://form-agent/preview.html";
var MCP_APP_MIME = "text/html;profile=mcp-app";
var MCP_APP_INLINE_META = {
  ui: { resourceUri: MCP_APP_URI }
};
var MCP_APP_PANE_META = {
  ui: { resourceUri: MCP_APP_URI },
  "com.google.antigravity/ui": {
    entrypoints: [
      { type: "aux_pane", title: "Form Preview", hideFloatingComposer: true },
      { type: "global", title: "Form Preview" }
    ]
  }
};
function readMcpAppHtml() {
  const candidates = [
    process.env.FORM_AGENT_APP_HTML ? path.resolve(process.env.FORM_AGENT_APP_HTML) : null,
    path.resolve(__dirname, "mcp-app-preview.html"),
    path.resolve(__dirname, "../preview/mcp-app-preview.html"),
    process.env.FORM_AGENT_HOME ? path.resolve(process.env.FORM_AGENT_HOME, "preview/mcp-app-preview.html") : null
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return fs.readFileSync(p, "utf8");
  }
  throw new Error(`\u627E\u4E0D\u5230 MCP App \u9884\u89C8\u6587\u4EF6 mcp-app-preview.html\uFF08\u5DF2\u67E5\uFF1A${candidates.join(", ")}\uFF09`);
}
function loadPreviewAppSnapshot({ schemaPath, themePath, schema: inlineSchema, themeConfig: inlineTheme, dataDir } = {}) {
  let schema = inlineSchema && typeof inlineSchema === "object" ? inlineSchema : null;
  let themeConfig = inlineTheme && typeof inlineTheme === "object" ? inlineTheme : null;
  let resolvedSchemaPath = schemaPath ? path.resolve(schemaPath) : null;
  let resolvedThemePath = themePath ? path.resolve(themePath) : null;
  if (!schema && resolvedSchemaPath && fs.existsSync(resolvedSchemaPath)) {
    schema = JSON.parse(fs.readFileSync(resolvedSchemaPath, "utf8"));
  }
  if (!themeConfig && resolvedThemePath && fs.existsSync(resolvedThemePath)) {
    themeConfig = JSON.parse(fs.readFileSync(resolvedThemePath, "utf8"));
  }
  if (!schema && dataDir) {
    const dir = path.join(dataDir, "v2-previews");
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => ({ f, mtime: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.mtime - a.mtime);
      if (files.length > 0) {
        try {
          const rec = JSON.parse(fs.readFileSync(path.join(dir, files[0].f), "utf8"));
          schema = rec.schema || null;
          themeConfig = themeConfig || rec.themeConfig || null;
          resolvedSchemaPath = resolvedSchemaPath || rec.schemaPath || null;
          resolvedThemePath = resolvedThemePath || rec.themePath || null;
        } catch {
        }
      }
    }
  }
  return {
    status: "ready",
    schemaPath: resolvedSchemaPath,
    themePath: resolvedThemePath,
    schema,
    themeConfig
  };
}
var TOOLS = [
  {
    name: "form_snippets",
    description: "List built-in reusable FormSchema snippets and semantic field presets (phone, ID card, bank card, email, credit code). \u5217\u51FA\u5185\u7F6E\u4E1A\u52A1\u7247\u6BB5\u4E0E\u8BED\u4E49\u5B57\u6BB5\u9884\u8BBE\u3002",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "form_schema_init",
    description: "Initialize a new FormSchema JSON draft file (optionally pre-populated with snippet IDs). \u521D\u59CB\u5316\u6807\u51C6 FormSchema \u8349\u7A3F\u6587\u4EF6\u3002",
    inputSchema: {
      type: "object",
      required: ["out"],
      properties: {
        out: { type: "string", description: "Output JSON file path (fails if file already exists)" },
        title: { type: "string", description: "Form title" },
        description: { type: "string", description: "Form description" },
        snippets: { type: "string", description: "Comma-separated snippet IDs" }
      }
    }
  },
  {
    name: "form_schema_set",
    description: "Import or replace a FormSchema (accepts inline `schema` object or `inputPath` JSON file), auto-enriching locale-aware presets and running static governance checks. \u5BFC\u5165\u6216\u66F4\u65B0 FormSchema\uFF08\u652F\u6301\u5185\u8054 JSON \u6216\u6587\u4EF6\u8DEF\u5F84\uFF09\u3002",
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string", description: "Optional destination draft file path; omit for pure in-memory return" },
        inputPath: { type: "string", description: "Optional source FormSchema JSON file path" },
        schema: { type: "object", description: "Optional inline FormSchema JSON object (avoids writing temp files)" },
        enrich: { type: "boolean", default: true, description: "Auto-apply locale-aware semantic field presets" }
      }
    }
  },
  {
    name: "form_schema_patch",
    description: 'Atomically edit a FormSchema via deterministic patch ops (accepts inline `ops` array or `inputPath`, plus inline `schema` or `schemaPath`) with automatic governance validation and diff. Example ops: [{"type":"ADD_FIELD","groupKey":"g1","item":{"key":"team_mode","type":"radioGroup","label":"Mode","required":true,"initOptions":[{"code":"solo","name":"Solo"},{"code":"team","name":"Team"}],"relations":[{"target":"team_size","effect":"visible","type":"local","logic":"value === \'team\'"}]}}]. \u539F\u5B50\u589E\u91CF\u7F16\u8F91 FormSchema\u3002',
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string", description: "Path to existing FormSchema file (updated atomically if provided)" },
        schema: { type: "object", description: "Optional inline FormSchema object (used when schemaPath is omitted)" },
        inputPath: {
          type: "string",
          description: "Optional path to JSON file containing ops array (SET_FORM_META / ADD_GROUP / UPDATE_GROUP / REMOVE_GROUP / ADD_FIELD / PATCH_FIELD / REMOVE_FIELD / MOVE_FIELD / UPSERT_RELATION / REMOVE_RELATION / INSERT_SNIPPET)"
        },
        ops: {
          type: "array",
          items: { type: "object" },
          description: "Optional inline array of atomic patch operations (avoids temp files in Claude Desktop / sandboxed hosts)"
        },
        enrich: { type: "boolean", default: true }
      }
    }
  },
  {
    name: "form_schema_validate",
    description: "Run static governance validation, Published Key Guard (`publishedKeys`), preset coverage audit, and AI-intake autofix suggestions on a FormSchema (inline `schema` or `schemaPath`). \u9759\u6001\u6CBB\u7406\u6821\u9A8C\u4E0E\u4F53\u68C0\u3002",
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string", description: "FormSchema JSON file path" },
        schema: { type: "object", description: "Optional inline FormSchema JSON object" },
        publishedKeys: { type: "string", description: "Comma-separated protected published field keys that must not be removed" }
      }
    }
  },
  {
    name: "form_schema_diff",
    description: "Compare two FormSchema versions (inline `before`/`after` objects or `beforePath`/`afterPath` files) to detect breaking changes (removed keys, type changes, tightened requiredness, broken relations). \u5BF9\u6BD4\u4E24\u7248 FormSchema \u7834\u574F\u6027\u53D8\u66F4\u3002",
    inputSchema: {
      type: "object",
      properties: {
        beforePath: { type: "string", description: "Previous FormSchema JSON file path" },
        afterPath: { type: "string", description: "Updated FormSchema JSON file path" },
        before: { type: "object", description: "Optional inline previous FormSchema object" },
        after: { type: "object", description: "Optional inline updated FormSchema object" }
      }
    }
  },
  {
    name: "form_schema_selftest",
    description: 'Run headless FormCore scenario assertions (validation errors, conditional visibility, relation trace, collectFormData) as a release gate. Accepts inline `schema`/`scenario` or `schemaPath`/`inputPath`. Example scenario: {"name":"E2E","steps":[{"name":"Reveal","set":{"team_mode":"team"},"validateAll":true,"expect":{"visible":{"team_size":true},"values":{"team_mode":"team"},"errMsg":{"full_name":null},"relationApplied":["team_size"]}}]}. \u65E0\u5934 FormCore \u95E8\u7981\u81EA\u6D4B\u3002',
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string", description: "FormSchema JSON file path" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        inputPath: { type: "string", description: "Path to selftest scenario JSON file" },
        scenario: {
          type: "object",
          description: 'Optional inline scenario object: {"name":"...","steps":[{"name":"...","set":{},"validateAll":true,"expect":{"visible":{},"values":{},"errMsg":{},"relationApplied":[]}}]}'
        }
      }
    }
  },
  {
    name: "form_theme_set",
    title: "Configure Form Theme & Render Matrix",
    description: "Create or update a portable ThemeConfigJson (6 unified skins + bank-card, container chrome, flat/collapsible/step/single mode, label alignment, manual vs cognitive fill mode, locale, and capabilities). \u914D\u7F6E\u8DE8\u7AEF\u4E3B\u9898\u4E0E\u6E32\u67D3\u7EC4\u5408\u5355\u3002",
    _meta: MCP_APP_INLINE_META,
    inputSchema: {
      type: "object",
      required: ["out"],
      properties: {
        out: { type: "string", description: "Output ThemeConfigJson file path" },
        skin: {
          type: "string",
          enum: ["warm-paper", "bank-navy", "tdesign", "clean-outline", "fin-minimal", "dark-obsidian", "bank-card"]
        },
        brandColor: { type: "string", description: "Optional hex brand color override, e.g. #0052D9" },
        cardRadius: { type: "string" },
        density: { type: "string", enum: ["comfortable", "compact"] },
        container: {
          type: "string",
          enum: ["inline", "sheet", "center", "full", "embedded"],
          description: "Host container presentation: inline | sheet | center | full | embedded"
        },
        formMode: { type: "string", enum: ["flat", "collapsible", "step", "single"] },
        labelAlign: { type: "string", enum: ["top", "left"], description: "Form label layout: top (vertical) or left (horizontal)" },
        fillMode: { type: "string", enum: ["manual", "cognitive"], description: "Filling paradigm: manual or cognitive AI intake" },
        showProgressBar: { type: "boolean" },
        showTrustBar: { type: "boolean" },
        readOnly: { type: "boolean" },
        keyboardPolicy: { type: "string", enum: ["auto", "always-custom", "native"] },
        viewportMode: { type: "string", enum: ["mobile", "desktop"], description: "Target viewport: mobile or desktop" },
        desktopColumns: { type: "number", enum: [1, 2], description: "Desktop column count (1 or 2; mobile is always 1)" },
        submitText: { type: "string", description: "Primary submit button text in final mode" },
        mode: { type: "string", enum: ["preview", "final"], description: "preview (with debug toolbar) or final (zero-toolbar deliverable)" },
        locale: { type: "string", enum: ["zh-CN", "en-US"], description: "UI locale (en-US or zh-CN)" },
        capabilities: {
          type: "object",
          description: "Optional cognitive intake toggles (voice, scan, textAssist, vault, relay, piiToggle)"
        },
        manualPolicies: {
          type: "object",
          description: "Optional manual UX toggles (pasteClean, deterministicIdCardDerive, preserveHiddenDraft, localDraft, leaveGuard, repeatableUndoMs, autoAdvanceSingle)"
        }
      }
    }
  },
  {
    name: "form_preview_app",
    title: "Form Preview",
    description: "Open the interactive embedded SEP-1865 MCP App live form preview inside the Agent host (mobile 402x874 & desktop, 6 skins x 4 modes). All arguments optional; accepts file paths or inline `schema`/`themeConfig`. \u6253\u5F00\u5185\u7F6E\u5B9E\u65F6\u9884\u89C8\u9762\u677F\u3002",
    _meta: MCP_APP_PANE_META,
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string", description: "Optional FormSchema JSON path; auto-loads latest registered preview if omitted" },
        themePath: { type: "string", description: "Optional ThemeConfigJson path" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        themeConfig: { type: "object", description: "Optional inline ThemeConfigJson object" }
      }
    }
  },
  {
    name: "form_preview_register",
    title: "Register Live Form Preview",
    description: "Register FormSchema + ThemeConfigJson with the local SSE live-reload preview server (also feeds embedded MCP App preview). \u767B\u8BB0\u672C\u5730\u70ED\u66F4\u65B0\u9884\u89C8\u3002",
    _meta: MCP_APP_INLINE_META,
    inputSchema: {
      type: "object",
      required: ["schemaPath"],
      properties: {
        schemaPath: { type: "string" },
        themePath: { type: "string" }
      }
    }
  },
  {
    name: "form_preview_html",
    description: 'Export a zero-dependency standalone offline HTML form (mode="preview" with skin/viewport toolbar or mode="final" production deliverable, EN/ZH locale, optional HTTP/HTTPS `submitUrl`). \u5BFC\u51FA\u5355\u6587\u4EF6\u79BB\u7EBF HTML\u3002',
    inputSchema: {
      type: "object",
      required: ["schemaPath", "out"],
      properties: {
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        out: { type: "string", description: "Output .html file path" },
        mode: { type: "string", enum: ["preview", "final"], default: "preview" },
        locale: { type: "string", enum: ["zh-CN", "en-US"], description: "Override exported HTML locale" },
        submitUrl: { type: "string", description: "Optional HTTP/HTTPS endpoint to POST JSON submissions; omit for 100% offline mode" }
      }
    }
  },
  {
    name: "form_preview_miniapp",
    description: "Sync FormSchema and ThemeConfigJson into a WeChat Miniapp project preview data file. \u540C\u6B65\u9884\u89C8\u914D\u7F6E\u81F3\u5FAE\u4FE1\u5C0F\u7A0B\u5E8F\u5DE5\u7A0B\u3002",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "miniappProject"],
      properties: {
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        miniappProject: { type: "string", description: "WeChat Miniapp project directory" }
      }
    }
  },
  {
    name: "form_release_export",
    description: "Export a dual-track production release bundle: pure `form.schema.json`, `theme.config.json`, `form.bundle.json`, zero-toolbar `final.html`, `data-contract.json`, `types.d.ts`, and SHA-256 `manifest.json`. \u4E00\u952E\u5BFC\u51FA\u53CC\u8F68\u751F\u4EA7\u4EA4\u4ED8\u5305\u3002",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "outDir"],
      properties: {
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        mappingPath: { type: "string" },
        outDir: { type: "string", description: "Release bundle output directory" },
        keyStyle: { type: "string", enum: ["snake_case", "camelCase"], default: "snake_case" },
        includeHtml: { type: "boolean", default: true },
        submitUrl: { type: "string", description: "Optional HTTP/HTTPS POST endpoint for exported final.html" }
      }
    }
  },
  {
    name: "form_schema_contract",
    description: "Derive a full data contract from a FormSchema (inline `schema` or `schemaPath`): JSON Schema Draft 2020-12, TypeScript DTO, bilingual field dictionary with PII classification, and synthetic sample payload. \u6D3E\u751F\u6807\u51C6\u6570\u636E\u5951\u7EA6\u4E0E TS DTO\u3002",
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string", description: "FormSchema JSON file path" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        keyStyle: { type: "string", enum: ["snake_case", "camelCase"], default: "snake_case" },
        out: { type: "string", description: "Optional path to save derived contract JSON" }
      }
    }
  },
  {
    name: "form_contract_verify",
    description: "Contract-First alignment check: verify FormSchema against a backend API JSON Schema, sample payload, or field list (supports inline `schema`/`target` or file paths). \u5951\u7EA6\u4F18\u5148\u540E\u7AEF\u5B57\u6BB5\u5BF9\u9F50\u6821\u9A8C\u3002",
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        targetPath: { type: "string", description: "Target API contract JSON file path" },
        target: { type: "object", description: "Optional inline target API JSON Schema or sample object" }
      }
    }
  },
  {
    name: "form_payload_map",
    description: "Map flat form submission data into nested backend payloads via declarative OutputMapping and wrap into a PII-masked SubmissionEnvelope (supports inline `schema`/`data`/`mapping` or file paths). \u8F7D\u8377\u6620\u5C04\u4E0E\u6807\u51C6\u4FE1\u5C01\u5C01\u88C5\u3002",
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        dataPath: { type: "string", description: "Raw submission JSON file path" },
        data: { type: "object", description: "Optional inline raw submission JSON object" },
        mappingPath: { type: "string", description: "Optional OutputMapping JSON file path" },
        mapping: { type: "object", description: "Optional inline OutputMapping object" },
        channel: { type: "string", default: "web" },
        maskPii: { type: "boolean", default: true }
      }
    }
  },
  {
    name: "form_hub_ingest",
    description: "Idempotently ingest a submission into the local JSONL Data Hub inbox (`<dataDir>/submissions/<formKey>.jsonl`). Supports inline `schema`/`data`/`mapping` or file paths. \u5E42\u7B49\u5199\u5165\u672C\u5730 Data Hub \u6536\u4EF6\u7BB1\u3002",
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        dataPath: { type: "string" },
        data: { type: "object", description: "Optional inline submission data object" },
        mappingPath: { type: "string" },
        mapping: { type: "object", description: "Optional inline OutputMapping object" },
        formKey: { type: "string", description: "Optional inbox key override (defaults to schema.storageKey)" },
        channel: { type: "string", default: "web" },
        maskPii: { type: "boolean", default: true },
        submissionId: { type: "string", description: "Optional idempotency submission ID" }
      }
    }
  },
  {
    name: "form_hub_query",
    description: "Read-only query and analytics summary over local Data Hub submissions (filter by channel, time range, or field equality; returns option breakdowns and numeric stats). \u67E5\u8BE2\u4E0E\u7EDF\u8BA1\u672C\u5730\u63D0\u4EA4\u6570\u636E\u3002",
    inputSchema: {
      type: "object",
      properties: {
        formKey: { type: "string", description: "Omit to list all inbox forms" },
        schemaPath: { type: "string", description: "Optional FormSchema path for human-readable labels" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        channel: { type: "string" },
        since: { type: "string", description: "ISO start timestamp" },
        until: { type: "string", description: "ISO end timestamp" },
        where: { type: "object", description: 'Exact field match filter, e.g. {"ticket_tier":"vip"}' },
        limit: { type: "number", default: 50 }
      }
    }
  },
  {
    name: "form_hub_export_csv",
    description: "Export local Data Hub submissions to Excel-safe UTF-8 BOM CSV with PII masking and spreadsheet formula-injection protection. \u5BFC\u51FA\u8131\u654F\u9632\u6CE8\u5165 CSV\u3002",
    inputSchema: {
      type: "object",
      required: ["formKey", "out"],
      properties: {
        formKey: { type: "string" },
        out: { type: "string", description: "Destination .csv file path" },
        schemaPath: { type: "string" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        headerMode: { type: "string", enum: ["zh", "zh_key", "key"], default: "zh_key" },
        maskPii: { type: "boolean", default: true },
        channel: { type: "string" },
        where: { type: "object" }
      }
    }
  },
  {
    name: "form_hub_webhook",
    description: "Deliver a submission via signed WebhookSink (Idempotency-Key + HMAC-SHA256 + SSRF guard blocking private/loopback/metadata IPs & redirects). Defaults to dryRun=true. Supports inline `schema`/`data` or file paths. \u7B7E\u540D Webhook \u6295\u9012\u3002",
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        schemaPath: { type: "string" },
        schema: { type: "object", description: "Optional inline FormSchema object" },
        dataPath: { type: "string" },
        data: { type: "object", description: "Optional inline submission data object" },
        url: { type: "string", description: "Public HTTP/HTTPS webhook target URL" },
        mappingPath: { type: "string" },
        mapping: { type: "object", description: "Optional inline OutputMapping object" },
        secret: { type: "string", description: "Optional HMAC-SHA256 signing secret" },
        payloadMode: { type: "string", enum: ["envelope", "mapped", "raw"], default: "envelope" },
        dryRun: { type: "boolean", default: true },
        retries: { type: "number", default: 2 }
      }
    }
  },
  {
    name: "form_scaffold_host",
    description: "Auto-detect the host project stack (Vue 3, React 18/19, WeChat Miniapp, or zero-repo Standalone HTML) and scaffold ready-to-mount component/HTML + `form.bundle.json` + `types.d.ts` + `INTEGRATION.md`. \u81EA\u52A8\u63A2\u6D4B\u5BBF\u4E3B\u5DE5\u7A0B\u5E76\u843D\u5730\u4EE3\u7801\u3002",
    inputSchema: {
      type: "object",
      required: ["schemaPath", "outDir"],
      properties: {
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        platform: {
          type: "string",
          enum: ["auto", "vue3", "react18", "miniapp", "standalone", "headless"],
          default: "auto",
          description: 'Target platform; default "auto" scans workspace and falls back to standalone HTML'
        },
        projectDir: { type: "string", description: "Optional workspace root for auto-detection" },
        outDir: { type: "string", description: "Target output directory" },
        componentName: { type: "string", description: "Optional PascalCase component name" },
        keyStyle: { type: "string", enum: ["snake_case", "camelCase"], default: "snake_case" },
        packageScope: { type: "string", default: "@agentprismform" },
        submitUrl: { type: "string", description: "Optional HTTP/HTTPS submission endpoint" }
      }
    }
  },
  {
    name: "form_intake_start",
    description: "[Agent Intake \xB7 Start] Initialize a deterministic FormCore conversational intake session from inline `schema` or `schemaPath`, returning active visible slice, FillPlan, and first natural prompt. \u542F\u52A8\u786E\u5B9A\u6027\u5BF9\u8BDD\u6536\u6570\u4F1A\u8BDD\u3002",
    inputSchema: {
      type: "object",
      properties: {
        schemaPath: { type: "string", description: "FormSchema JSON file path" },
        schema: { type: "object", description: "Optional inline FormSchema object (no disk file needed)" },
        locale: { type: "string", enum: ["zh-CN", "en-US"], default: "zh-CN" },
        mode: { type: "string", enum: ["smart", "preview"], default: "smart" },
        reviewCritical: { type: "boolean", default: true, description: "Require explicit user confirmation for high-risk PII fields" },
        protectOverwrite: { type: "boolean", default: true, description: "Require confirmation before overwriting existing values" },
        sessionId: { type: "string", description: "Optional custom session ID" }
      }
    }
  },
  {
    name: "form_intake_turn",
    description: "[Agent Intake \xB7 Turn] Submit one intake turn via (A) structured `patch`/`mentions` from Agent understanding (0ms FormCore validation + BFS reveal + offline derivation), (B) raw user `text` (1ms Fast-Path / local Ollama SLM), or (C) `imagePath`/`imageBase64` multimodal vision extraction. Enforces Sovereign Red Lines and returns PII-masked `cognitive.enrichmentRequests` + `nextQuestionForUser`. \u5355\u8F6E\u5BF9\u8BDD/\u62CD\u56FE\u586B\u69FD\u3002",
    inputSchema: {
      type: "object",
      required: ["sessionId"],
      properties: {
        sessionId: { type: "string" },
        patch: { type: "object", description: 'Mode A (recommended): structured sparse field patch from Agent, e.g. {"full_name":"Alex","team_mode":"team"}' },
        mentions: { type: "object", description: "Mode A optional: verbatim mentions for external dictionary fields" },
        text: { type: "string", description: "Mode B: raw user utterance (1ms Fast-Path or local SLM)" },
        imagePath: { type: "string", description: "Mode C: local image path for multimodal vision extraction" },
        imageBase64: { type: "string", description: "Mode C: Base64 or data:image/... URL for vision extraction" },
        useLocalSlm: { type: "boolean", default: true },
        model: { type: "string", description: "Optional local Ollama model (default qwen3.5:4b-q4_K_M)" },
        visionModel: { type: "string", description: "Optional local Ollama vision model" }
      }
    }
  },
  {
    name: "form_intake_confirm",
    description: "[Agent Intake \xB7 Confirm] Confirm or reject pending high-risk PII, overwrite, or external enrichment proposals, or load a versioned dictionary bundle. \u786E\u8BA4\u6216\u4E22\u5F03\u5F85\u786E\u8BA4\u5EFA\u8BAE\u9879\u3002",
    inputSchema: {
      type: "object",
      required: ["sessionId"],
      properties: {
        sessionId: { type: "string" },
        confirmKeys: { type: "array", items: { type: "string" }, description: "Field keys to confirm (omit to confirm all pending)" },
        rejectKeys: { type: "array", items: { type: "string" }, description: "Field keys to reject" },
        dictionaryBundle: { type: "object", description: "Optional versioned external dictionary bundle" }
      }
    }
  },
  {
    name: "form_intake_enrich",
    description: "[Agent Intake \xB7 Enrich] Bidirectional enrichment channel: write back facts fetched from external MCP tools (maps/company lookup/search) as provenance-tagged proposals, or set `autoLookup: true` for zero-key offline derivations (ID region, card BIN, credit code). \u53CC\u5411\u5916\u90E8\u77E5\u8BC6\u4E0E\u79BB\u7EBF\u63A8\u5BFC\u8865\u5168\u3002",
    inputSchema: {
      type: "object",
      required: ["sessionId"],
      properties: {
        sessionId: { type: "string" },
        patch: { type: "object", description: "Sparse enriched field patch mapped to FormSchema keys" },
        sourceSummary: { type: "string", description: 'Human-readable source label, e.g. "Maps MCP" or "Company Registry"' },
        reason: { type: "string", description: "Justification for the enrichment" },
        confirmImmediately: { type: "boolean", default: false, description: "If true, commits non-sovereign non-PII fields directly; default creates pending proposal" },
        autoLookup: { type: "boolean", default: false, description: "Run built-in zero-key offline derivations and local entity lookup" },
        allowExternalLookup: { type: "boolean", default: false, description: "Explicit opt-in for configured external lookup providers (default false)" }
      }
    }
  },
  {
    name: "form_intake_handoff",
    description: "[Agent Intake \xB7 Scoped Handoff] Least-privilege collaborator delegation (`create | get | submit | revoke`): exposes only whitelisted non-sovereign fields, physically isolating agreements/signatures and primary session PII. \u6700\u5C0F\u6743\u9650\u591A\u4EBA\u534F\u4F5C\u79FB\u4EA4\u3002",
    inputSchema: {
      type: "object",
      required: ["sessionId", "action"],
      properties: {
        sessionId: { type: "string" },
        action: { type: "string", enum: ["create", "get", "submit", "revoke"] },
        allowedKeys: { type: "array", items: { type: "string" }, description: "Required for create: whitelisted field keys (sovereign fields stripped automatically)" },
        assigneeHint: { type: "string", description: "Optional collaborator label for create" },
        note: { type: "string", description: "Optional note for collaborator" },
        ttlMinutes: { type: "number", description: "Grant TTL in minutes (default 1440)" },
        grantId: { type: "string", description: "Required for get / submit / revoke" },
        values: { type: "object", description: "Required for submit: collaborator field values (non-whitelisted keys rejected)" },
        actorLabel: { type: "string", description: "Optional actor label for submit" }
      }
    }
  },
  {
    name: "form_intake_status",
    description: "[Agent Intake \xB7 Status] Read-only PII-masked progress summary, pending confirmations, enrichment requests, active handoffs, and remaining required gaps. \u53EA\u8BFB\u67E5\u8BE2\u8131\u654F\u6536\u6570\u8FDB\u5EA6\u3002",
    inputSchema: {
      type: "object",
      required: ["sessionId"],
      properties: {
        sessionId: { type: "string" },
        maskPii: { type: "boolean", default: true }
      }
    }
  },
  {
    name: "form_intake_finalize",
    description: "[Agent Intake \xB7 Finalize] Fail-closed FormCore validation gate: blocks if any required field, confirmation, or sovereign agreement/signature is incomplete; returns standard SubmissionEnvelope on success and scrubs on-disk PII. \u7EC8\u5C40\u786E\u5B9A\u6027\u95E8\u7981\u5C01\u7BB1\u3002",
    inputSchema: {
      type: "object",
      required: ["sessionId"],
      properties: {
        sessionId: { type: "string" },
        manualValues: { type: "object", description: "Optional explicit human-completed sovereign fields (agreements/signatures)" }
      }
    }
  }
];
var CORE_TOOLS = [
  {
    name: "form_schema",
    description: "Author, initialize, import, atomically patch, or diff a FormSchema (action: snippets | init | set | patch | diff). Supports inline JSON objects or file paths. \u521B\u5EFA\u3001\u5BFC\u5165\u3001\u539F\u5B50\u7F16\u8F91\u6216\u5BF9\u6BD4 FormSchema\u3002",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["snippets", "init", "set", "patch", "diff"] },
        out: { type: "string", description: "Output JSON file path (init)" },
        title: { type: "string" },
        description: { type: "string" },
        snippets: { type: "string", description: "Comma-separated snippet IDs (init)" },
        schemaPath: { type: "string" },
        inputPath: { type: "string" },
        schema: { type: "object", description: "Inline FormSchema JSON object (set/patch)" },
        ops: { type: "array", items: { type: "object" }, description: "Inline atomic patch operations (patch)" },
        enrich: { type: "boolean", default: true },
        beforePath: { type: "string" },
        afterPath: { type: "string" },
        before: { type: "object", description: "Inline previous FormSchema (diff)" },
        after: { type: "object", description: "Inline updated FormSchema (diff)" }
      }
    }
  },
  {
    name: "form_verify",
    description: "Run static governance checks, headless FormCore E2E selftest, data contract derivation/alignment, or payload output mapping (action: validate | selftest | contract | verify_contract | map_payload). \u9759\u6001\u6CBB\u7406\u3001\u65E0\u5934\u81EA\u6D4B\u4E0E\u6570\u636E\u5951\u7EA6\u6821\u9A8C\u3002",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["validate", "selftest", "contract", "verify_contract", "map_payload"] },
        schemaPath: { type: "string" },
        schema: { type: "object", description: "Inline FormSchema JSON object" },
        publishedKeys: { type: "string", description: "Comma-separated protected published keys (validate)" },
        inputPath: { type: "string", description: "Scenario JSON path (selftest)" },
        scenario: { type: "object", description: "Inline selftest scenario (selftest)" },
        keyStyle: { type: "string", enum: ["snake_case", "camelCase"] },
        out: { type: "string", description: "Optional file path to save derived contract JSON (contract)" },
        targetPath: { type: "string" },
        target: { type: "object", description: "Inline target contract (verify_contract)" },
        dataPath: { type: "string" },
        data: { type: "object", description: "Inline raw payload (map_payload)" },
        mappingPath: { type: "string" },
        mapping: { type: "object", description: "Inline OutputMapping spec (map_payload)" },
        channel: { type: "string", default: "web" },
        maskPii: { type: "boolean", default: true }
      }
    }
  },
  TOOLS.find((t) => t.name === "form_theme_set"),
  TOOLS.find((t) => t.name === "form_preview_app"),
  {
    name: "form_preview",
    description: "Register live SSE preview, export zero-dependency standalone Web/Mobile HTML, or sync WeChat Miniapp preview (action: register | html | miniapp). \u767B\u8BB0\u5B9E\u65F6\u9884\u89C8\u3001\u5BFC\u51FA\u5355\u6587\u4EF6 HTML \u6216\u540C\u6B65\u5C0F\u7A0B\u5E8F\u9884\u89C8\u3002",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["register", "html", "miniapp"] },
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        out: { type: "string", description: "Output .html file path (html)" },
        mode: { type: "string", enum: ["preview", "final"], default: "preview" },
        locale: { type: "string", enum: ["zh-CN", "en-US"] },
        submitUrl: { type: "string" },
        miniappProject: { type: "string", description: "WeChat Miniapp project directory (miniapp)" }
      }
    }
  },
  {
    name: "form_deliver",
    description: "Export auditable release bundle or auto-scaffold form into Vue 3, React 18, WeChat Miniapp, or standalone HTML host project (action: release_export | scaffold_host). \u5BFC\u51FA\u4EA4\u4ED8\u5305\u6216\u81EA\u52A8\u811A\u624B\u67B6\u843D\u5E93\u3002",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["release_export", "scaffold_host"] },
        schemaPath: { type: "string" },
        themePath: { type: "string" },
        mappingPath: { type: "string" },
        outDir: { type: "string" },
        projectDir: { type: "string" },
        platform: {
          type: "string",
          enum: ["auto", "vue3", "react18", "miniapp", "standalone", "headless"],
          default: "auto"
        },
        componentName: { type: "string" },
        keyStyle: { type: "string", enum: ["snake_case", "camelCase"], default: "snake_case" },
        includeHtml: { type: "boolean", default: true },
        submitUrl: { type: "string" },
        packageScope: { type: "string", default: "@agentprismform" }
      }
    }
  },
  {
    name: "form_hub",
    description: "Privacy-safe local Data Hub for submission ingestion, filtered analytics query, BOM CSV export, and signed HMAC webhook delivery (action: ingest | query | export_csv | webhook; webhook defaults to dryRun=true). \u672C\u5730\u6570\u636E\u6536\u4EF6\u7BB1\u3001\u67E5\u8BE2\u5206\u6790\u3001CSV \u5BFC\u51FA\u4E0E Webhook \u63A8\u9001\u3002",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["ingest", "query", "export_csv", "webhook"] },
        formKey: { type: "string", description: "Form storageKey / inbox key" },
        schemaPath: { type: "string" },
        schema: { type: "object" },
        dataPath: { type: "string" },
        data: { type: "object" },
        mappingPath: { type: "string" },
        mapping: { type: "object" },
        channel: { type: "string" },
        submissionId: { type: "string" },
        since: { type: "string" },
        until: { type: "string" },
        where: { type: "object" },
        limit: { type: "number" },
        headerMode: { type: "string", enum: ["zh", "zh_key", "key"] },
        out: { type: "string" },
        maskPii: { type: "boolean", default: true },
        url: { type: "string" },
        secret: { type: "string" },
        payloadMode: { type: "string", enum: ["envelope", "mapped", "raw"], default: "envelope" },
        dryRun: { type: "boolean", default: true },
        retries: { type: "number", default: 2 }
      }
    }
  },
  {
    name: "form_intake",
    description: "Real-time conversational & multimodal Agent Intake session with 1ms Fast-Path, PII masking, external enrichment, scoped handoff, and fail-closed finalization (action: start | turn | confirm | enrich | handoff | status | finalize). \u5B9E\u65F6\u5BF9\u8BDD\u5F0F\u667A\u80FD\u6536\u6570\u5168\u751F\u547D\u5468\u671F\u3002",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: { type: "string", enum: ["start", "turn", "confirm", "enrich", "handoff", "status", "finalize"] },
        sessionId: { type: "string" },
        schemaPath: { type: "string" },
        schema: { type: "object" },
        locale: { type: "string", enum: ["zh-CN", "en-US"] },
        mode: { type: "string", enum: ["smart", "preview"] },
        reviewCritical: { type: "boolean", default: true },
        protectOverwrite: { type: "boolean", default: true },
        text: { type: "string" },
        patch: { type: "object" },
        mentions: { type: "object" },
        imagePath: { type: "string" },
        imageBase64: { type: "string" },
        useLocalSlm: { type: "boolean", default: true },
        confirmKeys: { type: "array", items: { type: "string" }, description: "Field keys to confirm (confirm; omit to confirm all pending)" },
        rejectKeys: { type: "array", items: { type: "string" } },
        dictionaryBundle: { type: "object" },
        sourceSummary: { type: "string" },
        reason: { type: "string" },
        confirmImmediately: { type: "boolean", default: false },
        autoLookup: { type: "boolean", default: false },
        allowExternalLookup: { type: "boolean", default: false },
        handoffAction: { type: "string", enum: ["create", "get", "submit", "revoke"], description: "Required when action=handoff" },
        allowedKeys: { type: "array", items: { type: "string" } },
        grantId: { type: "string" },
        values: { type: "object" },
        actorLabel: { type: "string" },
        assigneeHint: { type: "string" },
        note: { type: "string" },
        ttlMinutes: { type: "number" },
        maskPii: { type: "boolean", default: true },
        manualValues: { type: "object" }
      }
    }
  }
];
function resolveMcpProfile(argv = process.argv, env = process.env) {
  const args = Array.isArray(argv) ? argv : [];
  for (let i = 0; i < args.length; i++) {
    const a = String(args[i] || "");
    if (a === "--profile" && args[i + 1]) {
      const val = String(args[i + 1]).trim().toLowerCase();
      if (val === "full" || val === "legacy" || val === "legacy-28") return "full";
      if (val === "compact" || val === "core") return "compact";
    }
    if (a.startsWith("--profile=")) {
      const val = a.slice("--profile=".length).trim().toLowerCase();
      if (val === "full" || val === "legacy" || val === "legacy-28") return "full";
      if (val === "compact" || val === "core") return "compact";
    }
  }
  const envProfile = String(env?.FORM_AGENT_MCP_PROFILE || "").trim().toLowerCase();
  if (envProfile === "full" || envProfile === "legacy" || envProfile === "legacy-28") return "full";
  return "compact";
}
function getToolsForProfile(profile = resolveMcpProfile()) {
  return profile === "full" ? TOOLS : CORE_TOOLS;
}
var COMPACT_ACTION_DISPATCH = {
  form_schema: {
    snippets: "form_snippets",
    init: "form_schema_init",
    set: "form_schema_set",
    patch: "form_schema_patch",
    diff: "form_schema_diff"
  },
  form_verify: {
    validate: "form_schema_validate",
    selftest: "form_schema_selftest",
    contract: "form_schema_contract",
    verify_contract: "form_contract_verify",
    map_payload: "form_payload_map"
  },
  form_preview: {
    register: "form_preview_register",
    html: "form_preview_html",
    miniapp: "form_preview_miniapp"
  },
  form_deliver: {
    release_export: "form_release_export",
    scaffold_host: "form_scaffold_host"
  },
  form_hub: {
    ingest: "form_hub_ingest",
    query: "form_hub_query",
    export_csv: "form_hub_export_csv",
    webhook: "form_hub_webhook"
  },
  form_intake: {
    start: "form_intake_start",
    turn: "form_intake_turn",
    confirm: "form_intake_confirm",
    enrich: "form_intake_enrich",
    handoff: "form_intake_handoff",
    status: "form_intake_status",
    finalize: "form_intake_finalize"
  }
};
var SCAFFOLD_PLATFORM_ALIAS = {
  react: "react18",
  html: "standalone",
  vue: "vue3"
};
async function callTool(name, args = {}) {
  if (COMPACT_ACTION_DISPATCH[name]) {
    const action = String(args?.action || "").trim();
    const mapped = COMPACT_ACTION_DISPATCH[name][action];
    if (!mapped) {
      const allowed = Object.keys(COMPACT_ACTION_DISPATCH[name]).join(", ");
      throw Object.assign(
        new Error(`Invalid action "${action}" for ${name}. Expected one of: ${allowed}`),
        { code: "INVALID_ARGUMENT" }
      );
    }
    const { action: _ignored, handoffAction, ...rest } = args || {};
    if (mapped === "form_intake_handoff") {
      return callTool(mapped, { ...rest, ...handoffAction !== void 0 ? { action: handoffAction } : {} });
    }
    if (mapped === "form_intake_confirm") {
      const normalized = { ...rest };
      if (normalized.confirmKeys === void 0 && Array.isArray(normalized.keys)) {
        normalized.confirmKeys = normalized.keys;
      }
      delete normalized.keys;
      return callTool(mapped, normalized);
    }
    if (mapped === "form_preview_miniapp") {
      const normalized = { ...rest };
      if (normalized.miniappProject === void 0 && normalized.miniappDir !== void 0) {
        normalized.miniappProject = normalized.miniappDir;
      }
      delete normalized.miniappDir;
      return callTool(mapped, normalized);
    }
    if (mapped === "form_scaffold_host") {
      const normalized = { ...rest };
      const rawPlatform = normalized.platform !== void 0 ? normalized.platform : normalized.target;
      if (rawPlatform !== void 0) {
        const key = String(rawPlatform).trim().toLowerCase();
        normalized.platform = SCAFFOLD_PLATFORM_ALIAS[key] || rawPlatform;
      }
      delete normalized.target;
      return callTool(mapped, normalized);
    }
    if (mapped === "form_schema_contract") {
      const normalized = { ...rest };
      if (normalized.out === void 0 && normalized.outDir !== void 0) {
        normalized.out = normalized.outDir;
      }
      delete normalized.outDir;
      return callTool(mapped, normalized);
    }
    return callTool(mapped, rest);
  }
  const assetsDir = path.resolve(__dirname, "../preview");
  const dataDir = path.resolve(process.env.FORM_SCHEMA_AGENT_DATA_DIR || path.join(os.homedir(), ".form-schema-agent"));
  switch (name) {
    case "form_snippets":
      return v2.listSnippetsAndPresets();
    case "form_schema_init":
      return v2.schemaInit(args);
    case "form_schema_set":
      return v2.schemaSet(args);
    case "form_schema_patch":
      return v2.schemaPatch(args);
    case "form_schema_validate":
      return v2.schemaValidate(args);
    case "form_schema_diff":
      return v2.schemaDiff(args);
    case "form_schema_selftest":
      return await v2.schemaSelftest(args);
    case "form_theme_set": {
      const saved = v2.themeSet(args);
      return { ...saved, themePath: saved.path };
    }
    case "form_preview_app":
      return loadPreviewAppSnapshot({ ...args, dataDir });
    case "form_preview_html":
      return v2.previewExportHtml({ ...args, assetsDir });
    case "form_preview_miniapp":
      return v2.previewSyncMiniapp(args);
    case "form_release_export":
      return v2.releaseExport({ ...args, assetsDir });
    case "form_preview_register": {
      const reg = v2.registerV2Preview({ ...args, dataDir });
      const snap = loadPreviewAppSnapshot({
        schemaPath: args.schemaPath,
        themePath: args.themePath,
        dataDir
      });
      return { ...reg, schema: snap.schema, themeConfig: snap.themeConfig, schemaPath: snap.schemaPath, themePath: snap.themePath };
    }
    case "form_schema_contract":
      return v2.schemaContract(args);
    case "form_contract_verify":
      return v2.contractVerify(args);
    case "form_payload_map":
      return v2.payloadMap(args);
    case "form_hub_ingest":
      return v2.hubIngest({
        ...args,
        ...args.data !== void 0 && args.rawData === void 0 ? { rawData: args.data } : {},
        ...args.mapping !== void 0 && args.mappingSpec === void 0 ? { mappingSpec: args.mapping } : {},
        dataDir
      });
    case "form_hub_query":
      return v2.hubQuery({ ...args, dataDir });
    case "form_hub_export_csv":
      return v2.hubExportCsv({ ...args, dataDir });
    case "form_hub_webhook":
      return await v2.hubWebhook({
        ...args,
        ...args.data !== void 0 && args.rawData === void 0 ? { rawData: args.data } : {},
        ...args.mapping !== void 0 && args.mappingSpec === void 0 ? { mappingSpec: args.mapping } : {}
      });
    case "form_scaffold_host":
      return v2.scaffoldHost({ ...args, assetsDir });
    case "form_intake_start":
      return await v2.intakeStart({ ...args, dataDir });
    case "form_intake_turn":
      return await v2.intakeTurn({ ...args, dataDir });
    case "form_intake_confirm":
      return await v2.intakeConfirm({ ...args, dataDir });
    case "form_intake_enrich":
      return await v2.intakeEnrich({ ...args, dataDir });
    case "form_intake_handoff":
      return await v2.intakeHandoff({ ...args, dataDir });
    case "form_intake_status":
      return await v2.intakeStatus({ ...args, dataDir });
    case "form_intake_finalize":
      return await v2.intakeFinalize({ ...args, dataDir });
    default:
      throw Object.assign(new Error(`\u672A\u77E5 MCP \u5DE5\u5177\uFF1A${name}`), { code: "INVALID_ARGUMENT" });
  }
}
async function handleRequest(msg, opts = {}) {
  if (!msg || typeof msg !== "object") return null;
  const { id, method, params } = msg;
  const profile = opts.profile || resolveMcpProfile();
  if (method === "notifications/initialized") return null;
  try {
    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_PROTOCOL,
          capabilities: { tools: {}, resources: {} },
          serverInfo: SERVER_INFO
        }
      };
    }
    if (method === "resources/list") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          resources: [
            {
              uri: MCP_APP_URI,
              name: "AgentPrismForm Controlled Preview",
              description: "Zero-dependency interactive MCP App preview for FormSchema + controlled ThemeConfigJson",
              mimeType: MCP_APP_MIME,
              _meta: { ui: { prefersBorder: false } }
            }
          ]
        }
      };
    }
    if (method === "resources/read") {
      const uri = params?.uri;
      if (uri !== MCP_APP_URI) {
        return {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: `Unknown resource URI: ${uri}` }
        };
      }
      const html = readMcpAppHtml();
      return {
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri: MCP_APP_URI,
              mimeType: MCP_APP_MIME,
              text: html,
              _meta: { ui: { prefersBorder: false } }
            }
          ]
        }
      };
    }
    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: getToolsForProfile(profile) } };
    }
    if (method === "tools/call") {
      const result = await callTool(params?.name, params?.arguments || {});
      const textPayload = JSON.stringify(result, null, 2);
      const structuredContent = result && typeof result === "object" && !Array.isArray(result) && Buffer.byteLength(textPayload, "utf8") < 900 * 1024 ? result : void 0;
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: textPayload }],
          ...structuredContent ? { structuredContent } : {},
          isError: false
        }
      };
    }
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    };
  } catch (err) {
    if (method === "tools/call") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify({ error: err.message, code: err.code || "TOOL_ERROR", failures: err.failures, diagnostics: err.diagnostics }, null, 2) }],
          isError: true
        }
      };
    }
    return { jsonrpc: "2.0", id, error: { code: -32e3, message: err.message || String(err) } };
  }
}
function startStdioServer() {
  let buf = Buffer.alloc(0);
  let useContentLengthReply = false;
  function writeResp(resp) {
    const json = JSON.stringify(resp);
    if (useContentLengthReply) {
      const byteLen = Buffer.byteLength(json, "utf8");
      process.stdout.write(`Content-Length: ${byteLen}\r
\r
${json}`);
    } else {
      process.stdout.write(json + "\n");
    }
  }
  async function dispatchRaw(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const resp = await handleRequest(msg);
      if (resp) writeResp(resp);
    } catch {
      writeResp({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON-RPC payload" }
      });
    }
  }
  let processing = Promise.resolve();
  function drain() {
    while (buf.length > 0) {
      let start = 0;
      while (start < buf.length && (buf[start] === 13 || buf[start] === 10 || buf[start] === 32 || buf[start] === 9)) {
        start += 1;
      }
      if (start > 0) buf = buf.subarray(start);
      if (buf.length === 0) break;
      if (buf.subarray(0, 15).toString("ascii").toLowerCase().startsWith("content-length:")) {
        const headerEnd = buf.indexOf("\r\n\r\n");
        const altEnd = headerEnd === -1 ? buf.indexOf("\n\n") : -1;
        const sepIdx = headerEnd !== -1 ? headerEnd : altEnd;
        const sepLen = headerEnd !== -1 ? 4 : 2;
        if (sepIdx === -1) break;
        const headerStr = buf.subarray(0, sepIdx).toString("ascii");
        const m = headerStr.match(/content-length:\s*(\d+)/i);
        if (!m) {
          buf = buf.subarray(sepIdx + sepLen);
          continue;
        }
        const bodyLen = Number(m[1]);
        const total = sepIdx + sepLen + bodyLen;
        if (buf.length < total) break;
        useContentLengthReply = true;
        const body = buf.subarray(sepIdx + sepLen, total).toString("utf8");
        buf = buf.subarray(total);
        processing = processing.then(() => dispatchRaw(body));
        continue;
      }
      const nl = buf.indexOf(10);
      if (nl === -1) break;
      const line = buf.subarray(0, nl).toString("utf8");
      buf = buf.subarray(nl + 1);
      processing = processing.then(() => dispatchRaw(line));
    }
  }
  process.stdin.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    drain();
  });
  process.stdin.on("end", () => {
    if (buf.length > 0) {
      const rest = buf.toString("utf8");
      buf = Buffer.alloc(0);
      processing = processing.then(() => dispatchRaw(rest));
    }
  });
}
if (require.main === module) {
  startStdioServer();
}
module.exports = {
  TOOLS,
  CORE_TOOLS,
  resolveMcpProfile,
  getToolsForProfile,
  handleRequest,
  callTool,
  startStdioServer
};
